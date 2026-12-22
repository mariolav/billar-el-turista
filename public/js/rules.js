function getPlayerBallType() {
    if (STATE.gameMode === 'clases') return 'white';
    if (STATE.ballSet === 'traditional') {
        return STATE.playerBallColor === 'white_dotted' ? 'white_dotted' : 'white';
    }
    // Competition or Modern sets use White vs Yellow (Red is neutral)
    return STATE.playerBallColor === 'yellow' ? 'yellow' : 'white';
}

function getAIBallType() {
    if (STATE.gameMode === 'clases') return 'yellow';
    if (STATE.ballSet === 'traditional') {
        return getPlayerBallType() === 'white' ? 'white_dotted' : 'white';
    }
    return getPlayerBallType() === 'white' ? 'yellow' : 'white';
}

function getActiveCueBall() {
    if (!STATE.balls || STATE.balls.length === 0) return null;
    if (isPoolMode()) {
        return STATE.balls.find(b => b.type === 'cue') || STATE.balls[0];
    }

    const targetType = STATE.currentTurn === 'player'
        ? getPlayerBallType()
        : getAIBallType();

    let ball = STATE.balls.find(b => b.type === targetType);

    // Safe fallback so neither player nor AI can ever stall
    if (!ball) {
        ball = STATE.currentTurn === 'player'
            ? STATE.balls[0]
            : (STATE.balls[1] || STATE.balls[0]);
    }
    return ball;
}

function getOpponentBallType() {
    return STATE.currentTurn === 'player' ? getAIBallType() : getPlayerBallType();
}

function onBallCollisionCheck() {
	if (STATE.isInstantReplay) return;
    const activeCue = getActiveCueBall();
    if (!activeCue) return;

    // Carambola: cue ball hits the other 2 identical-size balls
    if (STATE.gameMode === 'carambola' && activeCue.hasCollidedThisTurn.size >= 2 && !STATE.scoredThisTurn) {
        STATE.scoredThisTurn = true;
        const shooter = STATE.currentTurn;
        const shooterName = shooter === 'player' ? STATE.playerName : STATE.aiName;
        STATE.scores[shooter] += 1;
        if (!STATE.carambolaStreak) STATE.carambolaStreak = { player: 0, ai: 0 };
        STATE.carambolaStreak[shooter] = (STATE.carambolaStreak[shooter] || 0) + 1;

        if (STATE.carambolaStreak[shooter] > 0 && STATE.carambolaStreak[shooter] % 3 === 0) {
            playPoolSound('applause', 1.0);
            setStatus(`👏 ¡APLAUSOS! ¡${shooterName} metió ${STATE.carambolaStreak[shooter]} carambolas seguidas!`);
        } else {
            const who = shooter === 'player' ? '¡CARAMBOLA!' : `¡${STATE.aiName} hizo carambola!`;
            setStatus(`${who} +1 punto`);
        }
        updateUI();
    }
}

