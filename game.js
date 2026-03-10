const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Responsive canvas
function resizeCanvas() {
    const maxW = Math.min(window.innerWidth - 32, 660);
    canvas.width = maxW;
    canvas.height = Math.round(maxW * 0.27);
    GROUND_Y = canvas.height - 40;
}
let GROUND_Y;
resizeCanvas();
window.addEventListener("resize", () => { resizeCanvas(); resetPositions(); });

// ─── Palette ───────────────────────────────────────────────────────────────
const C = {
    bg: "#16213e",
    ground: "#4ecca3",
    dino: "#4ecca3",
    cactus: "#e94560",
    bird: "#ffd369",
    cloud: "#2a3f6f",
    textPrimary: "#4ecca3",
    textDim: "#556677",
    gameover: "#e94560",
    star: "#4ecca366",
};

// ─── State ──────────────────────────────────────────────────────────────────
let gameState = "idle"; // idle | running | dead
let score = 0;
let hiScore = parseInt(localStorage.getItem("dino_hi") || "0");
let frame = 0;
let speed = 4;
let animFrame;

// ─── Dino ───────────────────────────────────────────────────────────────────
const dino = {
    x: 60,
    y: 0,
    w: 36,
    h: 44,
    vy: 0,
    gravity: 0.55,
    jumpForce: -11,
    onGround: true,
    legFrame: 0,
    ducking: false,
    get hitbox() {
        return { x: this.x + 6, y: this.y + 4, w: this.w - 12, h: this.h - 8 };
    },
    reset() {
        this.y = GROUND_Y - this.h;
        this.vy = 0;
        this.onGround = true;
        this.ducking = false;
    },
    jump() {
        if (this.onGround) {
            this.vy = this.jumpForce;
            this.onGround = false;
        }
    },
    update() {
        if (!this.onGround) {
            this.vy += this.gravity;
            this.y += this.vy;
            if (this.y >= GROUND_Y - this.h) {
                this.y = GROUND_Y - this.h;
                this.vy = 0;
                this.onGround = true;
            }
        }
        if (this.onGround && frame % 8 === 0) this.legFrame ^= 1;
    },
    draw() {
        const x = this.x, y = this.y;
        ctx.fillStyle = C.dino;
        ctx.shadowColor = C.dino;
        ctx.shadowBlur = 8;

        // Body
        ctx.fillRect(x + 4, y + 12, 24, 20);
        // Head
        ctx.fillRect(x + 14, y, 18, 16);
        // Eye
        ctx.fillStyle = C.bg;
        ctx.fillRect(x + 27, y + 4, 4, 4);
        ctx.fillStyle = C.dino;
        // Mouth snout
        ctx.fillRect(x + 29, y + 12, 6, 4);
        // Tail
        ctx.fillRect(x, y + 18, 8, 8);
        ctx.fillRect(x - 4, y + 22, 8, 6);

        // Legs
        ctx.fillStyle = C.dino;
        if (this.onGround) {
            if (this.legFrame === 0) {
                ctx.fillRect(x + 8, y + 32, 8, 12);
                ctx.fillRect(x + 20, y + 32, 8, 8);
            } else {
                ctx.fillRect(x + 8, y + 32, 8, 8);
                ctx.fillRect(x + 20, y + 32, 8, 12);
            }
        } else {
            ctx.fillRect(x + 8, y + 32, 8, 10);
            ctx.fillRect(x + 20, y + 32, 8, 10);
        }
        ctx.shadowBlur = 0;
    }
};

// ─── Obstacles ──────────────────────────────────────────────────────────────
const obstacles = [];
const CACTUS_TYPES = [
    { w: 14, h: 34, arms: 0 },
    { w: 18, h: 44, arms: 1 },
    { w: 30, h: 38, arms: 2 },
];

function spawnObstacle() {
    const t = CACTUS_TYPES[Math.floor(Math.random() * CACTUS_TYPES.length)];
    obstacles.push({
        x: canvas.width + 10,
        y: GROUND_Y - t.h,
        w: t.w,
        h: t.h,
        arms: t.arms,
        type: "cactus",
        hitbox() { return { x: this.x + 3, y: this.y + 3, w: this.w - 6, h: this.h - 3 }; }
    });
}

