import React, { useState, useEffect } from "react";
import MonacoEditor from "@monaco-editor/react";
import WebSocketService from "../services/WebSocketService";
import ApiService from "../services/ApiService";
import WasmExecutionService from "../services/WasmExecutionService";
import "./EditorComponent.css";

const EditorComponent = ({ roomId, username, language }) => {
  const [code, setCode] = useState(
    '// Write your code here\nfunction helloWorld() {\n  console.log("Hello, world!");\n}',
  );
  const [output, setOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [usersInRoom, setUsersInRoom] = useState([]);

  // Language to monaco language mapping
  const languageMap = {
    javascript: "javascript",
    python: "python",
    java: "java",
    cpp: "cpp",
    html: "html",
    css: "css",
  };

  // Initialize WebSocket connection
  useEffect(() => {
    // Subscribe to WebSocket events
    const handleCodeUpdate = (data) => {
      if (data.username !== username) {
        // In a real collaborative editor, you'd want to intelligently merge changes
        // For simplicity, we'll just update the code when someone else makes changes
        setCode(data.code);
        setOutput((prev) => `${prev}\n[${data.username}] Updated code`);
      }
    };

    const handleUserJoined = (data) => {
      setOutput((prev) => `${prev}\n${data.username} joined the room`);
      setUsersInRoom((prev) => [...prev, data.username]);
    };

    const handleUserLeft = (data) => {
      setOutput((prev) => `${prev}\n${data.username} left the room`);
      setUsersInRoom((prev) => prev.filter((user) => user !== data.username));
    };

    const handleExecutionResult = (data) => {
      setOutput(
        (prev) =>
          `${prev}\n--- Execution result from ${data.username} ---\n${data.result || data.error || "Completed"}`,
      );
    };

    const handleExecutionRequest = async (data) => {
      if (data.username !== username) {
        // Someone else requested execution, show their request
        setOutput(
          (prev) =>
            `${prev}\n[${data.username}] executed code in ${data.language}`,
        );
      }
    };

    WebSocketService.subscribe("code_update", handleCodeUpdate);
    WebSocketService.subscribe("user_joined", handleUserJoined);
    WebSocketService.subscribe("user_left", handleUserLeft);
    WebSocketService.subscribe("execution_result", handleExecutionResult);
    WebSocketService.subscribe("execution_request", handleExecutionRequest);

    // Connect to WebSocket
    WebSocketService.connect(
      roomId,
      username,
      () => {
        // Successfully connected
        WebSocketService.sendUserJoined(roomId, username);
        setOutput("Connected to room successfully!");
      },
      (error) => {
        console.error("WebSocket connection error:", error);
        setOutput(`Connection error: ${error.message || "Unknown error"}`);
      },
    );

    // Cleanup on unmount
    return () => {
      WebSocketService.unsubscribe("code_update", handleCodeUpdate);
      WebSocketService.unsubscribe("user_joined", handleUserJoined);
      WebSocketService.unsubscribe("user_left", handleUserLeft);
      WebSocketService.unsubscribe("execution_result", handleExecutionResult);
      WebSocketService.unsubscribe("execution_request", handleExecutionRequest);

      // Notify others that user is leaving
      WebSocketService.sendUserLeft(roomId, username);
      WebSocketService.disconnect();
    };
  }, [roomId, username]);

  // Handle code changes
  const handleCodeChange = (value) => {
    setCode(value || "");

    // Send code update to other users via WebSocket
    WebSocketService.sendCodeUpdate(roomId, username, value || "");
  };

  // Execute code
  const executeCode = async () => {
    setIsLoading(true);
    setOutput('Running code...');

    try {
      let result;

      // Use WASM execution based on language
      switch (language) {
        case 'javascript':
          result = await WasmExecutionService.executeJavaScript(code);
          break;

        case 'python':
          result = await WasmExecutionService.executePython(code);
          break;

        case 'java':
        case 'cpp':
          // For languages not supported in browser WASM, show message
          result = WasmExecutionService.executeUnsupported(language);
          break;

        default:
          result = WasmExecutionService.executeUnsupported(language);
          break;
      }

      setOutput(result.output);

      // Broadcast the execution result to other users if successful
      if (result.success) {
        WebSocketService.sendMessage({
          type: 'execution_result',
          roomId,
          username,
          result: result.output,
          timestamp: Date.now()
        });
      } else {
        // Broadcast execution error
        WebSocketService.sendMessage({
          type: 'execution_result',
          roomId,
          username,
          error: result.output,
          timestamp: Date.now()
        });
      }
    } catch (error) {
      const errorMessage = error.message || 'Execution failed';
      setOutput(`Execution error: ${errorMessage}`);

      // Broadcast execution error
      WebSocketService.sendMessage({
        type: 'execution_result',
        roomId,
        username,
        error: `Execution error: ${errorMessage}`,
        timestamp: Date.now()
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="editor-component">
      <div className="editor-pane">
        <MonacoEditor
          height="70vh"
          language={languageMap[language] || "javascript"}
          value={code}
          onChange={handleCodeChange}
          theme="vs-dark"
          options={{
            minimap: { enabled: true },
            scrollBeyondLastLine: false,
            fontSize: 14,
            automaticLayout: true,
            wordWrap: 'on',
            quickSuggestions: true,
            suggestOnTriggerCharacters: true,
            tabSize: 2,
            insertSpaces: true,
            autoClosingBrackets: 'always',
            formatOnType: true,
            formatOnPaste: true,
            // Syntax highlighting related options
            colorDecorators: true,
            folding: true,
            renderLineHighlight: 'all',
            renderWhitespace: 'boundary',
          }}
        />
      </div>

      <div className="controls-and-output">
        <div className="execution-controls">
          <button
            onClick={executeCode}
            disabled={isLoading}
            className="execute-btn"
          >
            {isLoading ? "Executing..." : "Run Code"}
          </button>
          <div className="users-list">
            <strong>Users in room:</strong>{" "}
            {usersInRoom.length > 0 ? usersInRoom.join(", ") : "Just you"}
          </div>
        </div>

        <div className="output-pane">
          <h3>Output:</h3>
          <pre>{output}</pre>
        </div>
      </div>
    </div>
  );
};

export default EditorComponent;
