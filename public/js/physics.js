function isMoving() {
    return STATE.balls.some(b => Math.abs(b.vx) > 0.08 || Math.abs(b.vy) > 0.08);
}

function resolveBallCollisions() {
    const activeCue = getActiveCueBall();
    const balls = STATE.balls;

    for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) {
            const b1 = balls[i];
            const b2 = balls[j];

            const dx = b2.x - b1.x;
            const dy = b2.y - b1.y;
            const dist = Math.hypot(dx, dy);
            const minDist = b1.r + b2.r;

            if (dist < minDist && dist > 0) {
                const overlap = minDist - dist;
                const nx = dx / dist;
                const ny = dy / dist;

                b1.x -= nx * overlap * 0.5;
                b1.y -= ny * overlap * 0.5;
                b2.x += nx * overlap * 0.5;
                b2.y += ny * overlap * 0.5;

                // Capture cue ball's incoming velocity BEFORE elastic impulse (for Follow/Draw)
                const cueBall = (b1 === activeCue) ? b1 : (b2 === activeCue ? b2 : null);
                let inSpeed = 0, inX = 0, inY = 0;
                if (cueBall && !cueBall.spinAppliedOnHit) {
                    inSpeed = Math.hypot(cueBall.vx, cueBall.vy);
                    if (inSpeed > 0.2) {
                        inX = cueBall.vx / inSpeed;
                        inY = cueBall.vy / inSpeed;
                    }
                }

                // Mass ratio (bochín is lighter than full-size balls)
                const m1 = b1.r * b1.r;
                const m2 = b2.r * b2.r;
                const kx = b1.vx - b2.vx;
                const ky = b1.vy - b2.vy;
                const dot = nx * kx + ny * ky;

                if (dot > 0) {
                    const p = (2 * dot) / (m1 + m2);
                    b1.vx -= p * m2 * nx;
                    b1.vy -= p * m2 * ny;
                    b2.vx += p * m1 * nx;
                    b2.vy += p * m1 * ny;
                }

                // Apply Follow (Corrido) or Draw (Retroceso) along incoming trajectory
                if (cueBall && !cueBall.spinAppliedOnHit && inSpeed > 0.5 && Math.abs(cueBall.spinY) > 0.08) {
                    cueBall.spinAppliedOnHit = true;
                    const effectStrength = inSpeed * 0.58 * cueBall.spinY;
                    cueBall.vx += inX * effectStrength;
                    cueBall.vy += inY * effectStrength;
                    cueBall.spinY = 0;
                }
                if (cueBall) cueBall.curve *= 0.15;

                //playHitSound(0.65, 175 + Math.random() * 30);
				playPoolSound('ball', Math.abs(dot) / 10);

                // Track first contact & collisions for rules
                b1.hasCollidedThisTurn.add(b2.type);
                b2.hasCollidedThisTurn.add(b1.type);

                if (cueBall && !STATE.firstBallHit) {
                    const hitOther = (cueBall === b1) ? b2 : b1;
                    STATE.firstBallHit = hitOther.type;
                    STATE.firstBallHitNum = hitOther.poolNum || null;
                }

                onBallCollisionCheck();
            }
        }
    }
}

function checkPinCollisions() {
    if (STATE.gameMode !== 'casin' && STATE.gameMode !== 'trucos') return;
    const activeCue = getActiveCueBall();

    STATE.balls.forEach(ball => {
        STATE.pins.forEach(pin => {
            if (pin.standing) {
                const d = Math.hypot(ball.x - pin.x, ball.y - pin.y);
                if (d < ball.r + pin.r) {
                    pin.standing = false;
					pin.standing = false;
                    pin.fallAngle = Math.atan2(pin.y - ball.y, pin.x - ball.x);
                    STATE.pinsFallenThisTurn.push(pin);

                    // Casín rule: knocking a pin with YOUR OWN cue ball is a foul!
                    if (ball === activeCue) {
                        STATE.cueHitPinFoul = true;
                    }

					playPoolSound('pin', 0.8);
                    updateUI();
                }
            }
        });
    });
}

