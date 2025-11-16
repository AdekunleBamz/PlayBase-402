# PlayBase 402 🎮

A retro game arcade with x402 payment protocol integration on Base chain. Pay-per-play gaming with instant stablecoin payments.

## Features

- 🎮 **5 Classic Games**: Snake, Tetris, Breakout, Memory Match, and Space Invaders
- 💰 **x402 Payments**: Real x402 protocol implementation with payment authorizations
- ⛓️ **Base Chain**: All payments processed on Base mainnet
- 🔐 **Wallet Integration**: Connect with MetaMask or WalletConnect
- 📊 **Score Tracking**: Track your high scores across games
- 🔒 **X-PAYMENT Header**: Uses x402 protocol with X-PAYMENT header for secure payments

## Games

1. **Snake** 🐍 - Classic snake game with arrow key controls
2. **Tetris** 🧩 - Falling blocks puzzle game
3. **Breakout** 🎯 - Brick breaker with paddle controls
4. **Memory Match** 🧠 - Card matching memory game
5. **Space Invaders** 👾 - Classic space shooter

## How It Works

1. **Connect Wallet**: Connect your Web3 wallet (MetaMask, Coinbase Wallet, etc.)
2. **Select Game**: Choose a game from the arcade
3. **Pay to Play**: The server returns HTTP 402 with payment details
4. **Process Payment**: Pay 0.01 USDC on Base chain
5. **Play Game**: Once payment is verified, the game session starts
6. **Track Score**: Your score is tracked and can be submitted to leaderboard

## x402 Implementation

PlayBase 402 implements the **real x402 payment protocol**:

- **HTTP 402 Status**: Server returns 402 Payment Required when accessing games
- **X-PAYMENT Header**: Client sends payment authorization in X-PAYMENT header
- **Payment Authorization**: Uses @coinbase/x402 SDK to create and verify payment authorizations
- **Base Mainnet**: All payments processed on Base mainnet (Chain ID: 8453)
- **Session Management**: Valid sessions allow game access for 1 hour
- **Payment Verification**: Server verifies x402 payment authorizations using @coinbase/x402 SDK
- **WalletConnect Support**: Connect via MetaMask or WalletConnect

## Setup

### Prerequisites

- Node.js 18+
- Web3 wallet (MetaMask, Coinbase Wallet, etc.)
- Base network configured in wallet

### Installation

```bash
# Install dependencies
npm install

# Create .env file (optional)
cp .env.example .env

# Start server
npm start
```

### Environment Variables

Create a `.env` file:

```env
PORT=3000
BASE_RPC_URL=https://mainnet.base.org
RECIPIENT_ADDRESS=0xYourWalletAddress
WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
```

