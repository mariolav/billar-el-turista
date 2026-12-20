function setStatus(msg) {
    document.getElementById('status-text').innerText = msg;
}

function updateUI() {
    const p1Top = document.getElementById('p1-name-top');
    if (p1Top) p1Top.innerText = STATE.playerName.toUpperCase();
    document.getElementById('ai-name-top').innerText = STATE.aiName.toUpperCase();
    document.getElementById('p1-score').innerText = STATE.scores.player;
    document.getElementById('ai-score').innerText = STATE.scores.ai;

    const badge = document.getElementById('turn-badge');
    const rowP1 = document.getElementById('row-p1');
    const rowAI = document.getElementById('row-ai');

    if (STATE.currentTurn === 'player') {
        badge.innerText = 'Tu Turno';
        badge.classList.remove('ai-turn');
        rowP1.className = 'active-player-row';
        rowP1.innerHTML = `▶ ${STATE.playerName}: <span>${STATE.scores.player}</span>`;
        rowAI.className = '';
        rowAI.innerHTML = `&nbsp;&nbsp; ${STATE.aiName}: <span>${STATE.scores.ai}</span>`;
    } else {
        badge.innerText = `Turno: ${STATE.aiName}`;
        badge.classList.add('ai-turn');
        rowP1.className = '';
        rowP1.innerHTML = `&nbsp;&nbsp; ${STATE.playerName}: <span>${STATE.scores.player}</span>`;
        rowAI.className = 'active-player-row';
        rowAI.innerHTML = `▶ ${STATE.aiName}: <span>${STATE.scores.ai}</span>`;
    }

    // Side scoreboards (Player on Left, AI on Right)
    const sP1Name = document.getElementById('side-p1-name');
    const sP1Score = document.getElementById('side-p1-score');
    const sAIName = document.getElementById('side-ai-name');
    const sAIScore = document.getElementById('side-ai-score');
    const cardP1 = document.getElementById('side-score-p1');
    const cardAI = document.getElementById('side-score-ai');

    if (sP1Name) sP1Name.innerText = STATE.playerName.toUpperCase();
    if (sP1Score) sP1Score.innerText = STATE.scores.player;
    if (sAIName) sAIName.innerText = STATE.aiName.toUpperCase();
    if (sAIScore) sAIScore.innerText = STATE.scores.ai;

    if (cardP1 && cardAI) {
        cardP1.classList.toggle('active-turn', STATE.currentTurn === 'player');
        cardAI.classList.toggle('ai-active', STATE.currentTurn === 'ai');
    }

    if (STATE.gameMode === 'casin') {
        const standing = STATE.pins.filter(p => p.standing).length;
        document.getElementById('palitos-val').innerText = `${standing}/5`;
    }
}

function syncBallColorDropdown() {
    const isClases = STATE.gameMode === 'clases';
    const isTrucos = STATE.gameMode === 'trucos';
    const isPractice = isClases || isTrucos;

    const sel = document.getElementById('ball-color-select');
    const setSel = document.getElementById('ball-set-select');
    const lessonSel = document.getElementById('lesson-select');
    const trickSel = document.getElementById('trick-select');
    const demoBtn = document.getElementById('btn-trick-demo');
    const tryBtn = document.getElementById('btn-trick-try');
    const playerSel = document.getElementById('player-select');
    const oppSel = document.getElementById('opponent-select');
    const playersBtn = document.getElementById('btn-players');
    const scoreBox = document.getElementById('score-box');

    if (playerSel) playerSel.style.display = isPractice ? 'none' : 'inline-block';
    if (lessonSel) lessonSel.style.display = isClases ? 'inline-block' : 'none';
    if (trickSel) trickSel.style.display = isTrucos ? 'inline-block' : 'none';
    if (demoBtn) demoBtn.style.display = isTrucos ? 'inline-block' : 'none';
    if (tryBtn) tryBtn.style.display = isTrucos ? 'inline-block' : 'none';
    if (sel) sel.style.display = isPractice ? 'none' : 'inline-block';
    if (setSel) setSel.style.display = isPractice ? 'none' : 'inline-block';
    if (oppSel) oppSel.style.display = isPractice ? 'none' : 'inline-block';
    if (playersBtn) playersBtn.style.display = isPractice ? 'none' : 'inline-block';
    if (scoreBox) scoreBox.style.display = isPractice ? 'none' : 'flex';
    const cardP1 = document.getElementById('side-score-p1');
    const cardAI = document.getElementById('side-score-ai');
    if (cardP1) cardP1.style.display = isPractice ? 'none' : 'block';
    if (cardAI) cardAI.style.display = isPractice ? 'none' : 'block';

    if (isPractice) return;

    if (STATE.gameMode === 'carambola') {
        setSel.innerHTML = `
            <option value="traditional">Bolas: Tradicional</option>
            <option value="modern">Bolas: Moderna (Puntos)</option>
        `;
        if (STATE.ballSet === 'competition') STATE.ballSet = 'modern';
    } else {
        setSel.innerHTML = `
            <option value="traditional">Bolas: Tradicional</option>
            <option value="competition">Bolas: Competición</option>
            <option value="modern">Bolas: Moderna (Puntos)</option>
        `;
    }
    setSel.value = STATE.ballSet;

    if (STATE.ballSet === 'traditional') {
        sel.innerHTML = `
            <option value="white">Tu bola: Blanca Lisa</option>
            <option value="white_dotted">Tu bola: Blanca Pintada</option>
        `;
        if (STATE.playerBallColor !== 'white_dotted') STATE.playerBallColor = 'white';
    } else {
        sel.innerHTML = `
            <option value="white">Tu bola: Blanca</option>
            <option value="yellow">Tu bola: Amarilla</option>
        `;
        if (STATE.playerBallColor !== 'yellow') STATE.playerBallColor = 'white';
    }
    sel.value = STATE.playerBallColor;
}

function setBallSet(ballSet) {
    STATE.ballSet = ballSet;
    syncBallColorDropdown();
    resetTable();
}

function setLesson(lesson) {
    STATE.currentLesson = lesson;
    resetTable();
}

function setMode(mode) {
    STATE.gameMode = mode;
    document.getElementById('btn-carambola').classList.toggle('active', mode === 'carambola');
    document.getElementById('btn-casin').classList.toggle('active', mode === 'casin');
    document.getElementById('btn-clases').classList.toggle('active', mode === 'clases');
    const btnTrucos = document.getElementById('btn-trucos');
    if (btnTrucos) btnTrucos.classList.toggle('active', mode === 'trucos');
    syncBallColorDropdown();
    resetTable();
}

function setPlayerBallColor(color) {
    STATE.playerBallColor = color;
    resetTable();
}

function updateBounce(val) {
    TABLE.RESTITUTION = parseFloat(val);
    let desc = `Normal (${TABLE.RESTITUTION.toFixed(2)})`;
    if (TABLE.RESTITUTION < 0.7) desc = `Suave (${TABLE.RESTITUTION.toFixed(2)})`;
    else if (TABLE.RESTITUTION >= 0.95 && TABLE.RESTITUTION < 1.05) desc = `Viva (${TABLE.RESTITUTION.toFixed(2)})`;
    else if (TABLE.RESTITUTION >= 1.05) desc = `Rápida (${TABLE.RESTITUTION.toFixed(2)})`;
    document.getElementById('bounce-val').innerText = desc;
    document.getElementById('bounce-status').innerText = desc;
}

function updateSpinUI() {
    const target = document.getElementById('ballTarget');
    const ch = document.getElementById('crosshair');
    const cx = target.clientWidth / 2;
    const cy = target.clientHeight / 2;
    const r = cx - 5;

    ch.style.left = `${cx + STATE.spinX * r}px`;
    ch.style.top = `${cy - STATE.spinY * r}px`;

    let vert = 'Centro';
    if (STATE.spinY > 0.2) vert = 'Corrido (Alto)';
    if (STATE.spinY < -0.2) vert = 'Retroceso (Bajo)';
    let horiz = '';
    if (STATE.spinX > 0.2) horiz = ' + Der';
    if (STATE.spinX < -0.2) horiz = ' + Izq';
    document.getElementById('spinLabel').innerText = `${vert}${horiz}`;
}

function adjustSpin(dx, dy) {
    STATE.spinX = Math.max(-1, Math.min(1, STATE.spinX + dx));
    STATE.spinY = Math.max(-1, Math.min(1, STATE.spinY + dy));

    const dist = Math.hypot(STATE.spinX, STATE.spinY);
    if (dist > 1) {
        STATE.spinX /= dist;
        STATE.spinY /= dist;
    }
    updateSpinUI();
}

