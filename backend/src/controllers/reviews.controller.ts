import { Response } from "express";
import { z } from "zod";
import { AuthRequest } from "../middleware/auth";
import { prisma } from "../lib/prisma";
import { scheduleReview } from "../services/review.service";

const input = z.object({ roundId: z.uuid(), verdict: z.enum(["miss", "hard", "got"]) });

export async function recordReview(req: AuthRequest, res: Response) {
  const parsed = input.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Avaliação inválida." });
    return;
  }
  const { roundId, verdict } = parsed.data;
  const cardId = String(req.params.cardId);
  const userId = req.userId!;
  const result = await prisma.$transaction(async tx => {
    const card = await tx.card.findFirst({
      where: { id: cardId, deckId: String(req.params.id), deck: { userId } }, select: { id: true },
    });
    if (!card) return { status: 404, body: { error: "Cartão não encontrado." } };
    const key = { userId, cardId };
    const existing = await tx.cardReview.findUnique({
      where: { userId_cardId_roundId: { ...key, roundId } },
    });
    if (existing?.verdict === verdict) return { status: 200, body: existing };
    const latest = await tx.cardReview.findFirst({ where: key, orderBy: { id: "desc" } });
    if (existing && existing.id !== latest?.id) {
      return { status: 409, body: { error: "Este cartão já foi avaliado em uma rodada mais recente." } };
    }
    const previous = existing ? await tx.cardReview.findFirst({
      where: { ...key, id: { lt: existing.id } }, orderBy: { id: "desc" },
    }) : latest;
    const reviewedAt = existing?.reviewedAt ?? new Date();
    const data = { verdict, reviewedAt, ...scheduleReview(verdict, previous?.intervalDays ?? 0, reviewedAt) };
    const review = existing
      ? await tx.cardReview.update({ where: { id: existing.id }, data })
      : await tx.cardReview.create({ data: { ...key, roundId, ...data } });
    return { status: 200, body: review };
  });
  res.status(result.status).json(result.body);
}

export async function dueReviews(req: AuthRequest, res: Response) {
  const userId = req.userId!;
  const result = await prisma.$transaction(async tx => {
    const latest = await tx.cardReview.groupBy({
      by: ["cardId"], where: { userId }, _max: { id: true },
    });
    const where = {
      id: { in: latest.map(row => row._max.id!) },
      ...(typeof req.query.deckId === "string" && { card: { deckId: req.query.deckId } }),
      userId, nextReview: { lte: new Date() },
    };
    if (req.query.summary === "true") {
      const rows = await tx.cardReview.findMany({ where, select: { card: { select: { deckId: true } } } });
      const byDeck: Record<string, number> = {};
      for (const { card } of rows) byDeck[card.deckId] = (byDeck[card.deckId] ?? 0) + 1;
      return { count: rows.length, byDeck };
    }
    const due = await tx.cardReview.findMany({
      where, orderBy: [{ nextReview: "asc" }, { id: "asc" }],
      select: { card: { include: { deck: { select: { titulo: true } } } } },
    });
    return due.map(({ card }) => card);
  });
  res.json(result);
}
