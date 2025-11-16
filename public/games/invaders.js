// Space Invaders Game
export default function initInvaders(container, updateScore) {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 600;
    container.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    let score = 0;
    
    const player = {
        x: canvas.width / 2 - 25,
        y: canvas.height - 50,
        width: 50,
        height: 30,
        speed: 5
    };
    
    const bullets = [];
    const enemies = [];
    const enemyRows = 5;
    const enemyCols = 10;
    let enemyDirection = 1;
    let enemySpeed = 1;
    
    function initEnemies() {
        enemies.length = 0;
        for (let r = 0; r < enemyRows; r++) {
            for (let c = 0; c < enemyCols; c++) {
                enemies.push({
                    x: c * 50 + 50,
                    y: r * 40 + 50,
                    width: 40,
                    height: 30,
                    alive: true
                });
            }
        }
    }
    
    function draw() {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        drawPlayer();
        drawBullets();
        drawEnemies();
        drawScore();
    }
    
    function drawPlayer() {
        ctx.fillStyle = '#0f0';
        ctx.fillRect(player.x, player.y, player.width, player.height);
    }
    
    function drawBullets() {
        ctx.fillStyle = '#fff';
        bullets.forEach(bullet => {
            ctx.fillRect(bullet.x, bullet.y, 4, 10);
        });
    }
    
    function drawEnemies() {
        ctx.fillStyle = '#f00';
        enemies.forEach(enemy => {
            if (enemy.alive) {
                ctx.fillRect(enemy.x, enemy.y, enemy.width, enemy.height);
            }
        });
    }
    
    function drawScore() {
        ctx.fillStyle = '#fff';
        ctx.font = '20px Arial';
        ctx.fillText(`Score: ${score}`, 10, 30);
    }
    
    function movePlayer() {
        if (keys['ArrowLeft'] && player.x > 0) {
            player.x -= player.speed;
        }
        if (keys['ArrowRight'] && player.x < canvas.width - player.width) {
            player.x += player.speed;
        }
    }
    
    function moveBullets() {
        for (let i = bullets.length - 1; i >= 0; i--) {
            bullets[i].y -= 5;
            
            if (bullets[i].y < 0) {
                bullets.splice(i, 1);
                continue;
            }
            
            // Check collision with enemies
            enemies.forEach(enemy => {
                if (enemy.alive &&
                    bullets[i].x > enemy.x &&
                    bullets[i].x < enemy.x + enemy.width &&
                    bullets[i].y > enemy.y &&
                    bullets[i].y < enemy.y + enemy.height) {
                    enemy.alive = false;
                    bullets.splice(i, 1);
                    score += 10;
                    updateScore(score);
                }
            });
        }
    }
    
    function moveEnemies() {
        let shouldMoveDown = false;
        
        enemies.forEach(enemy => {
            if (enemy.alive) {
                if (enemy.x + enemy.width >= canvas.width || enemy.x <= 0) {
                    shouldMoveDown = true;
                }
            }
        });
        
        if (shouldMoveDown) {
            enemyDirection *= -1;
            enemies.forEach(enemy => {
                if (enemy.alive) {
                    enemy.y += 20;
                    if (enemy.y + enemy.height >= player.y) {
                        alert(`Game Over! Score: ${score}`);
                        resetGame();
                    }
                }
            });
        }
        
        enemies.forEach(enemy => {
            if (enemy.alive) {
                enemy.x += enemySpeed * enemyDirection;
            }
        });
        
        // Check win condition
        if (enemies.every(enemy => !enemy.alive)) {
            alert(`You Win! Score: ${score}`);
            resetGame();
        }
    }
    
    function shoot() {
        bullets.push({
            x: player.x + player.width / 2 - 2,
            y: player.y
        });
    }
    
    function resetGame() {
        score = 0;
        updateScore(0);
        bullets.length = 0;
        player.x = canvas.width / 2 - 25;
        initEnemies();
    }
    
    const keys = {};
    let lastShot = 0;
    
    document.addEventListener('keydown', (e) => {
        keys[e.key] = true;
        if (e.key === ' ' && Date.now() - lastShot > 200) {
            shoot();
            lastShot = Date.now();
        }
    });
    
    document.addEventListener('keyup', (e) => {
        keys[e.key] = false;
    });
    
    initEnemies();
    
    function gameLoop() {
        movePlayer();
        moveBullets();
        moveEnemies();
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    gameLoop();
}
