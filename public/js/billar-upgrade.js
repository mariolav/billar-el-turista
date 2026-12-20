/* =========================================================
   BAR EL TURISTA v0.1.0.12 — Complete All-in-One Upgrade
   1. Full-Width Widescreen Floor & Max Table Size
   2. Separador de Banda (Rail Spacer Tool)
   3. Male Voice Turn Announcer
   4. Default Speed 75%
   5. Disappearing Cue Watchdog & Reiniciar Unlock
   6. Official 5-Spot Carambola Markings + Faint Salida Line
   7. Uniform Deep-Green Felt (no gradient / no color banding)
   8. Simplified Rules Modal (Carambola & Casín — ES / EN)
   9. Auto-Fullscreen on First Click + Fullscreen Toggle (⛶)
   ========================================================= */

(function () {
    function initUpgrade() {
        const canvas = document.querySelector('canvas');
        if (!canvas || typeof STATE === 'undefined' || typeof TABLE === 'undefined') {
            setTimeout(initUpgrade, 200);
            return;
        }

        function getAvailableArea() {
            const header = document.querySelector('header');
            const footer = document.querySelector('footer, .footer-grid, .footer-box');
            const sidePanels = document.querySelectorAll('.side-panel, .left-panel, .right-panel');

            const headerH = header ? header.getBoundingClientRect().height : 60;
            const footerH = footer ? footer.getBoundingClientRect().height : 50;

            let sideW = 0;
            sidePanels.forEach(p => { sideW += p.getBoundingClientRect().width; });
            if (sideW === 0) sideW = 240;

            return {
                availW: Math.max(520, window.innerWidth - sideW - 24),
                availH: Math.max(320, window.innerHeight - headerH - footerH - 10)
            };
        }

        // 1. SIZE INTERNAL FLOOR TO MATCH WIDESCREEN ASPECT RATIO
        const { availW, availH } = getAvailableArea();
        const FLOOR_MARGIN_Y = 155;
        const targetH = TABLE.HEIGHT + FLOOR_MARGIN_Y * 2;
        const idealW = Math.round(targetH * (availW / availH));
        const FLOOR_MARGIN_X = Math.max(180, Math.round((idealW - TABLE.WIDTH) / 2));

        const oldOffsetX = TABLE.OFFSET_X;
        const oldOffsetY = TABLE.OFFSET_Y;

        if (oldOffsetX !== FLOOR_MARGIN_X || oldOffsetY !== FLOOR_MARGIN_Y) {
            TABLE.OFFSET_X = FLOOR_MARGIN_X;
            TABLE.OFFSET_Y = FLOOR_MARGIN_Y;
            canvas.width = TABLE.WIDTH + FLOOR_MARGIN_X * 2;
            canvas.height = TABLE.HEIGHT + FLOOR_MARGIN_Y * 2;

            const dx = TABLE.OFFSET_X - oldOffsetX;
            const dy = TABLE.OFFSET_Y - oldOffsetY;

            if (Array.isArray(STATE.balls)) {
                STATE.balls.forEach(b => { b.x += dx; b.y += dy; });
            }
            if (Array.isArray(STATE.pins)) {
                STATE.pins.forEach(p => { p.x += dx; p.y += dy; });
            }
        }

        // 2. SCALE CANVAS TO FILL CENTER VIEWPORT
        function resizeCanvasDisplay() {
            const area = getAvailableArea();
            const ratio = canvas.width / canvas.height;
            let w = area.availW;
            let h = w / ratio;
            if (h > area.availH) {
                h = area.availH;
                w = h * ratio;
            }
            canvas.style.width = Math.floor(w) + 'px';
            canvas.style.height = Math.floor(h) + 'px';
        }

        resizeCanvasDisplay();
        setTimeout(resizeCanvasDisplay, 200);
        window.addEventListener('resize', resizeCanvasDisplay);
        document.addEventListener('fullscreenchange', () => {
            setTimeout(resizeCanvasDisplay, 80);
            setTimeout(resizeCanvasDisplay, 250);
        });

        // 3. SEPARADOR DE BANDA (Rail Spacer Tool)
        const btn = document.createElement('button');
        btn.id = 'btn-rail-spacer';
        btn.type = 'button';
        btn.innerHTML = '📏 Separar de Banda';
        btn.title = 'Regla de bola pegada a la banda: separa la bola ligeramente del paño para poder tacar';
        document.body.appendChild(btn);

        const RAIL_THRESHOLD = 18;
        const SPACER_OFFSET = 26;

        function getRailProximity(cue) {
            const left = TABLE.OFFSET_X + TABLE.RAIL + cue.r;
            const right = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - cue.r;
            const top = TABLE.OFFSET_Y + TABLE.RAIL + cue.r;
            const bottom = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL - cue.r;

            return {
                nearLeft: (cue.x - left) < RAIL_THRESHOLD,
                nearRight: (right - cue.x) < RAIL_THRESHOLD,
                nearTop: (cue.y - top) < RAIL_THRESHOLD,
                nearBottom: (bottom - cue.y) < RAIL_THRESHOLD,
                left, right, top, bottom
            };
        }

        btn.addEventListener('click', () => {
            if (STATE.shotInProgress || STATE.aiThinking) return;
            const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
            if (!cue) return;

            const prox = getRailProximity(cue);
            let targetX = cue.x;
            let targetY = cue.y;

            if (prox.nearLeft) targetX = prox.left + SPACER_OFFSET;
            if (prox.nearRight) targetX = prox.right - SPACER_OFFSET;
            if (prox.nearTop) targetY = prox.top + SPACER_OFFSET;
            if (prox.nearBottom) targetY = prox.bottom - SPACER_OFFSET;

            const wouldOverlap = STATE.balls.some(b =>
                b !== cue && Math.hypot(b.x - targetX, b.y - targetY) < (cue.r + b.r + 2)
            );
            if (wouldOverlap) {
                if (typeof setStatus === 'function') {
                    setStatus('📏 No se puede separar: hay otra bola justo en el camino.');
                }
                return;
            }

            cue.x = targetX;
            cue.y = targetY;
            btn.style.display = 'none';
            if (typeof setStatus === 'function') {
                setStatus('📏 Separador de banda aplicado: bola despejada para tacar cómodo.');
            }
        });

        setInterval(() => {
            const canUse =
                !STATE.shotInProgress &&
                !STATE.aiThinking &&
                !STATE.trickDemoRunning &&
                !STATE.isInstantReplay &&
                (STATE.currentTurn === 'player' || STATE.gameMode === 'trucos' || STATE.gameMode === 'clases');

            if (!canUse) {
                btn.style.display = 'none';
                return;
            }

            const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
            if (!cue) {
                btn.style.display = 'none';
                return;
            }

            const prox = getRailProximity(cue);
            const isNearAnyRail = prox.nearLeft || prox.nearRight || prox.nearTop || prox.nearBottom;
            btn.style.display = isNearAnyRail ? 'flex' : 'none';
        }, 200);

        // 4. MALE VOICE TURN ANNOUNCER ("Turno de ...")
        let voiceEnabled = true;
        let selectedVoice = null;
        let lastAnnouncedTurn = null;
        let audioUnlocked = false;

        function pickMaleSpanishVoice() {
            if (!('speechSynthesis' in window)) return null;
            const voices = window.speechSynthesis.getVoices() || [];
            const esVoices = voices.filter(v => (v.lang || '').toLowerCase().startsWith('es'));
            if (!esVoices.length) return null;

            const maleHints = ['pablo', 'raul', 'raúl', 'tomas', 'tomás', 'jorge', 'diego', 'carlos', 'alvaro', 'álvaro', 'miguel', 'enrique', 'alonso', 'male', 'hombre', 'google español'];
            const rioplatense = esVoices.filter(v => /es-(uy|ar|419|mx|es)/i.test(v.lang));
            const pool = rioplatense.length ? rioplatense : esVoices;

            return pool.find(v => maleHints.some(h => v.name.toLowerCase().includes(h))) || pool[0];
        }

        if ('speechSynthesis' in window) {
            selectedVoice = pickMaleSpanishVoice();
            window.speechSynthesis.onvoiceschanged = () => {
                selectedVoice = pickMaleSpanishVoice();
            };
        }

        function getActiveSpeakerName(turn) {
            const selPlayer = document.querySelector('select[id*="player"], select[onchange*="Player"], #player-select');
            const selAI = document.querySelector('select[id*="ai"], select[id*="opp"], select[onchange*="AI"], #ai-select');

            if (turn === 'player') {
                if (STATE.playerName) return STATE.playerName;
                if (selPlayer && selPlayer.selectedOptions[0]) {
                    return selPlayer.selectedOptions[0].textContent.replace(/^SOS:\s*/i, '').trim();
                }
                const el = document.querySelector('.left-panel h2, .left-panel .player-name');
                return el ? el.textContent.trim() : 'Jugador';
            } else {
                if (STATE.aiName) return STATE.aiName;
                if (STATE.opponentName) return STATE.opponentName;
                if (selAI && selAI.selectedOptions[0]) {
                    return selAI.selectedOptions[0].textContent.replace(/^VS:\s*/i, '').replace(/\s*\(.*?\)/g, '').trim();
                }
                const el = document.querySelector('.right-panel h2, .right-panel .player-name');
                return el ? el.textContent.trim() : 'Contrario';
            }
        }

        function announceTurn(turn) {
            if (!voiceEnabled || !audioUnlocked || !('speechSynthesis' in window)) return;
            if (STATE.gameMode !== 'carambola' && STATE.gameMode !== 'casin') return;

            const name = getActiveSpeakerName(turn);
            if (!name) return;

            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(`Turno de ${name}`);
            utter.lang = selectedVoice ? selectedVoice.lang : 'es-UY';
            if (selectedVoice) utter.voice = selectedVoice;
            utter.pitch = 0.78;
            utter.rate = 0.96;
            utter.volume = 1.0;
            window.speechSynthesis.speak(utter);
        }

        window.addEventListener('pointerdown', () => {
            if (!audioUnlocked) {
                audioUnlocked = true;
                if (STATE.currentTurn && lastAnnouncedTurn === null) {
                    lastAnnouncedTurn = STATE.currentTurn;
                    announceTurn(STATE.currentTurn);
                }
            }
        }, { once: false });

        setInterval(() => {
            if (STATE.isInstantReplay || STATE.trickDemoRunning) return;
            if (STATE.gameMode !== 'carambola' && STATE.gameMode !== 'casin') {
                lastAnnouncedTurn = null;
                return;
            }
            if (STATE.currentTurn && STATE.currentTurn !== lastAnnouncedTurn) {
                lastAnnouncedTurn = STATE.currentTurn;
                announceTurn(STATE.currentTurn);
            }
        }, 180);

        const vcrGroup = document.querySelector('.vcr-group');

        const voiceBtn = document.createElement('button');
        voiceBtn.id = 'btn-voice-toggle';
        voiceBtn.type = 'button';
        voiceBtn.className = 'btn-mode';
        voiceBtn.textContent = '🎙️';
        voiceBtn.title = 'Voz de anuncio de turno (Activada / Silenciada)';
        voiceBtn.addEventListener('click', () => {
            voiceEnabled = !voiceEnabled;
            voiceBtn.textContent = voiceEnabled ? '🎙️' : '🔇';
            voiceBtn.style.opacity = voiceEnabled ? '1' : '0.5';
            if (!voiceEnabled && 'speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
        });
        if (vcrGroup) {
            vcrGroup.appendChild(voiceBtn);
        } else {
            voiceBtn.style.cssText = 'position:fixed;bottom:58px;right:14px;z-index:950;';
            document.body.appendChild(voiceBtn);
        }

        // 5. DEFAULT VELOCIDAD TO 75% ON LOAD
        function setDefaultSpeed75() {
            const sliders = Array.from(document.querySelectorAll('header input[type="range"], input[type="range"]'));
            const velSlider = sliders.find(el =>
                /vel|speed/i.test(el.id + ' ' + el.name + ' ' + (el.title || '') + ' ' + (el.getAttribute('oninput') || ''))
            ) || sliders[0];

            if (velSlider) {
                const maxVal = parseFloat(velSlider.max) || 100;
                velSlider.value = maxVal <= 2 ? 0.75 : 75;
                velSlider.dispatchEvent(new Event('input', { bubbles: true }));
                velSlider.dispatchEvent(new Event('change', { bubbles: true }));
            }
            if (typeof STATE.speedMultiplier !== 'undefined') STATE.speedMultiplier = 0.75;
            if (typeof STATE.simSpeed !== 'undefined') STATE.simSpeed = 0.75;
            if (typeof STATE.ballSpeed !== 'undefined') STATE.ballSpeed = 0.75;
        }
        setDefaultSpeed75();
        setTimeout(setDefaultSpeed75, 150);

        // 6. FIX DISAPPEARING CUE AFTER DEMO + HARD-RESET ON REINICIAR / MODE SWITCH
        function forceUnlockCueState() {
            STATE.trickDemoRunning = false;
            STATE.isInstantReplay = false;
            STATE.preReplaySnapshot = null;
            STATE.shotInProgress = false;
            STATE.aiThinking = false;
            STATE.isCharging = false;
            STATE.isDragging = false;
            STATE.trickTelestrator = null;
            if (STATE.currentTurn !== 'player') {
                STATE.currentTurn = 'player';
            }
            if (Array.isArray(STATE.balls)) {
                STATE.balls.forEach(b => {
                    b.vx = 0;
                    b.vy = 0;
                    b.spinX = 0;
                    b.spinY = 0;
                });
            }
        }

        document.addEventListener('click', (e) => {
            const b = e.target && e.target.closest ? e.target.closest('button') : null;
            if (!b) return;
            const txt = (b.textContent || '').trim().toLowerCase();
            if (txt.includes('reiniciar') || txt === 'carambola' || txt === 'casín' || txt === 'casin' || txt === 'clases' || txt === 'trucos') {
                forceUnlockCueState();
                setTimeout(forceUnlockCueState, 80);
            }
        }, true);

        let stillTicks = 0;
        setInterval(() => {
            const stuckFlag = STATE.trickDemoRunning || STATE.isInstantReplay || STATE.shotInProgress;
            if (!stuckFlag) {
                stillTicks = 0;
                return;
            }
            const anyMoving = Array.isArray(STATE.balls) && STATE.balls.some(b =>
                Math.hypot(b.vx || 0, b.vy || 0) > 0.08
            );
            if (!anyMoving) {
                stillTicks++;
                if (stillTicks >= 10 && !STATE.isCharging) {
                    STATE.trickDemoRunning = false;
                    STATE.isInstantReplay = false;
                    STATE.shotInProgress = false;
                    STATE.aiThinking = false;
                    stillTicks = 0;
                }
            } else {
                stillTicks = 0;
            }
        }, 250);

        // 7. OFFICIAL 5-SPOT CARAMBOLA MARKINGS + FAINT SALIDA LINE
        function drawCarambolaSpots(ctx) {
            if (STATE.gameMode === 'casin') return;

            const playX = TABLE.OFFSET_X + TABLE.RAIL;
            const playY = TABLE.OFFSET_Y + TABLE.RAIL;
            const playW = TABLE.WIDTH - TABLE.RAIL * 2;
            const playH = TABLE.HEIGHT - TABLE.RAIL * 2;

            const leftX = playX + playW * 0.25;         // 71 cm from left short rail (1 spot)
            const centerX = playX + playW * 0.50;       // Center spot (1 spot)
            const rightX = playX + playW * 0.75;        // 71 cm from right short rail (3 salida spots)
            const midY = playY + playH * 0.50;
            const sideOffset = playH * (18.25 / 142);   // Official 18.25 cm offset

            const spots = [
                { x: leftX, y: midY },
                { x: centerX, y: midY },
                { x: rightX, y: midY },
                { x: rightX, y: midY - sideOffset },
                { x: rightX, y: midY + sideOffset }
            ];

            ctx.save();
            // Subtle, faint chalk salida line
            ctx.strokeStyle = 'rgba(255, 250, 230, 0.055)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(rightX, playY + 6);
            ctx.lineTo(rightX, playY + playH - 6);
            ctx.stroke();

            for (const s of spots) {
                ctx.beginPath();
                ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
                ctx.fill();

                ctx.beginPath();
                ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(248, 244, 226, 0.72)';
                ctx.fill();
            }
            ctx.restore();
        }

        if (typeof Ball !== 'undefined' && Ball.prototype && typeof Ball.prototype.draw === 'function' && !Ball.prototype._spotsWrapped) {
            const origBallDraw = Ball.prototype.draw;
            Ball.prototype.draw = function (ctxArg) {
                if (Array.isArray(STATE.balls) && this === STATE.balls[0]) {
                    const c = ctxArg || canvas.getContext('2d');
                    if (c) drawCarambolaSpots(c);
                }
                return origBallDraw.apply(this, arguments);
            };
            Ball.prototype._spotsWrapped = true;
        }

        // 8. UNIFORM DEEP-GREEN FELT (flattens any radial, linear, or cached felt gradient)
        function isGreenFeltColor(str) {
            if (typeof str !== 'string') return false;
            const s = str.trim().toLowerCase();
            const hex = s.match(/^#([0-9a-f]{6})$/);
            if (hex) {
                const r = parseInt(hex[1].slice(0, 2), 16);
                const g = parseInt(hex[1].slice(2, 4), 16);
                const b = parseInt(hex[1].slice(4, 6), 16);
                return g > r + 15 && g > b + 5;
            }
            const rgb = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
            if (rgb) {
                const r = +rgb[1], g = +rgb[2], b = +rgb[3];
                return g > r + 15 && g > b + 5;
            }
            return false;
        }

        const ctx = canvas.getContext('2d');
        if (ctx && !ctx._flatFeltWrapped) {
            const origFillRect = ctx.fillRect.bind(ctx);
            ctx.fillRect = function (x, y, w, h) {
                const playX = TABLE.OFFSET_X + TABLE.RAIL;
                const playY = TABLE.OFFSET_Y + TABLE.RAIL;
                const playW = TABLE.WIDTH - TABLE.RAIL * 2;
                const playH = TABLE.HEIGHT - TABLE.RAIL * 2;

                if (
                    Math.abs(x - playX) < 15 &&
                    Math.abs(y - playY) < 15 &&
                    Math.abs(w - playW) < 30 &&
                    Math.abs(h - playH) < 30
                ) {
                    const prevStyle = ctx.fillStyle;
                    ctx.fillStyle = '#114f31';
                    origFillRect(x, y, w, h);
                    ctx.fillStyle = prevStyle;
                    return;
                }
                return origFillRect(x, y, w, h);
            };

            const origCreateRadial = ctx.createRadialGradient.bind(ctx);
            ctx.createRadialGradient = function (x0, y0, r0, x1, y1, r1) {
                const grad = origCreateRadial(x0, y0, r0, x1, y1, r1);
                if (r1 > 120) {
                    const origAddStop = grad.addColorStop.bind(grad);
                    grad.addColorStop = function (offset, color) {
                        return origAddStop(offset, isGreenFeltColor(color) ? '#114f31' : color);
                    };
                }
                return grad;
            };

            ctx._flatFeltWrapped = true;
        }

        // 9. SIMPLIFIED BILINGUAL RULES MODAL (CARAMBOLA & CASÍN — ES / EN)
        const rulesStyle = document.createElement('style');
        rulesStyle.textContent = `
            #bt-rules-overlay {
                position: fixed;
                inset: 0;
                z-index: 2000;
                background: rgba(10, 5, 2, 0.78);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
                font-family: Inter, system-ui, -apple-system, sans-serif;
            }
            #bt-rules-modal {
                background: linear-gradient(180deg, #24140a 0%, #150b05 100%);
                border: 2px solid #c9a14a;
                border-radius: 10px;
                width: min(640px, 95vw);
                max-height: 86vh;
                display: flex;
                flex-direction: column;
                color: #f3e6cc;
                box-shadow: 0 18px 50px rgba(0, 0, 0, 0.85);
                overflow: hidden;
            }
            .bt-rules-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 12px 16px;
                border-bottom: 1px solid rgba(201, 161, 74, 0.35);
                background: rgba(0, 0, 0, 0.3);
                gap: 8px;
                flex-wrap: wrap;
            }
            .bt-rules-title {
                font-size: 15px;
                font-weight: 800;
                color: #f5d27a;
                letter-spacing: 0.4px;
            }
            .bt-rules-controls {
                display: flex;
                align-items: center;
                gap: 6px;
            }
            .bt-pill-group {
                display: inline-flex;
                background: #0d0603;
                border: 1px solid rgba(201, 161, 74, 0.45);
                border-radius: 6px;
                overflow: hidden;
            }
            .bt-pill {
                background: transparent;
                color: #c8b596;
                border: none;
                padding: 5px 10px;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
            }
            .bt-pill.active {
                background: #c9a14a;
                color: #160a04;
            }
            .bt-close-btn {
                background: #3a1a0e;
                color: #f5d27a;
                border: 1px solid rgba(201, 161, 74, 0.5);
                border-radius: 6px;
                padding: 4px 10px;
                font-size: 14px;
                font-weight: 700;
                cursor: pointer;
            }
            .bt-close-btn:hover { background: #5a2614; }
            .bt-rules-body {
                padding: 16px 20px;
                overflow-y: auto;
                font-size: 13.5px;
                line-height: 1.55;
            }
            .bt-rules-body h3 {
                margin: 0 0 10px 0;
                color: #f5d27a;
                font-size: 16px;
            }
            .bt-rules-body ul {
                margin: 0 0 12px 0;
                padding-left: 18px;
            }
            .bt-rules-body li {
                margin-bottom: 7px;
            }
            .bt-rules-note {
                background: rgba(201, 161, 74, 0.12);
                border-left: 3px solid #c9a14a;
                padding: 8px 12px;
                border-radius: 4px;
                font-size: 12.5px;
                color: #e6d3ad;
                margin-top: 8px;
            }
        `;
        document.head.appendChild(rulesStyle);

        const RULES_CONTENT = {
            carambola: {
                es: `
                    <h3>🎱 Carambola (Billar Francés) — Reglas Simples</h3>
                    <ul>
                        <li><strong>Objetivo:</strong> En una mesa sin troneras con 3 bolas (Blanca, Amarilla y Roja), debés golpear tu bola para que toque a las <strong>otras dos bolas</strong> en el mismo tiro.</li>
                        <li><strong>Puntaje:</strong> Cada carambola vale <strong>1 punto</strong> y te permite <strong>seguir tirando</strong>. Si fallás, pasa el turno al contrario.</li>
                        <li><strong>Las 5 moscas (marcas):</strong> La línea de salida tiene 3 puntos a la derecha, 1 en el centro y 1 a la izquierda para colocar las bolas al inicio.</li>
                        <li><strong>Bola pegada a la banda:</strong> Si tu bola queda muy cerca de la banda, aparece el botón <em>📏 Separar de Banda</em> para despegarla y tacar cómodo.</li>
                    </ul>
                    <div class="bt-rules-note"><strong>Consejo de El Turista:</strong> Usá el selector de <em>Efecto</em> (izquierda) y jugá suave para dejar las bolas juntas y encadenar rachas.</div>
                `,
                en: `
                    <h3>🎱 Carom Billiards (Carambola) — Simple Rules</h3>
                    <ul>
                        <li><strong>Objective:</strong> Played on a pocketless table with 3 balls (White, Yellow, and Red). Strike your cue ball so it hits <strong>both other balls</strong> in a single shot.</li>
                        <li><strong>Scoring:</strong> Each carom scores <strong>1 point</strong> and lets you <strong>keep shooting</strong>. If you miss, your opponent takes their turn.</li>
                        <li><strong>Table Spots:</strong> The 5 felt spots (3 on the right break line, 1 center, 1 left) mark official starting positions.</li>
                        <li><strong>Frozen to the Rail:</strong> When your cue ball rests too close to a cushion, click <em>📏 Separar de Banda</em> to nudge it cleanly off the rail for a fair stroke.</li>
                    </ul>
                    <div class="bt-rules-note"><strong>Bar Tip:</strong> Use the <em>Spin (Efecto)</em> control on the left and play softly to keep the balls grouped for runs.</div>
                `
            },
            casin: {
                es: `
                    <h3>🎳 Casín (5 Quillas / Billar Uruguayo) — Reglas Simples</h3>
                    <ul>
                        <li><strong>Objetivo:</strong> Tu bola debe golpear <strong>primero a la bola del contrario</strong>. Después del choque, la bola contraria (o la bola roja) debe derribar los <strong>5 palitos (quillas)</strong> del centro o hacer carambola.</li>
                        <li><strong>Turnos:</strong> Se alterna <strong>un solo tiro por jugador</strong> (aunque sumes puntos, siempre tira el otro).</li>
                        <li><strong>Puntaje:</strong>
                            <br>• Cada palito blanco: <strong>2 puntos</strong>
                            <br>• Palito rojo (con otros palitos): <strong>4 puntos</strong>
                            <br>• Palito rojo solo (sin tirar blancos): <strong>10 puntos</strong>
                            <br>• Casín (tu bola toca a la contraria y luego a la roja): <strong>3 o 4 puntos</strong>
                        </li>
                        <li><strong>Faltas (puntos para el rival):</strong> No tocar la bola contraria primero, o derribar palitos directamente con tu propia bola antes de tocar la contraria.</li>
                    </ul>
                    <div class="bt-rules-note"><strong>Regla de oro:</strong> Nunca le pegues directo a los palitos con tu bola—mandá la bola del rival hacia el castillo.</div>
                `,
                en: `
                    <h3>🎳 Casín (5-Pin Billiards) — Simple Rules</h3>
                    <ul>
                        <li><strong>Objective:</strong> Your cue ball must hit your <strong>opponent's ball first</strong>. After contact, the opponent's ball (or the red ball) knocks down the <strong>5 center pins</strong> or scores a carom.</li>
                        <li><strong>Alternating Turns:</strong> Players always alternate <strong>one shot each</strong>, even after scoring.</li>
                        <li><strong>Scoring:</strong>
                            <br>• Each white pin: <strong>2 points</strong>
                            <br>• Red center pin (with other pins): <strong>4 points</strong>
                            <br>• Red center pin alone: <strong>10 points</strong>
                            <br>• Carom (hitting opponent's ball then the red ball): <strong>3–4 points</strong>
                        </li>
                        <li><strong>Fouls (points awarded to opponent):</strong> Failing to hit the opponent's ball first, or knocking down pins directly with your own cue ball.</li>
                    </ul>
                    <div class="bt-rules-note"><strong>Golden Rule:</strong> Never shoot directly at the pins—drive your opponent's ball into the 5-pin castle.</div>
                `
            }
        };

        const overlay = document.createElement('div');
        overlay.id = 'bt-rules-overlay';
        overlay.innerHTML = `
            <div id="bt-rules-modal" role="dialog" aria-modal="true">
                <div class="bt-rules-head">
                    <span class="bt-rules-title">📖 BAR EL TURISTA — REGLAS / RULES</span>
                    <div class="bt-rules-controls">
                        <div class="bt-pill-group">
                            <button type="button" class="bt-pill active" data-game="carambola">Carambola</button>
                            <button type="button" class="bt-pill" data-game="casin">Casín</button>
                        </div>
                        <div class="bt-pill-group">
                            <button type="button" class="bt-pill active" data-lang="es">ES</button>
                            <button type="button" class="bt-pill" data-lang="en">EN</button>
                        </div>
                        <button type="button" class="bt-close-btn" id="bt-rules-close" title="Cerrar / Close">✕</button>
                    </div>
                </div>
                <div class="bt-rules-body" id="bt-rules-body"></div>
            </div>
        `;
        document.body.appendChild(overlay);

        let rulesGame = 'carambola';
        let rulesLang = 'es';

        function renderRules() {
            const body = document.getElementById('bt-rules-body');
            if (body) body.innerHTML = RULES_CONTENT[rulesGame][rulesLang];
            overlay.querySelectorAll('[data-game]').forEach(el => {
                el.classList.toggle('active', el.dataset.game === rulesGame);
            });
            overlay.querySelectorAll('[data-lang]').forEach(el => {
                el.classList.toggle('active', el.dataset.lang === rulesLang);
            });
        }

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay || e.target.id === 'bt-rules-close') {
                overlay.style.display = 'none';
                return;
            }
            const gBtn = e.target.closest('[data-game]');
            if (gBtn) {
                rulesGame = gBtn.dataset.game;
                renderRules();
                return;
            }
            const lBtn = e.target.closest('[data-lang]');
            if (lBtn) {
                rulesLang = lBtn.dataset.lang;
                renderRules();
            }
        });

        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && overlay.style.display === 'flex') {
                overlay.style.display = 'none';
            }
        });

        const rulesBtn = document.createElement('button');
        rulesBtn.id = 'btn-rules-modal';
        rulesBtn.type = 'button';
        rulesBtn.className = 'btn-mode';
        rulesBtn.textContent = '📖 Reglas';
        rulesBtn.title = 'Reglas simples (Español / English)';
        rulesBtn.addEventListener('click', () => {
            rulesGame = (STATE.gameMode === 'casin') ? 'casin' : 'carambola';
            renderRules();
            overlay.style.display = 'flex';
        });

        // 10. AUTO-FULLSCREEN ON FIRST CLICK + FULLSCREEN TOGGLE BUTTON (⛶)
        let userExitedFullscreen = false;
        let autoFsAttempted = false;

        function toggleFullscreen() {
            if (!document.fullscreenElement) {
                userExitedFullscreen = false;
                const el = document.documentElement;
                if (el.requestFullscreen) {
                    el.requestFullscreen().catch(() => {});
                }
            } else {
                userExitedFullscreen = true;
                if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                }
            }
        }

        const fsBtn = document.createElement('button');
        fsBtn.id = 'btn-fullscreen-toggle';
        fsBtn.type = 'button';
        fsBtn.className = 'btn-mode';
        fsBtn.textContent = '⛶';
        fsBtn.title = 'Pantalla completa / Fullscreen';
        fsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            autoFsAttempted = true;
            toggleFullscreen();
        });

        document.addEventListener('fullscreenchange', () => {
            fsBtn.textContent = document.fullscreenElement ? '🗗' : '⛶';
            fsBtn.title = document.fullscreenElement ? 'Salir de pantalla completa / Exit Fullscreen' : 'Pantalla completa / Fullscreen';
        });

        // Browsers require a user gesture to enter fullscreen: trigger automatically on first click
        window.addEventListener('pointerdown', (e) => {
            if (autoFsAttempted || userExitedFullscreen || document.fullscreenElement) return;
            if (e.target && e.target.closest && e.target.closest('#btn-fullscreen-toggle')) return;
            autoFsAttempted = true;
            const el = document.documentElement;
            if (el.requestFullscreen) {
                el.requestFullscreen().catch(() => {});
            }
        }, { capture: true });

        if (vcrGroup) {
            vcrGroup.appendChild(rulesBtn);
            vcrGroup.appendChild(fsBtn);
        } else {
            rulesBtn.style.cssText = 'position:fixed;bottom:58px;right:54px;z-index:950;';
            fsBtn.style.cssText = 'position:fixed;bottom:58px;right:126px;z-index:950;';
            document.body.appendChild(rulesBtn);
            document.body.appendChild(fsBtn);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUpgrade);
    } else {
        initUpgrade();
    }
})();
