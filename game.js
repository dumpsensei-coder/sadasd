const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const music = document.getElementById("bgMusic");
const musicBtn = document.getElementById("musicToggle");
const startOverlay = document.getElementById("startOverlay");
const startBtn = document.getElementById("startBtn");

let width, height, scale;
let gameRunning = false;
let score = 0;
let level = 1;
let highScore = localStorage.getItem("flappyHighScore") || 0;
let pipes = [];
let particles = [];
let frameCount = 0;
let bgOffset = 0;

let birdImg = new Image();
birdImg.src = localStorage.getItem("selectedBird") || "bird.png";

let bird = { x: 0, y: 0, w: 0, h: 0, velocity: 0, gravity: 0, lift: 0 };

// --- MUSIC FIX ---
function toggleMusic() {
    if (music.paused) {
        music.play().catch(e => console.log("Audio blocked: ", e));
        musicBtn.innerText = "🎵 Music: ON";
        musicBtn.classList.add("on");
    } else {
        music.pause();
        musicBtn.innerText = "🎵 Music: OFF";
        musicBtn.classList.remove("on");
    }
}

musicBtn.addEventListener("click", (e) => {
    e.stopPropagation(); // Prevents jump when clicking toggle
    toggleMusic();
});

startBtn.addEventListener("click", () => {
    startOverlay.style.display = "none";
    // Play music immediately on first click
    music.play().then(() => {
        musicBtn.innerText = "🎵 Music: ON";
        musicBtn.classList.add("on");
    }).catch(() => {});
    initGame();
});

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
    scale = height / 800;
}

function initGame() {
    score = 0;
    level = 1;
    bird.w = 45 * scale;
    bird.h = 45 * scale;
    bird.x = width * 0.2;
    bird.y = height / 2;
    bird.velocity = 0;
    bird.gravity = 0.4 * scale;
    bird.lift = -7.5 * scale;
    
    pipes = [];
    particles = [];
    frameCount = 0;
    gameRunning = true;
    document.getElementById("gameOver").classList.remove("active");
}

function update() {
    if (!gameRunning) return;

    // Difficulty every 10 points
    level = Math.floor(score / 10) + 1;
    let currentGravity = bird.gravity + (level * 0.02 * scale);
    let pipeSpeed = (3 + (level * 0.4)) * scale;
    let currentGap = Math.max(130 * scale, (200 * scale) - (level * 10));

    bgOffset += 1.5 * scale;
    bird.velocity += currentGravity;
    bird.y += bird.velocity;

    // Aesthetic particles
    if (frameCount % 4 === 0) {
        particles.push({ x: bird.x, y: bird.y + bird.h / 2, s: 5*scale, a: 1 });
    }

    if (bird.y + bird.h > height || bird.y < 0) endGame();

    pipes.forEach((pipe, i) => {
        pipe.x -= pipeSpeed;
        if (bird.x < pipe.x + pipe.w && bird.x + bird.w > pipe.x &&
           (bird.y < pipe.top || bird.y + bird.h > height - pipe.bottom)) {
            endGame();
        }
        if (!pipe.passed && bird.x > pipe.x + pipe.w) {
            score++;
            pipe.passed = true;
        }
        if (pipe.x + pipe.w < 0) pipes.splice(i, 1);
    });

    let spawnRate = Math.max(70, 110 - (level * 5));
    if (frameCount % Math.floor(spawnRate / scale) === 0) {
        const top = Math.random() * (height - currentGap - 200 * scale) + 100 * scale;
        pipes.push({ x: width, w: 65 * scale, top: top, bottom: height - top - currentGap, passed: false });
    }
    frameCount++;
}

function draw() {
    // Background
    let skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, "#0f0c29"); 
    skyGrad.addColorStop(1, "#24243e"); 
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, width, height);

    drawMountains(bgOffset * 0.3, height * 0.3, "#16213e", 180 * scale);
    drawMountains(bgOffset * 0.6, height * 0.15, "#0f3460", 120 * scale);

    particles.forEach((p, i) => {
        p.a -= 0.02;
        ctx.fillStyle = `rgba(233, 69, 96, ${p.a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.s, 0, Math.PI*2);
        ctx.fill();
        if(p.a <= 0) particles.splice(i, 1);
    });

    pipes.forEach(pipe => {
        ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
        ctx.strokeStyle = level >= 2 ? "#e94560" : "rgba(255, 255, 255, 0.3)";
        ctx.lineWidth = 3;
        ctx.fillRect(pipe.x, 0, pipe.w, pipe.top);
        ctx.strokeRect(pipe.x, 0, pipe.w, pipe.top);
        ctx.fillRect(pipe.x, height - pipe.bottom, pipe.w, pipe.bottom);
        ctx.strokeRect(pipe.x, height - pipe.bottom, pipe.w, pipe.bottom);
    });

    ctx.save();
    ctx.translate(bird.x + bird.w/2, bird.y + bird.h/2);
    ctx.rotate(Math.min(Math.PI/4, Math.max(-Math.PI/4, bird.velocity * 0.05)));
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#e94560";
    ctx.drawImage(birdImg, -bird.w/2, -bird.h/2, bird.w, bird.h);
    ctx.restore();

    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = `${50 * scale}px 'Fredoka One'`;
    ctx.fillText(score, width / 2, 90 * scale);
    ctx.font = `${18 * scale}px 'Fredoka One'`;
    ctx.globalAlpha = 0.5;
    ctx.fillText(`LVL ${level}`, width / 2, 120 * scale);
    ctx.globalAlpha = 1;
}

function drawMountains(offset, mHeight, color, peakSize) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let i = 0; i <= width + peakSize; i += peakSize) {
        let x = i - (offset % peakSize);
        let y = height - mHeight - (i % 2 === 0 ? 40 * scale : 10 * scale);
        ctx.lineTo(x, y);
    }
    ctx.lineTo(width, height);
    ctx.fill();
}

function endGame() {
    gameRunning = false;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("flappyHighScore", highScore);
    }
    const gameOverDiv = document.getElementById("gameOver");
    gameOverDiv.classList.add("active");
    gameOverDiv.innerHTML = `
        <div class="game-over-card">
            <h1 style="color:#e94560; font-size:12vw;">MANGO!</h1>
            <p style="font-size:8vw;">SCORE: ${score}</p>
            <p style="font-size:5vw; opacity:0.6;">BEST: ${highScore}</p>
            <br>
            <button onclick="initGame()" class="btn" style="width:100%">ISAPA?</button>
            <a href="index.html" class="btn" style="background:#0f3460; margin-top:10px; font-size:5vw;">HOME</a>
        </div>
    `;
}

function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
}

const handleAction = (e) => {
    if(e.type === 'touchstart') e.preventDefault();
    if(gameRunning) bird.velocity = bird.lift;
};

canvas.addEventListener("touchstart", handleAction, {passive: false});
canvas.addEventListener("mousedown", handleAction);
window.addEventListener("keydown", (e) => { if(e.code === "Space") handleAction(e); });

window.addEventListener("resize", resize);
resize();
loop();