function resetSpin() {
    STATE.spinX = 0;
    STATE.spinY = 0;
    updateSpinUI();
}

function setupLesson(midX, midY, r) {
    const d = 24;
    resetSpin();

    if (STATE.currentLesson === 'follow') {
        STATE.balls.push(new Ball(midX - 180, midY, r, 'white', 'white', true));
        STATE.balls.push(new Ball(midX, midY, r, 'red', 'red', false));
        STATE.spinY = 0.85;
        updateSpinUI();
        setStatus('CLASE 1 (Corrido): Golpe ALTO (rueda arriba). Pegale de frente a la roja y mirá cómo la blanca la sigue.');
    } else if (STATE.currentLesson === 'draw') {
        STATE.balls.push(new Ball(midX - 180, midY, r, 'white', 'white', true));
        STATE.balls.push(new Ball(midX - 50, midY, r, 'red', 'red', false));
        STATE.pins.push(new Pin(midX + 60, midY, true));
        STATE.spinY = -0.85;
        updateSpinUI();
        setStatus('CLASE 2 (Retroceso): Golpe BAJO (rueda abajo). Pegale a la roja para que la blanca vuelva hacia atrás.');
    } else if (STATE.currentLesson === 'right_english') {
        STATE.balls.push(new Ball(midX, midY + 95, r, 'white', 'white', true));
        STATE.spinX = 0.9;
        updateSpinUI();
        setStatus('CLASE 3 (Efecto Derecho): Tirale derecho a la banda superior. Con efecto derecho (Shift+Rueda), sale hacia la DERECHA.');
    } else if (STATE.currentLesson === 'left_english') {
        STATE.balls.push(new Ball(midX, midY + 95, r, 'white', 'white', true));
        STATE.spinX = -0.9;
        updateSpinUI();
        setStatus('CLASE 4 (Efecto Izquierdo): Tirale derecho a la banda superior. Con efecto izquierdo, sale hacia la IZQUIERDA.');
    } else if (STATE.currentLesson === 'bank_pins') {
        STATE.balls.push(new Ball(midX - 170, midY, r, 'white', 'white', true));
        STATE.balls.push(new Ball(midX + 170, midY, r, 'yellow', 'yellow', true));
        STATE.pins.push(new Pin(midX, midY, true));
        STATE.pins.push(new Pin(midX - d, midY, false));
        STATE.pins.push(new Pin(midX + d, midY, false));
        STATE.pins.push(new Pin(midX, midY - d, false));
        STATE.pins.push(new Pin(midX, midY + d, false));
        setStatus('CLASE 5 (Por Banda): Los palitos tapan el tiro directo. Usá la banda superior o inferior para llegar a la amarilla.');
    }
}


const CHAMPIONSHIP_TRICKS = {
    masse_curve: {
        title: '1. Massé Curva (Bending Shot)',
        desc: 'Curvá la blanca alrededor de los 5 palitos sin tocarlos para hacer carambola en la roja y amarilla.',
        demoAngleDeg: -43,
        demoForce: 13.0,
        sx: 0.85,
        sy: 0.2,
        curve: 0.16,
        allowPlayerCurve: true,
        hasPins: true,
        balls: (midX, midY, r) => [
            new Ball(midX - 200, midY, r, 'white', 'white', true),
            new Ball(midX + 120, midY + 5, r, 'red', 'red', false),
            new Ball(midX + 195, midY + 50, r, 'yellow', 'yellow', true)
        ]
    },
    bending_rebound: {
        title: '2. Banda con Efecto (Bending Rebound)',
        desc: 'Tirale a la banda superior con máximo efecto derecho para que salga disparada en ángulo imposible.',
        demoAngleDeg: -81,
        demoForce: 14.5,
        sx: 1.0,
        sy: 0.0,
        curve: 0.0,
        allowPlayerCurve: false,
        hasPins: false,
        balls: (midX, midY, r) => [
            new Ball(midX - 120, midY + 90, r, 'white', 'white', true),
            new Ball(midX + 95, midY + 30, r, 'red', 'red', false),
            new Ball(midX + 175, midY + 75, r, 'yellow', 'yellow', true)
        ]
    },
    three_cushion: {
        title: '3. Tres Bandas (Campeonato)',
        desc: 'Clásica de campeonato: pegale a la amarilla con efecto derecho, recorré 3 bandas y buscá la roja.',
        demoAngleDeg: -43,
        demoForce: 19.5,
        sx: 0.85,
        sy: 0.3,
        curve: 0.0,
        allowPlayerCurve: false,
        hasPins: false,
        balls: (midX, midY, r) => [
            new Ball(midX - 210, midY + 70, r, 'white', 'white', true),
            new Ball(midX - 110, midY - 45, r, 'yellow', 'yellow', true),
            new Ball(midX - 180, midY - 95, r, 'red', 'red', false)
        ]
    },
    draw_zigzag: {
        title: '4. Retroceso en Z (Draw Zig-Zag)',
        desc: 'Golpe bien BAJO (retroceso) a la roja para que la blanca pegue la vuelta y encuentre la amarilla.',
        demoAngleDeg: -12,
        demoForce: 13.5,
        sx: -0.4,
        sy: -1.0,
        curve: 0.0,
        allowPlayerCurve: false,
        hasPins: false,
        balls: (midX, midY, r) => [
            new Ball(midX - 60, midY, r, 'white', 'white', true),
            new Ball(midX + 110, midY - 6, r, 'red', 'red', false),
            new Ball(midX - 220, midY + 55, r, 'yellow', 'yellow', true)
        ]
    },
    casin_slalom: {
        title: '5. Slalom de Palitos (Curva Casín)',
        desc: 'Esquivá los 5 palitos con curva Massé, pegale a la amarilla y volteá los palitos sin hacer falta.',
        demoAngleDeg: -42,
        demoForce: 14.0,
        sx: 0.9,
        sy: 0.0,
        curve: 0.22,
        allowPlayerCurve: true,
        hasPins: true,
        balls: (midX, midY, r) => [
            new Ball(midX - 190, midY + 10, r, 'white', 'white', true),
            new Ball(midX + 75, midY + 5, r, 'yellow', 'yellow', true),
            new Ball(midX + 240, midY - 70, r, 'red', 'red', false)
        ]
    },
	banana_masse: {
        title: '6. Massé Banana (Curva Extrema)',
        desc: 'Curva amplia tipo banana por arriba de los 5 palitos para doblar y embocar la roja y la amarilla.',
        demoAngleDeg: -63,
        demoForce: 13.0,
        sx: 0.95,
        sy: 0.1,
        curve: 0.30,
        allowPlayerCurve: true,
        hasPins: true,
        balls: (midX, midY, r) => [
            new Ball(midX - 220, midY + 70, r, 'white', 'white', true),
            new Ball(midX + 110, midY + 45, r, 'red', 'red', false),
            new Ball(midX + 195, midY + 95, r, 'yellow', 'yellow', true)
        ]
    },
    boomerang_masse: {
        title: '7. Massé Boomerang (Vuelta Completa)',
        desc: 'Tirá hacia la derecha con curva izquierda extrema: la blanca da la vuelta por los palitos como un boomerang.',
        demoAngleDeg: -17,
        demoForce: 9.5,
        sx: -0.95,
        sy: -0.1,
        curve: -0.44,
        allowPlayerCurve: true,
        hasPins: true,
        balls: (midX, midY, r) => [
            new Ball(midX - 60, midY + 110, r, 'white', 'white', true),
            new Ball(midX - 110, midY - 85, r, 'red', 'red', false),
            new Ball(midX - 185, midY - 45, r, 'yellow', 'yellow', true)
        ]
    }
};

function getCurrentTrick() {
    return CHAMPIONSHIP_TRICKS[STATE.currentTrick] || CHAMPIONSHIP_TRICKS.masse_curve;
}

function getActivePlayerCurve(sx) {
    if (STATE.gameMode !== 'trucos') return 0;
    const tr = getCurrentTrick();
    return tr.allowPlayerCurve ? sx * 0.22 : 0;
}

