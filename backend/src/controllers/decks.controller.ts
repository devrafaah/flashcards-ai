import { Response, NextFunction } from "express";
import { AuthRequest } from "../middleware/auth";
import { prisma } from "../lib/prisma";
import { randomUUID } from "node:crypto";
import { PdfInputError, extrairTextoPDF, MAX_PAGES, pageLimitMessage } from "../services/pdf.service";
import { DailyLimitError, reserveGeneration } from "../services/quota.service";
import { gerarFlashcards } from "../services/flashcard.service";

interface Job {
  arquivo: string;
  stage: "reading" | "generating" | "saving";
  id: string;
  userId: string;
  titulo: string;
  done: number;
  total: number;
  deckId?: string;
  error?: string;
}

const jobs = new Map<string, Job>();
const cancellations = new WeakMap<Job, AbortController>();

export function cancelJob(req: AuthRequest, res: Response) {
  const job = jobs.get(String(req.params.id));
  if (!job || job.userId !== req.userId) {
    res.status(404).json({ error: "Processamento indisponível." });
    return;
  }
  if (job.stage === "saving" || job.deckId || job.error) {
    res.status(409).json({ error: "O processamento já está sendo finalizado." });
    return;
  }
  cancellations.get(job)?.abort();
  jobs.delete(job.id);
  res.sendStatus(204);
}

export function getJob(req: AuthRequest, res: Response) {
  const job = jobs.get(String(req.params.id));
  if (!job || job.userId !== req.userId) {
    res.status(404).json({ error: "Processamento indisponível. Consulte seus baralhos." });
    return;
  }
  res.json(job);
}

export function listJobs(req: AuthRequest, res: Response) {
  res.json([...jobs.values()].filter(job => job.userId === req.userId && !job.deckId));
}

export async function createDeck(req: AuthRequest, res: Response) {
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: "Nenhum arquivo enviado" });
    return;
  }
  const { start, end } = req.body;
  const range = start === undefined && end === undefined ? undefined : { start: Number(start), end: Number(end) };
  if (range && (!Number.isSafeInteger(range.start) || !Number.isSafeInteger(range.end) || range.start < 1 || range.end < range.start)) {
    res.status(400).json({ error: "Informe um intervalo de páginas válido." });
    return;
  }
  if (range && range.end - range.start + 1 > MAX_PAGES) {
    res.status(400).json({ error: pageLimitMessage });
    return;
  }
  const userId = req.userId!;
  const titulo = req.body.titulo || file.originalname.replace(/\.pdf$/i, "");
  async function generate(job?: Job) {
    const signal = job && cancellations.get(job)?.signal;
    const text = await extrairTextoPDF(file!.buffer, range);
    signal?.throwIfAborted();
    await reserveGeneration(userId);
    signal?.throwIfAborted();
    if (job) job.stage = "generating";
    const { cards } = await gerarFlashcards(text, titulo, (done, total) => {
      if (job) Object.assign(job, { done, total });
    }, signal);
    signal?.throwIfAborted();
    if (job) job.stage = "saving";
    return prisma.deck.create({
      data: { titulo, arquivo: file!.originalname, userId, cards: { create: cards } },
      include: { cards: true },
    });
  }
  if (req.body.background !== "true") {
    try {
      res.status(201).json(await generate());
    } catch (error) {
      if (error instanceof DailyLimitError) {
        res.status(429).json({ error: error.message });
        return;
      }
      if (!(error instanceof PdfInputError)) throw error;
      res.status(400).json({ error: error.message });
    }
    return;
  }
  const job: Job = { id: randomUUID(), userId, titulo, arquivo: file.originalname, stage: "reading", done: 0, total: 0 };
  jobs.set(job.id, job);
  cancellations.set(job, new AbortController());
  res.status(202).json({ id: job.id });
  void generate(job)
    .then(deck => { job.deckId = deck.id; })
    .catch(error => {
      if (cancellations.get(job)?.signal.aborted) return;
      console.error(error);
      job.error = error instanceof PdfInputError || error instanceof DailyLimitError ? error.message : "Falha ao gerar o baralho. Verifique o PDF e tente novamente.";
    })
    .finally(() => {
      if (jobs.has(job.id)) setTimeout(() => jobs.delete(job.id), 24 * 60 * 60 * 1000).unref();
    });
}

export async function deleteDeck(req: AuthRequest, res: Response) {
  const id = String(req.params.id);
  const removed = await prisma.$transaction(async tx => {
    const deck = await tx.deck.findFirst({ where: { id, userId: req.userId! }, select: { id: true } });
    if (!deck) return false;
    await tx.studySession.deleteMany({ where: { deckId: id } });
    await tx.card.deleteMany({ where: { deckId: id } });
    await tx.deck.delete({ where: { id } });
    return true;
  });
  if (!removed) { res.status(404).json({ error: "Baralho não encontrado." }); return; }
  res.sendStatus(204);
}

export async function listDecks(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const decks = await prisma.deck.findMany({
      where: { userId: req.userId! },
      select: {
        id: true,
        titulo: true,
        arquivo: true,
        createdAt: true,
        _count: { select: { cards: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    res.json(decks);
  } catch (error) {
    next(error);
  }
}

export async function getDeck(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const deck = await prisma.deck.findUnique({
      where: { id: String(req.params.id) },
      include: { cards: true },
    });

    if (!deck || deck.userId !== req.userId) {
      res.status(404).json({ error: "Deck não encontrado" });
      return;
    }

    res.json(deck);
  } catch (error) {
    next(error);
  }
}

export async function renameDeck(req: AuthRequest, res: Response) {
  const titulo = req.body?.titulo;
  if (typeof titulo !== "string" || !titulo.trim()) {
    res.status(400).json({ error: "Informe um nome para o baralho." });
    return;
  }
  const result = await prisma.deck.updateMany({
    where: { id: String(req.params.id), userId: req.userId! },
    data: { titulo: titulo.trim() },
  });
  if (!result.count) {
    res.status(404).json({ error: "Baralho não encontrado" });
    return;
  }
  res.json({ titulo: titulo.trim() });
}
