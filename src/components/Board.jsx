import React from 'react';
import Stone from './Stone';
import { BOARD_SIZE } from '../logic/gameLogic';

const Board = ({ board, onCellClick, disabled }) => {
    // Grid style
    // We need 15x15 lines.
    // The board is the container. The lines can be drawn with gradients or just simple divs.
    // A cleaner approach for Go board is to have cells (divs) and draw lines inside them?
    // Or draw lines on the background of the container.

    // Standard CSS grid is easiest for placement.

    const finish = '#e3c08d';

    const boardStyle = {
        display: 'grid',
        gridTemplateColumns: `repeat(${BOARD_SIZE}, 1fr)`,
        gridTemplateRows: `repeat(${BOARD_SIZE}, 1fr)`,
        width: 'min(90vw, 600px)',
        height: 'min(90vw, 600px)',
        backgroundColor: finish, // Wood color
        padding: '10px',
        boxShadow: '0 10px 20px rgba(0,0,0,0.5)',
        position: 'relative',
        // Wood texture simulation (optional)
        backgroundImage: `
      linear-gradient(45deg, rgba(0,0,0,0.03) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.03) 75%, rgba(0,0,0,0.03)),
      linear-gradient(45deg, rgba(0,0,0,0.03) 25%, transparent 25%, transparent 75%, rgba(0,0,0,0.03) 75%, rgba(0,0,0,0.03))
    `,
        backgroundSize: '20px 20px',
        backgroundPosition: '0 0, 10px 10px'
    };

    // We need to draw the lines. 
    // We can render a background grid of lines.
    // The stones are placed ON intersections.

    // Actually, if we use a grid of cells, the clicks are on cells.
    // In Go/Gomoku, stones are on INTERSECTIONS.
    // So a 15x15 board has 15x15 intersections.
    // If we make a grid of 15x15 cells, placing a stone in a cell visually looks like placing it in the square.
    // To make it look like intersections, we can draw the lines such that they cross the center of each cell.

    return (
        <div style={boardStyle}>
            {board.map((row, y) => (
                row.map((cell, x) => (
                    <BoardIntersection
                        key={`${x}-${y}`}
                        x={x}
                        y={y}
                        value={cell}
                        onClick={() => !disabled && onCellClick(x, y)}
                    />
                ))
            ))}
        </div>
    );
};

const BoardIntersection = ({ x, y, value, onClick }) => {
    const isTop = y === 0;
    const isBottom = y === BOARD_SIZE - 1;
    const isLeft = x === 0;
    const isRight = x === BOARD_SIZE - 1;

    // Draw lines using absolute positioning or background gradients within the cell
    // Line color
    const lineColor = '#5d4037';
    const thickness = '1px';

    const cellStyle = {
        position: 'relative',
        width: '100%',
        height: '100%',
        cursor: value === 0 ? 'pointer' : 'default',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center'
    };

    // Horizontal line
    const hLine = {
        position: 'absolute',
        top: '50%',
        left: isLeft ? '50%' : '0',
        right: isRight ? '50%' : '0',
        height: thickness,
        backgroundColor: lineColor,
        zIndex: 0
    };

    // Vertical line
    const vLine = {
        position: 'absolute',
        left: '50%',
        top: isTop ? '50%' : '0',
        bottom: isBottom ? '50%' : '0',
        width: thickness,
        backgroundColor: lineColor,
        zIndex: 0
    };

    // Star points (Hoshi) - usually at 3,3; 3,11; 7,7 etc on 15x15? 
    // 15x15 usually has star points at 3,11 (4th line) and center (7,7 ie 8th line)
    // Indices: 3, 11 (0-indexed: 3, 11). Center: 7.
    const isStarPoint = (x === 3 || x === 11 || x === 7) && (y === 3 || y === 11 || y === 7);

    const starPointStyle = {
        position: 'absolute',
        width: '6px',
        height: '6px',
        borderRadius: '50%',
        backgroundColor: lineColor,
        zIndex: 1
    };

    return (
        <div style={cellStyle} onClick={onClick}>
            <div style={hLine}></div>
            <div style={vLine}></div>
            {isStarPoint && <div style={starPointStyle} />}
            <div style={{ zIndex: 2, width: '100%', height: '100%' }}>
                <Stone type={value} />
            </div>
        </div>
    );
};

export default Board;