let nextSpawn = 90;

function updateObstacles() {
    nextSpawn--;
    if (nextSpawn <= 0) {
        spawnObstacle();
        nextSpawn = Math.floor(Math.random() * 60 + 60) - Math.min(score / 50, 30);
    }
    for (let i = obstacles.length - 1; i >= 0; i--) {
        obstacles[i].x -= speed;
        if (obstacles[i].x + obstacles[i].w < -10) obstacles.splice(i, 1);
    }
}

function drawCactus(obs) {
    ctx.fillStyle = C.cactus;
    ctx.shadowColor = C.cactus;
    ctx.shadowBlur = 6;
    const { x, y, w, h } = obs;
    // Trunk
    const tx = x + Math.floor(w / 2) - 5;
    ctx.fillRect(tx, y, 10, h);
    // Arms
    if (obs.arms >= 1) {
        ctx.fillRect(x, y + 12, tx - x + 2, 8);
        ctx.fillRect(x, y + 4, 8, 16);
    }
    if (obs.arms >= 2) {
        const rx = tx + 10;
        ctx.fillRect(rx, y + 18, w - (rx - x), 8);
        ctx.fillRect(x + w - 8, y + 10, 8, 16);
    }
    ctx.shadowBlur = 0;
}

// ─── Clouds ──────────────────────────────────────────────────────────────────
const clouds = [];
for (let i = 0; i < 4; i++) {
    clouds.push({
        x: Math.random() * canvas.width,
        y: Math.random() * (GROUND_Y * 0.5) + 10,
        w: Math.random() * 60 + 30,
        speed: Math.random() * 0.5 + 0.3,
    });
}
function updateClouds() {
    clouds.forEach(c => {
        c.x -= c.speed;
        if (c.x + c.w < 0) {
            c.x = canvas.width + 10;
            c.y = Math.random() * (GROUND_Y * 0.5) + 10;
        }
    });
}
function drawClouds() {
    ctx.fillStyle = C.cloud;
    clouds.forEach(c => {
        const r = c.w / 2;
        ctx.beginPath();
        ctx.ellipse(c.x + r, c.y + 8, r, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + r * 0.5, c.y + 12, r * 0.45, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(c.x + r * 1.5, c.y + 12, r * 0.4, 6, 0, 0, Math.PI * 2);
        ctx.fill();
    });
}

// ─── Stars ───────────────────────────────────────────────────────────────────
const stars = Array.from({ length: 40 }, () => ({
    x: Math.random() * 1000,
    y: Math.random() * 80,
    r: Math.random() * 1.5 + 0.5,
}));
function drawStars() {
    ctx.fillStyle = C.star;
    stars.forEach(s => {
        ctx.beginPath();
        ctx.arc(s.x % canvas.width, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
    });
}

// ─── Ground ───────────────────────────────────────────────────────────────────
let groundOffset = 0;
function drawGround() {
    ctx.strokeStyle = C.ground;
    ctx.shadowColor = C.ground;
    ctx.shadowBlur = 4;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    ctx.lineTo(canvas.width, GROUND_Y);
    ctx.stroke();

    // Dashes
    ctx.shadowBlur = 0;
    ctx.strokeStyle = C.ground + "44";
    ctx.lineWidth = 1;
    ctx.setLineDash([8, 16]);
    ctx.lineDashOffset = -groundOffset;
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y + 5);
    ctx.lineTo(canvas.width, GROUND_Y + 5);
    ctx.stroke();
    ctx.setLineDash([]);
    groundOffset = (groundOffset + speed) % 24;
}

// ─── Collision ───────────────────────────────────────────────────────────────
function checkCollision() {
    const d = dino.hitbox;
    for (const obs of obstacles) {
        const o = obs.hitbox();
        if (d.x < o.x + o.w && d.x + d.w > o.x && d.y < o.y + o.h && d.y + d.h > o.y) {
            return true;
        }
    }
    return false;
}

// ─── HUD ─────────────────────────────────────────────────────────────────────
function drawHUD() {
    ctx.fillStyle = C.textPrimary;
    ctx.shadowColor = C.textPrimary;
    ctx.shadowBlur = 6;
    ctx.font = "bold 11px 'Press Start 2P', monospace";
    ctx.fillText(`${String(score).padStart(5, "0")}`, canvas.width - 90, 22);

    ctx.fillStyle = C.textDim;
    ctx.shadowBlur = 0;
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.fillText(`HI ${String(hiScore).padStart(5, "0")}`, canvas.width - 90, 38);

    // Speed bar update
    const pct = Math.min((speed - 4) / 8 * 100, 100);
    document.getElementById("speed-bar").style.width = (5 + pct * 0.95) + "%";
    document.getElementById("score-val").textContent = String(score).padStart(5, "0");
    document.getElementById("hi-val").textContent = String(hiScore).padStart(5, "0");
}

// ─── Screens ─────────────────────────────────────────────────────────────────
function drawIdleScreen() {
    ctx.fillStyle = C.textPrimary;
    ctx.shadowColor = C.textPrimary;
    ctx.shadowBlur = 12;
    ctx.font = "bold 10px 'Press Start 2P', monospace";
    ctx.textAlign = "center";
    ctx.fillText("PRESS SPACE / TAP TO START", canvas.width / 2, GROUND_Y - 20);
    ctx.shadowBlur = 0;
    ctx.textAlign = "left";
}

function drawGameOverScreen() {
    // Dim overlay
    ctx.fillStyle = "rgba(22, 33, 62, 0.5)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.fillStyle = C.gameover;
    ctx.shadowColor = C.gameover;
    ctx.shadowBlur = 20;
    ctx.font = "bold 14px 'Press Start 2P', monospace";
    ctx.fillText("GAME OVER", canvas.width / 2, GROUND_Y - 40);

    ctx.shadowBlur = 0;
    ctx.fillStyle = C.textPrimary;
    ctx.font = "8px 'Press Start 2P', monospace";
    ctx.fillText("SCORE: " + score, canvas.width / 2, GROUND_Y - 18);

    ctx.fillStyle = C.textDim;
    ctx.font = "7px 'Press Start 2P', monospace";
    ctx.fillText("SPACE / TAP TO RESTART", canvas.width / 2, GROUND_Y);
    ctx.textAlign = "left";
}

// ─── Reset ────────────────────────────────────────────────────────────────────
function resetPositions() {
    dino.w = 36; dino.h = 44;
    dino.x = 60;
    dino.reset();
}

function startGame() {
    score = 0;
    speed = 4;
    frame = 0;
    nextSpawn = 90;
    obstacles.length = 0;
    resetPositions();
    gameState = "running";
}

// ─── Main Loop ────────────────────────────────────────────────────────────────
function loop() {
    ctx.fillStyle = C.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawStars();
    updateClouds();
    drawClouds();
    drawGround();

    if (gameState === "running") {
        frame++;
        score++;
        speed = 4 + score / 300;

        dino.update();
        updateObstacles();

        if (checkCollision()) {
            gameState = "dead";
            if (score > hiScore) {
                hiScore = score;
                localStorage.setItem("dino_hi", hiScore);
            }
        }
    }

    obstacles.forEach(drawCactus);
    dino.draw();
    drawHUD();

    if (gameState === "idle") drawIdleScreen();
    if (gameState === "dead") drawGameOverScreen();

    animFrame = requestAnimationFrame(loop);
}

// ─── Input ────────────────────────────────────────────────────────────────────
function handleAction() {
    if (gameState === "idle" || gameState === "dead") {
        startGame();
    } else if (gameState === "running") {
        dino.jump();
    }
}

document.addEventListener("keydown", e => {
    if (e.code === "Space" || e.code === "ArrowUp") {
        e.preventDefault();
        handleAction();
    }
});

canvas.addEventListener("touchstart", e => {
    e.preventDefault();
    handleAction();
}, { passive: false });

canvas.addEventListener("click", () => handleAction());

// ─── Start ────────────────────────────────────────────────────────────────────
resetPositions();
loop();