// Precision laser raycast: stops on ball contact, reflects briefly on cushion
function castLaserRay(ox, oy, dx, dy, cueBall, maxDist) {
    let tMin = maxDist;
    let hitType = 'none';
    let hitSide = '';
    let hitBall = null;

    const { left, right, top, bottom } = getPlayBounds(cueBall.r);

    if (dx > 0.0001) {
        const t = (right - ox) / dx;
        if (t > 0.1 && t < tMin) { tMin = t; hitType = 'wall'; hitSide = 'R'; }
    } else if (dx < -0.0001) {
        const t = (left - ox) / dx;
        if (t > 0.1 && t < tMin) { tMin = t; hitType = 'wall'; hitSide = 'L'; }
    }
    if (dy > 0.0001) {
        const t = (bottom - oy) / dy;
        if (t > 0.1 && t < tMin) { tMin = t; hitType = 'wall'; hitSide = 'B'; }
    } else if (dy < -0.0001) {
        const t = (top - oy) / dy;
        if (t > 0.1 && t < tMin) { tMin = t; hitType = 'wall'; hitSide = 'T'; }
    }

    for (const b of STATE.balls) {
        if (b === cueBall) continue;
        const fx = ox - b.x;
        const fy = oy - b.y;
        const R = cueBall.r + b.r;
        const bCoef = 2 * (fx * dx + fy * dy);
        const cCoef = (fx * fx + fy * fy) - R * R;
        const disc = bCoef * bCoef - 4 * cCoef;
        if (disc >= 0) {
            const t = (-bCoef - Math.sqrt(disc)) / 2;
            if (t > 0.1 && t < tMin) {
                tMin = t;
                hitType = 'ball';
                hitBall = b;
            }
        }
    }

    return { x: ox + dx * tMin, y: oy + dy * tMin, hitType, hitSide, hitBall };
}
// Virtual physics preview for "Ayuda a chambón" (includes Follow, Draw, and Cushion English)
function simulateChambonTrajectory(cueBall, angle, sx, sy, steps = 160, overrideForce = null, curve = 0) {
    const force = overrideForce !== null
        ? overrideForce
        : (STATE.isCharging ? powerToForce(Math.max(STATE.power, 1)) : 11.5);

    const simBalls = STATE.balls.map(b => ({
        x: b.x,
        y: b.y,
        vx: b === cueBall ? Math.cos(angle) * force : 0,
        vy: b === cueBall ? Math.sin(angle) * force : 0,
        r: b.r,
        color: b.color,
        isCue: b === cueBall,
        spinX: b === cueBall ? sx : 0,
        spinY: b === cueBall ? sy : 0,
        curve: 0,
        spinAppliedOnHit: false,
        path: [{ x: b.x, y: b.y }]
    }));

    const leftBase = TABLE.OFFSET_X + TABLE.RAIL + (TABLE.CUSHION || 0);
    const rightBase = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - (TABLE.CUSHION || 0);
    const topBase = TABLE.OFFSET_Y + TABLE.RAIL + (TABLE.CUSHION || 0);
    const bottomBase = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - (TABLE.CUSHION || 0);

    for (let step = 0; step < steps; step++) {
        let anyMoving = false;

        // 1. Move & cushion bounce with English + Massé Curve
        for (const b of simBalls) {
            const preSpd = Math.hypot(b.vx, b.vy);
            if (Math.abs(b.curve) > 0.0005 && preSpd > 0.25) {
                b.vx += (-b.vy / preSpd) * b.curve;
                b.vy += (b.vx / preSpd) * b.curve;
                b.curve *= 0.985;
            }
            b.x += b.vx;
            b.y += b.vy;
            b.vx *= TABLE.FRICTION;
            b.vy *= TABLE.FRICTION;
            b.spinX *= 0.99;
            b.spinY *= 0.99;

            if (Math.abs(b.vx) < 0.05) b.vx = 0;
            if (Math.abs(b.vy) < 0.05) b.vy = 0;

            const speed = Math.hypot(b.vx, b.vy);
            if (speed > 0) anyMoving = true;

            const english = b.spinX * Math.max(1.8, speed * 0.42);
            const left = leftBase + b.r;
            const right = rightBase - b.r;
            const top = topBase + b.r;
            const bottom = bottomBase - b.r;

            if (b.x < left) { b.x = left; b.vx = -b.vx * TABLE.RESTITUTION; b.vy -= english; b.spinX *= 0.55; b.curve *= 0.25; }
            if (b.x > right) { b.x = right; b.vx = -b.vx * TABLE.RESTITUTION; b.vy += english; b.spinX *= 0.55; b.curve *= 0.25; }
            if (b.y < top) { b.y = top; b.vy = -b.vy * TABLE.RESTITUTION; b.vx += english; b.spinX *= 0.55; b.curve *= 0.25; }
            if (b.y > bottom) { b.y = bottom; b.vy = -b.vy * TABLE.RESTITUTION; b.vx -= english; b.spinX *= 0.55; b.curve *= 0.25; }
        }

        // 2. Ball-to-ball collisions with Follow / Draw
        for (let i = 0; i < simBalls.length; i++) {
            for (let j = i + 1; j < simBalls.length; j++) {
                const b1 = simBalls[i];
                const b2 = simBalls[j];
                const dx = b2.x - b1.x;
                const dy = b2.y - b1.y;
                const dist = Math.hypot(dx, dy);
                const minDist = b1.r + b2.r;

                if (dist < minDist && dist > 0) {
                    const overlap = minDist - dist;
                    const nx = dx / dist;
                    const ny = dy / dist;
                    b1.x -= nx * overlap * 0.5;
                    b1.y -= ny * overlap * 0.5;
                    b2.x += nx * overlap * 0.5;
                    b2.y += ny * overlap * 0.5;

                    const simCue = b1.isCue ? b1 : (b2.isCue ? b2 : null);
                    let inSpeed = 0, inX = 0, inY = 0;
                    if (simCue && !simCue.spinAppliedOnHit) {
                        inSpeed = Math.hypot(simCue.vx, simCue.vy);
                        if (inSpeed > 0.2) { inX = simCue.vx / inSpeed; inY = simCue.vy / inSpeed; }
                    }

                    const m1 = b1.r * b1.r;
                    const m2 = b2.r * b2.r;
                    const dot = nx * (b1.vx - b2.vx) + ny * (b1.vy - b2.vy);
                    if (dot > 0) {
                        const p = (2 * dot) / (m1 + m2);
                        b1.vx -= p * m2 * nx;
                        b1.vy -= p * m2 * ny;
                        b2.vx += p * m1 * nx;
                        b2.vy += p * m1 * ny;
                    }

                    if (simCue && !simCue.spinAppliedOnHit && inSpeed > 0.5 && Math.abs(simCue.spinY) > 0.08) {
                        simCue.spinAppliedOnHit = true;
                        const effectStrength = inSpeed * 0.58 * simCue.spinY;
                        simCue.vx += inX * effectStrength;
                        simCue.vy += inY * effectStrength;
                        simCue.spinY = 0;
                    }
                }
            }
        }

        // Record trail every 2 frames to keep drawing smooth and fast
        if (step % 2 === 0) {
            for (const b of simBalls) {
                const last = b.path[b.path.length - 1];
                if (Math.hypot(b.x - last.x, b.y - last.y) > 1.5) {
                    b.path.push({ x: b.x, y: b.y });
                }
            }
        }

        if (!anyMoving) break;
    }

    return simBalls;
}
function toggleChambon(checked) {
    STATE.chambonHelp = checked;
}

