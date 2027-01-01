import { useState } from "react";
import getAIHint from "../services/ai";

type AIHintPanelProps = {
  code: string;
  language: string;
};
type HintStatus = "idle" | "loading" | "error" | "success" | "complete";

export default function AIHintPanel({ code, language }: AIHintPanelProps) {
  const [problem, setProblem] = useState<string>("");
  const [hints, setHints] = useState<string[]>([]);
  const [hintStatus, setHintStatus] = useState<HintStatus>("idle");

  async function handleGetHint() {
    if (!problem.trim()) {
      return;
    }
    if (hintStatus === "loading") {
      return;
    }
    const hintLevels = [1, 2, 3] as const;

    const hintLevel = hintLevels[hints.length];

    if (hintLevel === undefined) {
      setHintStatus("complete");
      return;
    }

    try {
      setHintStatus("loading");
      const hint = await getAIHint({
        problem,
        code,
        language,
        hintLevel,
        previousHints: hints,
      });

      setHints((prev) => [...prev, hint]);
      setHintStatus(hintLevel === 3 ? "complete" : "success");
    } catch (err) {
      console.error("Failed to fetch AI hint:", err);
      setHintStatus("error");
    }
  }
  const isLoading = hintStatus === "loading";
  const isComplete = hintStatus === "complete";

  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGetHint();
        }}
      >
        <h5>Problem Statement</h5>
        <textarea
          placeholder="Paste your coding problem here..."
          value={problem}
          maxLength={10000}
          disabled={isLoading}
          onChange={(e) => {
            setProblem(e.target.value);
            setHints([]);
            setHintStatus("idle");
          }}
        ></textarea>
        <h5>AI Coding Assistant</h5>
        <button
          type="submit"
          disabled={isLoading || isComplete || !problem.trim()}
        >
          {isLoading ? "Generating..." : "Get Hint"}
        </button>
      </form>
      {hintStatus === "error" && (
        <p>Failed to generate hint. Please try again.</p>
      )}
      {hintStatus === "loading" && <p>Generating your hint...</p>}

      {hints.map((hint, index) => (
        <p key={index}>
          <strong>Hint {index + 1}</strong>
          <br />
          {hint}
        </p>
      ))}
      {hintStatus === "complete" && (
        <p>You've reached the maximum of three hints.</p>
      )}
    </>
  );
}
