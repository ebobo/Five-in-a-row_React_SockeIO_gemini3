import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all origins for local network play
        methods: ["GET", "POST"]
    }
});

// Room state
// rooms[roomId] = {
//   id: roomId,
//   players: [{id: socketId, name: string, color: int}],
//   status: 'waiting' | 'playing'
// }
const rooms = {};

const broadcastRoomList = () => {
    // Convert rooms object to array for client
    const roomList = Object.values(rooms).map(r => ({
        id: r.id,
        hostName: r.players[0]?.name || 'Unknown',
        status: r.status,
        playerCount: r.players.length
    }));
    io.emit('room_list', roomList);
};

io.on('connection', (socket) => {
    console.log(`User Connected: ${socket.id}`);

    // Send current room list to new user
    broadcastRoomList();

    socket.on('create_room', ({ roomId, name }) => {
        if (rooms[roomId]) {
            socket.emit('error', 'Room already exists');
            return;
        }

        rooms[roomId] = {
            id: roomId,
            players: [{ id: socket.id, name, color: 1 }], // Host is Black (1)
            status: 'waiting'
        };

        socket.join(roomId);
        socket.emit('player_assigned', { color: 1, name });
        broadcastRoomList();
        console.log(`Room ${roomId} created by ${name}`);
    });

    socket.on('join_room', ({ roomId, name }) => {
        const room = rooms[roomId];

        if (!room) {
            socket.emit('error', 'Room not found');
            return;
        }

        if (room.players.length >= 2) {
            socket.emit('room_full');
            return;
        }

        socket.join(roomId);

        // Guest is White (2)
        room.players.push({ id: socket.id, name, color: 2 });
        room.status = 'playing';

        socket.emit('player_assigned', { color: 2, name });

        // Notify Host that opponent joined
        io.to(roomId).emit('game_start', {
            players: room.players
        });

        broadcastRoomList();
        console.log(`User ${name} joined room ${roomId}`);
    });

    socket.on('make_move', (data) => {
        // data: { roomId, x, y, player }
        socket.to(data.roomId).emit('receive_move', data);
    });

    socket.on('restart_game', (roomId) => {
        io.to(roomId).emit('reset_game');
    });

    socket.on('disconnect', () => {
        console.log('User Disconnected', socket.id);

        // Find room user was in
        let roomIdToDelete = null;

        for (const [id, room] of Object.entries(rooms)) {
            const playerIndex = room.players.findIndex(p => p.id === socket.id);
            if (playerIndex !== -1) {
                // Notify other player
                socket.to(id).emit('opponent_left');

                // If it was the host or if the room is now empty/broken, we might want to close it
                // For simplicity, if anyone leaves, we destroy the room or reset it.
                // Let's remove the room if the host leaves or just remove the player?
                // Standard simple logic: if anyone leaves during setup/game, room closes or resets.
                roomIdToDelete = id;
                break;
            }
        }

        if (roomIdToDelete) {
            delete rooms[roomIdToDelete];
            broadcastRoomList();
        }
    });
});

server.listen(3001, () => {
    console.log('SERVER RUNNING ON PORT 3001');
    console.log('To play on local network, make sure to use your local IP address instead of localhost on other devices.');
});
