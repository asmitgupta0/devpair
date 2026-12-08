import express from "express";
import Room from "../models/Room.js";
import { createSubmission, getSubmission } from "../services/judge0.js";
import { type SupportedLanguage, judge0LanguageIds } from "../config/judge0.js";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

type ExecuteBody = {
  roomId: string;
  code: string;
  language: SupportedLanguage;
  stdin?: string;
};

const limiter = rateLimit({
  windowMs: 60_000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/", limiter, async (req, res) => {
  const {
    roomId,
    code,
    language,
    stdin = "",
  } = req.body as Partial<ExecuteBody>;

  if (typeof roomId !== "string" || !roomId.trim()) {
    return res.status(400).json({ error: "Invalid room ID" });
  }

  if (
    typeof code !== "string" ||
    typeof language !== "string" ||
    !Object.hasOwn(judge0LanguageIds, language) ||
    typeof stdin !== "string"
  ) {
    return res.status(400).json({ error: "Invalid execution request" });
  }
  if (code.length > 50_000 || stdin.length > 10_000) {
    return res.status(413).json({
      error: "Code or stdin exceeds the allowed size",
    });
  }

  try {
    const room = await Room.findOne({ roomId });

    if (!room) {
      return res.status(404).json({
        error: "Room not found",
      });
    }

    const token = await createSubmission({
      code,
      language,
      stdin,
    });

    return res.status(202).json({
      executionId: token,
    });
  } catch (error) {
    console.error("Execution request failed:", error);

    return res.status(500).json({
      error: "Failed to process execution request",
    });
  }
});

router.get("/:executionId", async (req, res) => {
  try {
    const executionId = req.params.executionId;

    const submissionResult = await getSubmission({
      token: executionId,
    });

    return res.status(200).json(submissionResult);
  } catch (error) {
    console.error("Failed to retrieve execution result:", error);

    return res.status(500).json({
      error: "Failed to retrieve execution result",
    });
  }
});

export default router;
