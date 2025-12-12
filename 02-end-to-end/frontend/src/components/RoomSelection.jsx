import React, { useState, useCallback } from "react";
import "./RoomSelection.css";

const RoomSelection = ({ onJoinRoom }) => {
  const [roomId, setRoomId] = useState("");
  const [username, setUsername] = useState("");
  const [isCopied, setIsCopied] = useState(false);

  const handleCreateRoom = () => {
    // Generate a random room ID if none is provided
    const newRoomId =
      roomId || Math.random().toString(36).substring(2, 8).toUpperCase();
    if (username.trim()) {
      onJoinRoom(newRoomId, username.trim());
    }
  };

  const handleJoinExisting = () => {
    if (roomId.trim() && username.trim()) {
      onJoinRoom(roomId.trim(), username.trim());
    }
  };

  // Function to copy room link to clipboard
  const copyRoomLink = useCallback(() => {
    if (!roomId.trim() || !username.trim()) {
      alert("Please enter a room ID and your name first");
      return;
    }

    const roomLink = `${window.location.origin}${window.location.pathname}?room=${roomId}&user=${encodeURIComponent(username)}`;
    navigator.clipboard
      .writeText(roomLink)
      .then(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
      })
      .catch((err) => {
        console.error("Failed to copy link: ", err);
        alert(
          "Failed to copy link. Please manually copy the URL from the address bar.",
        );
      });
  }, [roomId, username]);

  return (
    <div className="room-selection">
      <div className="room-card">
        <h2>Online Coding Interview Platform</h2>
        <p>Create a new room or join an existing one</p>

        <div className="input-group">
          <label htmlFor="username">Your Name:</label>
          <input
            type="text"
            id="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter your name"
            className="input-field"
          />
        </div>

        <div className="input-group">
          <label htmlFor="roomId">Room ID (optional):</label>
          <input
            type="text"
            id="roomId"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value.toUpperCase())}
            placeholder="Leave blank to create new room"
            className="input-field"
          />
        </div>

        <div className="button-group">
          <button
            onClick={handleCreateRoom}
            disabled={!username.trim()}
            className="btn-primary"
          >
            {roomId ? "Join Room" : "Create Room"}
          </button>
          {roomId && (
            <button
              onClick={copyRoomLink}
              disabled={!roomId.trim() || !username.trim()}
              className={isCopied ? "btn-success" : "btn-copy"}
            >
              {isCopied ? "✓ Copied!" : "Copy Link"}
            </button>
          )}
        </div>

        {roomId && (
          <div className="share-info">
            <p>
              <strong>Share this link with your interview candidate:</strong>
            </p>
            <div className="link-preview">
              {`${window.location.hostname}${window.location.pathname}?room=${roomId}&user=${encodeURIComponent(username)}`}
            </div>
          </div>
        )}

        <div className="instructions">
          <h3>How to use:</h3>
          <ol>
            <li>
              {roomId
                ? "Share the room link with your interview candidate"
                : "Create a new room or enter an existing room ID"}
            </li>
            <li>Both parties will see real-time code updates</li>
            <li>Supports multiple programming languages</li>
            <li>Click "Run Code" to execute the code snippet</li>
          </ol>
        </div>
      </div>
    </div>
  );
};

export default RoomSelection;
