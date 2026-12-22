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
    if (lessonSel) {
        lessonSel.style.display = isClases ? 'inline-block' : 'none';
        if (!lessonSel.querySelector('option[value="masse_practice"]')) {
            const opt = document.createElement('option');
            opt.value = 'masse_practice';
            opt.textContent = 'Clase 6: Massé (Curva)';
            lessonSel.appendChild(opt);
        }
    }
    if (trickSel) trickSel.style.display = isTrucos ? 'inline-block' : 'none';
    if (demoBtn) demoBtn.style.display = isTrucos ? 'inline-block' : 'none';
    if (tryBtn) tryBtn.style.display = isTrucos ? 'inline-block' : 'none';
    const isPool = isPoolMode();
    if (sel) sel.style.display = (isPractice || isPool) ? 'none' : 'inline-block';
    if (setSel) setSel.style.display = (isPractice || isPool) ? 'none' : 'inline-block';
    if (oppSel) oppSel.style.display = isPractice ? 'none' : 'inline-block';
    if (playersBtn) playersBtn.style.display = isPractice ? 'none' : 'inline-block';
    if (scoreBox) scoreBox.style.display = isPractice ? 'none' : 'flex';
    const cardP1 = document.getElementById('side-score-p1');
    const cardAI = document.getElementById('side-score-ai');
    if (cardP1) cardP1.style.display = isPractice ? 'none' : 'block';
    if (cardAI) cardAI.style.display = isPractice ? 'none' : 'block';

    if (isPractice) return;

    setSel.innerHTML = `
        <option value="traditional">Bolas: Tradicional (Blancas)</option>
        <option value="barrio">Bolas: De Barrio / Rioplatense (Chico rápido)</option>
        <option value="competition">Bolas: Sin Puntos (Blanca/Amarilla/Roja)</option>
        <option value="modern">Bolas: Moderna (Con Puntos)</option>
    `;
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
    if (trickDemoInterval) {
        clearInterval(trickDemoInterval);
        trickDemoInterval = null;
    }
    STATE.gameMode = mode;
    STATE.trickDemoRunning = false;
    STATE.trickTryMode = false;
    document.getElementById('btn-carambola').classList.toggle('active', mode === 'carambola');
    document.getElementById('btn-casin').classList.toggle('active', mode === 'casin');
    const btnPool = document.getElementById('btn-pool');
    if (btnPool) btnPool.classList.toggle('active', mode === 'pool');
    const btnPool9 = document.getElementById('btn-pool9');
    if (btnPool9) btnPool9.classList.toggle('active', mode === 'pool9');
    document.getElementById('btn-clases').classList.toggle('active', mode === 'clases');
    const btnTrucos = document.getElementById('btn-trucos');
    if (btnTrucos) btnTrucos.classList.toggle('active', mode === 'trucos');
    syncBallColorDropdown();
    if (mode === 'trucos') {
        runTrickDemo();
    } else {
        resetTable();
    }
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
    STATE.cueElevation = 0;
    if (typeof window.syncElevationUI === 'function') window.syncElevationUI();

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
    } else if (STATE.currentLesson === 'masse_practice') {
        STATE.balls.push(new Ball(midX - 200, midY, r, 'white', 'white', true));
        STATE.balls.push(new Ball(midX + 120, midY + 10, r, 'red', 'red', false));
        STATE.balls.push(new Ball(midX + 195, midY + 55, r, 'yellow', 'yellow', true));
        STATE.pins.push(new Pin(midX, midY, true));
        STATE.pins.push(new Pin(midX - d, midY, false));
        STATE.pins.push(new Pin(midX + d, midY, false));
        STATE.pins.push(new Pin(midX, midY - d, false));
        STATE.pins.push(new Pin(midX, midY + d, false));
        STATE.spinX = 0.85;
        STATE.spinY = 0.1;
        STATE.cueElevation = 55;
        STATE.aimAngle = (-38 * Math.PI) / 180;
        updateSpinUI();
        if (typeof window.syncElevationUI === 'function') window.syncElevationUI();
        setStatus('CLASE 6 (Massé): Taco elevado a 55° + Efecto Derecho. Mirá el arco curvo alrededor de los palitos y tirá (o arrastrá las bolas).');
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
        elevDeg: 50,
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
        elevDeg: 55,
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
        elevDeg: 65,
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
        elevDeg: 75,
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
    const elev = STATE.cueElevation || 0;
    if (elev > 4) {
        const elevFactor = Math.sin((elev * Math.PI) / 180);
        return sx * elevFactor * 0.34;
    }
    if (STATE.gameMode !== 'trucos') return 0;
    const tr = getCurrentTrick();
    return tr.allowPlayerCurve ? sx * 0.22 : 0;
}

function refreshTrickTelestrator() {
    if (STATE.gameMode !== 'trucos' || !STATE.showTrickPath || typeof simulateTrickTelestrator !== 'function') {
        STATE.trickTelestrator = null;
        return;
    }
    const tr = getCurrentTrick();
    const cue = getActiveCueBall();
    if (!tr || !cue) {
        STATE.trickTelestrator = null;
        return;
    }
    const targetAngle = (tr.demoAngleDeg * Math.PI) / 180;
    STATE.trickTelestrator = simulateTrickTelestrator(
        cue, targetAngle, tr.demoForce, tr.sx, tr.sy, tr.curve || 0, 260
    );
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
    STATE.cueElevation = tr.elevDeg || 0;
    const _fr = Math.max(0, Math.min(1, (tr.demoForce - 0.6) / 23.4));
    STATE.trickTargetPct = Math.round(Math.pow(_fr, 1 / 1.5) * 100);
    STATE.aimAngle = (tr.demoAngleDeg * Math.PI) / 180;
    updateSpinUI();
    if (typeof window.syncElevationUI === 'function') window.syncElevationUI();
    refreshTrickTelestrator();
    setStatus(`🏆 ${tr.title}: ${tr.desc} Presioná "▶ Ver Demo" o tirá para intentarlo.`);
}

function setTrick(trickId) {
    STATE.currentTrick = trickId;
    STATE.trickTryMode = false;
    runTrickDemo();
}