function setupTrick(midX, midY, r) {
    const tr = getCurrentTrick();
    STATE.balls = tr.balls(midX, midY, r);
    STATE.pins = [];
    if (tr.hasPins) {
        const d = 24;
        STATE.pins.push(new Pin(midX, midY, true));
        STATE.pins.push(new Pin(midX - d, midY, false));
        STATE.pins.push(new Pin(midX + d, midY, false));
        STATE.pins.push(new Pin(midX, midY - d, false));
        STATE.pins.push(new Pin(midX, midY + d, false));
    }
    STATE.spinX = tr.sx;
    STATE.spinY = tr.sy;
    STATE.aimAngle = (tr.demoAngleDeg * Math.PI) / 180;
    updateSpinUI();
    setStatus(`🏆 ${tr.title}: ${tr.desc} Presioná "▶ Ver Demo" o tirá para intentarlo.`);
}

function setTrick(trickId) {
    STATE.currentTrick = trickId;
    STATE.trickDemoRunning = false;
    resetTable();
}

function tryTrickAgain() {
    STATE.trickDemoRunning = false;
    resetTable();
    STATE.waitFeltAfterTrick = true;
    lastMouseX = null;
    lastMouseY = null;
    const tr = getCurrentTrick();
    setStatus(`🎯 ¡Tu turno! ${tr.desc} (Mové el mouse al paño para apuntar o usá flechas ← →)`);
}

let trickDemoInterval = null;
function runTrickDemo() {
    if (STATE.gameMode !== 'trucos') return;
    if (trickDemoInterval) clearInterval(trickDemoInterval);

    STATE.trickDemoRunning = true;
    resetTable();

    const tr = getCurrentTrick();
    const targetAngle = (tr.demoAngleDeg * Math.PI) / 180;
    STATE.spinX = tr.sx;
    STATE.spinY = tr.sy;
    updateSpinUI();

    // Compute TV-broadcast telestrator path & numbered hit markers before shooting
	const cue = getActiveCueBall();
    if (STATE.showTrickPath && cue && typeof simulateTrickTelestrator === 'function') {
        STATE.trickTelestrator = simulateTrickTelestrator(
            cue, targetAngle, tr.demoForce, tr.sx, tr.sy, tr.curve, 260
        );
    } else {
        STATE.trickTelestrator = null;
    }

    setStatus(`📺 PLAN DE JUGADA — ${tr.title}: mirá los puntos marcados (1, 2, 3...) antes del tiro...`);

    const visualPower = Math.min(STATE.maxPower, (tr.demoForce / 24) * STATE.maxPower);
    STATE.aiCueVisible = true;
    STATE.aiCuePullBack = 0;
    STATE.aimAngle = targetAngle - 0.18;

    let step = 0;
    trickDemoInterval = setInterval(() => {
        if (STATE.gameMode !== 'trucos' || !STATE.trickDemoRunning) {
            clearInterval(trickDemoInterval);
            STATE.aiCueVisible = false;
            return;
        }
        step++;
        if (step <= 28) {
            STATE.aimAngle += (targetAngle - STATE.aimAngle) * 0.18;
        } else if (step <= 45) {
            if (step === 32) setStatus(`🏆 DEMO CAMPEONATO — ${tr.title}: ¡Ahí va el tiro!`);
        } else if (step <= 61) {
            STATE.aiCuePullBack = ((step - 45) / 16) * (visualPower * 1.5);
        } else if (step <= 65) {
            STATE.aiCuePullBack *= 0.25;
        } else {
            clearInterval(trickDemoInterval);
            STATE.aiCueVisible = false;
            STATE.aiCuePullBack = 0;
            executeShotForce(tr.demoForce, targetAngle, tr.sx, tr.sy, tr.curve);
        }
    }, 30);
}

function resetTable() {
    STATE.balls = [];
    STATE.pins = [];
    STATE.scores = { player: 0, ai: 0 };
	STATE.carambolaStreak = { player: 0, ai: 0 };
    STATE.currentTurn = 'player';
    STATE.shotInProgress = false;
    STATE.scoredThisTurn = false;
    STATE.aiThinking = false;
    STATE.aiCueVisible = false;
    STATE.firstBallHit = null;
    STATE.cueHitPinFoul = false;
    STATE.pinsFallenThisTurn = [];
    STATE.lastShotDebug = null;
	STATE.trickTelestrator = null;
    STATE.isPaused = false;
	STATE.isPaused = false;

    const midX = TABLE.OFFSET_X + TABLE.WIDTH / 2;
    const midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;
    const r = TABLE.BALL_RADIUS;
    const useProDots = STATE.ballSet === 'modern';

    if (STATE.gameMode === 'clases') {
        document.getElementById('palitos-display').style.display = 'none';
        setupLesson(midX, midY, r);
        updateUI();
        return;
    }

    if (STATE.gameMode === 'trucos') {
        document.getElementById('palitos-display').style.display = 'none';
        setupTrick(midX, midY, r);
        updateUI();
        return;
    }

    if (STATE.gameMode === 'carambola') {
        document.getElementById('palitos-display').style.display = 'none';
        if (STATE.ballSet === 'traditional') {
            STATE.balls.push(new Ball(midX - 180, midY, r, 'white', 'white', false));
            STATE.balls.push(new Ball(midX + 180, midY - 30, r, 'white', 'white_dotted', false));
            STATE.balls.push(new Ball(midX + 90, midY + 45, r, 'red', 'red', false));
        } else {
            // Carambola Moderna: White & Yellow with 6 red spots, plain Red
            STATE.balls.push(new Ball(midX - 180, midY, r, 'white', 'white', true));
            STATE.balls.push(new Ball(midX + 180, midY - 30, r, 'yellow', 'yellow', true));
            STATE.balls.push(new Ball(midX + 90, midY + 45, r, 'red', 'red', false));
        }
    } else {
        document.getElementById('palitos-display').style.display = 'inline-block';
        if (STATE.ballSet === 'traditional') {
            STATE.balls.push(new Ball(midX - 180, midY + 45, r, 'white', 'white', false));
            STATE.balls.push(new Ball(midX - 100, midY - 55, r, 'white', 'white_dotted', false));
            STATE.balls.push(new Ball(midX + 200, midY + 15, TABLE.SMALL_RED_RADIUS, 'red', 'red', false));
        } else {
            STATE.balls.push(new Ball(midX - 180, midY + 45, r, 'white', 'white', useProDots));
            STATE.balls.push(new Ball(midX - 100, midY - 55, r, 'yellow', 'yellow', useProDots));
            STATE.balls.push(new Ball(midX + 200, midY + 15, r, 'red', 'red', false));
        }

        const d = 24;
        STATE.pins.push(new Pin(midX, midY, true));
        STATE.pins.push(new Pin(midX - d, midY, false));
        STATE.pins.push(new Pin(midX + d, midY, false));
        STATE.pins.push(new Pin(midX, midY - d, false));
        STATE.pins.push(new Pin(midX, midY + d, false));
    }

    setStatus(`Partida contra ${STATE.aiName}. ¡Tu turno!`);
    updateUI();
}

function powerToForce(shotPower) {
    const ratio = Math.max(0, Math.min(1, shotPower / STATE.maxPower));
    return 0.6 + Math.pow(ratio, 1.5) * 23.4;
}

