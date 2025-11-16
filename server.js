import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { paymentMiddleware } from 'x402-express';
import { facilitator } from '@coinbase/x402';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// Get recipient address from environment
const RECIPIENT_ADDRESS = process.env.RECIPIENT_ADDRESS;
if (!RECIPIENT_ADDRESS) {
  console.error('⚠️  WARNING: RECIPIENT_ADDRESS not set in .env file');
}

// x402 payment middleware configuration
// This protects all game endpoints with x402 payment protocol
const paymentRoutes = {
  'GET /api/game/snake': {
    price: '$0.01',
    network: 'base',
    config: { description: 'Play Snake game' },
  },
  'GET /api/game/tetris': {
    price: '$0.01',
    network: 'base',
    config: { description: 'Play Tetris game' },
  },
  'GET /api/game/breakout': {
    price: '$0.01',
    network: 'base',
    config: { description: 'Play Breakout game' },
  },
  'GET /api/game/memory': {
    price: '$0.01',
    network: 'base',
    config: { description: 'Play Memory Match game' },
  },
  'GET /api/game/invaders': {
    price: '$0.01',
    network: 'base',
    config: { description: 'Play Space Invaders game' },
  },
};

// Apply x402 payment middleware
if (RECIPIENT_ADDRESS) {
  app.use(paymentMiddleware(RECIPIENT_ADDRESS, paymentRoutes, facilitator));
} else {
  console.warn('⚠️  x402 payment middleware not applied - RECIPIENT_ADDRESS not configured');
}

// In-memory storage for sessions (for game state)
const activeSessions = new Map();

// Serve config endpoint for frontend
app.get('/api/config', (req, res) => {
  res.json({
    walletConnectProjectId: process.env.WALLETCONNECT_PROJECT_ID || '',
  });
});

// Game endpoints - x402 middleware handles payment automatically
app.get('/api/game/:gameId', (req, res) => {
  const { gameId } = req.params;
  
  // If we reach here, payment was verified by x402 middleware
  // Create or get session for game state
  const sessionId = req.headers['x-session-id'] || `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  if (!activeSessions.has(sessionId)) {
    activeSessions.set(sessionId, {
      gameId,
      expires: Date.now() + 3600000, // 1 hour
    });
  }
  
  res.setHeader('X-Session-Id', sessionId);
  res.json({
    success: true,
    gameId,
    sessionId,
    message: 'Game access granted',
  });
});

// Submit score endpoint
app.post('/api/score', (req, res) => {
  const { gameId, score, sessionId } = req.body;
  
  if (!sessionId || !activeSessions.has(sessionId)) {
    return res.status(401).json({ error: 'Invalid session' });
  }
  
  const session = activeSessions.get(sessionId);
  if (session.gameId !== gameId) {
    return res.status(403).json({ error: 'Session not valid for this game' });
  }
  
  console.log(`Score submitted: ${score} for game ${gameId} by session ${sessionId}`);
  
  res.json({
    success: true,
    message: 'Score recorded',
  });
});

// Get leaderboard
app.get('/api/leaderboard/:gameId', (req, res) => {
  const { gameId } = req.params;
  
  res.json({
    gameId,
    leaderboard: [
      { rank: 1, score: 1000, player: 'Player1' },
      { rank: 2, score: 850, player: 'Player2' },
      { rank: 3, score: 720, player: 'Player3' },
    ],
  });
});

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    network: 'base',
    currency: 'USDC',
    amount: '0.01',
    recipientAddress: RECIPIENT_ADDRESS ? `${RECIPIENT_ADDRESS.substring(0, 6)}...${RECIPIENT_ADDRESS.substring(38)}` : 'not configured',
  });
});

app.listen(PORT, () => {
  console.log(`🎮 PlayBase 402 Server running on http://localhost:${PORT}`);
  console.log(`💰 Payment: $0.01 USDC per game`);
  console.log(`⛓️  Network: Base mainnet`);
  if (RECIPIENT_ADDRESS) {
    console.log(`📬 Recipient: ${RECIPIENT_ADDRESS}`);
  } else {
    console.log(`⚠️  WARNING: Set RECIPIENT_ADDRESS in .env file`);
  }
});