function tryTrickAgain() {
    if (trickDemoInterval) {
        clearInterval(trickDemoInterval);
        trickDemoInterval = null;
    }
    STATE.trickDemoRunning = false;
    STATE.trickTryMode = true;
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
    if (trickDemoInterval) {
        clearInterval(trickDemoInterval);
        trickDemoInterval = null;
    }

    STATE.trickTryMode = false;
    STATE.trickDemoRunning = true;
    resetTable();

    const tr = getCurrentTrick();
    const targetAngle = (tr.demoAngleDeg * Math.PI) / 180;
    STATE.spinX = tr.sx;
    STATE.spinY = tr.sy;
    STATE.cueElevation = tr.elevDeg || 0;
    updateSpinUI();
    if (typeof window.syncElevationUI === 'function') window.syncElevationUI();

    // Show telestrator path & numbered hit points when "Mostrar ruta" is checked
    refreshTrickTelestrator();

    setStatus(`🏆 DEMO CAMPEONATO — ${tr.title}: ¡Ahí va el tiro!`);

    // Match powerToForce inverse so the power bar shows the exact equivalent player power
    const forceRatio = Math.max(0, Math.min(1, (tr.demoForce - 0.6) / 23.4));
    const visualPower = Math.min(STATE.maxPower, Math.pow(forceRatio, 1 / 1.5) * STATE.maxPower);
    const targetPct = Math.round((visualPower / STATE.maxPower) * 100);
    const powerFillEl = document.getElementById('power-fill');

    STATE.aiCueVisible = true;
    STATE.aiCuePullBack = 0;
    STATE.demoPreviewForce = tr.demoForce;
    STATE.demoPowerPct = 0;
    STATE.aimAngle = targetAngle - 0.14;
    if (powerFillEl) powerFillEl.style.width = '0%';

    let step = 0;
    trickDemoInterval = setInterval(() => {
        if (STATE.gameMode !== 'trucos' || !STATE.trickDemoRunning) {
            clearInterval(trickDemoInterval);
            trickDemoInterval = null;
            STATE.aiCueVisible = false;
            STATE.demoPreviewForce = 0;
            STATE.demoPowerPct = 0;
            if (powerFillEl) powerFillEl.style.width = '0%';
            return;
        }
        if (STATE.isPaused) return;
        step++;
        if (step <= 20) {
            // Smoothly line up the cue to the target angle
            STATE.aimAngle += (targetAngle - STATE.aimAngle) * 0.24;
        } else if (step <= 52) {
            // Hold steady at target aim so player can see spin, elevation, and arc
            STATE.aimAngle = targetAngle;
        } else if (step <= 78) {
            // Pull back cue & fill power bar smoothly to target power
            const p = (step - 52) / 26;
            STATE.aiCuePullBack = p * (visualPower * 1.5);
            STATE.demoPowerPct = Math.round(p * targetPct);
            if (powerFillEl) powerFillEl.style.width = `${p * targetPct}%`;
        } else if (step <= 116) {
            // Hold at full demo power + arc visible so player can study the exact setup
            STATE.aiCuePullBack = visualPower * 1.5;
            STATE.demoPowerPct = targetPct;
            if (powerFillEl) powerFillEl.style.width = `${targetPct}%`;
        } else if (step <= 121) {
            // Forward strike
            STATE.aiCuePullBack *= 0.25;
        } else {
            clearInterval(trickDemoInterval);
            trickDemoInterval = null;
            STATE.aiCueVisible = false;
            STATE.aiCuePullBack = 0;
            STATE.demoPreviewForce = 0;
            STATE.demoPowerPct = 0;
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
    STATE.firstBallHitNum = null;
    STATE.cueHitPinFoul = false;
    STATE.pinsFallenThisTurn = [];
    STATE.poolPocketedThisTurn = [];
    STATE.poolBallInHand = false;
    STATE.poolGroups = { player: null, ai: null };
    STATE.poolPocketed = [];
    STATE.poolPocketedThisTurn = [];
    STATE.poolBallInHand = false;
    STATE.poolGameOver = false;
    STATE.poolWinner = null;
    STATE.fallingBalls = [];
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

    if (STATE.gameMode === 'pool') {
        document.getElementById('palitos-display').style.display = 'none';
        const playX = TABLE.OFFSET_X + TABLE.RAIL;
        const cueX = playX + TABLE.PLAY_W * 0.25;
        const apexX = playX + TABLE.PLAY_W * 0.72;
        const pr = Math.max(10.5, r - 0.5);

        // White cue ball
        STATE.balls.push(new Ball(cueX, midY, pr, 'white', 'cue', false, 0));

        // Official 8-ball triangle rack: 8 in center (row 3), 1 solid & 1 stripe in back corners
        const rackNums = [
            1,
            9, 2,
            10, 8, 3,
            4, 11, 12, 5,
            13, 6, 14, 7, 15
        ];
        const dx = pr * 2 * Math.cos(Math.PI / 6) + 0.6;
        const dy = pr * 2 + 0.6;
        let idx = 0;
        for (let row = 0; row < 5; row++) {
            const x = apexX + row * dx;
            const startY = midY - (row * dy) / 2;
            for (let col = 0; col <= row; col++) {
                const num = rackNums[idx++];
                const type = num === 8 ? 'eight' : (num < 8 ? 'solid' : 'stripe');
                STATE.balls.push(new Ball(x, startY + col * dy, pr, 'white', type, false, num));
            }
        }

        setStatus(`🎱 Pool (Bola 8) contra ${STATE.aiName}. ¡Rompé el triángulo!`);
        updateUI();
        return;
    }

    if (STATE.gameMode === 'pool9') {
        document.getElementById('palitos-display').style.display = 'none';
        const playX = TABLE.OFFSET_X + TABLE.RAIL;
        const cueX = playX + TABLE.PLAY_W * 0.25;
        const apexX = playX + TABLE.PLAY_W * 0.72;
        const pr = Math.max(10.5, r - 0.5);

        // White cue ball
        STATE.balls.push(new Ball(cueX, midY, pr, 'white', 'cue', false, 0));

        // Official 9-Ball diamond rack: 1 at front apex, 9 in center, 2-8 around
        const diamondRows = [
            [1],
            [2, 3],
            [4, 9, 5],
            [6, 7],
            [8]
        ];
        const dx = pr * 2 * Math.cos(Math.PI / 6) + 0.6;
        const dy = pr * 2 + 0.6;
        for (let row = 0; row < diamondRows.length; row++) {
            const nums = diamondRows[row];
            const x = apexX + row * dx;
            const startY = midY - ((nums.length - 1) * dy) / 2;
            for (let col = 0; col < nums.length; col++) {
                const num = nums[col];
                const type = num === 9 ? 'nine' : 'object';
                STATE.balls.push(new Ball(x, startY + col * dy, pr, 'white', type, false, num));
            }
        }

        setStatus(`🎱 Pool (Bola 9) contra ${STATE.aiName}. ¡Pegale primero a la bola más baja (#1)!`);
        updateUI();
        return;
    }

    if (STATE.gameMode === 'carambola') {
        document.getElementById('palitos-display').style.display = 'none';
        if (STATE.ballSet === 'traditional') {
            STATE.balls.push(new Ball(midX - 180, midY, r, 'white', 'white', false));
            STATE.balls.push(new Ball(midX + 180, midY - 30, r, 'white', 'white_dotted', false));
            STATE.balls.push(new Ball(midX + 90, midY + 45, r, 'red', 'red', false));
        } else if (STATE.ballSet === 'barrio') {
            // De Barrio / Rioplatense: Plain White, Yellow, and smaller, lighter, faster Red ("el chico")
            const chicoR = TABLE.SMALL_RED_RADIUS || Math.round(r * 0.84);
            STATE.balls.push(new Ball(midX - 180, midY, r, 'white', 'white', false));
            STATE.balls.push(new Ball(midX + 180, midY - 30, r, 'yellow', 'yellow', false));
            const chico = new Ball(midX + 90, midY + 45, chicoR, 'red', 'red', false);
            chico.isChico = true;
            STATE.balls.push(chico);
        } else if (STATE.ballSet === 'competition') {
            // Carambola Sin Puntos: Plain White, Yellow, and Red (no spin dots)
            STATE.balls.push(new Ball(midX - 180, midY, r, 'white', 'white', false));
            STATE.balls.push(new Ball(midX + 180, midY - 30, r, 'yellow', 'yellow', false));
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
        } else if (STATE.ballSet === 'barrio') {
            // De Barrio / Rioplatense: smaller, lighter, faster Red ("el chico")
            const chicoR = TABLE.SMALL_RED_RADIUS || Math.round(r * 0.84);
            STATE.balls.push(new Ball(midX - 180, midY + 45, r, 'white', 'white', false));
            STATE.balls.push(new Ball(midX - 100, midY - 55, r, 'yellow', 'yellow', false));
            const chico = new Ball(midX + 200, midY + 15, chicoR, 'red', 'red', false);
            chico.isChico = true;
            STATE.balls.push(chico);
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

    // Saving / VCR snapshot & heavy debug trajectory disabled for maximum smoothness
    STATE.lastShotDebug = null;
    STATE.trickTelestrator = null;
    const elevDeg = (STATE.currentTurn === 'player' && !STATE.trickDemoRunning) ? (STATE.cueElevation || 0) : 0;
    const nx = Math.cos(angle);
    const ny = Math.sin(angle);

    cue.masseEnergy = 0;
    cue.masseAx = 0;
    cue.masseAy = 0;

    if (elevDeg > 4 && (Math.abs(sx) > 0.05 || sy < -0.1)) {
        const elevF = Math.sin((elevDeg * Math.PI) / 180);
        // Steep elevation puts more cue energy into spin and less into initial forward speed
        const initSpeed = force * (1.0 - 0.52 * elevF * elevF);
        cue.vx = nx * initSpeed;
        cue.vy = ny * initSpeed;
        // Right-hand perpendicular (-ny, nx) curves to the shooter's right when sx > 0 (left when sx < 0)
        const px = -ny;
        const py = nx;
        const sideMag = sx * elevF * 1.45;
        const backMag = (Math.max(0, elevF - 0.55) * 2.4 + Math.max(0, -sy) * 0.65 * elevF) * Math.max(0.35, Math.abs(sx));
        cue.masseAx = px * sideMag - nx * backMag;
        cue.masseAy = py * sideMag - ny * backMag;
        cue.masseEnergy = force * (0.55 + 0.65 * elevF);
        cue.curve = 0; // Handled directly by masseEnergy in main loop
    } else {
        cue.vx = nx * force;
        cue.vy = ny * force;
        cue.curve = curve;
    }

    cue.spinX = sx;
    cue.spinY = sy;
    cue.spinAppliedOnHit = false;

    STATE.shotInProgress = true;
    STATE.scoredThisTurn = false;
    STATE.vcrHistory = [];
    STATE.vcrIndex = -1;
    _vcrFrameCounter = 0;
    captureVcrFrame();
    STATE.firstBallHit = null;
    STATE.firstBallHitNum = null;
    STATE.cueHitPinFoul = false;
    STATE.pinsFallenThisTurn = [];
    STATE.balls.forEach(b => b.hasCollidedThisTurn.clear());

    playPoolSound('cue', force / 24);
    setStatus(STATE.currentTurn === 'player' ? '¡Bola en carrera!' : `${STATE.aiName} tiró...`);
    STATE.power = 0;
    document.getElementById('power-fill').style.width = '0%';

    if (STATE.currentTurn === 'player') {
        if ((STATE.cueElevation || 0) >= 55 && force >= 16) {
            setStatus('⚠️ ¡Cuidado con el paño! Massé muy parado y fuerte.');
        }
        // In Trucos & Clases, keep the spin ball point & elevation visible as long as possible
        // so the player can study them during the shot and VCR playback
        if (STATE.gameMode !== 'trucos' && STATE.gameMode !== 'clases') {
            resetSpin();
            STATE.cueElevation = 0;
            if (typeof window.syncElevationUI === 'function') window.syncElevationUI();
        }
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
STATE.draggingBall = null;

function clampBallToFelt(ball, x, y) {
    const { left, right, top, bottom } = getPlayBounds(ball.r);
    let nx = Math.max(left, Math.min(right, x));
    let ny = Math.max(top, Math.min(bottom, y));
    // Prevent overlapping other balls
    for (const other of STATE.balls) {
        if (other === ball) continue;
        const dx = nx - other.x;
        const dy = ny - other.y;
        const dist = Math.hypot(dx, dy);
        const minDist = ball.r + other.r + 2;
        if (dist < minDist && dist > 0.001) {
            nx = other.x + (dx / dist) * minDist;
            ny = other.y + (dy / dist) * minDist;
        }
    }
    ball.x = Math.max(left, Math.min(right, nx));
    ball.y = Math.max(top, Math.min(bottom, ny));
    ball.vx = 0;
    ball.vy = 0;
}

function findBallAtPoint(mx, my) {
    if (!Array.isArray(STATE.balls)) return null;
    for (const b of STATE.balls) {
        if (Math.hypot(b.x - mx, b.y - my) <= b.r + 6) return b;
    }
    return null;
}

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;

    // Dragging a ball in Clases mode
    if (STATE.draggingBall) {
        clampBallToFelt(STATE.draggingBall, mx, my);
        canvas.style.cursor = 'grabbing';
        return;
    }

    // Ball-in-Hand placement in Pool mode: move cue ball with mouse, click once to place
    if (isPoolMode() && STATE.poolBallInHand && STATE.currentTurn === 'player' && !isMoving() && !STATE.shotInProgress) {
        const cue = getActiveCueBall();
        if (cue) {
            clampBallToFelt(cue, mx, my);
            canvas.style.cursor = 'grabbing';
        }
        return;
    }

    if (STATE.gameMode === 'clases' && !isMoving() && !STATE.shotInProgress && !STATE.isCharging) {
        canvas.style.cursor = findBallAtPoint(mx, my) ? 'grab' : 'crosshair';
    } else {
        canvas.style.cursor = '';
    }

    if (STATE.arrimeActive) {
        STATE.aimAngle = Math.PI;
        lastMouseX = null;
        lastMouseY = null;
        return;
    }

    if (STATE.waitingModeSelect || STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress || STATE.isCharging || STATE.aimLocked) {
        lastMouseX = null;
        lastMouseY = null;
        return;
    }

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

    if (lastMouseX !== null && Math.hypot(mx - lastMouseX, my - lastMouseY) < 1) {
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

            // Distance-based precision: fast swing near the ball, ultra-fine micro-steps at the back of the stick
            const t = Math.min(1, Math.max(0, (dist - 80) / 360));
            const smoothing = 0.42 - t * 0.36; // 0.42 close -> 0.06 at back of stick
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
    if (STATE.waitingModeSelect) return;

    // In Pool mode with Ball-in-Hand, first click places the cue ball on the felt
    if (isPoolMode() && STATE.poolBallInHand && STATE.currentTurn === 'player' && !isMoving() && !STATE.shotInProgress) {
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
        const my = (e.clientY - rect.top) * (canvas.height / rect.height);
        const cue = getActiveCueBall();
        if (cue) clampBallToFelt(cue, mx, my);
        STATE.poolBallInHand = false;
        canvas.style.cursor = '';
        setStatus('🎱 Bola blanca colocada. Apuntá y tirá.');
        return;
    }
    if (isPoolMode() && STATE.poolGameOver) return;

    // In Clases mode, clicking directly on any ball lets you drag & reposition it
    if (STATE.gameMode === 'clases' && !isMoving() && !STATE.shotInProgress) {
        const rect = canvas.getBoundingClientRect();
        const mx = (e.clientX - rect.left) * (canvas.width / rect.width);
        const my = (e.clientY - rect.top) * (canvas.height / rect.height);
        const hitBall = findBallAtPoint(mx, my);
        if (hitBall) {
            STATE.draggingBall = hitBall;
            canvas.style.cursor = 'grabbing';
            setStatus('✋ Moviendo bola — soltá donde quieras practicar.');
            return;
        }
    }

    if (STATE.gameMode === 'trucos' && !STATE.trickTryMode) return;
    if (STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress || STATE.trickDemoRunning) return;
    STATE.aimLocked = true;
    STATE.isCharging = true;
    STATE.power = 0;
    setCancelBannerVisible(true);
});

window.addEventListener('mouseup', (e) => {
    if (STATE.draggingBall) {
        STATE.draggingBall = null;
        canvas.style.cursor = '';
        setStatus('🎯 Bola acomodada. Apuntá y tirá cuando quieras.');
        return;
    }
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
    if (STATE.waitingModeSelect) return;
    if (e.touches.length >= 2 && STATE.isCharging) {
        e.preventDefault();
        cancelChargingShot();
        return;
    }
    if (e.touches.length !== 1) return;

    const touch = e.touches[0];
    const rect = canvas.getBoundingClientRect();
    const mx = (touch.clientX - rect.left) * (canvas.width / rect.width);
    const my = (touch.clientY - rect.top) * (canvas.height / rect.height);

    if (STATE.gameMode === 'clases' && !isMoving() && !STATE.shotInProgress) {
        const hitBall = findBallAtPoint(mx, my);
        if (hitBall) {
            e.preventDefault();
            STATE.draggingBall = hitBall;
            return;
        }
    }

    if (STATE.gameMode === 'trucos' && !STATE.trickTryMode) return;
    if (STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress || STATE.trickDemoRunning) return;

    const cue = getActiveCueBall();
    if (STATE.arrimeActive) {
        STATE.aimAngle = Math.PI;
    } else if (cue && Math.hypot(cue.x - mx, cue.y - my) > cue.r + 12) {
        STATE.aimAngle = Math.atan2(cue.y - my, cue.x - mx);
    }

    e.preventDefault();
    STATE.aimLocked = true;
    STATE.isCharging = true;
    STATE.power = 0;
    setCancelBannerVisible(true);
}, { passive: false });

canvas.addEventListener('touchmove', (e) => {
    if (STATE.draggingBall && e.touches.length === 1) {
        e.preventDefault();
        const touch = e.touches[0];
        const rect = canvas.getBoundingClientRect();
        const mx = (touch.clientX - rect.left) * (canvas.width / rect.width);
        const my = (touch.clientY - rect.top) * (canvas.height / rect.height);
        clampBallToFelt(STATE.draggingBall, mx, my);
        return;
    }
    if (!STATE.isCharging) return;
    e.preventDefault();
    if (e.touches.length >= 2) {
        cancelChargingShot();
    }
}, { passive: false });

window.addEventListener('touchend', (e) => {
    if (STATE.draggingBall) {
        STATE.draggingBall = null;
        return;
    }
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

    // R key = quick Reiniciar / Repetir without moving the mouse to the top menu (ignores Ctrl+R browser refresh)
    if ((e.key === 'r' || e.key === 'R') && !e.ctrlKey && !e.altKey && !e.metaKey &&
        e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
        e.preventDefault();
        if (STATE.isCharging) cancelChargingShot();
        STATE.isPaused = false;
        if (STATE.gameMode === 'trucos') {
            tryTrickAgain();
        } else if (STATE.gameMode === 'clases') {
            resetTable();
            lastMouseX = null;
            lastMouseY = null;
            setStatus('🔄 Clase reiniciada (tecla R).');
        } else {
            const resetBtn = Array.from(document.querySelectorAll('button')).find(
                b => (b.textContent || '').trim().toLowerCase().includes('reiniciar')
            );
            if (resetBtn) resetBtn.click();
            else resetTable();
        }
        return;
    }

    if (STATE.isPaused || STATE.currentTurn !== 'player' || isMoving() || STATE.shotInProgress) return;
    if (STATE.arrimeActive) { STATE.aimAngle = Math.PI; return; }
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
    if (!checked) {
        STATE.trickTelestrator = null;
    } else if (STATE.gameMode === 'trucos' && !STATE.shotInProgress) {
        refreshTrickTelestrator();
    }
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

function drawMasseArcPreview(cue, nx, ny) {
    const elevDeg = STATE.cueElevation || 0;
    const sx = STATE.spinX || 0;
    const sy = STATE.spinY || 0;
    if (elevDeg <= 4 || (Math.abs(sx) <= 0.05 && sy >= -0.1)) return false;

    const previewForce = STATE.trickDemoRunning && STATE.demoPreviewForce
        ? STATE.demoPreviewForce
        : (STATE.isCharging ? powerToForce(Math.max(STATE.power, 0.8)) : 12.0);
    const elevF = Math.sin((elevDeg * Math.PI) / 180);
    const initSpeed = previewForce * (1.0 - 0.52 * elevF * elevF);

    let x = cue.x;
    let y = cue.y;
    let vx = nx * initSpeed;
    let vy = ny * initSpeed;

    const px = -ny;
    const py = nx;
    const sideMag = sx * elevF * 1.45;
    const backMag = (Math.max(0, elevF - 0.55) * 2.4 + Math.max(0, -sy) * 0.65 * elevF) * Math.max(0.35, Math.abs(sx));
    const masseAx = px * sideMag - nx * backMag;
    const masseAy = py * sideMag - ny * backMag;
    let masseEnergy = previewForce * (0.55 + 0.65 * elevF);

    const { left, right, top, bottom } = getPlayBounds(cue.r);

    const SUBSTEPS = 4;
    const fric = Math.pow(0.988, 1 / SUBSTEPS);
    const pts = [{ x, y }];
    let hitBall = null;

    for (let s = 0; s < 260; s++) {
        x += vx / SUBSTEPS;
        y += vy / SUBSTEPS;
        vx *= fric;
        vy *= fric;

        if (masseEnergy > 0.01) {
            const stepAcc = (masseEnergy * 0.017) / SUBSTEPS;
            vx += masseAx * stepAcc;
            vy += masseAy * stepAcc;
            masseEnergy *= 0.991;
        }

        const v = Math.hypot(vx, vy);
        if (v < 0.08 && masseEnergy <= 0.05) break;

        // Stop preview at rail
        if (x <= left || x >= right || y <= top || y >= bottom) {
            x = Math.max(left, Math.min(right, x));
            y = Math.max(top, Math.min(bottom, y));
            pts.push({ x, y });
            break;
        }

        // Stop preview at first ball contact
        for (const b of STATE.balls) {
            if (b === cue) continue;
            if (Math.hypot(b.x - x, b.y - y) <= cue.r + b.r) {
                hitBall = b;
                break;
            }
        }
        if (s % 2 === 0 || hitBall) pts.push({ x, y });
        if (hitBall) break;
    }

    if (pts.length < 2) return false;

    ctx.save();
    // Faint straight reference line
    ctx.setLineDash([2, 5]);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cue.x, cue.y);
    ctx.lineTo(cue.x + nx * 120, cue.y + ny * 120);
    ctx.stroke();

    // Curved Massé arc
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = elevDeg >= 55 ? 'rgba(255, 133, 133, 0.85)' : 'rgba(245, 210, 122, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    // Ghost ball at end / impact point
    const end = pts[pts.length - 1];
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(end.x, end.y, hitBall ? cue.r : cue.r * 0.45, 0, Math.PI * 2);
    ctx.strokeStyle = hitBall ? 'rgba(255, 215, 0, 0.75)' : 'rgba(245, 210, 122, 0.5)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
    return true;
}

function getPlayerSkillLevel() {
    if (STATE.gameMode === 'clases' || STATE.gameMode === 'trucos' || STATE.trickDemoRunning) {
        return 25; // Generous helper length in practice modes
    }
    let skill = 50;
    if (Array.isArray(STATE.opponents)) {
        const pName = (STATE.playerName || '').trim().toLowerCase();
        const found = STATE.opponents.find(p => (p.name || '').trim().toLowerCase() === pName);
        if (found && typeof found.skill === 'number') skill = found.skill;
    }
    return Math.max(10, Math.min(100, skill));
}

function getPlayerLaserMaxDist() {
    const skill = getPlayerSkillLevel();
    // <= 50%: full 1200px primary ray; 50% -> 100%: shrinks smoothly down to 110px
    if (skill <= 50) return 1200;
    const t = Math.min(1, Math.max(0, (skill - 50) / 50));
    return Math.round(1200 * Math.pow(1 - t * 0.78, 2) + 60);
}

function getLaserGuideScale() {
    // Continuous scale across 10%..100%:
    // 10% -> 2.4x | 35% -> 1.55x | 50% -> 1.0x | 75% -> 0.55x | 100% -> 0.25x
    const skill = getPlayerSkillLevel();
    if (skill <= 50) {
        const bonus = (50 - skill) / 40; // 0 at 50%, 1.0 at 10%
        return 1.0 + bonus * 1.4;
    }
    const t = (skill - 50) / 50;
    return Math.max(0.25, 1.0 - t * 0.75);
}

function drawLaserAim(cue, nx, ny) {
    if (!STATE.laserAim) return;
    if (drawMasseArcPreview(cue, nx, ny)) return;
    /*
    if (STATE.chambonHelp) {
        drawChambonPreview(cue);
        return;
    }
    */

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 0.85;

    const maxLaserDist = getPlayerLaserMaxDist();
    const seg1 = castLaserRay(cue.x, cue.y, nx, ny, cue, maxLaserDist);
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
        const guideScale = getLaserGuideScale();
        ctx.lineTo(target.x + hitNx * (75 * guideScale), target.y + hitNy * (75 * guideScale));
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
            const scale = Math.min(80 * guideScale, cueLen * 85 * guideScale);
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
        const { left, right, top, bottom } = getPlayBounds(cue.r);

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

        const seg2Dist = Math.round(220 * getLaserGuideScale());
        const seg2 = castLaserRay(seg1.x, seg1.y, rdx, rdy, cue, seg2Dist);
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

// Offscreen cached background (wooden floor + table + diamonds + spots)
// Rendered ONCE whenever size or mode changes -> massive FPS boost on slower PCs
let _bgCache = null;
let _bgCacheKey = '';

function ensureBackgroundCache() {
    const bgMode = isPoolMode() ? 'pool' : (STATE.gameMode === 'casin' ? 'casin' : 'caram');
    const key = `${canvas.width}x${canvas.height}_${TABLE.OFFSET_X}_${TABLE.OFFSET_Y}_${bgMode}`;
    if (_bgCache && _bgCacheKey === key) return _bgCache;

    _bgCache = document.createElement('canvas');
    _bgCache.width = canvas.width;
    _bgCache.height = canvas.height;
    const bctx = _bgCache.getContext('2d');

    // Warm bar wood floor
    bctx.fillStyle = '#5c3d24';
    bctx.fillRect(0, 0, _bgCache.width, _bgCache.height);
    for (let i = 0; i < _bgCache.height; i += 32) {
        bctx.fillStyle = (i % 64 === 0) ? '#7a5436' : '#704c2f';
        bctx.fillRect(0, i, _bgCache.width, 30);
    }

    // Table shadow & wood frame
    bctx.fillStyle = 'rgba(0,0,0,0.45)';
    bctx.fillRect(TABLE.OFFSET_X + 6, TABLE.OFFSET_Y + 8, TABLE.WIDTH, TABLE.HEIGHT);
    bctx.fillStyle = '#1f0d05';
    bctx.fillRect(TABLE.OFFSET_X, TABLE.OFFSET_Y, TABLE.WIDTH, TABLE.HEIGHT);
    bctx.fillStyle = '#3a1a09';
    bctx.fillRect(TABLE.OFFSET_X + 6, TABLE.OFFSET_Y + 6, TABLE.WIDTH - 12, TABLE.HEIGHT - 12);

    // Rich tournament-green felt with subtle overhead lamp glow (shared across ALL table modes)
    const _midX = TABLE.OFFSET_X + TABLE.WIDTH / 2;
    const _midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;
    bctx.fillStyle = '#0e361c';
    bctx.fillRect(TABLE.OFFSET_X + TABLE.RAIL - 3, TABLE.OFFSET_Y + TABLE.RAIL - 3, TABLE.PLAY_W + 6, TABLE.PLAY_H + 6);
    const sharedFeltGrad = bctx.createRadialGradient(_midX, _midY, 40, _midX, _midY, TABLE.PLAY_W * 0.62);
    sharedFeltGrad.addColorStop(0, '#1f7a3f');
    sharedFeltGrad.addColorStop(0.7, '#155e2e');
    sharedFeltGrad.addColorStop(1, '#0e4420');
    bctx.fillStyle = sharedFeltGrad;
    bctx.fillRect(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL, TABLE.PLAY_W, TABLE.PLAY_H);

    // Diamonds
    bctx.fillStyle = '#eadebd';
    const drawDiamond = (x, y) => {
        bctx.beginPath();
        bctx.moveTo(x, y - 3.5); bctx.lineTo(x + 3.5, y);
        bctx.lineTo(x, y + 3.5); bctx.lineTo(x - 3.5, y);
        bctx.closePath(); bctx.fill();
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
    bctx.fillStyle = 'rgba(8, 20, 13, 0.72)';
    bctx.beginPath();
    bctx.moveTo(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL);
    bctx.lineTo(TABLE.OFFSET_X + TABLE.RAIL + 10, TABLE.OFFSET_Y + TABLE.RAIL);
    bctx.lineTo(TABLE.OFFSET_X + TABLE.RAIL, TABLE.OFFSET_Y + TABLE.RAIL + 10);
    bctx.closePath();
    bctx.fill();

    const midX = TABLE.OFFSET_X + TABLE.WIDTH / 2;
    const midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;

    if (isPoolMode() && typeof getPoolPockets === 'function') {
        // Dedicated realistic Pool table: bright tournament felt, angled cushion jaws, chrome castings & recessed pockets
        const ox = TABLE.OFFSET_X;
        const oy = TABLE.OFFSET_Y;
        const tw = TABLE.WIDTH;
        const th = TABLE.HEIGHT;
        const rail = TABLE.RAIL;
        const playX = ox + rail;
        const playY = oy + rail;
        const playW = TABLE.PLAY_W;
        const playH = TABLE.PLAY_H;
        const headX = playX + playW * 0.25;
        const footX = playX + playW * 0.72;

        // 1. Richer tournament-green pool felt with subtle overhead lamp glow
        const feltGrad = bctx.createRadialGradient(midX, midY, 40, midX, midY, playW * 0.62);
        feltGrad.addColorStop(0, '#1f7a3f');
        feltGrad.addColorStop(0.7, '#155e2e');
        feltGrad.addColorStop(1, '#0e4420');
        bctx.fillStyle = feltGrad;
        bctx.fillRect(playX, playY, playW, playH);

        // 2. Subtle headstring line & foot spot
        bctx.strokeStyle = 'rgba(255, 250, 230, 0.12)';
        bctx.lineWidth = 1.2;
        bctx.beginPath();
        bctx.moveTo(headX, playY + 6);
        bctx.lineTo(headX, playY + playH - 6);
        bctx.stroke();

        bctx.beginPath();
        bctx.arc(footX, midY, 2.4, 0, Math.PI * 2);
        bctx.fillStyle = 'rgba(248, 244, 226, 0.65)';
        bctx.fill();

        // 3. Six recessed pockets + angled green cushion rails (like a real American Pool table)
        const pockets = getPoolPockets();
        const cGap = 24; // corner jaw opening
        const sGap = 20; // side jaw opening
        const cushThick = 9;

        // Draw dark pocket wells first (recessed underneath the rails)
        bctx.save();
        bctx.beginPath();
        bctx.rect(ox + 3, oy + 3, tw - 6, th - 6);
        bctx.clip();

        for (const p of pockets) {
            // Chrome/steel outer pocket casting on the wood rail
            bctx.beginPath();
            bctx.arc(p.x, p.y, p.r + 5, 0, Math.PI * 2);
            const metal = bctx.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r);
            metal.addColorStop(0, '#c8cdd2');
            metal.addColorStop(0.5, '#6e7378');
            metal.addColorStop(1, '#2a2d30');
            bctx.fillStyle = metal;
            bctx.fill();

            // Dark leather liner + deep drop hole
            const pg = bctx.createRadialGradient(p.x, p.y, 1, p.x, p.y, p.r + 1);
            pg.addColorStop(0, '#020202');
            pg.addColorStop(0.75, '#0b0b0b');
            pg.addColorStop(1, '#262626');
            bctx.beginPath();
            bctx.arc(p.x, p.y, p.r + 1, 0, Math.PI * 2);
            bctx.fillStyle = pg;
            bctx.fill();
        }
        bctx.restore();

        // 4. Angled green cushion rails (6 beveled segments leaving clean pocket throats)
        const drawCushion = (pts, shadeColor) => {
            bctx.beginPath();
            bctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) bctx.lineTo(pts[i][0], pts[i][1]);
            bctx.closePath();
            bctx.fillStyle = shadeColor;
            bctx.fill();
            bctx.strokeStyle = 'rgba(0,0,0,0.45)';
            bctx.lineWidth = 1;
            bctx.stroke();
        };

        // Top-Left & Top-Right cushions
        drawCushion([
            [playX + cGap, playY - 3],
            [midX - sGap, playY - 3],
            [midX - sGap - 5, playY + cushThick],
            [playX + cGap + 8, playY + cushThick]
        ], '#176b33');
        drawCushion([
            [midX + sGap, playY - 3],
            [playX + playW - cGap, playY - 3],
            [playX + playW - cGap - 8, playY + cushThick],
            [midX + sGap + 5, playY + cushThick]
        ], '#176b33');

        // Bottom-Left & Bottom-Right cushions
        drawCushion([
            [playX + cGap, playY + playH + 3],
            [midX - sGap, playY + playH + 3],
            [midX - sGap - 5, playY + playH - cushThick],
            [playX + cGap + 8, playY + playH - cushThick]
        ], '#1b7a3b');
        drawCushion([
            [midX + sGap, playY + playH + 3],
            [playX + playW - cGap, playY + playH + 3],
            [playX + playW - cGap - 8, playY + playH - cushThick],
            [midX + sGap + 5, playY + playH - cushThick]
        ], '#1b7a3b');

        // Left & Right cushions
        drawCushion([
            [playX - 3, playY + cGap],
            [playX - 3, playY + playH - cGap],
            [playX + cushThick, playY + playH - cGap - 8],
            [playX + cushThick, playY + cGap + 8]
        ], '#166630');
        drawCushion([
            [playX + playW + 3, playY + cGap],
            [playX + playW + 3, playY + playH - cGap],
            [playX + playW - cushThick, playY + playH - cGap - 8],
            [playX + playW - cushThick, playY + cGap + 8]
        ], '#1b7a3b');
    } else {
        // Same 9px beveled green cushion rails as Pool, continuous with mitered corners (no holes)
        const playX = TABLE.OFFSET_X + TABLE.RAIL;
        const playY = TABLE.OFFSET_Y + TABLE.RAIL;
        const playW = TABLE.PLAY_W;
        const playH = TABLE.PLAY_H;
        const cT = TABLE.CUSHION || 9;

        const drawBand = (pts, shadeColor) => {
            bctx.beginPath();
            bctx.moveTo(pts[0][0], pts[0][1]);
            for (let i = 1; i < pts.length; i++) bctx.lineTo(pts[i][0], pts[i][1]);
            bctx.closePath();
            bctx.fillStyle = shadeColor;
            bctx.fill();
            bctx.strokeStyle = 'rgba(0,0,0,0.45)';
            bctx.lineWidth = 1;
            bctx.stroke();
        };

        // Top, Bottom, Left, Right beveled cushions
        drawBand([[playX - 3, playY - 3], [playX + playW + 3, playY - 3], [playX + playW - cT, playY + cT], [playX + cT, playY + cT]], '#176b33');
        drawBand([[playX - 3, playY + playH + 3], [playX + playW + 3, playY + playH + 3], [playX + playW - cT, playY + playH - cT], [playX + cT, playY + playH - cT]], '#1b7a3b');
        drawBand([[playX - 3, playY - 3], [playX - 3, playY + playH + 3], [playX + cT, playY + playH - cT], [playX + cT, playY + cT]], '#166630');
        drawBand([[playX + playW + 3, playY - 3], [playX + playW + 3, playY + playH + 3], [playX + playW - cT, playY + playH - cT], [playX + playW - cT, playY + cT]], '#1b7a3b');

        // Permanent 5-pin cross spots
        bctx.fillStyle = 'rgba(235, 218, 170, 0.45)';
        const d = 24;
        [[midX, midY], [midX - d, midY], [midX + d, midY], [midX, midY - d], [midX, midY + d]].forEach(([sx, sy]) => {
            bctx.beginPath(); bctx.arc(sx, sy, 1.8, 0, Math.PI * 2); bctx.fill();
        });
    }

    // Official 5-spot Carambola markings + faint salida line (cached in background)
    if (STATE.gameMode !== 'casin' && !isPoolMode()) {
        const playX = TABLE.OFFSET_X + TABLE.RAIL;
        const playY = TABLE.OFFSET_Y + TABLE.RAIL;
        const playW = TABLE.PLAY_W;
        const playH = TABLE.PLAY_H;
        const leftX = playX + playW * 0.25;
        const centerX = playX + playW * 0.50;
        const rightX = playX + playW * 0.75;
        const sideOffset = playH * (18.25 / 142);

        bctx.strokeStyle = 'rgba(255, 250, 230, 0.055)';
        bctx.lineWidth = 1;
        bctx.beginPath();
        bctx.moveTo(rightX, playY + 6);
        bctx.lineTo(rightX, playY + playH - 6);
        bctx.stroke();

        const spots = [
            { x: leftX, y: midY },
            { x: centerX, y: midY },
            { x: rightX, y: midY },
            { x: rightX, y: midY - sideOffset },
            { x: rightX, y: midY + sideOffset }
        ];
        for (const s of spots) {
            bctx.beginPath();
            bctx.arc(s.x, s.y, 3.0, 0, Math.PI * 2);
            bctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
            bctx.fill();
            bctx.beginPath();
            bctx.arc(s.x, s.y, 2.0, 0, Math.PI * 2);
            bctx.fillStyle = 'rgba(248, 244, 226, 0.72)';
            bctx.fill();
        }
    }

    _bgCacheKey = key;
    return _bgCache;
}

function draw() {
    ctx.drawImage(ensureBackgroundCache(), 0, 0);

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

    // Animate pocketed Pool balls pulling into the hole, shrinking, and fading out
    if (Array.isArray(STATE.fallingBalls) && STATE.fallingBalls.length > 0) {
        for (let i = STATE.fallingBalls.length - 1; i >= 0; i--) {
            const fb = STATE.fallingBalls[i];
            fb.progress += 0.085;
            if (fb.progress >= 1) {
                STATE.fallingBalls.splice(i, 1);
                continue;
            }
            const t = fb.progress;
            const b = fb.ball;
            b.x += (fb.px - b.x) * 0.28;
            b.y += (fb.py - b.y) * 0.28;
            const scale = 1 - t * 0.65;
            ctx.save();
            ctx.globalAlpha = Math.max(0, 1 - t * 1.05);
            ctx.translate(b.x, b.y);
            ctx.scale(scale, scale);
            ctx.translate(-b.x, -b.y);
            b.draw();
            ctx.restore();
        }
    }

    STATE.balls.forEach(b => b.draw());

    // Cue stick & laser aim (Player or AI)
    const cue = getActiveCueBall();
    // Pool HUD badge (shows Lisas vs Rayadas & Ball-in-Hand prompt)
    if (isPoolMode()) {
        let hudText = '';
        if (STATE.gameMode === 'pool9') {
            const objNums = STATE.balls.filter(b => b.poolNum > 0).map(b => b.poolNum);
            const lowest = objNums.length ? Math.min(...objNums) : 9;
            hudText = `🎱 BOLA 9   |   Objetivo obligatorio: Bola #${lowest}   |   Gana quien emboque la #9`;
        } else {
            const pGrp = STATE.poolGroups && STATE.poolGroups.player;
            const aGrp = STATE.poolGroups && STATE.poolGroups.ai;
            const pTxt = pGrp ? (pGrp === 'solids' ? 'LISAS (1-7)' : 'RAYADAS (9-15)') : 'MESA ABIERTA';
            const aTxt = aGrp ? (aGrp === 'solids' ? 'LISAS (1-7)' : 'RAYADAS (9-15)') : 'MESA ABIERTA';
            hudText = `🎱 ${STATE.playerName}: ${pTxt}   |   ${STATE.aiName}: ${aTxt}`;
        }
        ctx.save();
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(18, 9, 4, 0.82)';
        const hudW = 410;
        const hudX = TABLE.OFFSET_X + (TABLE.WIDTH - hudW) / 2;
        const hudY = TABLE.OFFSET_Y - 26;
        ctx.fillRect(hudX, hudY, hudW, 20);
        ctx.strokeStyle = '#c9a14a';
        ctx.lineWidth = 1;
        ctx.strokeRect(hudX, hudY, hudW, 20);
        ctx.fillStyle = '#f5d27a';
        ctx.fillText(hudText, TABLE.OFFSET_X + TABLE.WIDTH / 2, hudY + 13);

        if (STATE.poolBallInHand && STATE.currentTurn === 'player' && cue && !isMoving()) {
            ctx.beginPath();
            ctx.arc(cue.x, cue.y, cue.r + 7, 0, Math.PI * 2);
            ctx.strokeStyle = '#7dff9b';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        if (STATE.poolGameOver) {
            const wName = STATE.poolWinner === 'player' ? STATE.playerName : STATE.aiName;
            const bw = 420;
            const bh = 62;
            const bx = TABLE.OFFSET_X + (TABLE.WIDTH - bw) / 2;
            const by = TABLE.OFFSET_Y + (TABLE.HEIGHT - bh) / 2;
            ctx.fillStyle = 'rgba(18, 9, 4, 0.90)';
            ctx.fillRect(bx, by, bw, bh);
            ctx.strokeStyle = '#f5d27a';
            ctx.lineWidth = 2;
            ctx.strokeRect(bx, by, bw, bh);
            ctx.fillStyle = '#f5d27a';
            ctx.font = 'bold 16px Inter, sans-serif';
            ctx.fillText(`🎱🏆 ¡GANÓ ${wName.toUpperCase()}!`, bx + bw / 2, by + 26);
            ctx.fillStyle = '#d8f5e5';
            ctx.font = '12px Inter, sans-serif';
            ctx.fillText(`Partida terminada (${STATE.gameMode === 'pool9' ? 'Bola 9' : 'Bola 8'}) — Presioná "Reiniciar" para jugar otra`, bx + bw / 2, by + 47);
        }
        ctx.restore();
    }

    const canShowPlayerCueMode =
        STATE.gameMode === 'carambola' ||
        STATE.gameMode === 'casin' ||
        (isPoolMode() && !STATE.poolBallInHand && !STATE.poolGameOver) ||
        STATE.gameMode === 'clases' ||
        (STATE.gameMode === 'trucos' && STATE.trickTryMode);
    if (STATE.waitingModeSelect) {
        // Draw two resting cue sticks ("tacos") on the table waiting for mode selection
        const drawRestingCue = (x1, y1, x2, y2, buttColor) => {
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.32)';
            ctx.beginPath(); ctx.moveTo(x1 + 5, y1 + 6); ctx.lineTo(x2 + 5, y2 + 6); ctx.stroke();
            ctx.lineWidth = 6; ctx.strokeStyle = buttColor;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 + ux * (len * 0.48), y1 + uy * (len * 0.48)); ctx.stroke();
            ctx.lineWidth = 4; ctx.strokeStyle = '#e3c69c';
            ctx.beginPath(); ctx.moveTo(x1 + ux * (len * 0.48), y1 + uy * (len * 0.48)); ctx.lineTo(x2 - ux * 8, y2 - uy * 8); ctx.stroke();
            ctx.lineWidth = 3.2; ctx.strokeStyle = '#ffffff';
            ctx.beginPath(); ctx.moveTo(x2 - ux * 8, y2 - uy * 8); ctx.lineTo(x2 - ux * 2, y2 - uy * 2); ctx.stroke();
            ctx.lineWidth = 3.2; ctx.strokeStyle = '#0066cc';
            ctx.beginPath(); ctx.moveTo(x2 - ux * 2, y2 - uy * 2); ctx.lineTo(x2, y2); ctx.stroke();
            ctx.restore();
        };
        const cx = TABLE.OFFSET_X + TABLE.WIDTH / 2;
        const cy = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;
        drawRestingCue(cx - 190, cy - 58, cx + 150, cy - 42, '#231107');
        drawRestingCue(cx + 190, cy + 58, cx - 150, cy + 42, '#4a1212');
        return;
    }

    const showPlayerCue = canShowPlayerCueMode && cue && !isMoving() && !STATE.shotInProgress && STATE.currentTurn === 'player' && !STATE.trickDemoRunning && !STATE.draggingBall;
    const showAICue = cue && !isMoving() && !STATE.shotInProgress && (STATE.currentTurn === 'ai' || STATE.trickDemoRunning) && STATE.aiCueVisible;

    if (showPlayerCue || showAICue) {
        const nx = Math.cos(STATE.aimAngle);
        const ny = Math.sin(STATE.aimAngle);

        if (showPlayerCue) {
            drawLaserAim(cue, nx, ny);
        } else if (showAICue && STATE.trickDemoRunning) {
            if (!drawMasseArcPreview(cue, nx, ny)) {
                drawLaserAim(cue, nx, ny);
            }
        }

        ctx.save();
        const elevDeg = (showPlayerCue || STATE.trickDemoRunning) ? (STATE.cueElevation || 0) : 0;
        const elevRad = (elevDeg * Math.PI) / 180;
        const cosE = Math.max(0.24, Math.cos(elevRad));
        const cueLen = 240 * cosE;
        const pullBack = showPlayerCue
            ? (24 + (STATE.isCharging ? STATE.power * 1.5 : 0)) * (0.45 + 0.55 * cosE)
            : 24 + STATE.aiCuePullBack;

        const sx = cue.x - nx * pullBack;
        const sy = cue.y - ny * pullBack;
        const ex = cue.x - nx * (pullBack + cueLen);
        const ey = cue.y - ny * (pullBack + cueLen);

        const shadowOff = 4 + Math.sin(elevRad) * 14;
        ctx.lineCap = 'round';
        ctx.lineWidth = 5.5; ctx.strokeStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.moveTo(sx - nx * 4 + 4, sy - ny * 4 + 4); ctx.lineTo(ex + shadowOff, ey + shadowOff); ctx.stroke();

        ctx.lineWidth = 5.5 + Math.sin(elevRad) * 2.5; ctx.strokeStyle = showPlayerCue ? '#231107' : '#4a1212';
        ctx.beginPath(); ctx.moveTo(sx - nx * (90 * cosE), sy - ny * (90 * cosE)); ctx.lineTo(ex, ey); ctx.stroke();

        ctx.lineWidth = 3.8; ctx.strokeStyle = '#e3c69c';
        ctx.beginPath(); ctx.moveTo(sx - nx * (8 * cosE), sy - ny * (8 * cosE)); ctx.lineTo(sx - nx * (140 * cosE), sy - ny * (140 * cosE)); ctx.stroke();

        ctx.lineWidth = 3.0; ctx.strokeStyle = '#ffffff';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - nx * 7, sy - ny * 7); ctx.stroke();

        ctx.lineWidth = 3.0;
        ctx.strokeStyle = showPlayerCue
            ? (STATE.spinY > 0.2 ? '#ff8c00' : (STATE.spinY < -0.2 ? '#00d4ff' : '#0066cc'))
            : '#0066cc';
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - nx * 2, sy - ny * 2); ctx.stroke();

        const showBadges = showPlayerCue || STATE.trickDemoRunning;
        if (showBadges && Math.abs(STATE.spinY) > 0.2) {
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.fillStyle = STATE.spinY > 0 ? '#ffb84d' : '#66e0ff';
            ctx.fillText(STATE.spinY > 0 ? '▲ ALTO' : '▼ BAJO', sx - nx * 36 + 8, sy - ny * 36 - 8);
        }
        if (showBadges && elevDeg > 4) {
            ctx.font = 'bold 10px Inter, sans-serif';
            ctx.fillStyle = elevDeg >= 55 ? '#ff8585' : '#f5d27a';
            ctx.fillText(`📐 ${elevDeg}° MASSÉ`, sx - nx * 24 + 8, sy - ny * 24 + 14);
        }
        if (STATE.trickDemoRunning && STATE.demoPowerPct > 0) {
            ctx.font = 'bold 11px Inter, sans-serif';
            ctx.fillStyle = '#7dff9b';
            ctx.fillText(`⚡ ${STATE.demoPowerPct}%`, sx - nx * 24 + 8, sy - ny * 24 + (elevDeg > 4 ? 28 : 14));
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


// Lightweight VCR frame history for Trucos & Clases (Pause / Play / Back / Forward)
STATE.vcrHistory = [];
STATE.vcrIndex = -1;
let _vcrFrameCounter = 0;

function captureVcrFrame() {
    if (STATE.gameMode !== 'trucos' && STATE.gameMode !== 'clases') return;
    const snap = {
        balls: STATE.balls.map(b => ({
            x: b.x, y: b.y, vx: b.vx, vy: b.vy,
            spinX: b.spinX || 0, spinY: b.spinY || 0, curve: b.curve || 0,
            masseEnergy: b.masseEnergy || 0, masseAx: b.masseAx || 0, masseAy: b.masseAy || 0
        })),
        pins: STATE.pins.map(p => ({
            x: p.x, y: p.y, standing: p.standing,
            fallAngle: p.fallAngle || 0, fallDirX: p.fallDirX || 0, fallDirY: p.fallDirY || 0
        })),
        shotInProgress: STATE.shotInProgress
    };
    if (STATE.vcrIndex >= 0 && STATE.vcrIndex < STATE.vcrHistory.length - 1) {
        STATE.vcrHistory.length = STATE.vcrIndex + 1;
    }
    STATE.vcrHistory.push(snap);
    if (STATE.vcrHistory.length > 220) STATE.vcrHistory.shift();
    STATE.vcrIndex = STATE.vcrHistory.length - 1;
}

function applyVcrFrame(idx) {
    const snap = STATE.vcrHistory[idx];
    if (!snap) return;
    STATE.vcrIndex = idx;
    snap.balls.forEach((sb, i) => {
        const b = STATE.balls[i];
        if (!b) return;
        b.x = sb.x; b.y = sb.y; b.vx = sb.vx; b.vy = sb.vy;
        b.spinX = sb.spinX; b.spinY = sb.spinY; b.curve = sb.curve;
        b.masseEnergy = sb.masseEnergy; b.masseAx = sb.masseAx; b.masseAy = sb.masseAy;
    });
    snap.pins.forEach((sp, i) => {
        const p = STATE.pins[i];
        if (!p) return;
        p.x = sp.x; p.y = sp.y; p.standing = sp.standing;
        p.fallAngle = sp.fallAngle; p.fallDirX = sp.fallDirX; p.fallDirY = sp.fallDirY;
    });
    STATE.shotInProgress = snap.shotInProgress;
}

window.vcrStepBack = function () {
    if (!STATE.vcrHistory.length) return;
    STATE.isPaused = true;
    const target = Math.max(0, (STATE.vcrIndex < 0 ? STATE.vcrHistory.length - 1 : STATE.vcrIndex) - 2);
    applyVcrFrame(target);
    setStatus(`⏮ VCR Atrás (${target + 1}/${STATE.vcrHistory.length}) — Pausado`);
};

window.vcrStepForward = function () {
    if (STATE.vcrHistory.length && STATE.vcrIndex >= 0 && STATE.vcrIndex < STATE.vcrHistory.length - 1) {
        STATE.isPaused = true;
        const target = Math.min(STATE.vcrHistory.length - 1, STATE.vcrIndex + 2);
        applyVcrFrame(target);
        setStatus(`⏭ VCR Adelante (${target + 1}/${STATE.vcrHistory.length}) — Pausado`);
        return;
    }
    if (STATE.isPaused && STATE.shotInProgress) {
        // Advance live physics by 1 crisp step (4 substeps) while staying paused
        const SUBSTEPS = 4;
        for (let s = 0; s < SUBSTEPS; s++) {
            STATE.balls.forEach(b => {
                b.update(SUBSTEPS);
                if (b.masseEnergy && b.masseEnergy > 0.01) {
                    const stepAcc = (b.masseEnergy * 0.017) / SUBSTEPS;
                    b.vx += b.masseAx * stepAcc;
                    b.vy += b.masseAy * stepAcc;
                    b.masseEnergy *= (b.hasCollidedThisTurn && b.hasCollidedThisTurn.size > 0) ? 0.94 : 0.991;
                    if (b.masseEnergy <= 0.01) b.masseEnergy = 0;
                }
            });
            resolveBallCollisions();
            checkPinCollisions();
            if (typeof checkPoolPockets === 'function') checkPoolPockets();
        }
        captureVcrFrame();
        setStatus(`⏭ VCR Paso a paso (${STATE.vcrIndex + 1}/${STATE.vcrHistory.length}) — Pausado`);
    }
};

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
            // 48 power units/sec — snappy, responsive cue pull-back consistent across all monitors
            STATE.power = Math.min(STATE.power + 48 * dt, STATE.maxPower);
            document.getElementById('power-fill').style.width = `${(STATE.power / STATE.maxPower) * 100}%`;
        }

        // Fixed-timestep physics accumulator: identical speed on 30 FPS laptops, 60 Hz, and 144 Hz monitors
        const SUBSTEPS = 4;
        const BASE_SUBSTEPS_PER_SEC = 72 * SUBSTEPS;
        const speed = STATE.motionSpeed || 1;

        substepAccumulator += dt * BASE_SUBSTEPS_PER_SEC * speed;
        const stepsThisFrame = Math.min(24, Math.floor(substepAccumulator));
        substepAccumulator -= stepsThisFrame;

        for (let s = 0; s < stepsThisFrame; s++) {
            let chicoBall = null;
            let chicoPrevVx = 0;
            let chicoPrevVy = 0;

            STATE.balls.forEach(b => {
                b.update(SUBSTEPS);
                // Real Massé spin-friction curve (goes forward, bends around balls, and hooks back at steep angles)
                if (b.masseEnergy && b.masseEnergy > 0.01) {
                    const stepAcc = (b.masseEnergy * 0.017) / SUBSTEPS;
                    b.vx += b.masseAx * stepAcc;
                    b.vy += b.masseAy * stepAcc;
                    b.masseEnergy *= (b.hasCollidedThisTurn && b.hasCollidedThisTurn.size > 0) ? 0.94 : 0.991;
                    if (b.masseEnergy <= 0.01) b.masseEnergy = 0;
                }
                // Natural two-stage rolling brake: brisk slowdown + smooth "dying roll" settle (no sudden snap)
                const v = Math.hypot(b.vx, b.vy);
                if (v > 0 && v < 1.6) {
                    let decel = v > 0.45 ? 0.0055 : 0.0026;
                    if (b.isChico) decel *= 0.85; // Lighter chico rolls slightly livelier
                    const newV = v - decel;
                    if (newV <= 0.035) {
                        b.vx = 0;
                        b.vy = 0;
                        b.spinX = 0;
                        b.spinY = 0;
                    } else {
                        const scale = newV / v;
                        b.vx *= scale;
                        b.vy *= scale;
                    }
                }
                if (b.isChico) {
                    chicoBall = b;
                    chicoPrevVx = b.vx;
                    chicoPrevVy = b.vy;
                }
            });
            resolveBallCollisions();
            // Lighter-mass impulse boost for "el chico" (smaller red ball shoots off faster on impact)
            if (chicoBall) {
                const dvx = chicoBall.vx - chicoPrevVx;
                const dvy = chicoBall.vy - chicoPrevVy;
                if (Math.hypot(dvx, dvy) > 0.01) {
                    chicoBall.vx = chicoPrevVx + dvx * 1.28;
                    chicoBall.vy = chicoPrevVy + dvy * 1.28;
                }
            }
            checkPinCollisions();
            if (typeof checkPoolPockets === 'function') checkPoolPockets();
        }

        if (STATE.shotInProgress && (STATE.gameMode === 'trucos' || STATE.gameMode === 'clases')) {
            _vcrFrameCounter++;
            if (_vcrFrameCounter % 2 === 0) captureVcrFrame();
        }

        if (STATE.shotInProgress && !isMoving()) {
            if (STATE.gameMode === 'trucos' || STATE.gameMode === 'clases') captureVcrFrame();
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
            <input type="range" min="10" max="100" step="1" value="${p.skill}"
                oninput="updatePlayerSkill(${idx}, this.value)">
            <span class="player-skill-val" id="skill-val-${idx}">${p.skill}%</span>
            <button type="button" class="btn-mode" style="padding:2px 6px;font-size:11px;margin-left:4px;" title="Cambiar nombre" onclick="renamePlayer(${idx})">✏️</button>
            <button type="button" class="btn-reset" style="padding:2px 6px;font-size:11px;margin-left:2px;" title="Eliminar jugador" onclick="deletePlayer(${idx})">🗑️</button>
        </div>
    `).join('');
}

function renamePlayer(idx) {
    const p = STATE.opponents[idx];
    if (!p) return;
    const newName = prompt('Nuevo nombre para el jugador:', p.name);
    if (!newName) return;
    const trimmed = newName.trim();
    if (!trimmed) return;
    if (STATE.opponents.some((other, i) => i !== idx && other.name.toLowerCase() === trimmed.toLowerCase())) {
        alert('Ya existe un jugador con ese nombre.');
        return;
    }
    const oldName = p.name;
    p.name = trimmed;
    if (STATE.playerName === oldName) {
        STATE.playerName = trimmed;
        savePlayerName();
    }
    if (STATE.aiName === oldName) {
        STATE.aiName = trimmed;
    }
    saveOpponents();
    renderPlayersList();
    populatePlayerSelect();
    populateOpponentSelect();
    updateUI();
}

function deletePlayer(idx) {
    if (STATE.opponents.length <= 2) {
        alert('Debe quedar al menos 2 jugadores en la lista.');
        return;
    }
    const p = STATE.opponents[idx];
    if (!p) return;
    if (!confirm(`¿Eliminar a "${p.name}" de la lista de jugadores?`)) return;
    const removedName = p.name;
    STATE.opponents.splice(idx, 1);
    if (STATE.playerName === removedName) {
        STATE.playerName = STATE.opponents[0].name;
        savePlayerName();
    }
    if (STATE.aiName === removedName) {
        const nextOpp = STATE.opponents.find(o => o.name !== STATE.playerName) || STATE.opponents[0];
        STATE.aiName = nextOpp.name;
    }
    saveOpponents();
    renderPlayersList();
    populatePlayerSelect();
    populateOpponentSelect();
    updateUI();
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
    setStatus('💾 Guardado pausado temporalmente para máxima fluidez.');
    return;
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
    setStatus('⏮ Repetición VCR pausada temporalmente para máxima fluidez.');
    return;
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