function executeShotForce(force, angle, sx, sy, curve = 0) {
    const cue = getActiveCueBall();
    if (!cue || force < 0.6) return;

// Snapshot exact starting positions & shot parameters so the user can save/replay any nice shot
    STATE.lastShotRecord = {
        gameMode: STATE.gameMode,
        ballSet: STATE.ballSet,
        cueType: cue.type,
        angle,
        force,
        sx,
        sy,
        curve,
        balls: STATE.balls.map(b => ({
            x: b.x, y: b.y, r: b.r, color: b.color, type: b.type, hasProDots: b.hasProDots
        })),
        pins: STATE.pins.map(p => ({ x: p.x, y: p.y, isCenter: p.isCenter }))
    };
	
	if (STATE.currentTurn === 'player') {
        const nx = Math.cos(angle);
        const ny = Math.sin(angle);
        const seg1 = castLaserRay(cue.x, cue.y, nx, ny, cue, 1200);
 /*        STATE.lastShotDebug = {
            x1: cue.x,
            y1: cue.y,
            x2: seg1.x,
            y2: seg1.y
        }; */
	// Clear previous debug line whenever anyone shoots
    STATE.lastShotDebug = null;
	STATE.trickTelestrator = null;

    if (STATE.currentTurn === 'player' && STATE.debugLines) {
        if (STATE.chambonHelp) {
            STATE.lastShotDebug = {
                type: 'chambon',
                simBalls: simulateChambonTrajectory(cue, angle, sx, sy, 160, force)
            };
        } else {
            const nx = Math.cos(angle);
            const ny = Math.sin(angle);
            const seg1 = castLaserRay(cue.x, cue.y, nx, ny, cue, 1200);
            const debug = { type: 'laser', seg1, postCue: null, postTarget: null };

            if (seg1.hitType === 'ball' && seg1.hitBall) {
                const target = seg1.hitBall;
                const dx = target.x - seg1.x;
                const dy = target.y - seg1.y;
                const dist = Math.hypot(dx, dy) || 1;
                const hitNx = dx / dist;
                const hitNy = dy / dist;

                debug.postTarget = {
                    x1: target.x, y1: target.y,
                    x2: target.x + hitNx * 140, y2: target.y + hitNy * 140
                };

                const dot = hitNx * nx + hitNy * ny;
                let cueVx = nx - dot * hitNx;
                let cueVy = ny - dot * hitNy;
                if (Math.abs(sy) > 0.08) {
                    cueVx += nx * (0.58 * sy);
                    cueVy += ny * (0.58 * sy);
                }
                const cueLen = Math.hypot(cueVx, cueVy);
                if (cueLen > 0.05) {
                    debug.postCue = {
                        x1: seg1.x, y1: seg1.y,
                        x2: seg1.x + (cueVx / cueLen) * 140,
                        y2: seg1.y + (cueVy / cueLen) * 140
                    };
                }
            } else if (seg1.hitType === 'wall') {
                const left = TABLE.OFFSET_X + TABLE.RAIL + cue.r;
                const right = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - cue.r;
                const top = TABLE.OFFSET_Y + TABLE.RAIL + cue.r;
                const bottom = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - cue.r;

                const hitL = seg1.hitSide === 'L' || seg1.hitSide === 'left' || Math.abs(seg1.x - left) < 2;
                const hitR = seg1.hitSide === 'R' || seg1.hitSide === 'right' || Math.abs(seg1.x - right) < 2;
                const hitT = seg1.hitSide === 'T' || seg1.hitSide === 'top' || Math.abs(seg1.y - top) < 2;
                const hitB = seg1.hitSide === 'B' || seg1.hitSide === 'bottom' || Math.abs(seg1.y - bottom) < 2;

                let rdx = (hitL || hitR) ? -nx : nx;
                let rdy = (hitT || hitB) ? -ny : ny;
                const eng = sx * 0.42;
                if (hitL) rdy -= eng;
                else if (hitR) rdy += eng;
                else if (hitT) rdx += eng;
                else if (hitB) rdx -= eng;

                const rLen = Math.hypot(rdx, rdy) || 1;
                const seg2 = castLaserRay(seg1.x, seg1.y, rdx / rLen, rdy / rLen, cue, 260);
                debug.postCue = { x1: seg1.x, y1: seg1.y, x2: seg2.x, y2: seg2.y };
            }

            STATE.lastShotDebug = debug;
        }
    }	
    }
    cue.vx = Math.cos(angle) * force;
    cue.vy = Math.sin(angle) * force;
    cue.spinX = sx;
    cue.spinY = sy;
    cue.curve = curve;
    cue.spinAppliedOnHit = false;

    STATE.shotInProgress = true;
    STATE.scoredThisTurn = false;
    STATE.firstBallHit = null;
    STATE.cueHitPinFoul = false;
    STATE.pinsFallenThisTurn = [];
    STATE.balls.forEach(b => b.hasCollidedThisTurn.clear());

    playPoolSound('cue', force / 24);
    setStatus(STATE.currentTurn === 'player' ? '¡Bola en carrera!' : `${STATE.aiName} tiró...`);
    STATE.power = 0;
    document.getElementById('power-fill').style.width = '0%';

    if (STATE.currentTurn === 'player') {
        resetSpin();
    }
}

function executeShot(shotPower, angle, sx, sy) {
    if (shotPower < 0.8) return;
    executeShotForce(powerToForce(shotPower), angle, sx, sy, getActivePlayerCurve(sx));
}

// Spin widget click
document.getElementById('ballTarget').addEventListener('mousedown', (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    let x = e.clientX - rect.left - cx;
    let y = e.clientY - rect.top - cy;
    const r = rect.width / 2 - 5;
    const dist = Math.hypot(x, y);
    if (dist > r) { x = (x / dist) * r; y = (y / dist) * r; }

    STATE.spinX = x / r;
    STATE.spinY = -y / r;
    updateSpinUI();
});

// Mouse Wheel: Vertical = High/Low | Shift + Wheel = Left/Right
canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress) return;

    const delta = e.deltaY !== 0 ? e.deltaY : e.deltaX;
    if (delta === 0) return;

    if (e.shiftKey || (e.deltaX !== 0 && e.deltaY === 0)) {
        adjustSpin(delta > 0 ? 0.15 : -0.15, 0);
    } else {
        adjustSpin(0, delta < 0 ? 0.15 : -0.15);
    }
}, { passive: false });

let lastMouseX = null;
let lastMouseY = null;

canvas.addEventListener('mousemove', (e) => {
    if (STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress || STATE.isCharging || STATE.aimLocked) {
        lastMouseX = null;
        lastMouseY = null;
        return;
    }

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    // After clicking "Intentarlo" in the top bar, keep the trick's aim steady until the cursor enters the green felt
    if (STATE.waitFeltAfterTrick) {
        const inFelt =
            mx >= TABLE.OFFSET_X + TABLE.RAIL &&
            mx <= TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL &&
            my >= TABLE.OFFSET_Y + TABLE.RAIL &&
            my <= TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL;
        if (!inFelt) {
            lastMouseX = mx;
            lastMouseY = my;
            return;
        }
        STATE.waitFeltAfterTrick = false;
    }

    if (lastMouseX !== null && Math.hypot(mx - lastMouseX, my - lastMouseY) < 4) {
        return;
    }

    const cue = getActiveCueBall();
    if (!cue) return;

    if (e.ctrlKey || e.altKey) {
        if (lastMouseX !== null) {
            STATE.aimAngle += ((mx - lastMouseX) + (my - lastMouseY)) * 0.0015;
        }
    } else {
        const dist = Math.hypot(cue.x - mx, cue.y - my);
        if (dist > cue.r + 12) {
            const targetAngle = Math.atan2(cue.y - my, cue.x - mx);
            let diff = targetAngle - STATE.aimAngle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;

            const smoothing = Math.min(0.45, Math.max(0.12, dist / 350));
            STATE.aimAngle += diff * smoothing;
        }
    }

    lastMouseX = mx;
    lastMouseY = my;
});

function setCancelBannerVisible(visible) {
    const el = document.getElementById('cancel-shot-banner');
    if (el) el.classList.toggle('active', visible);
}

function isPointOutsideCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
    );
}

function cancelChargingShot() {
    if (!STATE.isCharging) return;
    STATE.isCharging = false;
    STATE.aimLocked = false;
    STATE.power = 0;
    setCancelBannerVisible(false);
    const fill = document.getElementById('power-fill');
    if (fill) fill.style.width = '0%';
    setStatus('Tiro cancelado. Podés volver a apuntar.');
}

canvas.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (STATE.isCharging) cancelChargingShot();
});

canvas.addEventListener('mousedown', (e) => {
    if (e.button === 2) {
        if (STATE.isCharging) cancelChargingShot();
        return;
    }
    if (e.button !== 0) return;
    if (STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress) return;
    STATE.aimLocked = true;
    STATE.isCharging = true;
    STATE.power = 0;
    setCancelBannerVisible(true);
});

window.addEventListener('mouseup', (e) => {
    if (STATE.isCharging) {
        // Releasing while holding Ctrl OR outside the table/canvas cancels the shot
        if (e.ctrlKey || isPointOutsideCanvas(e.clientX, e.clientY)) {
            cancelChargingShot();
            return;
        }
        STATE.isCharging = false;
        STATE.aimLocked = false;
        setCancelBannerVisible(false);
        executeShot(STATE.power, STATE.aimAngle, STATE.spinX, STATE.spinY);
    }
});

