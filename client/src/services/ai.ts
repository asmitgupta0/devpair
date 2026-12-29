import { API_BASE_URL } from "../config";

export default async function getAIHint({
  problem,
  code,
  language,
  hintLevel,
  previousHints,
}) {
  const response = await fetch(`${API_BASE_URL}/ai/hints/`, {
    method: "POST",
    body: JSON.stringify({ problem, code, language, hintLevel, previousHints }),
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    throw new Error(`Execution request failed: ${response.status}`);
  }

  const result = await response.json();
  return result.hint;
}
