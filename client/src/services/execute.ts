type ExecuteCodeInput = {
  roomId: string;
  code: string;
  language: string;
  stdin: string;
};

type ExecuteCodeResponse = {
  executionId: string;
};

export default async function executeCode({
  roomId,
  code,
  language,
  stdin,
}: ExecuteCodeInput): Promise<string> {
  const response = await fetch("http://localhost:5000/execute", {
    method: "POST",
    body: JSON.stringify({
      roomId,
      code,
      language,
      stdin,
    }),
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    throw new Error(`Execution request failed: ${response.status}`);
  }

  const result: ExecuteCodeResponse = await response.json();
  return result.executionId;
}

export type ExecutionResult = {
  stdout: string | null;
  stderr: string | null;
  compile_output: string | null;
  message: string | null;
  time: string | null;
  memory: number | null;
  status: {
    id: number;
    description: string;
  };
};

export async function pollExecution(
  executionId: string,
): Promise<ExecutionResult> {
  const maxPollingDuration = 30_000;
  const pollingInterval = 1000;
  const startTime = Date.now();

  while (Date.now() - startTime < maxPollingDuration) {
    await new Promise((resolve) => setTimeout(resolve, pollingInterval));

    const response = await fetch(
      `http://localhost:5000/execute/${encodeURIComponent(executionId)}`,
    );

    if (!response.ok) {
      throw new Error(`Failed to fetch execution: ${response.status}`);
    }

    const result: ExecutionResult = await response.json();

    // Still waiting for Judge0
    if (result.status.id === 1 || result.status.id === 2) {
      continue;
    }

    // Execution has reached a terminal status
    return result;
  }

  throw new Error("Execution timed out");
}