// Touch support for Phone & Tablet:
// - 1 finger: hold to charge, release on table to shoot
// - Cancel on phone/tablet: tap a 2nd finger anywhere OR slide finger off the table before lifting
canvas.addEventListener('touchstart', (e) => {
    if (e.touches.length >= 2 && STATE.isCharging) {
        e.preventDefault();
        cancelChargingShot();
        return;
    }
    if (e.touches.length !== 1) return;
    if (STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress) return;

    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const mx = (touch.clientX - rect.left) * (canvas.width / rect.width);
    const my = (touch.clientY - rect.top) * (canvas.height / rect.height);
    const cue = getActiveCueBall();
    if (cue && Math.hypot(cue.x - mx, cue.y - my) > cue.r + 12) {
        STATE.aimAngle = Math.atan2(cue.y - my, cue.x - mx);
    }

    e.preventDefault();
    STATE.aimLocked = true;
    STATE.isCharging = true;
    STATE.power = 0;
    setCancelBannerVisible(true);
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    if (!STATE.isCharging) return;
    e.preventDefault();
    if (e.touches.length >= 2) {
        cancelChargingShot();
    }
}, { passive: false });

window.addEventListener('touchend', (e) => {
    if (!STATE.isCharging) return;
    const touch = e.changedTouches && e.changedTouches[0];
    if (touch && isPointOutsideCanvas(touch.clientX, touch.clientY)) {
        cancelChargingShot();
        return;
    }
    STATE.isCharging = false;
    STATE.aimLocked = false;
    setCancelBannerVisible(false);
    executeShot(STATE.power, STATE.aimAngle, STATE.spinX, STATE.spinY);
});

window.addEventListener('touchcancel', () => {
    if (STATE.isCharging) cancelChargingShot();
});

/* window.addEventListener('keydown', (e) => {
    if (STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress) return;
    const step = e.shiftKey ? 0.0015 : 0.005;
    if (e.key === 'ArrowLeft') STATE.aimAngle -= step;
    else if (e.key === 'ArrowRight') STATE.aimAngle += step;
    else if (e.key === 'ArrowUp') { e.preventDefault(); adjustSpin(0, 0.15); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); adjustSpin(0, -0.15); }
}); */
window.addEventListener('keydown', (e) => {
    // Escape or Ctrl cancels a charging shot if you change your mind
    if ((e.key === 'Escape' || e.key === 'Control') && STATE.isCharging) {
        e.preventDefault();
        cancelChargingShot();
        return;
    }

    // Spacebar toggles pause/freeze at any time (even while balls are moving)
    if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
        e.preventDefault();
        STATE.isPaused = !STATE.isPaused;
        setStatus(STATE.isPaused ? '⏸ PAUSA — Presioná Espacio para seguir' : '▶ En juego...');
        return;
    }

    if (STATE.isPaused || STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress) return;
    const step = e.shiftKey ? 0.0015 : 0.005;
    if (e.key === 'ArrowLeft') STATE.aimAngle -= step;
    else if (e.key === 'ArrowRight') STATE.aimAngle += step;
    else if (e.key === 'ArrowUp') { e.preventDefault(); adjustSpin(0, 0.15); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); adjustSpin(0, -0.15); }
});
function toggleChambon(checked) {
    STATE.chambonHelp = checked;
}

function toggleLaser(checked) {
    STATE.laserAim = checked;
}

/* function toggleSlowMotion(checked) {
    STATE.slowMotion = checked;
    setStatus(checked ? '🐢 Cámara lenta activada (0.25x) — ideal para ver trayectorias' : '▶ Velocidad normal');
} */
function updateMotionSpeed(val) {
    STATE.motionSpeed = parseFloat(val);
    const label = document.getElementById('speed-val');
    if (label) label.innerText = `${Math.round(STATE.motionSpeed * 100)}%`;
}

function toggleShowTrickPath(checked) {
    STATE.showTrickPath = checked;
    if (!checked) STATE.trickTelestrator = null;
}

function toggleDebugLines(checked) {
    STATE.debugLines = checked;
    if (!checked) STATE.lastShotDebug = null;
}