function drawChambonPreview(cue) {
    const simBalls = simulateChambonTrajectory(cue, STATE.aimAngle, STATE.spinX, STATE.spinY, 110);

    ctx.save();
    for (const sb of simBalls) {
        if (sb.path.length < 2) continue;

        ctx.beginPath();
        ctx.moveTo(sb.path[0].x, sb.path[0].y);
        for (let i = 1; i < sb.path.length; i++) {
            ctx.lineTo(sb.path[i].x, sb.path[i].y);
        }

        if (sb.isCue) {
            ctx.setLineDash([]);
            ctx.lineWidth = 1.25;
            ctx.strokeStyle = STATE.spinY > 0.2
                ? 'rgba(255, 165, 0, 0.55)'    // Corrido
                : (STATE.spinY < -0.2
                    ? 'rgba(0, 212, 255, 0.55)' // Retroceso
                    : 'rgba(255, 255, 255, 0.48)');
        } else {
            ctx.setLineDash([4, 3]);
            ctx.lineWidth = 1.15;
            ctx.strokeStyle = sb.color === 'red'
                ? 'rgba(255, 100, 100, 0.55)'
                : 'rgba(255, 220, 90, 0.55)';
        }
        ctx.stroke();

        // Subtle ghost ring at the simulated end position
        const end = sb.path[sb.path.length - 1];
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(end.x, end.y, sb.r * 0.45, 0, Math.PI * 2);
        ctx.fillStyle = sb.isCue ? 'rgba(255, 255, 255, 0.28)' : 'rgba(255, 215, 0, 0.28)';
        ctx.fill();
    }
    ctx.restore();
}
// Fast shot evaluator for smart AI (tests a candidate angle & power using real table physics)
//*************************************
// Exact 4x sub-stepped shot evaluator for Pro AI (matches real table physics 1:1)
function evaluateAIShot(cueBall, angle, force, sx = 0, sy = 0, maxFrames = 190) {
    const oppType = getOpponentBallType();
    const simBalls = STATE.balls.map(b => ({
        x: b.x,
        y: b.y,
        vx: b === cueBall ? Math.cos(angle) * force : 0,
        vy: b === cueBall ? Math.sin(angle) * force : 0,
        r: b.r,
        type: b.type,
        isCue: b === cueBall,
        spinX: b === cueBall ? sx : 0,
        spinY: b === cueBall ? sy : 0,
        spinAppliedOnHit: false,
        hitTypes: new Set()
    }));

    const simPins = STATE.pins.map(p => ({
        x: p.x, y: p.y, r: p.r, isCenter: p.isCenter, standing: p.standing
    }));

    let firstHit = null;
    let cueHitPinFoul = false;
    let pinsFallen = [];

    const leftBase = TABLE.OFFSET_X + TABLE.RAIL + (TABLE.CUSHION || 0);
    const rightBase = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - (TABLE.CUSHION || 0);
    const topBase = TABLE.OFFSET_Y + TABLE.RAIL + (TABLE.CUSHION || 0);
    const bottomBase = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - (TABLE.CUSHION || 0);

    const SUBSTEPS = 4;
    const dt = 1 / SUBSTEPS;
    const fric = Math.pow(TABLE.FRICTION, dt);
    const spinDecay = Math.pow(0.99, dt);

    for (let frame = 0; frame < maxFrames; frame++) {
        let anyMoving = false;

        for (let s = 0; s < SUBSTEPS; s++) {
            for (const b of simBalls) {
                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.vx *= fric;
                b.vy *= fric;
                b.spinX *= spinDecay;
                b.spinY *= spinDecay;

                if (Math.abs(b.vx) < 0.05) b.vx = 0;
                if (Math.abs(b.vy) < 0.05) b.vy = 0;

                const speed = Math.hypot(b.vx, b.vy);
                if (speed > 0.08) anyMoving = true;

                const english = b.spinX * Math.max(1.8, speed * 0.42);
                const left = leftBase + b.r;
                const right = rightBase - b.r;
                const top = topBase + b.r;
                const bottom = bottomBase - b.r;

                if (b.x < left) { b.x = left; b.vx = -b.vx * TABLE.RESTITUTION; b.vy -= english; b.spinX *= 0.55; }
                if (b.x > right) { b.x = right; b.vx = -b.vx * TABLE.RESTITUTION; b.vy += english; b.spinX *= 0.55; }
                if (b.y < top) { b.y = top; b.vy = -b.vy * TABLE.RESTITUTION; b.vx += english; b.spinX *= 0.55; }
                if (b.y > bottom) { b.y = bottom; b.vy = -b.vy * TABLE.RESTITUTION; b.vx -= english; b.spinX *= 0.55; }
            }

            // Ball collisions
            for (let i = 0; i < simBalls.length; i++) {
                for (let j = i + 1; j < simBalls.length; j++) {
                    const b1 = simBalls[i];
                    const b2 = simBalls[j];
                    const dx = b2.x - b1.x;
                    const dy = b2.y - b1.y;
                    const dist = Math.hypot(dx, dy);
                    const minDist = b1.r + b2.r;

                    if (dist < minDist && dist > 0) {
                        const overlap = minDist - dist;
                        const nx = dx / dist;
                        const ny = dy / dist;
                        b1.x -= nx * overlap * 0.5;
                        b1.y -= ny * overlap * 0.5;
                        b2.x += nx * overlap * 0.5;
                        b2.y += ny * overlap * 0.5;

                        const simCue = b1.isCue ? b1 : (b2.isCue ? b2 : null);
                        let inSpeed = 0, inX = 0, inY = 0;
                        if (simCue && !simCue.spinAppliedOnHit) {
                            inSpeed = Math.hypot(simCue.vx, simCue.vy);
                            if (inSpeed > 0.2) { inX = simCue.vx / inSpeed; inY = simCue.vy / inSpeed; }
                        }

                        const m1 = b1.r * b1.r;
                        const m2 = b2.r * b2.r;
                        const dot = nx * (b1.vx - b2.vx) + ny * (b1.vy - b2.vy);
                        if (dot > 0) {
                            const p = (2 * dot) / (m1 + m2);
                            b1.vx -= p * m2 * nx;
                            b1.vy -= p * m2 * ny;
                            b2.vx += p * m1 * nx;
                            b2.vy += p * m1 * ny;
                        }

                        if (simCue && !simCue.spinAppliedOnHit && inSpeed > 0.5 && Math.abs(simCue.spinY) > 0.08) {
                            simCue.spinAppliedOnHit = true;
                            const effectStrength = inSpeed * 0.58 * simCue.spinY;
                            simCue.vx += inX * effectStrength;
                            simCue.vy += inY * effectStrength;
                            simCue.spinY = 0;
                        }

                        b1.hitTypes.add(b2.type);
                        b2.hitTypes.add(b1.type);
                        if (simCue && !firstHit) {
                            firstHit = (simCue === b1) ? b2.type : b1.type;
                        }
                    }
                }
            }

            // Pin collisions (Casín)
            if (STATE.gameMode === 'casin') {
                for (const b of simBalls) {
                    for (const p of simPins) {
                        if (p.standing && Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.r) {
                            p.standing = false;
                            pinsFallen.push(p);
                            if (b.isCue) cueHitPinFoul = true;
                        }
                    }
                }
            }
        }

        const simCue = simBalls.find(b => b.isCue);
        // Early exit in Carambola as soon as both balls are hit
        if (STATE.gameMode === 'carambola' && simCue.hitTypes.size >= 2) {
            return 1000 - frame; // Prefer cleaner, faster carambolas
        }

        if (!anyMoving) break;
    }

    const simCue = simBalls.find(b => b.isCue);

    if (STATE.gameMode === 'carambola') {
        if (simCue.hitTypes.size >= 2) return 1000;
        if (simCue.hitTypes.size === 1) return 10;
        return -10;
    } else {
        const hitOppFirst = firstHit === oppType;
        if (cueHitPinFoul || !hitOppFirst) return -100;

        let pts = 0;
        if (pinsFallen.length > 0) {
            const center = pinsFallen.some(p => p.isCenter);
            const sides = pinsFallen.filter(p => !p.isCenter).length;
            pts += (center && sides === 0) ? 8 : (center ? 4 : 0) + sides * 2;
        }
        if (simCue.hitTypes.has('red')) pts += 4;
        return 20 + pts * 15;
    }
}
//**************************************


