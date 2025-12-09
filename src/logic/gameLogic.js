export const BOARD_SIZE = 15;
export const EMPTY = 0;
export const BLACK = 1; // User (usually plays first in Go, but we can stick to standard Gomoku rules where Black starts)
export const WHITE = 2; // AI

// Check if a move at (x, y) by player leads to a win
export function checkWin(board, x, y, player) {
    const directions = [
        [1, 0],   // Horizontal
        [0, 1],   // Vertical
        [1, 1],   // Diagonal \
        [1, -1]   // Diagonal /
    ];

    for (let [dx, dy] of directions) {
        let count = 1;

        // Check forward
        for (let i = 1; i < 5; i++) {
            const nx = x + dx * i;
            const ny = y + dy * i;
            if (nx >= 0 && nx < BOARD_SIZE && ny >= 0 && ny < BOARD_SIZE && board[ny][nx] === player) {
                count++;
            } else {
                break;
            }
        }

        // Check backward
        for (let i = 1; i < 5; i++) {
            const nx = x - dx * i;
            const ny = y - dy * i;
            if (nx >= 0 && nx < BOARD_SIZE && ny >= 0 && ny < BOARD_SIZE && board[ny][nx] === player) {
                count++;
            } else {
                break;
            }
        }

        if (count >= 5) return true;
    }
    return false;
}

// Simple heuristic AI
export function getBestMove(board, aiPlayer) {
    const opponent = aiPlayer === BLACK ? WHITE : BLACK;
    const size = board.length;
    let bestScore = -Infinity;
    let move = null;
    const center = Math.floor(size / 2);

    // Helper to evaluate a line segment
    const evaluateLine = (count, emptyEnds) => {
        if (count >= 5) return 100000;
        if (count === 4) {
            if (emptyEnds === 2) return 10000;
            if (emptyEnds === 1) return 1000;
        }
        if (count === 3) {
            if (emptyEnds === 2) return 1000;
            if (emptyEnds === 1) return 100;
        }
        if (count === 2) {
            if (emptyEnds === 2) return 100;
        }
        return 0;
    };

    // This is a very basic greedy strategy + defense. 
    // For a real good AI we need Minimax, but this works for a start.

    // Priority: 
    // 1. Win immediately
    // 2. Block opponent win
    // 3. Create open 4
    // 4. Block opponent open 4
    // ...

    // To make it efficient enough without full minimax, we search for specific patterns
    // or just score every empty cell.

    let candidates = [];

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (board[y][x] === EMPTY) {
                // Evaluate this move
                // Simple positional score (center is better)
                let score = size - Math.max(Math.abs(x - center), Math.abs(y - center));

                // Check offensive potential
                board[y][x] = aiPlayer;
                if (checkWin(board, x, y, aiPlayer)) score += 1000000;
                else score += evaluatePos(board, x, y, aiPlayer); // Simplified custom eval
                board[y][x] = EMPTY;

                // Check defensive importance (block opponent)
                board[y][x] = opponent;
                if (checkWin(board, x, y, opponent)) score += 500000; // Blocking a win is huge
                else score += evaluatePos(board, x, y, opponent) * 0.8; // Blocking good moves is also good
                board[y][x] = EMPTY;

                if (score > bestScore) {
                    bestScore = score;
                    move = { x, y };
                }
            }
        }
    }

    // If board is empty, play center
    if (!move) return { x: center, y: center };

    return move;
}

function evaluatePos(board, x, y, player) {
    let score = 0;
    const directions = [[1, 0], [0, 1], [1, 1], [1, -1]];

    for (let [dx, dy] of directions) {
        let count = 1;
        let blocked = 0;

        // Forward
        let i = 1;
        while (true) {
            const nx = x + dx * i;
            const ny = y + dy * i;
            if (nx < 0 || nx >= BOARD_SIZE || ny < 0 || ny >= BOARD_SIZE) {
                blocked++;
                break;
            }
            if (board[ny][nx] === player) {
                count++;
            } else if (board[ny][nx] !== EMPTY) {
                blocked++;
                break;
            } else {
                break; // Empty
            }
            i++;
        }

        // Backward
        i = 1;
        while (true) {
            const nx = x - dx * i;
            const ny = y - dy * i;
            if (nx < 0 || nx >= BOARD_SIZE || ny < 0 || ny >= BOARD_SIZE) {
                blocked++;
                break;
            }
            if (board[ny][nx] === player) {
                count++;
            } else if (board[ny][nx] !== EMPTY) {
                blocked++;
                break;
            } else {
                break; // Empty
            }
            i++;
        }

        if (blocked < 2) {
            if (count === 4) score += 10000;
            if (count === 3) score += 1000;
            if (count === 2) score += 100;
        }
    }
    return score;
}