function drawChambonPreview(cue) {
    const hasSpin = Math.abs(STATE.spinX) > 0.08 || Math.abs(STATE.spinY) > 0.08;

    ctx.save();

    if (hasSpin) {
        const refBalls = simulateChambonTrajectory(cue, STATE.aimAngle, 0, 0, 140);
        const refCue = refBalls.find(b => b.isCue);
        if (refCue && refCue.path.length > 1) {
            ctx.beginPath();
            ctx.setLineDash([2, 4]);
            ctx.lineWidth = 0.9;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
            ctx.moveTo(refCue.path[0].x, refCue.path[0].y);
            for (let i = 1; i < refCue.path.length; i++) {
                ctx.lineTo(refCue.path[i].x, refCue.path[i].y);
            }
            ctx.stroke();
        }
    }

    const previewForce = STATE.isCharging ? powerToForce(Math.max(STATE.power, 0.8)) : 11.5;
    const simBalls = simulateChambonTrajectory(cue, STATE.aimAngle, STATE.spinX, STATE.spinY, 200, previewForce, getActivePlayerCurve(STATE.spinX));

    for (const sb of simBalls) {
        if (sb.path.length < 2) continue;

        ctx.beginPath();
        ctx.moveTo(sb.path[0].x, sb.path[0].y);
        for (let i = 1; i < sb.path.length; i++) {
            ctx.lineTo(sb.path[i].x, sb.path[i].y);
        }

        if (sb.isCue) {
            ctx.setLineDash([]);
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = STATE.spinY > 0.2
                ? 'rgba(255, 165, 0, 0.72)'
                : (STATE.spinY < -0.2
                    ? 'rgba(0, 212, 255, 0.72)'
                    : (Math.abs(STATE.spinX) > 0.2
                        ? 'rgba(130, 255, 150, 0.72)'
                        : 'rgba(255, 255, 255, 0.55)'));
        } else {
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 1.2;
            ctx.strokeStyle = sb.color === 'red'
                ? 'rgba(255, 100, 100, 0.65)'
                : 'rgba(255, 220, 90, 0.65)';
        }
        ctx.stroke();

        const end = sb.path[sb.path.length - 1];
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(end.x, end.y, sb.r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = sb.isCue ? 'rgba(255, 255, 255, 0.3)' : 'rgba(255, 215, 0, 0.3)';
        ctx.fill();
    }
    ctx.restore();
}

function drawLaserAim(cue, nx, ny) {
    if (!STATE.laserAim) return;
    /*
    if (STATE.chambonHelp) {
        drawChambonPreview(cue);
        return;
    }
    */

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 0.85;

    const seg1 = castLaserRay(cue.x, cue.y, nx, ny, cue, 1200);
    ctx.beginPath();
    ctx.moveTo(cue.x, cue.y);
    ctx.lineTo(seg1.x, seg1.y);
    ctx.stroke();

    if (seg1.hitType === 'ball' && seg1.hitBall) {
        const target = seg1.hitBall;

        ctx.beginPath();
        ctx.arc(seg1.x, seg1.y, cue.r, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        const dx = target.x - seg1.x;
        const dy = target.y - seg1.y;
        const dist = Math.hypot(dx, dy) || 1;
        const hitNx = dx / dist;
        const hitNy = dy / dist;

        ctx.setLineDash([3, 3]);
        ctx.strokeStyle = 'rgba(255, 215, 0, 0.55)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(target.x, target.y);
        ctx.lineTo(target.x + hitNx * 75, target.y + hitNy * 75);
        ctx.stroke();

        const dot = hitNx * nx + hitNy * ny;
        let cueVx = nx - dot * hitNx;
        let cueVy = ny - dot * hitNy;

        if (Math.abs(STATE.spinY) > 0.08) {
            const effectStrength = 0.58 * STATE.spinY;
            cueVx += nx * effectStrength;
            cueVy += ny * effectStrength;
        }

        const cueLen = Math.hypot(cueVx, cueVy);
        if (cueLen > 0.05) {
            const scale = Math.min(80, cueLen * 85);
            ctx.strokeStyle = STATE.spinY > 0.2
                ? 'rgba(255, 165, 0, 0.65)'
                : (STATE.spinY < -0.2
                    ? 'rgba(0, 212, 255, 0.65)'
                    : 'rgba(255, 255, 255, 0.5)');
            ctx.beginPath();
            ctx.moveTo(seg1.x, seg1.y);
            ctx.lineTo(seg1.x + (cueVx / cueLen) * scale, seg1.y + (cueVy / cueLen) * scale);
            ctx.stroke();
        }
        ctx.setLineDash([]);
	} else if (seg1.hitType === 'wall') {
        const left = TABLE.OFFSET_X + TABLE.RAIL + cue.r;
        const right = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - cue.r;
        const top = TABLE.OFFSET_Y + TABLE.RAIL + cue.r;
        const bottom = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - cue.r;

        const hitL = seg1.hitSide === 'L' || seg1.hitSide === 'left' || Math.abs(seg1.x - left) < 2;
        const hitR = seg1.hitSide === 'R' || seg1.hitSide === 'right' || Math.abs(seg1.x - right) < 2;
        const hitT = seg1.hitSide === 'T' || seg1.hitSide === 'top' || Math.abs(seg1.y - top) < 2;
        const hitB = seg1.hitSide === 'B' || seg1.hitSide === 'bottom' || Math.abs(seg1.y - bottom) < 2;

        let rdx = (hitL || hitR) ? -nx : nx;
        let rdy = (hitT || hitB) ? -ny : ny;

        // Apply side-spin (English) to the cushion rebound preview
        const eng = STATE.spinX * 0.42;
        if (hitL) rdy -= eng;
        else if (hitR) rdy += eng;
        else if (hitT) rdx += eng;
        else if (hitB) rdx -= eng;

        const rLen = Math.hypot(rdx, rdy) || 1;
        rdx /= rLen;
        rdy /= rLen;

        const seg2 = castLaserRay(seg1.x, seg1.y, rdx, rdy, cue, 220);
        ctx.strokeStyle = Math.abs(STATE.spinX) > 0.1
            ? 'rgba(130, 255, 150, 0.65)'
            : 'rgba(255, 255, 255, 0.28)';
        ctx.beginPath();
        ctx.moveTo(seg1.x, seg1.y);
        ctx.lineTo(seg2.x, seg2.y);
        ctx.stroke();
    }
    ctx.restore();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Lighter warm bar wood floor (better contrast for table & cue)
    ctx.fillStyle = '#5c3d24';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < canvas.height; i += 32) {
        ctx.fillStyle = (i % 64 === 0) ? '#7a5436' : '#704c2f';
        ctx.fillRect(0, i, canvas.width, 30);
    }

    // Table shadow & wood frame
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(TABLE.OFFSET_X + 6, TABLE.OFFSET_Y + 8, TABLE.WIDTH, TABLE.HEIGHT);
    ctx.fillStyle = '#1f0d05';
    ctx.fillRect(TABLE.OFFSET_X, TABLE.OFFSET_Y, TABLE.WIDTH, TABLE.HEIGHT);
    ctx.fillStyle = '#3a1a09';
    ctx.fillRect(TABLE.OFFSET_X + 6, TABLE.OFFSET_Y + 6, TABLE.WIDTH - 12, TABLE.HEIGHT - 12);

    // Cushion & felt
    ctx.fillStyle = '#113321';
    ctx.fillRect(TABLE.OFFSET_X + TABLE.RAIL - 3, TABLE.OFFSET_Y + TABLE.RAIL - 3, TABLE.PLAY_W + 6, TABLE.PLAY_H + 6);
    ctx.fillStyle = '#114f31';
    ctx.fillRect(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL, TABLE.PLAY_W, TABLE.PLAY_H);
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(TABLE.OFFSET_X + TABLE.RAIL + 1.5, TABLE.OFFSET_Y + TABLE.RAIL + 1.5, TABLE.PLAY_W - 3, TABLE.PLAY_H - 3);

    // 3D beveled top/left cushion lip
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL, TABLE.PLAY_W, 7);
    ctx.fillRect(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL, 7, TABLE.PLAY_H);
    // Diamonds
    ctx.fillStyle = '#eadebd';
    const drawDiamond = (x, y) => {
        ctx.beginPath();
        ctx.moveTo(x, y - 3.5); ctx.lineTo(x + 3.5, y);
        ctx.lineTo(x, y + 3.5); ctx.lineTo(x - 3.5, y);
        ctx.closePath(); ctx.fill();
    };
    for (let i = 1; i <= 7; i++) {
        drawDiamond(TABLE.OFFSET_X + TABLE.RAIL + (TABLE.PLAY_W * i / 8), TABLE.OFFSET_Y + 13);
        drawDiamond(TABLE.OFFSET_X + TABLE.RAIL + (TABLE.PLAY_W * i / 8), TABLE.OFFSET_Y + TABLE.HEIGHT - 13);
    }
    for (let j = 1; j <= 3; j++) {
        drawDiamond(TABLE.OFFSET_X + 13, TABLE.OFFSET_Y + TABLE.RAIL + (TABLE.PLAY_H * j / 4));
        drawDiamond(TABLE.OFFSET_X + TABLE.WIDTH - 13, TABLE.OFFSET_Y + TABLE.RAIL + (TABLE.PLAY_H * j / 4));
    }

    // Subtle hidden corner dust chute
    ctx.fillStyle = 'rgba(8, 20, 13, 0.72)';
    ctx.beginPath();
    ctx.moveTo(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL);
    ctx.lineTo(TABLE.OFFSET_X + TABLE.RAIL + 10, TABLE.OFFSET_Y + TABLE.RAIL);
    ctx.lineTo(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL + 10);
    ctx.closePath();
    ctx.fill();

    // Permanent 5-pin cross spots
    ctx.fillStyle = 'rgba(235, 218, 170, 0.45)';
    const midX = TABLE.OFFSET_X + TABLE.WIDTH / 2;
    const midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;
    const d = 24;
    [[midX, midY], [midX - d, midY], [midX + d, midY], [midX, midY - d], [midX, midY + d]].forEach(([sx, sy]) => {
        ctx.beginPath(); ctx.arc(sx, sy, 1.8, 0, Math.PI * 2); ctx.fill();
    });

// Debug: keep the last player laser path visible for screenshots
 /*    if (STATE.lastShotDebug) {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 0, 255, 0.75)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(STATE.lastShotDebug.x1, STATE.lastShotDebug.y1);
        ctx.lineTo(STATE.lastShotDebug.x2, STATE.lastShotDebug.y2);
        ctx.stroke();
        ctx.restore();
    } */
// Debug: show the predicted post-hit path (clears when AI shoots)
    if (STATE.lastShotDebug) {
        ctx.save();
        if (STATE.lastShotDebug.type === 'chambon') {
            for (const sb of STATE.lastShotDebug.simBalls) {
                if (sb.path.length < 2) continue;
                ctx.beginPath();
                ctx.setLineDash(sb.isCue ? [6, 4] : [3, 3]);
                ctx.lineWidth = sb.isCue ? 1.8 : 1.4;
                ctx.strokeStyle = sb.isCue ? 'rgba(255, 0, 255, 0.85)' : 'rgba(255, 215, 0, 0.75)';
                ctx.moveTo(sb.path[0].x, sb.path[0].y);
                for (let i = 1; i < sb.path.length; i++) ctx.lineTo(sb.path[i].x, sb.path[i].y);
                ctx.stroke();
            }
        } else {
            const d = STATE.lastShotDebug;
            if (d.postCue) {
                ctx.strokeStyle = 'rgba(255, 0, 255, 0.9)'; // Magenta = cue ball after hit
                ctx.lineWidth = 2;
                ctx.setLineDash([6, 4]);
                ctx.beginPath();
                ctx.moveTo(d.postCue.x1, d.postCue.y1);
                ctx.lineTo(d.postCue.x2, d.postCue.y2);
                ctx.stroke();
            }
            if (d.postTarget) {
                ctx.strokeStyle = 'rgba(255, 215, 0, 0.85)'; // Gold = target ball after hit
                ctx.lineWidth = 1.6;
                ctx.setLineDash([4, 3]);
                ctx.beginPath();
                ctx.moveTo(d.postTarget.x1, d.postTarget.y1);
                ctx.lineTo(d.postTarget.x2, d.postTarget.y2);
                ctx.stroke();
            }
        }
        ctx.restore();
    }
    // TV-Broadcast Telestrator overlay during Trucos Demo (shows predicted path & numbered hit points)
    if (STATE.gameMode === 'trucos' && STATE.trickTelestrator) {
        const { simBalls, markers } = STATE.trickTelestrator;
        ctx.save();
        for (const sb of simBalls) {
            if (sb.path.length < 2) continue;
            ctx.beginPath();
            ctx.moveTo(sb.path[0].x, sb.path[0].y);
            for (let i = 1; i < sb.path.length; i++) ctx.lineTo(sb.path[i].x, sb.path[i].y);
            if (sb.isCue) {
                ctx.setLineDash([7, 5]);
                ctx.lineWidth = 2.4;
                ctx.strokeStyle = 'rgba(0, 230, 255, 0.85)';
            } else {
                ctx.setLineDash([4, 4]);
                ctx.lineWidth = 1.6;
                ctx.strokeStyle = sb.color === 'red'
                    ? 'rgba(255, 110, 110, 0.65)'
                    : 'rgba(255, 220, 80, 0.65)';
            }
            ctx.stroke();
        }
        ctx.setLineDash([]);

        // Numbered impact target rings (1, 2, 3...)
        for (const m of markers) {
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.kind === 'ball' ? 16 : 11, 0, Math.PI * 2);
            ctx.strokeStyle = m.kind === 'ball' ? 'rgba(255, 215, 0, 0.95)' : 'rgba(0, 230, 255, 0.95)';
            ctx.lineWidth = 2;
            ctx.stroke();

            const bx = m.x + (m.kind === 'ball' ? 14 : 0);
            const by = m.y - (m.kind === 'ball' ? 14 : 0);
            ctx.beginPath();
            ctx.arc(bx, by, 9, 0, Math.PI * 2);
            ctx.fillStyle = m.kind === 'ball' ? '#d4af37' : '#00b8d4';
            ctx.fill();
            ctx.strokeStyle = '#170c06';
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = '#120904';
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(String(m.num), bx, by + 0.5);
        }
        ctx.restore();
    }
	STATE.pins.forEach(p => p.draw());
    STATE.balls.forEach(b => b.draw());

    // Cue stick & laser aim (Player or AI)
    const cue = getActiveCueBall();
    const showPlayerCue = cue && !isMoving() && !STATE.shotInProgress && STATE.currentTurn === 'player' && !STATE.trickDemoRunning;
    const showAICue = cue && !isMoving() && !STATE.shotInProgress && (STATE.currentTurn === 'ai' || STATE.trickDemoRunning) && STATE.aiCueVisible;

    if (showPlayerCue || showAICue) {
        const nx = Math.cos(STATE.aimAngle);
        const ny = Math.sin(STATE.aimAngle);

        if (showPlayerCue) {
            drawLaserAim(cue, nx, ny);
        }

        ctx.save();
        const cueLen = 240;
        const pullBack = showPlayerCue
            ? 24 + (STATE.isCharging ? STATE.power * 1.5 : 0)
            : 24 + STATE.aiCuePullBack;

        const sx = cue.x - nx * pullBack;
        const sy = cue.y - ny * pullBack;
        const ex = cue.x - nx * (pullBack + cueLen);
        const ey = cue.y - ny * (pullBack + cueLen);

        ctx.lineCap = 'round';
        ctx.lineWidth = 5.5; ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.beginPath(); ctx.moveTo(sx - nx * 4 + 4, sy - ny * 4 + 4); ctx.lineTo(ex + 4, ey + 4); ctx.stroke();

        ctx.lineWidth = 5.5; ctx.strokeStyle = showPlayerCue ? '#231107' : '#4a1212';
        ctx.beginPath(); ctx.moveTo(sx - nx * 90, sy - ny * 90); ctx.lineTo(ex, ey); ctx.stroke();

        ctx.lineWidth = 3.8; ctx.strokeStyle = '#e3c69c';
        ctx.beginPath(); ctx.moveTo(sx - nx * 8, sy - ny * 8); ctx.lineTo(sx - nx * 140, sy - ny * 140); ctx.stroke();

        ctx.lineWidth = 3.0; ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - nx * 7, sy - ny * 7); ctx.stroke();

        ctx.lineWidth = 3.0;
        ctx.strokeStyle = showPlayerCue
            ? (STATE.spinY > 0.2 ? '#ff8c00' : (STATE.spinY < -0.2 ? '#00d4ff' : '#0066cc'))
            : '#0066cc';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - nx * 2, sy - ny * 2); ctx.stroke();

        if (showPlayerCue && Math.abs(STATE.spinY) > 0.2) {
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.fillStyle = STATE.spinY > 0 ? '#ffb84d' : '#66e0ff';
            ctx.fillText(STATE.spinY > 0 ? '▲ ALTO' : '▼ BAJO', sx - nx * 36 + 8, sy - ny * 36 - 8);
        }

        ctx.restore();
    }
}

