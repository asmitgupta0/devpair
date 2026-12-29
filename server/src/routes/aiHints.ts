import { Router } from "express";
import { getAIHint } from "../services/groq.js";
import { rateLimit } from "express-rate-limit";

const router = Router();
const aiLimiter = rateLimit({
  windowMs: 60_000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Too many AI hint requests. Please try again later.",
  },
});
type HintLevel = 1 | 2 | 3;

function isHintLevel(value: unknown): value is HintLevel {
  return value === 1 || value === 2 || value === 3;
}

router.post("/", aiLimiter, async (req, res) => {
  const { problem, code, language, hintLevel, previousHints } = req.body;

  if (
    typeof problem !== "string" ||
    typeof code !== "string" ||
    typeof language !== "string"
  ) {
    return res.status(400).json({ error: "Invalid input types" });
  }
  if (
    !problem.trim() ||
    !code.trim() ||
    !language.trim() ||
    problem.length > 10000 ||
    code.length > 20000 ||
    language.length > 30
  ) {
    return res.status(400).json({ error: "Invalid input values or lengths" });
  }
  if (!isHintLevel(hintLevel)) {
    return res.status(400).json({ error: "Invalid hint level" });
  }
  if (
    !Array.isArray(previousHints) ||
    previousHints.length > 2 ||
    !previousHints.every(
      (hint) =>
        typeof hint === "string" &&
        hint.trim().length > 0 &&
        hint.length <= 2000,
    )
  ) {
    return res.status(400).json({ error: "Invalid previous hints" });
  }
  if (previousHints.length !== hintLevel - 1) {
    return res.status(400).json({ error: "Invalid hint history" });
  }
  try {
    const result = await getAIHint({
      problem,
      code,
      language,
      hintLevel,
      previousHints,
    });

    if (!result.hint.trim()) {
      return res.status(502).json({ error: "Failed to generate hint" });
    }

    return res.status(200).json(result);
  } catch (err) {
    console.error("AI hint generation failed:", err);
    return res
      .status(502)
      .json({ error: "AI service temporarily unavailable" });
  }
});

export default router;
