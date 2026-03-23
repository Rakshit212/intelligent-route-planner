/* ============================================================
   RouteAI — Intelligent Delivery Route Planner
   main.js  |  UI Logic + A* Simulation Engine
   ============================================================ */

// ════════════════════════════════════════════════
// 1. CUSTOM CURSOR
// ════════════════════════════════════════════════
const cursor = document.getElementById('cursor');
const cursorRing = document.getElementById('cursorRing');
let mx = 0, my = 0, rx = 0, ry = 0;

document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + 'px';
    cursor.style.top = my + 'px';
});

(function animRing() {
    rx += (mx - rx) * 0.12;
    ry += (my - ry) * 0.12;
    cursorRing.style.left = rx + 'px';
    cursorRing.style.top = ry + 'px';
    requestAnimationFrame(animRing);
})();


// ════════════════════════════════════════════════
// 2. SCROLL REVEAL (IntersectionObserver)
// ════════════════════════════════════════════════
const revealEls = document.querySelectorAll(
    '.reveal, .card, .step, .tool-card, .outcome-card, .rep-feature, .prog-fill'
);
const observer = new IntersectionObserver(entries => {
    entries.forEach(el => {
        if (el.isIntersecting) el.target.classList.add('visible');
    });
}, { threshold: 0.15 });

revealEls.forEach(el => observer.observe(el));


// ════════════════════════════════════════════════
// 3. HERO GRAPH — animated delivery nodes
// ════════════════════════════════════════════════
const heroCanvas = document.getElementById('graphCanvas');
const heroSVG = document.getElementById('graphSVG');

const heroNodes = [
    { id: 'DEPOT', x: 50, y: 45, type: 'depot' },
    { id: 'A', x: 20, y: 15 },
    { id: 'B', x: 78, y: 18 },
    { id: 'C', x: 10, y: 65 },
    { id: 'D', x: 62, y: 72 },
    { id: 'E', x: 85, y: 50 },
    { id: 'F', x: 38, y: 88 },
];

const heroEdges = [
    [0, 1, 5], [0, 2, 7], [0, 4, 6], [1, 2, 4], [1, 4, 8],
    [2, 5, 3], [3, 6, 5], [4, 5, 2], [5, 6, 4], [0, 3, 9], [2, 3, 6]
];

function buildHeroEdges() {
    heroSVG.innerHTML = '';
    const w = heroCanvas.offsetWidth || 400;
    const h = heroCanvas.offsetHeight || 380;

    heroEdges.forEach(([a, b, weight]) => {
        const na = heroNodes[a], nb = heroNodes[b];
        const x1 = na.x / 100 * w, y1 = na.y / 100 * h;
        const x2 = nb.x / 100 * w, y2 = nb.y / 100 * h;

        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', x1); line.setAttribute('y1', y1);
        line.setAttribute('x2', x2); line.setAttribute('y2', y2);
        line.setAttribute('stroke', 'rgba(0,212,255,0.2)');
        line.setAttribute('stroke-width', '1.5');
        line.setAttribute('stroke-dasharray', '4,4');
        heroSVG.appendChild(line);

        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const txt = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        txt.setAttribute('x', mx); txt.setAttribute('y', my);
        txt.setAttribute('fill', 'rgba(100,116,139,0.9)');
        txt.setAttribute('font-size', '10');
        txt.setAttribute('font-family', 'Share Tech Mono');
        txt.setAttribute('text-anchor', 'middle');
        txt.textContent = weight;
        heroSVG.appendChild(txt);
    });
}

function buildHeroNodes() {
    document.querySelectorAll('.graph-node').forEach(n => n.remove());
    const w = heroCanvas.offsetWidth || 400;
    const h = heroCanvas.offsetHeight || 380;

    heroNodes.forEach(n => {
        const div = document.createElement('div');
        div.className = 'graph-node' + (n.type === 'depot' ? ' depot' : '');
        div.textContent = n.id;
        const size = n.type === 'depot' ? 60 : 48;
        div.style.left = (n.x / 100 * w - size / 2) + 'px';
        div.style.top = (n.y / 100 * h - size / 2) + 'px';
        div.style.animationDelay = (Math.random() * 2) + 's';
        heroCanvas.appendChild(div);
    });
}

