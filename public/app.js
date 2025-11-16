// PlayBase 402 - Main Application with x402 and Base App Integration

// Base App Deep Link Functions
function openInBaseApp() {
    const currentUrl = window.location.href;
    // Base App deep link format: https://go.cb-w.com/?redirectUrl=<url>
    const baseAppLink = `https://go.cb-w.com/?redirectUrl=${encodeURIComponent(currentUrl)}`;
    window.open(baseAppLink, '_blank');
}

function showBaseAppQRCode() {
    const currentUrl = window.location.href;
    const baseAppLink = `https://go.cb-w.com/?redirectUrl=${encodeURIComponent(currentUrl)}`;
    
    // Clear previous QR code
    const qrContainer = document.getElementById('baseAppQRCode');
    qrContainer.innerHTML = '';
    
    // Generate QR code
    if (typeof QRCode !== 'undefined') {
        QRCode.toCanvas(qrContainer, baseAppLink, {
            width: 300,
            margin: 2,
            color: {
                dark: '#000000',
                light: '#FFFFFF'
            }
        }, function (error) {
            if (error) {
                console.error('QR code generation error:', error);
                qrContainer.innerHTML = '<p style="color: red;">Failed to generate QR code. Please try the "Open in Base App" button instead.</p>';
            }
        });
    } else {
        // Fallback if QRCode library didn't load
        qrContainer.innerHTML = `
            <p style="margin-bottom: 10px;">Scan this link with Base App:</p>
            <a href="${baseAppLink}" target="_blank" style="color: #0052FF; word-break: break-all;">${baseAppLink}</a>
        `;
    }
    
    // Show modal
    document.getElementById('baseAppQRModal').classList.remove('hidden');
}

// PlayBase 402 - Main Application with x402 and WalletConnect
let currentWallet = null;
let currentSession = null;
let currentGame = null;
let walletProvider = null;
let walletConnectProvider = null;
let walletConnectProjectId = null;

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
    // Load config from server
    try {
        const configResponse = await fetch('/api/config');
        const config = await configResponse.json();
        walletConnectProjectId = config.walletConnectProjectId;
    } catch (error) {
        console.error('Failed to load config:', error);
    }
    
    // Main connect wallet button - shows wallet selection modal
    document.getElementById('connectWallet').addEventListener('click', () => {
        if (currentWallet) {
            if (confirm('Disconnect wallet?')) {
                disconnectWallet();
            }
        } else {
            document.getElementById('walletModal').classList.remove('hidden');
        }
    });
    
    // Wallet selection buttons
    document.getElementById('connectMetaMask').addEventListener('click', () => {
        document.getElementById('walletModal').classList.add('hidden');
        connectWallet();
    });
    
    document.getElementById('connectWalletConnectBtn').addEventListener('click', () => {
        document.getElementById('walletModal').classList.add('hidden');
        connectWalletConnect();
    });
    
    document.getElementById('connectBaseWallet').addEventListener('click', () => {
        document.getElementById('walletModal').classList.add('hidden');
        connectBaseWallet();
    });
    
    document.getElementById('closeWalletModal').addEventListener('click', () => {
        document.getElementById('walletModal').classList.add('hidden');
    });
    
    document.getElementById('payButton').addEventListener('click', processPayment);
    document.getElementById('cancelPayment').addEventListener('click', cancelPayment);
    
    // Base App deep link handlers
    document.getElementById('openBaseApp').addEventListener('click', openInBaseApp);
    document.getElementById('showBaseAppQR').addEventListener('click', showBaseAppQRCode);
    document.getElementById('closeBaseAppQR').addEventListener('click', () => {
        document.getElementById('baseAppQRModal').classList.add('hidden');
    });
});

// Connect Wallet via MetaMask or injected provider
async function connectWallet() {
    if (typeof window.ethereum !== 'undefined') {
        try {
            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
            });
            
            const chainId = '0x2105'; // Base mainnet (8453)
            try {
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId }],
                });
            } catch (switchError) {
                if (switchError.code === 4902) {
                    await window.ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [{
                            chainId: '0x2105',
                            chainName: 'Base',
                            nativeCurrency: {
                                name: 'ETH',
                                symbol: 'ETH',
                                decimals: 18
                            },
                            rpcUrls: ['https://mainnet.base.org'],
                            blockExplorerUrls: ['https://basescan.org']
                        }]
                    });
                }
            }
            
            currentWallet = accounts[0];
            walletProvider = window.ethereum;
            updateWalletUI();
        } catch (error) {
            console.error('Wallet connection error:', error);
            alert('Failed to connect wallet');
        }
    } else {
        alert('Please install MetaMask or use WalletConnect');
    }
}