function finishTurn() {
    STATE.shotInProgress = false;

    // If an instant VCR replay just finished, seamlessly restore the live match
    if (STATE.isInstantReplay && STATE.preReplaySnapshot) {
        const snap = STATE.preReplaySnapshot;
        STATE.isInstantReplay = false;
        STATE.preReplaySnapshot = null;
        STATE.balls = snap.balls.map(b => {
            const nb = new Ball(b.x, b.y, b.r, b.color, b.type, b.hasProDots);
            return nb;
        });
        STATE.pins = snap.pins.map(p => {
            const np = new Pin(p.x, p.y, p.isCenter);
            np.standing = p.standing;
            return np;
        });
        STATE.currentTurn = snap.currentTurn;
        STATE.trickTelestrator = null;
        setStatus('⏮ Repetición terminada. Volviendo a la partida...');
        updateUI();
        return;
    }
	// Clases mode: no scoring or AI turn, just let the player practice
    if (STATE.gameMode === 'clases') {
        setStatus('¡Buen tiro! Probá de nuevo o presioná Reiniciar para repetir la clase.');
        updateUI();
        return;
    }

    // Trucos (Championship Demo & Try It) mode
    if (STATE.gameMode === 'trucos') {
        const cue = getActiveCueBall();
        const hitCount = cue ? cue.hasCollidedThisTurn.size : 0;
        const fallen = STATE.pinsFallenThisTurn.length;
        const isSlalom = STATE.currentTrick === 'casin_slalom';
        const success = isSlalom
            ? (cue && cue.hasCollidedThisTurn.has('yellow') && fallen >= 1 && !STATE.cueHitPinFoul)
            : (hitCount >= 2 && !STATE.cueHitPinFoul);

        if (STATE.trickDemoRunning) {
            STATE.trickDemoRunning = false;
            if (success) {
                playPoolSound('applause', 0.9);
            }
            setStatus('🏆 ¡Exhibición completa! Ahora te toca a vos: presioná "🎯 Intentarlo" para probar.');
        } else {
            if (success) {
                playPoolSound('applause', 1.0);
                setStatus('🏆 ¡IMPRESIONANTE! ¡Lo lograste como un campeón! Presioná "🎯 Intentarlo" o elegí otro truco.');
            } else if (STATE.cueHitPinFoul) {
                setStatus('¡Tocaste un palito con tu bola! Presioná "🎯 Intentarlo" para volver a probar.');
            } else {
                setStatus('¡Casi! Presioná "🎯 Intentarlo" para reacomodar las bolas o "▶ Ver Demo" para ver el truco.');
            }
        }
        updateUI();
        return;
    }

    const shooter = STATE.currentTurn;
    const otherTurn = shooter === 'player' ? 'ai' : 'player';
    const shooterName = shooter === 'player' ? STATE.playerName : STATE.aiName;
    const oppName = otherTurn === 'player' ? STATE.playerName : STATE.aiName;

    const cue = getActiveCueBall();
    let keepTurn = false;

 

	if (STATE.gameMode === 'pool') {
        // --- 8-BALL POOL (BOLA 8) SCORING & RULES ---
        const pocketed = Array.isArray(STATE.poolPocketedThisTurn) ? STATE.poolPocketedThisTurn : [];
        const scratched = pocketed.some(p => p.isCue);
        const eightPocketed = pocketed.some(p => p.isEight);
        const solidsIn = pocketed.filter(p => p.type === 'solid');
        const stripesIn = pocketed.filter(p => p.type === 'stripe');

        const remainingOf = (grp) => {
            const t = grp === 'solids' ? 'solid' : 'stripe';
            return STATE.balls.filter(b => b.type === t).length;
        };

        const myGroupBefore = STATE.poolGroups[shooter];
        const hadClearedGroup = myGroupBefore && remainingOf(myGroupBefore) === 0;

        // Helper to respawn cue ball on scratch
        const respawnCueBall = () => {
            const playX = TABLE.OFFSET_X + TABLE.RAIL;
            const midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;
            const r = TABLE.BALL_RADIUS;
            let cx = playX + TABLE.PLAY_W * 0.25;
            let cy = midY;
            // Nudge if overlapping another ball
            for (let tries = 0; tries < 25; tries++) {
                const overlap = STATE.balls.some(b => Math.hypot(b.x - cx, b.y - cy) < b.r + r + 3);
                if (!overlap) break;
                cy += (tries % 2 === 0 ? 1 : -1) * 18;
            }
            STATE.balls.unshift(new Ball(cx, cy, r, 'white', 'cue', false, 0));
        };

        // 1. Check 8-Ball pocketed -> Immediate Win or Loss
        if (eightPocketed) {
            STATE.poolGameOver = true;
            const won = hadClearedGroup && !scratched;
            const winner = won ? shooter : otherTurn;
            const winnerName = winner === 'player' ? STATE.playerName : STATE.aiName;
            STATE.poolWinner = winner;
            STATE.scores[winner] = 8;
            if (scratched) respawnCueBall();
            playPoolSound('applause', 1.0);
            setStatus(won
                ? `🎱🏆 ¡${winnerName} embocó la BOLA 8 y GANÓ la partida de Pool! (Presioná Reiniciar)`
                : `🎱💥 ¡Falta en la Bola 8! Ganó ${winnerName}. (Presioná Reiniciar)`);
            updateUI();
            return;
        }

        // 2. Check fouls (scratch, missed all balls, or hit wrong group first)
        let foul = false;
        let foulReason = '';
        if (scratched) {
            foul = true;
            foulReason = 'Bola blanca al hoyo (Scratch)';
            respawnCueBall();
        } else if (!STATE.firstBallHit) {
            foul = true;
            foulReason = 'No tocó ninguna bola';
        } else if (myGroupBefore) {
            const targetType = hadClearedGroup ? 'eight' : (myGroupBefore === 'solids' ? 'solid' : 'stripe');
            if (STATE.firstBallHit !== targetType) {
                foul = true;
                foulReason = hadClearedGroup ? 'Debía tocar la Bola 8 primero' : `Debía tocar ${myGroupBefore === 'solids' ? 'Lisas' : 'Rayadas'} primero`;
            }
        }

        // 3. Assign groups if table is open and a legal object ball was pocketed
        if (!foul && !STATE.poolGroups.player) {
            if (solidsIn.length > 0 && stripesIn.length === 0) {
                STATE.poolGroups[shooter] = 'solids';
                STATE.poolGroups[otherTurn] = 'stripes';
            } else if (stripesIn.length > 0 && solidsIn.length === 0) {
                STATE.poolGroups[shooter] = 'stripes';
                STATE.poolGroups[otherTurn] = 'solids';
            } else if (solidsIn.length > 0 && stripesIn.length > 0) {
                const firstObj = pocketed.find(p => p.type === 'solid' || p.type === 'stripe');
                const g = firstObj && firstObj.type === 'solid' ? 'solids' : 'stripes';
                STATE.poolGroups[shooter] = g;
                STATE.poolGroups[otherTurn] = g === 'solids' ? 'stripes' : 'solids';
            }
        }

        // Update scoreboards to show pocketed count (0..7) for each player
        if (STATE.poolGroups.player) {
            STATE.scores.player = 7 - remainingOf(STATE.poolGroups.player);
            STATE.scores.ai = 7 - remainingOf(STATE.poolGroups.ai);
        }

        const myGroupNow = STATE.poolGroups[shooter];
        const pocketedOwn = myGroupNow
            ? (myGroupNow === 'solids' ? solidsIn.length > 0 : stripesIn.length > 0)
            : (solidsIn.length > 0 || stripesIn.length > 0);

        if (foul) {
            keepTurn = false;
            STATE.poolBallInHand = true;
            setStatus(`⚠️ Falta de ${shooterName} (${foulReason}). ¡Bola en mano para ${oppName}!`);
        } else if (pocketedOwn) {
            keepTurn = true;
            STATE.poolBallInHand = false;
            const grpLabel = myGroupNow ? (myGroupNow === 'solids' ? 'Lisas (1-7)' : 'Rayadas (9-15)') : 'Mesa abierta';
            setStatus(`🎱 ¡Buena ${shooterName}! (${grpLabel}) — Sigue tirando.`);
        } else {
            keepTurn = false;
            STATE.poolBallInHand = false;
            setStatus(`${shooterName} no embocó. Turno de ${oppName}.`);
        }

        STATE.poolPocketedThisTurn = [];
    } else if (STATE.gameMode === 'pool9') {
        // --- 9-BALL POOL (BOLA 9) SCORING & RULES ---
        const pocketed = Array.isArray(STATE.poolPocketedThisTurn) ? STATE.poolPocketedThisTurn : [];
        const scratched = pocketed.some(p => p.isCue);
        const objPocketed = pocketed.filter(p => !p.isCue);
        const ninePocketed = objPocketed.some(p => p.num === 9);

        // Lowest numbered ball that was on the table BEFORE this shot
        const allNumsBefore = [
            ...STATE.balls.filter(b => b.poolNum > 0).map(b => b.poolNum),
            ...objPocketed.map(p => p.num).filter(n => n > 0)
        ];
        const lowestBefore = allNumsBefore.length ? Math.min(...allNumsBefore) : 9;

        const respawnBallAt = (targetX, targetY, type, poolNum) => {
            const pr = Math.max(10.5, TABLE.BALL_RADIUS - 0.5);
            let cx = targetX;
            let cy = targetY;
            for (let tries = 0; tries < 25; tries++) {
                const overlap = STATE.balls.some(b => Math.hypot(b.x - cx, b.y - cy) < b.r + pr + 3);
                if (!overlap) break;
                cy += (tries % 2 === 0 ? 1 : -1) * 18;
            }
            const nb = new Ball(cx, cy, pr, 'white', type, false, poolNum);
            if (type === 'cue') STATE.balls.unshift(nb);
            else STATE.balls.push(nb);
        };

        const playX = TABLE.OFFSET_X + TABLE.RAIL;
        const midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;

        // Check fouls: scratch, missed all balls, or failed to hit lowest-numbered ball first
        let foul = false;
        let foulReason = '';
        if (scratched) {
            foul = true;
            foulReason = 'Bola blanca al hoyo (Scratch)';
            respawnBallAt(playX + TABLE.PLAY_W * 0.25, midY, 'cue', 0);
        } else if (!STATE.firstBallHit) {
            foul = true;
            foulReason = 'No tocó ninguna bola';
        } else if (STATE.firstBallHitNum !== lowestBefore) {
            foul = true;
            foulReason = `Debía tocar primero la Bola #${lowestBefore}`;
        }

        // If 9-Ball was pocketed
        if (ninePocketed) {
            if (!foul) {
                STATE.poolGameOver = true;
                STATE.poolWinner = shooter;
                STATE.scores[shooter] = 9;
                playPoolSound('applause', 1.0);
                setStatus(`🎱🏆 ¡${shooterName} embocó la BOLA 9 legalmente y GANÓ! (Presioná Reiniciar)`);
                STATE.poolPocketedThisTurn = [];
                updateUI();
                return;
            } else {
                // On a foul, the 9-Ball is re-spotted on the foot spot
                respawnBallAt(playX + TABLE.PLAY_W * 0.72, midY, 'nine', 9);
                foulReason += ' — Bola 9 repuesta';
            }
        }

        if (!foul && objPocketed.length > 0) {
            STATE.scores[shooter] = (STATE.scores[shooter] || 0) + objPocketed.length;
        }

        const nextNums = STATE.balls.filter(b => b.poolNum > 0).map(b => b.poolNum);
        const nextLowest = nextNums.length ? Math.min(...nextNums) : 9;

        if (foul) {
            keepTurn = false;
            STATE.poolBallInHand = true;
            setStatus(`⚠️ Falta de ${shooterName} (${foulReason}). ¡Bola en mano para ${oppName} (objetivo #${nextLowest})!`);
        } else if (objPocketed.length > 0) {
            keepTurn = true;
            STATE.poolBallInHand = false;
            setStatus(`🎱 ¡Buena ${shooterName}! Sigue tirando (objetivo: Bola #${nextLowest}).`);
        } else {
            keepTurn = false;
            STATE.poolBallInHand = false;
            setStatus(`${shooterName} no embocó. Turno de ${oppName} (objetivo: Bola #${nextLowest}).`);
        }

        STATE.poolPocketedThisTurn = [];
    } else if (STATE.gameMode === 'carambola') {
        // --- CARAMBOLA SCORING BLOCK ---
        const hitCount = cue ? cue.hasCollidedThisTurn.size : 0;

        if (hitCount >= 2 || STATE.scoredThisTurn) {
            if (!STATE.carambolaStreak) STATE.carambolaStreak = { player: 0, ai: 0 };

            // Only award point + streak if onBallCollisionCheck() didn't already do it mid-shot
            if (!STATE.scoredThisTurn) {
                STATE.scores[shooter] += 1;
                STATE.carambolaStreak[shooter] = (STATE.carambolaStreak[shooter] || 0) + 1;
                STATE.scoredThisTurn = true;

                if (STATE.carambolaStreak[shooter] > 0 && STATE.carambolaStreak[shooter] % 3 === 0) {
                    playPoolSound('applause', 1.0);
                }
            }

            keepTurn = true;
            const streak = STATE.carambolaStreak[shooter];
            if (streak > 0 && streak % 3 === 0) {
                setStatus(`👏 ¡APLAUSOS! ¡${shooterName} metió ${streak} carambolas seguidas! Sigue tirando.`);
            } else {
                setStatus(`¡Carambola de ${shooterName}! (${streak} seguidas) Sigue tirando.`);
            }
        } else {
            // Missed -> reset streak and pass turn
            if (!STATE.carambolaStreak) STATE.carambolaStreak = { player: 0, ai: 0 };
            STATE.carambolaStreak[shooter] = 0;
            keepTurn = false;
            setStatus(`${shooterName} no hizo carambola. Turno de ${oppName}.`);
        }
		} else {
        // --- CASÍN (5 QUILLAS) SCORING BLOCK ---
        const oppBallType = shooter === 'player' ? getAIBallType() : getPlayerBallType();
        const hitOppFirst = STATE.firstBallHit === oppBallType;
        const fallen = STATE.pinsFallenThisTurn;

        // Calculate pin points (center alone = 8, center + sides = 4 + 2 each, sides = 2 each)
        let pinPts = 0;
        if (fallen.length > 0) {
            const centerFallen = fallen.some(p => p.isCenter);
            const sidesFallen = fallen.filter(p => !p.isCenter).length;
            pinPts = (centerFallen && sidesFallen === 0)
                ? 8
                : (centerFallen ? 4 : 0) + sidesFallen * 2;
        }

        if (STATE.cueHitPinFoul || !hitOppFirst) {
            // Foul: points go to the opponent (minimum 2 pts)
            const foulPts = Math.max(2, pinPts);
            STATE.scores[otherTurn] += foulPts;
            setStatus(`¡Falta de ${shooterName}! +${foulPts} pts para ${oppName}.`);
        } else {
            // Valid shot: pin points + 4 pts if cue ball also hit the red ball
            const hitRed = cue && cue.hasCollidedThisTurn.has('red');
            const totalPts = pinPts + (hitRed ? 4 : 0);
            STATE.scores[shooter] += totalPts;

			if (totalPts >= 2) {
                playPoolSound('applause', 1.0);
                setStatus(`👏 ¡APLAUSOS! ¡${shooterName} sumó +${totalPts} pts!`);
            } else {
                setStatus(`Tiro válido de ${shooterName} (sin puntos). Turno de ${oppName}.`);
            }

        }

        // Stand all fallen pins back up for the next shot
        STATE.pins.forEach(p => { p.standing = true; });
        keepTurn = false; // In Casín, players always alternate turns
    }

    if (!keepTurn) {
        STATE.currentTurn = otherTurn;
    }

    // Reset Efecto (Golpe) back to center when it becomes your turn
    if (STATE.currentTurn === 'player') {
        resetSpin();
    }

    updateUI();

    if (STATE.currentTurn === 'ai') {
        setTimeout(() => triggerAITurn(), 600);
    }
}