buildHeroEdges();
buildHeroNodes();
window.addEventListener('resize', () => { buildHeroEdges(); buildHeroNodes(); });

// Animate active node along path
let heroPathIdx = 0;
const heroPath = [0, 1, 2, 5, 4, 3, 6, 0];
setInterval(() => {
    document.querySelectorAll('.graph-node').forEach(n => n.classList.remove('active'));
    const nodeId = heroNodes[heroPath[heroPathIdx]].id;
    document.querySelectorAll('.graph-node').forEach(n => {
        if (n.textContent === nodeId) n.classList.add('active');
    });
    heroPathIdx = (heroPathIdx + 1) % heroPath.length;
}, 900);


// ════════════════════════════════════════════════
// 4. ADJACENCY MATRIX
// ════════════════════════════════════════════════
const matData = [
    ['', 'D', 'A', 'B', 'C', 'E'],
    ['D', 0, 5, 7, 9, 6],
    ['A', 5, 0, 4, 0, 8],
    ['B', 7, 4, 0, 6, 0],
    ['C', 9, 0, 6, 0, 5],
    ['E', 6, 8, 0, 5, 0],
];

const matrixEl = document.getElementById('adjMatrix');
matData.forEach((row, ri) => {
    row.forEach((cell, ci) => {
        const div = document.createElement('div');
        div.className = 'matrix-cell';
        if (ri === 0 || ci === 0) div.classList.add('header');
        else if (cell === 0) div.classList.add('zero');
        else div.classList.add('active');
        div.textContent = cell;
        matrixEl.appendChild(div);
    });
});


// ════════════════════════════════════════════════
// 5. A* SIMULATION ENGINE
// ════════════════════════════════════════════════
const simCanvas = document.getElementById('simCanvas');
const ctx = simCanvas.getContext('2d');
const simLogEl = document.getElementById('simLog');

// ── State ──
let simNodes = [];
let simEdges = [];
let openSet = [];
let closedSet = new Set();
let stepQueue = [];
let finalRoute = [];
let exploredCount = 0;
let animTimer = null;
let simState = 'idle';   // idle | running | stepping | done
let stepIdx = 0;
let totalRouteDistance = 0;

// ── Canvas resize ──
function resizeCanvas() {
    const W = simCanvas.parentElement.clientWidth;
    simCanvas.width = W;
    simCanvas.height = Math.min(Math.max(W * 0.55, 320), 560);
    redraw();
}
window.addEventListener('resize', resizeCanvas);

// ── Logging ──
function log(msg, color) {
    const div = document.createElement('div');
    div.style.color = color || '#abaeb5';
    div.textContent = msg;
    simLogEl.appendChild(div);
    simLogEl.scrollTop = simLogEl.scrollHeight;
}

// ── Distance ──
function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}

// ── Draw arrow ──
function drawArrow(x1, y1, x2, y2, col) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const len = 8, spread = 0.4;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx - len * Math.cos(angle - spread), my - len * Math.sin(angle - spread));
    ctx.moveTo(mx, my);
    ctx.lineTo(mx - len * Math.cos(angle + spread), my - len * Math.sin(angle + spread));
    ctx.strokeStyle = col;
    ctx.lineWidth = 2;
    ctx.stroke();
}