// Connect Wallet via WalletConnect (generic)
async function connectWalletConnect() {
    try {
        if (!walletConnectProjectId) {
            alert('WalletConnect Project ID not configured. Please check server configuration.');
            return;
        }
        
        // Wait for WalletConnect to be available (loaded via script tag)
        // The UMD build should export to a global variable
        let EthereumProvider = null;
        
        // Wait up to 5 seconds for the script to load
        for (let i = 0; i < 50; i++) {
            // Check various possible global names that UMD might use
            if (window.EthereumProvider && typeof window.EthereumProvider.init === 'function') {
                EthereumProvider = window.EthereumProvider;
                break;
            } else if (window.WalletConnectEthereumProvider && typeof window.WalletConnectEthereumProvider.init === 'function') {
                EthereumProvider = window.WalletConnectEthereumProvider;
                break;
            } else if (window.walletConnectEthereumProvider && typeof window.walletConnectEthereumProvider.init === 'function') {
                EthereumProvider = window.walletConnectEthereumProvider;
                break;
            } else if (window.WalletConnect && window.WalletConnect.EthereumProvider) {
                EthereumProvider = window.WalletConnect.EthereumProvider;
                break;
            } else if (window['@walletconnect/ethereum-provider']) {
                // Check if the package name is the global
                const wcModule = window['@walletconnect/ethereum-provider'];
                if (wcModule.EthereumProvider && typeof wcModule.EthereumProvider.init === 'function') {
                    EthereumProvider = wcModule.EthereumProvider;
                    break;
                } else if (typeof wcModule.init === 'function') {
                    EthereumProvider = wcModule;
                    break;
                }
            }
            // Wait 100ms before checking again
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // If still not found, inspect what's actually available
        if (!EthereumProvider) {
            const wcGlobal = window['@walletconnect/ethereum-provider'];
            console.log('WalletConnect module found:', wcGlobal);
            console.log('Module keys:', wcGlobal ? Object.keys(wcGlobal) : 'null');
            
            if (wcGlobal) {
                // Try to find EthereumProvider in the module
                if (wcGlobal.EthereumProvider) {
                    EthereumProvider = wcGlobal.EthereumProvider;
                } else if (wcGlobal.default && wcGlobal.default.EthereumProvider) {
                    EthereumProvider = wcGlobal.default.EthereumProvider;
                } else if (typeof wcGlobal.init === 'function') {
                    EthereumProvider = wcGlobal;
                } else {
                    // Try dynamic import as last resort
                    try {
                        console.log('Trying dynamic import from jsdelivr...');
                        const module = await import('https://cdn.jsdelivr.net/npm/@walletconnect/ethereum-provider@2.23.0/dist/index.umd.js');
                        EthereumProvider = module.EthereumProvider || module.default?.EthereumProvider || module.default || module;
                        console.log('Dynamic import result:', module);
                    } catch (importError) {
                        console.error('Failed to load WalletConnect:', importError);
                        // Log all window properties that might contain WalletConnect
                        const walletKeys = Object.keys(window).filter(k => 
                            k.toLowerCase().includes('wallet') || 
                            k.toLowerCase().includes('ethereum') ||
                            k.toLowerCase().includes('connect')
                        );
                        console.error('Available wallet-related globals:', walletKeys);
                        alert('Failed to load WalletConnect library. Please check:\n1. Your internet connection\n2. Browser console for details\n3. Try refreshing the page');
                        return;
                    }
                }
            } else {
                // Try dynamic import as fallback
                try {
                    console.log('Trying dynamic import from jsdelivr...');
                    const module = await import('https://cdn.jsdelivr.net/npm/@walletconnect/ethereum-provider@2.23.0/dist/index.umd.js');
                    EthereumProvider = module.EthereumProvider || module.default?.EthereumProvider || module.default || module;
                    console.log('Dynamic import result:', module);
                } catch (importError) {
                    console.error('Failed to load WalletConnect:', importError);
                    const walletKeys = Object.keys(window).filter(k => 
                        k.toLowerCase().includes('wallet') || 
                        k.toLowerCase().includes('ethereum') ||
                        k.toLowerCase().includes('connect')
                    );
                    console.error('Available wallet-related globals:', walletKeys);
                    alert('Failed to load WalletConnect library. Please check:\n1. Your internet connection\n2. Browser console for details\n3. Try refreshing the page');
                    return;
                }
            }
        }

        if (!EthereumProvider || typeof EthereumProvider.init !== 'function') {
            console.error('EthereumProvider not found or invalid. Available globals:', {
                EthereumProvider: window.EthereumProvider,
                WalletConnectEthereumProvider: window.WalletConnectEthereumProvider,
                walletConnectEthereumProvider: window.walletConnectEthereumProvider,
                WalletConnect: window.WalletConnect,
                '@walletconnect/ethereum-provider': window['@walletconnect/ethereum-provider']
            });
            alert('WalletConnect library not loaded correctly. Please refresh the page.');
            return;
        }

        const provider = await EthereumProvider.init({
            projectId: walletConnectProjectId,
            chains: [8453], // Base mainnet
            optionalChains: [],
            showQrModal: true,
            metadata: {
                name: 'PlayBase 402',
                description: 'Game arcade with x402 payments',
                url: window.location.origin,
                icons: []
            }
        });

        // Set up error handling for WebSocket connection failures
        provider.on('display_uri', (uri) => {
            console.log('WalletConnect URI generated:', uri);
        });

        try {
            await provider.enable();
            const accounts = await provider.request({ method: 'eth_accounts' });
            
            if (accounts && accounts.length > 0) {
                currentWallet = accounts[0];
                walletProvider = provider;
                walletConnectProvider = provider;
                updateWalletUI();
            }
        } catch (enableError) {
            console.error('Provider enable error:', enableError);
            // Check if it's a WebSocket connection error
            if (enableError.message && (enableError.message.includes('WebSocket') || 
                enableError.message.includes('connection') || 
                enableError.message.includes('relay'))) {
                alert('Failed to connect to WalletConnect relay server. This might be due to:\n\n' +
                      '1. Network/firewall blocking WebSocket connections\n' +
                      '2. VPN or proxy interfering with connections\n' +
                      '3. WalletConnect relay server issues\n\n' +
                      'Please check your network settings and try again.');
            } else {
                throw enableError; // Re-throw if it's a different error
            }
        }
    } catch (error) {
        console.error('WalletConnect error:', error);
        if (error.message && error.message.includes('User rejected')) {
            alert('Connection cancelled');
        } else {
            alert('Failed to connect via WalletConnect: ' + error.message);
        }
    }
}

// Connect Base Mobile Wallet (Coinbase Wallet mobile) via WalletConnect
async function connectBaseWallet() {
    try {
        if (!walletConnectProjectId) {
            alert('WalletConnect Project ID not configured. Please check server configuration.');
            return;
        }
        
        // Wait for WalletConnect to be available (loaded via script tag)
        // The UMD build should export to a global variable
        let EthereumProvider = null;
        
        // Wait up to 5 seconds for the script to load
        for (let i = 0; i < 50; i++) {
            // Check various possible global names that UMD might use
            if (window.EthereumProvider && typeof window.EthereumProvider.init === 'function') {
                EthereumProvider = window.EthereumProvider;
                break;
            } else if (window.WalletConnectEthereumProvider && typeof window.WalletConnectEthereumProvider.init === 'function') {
                EthereumProvider = window.WalletConnectEthereumProvider;
                break;
            } else if (window.walletConnectEthereumProvider && typeof window.walletConnectEthereumProvider.init === 'function') {
                EthereumProvider = window.walletConnectEthereumProvider;
                break;
            } else if (window.WalletConnect && window.WalletConnect.EthereumProvider) {
                EthereumProvider = window.WalletConnect.EthereumProvider;
                break;
            } else if (window['@walletconnect/ethereum-provider']) {
                // Check if the package name is the global
                const wcModule = window['@walletconnect/ethereum-provider'];
                if (wcModule.EthereumProvider && typeof wcModule.EthereumProvider.init === 'function') {
                    EthereumProvider = wcModule.EthereumProvider;
                    break;
                } else if (typeof wcModule.init === 'function') {
                    EthereumProvider = wcModule;
                    break;
                }
            }
            // Wait 100ms before checking again
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        // If still not found, inspect what's actually available
        if (!EthereumProvider) {
            const wcGlobal = window['@walletconnect/ethereum-provider'];
            console.log('WalletConnect module found:', wcGlobal);
            console.log('Module keys:', wcGlobal ? Object.keys(wcGlobal) : 'null');
            
            if (wcGlobal) {
                // Try to find EthereumProvider in the module
                if (wcGlobal.EthereumProvider) {
                    EthereumProvider = wcGlobal.EthereumProvider;
                } else if (wcGlobal.default && wcGlobal.default.EthereumProvider) {
                    EthereumProvider = wcGlobal.default.EthereumProvider;
                } else if (typeof wcGlobal.init === 'function') {
                    EthereumProvider = wcGlobal;
                } else {
                    // Try dynamic import as last resort
                    try {
                        console.log('Trying dynamic import from jsdelivr...');
                        const module = await import('https://cdn.jsdelivr.net/npm/@walletconnect/ethereum-provider@2.23.0/dist/index.umd.js');
                        EthereumProvider = module.EthereumProvider || module.default?.EthereumProvider || module.default || module;
                        console.log('Dynamic import result:', module);
                    } catch (importError) {
                        console.error('Failed to load WalletConnect:', importError);
                        // Log all window properties that might contain WalletConnect
                        const walletKeys = Object.keys(window).filter(k => 
                            k.toLowerCase().includes('wallet') || 
                            k.toLowerCase().includes('ethereum') ||
                            k.toLowerCase().includes('connect')
                        );
                        console.error('Available wallet-related globals:', walletKeys);
                        alert('Failed to load WalletConnect library. Please check:\n1. Your internet connection\n2. Browser console for details\n3. Try refreshing the page');
                        return;
                    }
                }
            } else {
                // Try dynamic import as fallback
                try {
                    console.log('Trying dynamic import from jsdelivr...');
                    const module = await import('https://cdn.jsdelivr.net/npm/@walletconnect/ethereum-provider@2.23.0/dist/index.umd.js');
                    EthereumProvider = module.EthereumProvider || module.default?.EthereumProvider || module.default || module;
                    console.log('Dynamic import result:', module);
                } catch (importError) {
                    console.error('Failed to load WalletConnect:', importError);
                    const walletKeys = Object.keys(window).filter(k => 
                        k.toLowerCase().includes('wallet') || 
                        k.toLowerCase().includes('ethereum') ||
                        k.toLowerCase().includes('connect')
                    );
                    console.error('Available wallet-related globals:', walletKeys);
                    alert('Failed to load WalletConnect library. Please check:\n1. Your internet connection\n2. Browser console for details\n3. Try refreshing the page');
                    return;
                }
            }
        }

        if (!EthereumProvider || typeof EthereumProvider.init !== 'function') {
            console.error('EthereumProvider not found or invalid. Available globals:', {
                EthereumProvider: window.EthereumProvider,
                WalletConnectEthereumProvider: window.WalletConnectEthereumProvider,
                walletConnectEthereumProvider: window.walletConnectEthereumProvider,
                WalletConnect: window.WalletConnect,
                '@walletconnect/ethereum-provider': window['@walletconnect/ethereum-provider']
            });
            alert('WalletConnect library not loaded correctly. Please refresh the page.');
            return;
        }

        // Configure specifically for Base mobile wallet
        const provider = await EthereumProvider.init({
            projectId: walletConnectProjectId,
            chains: [8453], // Base mainnet
            optionalChains: [],
            showQrModal: true,
            metadata: {
                name: 'PlayBase 402',
                description: 'Game arcade with x402 payments on Base',
                url: window.location.origin,
                icons: []
            },
            // Prioritize Coinbase Wallet / Base wallet
            methods: ['eth_sendTransaction', 'eth_signTransaction', 'eth_sign', 'personal_sign'],
        });

        // Set up event handlers
        let uriGenerated = false;
        provider.on('display_uri', (uri) => {
            console.log('WalletConnect URI generated:', uri);
            uriGenerated = true;
        });

        provider.on('session_event', (event) => {
            console.log('WalletConnect session event:', event);
        });

        // Set up timeout for WebSocket connection
        const connectionTimeout = setTimeout(() => {
            if (!uriGenerated) {
                console.warn('WalletConnect connection timeout - WebSocket may be blocked');
            }
        }, 10000); // 10 second timeout

        // Show QR code for mobile wallet scanning
        try {
            await provider.enable();
            clearTimeout(connectionTimeout);
            
            const accounts = await provider.request({ method: 'eth_accounts' });
            
            if (accounts && accounts.length > 0) {
                currentWallet = accounts[0];
                walletProvider = provider;
                walletConnectProvider = provider;
                updateWalletUI();
            }
        } catch (enableError) {
            clearTimeout(connectionTimeout);
            console.error('Provider enable error:', enableError);
            
            // Check if it's a WebSocket connection error or timeout
            const errorMsg = enableError.message || enableError.toString();
            if (errorMsg.includes('WebSocket') || 
                errorMsg.includes('connection') || 
                errorMsg.includes('relay') ||
                errorMsg.includes('timeout') ||
                !uriGenerated) {
                alert('Failed to connect to WalletConnect relay server.\n\n' +
                      'Possible causes:\n' +
                      '• Network/firewall blocking WebSocket connections (wss://relay.walletconnect.org)\n' +
                      '• VPN or proxy interfering with connections\n' +
                      '• WalletConnect relay server issues\n\n' +
                      'Solutions:\n' +
                      '• Check your firewall settings\n' +
                      '• Try disabling VPN/proxy\n' +
                      '• Check if wss://relay.walletconnect.org is accessible\n' +
                      '• Try again in a few moments');
            } else {
                throw enableError; // Re-throw if it's a different error
            }
        }
    } catch (error) {
        console.error('Base Wallet connection error:', error);
        if (error.message && error.message.includes('User rejected')) {
            alert('Connection cancelled');
        } else {
            alert('Failed to connect Base wallet: ' + error.message + '. Make sure you have the Base app installed and scan the QR code.');
        }
    }
}

// Disconnect wallet
function disconnectWallet() {
    currentWallet = null;
    walletProvider = null;
    walletConnectProvider = null;
    currentSession = null;
    
    if (walletConnectProvider) {
        walletConnectProvider.disconnect().catch(() => {});
        walletConnectProvider = null;
    }
    
    updateWalletUI();
}

// Update wallet UI
function updateWalletUI() {
    if (currentWallet) {
        document.getElementById('walletAddress').textContent = `Connected: ${currentWallet.substring(0, 6)}...${currentWallet.substring(38)}`;
        document.getElementById('walletAddress').classList.remove('hidden');
        document.getElementById('connectWallet').textContent = 'Disconnect Wallet';
    } else {
        document.getElementById('walletAddress').classList.add('hidden');
        document.getElementById('connectWallet').textContent = 'Connect Wallet';
    }
}

// Play Game with x402 payment
// x402-express middleware handles payment automatically
// Wallet (Coinbase Wallet, cdApp) will intercept 402 and handle payment
async function playGame(gameId) {
    currentGame = gameId;
    
    try {
        const headers = {
                'x-session-id': currentSession || ''
        };
        
        // Make request - x402 middleware will return 402 if payment needed
        // Compatible wallets (Coinbase Wallet, cdApp) will automatically handle the 402 response
        const response = await fetch(`/api/game/${gameId}`, { headers });
        
        if (response.status === 402) {
            // Payment required - x402 middleware returned 402
            // If user has Coinbase Wallet or cdApp, it will automatically pop up
            // Otherwise, show message about wallet requirement
            const paymentData = await response.json();
            showX402PaymentInfo(paymentData);
        } else if (response.ok) {
            // Payment verified or valid session
            const sessionId = response.headers.get('x-session-id');
            if (sessionId) {
                currentSession = sessionId;
            }
            const data = await response.json();
            if (data.sessionId) {
            currentSession = data.sessionId;
            }
            startGame(gameId);
        } else {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            alert('Error: ' + (errorData.error || 'Failed to access game'));
        }
    } catch (error) {
        console.error('Error requesting game:', error);
        alert('Error accessing game');
    }
}

// Show x402 payment information
function showX402PaymentInfo(paymentData) {
    document.getElementById('paymentAmount').textContent = `${paymentData.amount || '$0.01'} USDC`;
    document.getElementById('paymentDetails').innerHTML = `
        <strong>Amount:</strong> ${paymentData.amount || '$0.01'} USDC<br>
        <strong>Network:</strong> ${paymentData.network || 'base'}<br>
        <br>
        <p style="color: #667eea; font-weight: bold;">
            💡 x402 Payment Protocol
        </p>
        <p style="font-size: 0.9em; color: #666;">
            <strong>To pay with x402, use one of these options:</strong><br><br>
            <strong>1. Base Mobile Wallet</strong> (Recommended)<br>
            • Click "Connect Wallet" → "Base Mobile Wallet"<br>
            • Scan QR code with Base app on your phone<br>
            • Payment popup will appear automatically<br><br>
            <strong>2. cdApp</strong> (Coinbase Developer App)<br>
            • Browser extension for developers<br>
            • Install from Chrome/Edge extensions<br>
            • Payment popup appears automatically<br><br>
            <strong>3. Coinbase Wallet Extension</strong><br>
            • Browser extension wallet<br>
            • Payment popup appears automatically
        </p>
        <p style="font-size: 0.85em; color: #999; margin-top: 10px;">
            Note: MetaMask and other wallets do not support x402 yet.
        </p>
    `;
    
    document.getElementById('payButton').textContent = 'Retry Request';
    document.getElementById('paymentModal').classList.remove('hidden');
    document.getElementById('paymentStatus').textContent = '';
    document.getElementById('paymentStatus').className = 'payment-status';
    
    window.currentPaymentData = paymentData;
}

// Retry request (for manual retry or after wallet connection)
async function processPayment() {
    if (!currentGame) return;
    
    const statusEl = document.getElementById('paymentStatus');
    statusEl.textContent = 'Retrying request...';
    statusEl.className = 'payment-status pending';
    
    try {
        // Retry the game request
        // If wallet supports x402, it will handle payment automatically
        const response = await fetch(`/api/game/${currentGame}`, {
            headers: {
                'x-session-id': currentSession || ''
            }
        });
        
        if (response.status === 402) {
            statusEl.textContent = 'Payment still required. Connect Base mobile wallet or use cdApp browser extension.';
            statusEl.className = 'payment-status error';
        } else if (response.ok) {
            const sessionId = response.headers.get('x-session-id');
            if (sessionId) currentSession = sessionId;
            
            statusEl.textContent = 'Payment successful!';
            statusEl.className = 'payment-status success';
            
            setTimeout(() => {
                document.getElementById('paymentModal').classList.add('hidden');
                startGame(currentGame);
            }, 1500);
        } else {
            const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
            statusEl.textContent = 'Error: ' + (errorData.error || 'Request failed');
            statusEl.className = 'payment-status error';
        }
    } catch (error) {
        console.error('Payment retry error:', error);
        statusEl.textContent = 'Error: ' + error.message;
        statusEl.className = 'payment-status error';
    }
}

// Cancel Payment
function cancelPayment() {
    document.getElementById('paymentModal').classList.add('hidden');
    window.currentPaymentData = null;
}

// Start Game
function startGame(gameId) {
    document.querySelector('.games-grid').classList.add('hidden');
    document.getElementById('gameContainer').classList.remove('hidden');
    
    const gameTitles = {
        snake: 'Snake',
        tetris: 'Tetris',
        breakout: 'Breakout',
        memory: 'Memory Match',
        invaders: 'Space Invaders'
    };
    
    document.getElementById('gameTitle').textContent = gameTitles[gameId];
    document.getElementById('gameScore').textContent = '0';
    
    const canvasContainer = document.getElementById('gameCanvas');
    canvasContainer.innerHTML = '';
    
    import(`./games/${gameId}.js`).then(module => {
        module.default(canvasContainer, updateScore);
    });
}

// Update Score
function updateScore(score) {
    document.getElementById('gameScore').textContent = score;
}

// Exit Game
function exitGame() {
    document.getElementById('gameContainer').classList.add('hidden');
    document.querySelector('.games-grid').classList.remove('hidden');
    currentGame = null;
    document.getElementById('gameCanvas').innerHTML = '';
}

// Export for global access
window.playGame = playGame;
window.exitGame = exitGame;