// TV-Broadcast Telestrator simulator for Trucos Demo (exact 4x sub-stepped physics + numbered hit markers)
function simulateTrickTelestrator(cueBall, angle, force, sx, sy, curve = 0, maxFrames = 260) {
    const simBalls = STATE.balls.map(b => ({
        x: b.x,
        y: b.y,
        vx: b === cueBall ? Math.cos(angle) * force : 0,
        vy: b === cueBall ? Math.sin(angle) * force : 0,
        r: b.r,
        color: b.color,
        type: b.type,
        isCue: b === cueBall,
        spinX: b === cueBall ? sx : 0,
        spinY: b === cueBall ? sy : 0,
        curve: b === cueBall ? curve : 0,
        spinAppliedOnHit: false,
        path: [{ x: b.x, y: b.y }]
    }));

	const cueHitTypes = new Set();
    let carambolaDone = false;

    const markers = []; // { x, y, kind: 'wall'|'ball', label: string, num: number }
    const addMarker = (x, y, kind, label) => {
        const last = markers[markers.length - 1];
        if (last && Math.hypot(last.x - x, last.y - y) < 16 && last.kind === kind) return;
        if (markers.length >= 6) return;
        markers.push({ x, y, kind, label, num: markers.length + 1 });
    };

    const leftBase = TABLE.OFFSET_X + TABLE.RAIL + (TABLE.CUSHION || 0);
    const rightBase = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - (TABLE.CUSHION || 0);
    const topBase = TABLE.OFFSET_Y + TABLE.RAIL + (TABLE.CUSHION || 0);
    const bottomBase = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - (TABLE.CUSHION || 0);

    const SUBSTEPS = 4;
    const dt = 1 / SUBSTEPS;
    const fric = Math.pow(TABLE.FRICTION, dt);
    const spinDecay = Math.pow(0.99, dt);
    const curveDecay = Math.pow(0.985, dt);

    for (let frame = 0; frame < maxFrames; frame++) {
        let anyMoving = false;

        for (let s = 0; s < SUBSTEPS; s++) {
            for (const b of simBalls) {
                const preSpd = Math.hypot(b.vx, b.vy);
                if (Math.abs(b.curve) > 0.0005 && preSpd > 0.25) {
                    b.vx += (-b.vy / preSpd) * b.curve * dt;
                    b.vy += (b.vx / preSpd) * b.curve * dt;
                    b.curve *= curveDecay;
                }

                b.x += b.vx * dt;
                b.y += b.vy * dt;
                b.vx *= fric;
                b.vy *= fric;
                b.spinX *= spinDecay;
                b.spinY *= spinDecay;

                if (Math.abs(b.vx) < 0.05) b.vx = 0;
                if (Math.abs(b.vy) < 0.05) b.vy = 0;

                const speed = Math.hypot(b.vx, b.vy);
                if (speed > 0.08) anyMoving = true;

                const english = b.spinX * Math.max(1.8, speed * 0.42);
                const left = leftBase + b.r;
                const right = rightBase - b.r;
                const top = topBase + b.r;
                const bottom = bottomBase - b.r;

                if (b.x < left) {
                    b.x = left; b.vx = -b.vx * TABLE.RESTITUTION; b.vy -= english; b.spinX *= 0.55; b.curve *= 0.25;
                    if (b.isCue) addMarker(leftBase, b.y, 'wall', 'Banda');
                }
                if (b.x > right) {
                    b.x = right; b.vx = -b.vx * TABLE.RESTITUTION; b.vy += english; b.spinX *= 0.55; b.curve *= 0.25;
                    if (b.isCue) addMarker(rightBase, b.y, 'wall', 'Banda');
                }
                if (b.y < top) {
                    b.y = top; b.vy = -b.vy * TABLE.RESTITUTION; b.vx += english; b.spinX *= 0.55; b.curve *= 0.25;
                    if (b.isCue) addMarker(b.x, topBase, 'wall', 'Banda');
                }
                if (b.y > bottom) {
                    b.y = bottom; b.vy = -b.vy * TABLE.RESTITUTION; b.vx -= english; b.spinX *= 0.55; b.curve *= 0.25;
                    if (b.isCue) addMarker(b.x, bottomBase, 'wall', 'Banda');
                }
            }

            // Ball collisions
            for (let i = 0; i < simBalls.length; i++) {
                for (let j = i + 1; j < simBalls.length; j++) {
					if (carambolaDone) break;
                    const b1 = simBalls[i];
                    const b2 = simBalls[j];
                    const dx = b2.x - b1.x;
                    const dy = b2.y - b1.y;
                    const dist = Math.hypot(dx, dy);
                    const minDist = b1.r + b2.r;

                    if (dist < minDist && dist > 0) {
						if (b1.isCue) cueHitTypes.add(b2.type);
                        if (b2.isCue) cueHitTypes.add(b1.type);
                        if (cueHitTypes.size >= 2) carambolaDone = true;
                        const overlap = minDist - dist;
                        const nx = dx / dist;
                        const ny = dy / dist;
                        b1.x -= nx * overlap * 0.5;
                        b1.y -= ny * overlap * 0.5;
                        b2.x += nx * overlap * 0.5;
                        b2.y += ny * overlap * 0.5;

                        const simCue = b1.isCue ? b1 : (b2.isCue ? b2 : null);
                        const other = simCue === b1 ? b2 : b1;
                        if (simCue) {
                            addMarker(other.x, other.y, 'ball', other.color === 'red' ? 'Roja' : 'Amarilla');
                        }

                        let inSpeed = 0, inX = 0, inY = 0;
                        if (simCue && !simCue.spinAppliedOnHit) {
                            inSpeed = Math.hypot(simCue.vx, simCue.vy);
                            if (inSpeed > 0.2) { inX = simCue.vx / inSpeed; inY = simCue.vy / inSpeed; }
                        }

                        const m1 = b1.r * b1.r;
                        const m2 = b2.r * b2.r;
                        const dot = nx * (b1.vx - b2.vx) + ny * (b1.vy - b2.vy);
                        if (dot > 0) {
                            const p = (2 * dot) / (m1 + m2);
                            b1.vx -= p * m2 * nx;
                            b1.vy -= p * m2 * ny;
                            b2.vx += p * m1 * nx;
                            b2.vy += p * m1 * ny;
                        }

                        if (simCue && !simCue.spinAppliedOnHit && inSpeed > 0.5 && Math.abs(simCue.spinY) > 0.08) {
                            simCue.spinAppliedOnHit = true;
                            const effectStrength = inSpeed * 0.58 * simCue.spinY;
                            simCue.vx += inX * effectStrength;
                            simCue.vy += inY * effectStrength;
                            simCue.spinY = 0;
                        }
                        if (simCue) simCue.curve *= 0.15;
                    }
                }
            }
        }

        if (frame % 2 === 0) {
            for (const b of simBalls) {
                const last = b.path[b.path.length - 1];
                if (Math.hypot(b.x - last.x, b.y - last.y) > 1.5) {
                    b.path.push({ x: b.x, y: b.y });
                }
            }
        }

        if (!anyMoving) break;
    }

    return { simBalls, markers };
}

