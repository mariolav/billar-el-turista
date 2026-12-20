/* =========================================================
   BAR EL TURISTA — Lightweight All-in-One Upgrade
   (Reads version automatically from window.APP_VERSION)
   1. Syncs #app-version badge from window.APP_VERSION
   2. Full-Width Widescreen Floor & Max Table Size
   3. Separador de Banda (Rail Spacer Tool)
   4. Male Voice Turn Announcer
   5. Default Speed 100%
   6. Cue Watchdog & Reiniciar Unlock (Trucos-safe)
   7. Simplified Rules Modal (Carambola & Casín — ES / EN)
   8. Auto-Fullscreen on First Click + Toggle (⛶)
   ========================================================= */

(function () {
    function initUpgrade() {
        // 0. SYNC VISIBLE VERSION BADGE FROM SINGLE SOURCE (window.APP_VERSION)
        if (window.APP_VERSION) {
            const verEl = document.getElementById('app-version');
            if (verEl) verEl.textContent = 'v' + window.APP_VERSION;
        }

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

        // 4. MALE VOICE ANNOUNCER (Points + spaced "Tira <nombre>")
        let voiceEnabled = true;
        let selectedVoice = null;
        let lastAnnouncedTurn = null;
        let lastScores = {
            player: (STATE.scores && STATE.scores.player) || 0,
            ai: (STATE.scores && STATE.scores.ai) || 0
        };
        let audioUnlocked = false;
        let pendingTurnTimer = null;
        let voiceAnnouncementBusy = false;
        let voiceBusySafetyTimer = null;
        let pendingAIShot = null;

        function setVoiceBusy(busy) {
            voiceAnnouncementBusy = busy;
            if (voiceBusySafetyTimer) {
                clearTimeout(voiceBusySafetyTimer);
                voiceBusySafetyTimer = null;
            }
            if (busy) {
                voiceBusySafetyTimer = setTimeout(() => {
                    setVoiceBusy(false);
                }, 4500);
            } else if (pendingAIShot) {
                const fn = pendingAIShot;
                pendingAIShot = null;
                setTimeout(fn, 220);
            }
        }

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
            if (turn === 'player') {
                return STATE.playerName || 'Jugador';
            }
            return STATE.aiName || STATE.opponentName || 'Contrario';
        }

        function speakPhrase(text, onDone) {
            if (!voiceEnabled || !audioUnlocked || !('speechSynthesis' in window) || !text) {
                if (onDone) onDone();
                return;
            }
            if (window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = selectedVoice ? selectedVoice.lang : 'es-UY';
            if (selectedVoice) utter.voice = selectedVoice;
            utter.pitch = 0.78;
            utter.rate = 0.96;
            utter.volume = 1.0;

            let finished = false;
            const done = () => {
                if (finished) return;
                finished = true;
                if (onDone) onDone();
            };
            utter.onend = done;
            utter.onerror = done;
            // Safety fallback in case onend doesn't fire on some browsers
            setTimeout(done, Math.max(1200, text.length * 90));

            window.speechSynthesis.speak(utter);
        }

        function announceTurn(turn) {
            if (!voiceEnabled || !audioUnlocked || !('speechSynthesis' in window)) {
                setVoiceBusy(false);
                return;
            }
            if (STATE.gameMode !== 'carambola' && STATE.gameMode !== 'casin') {
                setVoiceBusy(false);
                return;
            }

            const name = getActiveSpeakerName(turn);
            if (!name) {
                setVoiceBusy(false);
                return;
            }

            setVoiceBusy(true);
            speakPhrase(`Tira ${name}`, () => {
                setVoiceBusy(false);
            });
        }

        function announcePointsAndTurn(pointsText, nextTurn) {
            if (pendingTurnTimer) {
                clearTimeout(pendingTurnTimer);
                pendingTurnTimer = null;
            }
            if (!voiceEnabled || !audioUnlocked || !('speechSynthesis' in window)) {
                setVoiceBusy(false);
                return;
            }
            setVoiceBusy(true);
            speakPhrase(pointsText, () => {
                if (!nextTurn) {
                    setVoiceBusy(false);
                    return;
                }
                // Space out "Tira <nombre>" by 750ms after points for clarity
                pendingTurnTimer = setTimeout(() => {
                    pendingTurnTimer = null;
                    announceTurn(nextTurn);
                }, 750);
            });
        }

        function checkAndAnnounceTurnChange() {
            if (STATE.isInstantReplay || STATE.trickDemoRunning) return;
            if (STATE.gameMode === 'carambola' || STATE.gameMode === 'casin') {
                const pScore = (STATE.scores && STATE.scores.player) || 0;
                const aScore = (STATE.scores && STATE.scores.ai) || 0;

                // Detect table reset (scores went down) -> sync silently
                if (pScore < lastScores.player || aScore < lastScores.ai) {
                    lastScores.player = pScore;
                    lastScores.ai = aScore;
                }

                const pDelta = pScore - lastScores.player;
                const aDelta = aScore - lastScores.ai;
                const turnChanged = STATE.currentTurn && STATE.currentTurn !== lastAnnouncedTurn;

                if (pDelta > 0 || aDelta > 0) {
                    lastScores.player = pScore;
                    lastScores.ai = aScore;
                    lastAnnouncedTurn = STATE.currentTurn;

                    const parts = [];
                    if (pDelta > 0) {
                        const pName = getActiveSpeakerName('player');
                        parts.push(`${pDelta === 1 ? 'un punto' : pDelta + ' puntos'} para ${pName}`);
                    }
                    if (aDelta > 0) {
                        const aName = getActiveSpeakerName('ai');
                        parts.push(`${aDelta === 1 ? 'un punto' : aDelta + ' puntos'} para ${aName}`);
                    }
                    announcePointsAndTurn(parts.join('. '), STATE.currentTurn);
                } else if (turnChanged) {
                    lastAnnouncedTurn = STATE.currentTurn;
                    announceTurn(STATE.currentTurn);
                }
            } else {
                lastAnnouncedTurn = null;
                lastScores.player = 0;
                lastScores.ai = 0;
            }
        }

        // Hook finishTurn so announcement starts IMMEDIATELY (no 250ms lag)
        if (typeof window.finishTurn === 'function' && !window.finishTurn._voiceWrapped) {
            const origFinishTurn = window.finishTurn;
            window.finishTurn = function () {
                const res = origFinishTurn.apply(this, arguments);
                checkAndAnnounceTurnChange();
                return res;
            };
            window.finishTurn._voiceWrapped = true;
        }

        // Hook executeShotForce so AI waits until points + "Tira <AI>" finishes speaking
        if (typeof window.executeShotForce === 'function' && !window.executeShotForce._voiceWrapped) {
            const origExecuteShotForce = window.executeShotForce;
            window.executeShotForce = function () {
                const args = arguments;
                const isLiveAIShot =
                    STATE.currentTurn === 'ai' &&
                    !STATE.trickDemoRunning &&
                    !STATE.isInstantReplay &&
                    (STATE.gameMode === 'carambola' || STATE.gameMode === 'casin');

                if (isLiveAIShot) {
                    checkAndAnnounceTurnChange();
                    if (voiceAnnouncementBusy) {
                        pendingAIShot = () => {
                            if (STATE.currentTurn === 'ai' && !STATE.shotInProgress && !STATE.trickDemoRunning) {
                                origExecuteShotForce.apply(this, args);
                            }
                        };
                        return;
                    }
                }
                return origExecuteShotForce.apply(this, args);
            };
            window.executeShotForce._voiceWrapped = true;
        }

        window.addEventListener('pointerdown', () => {
            if (!audioUnlocked) {
                audioUnlocked = true;
                if (STATE.currentTurn && lastAnnouncedTurn === null) {
                    lastAnnouncedTurn = STATE.currentTurn;
                    announceTurn(STATE.currentTurn);
                }
            }
        });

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
                setVoiceBusy(false);
            }
        });
        if (vcrGroup) {
            vcrGroup.appendChild(voiceBtn);
        } else {
            voiceBtn.style.cssText = 'position:fixed;bottom:58px;right:14px;z-index:950;';
            document.body.appendChild(voiceBtn);
        }

        // 5. DEFAULT VELOCIDAD TO 100% ON LOAD (user can lower anytime)
        function setDefaultSpeed100() {
            const sliders = Array.from(document.querySelectorAll('header input[type="range"], input[type="range"]'));
            const velSlider = sliders.find(el =>
                /vel|speed/i.test(el.id + ' ' + el.name + ' ' + (el.title || '') + ' ' + (el.getAttribute('oninput') || ''))
            ) || sliders[0];

            if (velSlider) {
                const maxVal = parseFloat(velSlider.max) || 100;
                velSlider.value = maxVal <= 2 ? 1.0 : 100;
                velSlider.dispatchEvent(new Event('input', { bubbles: true }));
                velSlider.dispatchEvent(new Event('change', { bubbles: true }));
            }
            if (typeof STATE.motionSpeed !== 'undefined') STATE.motionSpeed = 1.0;
        }
        setDefaultSpeed100();
        setTimeout(setDefaultSpeed100, 150);

        // 6. CUE UNLOCK ON REINICIAR / MODE SWITCH (leaves Trucos auto-demo untouched)
        function forceUnlockCueState() {
            pendingAIShot = null;
            setVoiceBusy(false);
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
                    b.vx = 0; b.vy = 0; b.spinX = 0; b.spinY = 0;
                });
            }
        }

        document.addEventListener('click', (e) => {
            const b = e.target && e.target.closest ? e.target.closest('button') : null;
            if (!b) return;
            const txt = (b.textContent || '').trim().toLowerCase();
            if (txt.includes('reiniciar') || txt === 'carambola' || txt === 'casín' || txt === 'casin' || txt === 'clases') {
                forceUnlockCueState();
                setTimeout(forceUnlockCueState, 80);
            }
        }, true);

        // SINGLE LIGHTWEIGHT 250ms TICKER (handles Rail Spacer, Voice Announcer, & Stuck-Cue Watchdog)
        let stillTicks = 0;
        setInterval(() => {
            // A) Voice points + spaced turn announcer (backup ticker)
            checkAndAnnounceTurnChange();

            // B) Rail spacer button visibility
            const canUseSpacer =
                !STATE.shotInProgress &&
                !STATE.aiThinking &&
                !STATE.trickDemoRunning &&
                !STATE.isInstantReplay &&
                (
                    STATE.gameMode === 'carambola' ||
                    STATE.gameMode === 'casin' ||
                    STATE.gameMode === 'clases' ||
                    (STATE.gameMode === 'trucos' && STATE.trickTryMode)
                ) &&
                STATE.currentTurn === 'player';

            if (!canUseSpacer) {
                btn.style.display = 'none';
            } else {
                const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                if (!cue) {
                    btn.style.display = 'none';
                } else {
                    const prox = getRailProximity(cue);
                    btn.style.display = (prox.nearLeft || prox.nearRight || prox.nearTop || prox.nearBottom) ? 'flex' : 'none';
                }
            }

            // C) Stuck-flag watchdog (only clears after 2.5s of zero motion)
            const stuckFlag = STATE.trickDemoRunning || STATE.isInstantReplay || STATE.shotInProgress;
            if (!stuckFlag) {
                stillTicks = 0;
            } else {
                const anyMoving = Array.isArray(STATE.balls) && STATE.balls.some(b =>
                    Math.hypot(b.vx || 0, b.vy || 0) > 0.08
                );
                if (!anyMoving && !STATE.aiCueVisible) {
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
            }
        }, 250);

        // 7. SIMPLIFIED BILINGUAL RULES MODAL (CARAMBOLA & CASÍN — ES / EN)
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

        // 8. START GATE OVERLAY (BLOCKS PLAY UNTIL FULLSCREEN & RESIZE ARE COMPLETE) + TOGGLE (⛶)
        let playLocked = !document.fullscreenElement;

        // Block keyboard/mouse play actions while start gate is up
        function blockWhileLocked(e) {
            if (!playLocked) return;
            if (e.target && e.target.closest && e.target.closest('#bt-start-gate')) return;
            e.preventDefault();
            e.stopImmediatePropagation();
        }
        window.addEventListener('mousedown', blockWhileLocked, true);
        window.addEventListener('mouseup', blockWhileLocked, true);
        window.addEventListener('touchstart', blockWhileLocked, true);
        window.addEventListener('keydown', blockWhileLocked, true);

        const gateStyle = document.createElement('style');
        gateStyle.textContent = `
            #bt-start-gate {
                position: fixed;
                inset: 0;
                z-index: 3000;
                background: rgba(14, 7, 3, 0.86);
                backdrop-filter: blur(4px);
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
                font-family: Inter, system-ui, -apple-system, sans-serif;
            }
            .bt-gate-card {
                background: linear-gradient(180deg, #2a170c 0%, #150b05 100%);
                border: 2px solid #d4af37;
                border-radius: 12px;
                padding: 28px 34px;
                max-width: 440px;
                width: 92vw;
                text-align: center;
                color: #f5e8ce;
                box-shadow: 0 22px 60px rgba(0, 0, 0, 0.9);
            }
            .bt-gate-title {
                font-size: 24px;
                font-weight: 900;
                color: #f5d27a;
                letter-spacing: 1px;
                margin: 0 0 6px 0;
            }
            .bt-gate-sub {
                font-size: 13px;
                color: #d7c099;
                font-style: italic;
                margin: 0 0 22px 0;
            }
            .bt-gate-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                width: 100%;
                padding: 13px 20px;
                font-size: 15px;
                font-weight: 800;
                letter-spacing: 0.5px;
                color: #170c05;
                background: linear-gradient(180deg, #f1cf68 0%, #c4972a 100%);
                border: 2px solid #fff0b8;
                border-radius: 8px;
                cursor: pointer;
                box-shadow: 0 6px 20px rgba(0, 0, 0, 0.55);
                transition: transform 0.12s ease, filter 0.12s ease;
            }
            .bt-gate-btn:hover {
                filter: brightness(1.08);
                transform: scale(1.02);
            }
            .bt-gate-btn:disabled {
                opacity: 0.7;
                cursor: wait;
                transform: none;
            }
            .bt-gate-skip {
                display: inline-block;
                margin-top: 14px;
                background: none;
                border: none;
                color: #b79c73;
                font-size: 12px;
                text-decoration: underline;
                cursor: pointer;
            }
            .bt-gate-skip:hover { color: #f5d27a; }
        `;
        document.head.appendChild(gateStyle);

        const startGate = document.createElement('div');
        startGate.id = 'bt-start-gate';
        startGate.innerHTML = `
            <div class="bt-gate-card">
                <div class="bt-gate-title">🎱 BAR EL TURISTA</div>
                <div class="bt-gate-sub">"Juegue suave, que las bolas no son bueyes ni los tacos son picana."</div>
                <button type="button" class="bt-gate-btn" id="bt-enter-fs">⛶ JUGAR EN PANTALLA COMPLETA</button>
                <button type="button" class="bt-gate-skip" id="bt-skip-fs">Jugar en ventana normal</button>
            </div>
        `;

        function unlockGameAfterLayout() {
            resizeCanvasDisplay();
            setTimeout(() => {
                resizeCanvasDisplay();
                playLocked = false;
                if (startGate.parentNode) startGate.remove();
                audioUnlocked = true;
                if (STATE.currentTurn && lastAnnouncedTurn === null) {
                    lastAnnouncedTurn = STATE.currentTurn;
                    announceTurn(STATE.currentTurn);
                }
            }, 180);
        }

        if (playLocked) {
            document.body.appendChild(startGate);

            const enterBtn = document.getElementById('bt-enter-fs');
            const skipBtn = document.getElementById('bt-skip-fs');
            let finishing = false;

            function finishGate() {
                if (finishing) return;
                finishing = true;
                unlockGameAfterLayout();
            }

            enterBtn.addEventListener('click', () => {
                if (finishing) return;
                enterBtn.disabled = true;
                enterBtn.textContent = '⏳ Preparando mesa...';

                const el = document.documentElement;
                if (el.requestFullscreen) {
                    const onFsReady = () => {
                        document.removeEventListener('fullscreenchange', onFsReady);
                        finishGate();
                    };
                    document.addEventListener('fullscreenchange', onFsReady);
                    // Safety fallback if browser declines or takes too long
                    setTimeout(() => {
                        document.removeEventListener('fullscreenchange', onFsReady);
                        finishGate();
                    }, 900);

                    el.requestFullscreen().catch(() => {
                        document.removeEventListener('fullscreenchange', onFsReady);
                        finishGate();
                    });
                } else {
                    finishGate();
                }
            });

            skipBtn.addEventListener('click', () => {
                finishGate();
            });
        }

        function toggleFullscreen() {
            if (!document.fullscreenElement) {
                const el = document.documentElement;
                if (el.requestFullscreen) {
                    el.requestFullscreen().catch(() => {});
                }
            } else {
                if (document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                }
            }
        }

        const fsBtn = document.createElement('button');
        fsBtn.id = 'btn-fullscreen-toggle';
        fsBtn.type = 'button';
        fsBtn.className = 'btn-mode';
        fsBtn.textContent = document.fullscreenElement ? '🗗' : '⛶';
        fsBtn.title = 'Pantalla completa / Fullscreen';
        fsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleFullscreen();
        });

        document.addEventListener('fullscreenchange', () => {
            fsBtn.textContent = document.fullscreenElement ? '🗗' : '⛶';
            fsBtn.title = document.fullscreenElement ? 'Salir de pantalla completa / Exit Fullscreen' : 'Pantalla completa / Fullscreen';
        });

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
