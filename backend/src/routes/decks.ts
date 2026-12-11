import { recordReview, dueReviews } from "../controllers/reviews.controller";
import { Router } from "express";
import multer from "multer";
import { authMiddleware } from "../middleware/auth";
import { createDeck, listDecks, getDeck, renameDeck, deleteDeck, listJobs, getJob, cancelJob } from "../controllers/decks.controller";

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50_000_000 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype !== "application/pdf") {
      cb(new Error("Apenas arquivos PDF são aceitos"));
      return;
    }
    cb(null, true);
  },
});

router.post(
  "/",
  authMiddleware,
  upload.single("arquivo"),
  createDeck
);

router.get(
  "/",
  authMiddleware,
  listDecks
);

router.get("/reviews/due", authMiddleware, dueReviews);
router.get("/jobs", authMiddleware, listJobs);
router.get("/jobs/:id", authMiddleware, getJob);
router.delete("/jobs/:id", authMiddleware, cancelJob);
router.delete("/:id", authMiddleware, deleteDeck);

router.get(
  "/:id",
  authMiddleware,
  getDeck
);

router.put("/:id/cards/:cardId/review", authMiddleware, recordReview);

router.patch("/:id", authMiddleware, renameDeck);

export default router;
