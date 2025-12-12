import React, { useState, useEffect } from "react";
import EditorComponent from "./components/EditorComponent";
import RoomSelection from "./components/RoomSelection";
import "./App.css";

function App() {
  const [roomId, setRoomId] = useState(null);
  const [username, setUsername] = useState("");
  const [language, setLanguage] = useState("javascript");

  // Check if user is already in a room
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const roomParam = urlParams.get("room");
    const userParam = urlParams.get("user");

    if (roomParam) {
      setRoomId(roomParam);
    }

    if (userParam) {
      setUsername(userParam);
    }
  }, []);

  const handleJoinRoom = (room, user) => {
    setRoomId(room);
    setUsername(user);
    // Update URL without refreshing
    window.history.pushState({}, "", `/?room=${room}&user=${user}`);
  };

  const handleLeaveRoom = () => {
    setRoomId(null);
    setUsername("");
    window.history.pushState({}, "", "/");
  };

  return (
    <div className="App">
      {!roomId ? (
        <RoomSelection onJoinRoom={handleJoinRoom} />
      ) : (
        <div className="editor-container">
          <header className="editor-header">
            <h1>Coding Interview Room: {roomId}</h1>
            <div className="header-controls">
              <span>User: {username}</span>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="language-select"
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
                <option value="html">HTML</option>
                <option value="css">CSS</option>
              </select>
              <button onClick={handleLeaveRoom} className="leave-btn">
                Leave Room
              </button>
            </div>
          </header>

          <EditorComponent
            roomId={roomId}
            username={username}
            language={language}
          />
        </div>
      )}
    </div>
  );
}

export default App;
