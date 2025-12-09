import React, { useState, useEffect, useCallback, useRef } from 'react';
import io from 'socket.io-client';
import Board from './components/Board';
import { BOARD_SIZE, EMPTY, BLACK, WHITE, checkWin, getBestMove } from './logic/gameLogic';

// ... (imports remain same)
// Connect to server
const SOCKET_URL = `http://${window.location.hostname}:3001`;

function App() {
  const [board, setBoard] = useState(Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY)));
  const [gameOver, setGameOver] = useState(false);
  const [winner, setWinner] = useState(null);
  const [currentPlayer, setCurrentPlayer] = useState(BLACK);
  const [isAiTurn, setIsAiTurn] = useState(false);

  const [gameMode, setGameMode] = useState(null); // 'PvE' | 'PvP' | 'Network' | null
  const [scores, setScores] = useState({ [BLACK]: 0, [WHITE]: 0 });

  // Network State
  const [socket, setSocket] = useState(null);
  const [roomId, setRoomId] = useState('');
  const [networkStatus, setNetworkStatus] = useState(''); // 'connected', 'waiting', 'full', 'disconnected'
  const [myColor, setMyColor] = useState(null); // BLACK or WHITE
  const [inputRoomId, setInputRoomId] = useState('');

  // New States for Room List and Name
  const [userName, setUserName] = useState('');
  const [isNameSet, setIsNameSet] = useState(false);
  const [availableRooms, setAvailableRooms] = useState([]);
  const [opponentName, setOpponentName] = useState('Opponent');

  // Initialize socket on Network mode
  useEffect(() => {
    if (gameMode === 'Network' && !socket) {
      const newSocket = io(SOCKET_URL);
      setSocket(newSocket);

      newSocket.on('connect', () => {
        console.log('Connected to server');
      });

      newSocket.on('room_list', (rooms) => {
        setAvailableRooms(rooms);
      });

      newSocket.on('player_assigned', ({ color, name }) => {
        setMyColor(color);
        setNetworkStatus('waiting');
      });

      newSocket.on('room_full', () => {
        alert('Room is full!');
        setNetworkStatus(''); // Back to list
      });

      newSocket.on('error', (msg) => {
        alert(msg);
      });

      newSocket.on('game_start', ({ players }) => {
        setNetworkStatus('playing');
        const opponent = players.find(p => p.name !== userName);
        if (opponent) setOpponentName(opponent.name);
        alert('Game Started!');
      });

      newSocket.on('receive_move', (data) => {
        const { x, y, player } = data;

        // Apply move
        setBoard(prev => {
          const newBoard = prev.map(row => [...row]);
          newBoard[y][x] = player;

          if (checkWin(newBoard, x, y, player)) {
            setGameOver(true);
            setWinner(player);
            setScores(s => ({ ...s, [player]: s[player] + 1 }));
          }
          return newBoard;
        });

        setCurrentPlayer(player === BLACK ? WHITE : BLACK);
      });

      newSocket.on('reset_game', () => {
        setBoard(Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY)));
        setGameOver(false);
        setWinner(null);
        setCurrentPlayer(BLACK);
      });

      newSocket.on('opponent_left', () => {
        alert('Opponent disconnected.');
        setNetworkStatus('disconnected');
        setGameOver(true);
      });
    }

    // Cleanup
    return () => {
      if (socket && gameMode !== 'Network') {
        socket.disconnect();
        setSocket(null);
      }
    }
  }, [gameMode, socket, userName]);

  const createRoom = () => {
    if (inputRoomId && socket && userName) {
      setRoomId(inputRoomId);
      socket.emit('create_room', { roomId: inputRoomId, name: userName });
    }
  };

  const joinRoom = (id) => {
    if (socket && userName) {
      setRoomId(id);
      socket.emit('join_room', { roomId: id, name: userName });
    }
  };

  const handleCellClick = useCallback((x, y) => {
    // ... (Existing PvE and PvP logic unchanged)
    if (gameOver || board[y][x] !== EMPTY) return;

    // PvE Logic
    if (gameMode === 'PvE') {
      if (isAiTurn) return;

      const newBoard = board.map(row => [...row]);
      newBoard[y][x] = BLACK;
      setBoard(newBoard);

      if (checkWin(newBoard, x, y, BLACK)) {
        setGameOver(true);
        setWinner(BLACK);
        setScores(prev => ({ ...prev, [BLACK]: prev[BLACK] + 1 }));
        return;
      }
      setIsAiTurn(true);
      return;
    }

    // PvP Logic
    if (gameMode === 'PvP') {
      const player = currentPlayer;
      const newBoard = board.map(row => [...row]);
      newBoard[y][x] = player;
      setBoard(newBoard);

      if (checkWin(newBoard, x, y, player)) {
        setGameOver(true);
        setWinner(player);
        setScores(prev => ({ ...prev, [player]: prev[player] + 1 }));
        return;
      }
      setCurrentPlayer(player === BLACK ? WHITE : BLACK);
      return;
    }

    // Network Logic
    if (gameMode === 'Network') {
      if (networkStatus !== 'playing') return;
      if (myColor !== currentPlayer) return; // Not my turn

      const newBoard = board.map(row => [...row]);
      newBoard[y][x] = myColor;
      setBoard(newBoard);

      socket.emit('make_move', { roomId, x, y, player: myColor });

      if (checkWin(newBoard, x, y, myColor)) {
        setGameOver(true);
        setWinner(myColor);
        setScores(prev => ({ ...prev, [myColor]: prev[myColor] + 1 }));
        return;
      }
      setCurrentPlayer(myColor === BLACK ? WHITE : BLACK);
    }

  }, [board, gameOver, isAiTurn, gameMode, currentPlayer, networkStatus, myColor, socket, roomId]);

  // AI Effect ... (Unchanged)
  useEffect(() => {
    if (gameMode === 'PvE' && isAiTurn && !gameOver) {
      const timer = setTimeout(() => {
        const move = getBestMove(board, WHITE);
        if (move) {
          const { x, y } = move;
          setBoard(prev => {
            const newBoard = prev.map(row => [...row]);
            newBoard[y][x] = WHITE;
            if (checkWin(newBoard, x, y, WHITE)) {
              setGameOver(true);
              setWinner(WHITE);
              setScores(prev => ({ ...prev, [WHITE]: prev[WHITE] + 1 }));
            }
            return newBoard;
          });
        }
        setIsAiTurn(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [isAiTurn, gameOver, board, gameMode]);

  const playAgain = () => {
    if (gameMode === 'Network') {
      socket.emit('restart_game', roomId);
      return;
    }
    setBoard(Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY)));
    setGameOver(false);
    setWinner(null);
    setIsAiTurn(false);
    setCurrentPlayer(BLACK);
  };

  const resetAll = () => {
    // Disconnect socket if exists
    if (socket) socket.disconnect();
    setSocket(null);

    setBoard(Array(BOARD_SIZE).fill(null).map(() => Array(BOARD_SIZE).fill(EMPTY)));
    setGameOver(false);
    setWinner(null);
    setIsAiTurn(false);
    setCurrentPlayer(BLACK);
    setScores({ [BLACK]: 0, [WHITE]: 0 });
    setGameMode(null);
    setNetworkStatus('');
    setMyColor(null);
    // setIsNameSet(false); // Keep name set for convenience
  };

  if (!gameMode) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100vh', justifyContent: 'center' }}>
        <h1>Five-In-A-Row</h1>
        <div style={{ display: 'flex', gap: '20px', marginTop: '30px', flexDirection: 'column' }}>
          <div style={{ display: 'flex', gap: '20px' }}>
            <button onClick={() => setGameMode('PvE')} style={{ fontSize: '1.2em', padding: '1em 2em' }}>
              Play vs Computer
            </button>
            <button onClick={() => setGameMode('PvP')} style={{ fontSize: '1.2em', padding: '1em 2em' }}>
              Local PvP
            </button>
          </div>
          <button onClick={() => setGameMode('Network')} style={{ fontSize: '1.2em', padding: '1em 2em', backgroundColor: '#0056b3' }}>
            Network Play (LAN)
          </button>
        </div>
      </div>
    );
  }

  // Network: Name Input Screen
  if (gameMode === 'Network' && !isNameSet) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100vh', justifyContent: 'center' }}>
        <h1>Enter Your Name</h1>
        <input
          type="text"
          placeholder="Your Name"
          value={userName}
          onChange={(e) => setUserName(e.target.value)}
          style={{ padding: '10px', fontSize: '1.2em', marginBottom: '20px', borderRadius: '5px' }}
        />
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={resetAll} style={{ backgroundColor: '#333' }}>Back</button>
          <button onClick={() => { if (userName.trim()) setIsNameSet(true); }} disabled={!userName.trim()}>
            Continue
          </button>
        </div>
      </div>
    );
  }

  // Network: Room List & Join Screen
  if (gameMode === 'Network' && !networkStatus && !myColor) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100vh', justifyContent: 'center', maxWidth: '800px', margin: '0 auto' }}>
        <h1>Available Rooms</h1>
        <p>Welcome, {userName}</p>

        <div style={{ width: '100%', marginBottom: '20px', border: '1px solid #444', borderRadius: '8px', padding: '10px', background: '#222', minHeight: '200px' }}>
          {availableRooms.length === 0 ? (
            <p style={{ color: '#888' }}>No rooms founded. Create one below!</p>
          ) : (
            availableRooms.map(room => (
              <div key={room.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px', borderBottom: '1px solid #333' }}>
                <div style={{ textAlign: 'left' }}>
                  <strong>{room.id}</strong> (Host: {room.hostName})
                  <br />
                  <span style={{ fontSize: '0.8em', color: room.status === 'playing' ? 'red' : 'green' }}>
                    {room.status === 'playing' ? 'Playing' : 'Waiting'}
                  </span>
                </div>
                {room.status === 'waiting' && (
                  <button onClick={() => joinRoom(room.id)} style={{ padding: '5px 15px', fontSize: '0.9em' }}>
                    Join
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="New Room Name"
            value={inputRoomId}
            onChange={(e) => setInputRoomId(e.target.value)}
            style={{ padding: '10px', fontSize: '1em', borderRadius: '5px' }}
          />
          <button onClick={createRoom} disabled={!inputRoomId.trim()}>Create Room</button>
        </div>
        <button onClick={resetAll} style={{ marginTop: '30px', backgroundColor: '#333' }}>Back to Menu</button>
      </div>
    );
  }

  // Network: Waiting Screen
  if (gameMode === 'Network' && networkStatus === 'waiting') {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100vh', justifyContent: 'center' }}>
        <h1>Waiting for Opponent...</h1>
        <p>Room: {roomId}</p>
        <p>You are: <strong>{userName}</strong> ({myColor === BLACK ? 'Black' : 'White'})</p>
        <p className="loading-dots">Waiting for someone to join...</p>
        <button onClick={resetAll} style={{ marginTop: '20px', backgroundColor: '#333' }}>Cancel</button>
      </div>
    );
  }

  // Network: Playing UI Header Adjustment
  const isNetworkGame = gameMode === 'Network';
  const getNetworkStatusMsg = () => {
    if (myColor === currentPlayer) return `Your Turn (${myColor === BLACK ? 'Black' : 'White'})`;
    return `${opponentName}'s Turn`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100vh', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', top: '20px', right: '20px', display: 'flex', gap: '20px' }}>
        <div style={{ textAlign: 'center' }}>
          <div>{isNetworkGame && myColor === BLACK ? userName : 'Black'}</div>
          <div style={{ fontSize: '1.5em', fontWeight: 'bold' }}>{scores[BLACK]}</div>
        </div>
        <div style={{ textAlign: 'center' }}>
          <div>{isNetworkGame && myColor === WHITE ? userName : (isNetworkGame && opponentName ? opponentName : 'White')}</div>
          <div style={{ fontSize: '1.5em', fontWeight: 'bold' }}>{scores[WHITE]}</div>
        </div>
      </div>

      <h1>Five-In-A-Row</h1>

      <div style={{ marginBottom: '20px' }}>
        {gameOver ? (
          <h2 style={{ color: winner === BLACK ? '#4caf50' : '#f44336' }}>
            {gameMode === 'PvE'
              ? (winner === BLACK ? 'You Win!' : 'AI Wins!')
              : (winner === BLACK ? 'Black Wins!' : 'White Wins!')
            }
          </h2>
        ) : (
          <h2>
            {gameMode === 'PvE' && (isAiTurn ? 'AI is thinking...' : 'Your Turn (Black)')}
            {gameMode === 'PvP' && (currentPlayer === BLACK ? 'Black\'s Turn' : 'White\'s Turn')}
            {isNetworkGame && getNetworkStatusMsg()}
          </h2>
        )}
      </div>

      <Board
        board={board}
        onCellClick={handleCellClick}
        disabled={
          gameOver ||
          (gameMode === 'PvE' && isAiTurn) ||
          (gameMode === 'Network' && myColor !== currentPlayer)
        }
      />

      <div style={{ display: 'flex', gap: '15px', marginTop: '30px' }}>
        <button onClick={playAgain} disabled={gameMode === 'Network' && !gameOver}>
          {gameMode === 'Network' ? 'Rematch' : 'Play Again'}
        </button>
        <button onClick={resetAll} style={{ backgroundColor: '#2a2a2a' }}>
          Leave / Change Mode
        </button>
      </div>
    </div>
  );
}

export default App;