// ── Main draw ──
function redraw() {
    const W = simCanvas.width, H = simCanvas.height;
    ctx.clearRect(0, 0, W, H);

    // Grid
    ctx.strokeStyle = 'rgba(148,163,184,0.2)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // All edges
    simEdges.forEach(e => {
        const a = simNodes[e.a], b = simNodes[e.b];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(148,163,184,0.6)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
        // weight label
        ctx.fillStyle = 'rgba(100,116,139,0.9)';
        ctx.font = '10px Share Tech Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(Math.round(e.weight), (a.x + b.x) / 2, (a.y + b.y) / 2 - 4);
    });

    // Explored edges (purple)
    stepQueue.slice(0, exploredCount).forEach(step => {
        if (step.parent == null) return;
        const a = simNodes[step.parent], b = simNodes[step.node];
        ctx.beginPath();
        ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = 'rgba(123,47,255,0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();
    });

    // Final route (teal)
    if (finalRoute.length > 1) {
        ctx.beginPath();
        ctx.moveTo(simNodes[finalRoute[0]].x, simNodes[finalRoute[0]].y);
        for (let i = 1; i < finalRoute.length; i++)
            ctx.lineTo(simNodes[finalRoute[i]].x, simNodes[finalRoute[i]].y);
        ctx.lineTo(simNodes[finalRoute[0]].x, simNodes[finalRoute[0]].y);
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#10b981';
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.shadowBlur = 0;
        // arrows
        for (let i = 0; i < finalRoute.length; i++) {
            const from = simNodes[finalRoute[i]];
            const to = simNodes[finalRoute[(i + 1) % finalRoute.length]];
            drawArrow(from.x, from.y, to.x, to.y, '#10b981');
        }
    }

    // Nodes
    simNodes.forEach((n, i) => {
        const isDepot = i === 0;
        const inOpen = openSet.some(o => o.node === i);
        const inClosed = closedSet.has(i);
        const inFinal = finalRoute.includes(i);

        let color, glow, borderCol, r;
        if (isDepot) { color = 'rgba(16,185,129,0.2)'; borderCol = '#10b981'; glow = '#10b981'; r = 20; }
        else if (inFinal) { color = 'rgba(59,130,246,0.2)'; borderCol = '#3b82f6'; glow = '#3b82f6'; r = 16; }
        else if (inClosed) { color = 'rgba(139,92,246,0.2)'; borderCol = '#8b5cf6'; glow = '#8b5cf6'; r = 16; }
        else if (inOpen) { color = 'rgba(234,179,8,0.2)'; borderCol = '#eab308'; glow = '#eab308'; r = 16; }
        else { color = 'rgba(59,130,246,0.1)'; borderCol = 'rgba(59,130,246,0.4)'; glow = null; r = 16; }

        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 16; }
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = isDepot ? '#10b981' : (inClosed ? '#8b5cf6' : (inOpen ? '#eab308' : '#3b82f6'));
        ctx.font = `bold ${isDepot ? 11 : 10}px Orbitron, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(n.label, n.x, n.y);
        ctx.textBaseline = 'alphabetic';

        // g-cost display
        if (stepQueue[i] && stepQueue[i].gCost !== undefined) {
            ctx.fillStyle = 'rgba(100,116,139,0.9)';
            ctx.font = '9px Share Tech Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText('g:' + Math.round(stepQueue[i].gCost), n.x, n.y - r - 4);
        }
    });
}

// ── Place node on click ──
simCanvas.addEventListener('click', e => {
    if (simState === 'running') return;
    const rect = simCanvas.getBoundingClientRect();
    const scaleX = simCanvas.width / rect.width;
    const scaleY = simCanvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    for (const n of simNodes) {
        if (Math.hypot(n.x - x, n.y - y) < 35) return;
    }

    const label = simNodes.length === 0 ? 'DEPOT' : 'S' + simNodes.length;
    simNodes.push({ x, y, id: simNodes.length, label });

    if (simNodes.length > 1) {
        const newIdx = simNodes.length - 1;
        simNodes.slice(0, newIdx)
            .map((n, i) => ({ i, d: dist(n, simNodes[newIdx]) }))
            .sort((a, b) => a.d - b.d)
            .slice(0, Math.min(3, newIdx))
            .forEach(({ i, d }) => {
                if (!simEdges.find(e => (e.a === i && e.b === newIdx) || (e.a === newIdx && e.b === i)))
                    simEdges.push({ a: i, b: newIdx, weight: d });
            });
    }

    document.getElementById('statNodes').textContent = simNodes.length;
    document.getElementById('simHint').style.opacity = simNodes.length >= 2 ? '0' : '1';
    log(`// Node added: ${label} at (${Math.round(x)}, ${Math.round(y)})`,
        simNodes.length === 1 ? '#10b981' : '#3b82f6');
    resetAlgoState();
    redraw();
});

// ── Reset algorithm (keep nodes) ──
function resetAlgoState() {
    openSet = []; closedSet.clear();
    finalRoute = []; exploredCount = 0; stepQueue = [];
    totalRouteDistance = 0;
    document.getElementById('statExplored').textContent = '0';
    document.getElementById('statPath').textContent = '—';
    document.getElementById('statDist').textContent = '—';
    document.getElementById('statStatus').textContent = 'READY';
    document.getElementById('statStatus').style.color = 'var(--accent3)';
    simState = 'idle';
    if (animTimer) clearInterval(animTimer);
}