function checkPoolPockets() {
    if (!isPoolMode() || typeof getPoolPockets !== 'function') return;
    const pockets = getPoolPockets();
    for (let i = STATE.balls.length - 1; i >= 0; i--) {
        const b = STATE.balls[i];
        for (const p of pockets) {
            const dropR = p.kind === 'corner' ? (p.r + b.r * 1.45) : (p.r + b.r * 0.95);
            if (Math.hypot(b.x - p.x, b.y - p.y) < dropR) {
                STATE.balls.splice(i, 1);
                if (!Array.isArray(STATE.fallingBalls)) STATE.fallingBalls = [];
                STATE.fallingBalls.push({
                    ball: b,
                    px: p.x,
                    py: p.y,
                    progress: 0
                });
                const info = {
                    num: b.poolNum || 0,
                    type: b.type,
                    isCue: b.type === 'cue',
                    isEight: b.type === 'eight'
                };
                if (!Array.isArray(STATE.poolPocketedThisTurn)) STATE.poolPocketedThisTurn = [];
                STATE.poolPocketedThisTurn.push(info);
                if (!info.isCue) {
                    if (!Array.isArray(STATE.poolPocketed)) STATE.poolPocketed = [];
                    STATE.poolPocketed.push(info.num);
                }
                playPoolSound('pocket', 0.85);
                break;
            }
        }
    }
}
