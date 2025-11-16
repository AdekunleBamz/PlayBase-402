// Breakout Game
export default function initBreakout(container, updateScore) {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 400;
    container.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    let score = 0;
    
    const paddle = {
        x: canvas.width / 2 - 50,
        y: canvas.height - 30,
        width: 100,
        height: 10,
        speed: 5
    };
    
    const ball = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        radius: 8,
        dx: 3,
        dy: -3
    };
    
    const brickRows = 5;
    const brickCols = 10;
    const brickWidth = 55;
    const brickHeight = 20;
    const brickPadding = 5;
    const brickOffsetTop = 50;
    
    let bricks = [];
    
    function initBricks() {
        bricks = [];
        for (let r = 0; r < brickRows; r++) {
            for (let c = 0; c < brickCols; c++) {
                bricks.push({
                    x: c * (brickWidth + brickPadding) + brickPadding,
                    y: r * (brickHeight + brickPadding) + brickOffsetTop,
                    status: 1
                });
            }
        }
    }
    
    function draw() {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        drawPaddle();
        drawBall();
        drawBricks();
        drawScore();
    }
    
    function drawPaddle() {
        ctx.fillStyle = '#0f0';
        ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    }
    
    function drawBall() {
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#fff';
        ctx.fill();
        ctx.closePath();
    }
    
    function drawBricks() {
        bricks.forEach(brick => {
            if (brick.status === 1) {
                ctx.fillStyle = '#f00';
                ctx.fillRect(brick.x, brick.y, brickWidth, brickHeight);
            }
        });
    }
    
    function drawScore() {
        ctx.fillStyle = '#fff';
        ctx.font = '20px Arial';
        ctx.fillText(`Score: ${score}`, 10, 30);
    }
    
    function movePaddle() {
        if (keys['ArrowLeft'] && paddle.x > 0) {
            paddle.x -= paddle.speed;
        }
        if (keys['ArrowRight'] && paddle.x < canvas.width - paddle.width) {
            paddle.x += paddle.speed;
        }
    }
    
    function moveBall() {
        ball.x += ball.dx;
        ball.y += ball.dy;
        
        // Wall collision
        if (ball.x + ball.radius > canvas.width || ball.x - ball.radius < 0) {
            ball.dx = -ball.dx;
        }
        if (ball.y - ball.radius < 0) {
            ball.dy = -ball.dy;
        }
        
        // Paddle collision
        if (ball.y + ball.radius > paddle.y &&
            ball.x > paddle.x &&
            ball.x < paddle.x + paddle.width) {
            ball.dy = -ball.dy;
        }
        
        // Brick collision
        bricks.forEach(brick => {
            if (brick.status === 1) {
                if (ball.x > brick.x &&
                    ball.x < brick.x + brickWidth &&
                    ball.y > brick.y &&
                    ball.y < brick.y + brickHeight) {
                    ball.dy = -ball.dy;
                    brick.status = 0;
                    score += 10;
                    updateScore(score);
                }
            }
        });
        
        // Game over
        if (ball.y + ball.radius > canvas.height) {
            alert(`Game Over! Score: ${score}`);
            resetGame();
        }
        
        // Win condition
        if (bricks.every(brick => brick.status === 0)) {
            alert(`You Win! Score: ${score}`);
            resetGame();
        }
    }
    
    function resetGame() {
        score = 0;
        updateScore(0);
        ball.x = canvas.width / 2;
        ball.y = canvas.height / 2;
        ball.dx = 3;
        ball.dy = -3;
        paddle.x = canvas.width / 2 - 50;
        initBricks();
    }
    
    const keys = {};
    document.addEventListener('keydown', (e) => {
        keys[e.key] = true;
    });
    document.addEventListener('keyup', (e) => {
        keys[e.key] = false;
    });
    
    initBricks();
    
    function gameLoop() {
        movePaddle();
        moveBall();
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    gameLoop();
}


