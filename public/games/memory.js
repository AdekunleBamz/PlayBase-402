// Memory Match Game
export default function initMemory(container, updateScore) {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 600;
    container.appendChild(canvas);
    
    const ctx = canvas.getContext('2d');
    const gridSize = 4;
    const cardWidth = canvas.width / gridSize - 10;
    const cardHeight = canvas.height / gridSize - 10;
    
    let score = 0;
    let cards = [];
    let flippedCards = [];
    let matchedPairs = 0;
    let canFlip = true;
    
    // Create pairs of numbers
    function initCards() {
        const numbers = [];
        for (let i = 0; i < (gridSize * gridSize) / 2; i++) {
            numbers.push(i, i);
        }
        
        // Shuffle
        for (let i = numbers.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [numbers[i], numbers[j]] = [numbers[j], numbers[i]];
        }
        
        cards = [];
        for (let i = 0; i < gridSize; i++) {
            cards[i] = [];
            for (let j = 0; j < gridSize; j++) {
                cards[i][j] = {
                    value: numbers[i * gridSize + j],
                    flipped: false,
                    matched: false
                };
            }
        }
    }
    
    function draw() {
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        for (let i = 0; i < gridSize; i++) {
            for (let j = 0; j < gridSize; j++) {
                const card = cards[i][j];
                const x = j * (cardWidth + 10) + 5;
                const y = i * (cardHeight + 10) + 5;
                
                if (card.matched) {
                    ctx.fillStyle = '#0f0';
                } else if (card.flipped) {
                    ctx.fillStyle = '#00f';
                } else {
                    ctx.fillStyle = '#666';
                }
                
                ctx.fillRect(x, y, cardWidth, cardHeight);
                
                if (card.flipped || card.matched) {
                    ctx.fillStyle = '#fff';
                    ctx.font = '40px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText(card.value, x + cardWidth / 2, y + cardHeight / 2 + 15);
                }
            }
        }
        
        drawScore();
    }
    
    function drawScore() {
        ctx.fillStyle = '#fff';
        ctx.font = '20px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(`Score: ${score}`, 10, 30);
        ctx.fillText(`Pairs: ${matchedPairs}/${(gridSize * gridSize) / 2)}`, 10, 60);
    }
    
    function flipCard(row, col) {
        if (!canFlip) return;
        const card = cards[row][col];
        
        if (card.flipped || card.matched) return;
        
        card.flipped = true;
        flippedCards.push({ row, col, card });
        
        if (flippedCards.length === 2) {
            canFlip = false;
            setTimeout(() => {
                const [first, second] = flippedCards;
                
                if (first.card.value === second.card.value) {
                    first.card.matched = true;
                    second.card.matched = true;
                    matchedPairs++;
                    score += 50;
                    updateScore(score);
                    
                    if (matchedPairs === (gridSize * gridSize) / 2) {
                        setTimeout(() => {
                            alert(`You Win! Score: ${score}`);
                            resetGame();
                        }, 500);
                    }
                } else {
                    first.card.flipped = false;
                    second.card.flipped = false;
                }
                
                flippedCards = [];
                canFlip = true;
            }, 1000);
        }
    }
    
    function resetGame() {
        score = 0;
        matchedPairs = 0;
        flippedCards = [];
        canFlip = true;
        updateScore(0);
        initCards();
    }
    
    canvas.addEventListener('click', (e) => {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        const col = Math.floor(x / (cardWidth + 10));
        const row = Math.floor(y / (cardHeight + 10));
        
        if (row >= 0 && row < gridSize && col >= 0 && col < gridSize) {
            flipCard(row, col);
        }
    });
    
    initCards();
    
    function gameLoop() {
        draw();
        requestAnimationFrame(gameLoop);
    }
    
    gameLoop();
}


