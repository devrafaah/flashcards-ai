const { test } = require("node:test");
const assert = require("node:assert/strict");
process.env.TURSO_DATABASE_URL = "file::memory:";
process.env.TURSO_AUTH_TOKEN = "test";
const { prisma } = require("../dist/lib/prisma");
const { reserveGeneration, DailyLimitError } = require("../dist/services/quota.service");
const { PDFParse } = require("pdf-parse");
const { extrairTextoPDF, PdfInputError } = require("../dist/services/pdf.service");

test("cota concorrente por usuário e renovação à meia-noite de Brasília", async t => {
  t.after(() => prisma.$disconnect());
  await prisma.$executeRaw`CREATE TABLE "User" ("id" TEXT PRIMARY KEY)`;
  await prisma.$executeRaw`INSERT INTO "User" VALUES ('a'), ('b')`;
  const before = new Date("2026-12-09T02:59:59Z");
  const results = await Promise.allSettled(Array.from({ length: 12 }, () => reserveGeneration("a", before)));
  for (const result of results) {
    if (result.status === "rejected") assert.ok(result.reason instanceof DailyLimitError, String(result.reason));
  }
  assert.equal(results.filter(r => r.status === "fulfilled").length, 10);
  await assert.rejects(reserveGeneration("a", before), DailyLimitError);
  await reserveGeneration("b", before);
  await reserveGeneration("a", new Date("2026-12-09T03:00:00Z"));
  assert.equal((await prisma.generationQuota.findUniqueOrThrow({ where: { userId: "a" } })).used, 1);
});

test("limite inclusivo para PDF inteiro e intervalo", async t => {
  let total = 51;
  t.mock.method(PDFParse.prototype, "getInfo", async () => ({ total }));
  const read = t.mock.method(PDFParse.prototype, "getText", async () => ({ pages: [{ num: 2, text: "teste" }] }));
  t.mock.method(PDFParse.prototype, "destroy", async () => {});
  const pdf = Buffer.from("test");
  await assert.rejects(extrairTextoPDF(pdf), PdfInputError);
  await assert.rejects(extrairTextoPDF(pdf, { start: 1, end: 51 }), PdfInputError);
  assert.equal(read.mock.callCount(), 0);
  await extrairTextoPDF(pdf, { start: 2, end: 51 });
  assert.equal(read.mock.calls[0].arguments[0].partial.length, 50);
  total = 50;
  await extrairTextoPDF(pdf);
  assert.equal(read.mock.callCount(), 2);
});