// ── Build adjacency list from simEdges ──
function buildGraph() {
    const g = {};
    simNodes.forEach((_, i) => g[i] = []);
    simEdges.forEach(e => {
        g[e.a].push({ to: e.b, weight: e.weight });
        g[e.b].push({ to: e.a, weight: e.weight });
    });
    return g;
}

// ── A* single-pair search ──
function astar(graph, start, goal, nodeList) {
    const gCost = {}, fCost = {}, cameFrom = {};
    const open = new Set([start]), closed = new Set();
    const steps = [];
    gCost[start] = 0;
    fCost[start] = dist(nodeList[start], nodeList[goal]);

    while (open.size) {
        let current = [...open].reduce((a, b) =>
            (fCost[a] || Infinity) < (fCost[b] || Infinity) ? a : b);

        if (current === goal) {
            const path = [];
            let c = current;
            while (c !== undefined) { path.unshift(c); c = cameFrom[c]; }
            return { path, steps, gCost };
        }

        open.delete(current); closed.add(current);
        steps.push({ node: current, parent: cameFrom[current], gCost: gCost[current] });

        (graph[current] || []).forEach(({ to, weight }) => {
            if (closed.has(to)) return;
            const tentG = (gCost[current] || 0) + weight;
            if (tentG < (gCost[to] ?? Infinity)) {
                cameFrom[to] = current;
                gCost[to] = tentG;
                fCost[to] = tentG + dist(nodeList[to], nodeList[goal]);
                open.add(to);
            }
        });
    }
    return { path: [], steps, gCost };
}

// ── Nearest-neighbor TSP tour seed ──
function nearestNeighborTour() {
    if (simNodes.length < 2) return [];
    const unvisited = new Set(simNodes.map((_, i) => i).filter(i => i !== 0));
    const tour = [0];
    let current = 0;
    while (unvisited.size) {
        let best = null, bestD = Infinity;
        unvisited.forEach(n => {
            const d = dist(simNodes[current], simNodes[n]);
            if (d < bestD) { bestD = d; best = n; }
        });
        tour.push(best);
        unvisited.delete(best);
        current = best;
    }
    return tour;
}

// ── Build full step queue for all legs ──
function buildStepQueue() {
    const tour = nearestNeighborTour();
    const graph = buildGraph();
    const allSteps = [];
    const routeOrder = [];
    let totalD = 0;

    for (let i = 0; i < tour.length; i++) {
        const from = tour[i];
        const to = tour[(i + 1) % tour.length];
        const result = astar(graph, from, to, simNodes);
        result.steps.forEach(s => allSteps.push(s));
        result.path.forEach(n => {
            if (!routeOrder.length || routeOrder[routeOrder.length - 1] !== n)
                routeOrder.push(n);
        });
        if (result.path.length > 1) {
            for (let j = 0; j < result.path.length - 1; j++)
                totalD += dist(simNodes[result.path[j]], simNodes[result.path[j + 1]]);
        }
    }

    stepQueue = allSteps;
    finalRoute = [...new Set(routeOrder)];
    totalRouteDistance = totalD;
    return tour;
}

// ── RUN (full auto animation) ──
function runSimulation() {
    if (simNodes.length < 2) { log('// Need at least 2 nodes!', '#ff6b35'); return; }
    resetAlgoState();
    simState = 'running';
    document.getElementById('statStatus').textContent = 'SEARCHING…';
    document.getElementById('statStatus').style.color = 'var(--warn)';
    log('// ══ A* SEARCH STARTED ══', '#3b82f6');

    buildStepQueue();
    const speed = () => parseInt(document.getElementById('speedSlider').value);
    exploredCount = 0;
    finalRoute = [];

    animTimer = setInterval(() => {
        if (exploredCount < stepQueue.length) {
            const step = stepQueue[exploredCount];
            closedSet.add(step.node);
            exploredCount++;
            document.getElementById('statExplored').textContent = exploredCount;
            if (exploredCount % 3 === 0)
                log(`// Exploring ${simNodes[step.node].label} — g=${Math.round(step.gCost || 0)}`, '#abaeb5');
            redraw();
        } else {
            clearInterval(animTimer);
            simState = 'done';
            buildStepQueue();
            document.getElementById('statStatus').textContent = 'OPTIMAL ROUTE FOUND';
            document.getElementById('statStatus').style.color = '#10b981';
            document.getElementById('statPath').textContent = finalRoute.length + ' stops';
            document.getElementById('statDist').textContent = Math.round(totalRouteDistance) + ' px';
            log('// ══ ROUTE FOUND ══', '#10b981');
            log(`// Stops: ${finalRoute.map(i => simNodes[i].label).join(' → ')}`, '#10b981');
            log(`// Total distance: ${Math.round(totalRouteDistance)} units`, '#10b981');
            redraw();
        }
    }, speed() / stepQueue.length * 20 + 80);
}