/* function loop() {
    if (STATE.isCharging) {
        STATE.power = Math.min(STATE.power + 0.45, STATE.maxPower);
        document.getElementById('power-fill').style.width = `${(STATE.power / STATE.maxPower) * 100}%`;
    }

    STATE.balls.forEach(b => b.update());
    resolveBallCollisions();
    checkPinCollisions();

    if (STATE.shotInProgress && !isMoving()) {
        finishTurn();
    }

    draw();
    requestAnimationFrame(loop);
} */

let lastFrameTime = null;
let substepAccumulator = 0;

function loop(timestamp) {
    if (typeof timestamp !== 'number') {
        requestAnimationFrame(loop);
        return;
    }

    if (lastFrameTime === null) lastFrameTime = timestamp;
    // Clamp dt to 100ms max so tab-switching never causes a physics jump
    const dt = Math.min(0.1, Math.max(0, (timestamp - lastFrameTime) / 1000));
    lastFrameTime = timestamp;

    if (!STATE.isPaused) {
        if (STATE.isCharging) {
            // 27 power units/sec = exact 60 FPS equivalent of 0.45/frame on every monitor
            STATE.power = Math.min(STATE.power + 27 * dt, STATE.maxPower);
            document.getElementById('power-fill').style.width = `${(STATE.power / STATE.maxPower) * 100}%`;
        }

        // Fixed-timestep physics accumulator: locked to 60 Hz * 4 substeps (240 substeps/sec at 100% speed)
        // Guarantees identical real-world ball speed on 30 FPS laptops, 60 Hz desktops, and 144 Hz monitors
        const SUBSTEPS = 4;
        const BASE_SUBSTEPS_PER_SEC = 60 * SUBSTEPS;
        const speed = STATE.motionSpeed || 1;

        substepAccumulator += dt * BASE_SUBSTEPS_PER_SEC * speed;
        const stepsThisFrame = Math.min(24, Math.floor(substepAccumulator));
        substepAccumulator -= stepsThisFrame;

        for (let s = 0; s < stepsThisFrame; s++) {
            STATE.balls.forEach(b => b.update(SUBSTEPS));
            resolveBallCollisions();
            checkPinCollisions();
        }

        if (STATE.shotInProgress && !isMoving()) {
            substepAccumulator = 0;
            finishTurn();
        }
    } else {
        substepAccumulator = 0;
    }

    draw();
    requestAnimationFrame(loop);
}

function populatePlayerSelect() {
    const sel = document.getElementById('player-select');
    if (!sel) return;
    sel.innerHTML = STATE.opponents
        .map(p => `<option value="${p.name}">Sos: ${p.name}</option>`)
        .join('');
    sel.value = STATE.playerName;
}

function populateOpponentSelect() {
    const sel = document.getElementById('opponent-select');
    if (!sel) return;

    const available = STATE.opponents.filter(p => p.name !== STATE.playerName);
    if (!available.some(p => p.name === STATE.aiName) && available.length > 0) {
        STATE.aiName = available[0].name;
    }

    sel.innerHTML = available
        .map(p => `<option value="${p.name}">Vs: ${p.name} (${p.skill}%)</option>`)
        .join('');
    sel.value = STATE.aiName;
}

function selectPlayer(name) {
    STATE.playerName = name;
    savePlayerName();
    populateOpponentSelect();
    resetTable();
}

function selectOpponent(name) {
    STATE.aiName = name;
    resetTable();
}

function openPlayersModal() {
    renderPlayersList();
    document.getElementById('players-modal').style.display = 'flex';
}

function closePlayersModal() {
    saveOpponents();
    populatePlayerSelect();
    populateOpponentSelect();
    updateUI();
    document.getElementById('players-modal').style.display = 'none';
}

function renderPlayersList() {
    const list = document.getElementById('players-list');
    list.innerHTML = STATE.opponents.map((p, idx) => `
        <div class="player-skill-row">
            <span class="player-skill-name">${p.name}</span>
            <input type="range" min="10" max="100" step="5" value="${p.skill}"
                oninput="updatePlayerSkill(${idx}, this.value)">
            <span class="player-skill-val" id="skill-val-${idx}">${p.skill}%</span>
        </div>
    `).join('');
}

function updatePlayerSkill(idx, val) {
    STATE.opponents[idx].skill = parseInt(val, 10);
    const label = document.getElementById(`skill-val-${idx}`);
    if (label) label.innerText = `${val}%`;
}

