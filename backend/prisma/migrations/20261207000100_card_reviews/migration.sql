CREATE TABLE "CardReview" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "userId" TEXT NOT NULL REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "cardId" TEXT NOT NULL REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "roundId" TEXT NOT NULL,
  "verdict" TEXT NOT NULL,
  "reviewedAt" DATETIME NOT NULL,
  "nextReview" DATETIME NOT NULL,
  "intervalDays" INTEGER NOT NULL
);
CREATE UNIQUE INDEX "CardReview_userId_cardId_roundId_key" ON "CardReview"("userId", "cardId", "roundId");
CREATE INDEX "CardReview_userId_cardId_id_idx" ON "CardReview"("userId", "cardId", "id");
