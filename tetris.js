// 캔버스 및 컨텍스트 설정
const canvas = document.getElementById('tetris-canvas');
const ctx = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-canvas');
const nextCtx = nextCanvas.getContext('2d');

// 게임 설정
const BLOCK_SIZE = 30;
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;
const COLORS = [
    '#000000', // 빈 공간
    '#00F0F0', // I - 청록색
    '#F0F000', // O - 노란색
    '#A000F0', // T - 보라색
    '#00F000', // S - 녹색
    '#F00000', // Z - 빨간색
    '#0000F0', // J - 파란색
    '#F0A000'  // L - 주황색
];

// 테트로미노 모양 정의 (각 블록의 4가지 회전 상태)
const SHAPES = [
    // I
    [
        [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]],
        [[0,0,1,0], [0,0,1,0], [0,0,1,0], [0,0,1,0]],
        [[0,0,0,0], [0,0,0,0], [1,1,1,1], [0,0,0,0]],
        [[0,1,0,0], [0,1,0,0], [0,1,0,0], [0,1,0,0]]
    ],
    // O
    [
        [[0,0,0,0], [0,2,2,0], [0,2,2,0], [0,0,0,0]],
        [[0,0,0,0], [0,2,2,0], [0,2,2,0], [0,0,0,0]],
        [[0,0,0,0], [0,2,2,0], [0,2,2,0], [0,0,0,0]],
        [[0,0,0,0], [0,2,2,0], [0,2,2,0], [0,0,0,0]]
    ],
    // T
    [
        [[0,0,0,0], [0,3,0,0], [3,3,3,0], [0,0,0,0]],
        [[0,0,0,0], [0,3,0,0], [0,3,3,0], [0,3,0,0]],
        [[0,0,0,0], [0,0,0,0], [3,3,3,0], [0,3,0,0]],
        [[0,0,0,0], [0,3,0,0], [3,3,0,0], [0,3,0,0]]
    ],
    // S
    [
        [[0,0,0,0], [0,4,4,0], [4,4,0,0], [0,0,0,0]],
        [[0,0,0,0], [0,4,0,0], [0,4,4,0], [0,0,4,0]],
        [[0,0,0,0], [0,0,0,0], [0,4,4,0], [4,4,0,0]],
        [[0,0,0,0], [4,0,0,0], [4,4,0,0], [0,4,0,0]]
    ],
    // Z
    [
        [[0,0,0,0], [5,5,0,0], [0,5,5,0], [0,0,0,0]],
        [[0,0,0,0], [0,0,5,0], [0,5,5,0], [0,5,0,0]],
        [[0,0,0,0], [0,0,0,0], [5,5,0,0], [0,5,5,0]],
        [[0,0,0,0], [0,5,0,0], [5,5,0,0], [5,0,0,0]]
    ],
    // J
    [
        [[0,0,0,0], [0,6,0,0], [0,6,0,0], [6,6,0,0]],
        [[0,0,0,0], [6,0,0,0], [6,6,6,0], [0,0,0,0]],
        [[0,0,0,0], [0,6,6,0], [0,6,0,0], [0,6,0,0]],
        [[0,0,0,0], [0,0,0,0], [6,6,6,0], [0,0,6,0]]
    ],
    // L
    [
        [[0,0,0,0], [7,7,0,0], [0,7,0,0], [0,7,0,0]],
        [[0,0,0,0], [0,0,0,0], [7,7,7,0], [7,0,0,0]],
        [[0,0,0,0], [0,7,0,0], [0,7,0,0], [0,7,7,0]],
        [[0,0,0,0], [0,0,7,0], [7,7,7,0], [0,0,0,0]]
    ]
];

// 게임 상태
let board = [];
let currentPiece = null;
let nextPiece = null;
let score = 0;
let level = 1;
let lines = 0;
let gameOver = false;
let isPaused = false;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

// 보드 초기화
function createBoard() {
    return Array(BOARD_HEIGHT).fill().map(() => Array(BOARD_WIDTH).fill(0));
}

// 랜덤 블록 생성
function createPiece() {
    const shapeIndex = Math.floor(Math.random() * SHAPES.length);
    return {
        shape: SHAPES[shapeIndex],
        color: shapeIndex + 1,
        rotation: 0,
        x: Math.floor(BOARD_WIDTH / 2) - 2,
        y: 0
    };
}

// 충돌 감지
function collides(piece, offsetX = 0, offsetY = 0, rotation = piece.rotation) {
    const shape = piece.shape[rotation];
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x] !== 0) {
                const newX = piece.x + x + offsetX;
                const newY = piece.y + y + offsetY;

                if (newX < 0 || newX >= BOARD_WIDTH || newY >= BOARD_HEIGHT) {
                    return true;
                }

                if (newY >= 0 && board[newY][newX] !== 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

// 블록을 보드에 합치기
function merge() {
    const shape = currentPiece.shape[currentPiece.rotation];
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x] !== 0) {
                const boardY = currentPiece.y + y;
                const boardX = currentPiece.x + x;
                if (boardY >= 0) {
                    board[boardY][boardX] = currentPiece.color;
                }
            }
        }
    }
}

