import { useEffect, useRef, useState } from "react";
import "./App.css";

type Player = {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
};

type GameState = {
  players: Player[];
};

function App() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [connected, setConnected] = useState(false);
  const [currentPlayer, setCurrentPlayer] = useState<Player | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  // containerRef = document.getElementById('')

  useEffect(() => {
    const ws = new WebSocket("ws://localhost:8080");
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      console.log("Connected to server!");
    };

    ws.onclose = () => {
      setConnected(false);
      console.log("Disconnected from server!");
    };

    ws.onerror = (error) => {
      setConnected(false);
      console.error("Socket error: ", JSON.stringify(error));
    };

    ws.onmessage = (event) => {
      // Inkommande meddelande från backend

      const parsedMessage = JSON.parse(event.data);

      if (parsedMessage.type === "state") {
        const state = parsedMessage as GameState;

        setPlayers(state.players);
      }

      if (parsedMessage.type === "init") {
        const player = parsedMessage as Player;

        setCurrentPlayer(player);
      }
    };
  }, []);

  // Ska skicka våra uppdaterade koordinater till servern
  const sendPosition = (x: number, y: number) => {
    if (!wsRef.current || !currentPlayer) return;

    const message = JSON.stringify({
      type: "position",
      playerId: currentPlayer.id,
      x,
      y,
    });

    if (wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(message);
    }
  };

  const handleMouseMove = (
    event: React.MouseEvent<HTMLDivElement, MouseEvent>
  ) => {
    if (!containerRef.current) return;

    // Den storlek och position som våran div har i förhållande till viewport.
    const rect = containerRef.current.getBoundingClientRect();

    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Skicka till servern

    sendPosition(x, y);
  };

  return (
    <div className="app">
      <div className="header">
        <h1>Cursor Game – Chase each others mouse across the screen!</h1>

        <div
          className={`connection-status ${
            connected ? "connected" : "disconnected"
          }`}
        >
          {connected ? "🍏 Connected" : "🍎 Disconnected"}
        </div>
      </div>

      <div
        onMouseMove={handleMouseMove}
        ref={containerRef}
        className="game-area"
      >
        {players.map((player) => {
          const isCurrentPlayer = player.id === currentPlayer?.id;

          return (
            <div
              key={player.id}
              className={`cursor ${isCurrentPlayer ? "current-player" : ""}`}
              style={{
                left: player.x,
                top: player.y,
                backgroundColor: player.color,
              }}
            >
              <span className="cursor-name">
                {player.name} {isCurrentPlayer && "(You)"}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default App;