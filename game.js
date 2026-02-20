const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Game Constants
const MAP_WIDTH = 2000;
const MAP_HEIGHT = 2000;
const MINIMAP_SIZE = 150;
const SCALE = MINIMAP_SIZE / MAP_WIDTH;

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Game State
let score = 0;
let kills = 0;
let trail = [];
let territory = [{ x: 450, y: 450, w: 100, h: 100 }];
let isOutside = false;

// Player Object
let player = {
    x: 500,
    y: 500,
    size: 20,
    dx: 2,
    dy: 0,
    color: "dodgerblue"
};

// Bots Setup
let bots = [];
const NUM_BOTS = 6;

function spawnBot() {
    return {
        x: Math.random() * MAP_WIDTH,
        y: Math.random() * MAP_HEIGHT,
        size: 20,
        dx: Math.random() > 0.5 ? 2 : -2,
        dy: 0,
        color: `hsl(${Math.random() * 360}, 70%, 50%)`,
        trail: []
    };
}

for (let i = 0; i < NUM_BOTS; i++) bots.push(spawnBot());

// Input Handling
window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && player.dy === 0) { player.dx = 0; player.dy = -3; }
    if (e.key === "ArrowDown" && player.dy === 0) { player.dx = 0; player.dy = 3; }
    if (e.key === "ArrowLeft" && player.dx === 0) { player.dx = -3; player.dy = 0; }
    if (e.key === "ArrowRight" && player.dx === 0) { player.dx = 3; player.dy = 0; }
});

function isPointInTerritory(x, y) {
    return territory.some(rect => x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h);
}

function captureArea() {
    if (trail.length < 2) return;
    let minX = Math.min(...trail.map(p => p.x));
    let maxX = Math.max(...trail.map(p => p.x));
    let minY = Math.min(...trail.map(p => p.y));
    let maxY = Math.max(...trail.map(p => p.y));
    let newRect = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
    territory.push(newRect);
    score += Math.floor((newRect.w * newRect.h) / 100);
    document.getElementById("scoreValue").innerText = score;
}

function resetGame() {
    player.x = 500; player.y = 500; player.dx = 2; player.dy = 0;
    trail = []; territory = [{ x: 450, y: 450, w: 100, h: 100 }];
    score = 0; kills = 0;
    document.getElementById("scoreValue").innerText = "0";
    document.getElementById("killValue").innerText = "0";
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    let camX = -player.x + canvas.width / 2;
    let camY = -player.y + canvas.height / 2;

    ctx.save();
    ctx.translate(camX, camY);

    // Draw Map Border
    ctx.strokeStyle = "#444";
    ctx.lineWidth = 10;
    ctx.strokeRect(0, 0, MAP_WIDTH, MAP_HEIGHT);

    // Draw Territory
    ctx.fillStyle = "rgba(30, 144, 255, 0.3)";
    territory.forEach(rect => ctx.fillRect(rect.x, rect.y, rect.w, rect.h));

    // Player Logic
    let inside = isPointInTerritory(player.x + 10, player.y + 10);
    if (!inside) {
        isOutside = true;
        trail.push({ x: player.x + 10, y: player.y + 10 });
        // Self-collision
        for (let i = 0; i < trail.length - 20; i++) {
            if (Math.hypot(player.x + 10 - trail[i].x, player.y + 10 - trail[i].y) < 5) resetGame();
        }
    } else if (isOutside) {
        captureArea();
        trail = [];
        isOutside = false;
    }

    // Draw Trail
    ctx.strokeStyle = "dodgerblue";
    ctx.lineWidth = 5;
    ctx.beginPath();
    if (trail.length > 0) {
        ctx.moveTo(trail[0].x, trail[0].y);
        trail.forEach(p => ctx.lineTo(p.x, p.y));
    }
    ctx.stroke();

    // Bots Logic
    bots.forEach((b, idx) => {
        if (Math.random() < 0.02) {
            const d = [{x:3,y:0},{x:-3,y:0},{x:0,y:3},{x:0,y:-3}][Math.floor(Math.random()*4)];
            if (d.x !== -b.dx && d.y !== -b.dy) { b.dx = d.x; b.dy = d.y; }
        }
        b.x += b.dx; b.y += b.dy;
        if (b.x < 0 || b.x > MAP_WIDTH) b.dx *= -1;
        if (b.y < 0 || b.y > MAP_HEIGHT) b.dy *= -1;

        b.trail.push({x: b.x+10, y: b.y+10});
        if (b.trail.length > 100) b.trail.shift();

        // Draw Bot
        ctx.strokeStyle = b.color;
        ctx.beginPath();
        if (b.trail.length > 0) {
            ctx.moveTo(b.trail[0].x, b.trail[0].y);
            b.trail.forEach(p => ctx.lineTo(p.x, p.y));
        }
        ctx.stroke();
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, b.size, b.size);

        // Combat
        if (Math.hypot(player.x - b.x, player.y - b.y) < 20) resetGame();
        b.trail.forEach(p => {
            if (Math.hypot(player.x+10 - p.x, player.y+10 - p.y) < 10) {
                kills++;
                document.getElementById("killValue").innerText = kills;
                bots[idx] = spawnBot();
            }
        });
        trail.forEach(p => {
            if (Math.hypot(b.x+10 - p.x, b.y+10 - p.y) < 10) resetGame();
        });
    });

    player.x += player.dx; player.y += player.dy;
    if (player.x < 0 || player.x > MAP_WIDTH || player.y < 0 || player.y > MAP_HEIGHT) resetGame();
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.size, player.size);

    ctx.restore();

    // Minimap
    let mx = canvas.width - MINIMAP_SIZE - 20;
    let my = canvas.height - MINIMAP_SIZE - 20;
    ctx.fillStyle = "rgba(0,0,0,0.5)";
    ctx.fillRect(mx, my, MINIMAP_SIZE, MINIMAP_SIZE);
    ctx.fillStyle = "dodgerblue";
    ctx.fillRect(mx + player.x*SCALE, my + player.y*SCALE, 4, 4);
    ctx.fillStyle = "red";
    bots.forEach(b => ctx.fillRect(mx + b.x*SCALE, my + b.y*SCALE, 3, 3));

    requestAnimationFrame(draw);
}
draw();