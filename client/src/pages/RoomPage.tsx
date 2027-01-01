import { useParams } from "react-router";
import Editor from "../components/Editor";
import AIHintPanel from "../components/AIHintPanel";
import { useState } from "react";
import { useRef } from "react";
import { useEffect } from "react";
import { useLocation } from "react-router";
import socket from "../services/socket";
import executeCode, { pollExecution } from "../services/execute";
import { API_BASE_URL } from "../config";

export default function RoomPage() {
  const location = useLocation();
  const { roomId } = useParams();
  const [code, setCode] = useState<string>("// type your code here");
  const [lang, setLang] = useState<string | null>(null);

  function handleCodeChange(value: string | undefined) {
    const newCode = value ?? "";
    setCode(newCode);
    socket.emit("editor:change", newCode, roomId);
  }

  const [isCopied, setIsCopied] = useState(false);
  const timerRef = useRef<number | null>(null);
  async function copyRoomLink() {
    try {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      await navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      timerRef.current = setTimeout(() => {
        setIsCopied(false);
        timerRef.current = null;
      }, 2000);
    } catch (error) {
      if (error instanceof Error) {
        console.error(error.message);
      }
    }
  }

  async function handleJoinRoom() {
    let room = location.state;

    if (!room) {
      const res = await fetch(`${API_BASE_URL}/rooms/${roomId}`, {
        method: "GET",
      });
      if (!res.ok) {
        return;
      }
      room = await res.json();
    }

    setLang(room.language);
    setCode(room.code);
    socket.emit("room:join", roomId);
  }

  const [connectionStatus, setConnectionStatus] = useState(
    socket.connected ? "Connected! 🟢" : "Not Connected! 🔴",
  );

  const [stdin, setStdin] = useState("");
  const [output, setOutput] = useState("");
  const [executionStatus, setExecutionStatus] = useState("Idle");
  async function handleRunCode() {
    try {
      setExecutionStatus("Running");
      setOutput("");
      const executionId = await executeCode({
        roomId: roomId!,
        code,
        language: lang!,
        stdin,
      });

      const result = await pollExecution(executionId);

      const finalOutput =
        result.compile_output ||
        result.stderr ||
        result.stdout ||
        result.message ||
        "Program executed successfully with no output.";

      setOutput(finalOutput);
      setExecutionStatus(result.status.description);
    } catch (error) {
      console.error("Execution failed:", error);
      setExecutionStatus("Error");
      setOutput(
        error instanceof Error ? error.message : "Something went wrong",
      );
    }
  }

  useEffect(() => {
    if (socket.connected) {
      console.log("socket connected already!");
      setConnectionStatus("Connected! 🟢");
      handleJoinRoom();
    }

    const handleConnect = () => {
      console.log("socket connected now!");
      setConnectionStatus("Connected! 🟢");
      handleJoinRoom();
    };

    const handleDisconnect = () => {
      console.log("socket disconnected");
      setConnectionStatus("Not Connected! 🔴");
    };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);

    const handleEditorChange = (recievedCode: string) => {
      setCode(recievedCode);
    };

    socket.on("editor:change", handleEditorChange);

    return () => {
      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("editor:change", handleEditorChange);
    };
  }, []);
  // if (!lang) return <p>Loading room...</p>;

  return (
    <>
      <h3>RoomPage</h3>
      <h4>RoomID = {roomId}</h4>
      <button onClick={copyRoomLink}>
        {!isCopied ? "Copy Link" : "copied!"}
      </button>
      <p>Connection: {connectionStatus}</p>
      <p>Language: {lang ?? "Loading..."}</p>
      <Editor
        code={code}
        onCodeChange={handleCodeChange}
        language={lang ?? "java"}
      />
      <textarea
        placeholder="input"
        value={stdin}
        onChange={(e) => setStdin(e.target.value)}
      ></textarea>
      <button onClick={handleRunCode} disabled={executionStatus === "Running"}>
        {executionStatus === "Running" ? "Running..." : "Run"}
      </button>
      <p>Execution Status: {executionStatus}</p>
      <div>
        <h6>Output</h6>
        <pre>{output || "Output will appear here..."}</pre>
      </div>
      <AIHintPanel code={code} language={lang ?? "java"} />
    </>
  );
}