**Required:**
- `RECIPIENT_ADDRESS`: Your wallet address on Base mainnet to receive USDC payments
- `WALLETCONNECT_PROJECT_ID`: Your WalletConnect Project ID from [WalletConnect Cloud](https://cloud.walletconnect.com/)

**Optional:**
- `BASE_RPC_URL`: Base mainnet RPC endpoint (defaults to `https://mainnet.base.org`)

### Running

```bash
# Development mode
npm run dev

# Production mode
npm start
```

Then open `http://localhost:3000` in your browser.

## Configuration

### Base Network

The app is configured for **Base mainnet** by default:
- Chain ID: `0x2105` (8453)
- RPC URL: `https://mainnet.base.org`
- USDC Contract: `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`

### Payment Amount

Default is 0.01 USDC per game. Change in `server.js`:

```javascript
const X402_CONFIG = {
  amount: '0.01', // Change this value
  // ...
};
```

## Project Structure

```
playbase-402/
├── server.js              # Express server with x402 middleware
├── package.json           # Dependencies
├── public/
│   ├── index.html        # Main UI
│   ├── styles.css        # Styling
│   ├── app.js            # Frontend logic & wallet integration
│   └── games/
│       ├── snake.js      # Snake game
│       ├── tetris.js     # Tetris game
│       ├── breakout.js   # Breakout game
│       ├── memory.js     # Memory Match game
│       └── invaders.js   # Space Invaders game
└── README.md
```

## Payment Flow (x402 Protocol)

1. User clicks "Play" on a game
2. Frontend requests `/api/game/:gameId`
3. Backend checks for valid session or X-PAYMENT header
4. If no valid payment, returns **HTTP 402** with payment details
5. Frontend shows payment modal
6. User creates x402 payment authorization using @coinbase/x402 SDK
7. Frontend retries request with **X-PAYMENT header** containing payment authorization
8. Backend verifies x402 payment authorization using @coinbase/x402 SDK
9. Backend creates session and returns session ID in X-Session-Id header
10. Frontend loads game with valid session

## Development

### Adding New Games

1. Create a new game file in `public/games/`
2. Export default function: `export default function initGameName(container, updateScore)`
3. Add game card to `public/index.html`
4. Game will automatically load when selected

### Payment Verification (x402 Protocol)

The app implements real x402 payment verification:

1. Server receives X-PAYMENT header with payment authorization
2. Uses @coinbase/x402 SDK to decode and verify payment authorization
3. Verifies payment is for correct amount (0.01 USDC)
4. Verifies payment is to correct recipient address
5. Verifies payment is on Base mainnet
6. Verifies payment is settled on-chain
7. Creates session upon successful verification

## Production Deployment

The app uses real x402 payments on Base mainnet. For production deployment:

1. Set `RECIPIENT_ADDRESS` in `.env` to your wallet address
2. Ensure you have a reliable Base RPC endpoint (consider using Alchemy or Infura)
3. Add database for persistent session and score storage
4. Set up HTTPS
5. Configure CORS for your domain
6. Implement rate limiting and security measures

## Resources

- [x402 Documentation](https://docs.cdp.coinbase.com/x402/welcome)
- [Base Network](https://base.org)
- [Coinbase Developer Platform](https://www.coinbase.com/developer-platform)

## License

MIT

## Implementation Details

- **x402 Protocol**: Full implementation using @coinbase/x402 SDK
- **Payment Authorizations**: Creates and verifies x402 payment authorizations
- **X-PAYMENT Header**: Uses X-PAYMENT header for secure payment transmission
- **WalletConnect**: Supports both MetaMask and WalletConnect for wallet connections
- **Base Mainnet**: All payments processed on Base mainnet (Chain ID: 8453)
- **Session Management**: In-memory session storage (consider database for production)

## WalletConnect Setup

The WalletConnect Project ID is now loaded from environment variables for security:

1. Get your Project ID from [WalletConnect Cloud](https://cloud.walletconnect.com/)
2. Add it to your `.env` file as `WALLETCONNECT_PROJECT_ID`
3. The frontend automatically loads it from the server's `/api/config` endpoint

This keeps your Project ID secure and out of the frontend code.

## x402-Compatible Wallets

**Currently Supported:**
- **Base Mobile Wallet** (formerly Coinbase Wallet mobile) - Connect via WalletConnect QR code
  - Download Base app on your mobile device (iOS/Android)
  - Click "Connect Wallet" → "Base Mobile Wallet" in the web app
  - Scan the QR code with your Base app
  - Approve the connection
  - When you play a game, the x402 payment popup will appear automatically in your Base app

**Not Yet Available:**
- cdApp (Coinbase Developer App) - Browser extension (not publicly available)
- Coinbase Wallet Extension - Browser extension (not available for Linux)

**Not Yet Supported:**
- MetaMask (does not support x402 protocol)
- Other wallets (x402 support coming soon)

**Note:** Since cdApp and Coinbase Wallet extension are not available, **Base Mobile Wallet via WalletConnect is the recommended option** for x402 payments. The QR code modal will appear when you click "Base Mobile Wallet" - just scan it with your Base app on your phone.
