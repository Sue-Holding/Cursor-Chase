import { WebSocketServer } from "ws";
import crypto from "crypto";

const PORT = 8080
const wss = new WebSocketServer({ port: PORT })
const players = new Map()

// this will pick a random color from a list
const COLORS = ["red", "blue", "green", "purple", "orange", "teal", "pink"];
const getRandomColor = () => COLORS[Math.floor(Math.random() * COLORS.length)];

// this will pick a random name for the players
const ADJECTIVES = ["Funky", "Sneaky", "Bouncy", "Wobbly", "Shiny", "Zippy", "Groovy", "Cosmic", "Chill", "Spicy"];
const NOUNS = ["Banana", "Unicorn", "Robot", "Wizard", "Ninja", "Panda", "Taco", "Otter", "Sloth", "DiscoBall"];
const getRandomName = () =>
  `${ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)]} ${
    NOUNS[Math.floor(Math.random() * NOUNS.length)]
  }`;

// frontend will render from this
const broadcastState = () => {
    const gameState = {
        type: "state",
        players: Array.from(players.values()),
    };

    const message = JSON.stringify(gameState);

    wss.clients.forEach((client) => {
        if (client.readyState === client.OPEN) {
            client.send(message);
        }
    });
};

wss.on("connection", (ws) => {
    const newPlayer = {
        id: crypto.randomUUID(),
        // name: `Player-${Math.random() * 10}`,
        name: getRandomName(),
        color: getRandomColor(),
        x: 0,
        y: 0
    };

    players.set(newPlayer.id, newPlayer);
    ws.playerId = newPlayer.id;   //adds the new player id to ws in the map

    console.log("A connection has been established!", newPlayer.id);
    
    // ws.send("hej hej")
    ws.send(JSON.stringify({ type: "init", ...newPlayer }));

    ws.on("message", (data) => {
        // msg fron frontend
        const parsedData = JSON.parse(data,toString());

        if (parsedData.type === 'position') {
            const player = players.get(parsedData.playerId);

            if (player) {
                player.x = parsedData.x;
                player.y = parsedData.y;

                broadcastState();
            }
        }

        console.log("Message from client: ", parsedData);

    });

    ws.on("close", (code) => {
        console.log("Client has disconnected!");
        players.delete(ws.playerId);
        broadcastState();
        // from the server
    });
});

console.log("Socket listening on port: ", PORT);