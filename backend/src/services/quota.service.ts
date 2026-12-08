import { readFileSync } from "node:fs";
import { join } from "node:path";
import { prisma } from "../lib/prisma";

const dayFormat = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
const limit = 10;
export class DailyLimitError extends Error {
  constructor() {
    super(`Você atingiu o limite de ${limit} gerações por dia. Tente novamente à meia-noite (horário de Brasília).`);
  }
}

let ready: Promise<unknown> | undefined;

export async function reserveGeneration(userId: string, now = new Date()) {
  ready ??= prisma.$executeRawUnsafe(readFileSync(join(__dirname,
    "../../prisma/migrations/20261208000100_generation_quota/migration.sql"), "utf8"))
    .catch(error => { ready = undefined; throw error; });
  await ready;
  const day = dayFormat.format(now);
  const rows = await prisma.$queryRaw<{ userId: string }[]>`
    INSERT INTO "GenerationQuota" ("userId", "day", "used") VALUES (${userId}, ${day}, 1)
    ON CONFLICT ("userId") DO UPDATE SET
      "used" = CASE WHEN "day" < excluded."day" THEN 1 ELSE "used" + 1 END,
      "day" = excluded."day"
    WHERE "day" < excluded."day" OR ("day" = excluded."day" AND "used" < ${limit})
    RETURNING "userId"
  `;
  if (!rows.length) throw new DailyLimitError();
}