function addCustomPlayer() {
    const nameInput = document.getElementById('new-player-name');
    const skillInput = document.getElementById('new-player-skill');
    const name = nameInput.value.trim();
    if (!name) return;

    const skill = Math.max(10, Math.min(100, parseInt(skillInput.value, 10) || 60));
    const existing = STATE.opponents.find(p => p.name.toLowerCase() === name.toLowerCase());
    if (existing) {
        existing.skill = skill;
    } else {
        STATE.opponents.unshift({ name, skill });
    }

    nameInput.value = '';
    saveOpponents();
    renderPlayersList();
    populatePlayerSelect();
    populateOpponentSelect();
}

function resetDefaultPlayers() {
    STATE.opponents = DEFAULT_OPPONENTS.map(p => ({ ...p }));
    saveOpponents();
    renderPlayersList();
    populatePlayerSelect();
    populateOpponentSelect();
}

function saveLastShot() {
    if (!STATE.lastShotRecord) {
        setStatus('Todavía no hiciste ningún tiro para guardar.');
        return;
    }
    const defaultName = `Tiro #${STATE.savedShots.length + 1} (${STATE.lastShotRecord.gameMode})`;
    const name = prompt('Nombre para guardar esta jugada:', defaultName);
    if (!name) return;

    STATE.savedShots.unshift({
        id: Date.now(),
        name: name.trim(),
        date: new Date().toLocaleDateString('es-UY'),
        ...STATE.lastShotRecord
    });
    saveSavedShots();
    setStatus(`💾 Jugada "${name.trim()}" guardada en Mis Tiros.`);
}


function replayLastShot() {
    if (!STATE.lastShotRecord) {
        setStatus('Todavía no hay ninguna jugada para repetir.');
        return;
    }
    if (STATE.shotInProgress || STATE.aiThinking || STATE.isInstantReplay) return;

    // 1. Save current live table state so we can restore it after replay
    STATE.preReplaySnapshot = {
        currentTurn: STATE.currentTurn,
        balls: STATE.balls.map(b => ({
            x: b.x, y: b.y, r: b.r, color: b.color, type: b.type, hasProDots: b.hasProDots
        })),
        pins: STATE.pins.map(p => ({ x: p.x, y: p.y, isCenter: p.isCenter, standing: p.standing }))
    };

    // 2. Rewind table to the exact pre-shot positions
    const shot = STATE.lastShotRecord;
    STATE.isInstantReplay = true;
    STATE.balls = shot.balls.map(b => new Ball(b.x, b.y, b.r, b.color, b.type, b.hasProDots));
    STATE.pins = (shot.pins || []).map(p => new Pin(p.x, p.y, p.isCenter));
    STATE.lastShotDebug = null;
    STATE.spinX = shot.sx || 0;
    STATE.spinY = shot.sy || 0;
    STATE.aimAngle = shot.angle;
    updateSpinUI();

    const cue = STATE.balls.find(b => b.type === shot.cueType) || STATE.balls[0];
    if (STATE.showTrickPath && cue && typeof simulateTrickTelestrator === 'function') {
        STATE.trickTelestrator = simulateTrickTelestrator(
            cue, shot.angle, shot.force, shot.sx, shot.sy, shot.curve || 0, 260
        );
    }

    setStatus('⏮ REPETICIÓN VCR — mirá la jugada (usá el slider Vel para cámara lenta)...');

    setTimeout(() => {
        if (!STATE.isInstantReplay || !cue) return;
        cue.vx = Math.cos(shot.angle) * shot.force;
        cue.vy = Math.sin(shot.angle) * shot.force;
        cue.spinX = shot.sx || 0;
        cue.spinY = shot.sy || 0;
        cue.curve = shot.curve || 0;
        cue.spinAppliedOnHit = false;

        STATE.shotInProgress = true;
        STATE.trickTelestrator = null;
        STATE.balls.forEach(b => b.hasCollidedThisTurn.clear());
        playPoolSound('cue', shot.force / 24);
    }, STATE.showTrickPath ? 950 : 350);
}


function openSavedShotsModal() {
    renderSavedShotsList();
    document.getElementById('saved-shots-modal').style.display = 'flex';
}

function closeSavedShotsModal() {
    document.getElementById('saved-shots-modal').style.display = 'none';
}

function renderSavedShotsList() {
    const list = document.getElementById('saved-shots-list');
    if (!STATE.savedShots || STATE.savedShots.length === 0) {
        list.innerHTML = '<div style="color:#b8a386; font-size:11px; text-align:center; padding:12px;">No tenés tiros guardados todavía. Hacé una buena jugada y presioná 💾 Guardar.</div>';
        return;
    }
    list.innerHTML = STATE.savedShots.map((s, idx) => `
        <div class="saved-shot-row">
            <div class="saved-shot-info">
                <strong style="color:#ffd700;">${s.name}</strong>
                <span style="color:#b8a386;"> • ${s.date}</span>
            </div>
            <div class="saved-shot-actions">
                <button class="btn-mode active" onclick="replaySavedShot(${idx})">▶ Ver</button>
                <button class="btn-mode" onclick="trySavedShot(${idx})">🎯 Probar</button>
                <button class="btn-reset" onclick="deleteSavedShot(${idx})">✕</button>
            </div>
        </div>
    `).join('');
}

function loadSavedShotToTable(shot) {
    STATE.gameMode = 'trucos';
    document.getElementById('btn-carambola').classList.remove('active');
    document.getElementById('btn-casin').classList.remove('active');
    document.getElementById('btn-clases').classList.remove('active');
    const btnTrucos = document.getElementById('btn-trucos');
    if (btnTrucos) btnTrucos.classList.add('active');
    syncBallColorDropdown();

    STATE.balls = shot.balls.map(b => new Ball(b.x, b.y, b.r, b.color, b.type, b.hasProDots));
    STATE.pins = (shot.pins || []).map(p => new Pin(p.x, p.y, p.isCenter));
    STATE.currentTurn = 'player';
    STATE.shotInProgress = false;
    STATE.scoredThisTurn = false;
    STATE.isPaused = false;
    STATE.lastShotDebug = null;
    STATE.trickTelestrator = null;
    STATE.spinX = shot.sx || 0;
    STATE.spinY = shot.sy || 0;
    STATE.aimAngle = shot.angle;
    updateSpinUI();
}

function replaySavedShot(idx) {
    const shot = STATE.savedShots[idx];
    if (!shot) return;
    closeSavedShotsModal();
    if (trickDemoInterval) clearInterval(trickDemoInterval);

    STATE.trickDemoRunning = true;
    loadSavedShotToTable(shot);

	const cue = STATE.balls.find(b => b.type === shot.cueType) || STATE.balls[0];
    if (STATE.showTrickPath && cue && typeof simulateTrickTelestrator === 'function') {
        STATE.trickTelestrator = simulateTrickTelestrator(
            cue, shot.angle, shot.force, shot.sx, shot.sy, shot.curve || 0, 260
        );
    } else {
        STATE.trickTelestrator = null;
    }

    setStatus(`📺 REPETICIÓN: "${shot.name}" — mirá la trayectoria marcada...`);
    const visualPower = Math.min(STATE.maxPower, (shot.force / 24) * STATE.maxPower);
    STATE.aiCueVisible = true;
    STATE.aiCuePullBack = 0;

    let step = 0;
    trickDemoInterval = setInterval(() => {
        if (!STATE.trickDemoRunning) {
            clearInterval(trickDemoInterval);
            STATE.aiCueVisible = false;
            return;
        }
        step++;
        if (step <= 30) {
            // Pause briefly so viewer sees the telestrator
        } else if (step <= 46) {
            STATE.aiCuePullBack = ((step - 30) / 16) * (visualPower * 1.5);
        } else if (step <= 50) {
            STATE.aiCuePullBack *= 0.25;
        } else {
            clearInterval(trickDemoInterval);
            STATE.aiCueVisible = false;
            STATE.aiCuePullBack = 0;
            executeShotForce(shot.force, shot.angle, shot.sx, shot.sy, shot.curve || 0);
        }
    }, 30);
}

function trySavedShot(idx) {
    const shot = STATE.savedShots[idx];
    if (!shot) return;
    closeSavedShotsModal();
    STATE.trickDemoRunning = false;
    loadSavedShotToTable(shot);
    STATE.waitFeltAfterTrick = true;
    lastMouseX = null;
    lastMouseY = null;
    setStatus(`🎯 Probando "${shot.name}" — mové el mouse al paño para apuntar.`);
}

function deleteSavedShot(idx) {
    STATE.savedShots.splice(idx, 1);
    saveSavedShots();
    renderSavedShotsList();
}

syncBallColorDropdown();
populatePlayerSelect();
populateOpponentSelect();
resetTable();
requestAnimationFrame(loop);