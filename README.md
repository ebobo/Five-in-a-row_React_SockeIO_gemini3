# Five-in-a-row (Gomoku) Web Game

A modern, web-based implementation of the classic board game "Five-In-A-Row" (Gomoku). This project supports Single Player (PvE), Local Multiplayer (PvP), and Local Network Multiplayer (LAN).

## 🛠 Technologies Used

### Frontend
- **React**: Component-based UI library for building the game interface.
- **Vite**: Next-generation frontend tooling for fast development and building.
- **Vanilla CSS**: Custom styling for a high-fidelity, "Go board" aesthetic without heavy frameworks.
- **Socket.io-client**: For real-time communication with the game server.

### Backend
- **Node.js**: Runtime environment for the server.
- **Express**: Minimal web framework for handling server requests.
- **Socket.io**: Enables real-time, bi-directional event-based communication.

## 🏗 Architecture Design

The application follows a **Client-Server architecture** designed for real-time interaction.

### 1. Frontend (The Client)
The frontend is a Single Page Application (SPA) built with React. It handles:
- **Game State**: Manages the board state (15x15 grid), turn logic, and win detection.
- **Rendering**: Draws the authentic wood-texture board and 3D-styled stones using CSS.
- **Game Modes**:
    - *PvE*: Runs a heuristic-based AI directly in the browser to calculate moves.
    - *PvP*: Manages local state for two players sharing a device.
    - *Network*: acts as a "dumb terminal" that sends moves to the server and updates state based on server events.

### 2. Backend (The Server)
The backend is a lightweight Node.js/Express application running a Socket.io server. It acts as a **Signaling and State Relay Service**:
- **Room Management**: Allows users to create, join, and list game rooms.
- **Event Relaying**: When one player makes a move, the server broadcasts that move to the opponent in the specific room.
- **Connection Handling**: Manages user sessions (disconnects, reconnects) and assigns roles (Black/Host vs White/Guest) based on join order.

### Data Flow (Network Mode)
1.  **Join**: Client connects -> Requests Room List -> Joins Room -> Server assigns Color.
2.  **Move**: Client A clicks board -> Frontend validates -> Emits `make_move` event to Server.
3.  **Sync**: Server receives `make_move` -> Broadcasts `receive_move` to Client B (and Client A for confirmation).
4.  **Update**: Both clients update their local board state to reflect the new move.

## 🚀 How to Run

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Project

**Option A: Single Player / Local PvP only**
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

**Option B: Network Multiplayer**
You need to run both the server and the client.

**Terminal 1 (Server):**
```bash
node server/index.js
```

**Terminal 2 (Client):**
```bash
npm run dev -- --host
```

- **Host (Player 1)**: Open the game using your local IP (e.g., `http://192.168.1.X:5173`). Create a room.
- **Guest (Player 2)**: Open the game using the Host's IP. Enter the room name to join.

## 📂 Project Structure

```
├── public/             # Static assets
├── server/             # Backend Code
│   └── index.js        # Entry point for Socket.io server
├── src/                # Frontend Code
│   ├── components/     # React Components (Board, Stone)
│   ├── logic/          # Game Rules (Win check, AI)
│   ├── App.jsx         # Main Controller & Logic Integration
│   └── main.jsx        # Entry point
└── package.json        # Dependencies and scripts
```
