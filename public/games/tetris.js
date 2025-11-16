// Tetris Game
export default function initTetris(container, updateScore) {
    const canvas = document.createElement('canvas');
    canvas.width = 300;
    canvas.height = 600;
    container.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    const blockSize = 30;
    const cols = canvas.width / blockSize;
    const rows = canvas.height / blockSize;
    
    let board = Array(rows).fill().map(() => Array(cols).fill(0));
    let score = 0;
    let currentPiece = null;
    let dropTime = 0;
    let dropInterval = 1000;
    
    const pieces = [
        [[1,1,1,1]], // I
        [[1,1],[1,1]], // O
        [[0,1,0],[1,1,1]], // T
        [[0,1,1],[1,1,0]], // S
        [[1,1,0],[0,1,1]], // Z
        [[1,0,0],[1,1,1]], // J
        [[0,0,1],[1,1,1]]  // L
    ];
    
    function createPiece() {
        const type = pieces[Math.floor(Math.random() * pieces.length)];
        return {
            matrix: type,
            x: Math.floor(cols / 2) - Math.floor(type[0].length / 2),
            y: 0
        };
    }
    
    function draw() {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        drawBoard();
        if (currentPiece) drawPiece(currentPiece);
        drawScore();
    }
    
    function drawBoard() {
        for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
                if (board[y][x]) {
                    ctx.fillStyle = '#0f0';
                    ctx.fillRect(x * blockSize, y * blockSize, blockSize - 1, blockSize - 1);
                }
            }
        }
    }
    
    function drawPiece(piece) {
        ctx.fillStyle = '#00f';
        piece.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    ctx.fillRect(
                        (piece.x + x) * blockSize,
                        (piece.y + y) * blockSize,
                        blockSize - 1,
                        blockSize - 1
                    );
                }
            });
        });
    }
    
    function drawScore() {
        ctx.fillStyle = '#fff';
        ctx.font = '20px Arial';
        ctx.fillText(`Score: ${score}`, 10, 30);
    }
    
    function collide(piece, offsetX = 0, offsetY = 0) {
        for (let y = 0; y < piece.matrix.length; y++) {
            for (let x = 0; x < piece.matrix[y].length; x++) {
                if (piece.matrix[y][x]) {
                    const newX = piece.x + x + offsetX;
                    const newY = piece.y + y + offsetY;
                    
                    if (newX < 0 || newX >= cols || newY >= rows) return true;
                    if (newY >= 0 && board[newY][newX]) return true;
                }
            }
        }
        return false;
    }
    
    function merge(piece) {
        piece.matrix.forEach((row, y) => {
            row.forEach((value, x) => {
                if (value) {
                    board[piece.y + y][piece.x + x] = 1;
                }
            });
        });
    }
    
    function clearLines() {
        let linesCleared = 0;
        for (let y = rows - 1; y >= 0; y--) {
            if (board[y].every(cell => cell === 1)) {
                board.splice(y, 1);
                board.unshift(Array(cols).fill(0));
                linesCleared++;
                y++;
            }
        }
        if (linesCleared > 0) {
            score += linesCleared * 100;
            updateScore(score);
        }
    }
    
    function dropPiece() {
        if (!currentPiece) {
            currentPiece = createPiece();
            if (collide(currentPiece)) {
                alert(`Game Over! Score: ${score}`);
                board = Array(rows).fill().map(() => Array(cols).fill(0));
                score = 0;
                updateScore(0);
            }
            return;
        }
        
        if (collide(currentPiece, 0, 1)) {
            merge(currentPiece);
            clearLines();
            currentPiece = null;
        } else {
            currentPiece.y++;
        }
    }
    
    function rotate(piece) {
        const rotated = piece.matrix[0].map((_, i) =>
            piece.matrix.map(row => row[i]).reverse()
        );
        return { ...piece, matrix: rotated };
    }
    
    function handleKeyPress(e) {
        if (!currentPiece) return;
        
        if (e.keyCode === 37) { // Left
            if (!collide(currentPiece, -1, 0)) currentPiece.x--;
        } else if (e.keyCode === 39) { // Right
            if (!collide(currentPiece, 1, 0)) currentPiece.x++;
        } else if (e.keyCode === 40) { // Down
            if (!collide(currentPiece, 0, 1)) currentPiece.y++;
        } else if (e.keyCode === 38) { // Up (rotate)
            const rotated = rotate(currentPiece);
            if (!collide(rotated)) currentPiece = rotated;
        }
    }
    
    document.addEventListener('keydown', handleKeyPress);
    
    let lastTime = 0;
    function gameLoop(time = 0) {
        const deltaTime = time - lastTime;
        lastTime = time;
        
        dropTime += deltaTime;
        if (dropTime > dropInterval) {
            dropPiece();
            dropTime = 0;
        }
        
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    gameLoop();
}