// ── STEP (manual, one node at a time) ──
function stepSimulation() {
    if (simNodes.length < 2) { log('// Need at least 2 nodes!', '#ff6b35'); return; }

    if (simState === 'idle') {
        resetAlgoState();
        buildStepQueue();
        simState = 'stepping'; stepIdx = 0; finalRoute = [];
        log('// ══ STEP MODE ══', '#eab308');
        document.getElementById('statStatus').textContent = 'STEPPING…';
        document.getElementById('statStatus').style.color = '#eab308';
    }

    if (stepIdx < stepQueue.length) {
        const step = stepQueue[stepIdx];
        closedSet.add(step.node);
        exploredCount = stepIdx + 1;
        stepIdx++;
        document.getElementById('statExplored').textContent = exploredCount;
        log(`// Step ${stepIdx}: visited ${simNodes[step.node].label} g=${Math.round(step.gCost || 0)}`, '#eab308');
        redraw();
    } else {
        buildStepQueue();
        simState = 'done';
        document.getElementById('statStatus').textContent = 'OPTIMAL ROUTE FOUND';
        document.getElementById('statStatus').style.color = '#10b981';
        document.getElementById('statPath').textContent = finalRoute.length + ' stops';
        document.getElementById('statDist').textContent = Math.round(totalRouteDistance) + ' px';
        log('// ══ DONE ══', '#10b981');
        redraw();
    }
}

// ── RESET ──
function resetSim() {
    if (animTimer) clearInterval(animTimer);
    simNodes = []; simEdges = [];
    resetAlgoState();
    simLogEl.innerHTML =
        '<div style="color:var(--accent3)">// System reset</div>' +
        '<div>// Click map to place stops</div>';
    document.getElementById('statNodes').textContent = '0';
    document.getElementById('simHint').style.opacity = '1';
    redraw();
}

// ── PRESET MAP ──
function loadPreset() {
    resetSim();
    const W = simCanvas.width, H = simCanvas.height;
    const presetNodes = [
        { x: 0.50, y: 0.50, label: 'DEPOT' },
        { x: 0.20, y: 0.18, label: 'S1' },
        { x: 0.72, y: 0.15, label: 'S2' },
        { x: 0.85, y: 0.48, label: 'S3' },
        { x: 0.70, y: 0.80, label: 'S4' },
        { x: 0.32, y: 0.85, label: 'S5' },
        { x: 0.10, y: 0.55, label: 'S6' },
        { x: 0.45, y: 0.25, label: 'S7' },
    ];
    presetNodes.forEach(n =>
        simNodes.push({ x: n.x * W, y: n.y * H, label: n.label, id: simNodes.length })
    );

    const connections = [
        [0, 1], [0, 2], [0, 6], [1, 7], [1, 2], [2, 3], [3, 4],
        [4, 5], [5, 6], [6, 0], [7, 2], [7, 3], [0, 7], [4, 0], [5, 0]
    ];
    connections.forEach(([a, b]) => {
        if (!simEdges.find(e => (e.a === a && e.b === b) || (e.a === b && e.b === a)))
            simEdges.push({ a, b, weight: dist(simNodes[a], simNodes[b]) });
    });

    document.getElementById('statNodes').textContent = simNodes.length;
    document.getElementById('simHint').style.opacity = '0';
    log('// Preset city map loaded — 1 depot + 7 stops', '#10b981');
    log('// Press RUN A* to find optimal route', '#3b82f6');
    redraw();
}

// ── Init ──
resizeCanvas();
loadPreset();