// Helper: distance from point (px, py) to line segment (x1, y1)-(x2, y2)
function pointToSegmentDist(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function isSegmentClearOfPins(x1, y1, x2, y2, clearance) {
    return STATE.pins.every(pin =>
        !pin.standing || pointToSegmentDist(pin.x, pin.y, x1, y1, x2, y2) > clearance
    );
}

// Find a clean direct or 1-cushion bank shot around the pins for Casín AI
function findCasinAIShot(cue, target) {
    const clearance = cue.r + 10;

    // 1. Try direct shot if clear of pins
    if (isSegmentClearOfPins(cue.x, cue.y, target.x, target.y, clearance)) {
        return {
            angle: Math.atan2(target.y - cue.y, target.x - cue.x),
            power: 14 + Math.random() * 7,
            isBank: false
        };
    }

    // 2. Direct path is blocked by pins -> evaluate 1-cushion bank shots (Top, Bottom, Left, Right)
    const left = TABLE.OFFSET_X + TABLE.RAIL + cue.r;
    const right = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - cue.r;
    const top = TABLE.OFFSET_Y + TABLE.RAIL + cue.r;
    const bottom = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - cue.r;

    const mirrors = [
        { mx: target.x, my: 2 * top - target.y, axis: 'y', wall: top },
        { mx: target.x, my: 2 * bottom - target.y, axis: 'y', wall: bottom },
        { mx: 2 * left - target.x, my: target.y, axis: 'x', wall: left },
        { mx: 2 * right - target.x, my: target.y, axis: 'x', wall: right }
    ];

    let bestShot = null;
    let bestDist = Infinity;

    for (const m of mirrors) {
        const dx = m.mx - cue.x;
        const dy = m.my - cue.y;
        const t = m.axis === 'y' ? (m.wall - cue.y) / dy : (m.wall - cue.x) / dx;
        if (t <= 0 || t >= 1) continue;

        const bx = cue.x + dx * t;
        const by = cue.y + dy * t;

        const clear1 = isSegmentClearOfPins(cue.x, cue.y, bx, by, clearance);
        const clear2 = isSegmentClearOfPins(bx, by, target.x, target.y, clearance);

        if (clear1 && clear2) {
            const totalDist = Math.hypot(dx, dy);
            if (totalDist < bestDist) {
                bestDist = totalDist;
                bestShot = {
                    angle: Math.atan2(dy, dx),
                    power: Math.min(26, 15 + totalDist / 45),
                    isBank: true
                };
            }
        }
    }

    if (bestShot) return bestShot;

    // Fallback if completely trapped
    return {
        angle: Math.atan2(target.y - cue.y, target.x - cue.x),
        power: 16,
        isBank: false
    };
}

function getCurrentOpponentSkill() {
    const list = STATE.opponents || [];
    const found = list.find(p => p.name === STATE.aiName);
    const val = found ? Number(found.skill) : 70;
    return Number.isFinite(val) ? Math.max(10, Math.min(100, val)) : 70;
}

function findBestAIShot(cue, skill) {
    const candidates = [];
    const otherBalls = STATE.balls.filter(b => b !== cue);

    if (isPoolMode()) {
        const pockets = typeof getPoolPockets === 'function' ? getPoolPockets() : [];
        let targets = [];
        if (STATE.gameMode === 'pool9') {
            const numbered = otherBalls.filter(b => b.poolNum > 0);
            if (numbered.length) {
                const minNum = Math.min(...numbered.map(b => b.poolNum));
                targets = numbered.filter(b => b.poolNum === minNum);
            }
        } else {
            const aiGroup = STATE.poolGroups && STATE.poolGroups.ai;
            if (aiGroup) {
                const tType = aiGroup === 'solids' ? 'solid' : 'stripe';
                targets = otherBalls.filter(b => b.type === tType);
                if (targets.length === 0) targets = otherBalls.filter(b => b.type === 'eight');
            } else {
                targets = otherBalls.filter(b => b.type === 'solid' || b.type === 'stripe');
            }
        }
        if (targets.length === 0) targets = otherBalls;

        let bestPoolShot = null;
        let bestPoolScore = -1e9;

        for (const t of targets) {
            for (const p of pockets) {
                const toPktX = p.x - t.x;
                const toPktY = p.y - t.y;
                const distTP = Math.hypot(toPktX, toPktY) || 1;
                const ux = toPktX / distTP;
                const uy = toPktY / distTP;

                // Ghost ball position behind target ball opposite the pocket
                const gx = t.x - ux * (cue.r + t.r);
                const gy = t.y - uy * (cue.r + t.r);
                const toGhostX = gx - cue.x;
                const toGhostY = gy - cue.y;
                const distCG = Math.hypot(toGhostX, toGhostY) || 1;
                const gnx = toGhostX / distCG;
                const gny = toGhostY / distCG;

                // Cut angle alignment (1 = straight in, 0 = 90 deg impossible)
                const align = gnx * ux + gny * uy;
                if (align < 0.25) continue;

                // Check if another ball blocks cue->ghost or target->pocket
                const blocked = otherBalls.some(ob => {
                    if (ob === t) return false;
                    return pointToSegmentDist(ob.x, ob.y, cue.x, cue.y, gx, gy) < (cue.r + ob.r + 2) ||
                           pointToSegmentDist(ob.x, ob.y, t.x, t.y, p.x, p.y) < (t.r + ob.r + 2);
                });

                const score = align * 120 - distCG * 0.08 - distTP * 0.12 - (blocked ? 150 : 0);
                if (score > bestPoolScore) {
                    bestPoolScore = score;
                    const idealForce = Math.max(8, Math.min(20, 7 + (distCG + distTP) / 48));
                    bestPoolShot = { angle: Math.atan2(toGhostY, toGhostX), force: idealForce, sx: 0, sy: 0 };
                }
            }
        }

        if (bestPoolShot) return bestPoolShot;
        const fb = targets[0];
        return {
            angle: fb ? Math.atan2(fb.y - cue.y, fb.x - cue.x) : 0,
            force: 14,
            sx: 0,
            sy: 0
        };
    } else if (STATE.gameMode === 'carambola') {
        // 1. Fine cut-angle sweep around both object balls (direct + follow/draw + side English)
        for (const t of otherBalls) {
            const baseAngle = Math.atan2(t.y - cue.y, t.x - cue.x);
            const dist = Math.hypot(t.x - cue.x, t.y - cue.y);
            const maxCut = Math.min(0.45, Math.atan2(cue.r * 2.1, Math.max(20, dist)));

            for (let offset = -maxCut; offset <= maxCut; offset += 0.018) {
                candidates.push({ angle: baseAngle + offset, force: 13.5, sx: 0, sy: 0 });
                candidates.push({ angle: baseAngle + offset, force: 17.5, sx: 0, sy: 0.65 });
                candidates.push({ angle: baseAngle + offset, force: 16.0, sx: 0, sy: -0.75 });
                if (skill >= 0.75) {
                    candidates.push({ angle: baseAngle + offset, force: 18.0, sx: 0.75, sy: 0.25 });
                    candidates.push({ angle: baseAngle + offset, force: 18.0, sx: -0.75, sy: 0.25 });
                }
            }
        }

        // 2. Also test 1-cushion bank shots in case direct cuts don't connect
        const left = TABLE.OFFSET_X + TABLE.RAIL + cue.r;
        const right = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - cue.r;
        const top = TABLE.OFFSET_Y + TABLE.RAIL + cue.r;
        const bottom = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - cue.r;

        for (const t of otherBalls) {
            const mirrors = [
                { mx: t.x, my: 2 * top - t.y },
                { mx: t.x, my: 2 * bottom - t.y },
                { mx: 2 * left - t.x, my: t.y },
                { mx: 2 * right - t.x, my: t.y }
            ];
            for (const m of mirrors) {
                const bankAng = Math.atan2(m.my - cue.y, m.mx - cue.x);
                for (let off = -0.06; off <= 0.06; off += 0.03) {
                    candidates.push({ angle: bankAng + off, force: 17.5, sx: 0, sy: 0 });
                }
            }
        }
    } else {
        // Casín: fine cuts on opponent's ball + bank shots to score pins & red ball without fouling
        const target = STATE.balls.find(b => b.type === getPlayerBallType() && b !== cue) || otherBalls[0];
        const baseAngle = Math.atan2(target.y - cue.y, target.x - cue.x);
        const dist = Math.hypot(target.x - cue.x, target.y - cue.y);
        const maxCut = Math.min(0.42, Math.atan2(cue.r * 2.05, Math.max(20, dist)));

        for (let offset = -maxCut; offset <= maxCut; offset += 0.016) {
            candidates.push({ angle: baseAngle + offset, force: 14.0, sx: 0, sy: 0 });
            candidates.push({ angle: baseAngle + offset, force: 18.0, sx: 0, sy: -0.55 });
            candidates.push({ angle: baseAngle + offset, force: 16.5, sx: 0, sy: 0.55 });
        }

        const bank = findCasinAIShot(cue, target);
        if (bank.isBank) {
            for (let offset = -0.05; offset <= 0.05; offset += 0.025) {
                candidates.push({ angle: bank.angle + offset, force: 16.5, sx: 0, sy: 0 });
            }
        }
    }

    let best = candidates[0] || { angle: 0, force: 13, sx: 0, sy: 0 };
    let bestScore = -999;

    for (const c of candidates) {
        const sc = evaluateAIShot(cue, c.angle, c.force, c.sx || 0, c.sy || 0);
        if (sc > bestScore) {
            bestScore = sc;
            best = c;
            // In Carambola, stop early once a clean carambola is locked in
            if (STATE.gameMode === 'carambola' && sc >= 850) break;
        }
    }

    return best;
}

function triggerAITurn() {
    if (STATE.aiThinking || STATE.currentTurn !== 'ai' || STATE.poolGameOver) return;
    if (isPoolMode() && STATE.poolBallInHand) {
        STATE.poolBallInHand = false;
    }
    STATE.aiThinking = true;

    const skillPct = getCurrentOpponentSkill();
    const skill = skillPct / 100;
    setStatus(`${STATE.aiName} (${skillPct}%) está midiendo el tiro...`);

    const cue = getActiveCueBall();
    if (!cue) { STATE.aiThinking = false; return; }

    const best = findBestAIShot(cue, skill);

    // At 100% skill, zero aiming error; scales smoothly down to 10%
//    const maxAngleError = Math.pow(1 - skill, 1.4) * 0.22;
//    const targetAngle = best.angle + (Math.random() - 0.5) * 2 * maxAngleError;
//    const aiForce = Math.max(4, Math.min(22, best.force + (Math.random() - 0.5) * (1 - skill) * 6));
// More realistic human aiming error (100% = pro, 75% = good bar player, 50% = casual)
    // const maxAngleError = (1 - skill) * 0.28 + 0.015;
    // const targetAngle = best.angle + (Math.random() - 0.5) * 2 * maxAngleError;
    // const aiForce = Math.max(4, Math.min(22, best.force + (Math.random() - 0.5) * (1 - skill) * 8));
// At 100% skill: ZERO aiming or power error (unbeatable pro). Lower % scales smoothly.
    const maxAngleError = skill >= 1 ? 0 : Math.pow(1 - skill, 1.3) * 0.24;
    const targetAngle = best.angle + (Math.random() - 0.5) * 2 * maxAngleError;
    const forceError = skill >= 1 ? 0 : (Math.random() - 0.5) * (1 - skill) * 6;
    const aiForce = Math.max(4, Math.min(22, best.force + forceError));

    const aiSpinX = best.sx || 0;
    const aiSpinY = best.sy || 0;

    // Show the opponent's spin in the Efecto (Golpe) widget
    STATE.spinX = aiSpinX;
    STATE.spinY = aiSpinY;
    updateSpinUI();

    // Convert force back to power bar scale for pullback animation
    const visualPower = Math.min(STATE.maxPower, (aiForce / 24) * STATE.maxPower);

    STATE.aiCueVisible = true;
    STATE.aiCuePullBack = 0;
    STATE.aimAngle = targetAngle - 0.25;

    let step = 0;
    const animInterval = setInterval(() => {
        if (STATE.currentTurn !== 'ai') {
            clearInterval(animInterval);
            STATE.aiCueVisible = false;
            STATE.aiThinking = false;
            return;
        }
        step++;
        if (step <= 18) {
            STATE.aimAngle += (targetAngle - STATE.aimAngle) * 0.22;
        } else if (step <= 34) {
            STATE.aiCuePullBack = ((step - 18) / 16) * (visualPower * 1.5);
        } else if (step <= 38) {
            STATE.aiCuePullBack *= 0.25;
        } else {
            clearInterval(animInterval);
            STATE.aiCueVisible = false;
            STATE.aiCuePullBack = 0;
            STATE.aiThinking = false;
            executeShotForce(aiForce, targetAngle, aiSpinX, aiSpinY);
        }
    }, 30);
}