// 라인 클리어
function clearLines() {
    let linesCleared = 0;

    for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
        if (board[y].every(cell => cell !== 0)) {
            board.splice(y, 1);
            board.unshift(Array(BOARD_WIDTH).fill(0));
            linesCleared++;
            y++; // 같은 행을 다시 체크
        }
    }

    if (linesCleared > 0) {
        lines += linesCleared;
        // 점수 계산 (1줄: 100, 2줄: 300, 3줄: 500, 4줄: 800)
        const points = [0, 100, 300, 500, 800];
        score += points[linesCleared] * level;

        // 레벨 업 (10줄마다)
        level = Math.floor(lines / 10) + 1;
        dropInterval = Math.max(100, 1000 - (level - 1) * 100);

        updateScore();
    }
}

// 블록 이동
function move(dir) {
    if (!collides(currentPiece, dir, 0)) {
        currentPiece.x += dir;
    }
}

// 블록 회전
function rotate() {
    const newRotation = (currentPiece.rotation + 1) % 4;
    if (!collides(currentPiece, 0, 0, newRotation)) {
        currentPiece.rotation = newRotation;
    }
}

// 블록 떨어뜨리기
function drop() {
    if (!collides(currentPiece, 0, 1)) {
        currentPiece.y++;
        dropCounter = 0;
    } else {
        merge();
        clearLines();
        currentPiece = nextPiece;
        nextPiece = createPiece();

        if (collides(currentPiece)) {
            endGame();
        }
    }
}

// 하드 드롭 (즉시 낙하)
function hardDrop() {
    while (!collides(currentPiece, 0, 1)) {
        currentPiece.y++;
        score += 2; // 하드 드롭 보너스
    }
    drop();
    updateScore();
}

// 보드 그리기
function drawBoard() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (let y = 0; y < BOARD_HEIGHT; y++) {
        for (let x = 0; x < BOARD_WIDTH; x++) {
            if (board[y][x] !== 0) {
                drawBlock(ctx, x, y, COLORS[board[y][x]]);
            }
        }
    }
}

// 현재 블록 그리기
function drawPiece() {
    const shape = currentPiece.shape[currentPiece.rotation];
    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x] !== 0) {
                drawBlock(ctx, currentPiece.x + x, currentPiece.y + y, COLORS[currentPiece.color]);
            }
        }
    }
}

// 다음 블록 그리기
function drawNextPiece() {
    nextCtx.fillStyle = '#fff';
    nextCtx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    const shape = nextPiece.shape[0];
    const blockSize = 25;
    const offsetX = (nextCanvas.width - blockSize * 4) / 2;
    const offsetY = (nextCanvas.height - blockSize * 4) / 2;

    for (let y = 0; y < shape.length; y++) {
        for (let x = 0; x < shape[y].length; x++) {
            if (shape[y][x] !== 0) {
                nextCtx.fillStyle = COLORS[nextPiece.color];
                nextCtx.fillRect(
                    offsetX + x * blockSize + 1,
                    offsetY + y * blockSize + 1,
                    blockSize - 2,
                    blockSize - 2
                );

                // 3D 효과
                nextCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                nextCtx.fillRect(
                    offsetX + x * blockSize + 1,
                    offsetY + y * blockSize + 1,
                    blockSize - 2,
                    5
                );
            }
        }
    }
}

// 블록 그리기 (3D 효과)
function drawBlock(context, x, y, color) {
    const px = x * BLOCK_SIZE;
    const py = y * BLOCK_SIZE;

    context.fillStyle = color;
    context.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);

    // 하이라이트
    context.fillStyle = 'rgba(255, 255, 255, 0.3)';
    context.fillRect(px + 1, py + 1, BLOCK_SIZE - 2, 5);

    // 그림자
    context.fillStyle = 'rgba(0, 0, 0, 0.3)';
    context.fillRect(px + 1, py + BLOCK_SIZE - 6, BLOCK_SIZE - 2, 5);
}

// 점수 업데이트
function updateScore() {
    document.getElementById('score').textContent = score;
    document.getElementById('level').textContent = level;
    document.getElementById('lines').textContent = lines;
}

// 게임 시작
function startGame() {
    board = createBoard();
    currentPiece = createPiece();
    nextPiece = createPiece();
    score = 0;
    level = 1;
    lines = 0;
    gameOver = false;
    isPaused = false;
    dropInterval = 1000;

    updateScore();
    document.getElementById('game-over').classList.add('hidden');

    requestAnimationFrame(gameLoop);
}

// 게임 종료
function endGame() {
    gameOver = true;
    document.getElementById('final-score').textContent = score;
    document.getElementById('game-over').classList.remove('hidden');
}

// 게임 루프
function gameLoop(time = 0) {
    if (gameOver || isPaused) return;

    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;

    if (dropCounter > dropInterval) {
        drop();
    }

    drawBoard();
    drawPiece();
    drawNextPiece();

    requestAnimationFrame(gameLoop);
}

// 키보드 입력 처리
document.addEventListener('keydown', (e) => {
    if (gameOver) return;

    switch(e.key) {
        case 'ArrowLeft':
            move(-1);
            break;
        case 'ArrowRight':
            move(1);
            break;
        case 'ArrowDown':
            drop();
            score += 1; // 소프트 드롭 보너스
            updateScore();
            break;
        case 'ArrowUp':
            rotate();
            break;
        case ' ':
            e.preventDefault();
            hardDrop();
            break;
        case 'p':
        case 'P':
            isPaused = !isPaused;
            if (!isPaused) {
                requestAnimationFrame(gameLoop);
            }
            break;
    }

    if (!gameOver && !isPaused) {
        drawBoard();
        drawPiece();
        drawNextPiece();
    }
});

// 재시작 버튼
document.getElementById('restart-btn').addEventListener('click', () => {
    startGame();
});

// 게임 시작
startGame();
