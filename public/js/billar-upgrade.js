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

        // 0.5 RENAME DEFAULT/SAVED PLAYERS (Daniel Plada -> Daniel, Beto Linares -> Beto)
        (function normalizePlayerNames() {
            const RENAME_MAP = {
                'daniel plada': 'Daniel',
                'beto linares': 'Beto'
            };
            const mapName = (n) => {
                if (!n || typeof n !== 'string') return n;
                const mapped = RENAME_MAP[n.trim().toLowerCase()];
                return mapped || n;
            };

            let changed = false;
            if (typeof DEFAULT_OPPONENTS !== 'undefined' && Array.isArray(DEFAULT_OPPONENTS)) {
                DEFAULT_OPPONENTS.forEach(p => {
                    const nn = mapName(p.name);
                    if (nn !== p.name) { p.name = nn; changed = true; }
                });
            }
            if (Array.isArray(STATE.opponents)) {
                const seen = new Set();
                const cleaned = [];
                for (const p of STATE.opponents) {
                    const nn = mapName(p.name);
                    if (nn !== p.name) { p.name = nn; changed = true; }
                    const key = (p.name || '').trim().toLowerCase();
                    if (!seen.has(key)) {
                        seen.add(key);
                        cleaned.push(p);
                    } else {
                        changed = true;
                    }
                }
                STATE.opponents = cleaned;
            }
            if (STATE.playerName) {
                const nn = mapName(STATE.playerName);
                if (nn !== STATE.playerName) { STATE.playerName = nn; changed = true; }
            }
            if (STATE.aiName) {
                const nn = mapName(STATE.aiName);
                if (nn !== STATE.aiName) { STATE.aiName = nn; changed = true; }
            }
            if (changed) {
                if (typeof saveOpponents === 'function') saveOpponents();
                if (typeof savePlayerName === 'function') savePlayerName();
                if (typeof populatePlayerSelect === 'function') populatePlayerSelect();
                if (typeof populateOpponentSelect === 'function') populateOpponentSelect();
                if (typeof updateUI === 'function') updateUI();
            }
        })();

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

        const VOICE_KEY = 'bt_voice_name';

        function getSpanishVoicesSorted() {
            if (!('speechSynthesis' in window)) return [];
            const voices = window.speechSynthesis.getVoices() || [];
            const esVoices = voices.filter(v => (v.lang || '').toLowerCase().startsWith('es'));
            const maleHints = ['mateo', 'tomas', 'tomás', 'diego', 'jorge', 'carlos', 'raul', 'raúl', 'pablo', 'miguel', 'enrique', 'alonso', 'male', 'hombre'];

            function scoreVoice(v) {
                const lang = (v.lang || '').toLowerCase();
                const name = (v.name || '').toLowerCase();
                let s = 0;
                // Strict regional priority: Uruguay -> Argentina -> LatAm -> Spain last
                if (lang.includes('es-uy') || name.includes('uruguay') || name.includes('mateo')) s += 100;
                else if (lang.includes('es-ar') || name.includes('argentin') || name.includes('tomas') || name.includes('tomás')) s += 90;
                else if (lang.includes('es-419') || lang.includes('es-us') || lang.includes('es-mx') || lang.includes('es-cl') || lang.includes('es-uy') || name.includes('latino') || name.includes('estados unidos')) s += 60;
                else if (lang.includes('es-es') || name.includes('spain') || name.includes('españa')) s += 10;
                else s += 40;

                if (maleHints.some(h => name.includes(h))) s += 20;
                if (name.includes('natural') || name.includes('online')) s += 15;
                return s;
            }
            return esVoices.slice().sort((a, b) => scoreVoice(b) - scoreVoice(a));
        }

        function pickMaleSpanishVoice() {
            const sorted = getSpanishVoicesSorted();
            if (!sorted.length) return null;
            const savedName = localStorage.getItem(VOICE_KEY);
            if (savedName) {
                const match = sorted.find(v => v.name === savedName);
                if (match) return match;
            }
            return sorted[0];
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

        const KNOWN_AI_CLIPS = new Set(['daniel', 'beto']);
        let activeAudioEl = null;

        function stopActiveVoiceAudio() {
            if (activeAudioEl) {
                try { activeAudioEl.pause(); activeAudioEl.currentTime = 0; } catch (e) {}
                activeAudioEl = null;
            }
            if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
                window.speechSynthesis.cancel();
            }
        }

        function playClipSequence(keys, fallbackText, onDone) {
            if (!voiceEnabled || !audioUnlocked) {
                if (onDone) onDone();
                return;
            }
            stopActiveVoiceAudio();
            const list = Array.isArray(keys) ? keys.filter(Boolean) : [keys].filter(Boolean);
            if (!list.length) {
                if (fallbackText) speakPhrase(fallbackText, onDone);
                else if (onDone) onDone();
                return;
            }

            let idx = 0;
            function next() {
                if (idx >= list.length) {
                    activeAudioEl = null;
                    if (onDone) onDone();
                    return;
                }
                const key = list[idx++];
                const audio = new Audio(`./audio/${key}.mp3`);
                activeAudioEl = audio;
                let handled = false;
                const finishOne = () => {
                    if (handled) return;
                    handled = true;
                    next();
                };
                const failFallback = () => {
                    if (handled) return;
                    handled = true;
                    activeAudioEl = null;
                    // Never fall back to jarring browser TTS when Mateo MP3 clips are used
                    if (onDone) onDone();
                };
                audio.onended = finishOne;
                audio.onerror = failFallback;
                const p = audio.play();
                if (p && typeof p.catch === 'function') {
                    p.catch(failFallback);
                }
            }
            next();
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
            if (matchWinnerShown || !voiceEnabled || !audioUnlocked) {
                setVoiceBusy(false);
                return;
            }
            if (STATE.gameMode !== 'carambola' && STATE.gameMode !== 'casin') {
                setVoiceBusy(false);
                return;
            }

            setVoiceBusy(true);
            if (turn === 'player') {
                playClipSequence(['tu_turno'], 'Tu turno', () => {
                    setVoiceBusy(false);
                });
            } else {
                const aiName = getActiveSpeakerName('ai');
                const aiKey = (aiName || '').trim().toLowerCase();
                const clipKey = KNOWN_AI_CLIPS.has(aiKey) ? `tira_${aiKey}` : 'tira_rival';
                playClipSequence([clipKey], `Tira ${aiName}`, () => {
                    setVoiceBusy(false);
                });
            }
        }

        function announcePointsAndTurn(pointsText, nextTurn, clipKeys) {
            if (matchWinnerShown) { setVoiceBusy(false); return; }
            if (pendingTurnTimer) {
                clearTimeout(pendingTurnTimer);
                pendingTurnTimer = null;
            }
            if (!voiceEnabled || !audioUnlocked) {
                setVoiceBusy(false);
                return;
            }
            setVoiceBusy(true);
            const afterPts = () => {
                if (!nextTurn) {
                    setVoiceBusy(false);
                    return;
                }
                // Space out next turn announcement by 650ms after points for clarity
                pendingTurnTimer = setTimeout(() => {
                    pendingTurnTimer = null;
                    announceTurn(nextTurn);
                }, 650);
            };
            if (clipKeys && clipKeys.length) {
                playClipSequence(clipKeys, pointsText, afterPts);
            } else {
                speakPhrase(pointsText, afterPts);
            }
        }

        function checkAndAnnounceTurnChange() {
            if (STATE.waitingModeSelect || matchWinnerShown || STATE.isInstantReplay || STATE.trickDemoRunning) return;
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

                    if (STATE.gameMode === 'carambola') {
                        announcePointsAndTurn('Carambola', null, ['carambola']);
                    } else {
                        const parts = [];
                        const clips = [];
                        if (pDelta > 0) {
                            parts.push(`${pDelta === 1 ? 'un punto' : pDelta + ' puntos'} para vos`);
                            if (pDelta >= 1 && pDelta <= 16) clips.push(`pts_${pDelta}`, 'para_vos');
                        }
                        if (aDelta > 0) {
                            const aName = getActiveSpeakerName('ai');
                            parts.push(`${aDelta === 1 ? 'un punto' : aDelta + ' puntos'} para ${aName}`);
                            if (aDelta >= 1 && aDelta <= 16) clips.push(`pts_${aDelta}`, 'para_rival');
                        }
                        announcePointsAndTurn(parts.join('. '), STATE.currentTurn, clips.length ? clips : null);
                    }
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

        // Shot Breakdown Pill & Winner Banner Styles
        const scoreUiStyle = document.createElement('style');
        scoreUiStyle.textContent = `
            #btn-rail-spacer {
                margin-bottom: 25px !important;
            }
            #bt-shot-breakdown {
                position: fixed;
                bottom: 83px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 960;
                background: rgba(20, 10, 5, 0.92);
                border: 1px solid #d4af37;
                color: #f8ecd1;
                padding: 7px 14px;
                border-radius: 8px;
                font-family: Inter, system-ui, -apple-system, sans-serif;
                font-size: 13px;
                font-weight: 600;
                box-shadow: 0 6px 22px rgba(0, 0, 0, 0.65);
                display: none;
                max-width: 90vw;
                text-align: center;
                pointer-events: none;
            }
            #bt-shot-breakdown .bt-pts-pos { color: #7dff9b; font-weight: 800; }
            #bt-shot-breakdown .bt-pts-foul { color: #ff8585; font-weight: 800; }
            #bt-shot-breakdown .bt-pts-detail { color: #d7c099; font-weight: 500; font-size: 12px; margin-left: 6px; }
            #bt-winner-overlay {
                position: fixed;
                inset: 0;
                z-index: 2600;
                background: rgba(10, 5, 2, 0.82);
                display: none;
                align-items: center;
                justify-content: center;
                padding: 16px;
                font-family: Inter, system-ui, -apple-system, sans-serif;
            }
            .bt-winner-card {
                background: linear-gradient(180deg, #2b180c 0%, #150b05 100%);
                border: 2px solid #f5d27a;
                border-radius: 12px;
                padding: 26px 32px;
                max-width: 400px;
                width: 90vw;
                text-align: center;
                color: #f5e8ce;
                box-shadow: 0 20px 60px rgba(0,0,0,0.9);
            }
            .bt-winner-card h2 { margin: 0 0 8px 0; color: #f5d27a; font-size: 22px; }
            .bt-winner-card p { margin: 0 0 18px 0; font-size: 14px; color: #e2cfa9; }
            .bt-winner-btn {
                padding: 10px 20px;
                font-size: 14px;
                font-weight: 800;
                color: #170c05;
                background: linear-gradient(180deg, #f1cf68 0%, #c4972a 100%);
                border: 1px solid #fff0b8;
                border-radius: 7px;
                cursor: pointer;
            }
        `;
        document.head.appendChild(scoreUiStyle);

        const breakdownEl = document.createElement('div');
        breakdownEl.id = 'bt-shot-breakdown';
        document.body.appendChild(breakdownEl);

        const winnerOverlay = document.createElement('div');
        winnerOverlay.id = 'bt-winner-overlay';
        winnerOverlay.innerHTML = `
            <div class="bt-winner-card">
                <h2 id="bt-winner-title">🏆 ¡GANADOR!</h2>
                <p id="bt-winner-sub"></p>
                <button type="button" class="bt-winner-btn" id="bt-winner-restart">🔄 Nueva Partida</button> <button type="button" class="bt-winner-btn" id="bt-winner-arrime" style="margin-left:8px;background:#3a1a0e;color:#f5d27a;border-color:#c9a14a;">🎯 Arrime</button>
                <div id="bt-winner-vuelta-wrap" style="margin-top:12px;display:none;">
                    <button type="button" class="bt-winner-btn" id="bt-winner-vuelta" style="background:linear-gradient(180deg,#ff9f43 0%,#c96a12 100%);color:#170c05;border-color:#ffe0a8;">🍻 ¡Manda la Vuelta! (Invitar al Bar)</button>
                </div>
            </div>
        `;
        document.body.appendChild(winnerOverlay);

        let matchWinnerShown = false;
        const TARGET_SCORES = { casin: 60, carambola: 20 };

        document.getElementById('bt-winner-restart').addEventListener('click', () => {
            winnerOverlay.style.display = 'none';
            matchWinnerShown = false;
            STATE.isPaused = false;
            startNewMatchBySetting();
        });
        document.getElementById('bt-winner-arrime').addEventListener('click', () => { startArrime(); });

        let breakdownHideTimer = null;
        function showShotBreakdown(htmlText) {
            breakdownEl.innerHTML = htmlText;
            breakdownEl.style.display = 'block';
            if (breakdownHideTimer) clearTimeout(breakdownHideTimer);
            breakdownHideTimer = setTimeout(() => {
                breakdownEl.style.display = 'none';
            }, 6500);
        }

        function checkMatchWinner() {
            if (matchWinnerShown) return;
            const target = TARGET_SCORES[STATE.gameMode];
            if (!target || !STATE.scores) return;

            const pScore = STATE.scores.player || 0;
            const aScore = STATE.scores.ai || 0;
            if (pScore >= target || aScore >= target) {
                matchWinnerShown = true;
                pendingAIShot = null;
                if (pendingTurnTimer) {
                    clearTimeout(pendingTurnTimer);
                    pendingTurnTimer = null;
                }
                STATE.aiThinking = false;
                STATE.aiCueVisible = false;
                STATE.aiCuePullBack = 0;
                STATE.shotInProgress = false;
                STATE.isCharging = false;
                STATE.isPaused = true;
                if (Array.isArray(STATE.balls)) {
                    STATE.balls.forEach(b => { b.vx = 0; b.vy = 0; });
                }

                const winnerTurn = pScore >= target ? 'player' : 'ai';
                const winnerName = getActiveSpeakerName(winnerTurn);

                // Auto-adjust player skill % on match completion
                let skillNote = '';
                if (Array.isArray(STATE.opponents)) {
                    const pName = STATE.playerName || 'Jugador';
                    let pObj = STATE.opponents.find(p => p.name.toLowerCase() === pName.toLowerCase());
                    if (!pObj) {
                        pObj = { name: pName, skill: 50 };
                        STATE.opponents.unshift(pObj);
                    }
                    const aiObj = STATE.opponents.find(p => p.name.toLowerCase() === (STATE.aiName || '').toLowerCase());
                    const oldSkill = pObj.skill;
                    let delta = 0;
                    if (winnerTurn === 'player') {
                        delta = (aiObj && aiObj.skill > oldSkill) ? 3 : 2;
                    } else {
                        delta = -1;
                    }
                    const newSkill = Math.max(10, Math.min(100, oldSkill + delta));
                    pObj.skill = newSkill;
                    if (typeof saveOpponents === 'function') saveOpponents();
                    if (typeof populatePlayerSelect === 'function') populatePlayerSelect();
                    if (typeof populateOpponentSelect === 'function') populateOpponentSelect();

                    if (newSkill !== oldSkill) {
                        const sign = delta > 0 ? `+${delta}%` : `${delta}%`;
                        const arrow = delta > 0 ? '📈' : '📉';
                        skillNote = `\n${arrow} Nivel de ${pObj.name}: ${oldSkill}% → ${newSkill}% (${sign})`;
                    }
                }

                let prizeNote = '';
                const vueltaWrap = document.getElementById('bt-winner-vuelta-wrap');
                const isPurseMatch = (window.BT_STAKES_MODE || 'purse') === 'purse';
                if (winnerTurn === 'player') {
                    if (isPurseMatch) {
                        const margin = pScore - aScore;
                        const isBigWin = (STATE.gameMode === 'casin' && margin >= 15) || (STATE.gameMode === 'carambola' && margin >= 5);
                        const prize = isBigWin ? 25.00 : 15.00;
                        if (typeof window.addBarPesos === 'function') window.addBarPesos(prize);
                        prizeNote = isBigWin
                            ? `
💰 ¡GRAN POZO! Ganaste $${prize.toFixed(2)} pesos — ¡ideal para mandar la vuelta!`
                            : `
💰 ¡POZO GANADO! Sumaste $${prize.toFixed(2)} pesos para gastar en el bar.`;
                        if (vueltaWrap) vueltaWrap.style.display = 'block';
                    } else {
                        prizeNote = `
🤝 Partida Amateur (sin pozo). ¡Cambiá a "Por Plata" para jugar por el pozo!`;
                        if (vueltaWrap) vueltaWrap.style.display = 'none';
                    }
                } else {
                    if (isPurseMatch) {
                        prizeNote = `
💰 Pozo perdido contra la crema del bar.`;
                    }
                    if (vueltaWrap) vueltaWrap.style.display = 'none';
                }

                document.getElementById('bt-winner-title').textContent = `🏆 ¡Ganó ${winnerName}!`;
                document.getElementById('bt-winner-sub').style.whiteSpace = 'pre-line';
                document.getElementById('bt-winner-sub').textContent =
                    `Partida a ${target} puntos — ${getActiveSpeakerName('player')}: ${pScore} | ${getActiveSpeakerName('ai')}: ${aScore}${skillNote}${prizeNote}`;
                winnerOverlay.style.display = 'flex';
                playClipSequence([winnerTurn === 'player' ? 'ganaste_partida' : 'gano_partida_rival'], `Partida terminada. Ganó ${winnerName}.`);
            }
        }

        // Hook finishTurn so announcement + Casín/Carambola score breakdown run IMMEDIATELY
        if (typeof window.finishTurn === 'function' && !window.finishTurn._voiceWrapped) {
            const origFinishTurn = window.finishTurn;
            window.finishTurn = function () {
                if (arrimeActive && !STATE.trickDemoRunning &&
                    (STATE.gameMode === 'carambola' || STATE.gameMode === 'casin')) {
                    STATE.shotInProgress = false;
                    evaluateArrimeResult();
                    return;
                }
                const preShooter = STATE.currentTurn;
                const preP = (STATE.scores && STATE.scores.player) || 0;
                const preA = (STATE.scores && STATE.scores.ai) || 0;
                const prePins = Array.isArray(STATE.pinsFallenThisTurn) ? STATE.pinsFallenThisTurn.slice() : [];
                const preFoulPin = !!STATE.cueHitPinFoul;
                const preFirstHit = STATE.firstBallHit;
                const mode = STATE.gameMode;

                // Detect who hit the red ball before origFinishTurn clears/resets anything
                let redHitInfo = 'Ninguna';
                if (Array.isArray(STATE.balls)) {
                    const cueBall = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : null;
                    const redBall = STATE.balls.find(b => b && b.type === 'red');
                    const oppBall = STATE.balls.find(b => b && b !== cueBall && b !== redBall);

                    const hitSetHas = (ball, target) => {
                        if (!ball || !target || !ball.hasCollidedThisTurn) return false;
                        return ball.hasCollidedThisTurn.has(target) ||
                               ball.hasCollidedThisTurn.has(target.type) ||
                               ball.hasCollidedThisTurn.has(target.color);
                    };

                    const cueHitRed = hitSetHas(cueBall, redBall) || hitSetHas(redBall, cueBall);
                    const oppHitRed = hitSetHas(oppBall, redBall) || hitSetHas(redBall, oppBall);

                    if (cueHitRed && oppHitRed) redHitInfo = 'Ambas (Propia 4 + Contraria 3)';
                    else if (cueHitRed) redHitInfo = 'Propia → Roja (Carambola 4)';
                    else if (oppHitRed) redHitInfo = 'Contraria → Roja (Casín 3)';
                }

                const res = origFinishTurn.apply(this, arguments);

                if (!STATE.isInstantReplay && !STATE.trickDemoRunning && (mode === 'casin' || mode === 'carambola')) {
                    const postP = (STATE.scores && STATE.scores.player) || 0;
                    const postA = (STATE.scores && STATE.scores.ai) || 0;
                    const pDelta = postP - preP;
                    const aDelta = postA - preA;
                    const shooterName = getActiveSpeakerName(preShooter);
                    const isFoulAward =
                        (preShooter === 'player' && aDelta > 0) ||
                        (preShooter === 'ai' && pDelta > 0);
                    const awardedTo = pDelta > 0 ? getActiveSpeakerName('player') : (aDelta > 0 ? getActiveSpeakerName('ai') : '-');
                    const awardedPts = pDelta > 0 ? pDelta : (aDelta > 0 ? aDelta : 0);

                    let detailSummary = '';

                    if (mode === 'casin') {
                        const redFallen = prePins.filter(p => p && p.isCenter).length;
                        const whiteFallen = prePins.length - redFallen;
                        const details = [];

                        if (preFoulPin) details.push('Falta: bola propia tocó palito');
                        else if (!preFirstHit) details.push('Falta: no tocó bola contraria');

                        if (whiteFallen > 0) details.push(`${whiteFallen} blanco${whiteFallen > 1 ? 's' : ''}`);
                        if (redFallen > 0) details.push(whiteFallen === 0 ? 'rojo solo' : '1 rojo');
                        if (redHitInfo !== 'Ninguna') details.push(redHitInfo);

                        detailSummary = details.length ? details.join(' + ') : 'sin palitos';
                        const detailStr = `(${detailSummary})`;

                        if (awardedPts > 0) {
                            const cls = isFoulAward ? 'bt-pts-foul' : 'bt-pts-pos';
                            const label = isFoulAward ? `FALTA de ${shooterName} → +${awardedPts} pts para ${awardedTo}` : `+${awardedPts} pts para ${awardedTo}`;
                            showShotBreakdown(`<span class="${cls}">${label}</span><span class="bt-pts-detail">${detailStr}</span>`);
                        } else {
                            showShotBreakdown(`<span>${shooterName}: 0 pts</span><span class="bt-pts-detail">${detailStr}</span>`);
                        }
                    } else if (mode === 'carambola') {
                        detailSummary = awardedPts > 0 ? 'Carambola' : 'Fallo';
                        if (awardedPts > 0) {
                            showShotBreakdown(`<span class="bt-pts-pos">+${awardedPts} Carambola para ${awardedTo}</span>`);
                        }
                    }

                    // Append to localStorage score log for testing
                    appendScoreLog({
                        time: new Date().toLocaleTimeString('es-UY', { hour12: false }),
                        mode: mode === 'casin' ? 'Casín' : 'Carambola',
                        shooter: shooterName,
                        pts: awardedPts,
                        awardedTo,
                        foul: isFoulAward,
                        redHit: mode === 'casin' ? redHitInfo : '-',
                        details: detailSummary,
                        score: `${getActiveSpeakerName('player')} ${postP} - ${postA} ${getActiveSpeakerName('ai')}`
                    });

                    checkMatchWinner();
                }

                if (!matchWinnerShown) checkAndAnnounceTurnChange();
                return res;
            };
            window.finishTurn._voiceWrapped = true;
        }


        function drawArrimeVisualGuide() {
            const c = canvas.getContext('2d');
            if (!c) return;
            const now = performance.now() * 0.004;
            const pulse = 0.55 + 0.45 * Math.sin(now);
            const playX = TABLE.OFFSET_X + TABLE.RAIL;
            const playY = TABLE.OFFSET_Y + TABLE.RAIL;
            const playW = TABLE.PLAY_W;
            const playH = TABLE.PLAY_H;
            const midY = playY + playH / 2;

            c.save();

            // 1. Pulsing highlight on LEFT rail (bounce target)
            const leftGrad = c.createLinearGradient(playX, 0, playX + 26, 0);
            leftGrad.addColorStop(0, `rgba(0, 220, 255, ${0.42 * pulse})`);
            leftGrad.addColorStop(1, 'rgba(0, 220, 255, 0)');
            c.fillStyle = leftGrad;
            c.fillRect(playX, playY, 26, playH);

            c.strokeStyle = `rgba(0, 230, 255, ${0.55 + 0.4 * pulse})`;
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(playX + 1.5, playY + 4);
            c.lineTo(playX + 1.5, playY + playH - 4);
            c.stroke();

            // 2. Pulsing highlight on RIGHT rail (finish target)
            const rightX = playX + playW;
            const rightGrad = c.createLinearGradient(rightX, 0, rightX - 34, 0);
            rightGrad.addColorStop(0, `rgba(125, 255, 155, ${0.42 * pulse})`);
            rightGrad.addColorStop(1, 'rgba(125, 255, 155, 0)');
            c.fillStyle = rightGrad;
            c.fillRect(rightX - 34, playY, 34, playH);

            c.strokeStyle = `rgba(125, 255, 155, ${0.55 + 0.4 * pulse})`;
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(rightX - 1.5, playY + 4);
            c.lineTo(rightX - 1.5, playY + playH - 4);
            c.stroke();

            // Vertical rail labels
            c.font = 'bold 11px Inter, system-ui, sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';

            c.save();
            c.translate(playX + 15, midY);
            c.rotate(-Math.PI / 2);
            c.fillStyle = 'rgba(0, 235, 255, 0.92)';
            c.fillText('① REBOTÁ ACÁ', 0, 0);
            c.restore();

            c.save();
            c.translate(rightX - 15, midY);
            c.rotate(Math.PI / 2);
            c.fillStyle = 'rgba(140, 255, 165, 0.92)';
            c.fillText('② VOLVÉ LO MÁS CERCA', 0, 0);
            c.restore();

            // 2.5 Show both player & opponent name labels next to their balls during Arrime
            const { pBall, aBall } = getPlayerAndAIBalls();
            const pLabel = getActiveSpeakerName('player');
            const aLabel = getActiveSpeakerName('ai');
            c.font = 'bold 11px Inter, system-ui, sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            if (pBall) {
                c.fillStyle = 'rgba(18, 9, 4, 0.78)';
                c.fillRect(pBall.x - 36, pBall.y - pBall.r - 21, 72, 16);
                c.fillStyle = '#f5d27a';
                c.fillText(pLabel, pBall.x, pBall.y - pBall.r - 13);
            }
            if (aBall) {
                c.fillStyle = 'rgba(18, 9, 4, 0.78)';
                c.fillRect(aBall.x - 36, aBall.y + pBall.r + 5, 72, 16);
                c.fillStyle = '#ff9e9e';
                c.fillText(aLabel, aBall.x, aBall.y + aBall.r + 13);
            }

            // 3. Before the shot: opponent's cue lined up + animated flow arrows + explanation banner
            if (!STATE.shotInProgress) {
                // Draw opponent's cue stick lined up behind aBall (pulls back as player charges)
                if (aBall) {
                    const aiPull = 24 + (STATE.isCharging ? Math.min(34, STATE.power * 1.15) : (2 + Math.sin(now * 1.4) * 2));
                    const cueLen = 240;
                    const sx = aBall.x + aiPull;
                    const sy = aBall.y;
                    const ex = sx + cueLen;
                    const ey = sy;

                    c.save();
                    c.lineCap = 'round';
                    c.lineWidth = 5.5; c.strokeStyle = 'rgba(0,0,0,0.3)';
                    c.beginPath(); c.moveTo(sx + 8, sy + 4); c.lineTo(ex + 4, ey + 4); c.stroke();

                    c.lineWidth = 5.5; c.strokeStyle = '#4a1212';
                    c.beginPath(); c.moveTo(sx + 90, sy); c.lineTo(ex, ey); c.stroke();

                    c.lineWidth = 3.8; c.strokeStyle = '#e3c69c';
                    c.beginPath(); c.moveTo(sx + 8, sy); c.lineTo(sx + 140, sy); c.stroke();

                    c.lineWidth = 3.0; c.strokeStyle = '#ffffff';
                    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 7, sy); c.stroke();

                    c.lineWidth = 3.0; c.strokeStyle = '#0066cc';
                    c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + 2, sy); c.stroke();
                    c.restore();
                }
                if (pBall) {
                    const y1 = pBall.y;
                    const y2 = pBall.y + 18;
                    const dashOff = (performance.now() * 0.04) % 18;

                    // Outbound arrow (to left rail)
                    c.setLineDash([8, 6]);
                    c.lineDashOffset = dashOff;
                    c.strokeStyle = 'rgba(0, 230, 255, 0.72)';
                    c.lineWidth = 2;
                    c.beginPath();
                    c.moveTo(pBall.x - pBall.r - 6, y1);
                    c.lineTo(playX + 14, y1);
                    c.stroke();

                    // Return arrow (back toward right rail)
                    c.lineDashOffset = -dashOff;
                    c.strokeStyle = 'rgba(125, 255, 155, 0.72)';
                    c.beginPath();
                    c.moveTo(playX + 14, y2);
                    c.lineTo(rightX - 24, y2);
                    c.stroke();
                    c.setLineDash([]);

                    // Arrowheads
                    c.fillStyle = 'rgba(0, 230, 255, 0.85)';
                    c.beginPath();
                    c.moveTo(playX + 8, y1);
                    c.lineTo(playX + 18, y1 - 5);
                    c.lineTo(playX + 18, y1 + 5);
                    c.closePath();
                    c.fill();

                    c.fillStyle = 'rgba(125, 255, 155, 0.85)';
                    c.beginPath();
                    c.moveTo(rightX - 18, y2);
                    c.lineTo(rightX - 28, y2 - 5);
                    c.lineTo(rightX - 28, y2 + 5);
                    c.closePath();
                    c.fill();
                }

                // Clear top-of-felt banner explaining Arrime for newcomers
                const bannerW = Math.min(playW - 40, 560);
                const bannerH = 40;
                const bx = playX + (playW - bannerW) / 2;
                const by = playY + 10;

                c.fillStyle = 'rgba(18, 9, 4, 0.84)';
                c.strokeStyle = 'rgba(212, 175, 55, 0.85)';
                c.lineWidth = 1.5;
                c.beginPath();
                c.roundRect ? c.roundRect(bx, by, bannerW, bannerH, 8) : c.rect(bx, by, bannerW, bannerH);
                c.fill();
                c.stroke();

                c.fillStyle = '#f5d27a';
                c.font = 'bold 12px Inter, system-ui, sans-serif';
                c.textAlign = 'center';
                c.fillText('🎯 ARRIME (Sorteo de Salida) — Taco fijo: solo regulá la fuerza', playX + playW / 2, by + 14);
                c.fillStyle = '#e6d3ad';
                c.font = '11px Inter, system-ui, sans-serif';
                c.fillText('① Rebotá en la banda izquierda   →   ② Quien vuelva más cerca de la derecha elige quién empieza', playX + playW / 2, by + 30);
            }

            c.restore();
        }

        // Hide AI cue during draw() while voice announcement is still speaking + track Arrime left-rail bounce
        if (typeof window.draw === 'function' && !window.draw._voiceCueWrapped) {
            const origDraw = window.draw;
            window.draw = function () {
                if (typeof arrimeActive !== 'undefined' && arrimeActive && STATE.shotInProgress && Array.isArray(STATE.balls)) {
                    const { pBall, aBall } = getPlayerAndAIBalls();
                    const leftRail = TABLE.OFFSET_X + TABLE.RAIL + (pBall ? pBall.r : 11);
                    if (pBall && pBall.x <= leftRail + 10) arrimeTouchedLeft.player = true;
                    if (aBall && aBall.x <= leftRail + 10) arrimeTouchedLeft.ai = true;
                }
                const hideAICueNow = matchWinnerShown;
                if (hideAICueNow && STATE.aiCueVisible) {
                    STATE.aiCueVisible = false;
                    origDraw.apply(this, arguments);
                    STATE.aiCueVisible = true;
                    if (typeof arrimeActive !== 'undefined' && arrimeActive) drawArrimeVisualGuide();
                    return;
                }
                const out = origDraw.apply(this, arguments);
                if (typeof arrimeActive !== 'undefined' && arrimeActive) drawArrimeVisualGuide();
                return out;
            };
            window.draw._voiceCueWrapped = true;
        }

        // Hook executeShotForce:
        // - Blocks all shots after match is won
        // - Handles Arrime (Lag) simultaneous AI lag shot
        // - Delays AI cue animation & strike until announcer finishes speaking
        if (typeof window.executeShotForce === 'function' && !window.executeShotForce._voiceWrapped) {
            const origExecuteShotForce = window.executeShotForce;
            window.executeShotForce = function () {
                if (matchWinnerShown) return;

                const args = arguments;
                if (STATE.currentTurn === 'player' && !STATE.trickDemoRunning && (STATE.cueElevation || 0) > 4) {
                    if (typeof updateJuegueSuaveLight === 'function') {
                        updateJuegueSuaveLight(STATE.cueElevation, true);
                    }
                }

                // If in Arrime (lag) mode, player shoots and AI simultaneously shoots its lag shot
                if (arrimeActive && STATE.currentTurn === 'player' && !STATE.trickDemoRunning &&
                    (STATE.gameMode === 'carambola' || STATE.gameMode === 'casin')) {
                    const res = origExecuteShotForce.apply(this, args);
                    launchAIArrimeShot();
                    return res;
                }

                const isLiveAIShot =
                    STATE.currentTurn === 'ai' &&
                    !STATE.trickDemoRunning &&
                    !STATE.isInstantReplay &&
                    (STATE.gameMode === 'carambola' || STATE.gameMode === 'casin');

                if (isLiveAIShot) {
                    checkAndAnnounceTurnChange();
                    if (voiceAnnouncementBusy) {
                        const shotForce = args[0] || 10;
                        const shotAngle = args[1];
                        if (typeof shotAngle === 'number') STATE.aimAngle = shotAngle;
                        STATE.aiCueVisible = true;
                        STATE.aiCuePullBack = 0;

                        pendingAIShot = () => {
                            if (matchWinnerShown || STATE.currentTurn !== 'ai' || STATE.shotInProgress || STATE.trickDemoRunning) {
                                STATE.aiCueVisible = false;
                                STATE.aiCuePullBack = 0;
                                return;
                            }
                            if (typeof shotAngle === 'number') STATE.aimAngle = shotAngle;
                            const maxPull = Math.min(42, (shotForce / 24) * 42);
                            STATE.aiCueVisible = true;
                            STATE.aiCuePullBack = 0;

                            // Smooth delayed cue pull-back animation AFTER announcer finishes
                            let animStep = 0;
                            const animTimer = setInterval(() => {
                                if (matchWinnerShown || STATE.currentTurn !== 'ai' || STATE.shotInProgress) {
                                    clearInterval(animTimer);
                                    STATE.aiCueVisible = false;
                                    STATE.aiCuePullBack = 0;
                                    return;
                                }
                                animStep++;
                                if (animStep <= 12) {
                                    STATE.aiCuePullBack = (animStep / 12) * maxPull;
                                } else if (animStep <= 15) {
                                    STATE.aiCuePullBack *= 0.25;
                                } else {
                                    clearInterval(animTimer);
                                    STATE.aiCueVisible = false;
                                    STATE.aiCuePullBack = 0;
                                    origExecuteShotForce.apply(this, args);
                                }
                            }, 30);
                        };
                        return;
                    }
                }
                return origExecuteShotForce.apply(this, args);
            };
            window.executeShotForce._voiceWrapped = true;
        }

        STATE.waitingModeSelect = true;
        if (typeof setStatus === 'function') {
            setStatus('🎱 Tacos sobre la mesa — elegí Carambola, Casín, Clases o Trucos arriba para empezar.');
        }

        let htmlAudioWarmed = false;
        function warmHtmlAudio() {
            if (htmlAudioWarmed) return;
            htmlAudioWarmed = true;
            try {
                const a = new Audio('./audio/tu_turno.mp3');
                a.volume = 0;
                const p = a.play();
                if (p && typeof p.then === 'function') {
                    p.then(() => { a.pause(); a.currentTime = 0; }).catch(() => {});
                }
            } catch (e) {}
        }

        window.addEventListener('pointerdown', () => {
            warmHtmlAudio();
            startBarAmbientIfEnabled();
            if (!audioUnlocked) {
                audioUnlocked = true;
                if (!STATE.waitingModeSelect && STATE.currentTurn && lastAnnouncedTurn === null) {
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
            if (!voiceEnabled) {
                stopActiveVoiceAudio();
                setVoiceBusy(false);
            }
        });

        // =========================================================
        // 10. CUE ELEVATION (MASSÉ) CONTROL + Q/E SHORTCUTS
        // =========================================================
        STATE.cueElevation = 0;

        const elevBox = document.createElement('div');
        elevBox.id = 'bt-elev-box';
        elevBox.style.cssText = 'margin-top:10px;padding:8px;background:rgba(16,8,4,0.72);border:1px solid rgba(201,161,74,0.45);border-radius:8px;text-align:center;color:#f3e6cc;font-family:Inter,system-ui,sans-serif;font-size:11px;';
        elevBox.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <span style="font-weight:800;color:#f5d27a;">📐 Elevación</span>
                <span id="bt-elev-val" style="font-weight:800;color:#7dff9b;">0°</span>
            </div>
            <input type="range" id="bt-elev-slider" min="0" max="80" step="5" value="0" style="width:100%;accent-color:#d4af37;cursor:pointer;">
            <div style="font-size:10px;color:#b8a386;margin-top:2px;">Massé: subí + efecto Izq/Der (Q/E)</div>
        `;

        const spinLabelEl = document.getElementById('spinLabel');
        if (spinLabelEl && spinLabelEl.parentNode) {
            spinLabelEl.parentNode.appendChild(elevBox);
        } else {
            elevBox.style.cssText += 'position:fixed;left:12px;bottom:86px;width:132px;z-index:950;';
            document.body.appendChild(elevBox);
        }

        const elevSlider = document.getElementById('bt-elev-slider');
        const elevVal = document.getElementById('bt-elev-val');

        // Old-School Bar Plaque ("JUEGUE SUAVE") with Horizontal Vintage Amber Tube LED Lamp
        const totoStyle = document.createElement('style');
        totoStyle.textContent = `
            /* Ensure any Aplausos / Applause banner always sits cleanly ON TOP of the Juegue Suave lamp */
            #applause-banner, #aplausos, .applause-banner, .aplausos-banner,
            [id*="aplaus"], [id*="applaus"], [class*="aplaus"], [class*="applaus"] {
                z-index: 995 !important;
                position: fixed !important;
                top: 66px !important;
                left: 50% !important;
                transform: translateX(-50%) !important;
                pointer-events: none !important;
            }
            #bt-juegue-suave-sign {
                position: fixed;
                top: 96px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 935;
                display: flex;
                flex-direction: column;
                align-items: center;
                pointer-events: none;
                font-family: Georgia, 'Times New Roman', serif;
                user-select: none;
            }
            .bt-tube-lamp-wrap {
                display: flex;
                flex-direction: column;
                align-items: center;
                margin-bottom: 3px;
                position: relative;
            }
            .bt-tube-cord {
                width: 2px;
                height: 7px;
                background: #8c2318;
            }
            .bt-tube-socket {
                width: 14px;
                height: 9px;
                background: linear-gradient(90deg, #6e4f1d 0%, #f0cf7b 50%, #6e4f1d 100%);
                border: 1px solid #3c260b;
                border-radius: 2px 2px 1px 1px;
                margin-bottom: -2px;
                z-index: 2;
            }
            .bt-tube-glass {
                width: 168px;
                height: 9px;
                border-radius: 6px;
                background: linear-gradient(180deg, #fff3c4 0%, #ffaa2b 45%, #d96b00 100%);
                border: 1px solid rgba(255, 226, 145, 0.85);
                box-shadow:
                    0 0 10px 2px rgba(255, 162, 24, 0.72),
                    0 0 22px 6px rgba(255, 125, 0, 0.35),
                    inset 0 1px 2px rgba(255, 255, 255, 0.85);
                position: relative;
                transition: background 0.15s ease, box-shadow 0.15s ease;
            }
            .bt-tube-glass::before,
            .bt-tube-glass::after {
                content: '';
                position: absolute;
                top: 1px;
                bottom: 1px;
                width: 2px;
                background: rgba(255, 255, 240, 0.9);
            }
            .bt-tube-glass::before { left: 24%; }
            .bt-tube-glass::after { right: 24%; }
            .bt-plaque-plate {
                background: linear-gradient(180deg, #6b3e1b 0%, #3d210c 55%, #231105 100%);
                border: 1.5px solid #d4a84f;
                border-radius: 14px;
                padding: 3px 18px;
                color: #fce7b2;
                font-size: 11px;
                font-weight: 700;
                letter-spacing: 1.1px;
                text-transform: uppercase;
                box-shadow: 0 -2px 12px rgba(255, 160, 20, 0.28), 0 4px 14px rgba(0, 0, 0, 0.65);
                white-space: nowrap;
                text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
            }
            .bt-toto-sub {
                display: none;
                font-family: Inter, system-ui, sans-serif;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.4px;
                margin-top: 2px;
                padding: 1px 7px;
                border-radius: 4px;
                background: rgba(25, 8, 4, 0.92);
                border: 1px solid #ff6b6b;
                color: #ffd57a;
            }
            @keyframes btTubeBlinkAmber {
                0%, 100% {
                    background: linear-gradient(180deg, #fffbe0 0%, #ffbe3b 45%, #e67e00 100%);
                    box-shadow: 0 0 16px 4px rgba(255, 180, 30, 0.95), 0 0 30px 10px rgba(255, 140, 0, 0.48);
                }
                50% {
                    background: linear-gradient(180deg, #a6762c 0%, #6b4110 50%, #3d2206 100%);
                    box-shadow: 0 0 4px 1px rgba(255, 160, 20, 0.25);
                }
            }
            @keyframes btTubeBlinkRed {
                0%, 100% {
                    background: linear-gradient(180deg, #ffe0e0 0%, #ff3333 45%, #a80000 100%);
                    box-shadow: 0 0 18px 5px rgba(255, 45, 45, 0.98), 0 0 34px 12px rgba(255, 30, 30, 0.52);
                }
                50% {
                    background: linear-gradient(180deg, #7d2626 0%, #3d0909 50%, #220404 100%);
                    box-shadow: 0 0 4px 1px rgba(255, 45, 45, 0.25);
                }
            }
            #bt-juegue-suave-sign.masse-warn .bt-tube-glass {
                animation: btTubeBlinkAmber 0.65s infinite;
            }
            #bt-juegue-suave-sign.masse-fuming .bt-tube-glass {
                animation: btTubeBlinkRed 0.34s infinite;
            }
            #bt-juegue-suave-sign.masse-fuming .bt-plaque-plate {
                border-color: #ff6b6b;
                color: #ffe3a8;
            }
            #bt-juegue-suave-sign.masse-warn .bt-toto-sub,
            #bt-juegue-suave-sign.masse-fuming .bt-toto-sub {
                display: block;
            }
        `;
        document.head.appendChild(totoStyle);

        const juegueSign = document.createElement('div');
        juegueSign.id = 'bt-juegue-suave-sign';
        juegueSign.innerHTML = `
            <div class="bt-tube-lamp-wrap">
                <div class="bt-tube-cord"></div>
                <div class="bt-tube-socket"></div>
                <div class="bt-tube-glass"></div>
            </div>
            <div class="bt-plaque-plate">✦ Juegue Suave ✦</div>
            <div class="bt-toto-sub" id="bt-toto-sub">😤 ¡Toto echa humo! ¡Cuidado el paño!</div>
        `;
        document.body.appendChild(juegueSign);
        function positionJuegueSign() {
            const header = document.querySelector('header');
            if (header) {
                const bottom = Math.ceil(header.getBoundingClientRect().bottom);
                juegueSign.style.top = Math.max(74, bottom + 4) + 'px';
            }
        }
        positionJuegueSign();
        setTimeout(positionJuegueSign, 250);
        window.addEventListener('resize', positionJuegueSign);
        document.addEventListener('fullscreenchange', () => setTimeout(positionJuegueSign, 120));
        const totoSubEl = document.getElementById('bt-toto-sub');
        let totoHoldTimer = null;

        function updateJuegueSuaveLight(elevDeg, holdAfterShot) {
            if (holdAfterShot) {
                if (totoHoldTimer) clearTimeout(totoHoldTimer);
                totoHoldTimer = setTimeout(() => {
                    totoHoldTimer = null;
                    updateJuegueSuaveLight(STATE.cueElevation || 0, false);
                }, 2400);
            } else if (totoHoldTimer && elevDeg <= 4) {
                return; // Keep blinking briefly right after a massé shot
            }

            juegueSign.classList.remove('masse-warn', 'masse-fuming');
            if (elevDeg >= 55) {
                juegueSign.classList.add('masse-fuming');
                if (totoSubEl) totoSubEl.textContent = '😤 ¡Toto está echando humo! ¡El paño!';
            } else if (elevDeg > 4) {
                juegueSign.classList.add('masse-warn');
                if (totoSubEl) totoSubEl.textContent = '⚠️ ¡Ojo el paño! Toto mirando...';
            }
        }

        function syncElevationUI() {
            const v = Math.max(0, Math.min(80, Math.round(STATE.cueElevation || 0)));
            STATE.cueElevation = v;
            if (elevSlider) elevSlider.value = v;
            if (elevVal) {
                elevVal.textContent = v + '°';
                elevVal.style.color = v >= 55 ? '#ff8585' : (v > 0 ? '#f5d27a' : '#7dff9b');
            }
            updateJuegueSuaveLight(v, false);
        }
        window.syncElevationUI = syncElevationUI;

        if (elevSlider) {
            elevSlider.addEventListener('input', () => {
                STATE.cueElevation = parseInt(elevSlider.value, 10) || 0;
                syncElevationUI();
            });
        }

        window.addEventListener('keydown', (e) => {
            if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
            if (STATE.currentTurn !== 'player' || STATE.shotInProgress || STATE.isPaused) return;
            if (e.key === 'e' || e.key === 'E') {
                STATE.cueElevation = Math.min(80, (STATE.cueElevation || 0) + 10);
                syncElevationUI();
            } else if (e.key === 'q' || e.key === 'Q') {
                STATE.cueElevation = Math.max(0, (STATE.cueElevation || 0) - 10);
                syncElevationUI();
            }
        });

        // Voice Picker Modal (choose & test Rioplatense / Spanish voices)
        const voicePickerOverlay = document.createElement('div');
        voicePickerOverlay.id = 'bt-voice-overlay';
        voicePickerOverlay.style.cssText = 'position:fixed;inset:0;z-index:2550;background:rgba(10,5,2,0.82);display:none;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif;';
        voicePickerOverlay.innerHTML = `
            <div id="bt-rules-modal" style="width:min(520px,95vw);max-height:82vh;">
                <div class="bt-rules-head">
                    <span class="bt-rules-title">🗣️ ELEGIR VOZ (Río de la Plata / Español)</span>
                    <button type="button" class="bt-close-btn" id="bt-voice-close">✕</button>
                </div>
                <div class="bt-rules-body" style="padding:14px 16px;">
                    <div style="font-size:12px;color:#d7c099;margin-bottom:10px;">
                        Tip: En <strong>Microsoft Edge</strong> tenés voces naturales gratis de <strong>Uruguay (Mateo)</strong> y <strong>Argentina (Tomás)</strong>.
                    </div>
                    <div id="bt-voice-list" style="display:flex;flex-direction:column;gap:6px;max-height:46vh;overflow-y:auto;"></div>
                </div>
            </div>
        `;
        document.body.appendChild(voicePickerOverlay);

        function renderVoiceList() {
            const listEl = document.getElementById('bt-voice-list');
            const voices = getSpanishVoicesSorted();
            if (!voices.length) {
                listEl.innerHTML = '<div style="color:#c8b596;padding:12px;text-align:center;">No se encontraron voces en español en este navegador.</div>';
                return;
            }
            const currentName = selectedVoice ? selectedVoice.name : '';
            listEl.innerHTML = voices.map((v, idx) => {
                const isSel = v.name === currentName;
                const badge = /es-uy/i.test(v.lang) ? '🇺🇾' : (/es-ar/i.test(v.lang) ? '🇦🇷' : (/es-es/i.test(v.lang) ? '🇪🇸' : '🌎'));
                return `
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:6px;background:${isSel ? 'rgba(201,161,74,0.22)' : 'rgba(255,255,255,0.04)'};border:1px solid ${isSel ? '#f5d27a' : 'rgba(201,161,74,0.25)'};">
                        <div style="font-size:12px;color:#f5e8ce;">
                            <strong>${badge} ${v.name}</strong>
                            <div style="font-size:10.5px;color:#b8a386;">${v.lang}</div>
                        </div>
                        <button type="button" class="bt-pill ${isSel ? 'active' : ''}" data-voice-idx="${idx}">${isSel ? '✓ Activa' : 'Probar y Usar'}</button>
                    </div>
                `;
            }).join('');

            listEl.querySelectorAll('[data-voice-idx]').forEach(btnEl => {
                btnEl.addEventListener('click', () => {
                    const v = voices[parseInt(btnEl.dataset.voiceIdx, 10)];
                    if (!v) return;
                    selectedVoice = v;
                    localStorage.setItem(VOICE_KEY, v.name);
                    audioUnlocked = true;
                    voiceEnabled = true;
                    voiceBtn.textContent = '🎙️';
                    voiceBtn.style.opacity = '1';
                    renderVoiceList();
                    speakPhrase(`Tira ${STATE.playerName || 'Mario'}. Tres puntos para Daniel.`);
                });
            });
        }

        voicePickerOverlay.addEventListener('click', (e) => {
            if (e.target === voicePickerOverlay || e.target.id === 'bt-voice-close') {
                voicePickerOverlay.style.display = 'none';
            }
        });

        const voicePickBtn = document.createElement('button');
        voicePickBtn.id = 'btn-voice-picker';
        voicePickBtn.type = 'button';
        voicePickBtn.className = 'btn-mode';
        voicePickBtn.textContent = '🗣️ Voz';
        voicePickBtn.title = 'Elegir acento / voz (Uruguay, Argentina, etc.)';
        voicePickBtn.addEventListener('click', () => {
            renderVoiceList();
            voicePickerOverlay.style.display = 'flex';
        });

        if (vcrGroup) {
            vcrGroup.appendChild(voiceBtn);
            vcrGroup.appendChild(voicePickBtn);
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
            matchWinnerShown = false;
            arrimeActive = false;
            STATE.arrimeActive = false;
            winnerOverlay.style.display = 'none';
            if (typeof arrimeOverlay !== 'undefined') arrimeOverlay.style.display = 'none';
            STATE.isPaused = false;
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
            if (txt.includes('trucos')) {
                STATE.waitingModeSelect = false;
                arrimeActive = false;
                STATE.arrimeActive = false;
                if (typeof arrimeOverlay !== 'undefined') arrimeOverlay.style.display = 'none';
            } else if (txt.includes('reiniciar') || txt === 'carambola' || txt === 'casín' || txt === 'casin' || txt === 'clases') {
                STATE.waitingModeSelect = false;
                forceUnlockCueState();
                setTimeout(forceUnlockCueState, 80);
            }
        }, true);


        // =========================================================
        // 11. CLASES: TOGGLE PALITOS (5 QUILLAS) BUTTON
        // =========================================================
        const clasesPinsBtn = document.createElement('button');
        clasesPinsBtn.id = 'btn-clases-palitos';
        clasesPinsBtn.type = 'button';
        clasesPinsBtn.className = 'btn-mode';
        clasesPinsBtn.style.display = 'none';
        clasesPinsBtn.title = 'Agregar o quitar los 5 palitos en modo Clases';

        function refreshClasesPinsBtn() {
            const isClases = STATE.gameMode === 'clases';
            clasesPinsBtn.style.display = isClases ? 'inline-block' : 'none';
            const hasPins = Array.isArray(STATE.pins) && STATE.pins.length > 0;
            clasesPinsBtn.textContent = hasPins ? '🎳 Palitos: SÍ' : '🎳 Palitos: NO';
            clasesPinsBtn.classList.toggle('active', hasPins);
        }

        clasesPinsBtn.addEventListener('click', () => {
            if (STATE.gameMode !== 'clases') return;
            if (Array.isArray(STATE.pins) && STATE.pins.length > 0) {
                STATE.pins = [];
                if (typeof setStatus === 'function') setStatus('🎳 Palitos quitados. Arrastrá cualquier bola para acomodarla.');
            } else if (typeof Pin === 'function') {
                const midX = TABLE.OFFSET_X + TABLE.WIDTH / 2;
                const midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;
                const d = 24;
                STATE.pins = [
                    new Pin(midX, midY, true),
                    new Pin(midX - d, midY, false),
                    new Pin(midX + d, midY, false),
                    new Pin(midX, midY - d, false),
                    new Pin(midX, midY + d, false)
                ];
                if (typeof setStatus === 'function') setStatus('🎳 5 Palitos agregados a la clase. Arrastrá cualquier bola para practicar.');
            }
            refreshClasesPinsBtn();
        });

        const lessonSelEl = document.getElementById('lesson-select');
        if (lessonSelEl && lessonSelEl.parentNode) {
            lessonSelEl.parentNode.insertBefore(clasesPinsBtn, lessonSelEl.nextSibling);
        } else if (vcrGroup) {
            vcrGroup.appendChild(clasesPinsBtn);
        }


        // =========================================================
        // 12. PRACTICE VCR + RETRY + POTENCIA BAR (TRUCOS & CLASES)
        //     Positioned right below the table so the mouse stays near the felt
        // =========================================================
        const vcrBarStyle = document.createElement('style');
        vcrBarStyle.textContent = `
            #bt-practice-vcr {
                position: fixed;
                bottom: 92px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 965;
                display: none;
                align-items: center;
                gap: 6px;
                padding: 6px 10px;
                background: rgba(18, 9, 4, 0.92);
                border: 1.5px solid #c9a14a;
                border-radius: 10px;
                box-shadow: 0 8px 24px rgba(0, 0, 0, 0.75);
                font-family: Inter, system-ui, -apple-system, sans-serif;
                color: #f5e8ce;
                user-select: none;
                flex-wrap: wrap;
                justify-content: center;
                max-width: 96vw;
            }
            .bt-vcr-btn {
                background: #2b170b;
                color: #f5d27a;
                border: 1px solid rgba(201, 161, 74, 0.55);
                border-radius: 6px;
                padding: 5px 9px;
                font-size: 12px;
                font-weight: 700;
                cursor: pointer;
                transition: background 0.12s ease, transform 0.1s ease;
                white-space: nowrap;
            }
            .bt-vcr-btn:hover { background: #472512; }
            .bt-vcr-btn:active { transform: scale(0.96); }
            .bt-vcr-btn.primary {
                background: linear-gradient(180deg, #f1cf68 0%, #c4972a 100%);
                color: #170c05;
                border-color: #fff0b8;
            }
            .bt-vcr-btn.active-slow {
                background: #1b4d3e;
                color: #7dff9b;
                border-color: #7dff9b;
            }
            .bt-vcr-sep {
                width: 1px;
                height: 20px;
                background: rgba(201, 161, 74, 0.35);
                margin: 0 2px;
            }
            .bt-vcr-power-wrap {
                display: flex;
                align-items: center;
                gap: 6px;
                padding: 0 4px;
                font-size: 11.5px;
                font-weight: 700;
                color: #f5d27a;
            }
            .bt-vcr-power-track {
                width: 78px;
                height: 9px;
                background: #0d0603;
                border: 1px solid rgba(201, 161, 74, 0.55);
                border-radius: 5px;
                overflow: hidden;
            }
            #bt-vcr-power-fill {
                height: 100%;
                width: 0%;
                background: linear-gradient(90deg, #7dff9b 0%, #f5d27a 55%, #ff6b6b 100%);
                transition: width 0.04s linear;
            }
            #bt-vcr-power-pct {
                min-width: 34px;
                text-align: right;
                color: #7dff9b;
                font-variant-numeric: tabular-nums;
            }
        `;
        document.head.appendChild(vcrBarStyle);

        const practiceVcr = document.createElement('div');
        practiceVcr.id = 'bt-practice-vcr';
        practiceVcr.innerHTML = `
            <button type="button" class="bt-vcr-btn primary" id="bt-vcr-retry" title="Reintentar sin mover el mouse lejos de la mesa (Tecla R)">🎯 Reintentar (R)</button>
            <button type="button" class="bt-vcr-btn" id="bt-vcr-demo" title="Ver demo del truco">▶ Demo</button>
            <span class="bt-vcr-sep"></span>
            <button type="button" class="bt-vcr-btn" id="bt-vcr-back" title="Retroceder paso a paso">⏮</button>
            <button type="button" class="bt-vcr-btn" id="bt-vcr-playpause" title="Pausar / Seguir (Espacio)">⏸ Pausa</button>
            <button type="button" class="bt-vcr-btn" id="bt-vcr-fwd" title="Avanzar paso a paso">⏭</button>
            <button type="button" class="bt-vcr-btn" id="bt-vcr-slow" title="Cámara lenta (100% / 50% / 25%)">🐢 100%</button>
            <span class="bt-vcr-sep"></span>
            <div class="bt-vcr-power-wrap" title="Potencia del tiro">
                <span>⚡ Potencia</span>
                <div class="bt-vcr-power-track"><div id="bt-vcr-power-fill"></div></div>
                <span id="bt-vcr-power-pct">0%</span>
            </div>
            <span class="bt-vcr-sep"></span>
            <div class="bt-vcr-power-wrap" title="Elevación del taco para Massé (Teclas Q / E)">
                <span>📐</span>
                <button type="button" class="bt-vcr-btn" id="bt-vcr-elev-down" style="padding:2px 6px;font-size:11px;">−</button>
                <span id="bt-vcr-elev-val" style="min-width:28px;text-align:center;color:#7dff9b;font-variant-numeric:tabular-nums;">0°</span>
                <button type="button" class="bt-vcr-btn" id="bt-vcr-elev-up" style="padding:2px 6px;font-size:11px;">+</button>
            </div>
        `;
        document.body.appendChild(practiceVcr);

        function positionPracticeVcr() {
            const footer = document.querySelector('footer, .footer-grid, .footer-box');
            const footerH = footer ? Math.ceil(footer.getBoundingClientRect().height) : 64;
            practiceVcr.style.bottom = Math.max(82, footerH + 14) + 'px';
        }
        positionPracticeVcr();
        setTimeout(positionPracticeVcr, 250);
        window.addEventListener('resize', positionPracticeVcr);
        document.addEventListener('fullscreenchange', () => setTimeout(positionPracticeVcr, 120));

        const vcrRetryBtn = document.getElementById('bt-vcr-retry');
        const vcrDemoBtn = document.getElementById('bt-vcr-demo');
        const vcrBackBtn = document.getElementById('bt-vcr-back');
        const vcrPlayPauseBtn = document.getElementById('bt-vcr-playpause');
        const vcrFwdBtn = document.getElementById('bt-vcr-fwd');
        const vcrSlowBtn = document.getElementById('bt-vcr-slow');
        const vcrPowerFill = document.getElementById('bt-vcr-power-fill');
        const vcrPowerPct = document.getElementById('bt-vcr-power-pct');
        const vcrElevVal = document.getElementById('bt-vcr-elev-val');
        const vcrElevDown = document.getElementById('bt-vcr-elev-down');
        const vcrElevUp = document.getElementById('bt-vcr-elev-up');

        vcrElevDown.addEventListener('click', (e) => {
            e.stopPropagation();
            STATE.cueElevation = Math.max(0, (STATE.cueElevation || 0) - 5);
            syncElevationUI();
            syncPracticeVcrUI();
        });
        vcrElevUp.addEventListener('click', (e) => {
            e.stopPropagation();
            STATE.cueElevation = Math.min(80, (STATE.cueElevation || 0) + 5);
            syncElevationUI();
            syncPracticeVcrUI();
        });

        vcrRetryBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            STATE.isPaused = false;
            if (STATE.gameMode === 'trucos' && typeof tryTrickAgain === 'function') {
                tryTrickAgain();
            } else if (STATE.gameMode === 'clases' && typeof resetTable === 'function') {
                resetTable();
                if (typeof setStatus === 'function') setStatus('🔄 Clase reiniciada.');
            }
        });

        vcrDemoBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            STATE.isPaused = false;
            if (STATE.gameMode === 'trucos' && typeof runTrickDemo === 'function') {
                runTrickDemo();
            }
        });

        vcrBackBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof window.vcrStepBack === 'function') window.vcrStepBack();
        });

        vcrPlayPauseBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            STATE.isPaused = !STATE.isPaused;
            if (typeof setStatus === 'function') {
                setStatus(STATE.isPaused ? '⏸ PAUSA — Usá ⏮ / ⏭ o ▶ Seguir' : '▶ Reanudado...');
            }
            syncPracticeVcrUI();
        });

        vcrFwdBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (typeof window.vcrStepForward === 'function') window.vcrStepForward();
        });

        const SLOW_STEPS = [1.0, 0.5, 0.25];
        vcrSlowBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const cur = STATE.motionSpeed || 1.0;
            const next = cur > 0.75 ? 0.5 : (cur > 0.35 ? 0.25 : 1.0);
            STATE.motionSpeed = next;
            if (typeof updateMotionSpeed === 'function') updateMotionSpeed(next);
            const sliders = Array.from(document.querySelectorAll('header input[type="range"], input[type="range"]'));
            const velSlider = sliders.find(el =>
                /vel|speed/i.test(el.id + ' ' + el.name + ' ' + (el.title || '') + ' ' + (el.getAttribute('oninput') || ''))
            );
            if (velSlider) {
                const maxVal = parseFloat(velSlider.max) || 100;
                velSlider.value = maxVal <= 2 ? next : Math.round(next * 100);
            }
            syncPracticeVcrUI();
        });

        function syncPracticeVcrUI() {
            const isPractice = STATE.gameMode === 'trucos' || STATE.gameMode === 'clases';
            practiceVcr.style.display = isPractice ? 'flex' : 'none';
            if (!isPractice) return;

            vcrDemoBtn.style.display = STATE.gameMode === 'trucos' ? 'inline-block' : 'none';
            vcrPlayPauseBtn.textContent = STATE.isPaused ? '▶ Seguir' : '⏸ Pausa';

            const spd = Math.round((STATE.motionSpeed || 1) * 100);
            vcrSlowBtn.textContent = `🐢 ${spd}%`;
            vcrSlowBtn.classList.toggle('active-slow', spd < 100);

            // Live Potencia readout: charging power > demo power > trick target power
            let pct = 0;
            let isTarget = false;
            if (STATE.isCharging && STATE.maxPower) {
                pct = Math.round((STATE.power / STATE.maxPower) * 100);
            } else if (STATE.trickDemoRunning && STATE.demoPowerPct > 0) {
                pct = STATE.demoPowerPct;
            } else if (STATE.gameMode === 'trucos' && STATE.trickTargetPct > 0) {
                pct = STATE.trickTargetPct;
                isTarget = true;
            }
            vcrPowerFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
            vcrPowerFill.style.opacity = isTarget ? '0.65' : '1';
            vcrPowerPct.textContent = `${pct}%`;
            vcrPowerPct.style.color = isTarget ? '#f5d27a' : '#7dff9b';

            const elev = Math.max(0, Math.min(80, Math.round(STATE.cueElevation || 0)));
            if (vcrElevVal) {
                vcrElevVal.textContent = `${elev}°`;
                vcrElevVal.style.color = elev >= 55 ? '#ff8585' : (elev > 0 ? '#f5d27a' : '#7dff9b');
            }
        }
        setInterval(syncPracticeVcrUI, 60);

        // SINGLE LIGHTWEIGHT 250ms TICKER (handles Rail Spacer, Voice Announcer, & Stuck-Cue Watchdog)
        let stillTicks = 0;
        setInterval(() => {
            // A) Voice points + spaced turn announcer (backup ticker)
            checkAndAnnounceTurnChange();
            refreshClasesPinsBtn();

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
                            <br>• Casín (tu bola toca a la contraria y la contraria toca a la roja): <strong>3 puntos</strong>
                            <br>• Carambola (tu bola toca a la contraria y luego tu bola toca a la roja): <strong>4 puntos</strong> <em>(no se suman; vale el primero)</em>
                        </li>
                        <li><strong>Faltas (puntos para el rival):</strong> No tocar la bola contraria primero, o derribar palitos directamente con tu propia bola antes de tocar la contraria.</li>
                    </ul>
                    <ul>
                        <li><strong>Cómo se empieza (Arrime):</strong> En torneo, ambos jugadores tiran desde la banda corta hacia la opuesta; quien deja su bola más cerca de la banda de salida elige quién comienza.</li>
                        <li><strong>A cuántos puntos se juega:</strong> El set oficial es a <strong>60 puntos</strong> (partidas largas a 100 o 120). En esta mesa el ganador se define al llegar a <strong>60 puntos</strong>.</li>
                    </ul>
                    <div class="bt-rules-note"><strong>Regla de oro:</strong> Nunca le pegues directo a los palitos con tu bola—mandá la bola del rival hacia el castillo.</div>
                    <div style="margin-top:12px;text-align:right;">
                        <a href="https://federacionargentinadebillar.org/wp-content/uploads/2025/01/REGLAS-MUNDIALES-DE-BILLAR-5-QUILLAS-12504.pdf" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:6px 12px;background:#c9a14a;color:#160a04;font-weight:800;font-size:12px;border-radius:6px;text-decoration:none;">📄 Reglamento Oficial FAB (5 Quillas PDF) ↗</a>
                    </div>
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
                            <br>• Casín (your ball hits opponent's ball, then opponent's ball hits the red): <strong>3 points</strong>
                            <br>• Carom (your ball hits opponent's ball, then your ball hits the red): <strong>4 points</strong> <em>(do not stack; first one counts)</em>
                        </li>
                        <li><strong>Fouls (points awarded to opponent):</strong> Failing to hit the opponent's ball first, or knocking down pins directly with your own cue ball.</li>
                    </ul>
                    <ul>
                        <li><strong>Deciding First Player (Lag / Arrime):</strong> Officially, both players lag from the short rail to the opposite rail and back; whoever finishes closest to the starting rail chooses who breaks.</li>
                        <li><strong>Winning Score:</strong> Official 5-Pin sets are played to <strong>60 points</strong> (this table declares a winner at <strong>60 points</strong>).</li>
                    </ul>
                    <div class="bt-rules-note"><strong>Golden Rule:</strong> Never shoot directly at the pins—drive your opponent's ball into the 5-pin castle.</div>
                    <div style="margin-top:12px;text-align:right;">
                        <a href="https://federacionargentinadebillar.org/wp-content/uploads/2025/01/REGLAS-MUNDIALES-DE-BILLAR-5-QUILLAS-12504.pdf" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:6px 12px;background:#c9a14a;color:#160a04;font-weight:800;font-size:12px;border-radius:6px;text-decoration:none;">📄 Official 5-Quillas Rules (FAB PDF) ↗</a>
                    </div>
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

        // Block keyboard/mouse play actions while start gate or winner screen is up
        function blockWhileLocked(e) {
            if (playLocked) {
                if (e.target && e.target.closest && e.target.closest('#bt-start-gate')) return;
                e.preventDefault();
                e.stopImmediatePropagation();
                return;
            }
            if (matchWinnerShown) {
                if (e.target && e.target.closest && e.target.closest('#bt-winner-overlay')) return;
                e.preventDefault();
                e.stopImmediatePropagation();
            }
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

        const isFirstVisit = !localStorage.getItem('bt_profile_created');
        const firstVisitField = isFirstVisit ? `
                <div style="margin-bottom:16px;text-align:left;">
                    <label for="bt-first-name" style="display:block;font-size:12px;color:#f5d27a;font-weight:700;margin-bottom:5px;">👤 ¿Cómo te llamás? (creá tu jugador)</label>
                    <input type="text" id="bt-first-name" maxlength="24" placeholder="Tu nombre (empezás en 50%)" style="width:100%;box-sizing:border-box;padding:9px 12px;border-radius:7px;border:1px solid #c9a14a;background:#120804;color:#f8ecd1;font-size:14px;outline:none;">
                </div>
        ` : '';

        const startGate = document.createElement('div');
        startGate.id = 'bt-start-gate';
        startGate.innerHTML = `
            <div class="bt-gate-card">
                <div class="bt-gate-title">🎱 BAR EL TURISTA</div>
                <div class="bt-gate-sub">"Juegue suave, que las bolas no son bueyes ni los tacos son picana."</div>
                ${firstVisitField}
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
                if (!STATE.waitingModeSelect && STATE.currentTurn && lastAnnouncedTurn === null) {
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
                warmHtmlAudio();
                startBarAmbientIfEnabled();
                const nameInput = document.getElementById('bt-first-name');
                if (nameInput) {
                    const typed = nameInput.value.trim();
                    if (typed) {
                        if (Array.isArray(STATE.opponents)) {
                            const existing = STATE.opponents.find(p => p.name.toLowerCase() === typed.toLowerCase());
                            if (!existing) {
                                STATE.opponents.unshift({ name: typed, skill: 50 });
                            }
                        }
                        STATE.playerName = typed;
                        if (typeof saveOpponents === 'function') saveOpponents();
                        if (typeof savePlayerName === 'function') savePlayerName();
                        if (typeof populatePlayerSelect === 'function') populatePlayerSelect();
                        if (typeof populateOpponentSelect === 'function') populateOpponentSelect();
                        if (typeof updateUI === 'function') updateUI();
                    }
                    localStorage.setItem('bt_profile_created', '1');
                }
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


        // =========================================================
        // 9. ARRIME (FROM 3-DOT SIDE) + START MODE SETTING + SCORE LOG
        // =========================================================
        let arrimeActive = false;
        STATE.arrimeActive = false;
        let arrimeTouchedLeft = { player: false, ai: false };
        let startMode = localStorage.getItem('bt_start_mode') || 'arrime'; // 'arrime' | 'random'
        const LOG_KEY = 'bt_score_log';

        function loadScoreLog() {
            try { return JSON.parse(localStorage.getItem(LOG_KEY) || '[]'); }
            catch (e) { return []; }
        }

        function appendScoreLog(entry) {
            try {
                const list = loadScoreLog();
                list.unshift(entry);
                if (list.length > 120) list.length = 120;
                localStorage.setItem(LOG_KEY, JSON.stringify(list));
            } catch (e) {}
        }

        // Smart AI turn trigger (finds the AI turn function in rules.js regardless of name)
        function triggerAITurnNow() {
            if (matchWinnerShown || STATE.currentTurn !== 'ai' || STATE.shotInProgress) return;
            STATE.aiThinking = false;
            const knownNames = [
                'aiTurn', 'playAITurn', 'runAITurn', 'takeAITurn', 'startAITurn',
                'executeAITurn', 'makeAIMove', 'aiShoot', 'aiMove', 'doAITurn',
                'triggerAITurn', 'triggerAI', 'scheduleAITurn', 'computerTurn', 'handleAITurn'
            ];
            for (const name of knownNames) {
                if (typeof window[name] === 'function') {
                    window[name]();
                    return;
                }
            }
            // Fallback: scan global functions matching /ai/i + action word
            for (const key of Object.keys(window)) {
                if (/ai/i.test(key) && /(turn|move|shot|shoot|play|think)/i.test(key) && typeof window[key] === 'function') {
                    try { window[key](); return; } catch (e) {}
                }
            }
        }

        const arrimeOverlay = document.createElement('div');
        arrimeOverlay.id = 'bt-arrime-overlay';
        arrimeOverlay.style.cssText = 'position:fixed;inset:0;z-index:2650;background:rgba(10,5,2,0.82);display:none;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif;';
        arrimeOverlay.innerHTML = `
            <div class="bt-winner-card">
                <h2 id="bt-arrime-title">🎯 Resultado del Arrime</h2>
                <p id="bt-arrime-sub"></p>
                <div id="bt-arrime-btns" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;"></div>
            </div>
        `;
        document.body.appendChild(arrimeOverlay);

        function getPlayerAndAIBalls() {
            const pType = STATE.playerBallColor || 'white';
            const pBall = STATE.balls.find(b => b.type === pType) || STATE.balls[0];
            const aBall = STATE.balls.find(b => b !== pBall && b.type !== 'red') || STATE.balls[1];
            return { pBall, aBall };
        }

        function startArrime() {
            if (STATE.gameMode !== 'carambola' && STATE.gameMode !== 'casin') {
                if (typeof setMode === 'function') setMode('casin');
            }
            matchWinnerShown = false;
            winnerOverlay.style.display = 'none';
            arrimeOverlay.style.display = 'none';
            STATE.isPaused = false;
            pendingAIShot = null;
            setVoiceBusy(false);

            if (typeof resetTable === 'function') resetTable();
            STATE.waitingModeSelect = false;
            arrimeActive = true;
            STATE.arrimeActive = true;
            arrimeTouchedLeft = { player: false, ai: false };

            // Keep only Player & AI balls (hide red ball & pins for the lag)
            const { pBall, aBall } = getPlayerAndAIBalls();
            STATE.balls = [pBall, aBall].filter(Boolean);
            STATE.pins = [];

            // Official Arrime starts from the 3-dot side (right break line) toward the left rail,
            // bouncing back to finish as close as possible to the right rail.
            const playX = TABLE.OFFSET_X + TABLE.RAIL;
            const midY = TABLE.OFFSET_Y + TABLE.HEIGHT / 2;
            const lagX = playX + TABLE.PLAY_W * 0.75;

            if (pBall) {
                pBall.x = lagX; pBall.y = midY - 58;
                pBall.vx = 0; pBall.vy = 0; pBall.spinX = 0; pBall.spinY = 0;
            }
            if (aBall) {
                aBall.x = lagX; aBall.y = midY + 58;
                aBall.vx = 0; aBall.vy = 0; aBall.spinX = 0; aBall.spinY = 0;
            }

            STATE.currentTurn = 'player';
            STATE.aimAngle = Math.PI; // Pointing straight LEFT toward the opposite rail
            STATE.shotInProgress = false;
            STATE.aiThinking = false;
            STATE.aiCueVisible = false;

            if (typeof setStatus === 'function') {
                setStatus('🎯 ARRIME (desde los 3 puntos): Tirá hacia la banda izquierda para volver lo más cerca posible de la banda derecha.');
            }
            playClipSequence(['arrime'], 'Arrime. Tirá hacia la banda izquierda para volver cerca de la banda derecha.');
        }

        function launchAIArrimeShot() {
            const { aBall } = getPlayerAndAIBalls();
            if (!aBall) return;
            // Calibrated lag force shooting LEFT so AI bounces off left rail and rolls back near right rail
            const skill = 0.7;
            const idealForce = 13.8;
            const variance = (Math.random() - 0.5) * (3.6 * (1.2 - skill));
            aBall.vx = -(idealForce + variance);
            aBall.vy = (Math.random() - 0.5) * 0.25;
            aBall.spinX = 0;
            aBall.spinY = 0;
            aBall.curve = 0;
        }

        function finishArrimeAndStartMatch(starterTurn) {
            arrimeActive = false;
            STATE.arrimeActive = false;
            arrimeOverlay.style.display = 'none';
            if (typeof resetTable === 'function') resetTable();
            STATE.currentTurn = starterTurn;
            if (typeof updateUI === 'function') updateUI();
            lastAnnouncedTurn = starterTurn;
            announceTurn(starterTurn);

            if (starterTurn === 'ai') {
                setTimeout(() => triggerAITurnNow(), 350);
            }
        }

        function evaluateArrimeResult() {
            const { pBall, aBall } = getPlayerAndAIBalls();
            const rightRail = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL - (pBall ? pBall.r : 11);
            const pDist = pBall ? Math.max(0, Math.round(rightRail - pBall.x)) : 999;
            const aDist = aBall ? Math.max(0, Math.round(rightRail - aBall.x)) : 999;

            const pValid = arrimeTouchedLeft.player;
            const aValid = arrimeTouchedLeft.ai;

            const pName = getActiveSpeakerName('player');
            const aName = getActiveSpeakerName('ai');

            // Must bounce off the left rail first; among valid balls, closest to the right (3-dot) rail wins
            let playerWon;
            if (pValid && !aValid) playerWon = true;
            else if (!pValid && aValid) playerWon = false;
            else playerWon = pDist <= aDist;

            const pText = pValid ? `${pDist} px` : 'no llegó a banda izq.';
            const aText = aValid ? `${aDist} px` : 'no llegó a banda izq.';

            document.getElementById('bt-arrime-title').textContent = playerWon
                ? `🎯 ¡Ganó el Arrime ${pName}!`
                : `🎯 Ganó el Arrime ${aName}`;
            document.getElementById('bt-arrime-sub').textContent =
                `Distancia a la banda derecha (3 puntos): ${pName} (${pText}) | ${aName} (${aText})`;

            const btns = document.getElementById('bt-arrime-btns');
            if (playerWon) {
                btns.innerHTML = `
                    <button type="button" class="bt-winner-btn" id="bt-arrime-p1">▶ Empieza ${pName}</button>
                    <button type="button" class="bt-winner-btn" id="bt-arrime-ai" style="background:#3a1a0e;color:#f5d27a;border-color:#c9a14a;">Empieza ${aName}</button>
                `;
                document.getElementById('bt-arrime-p1').onclick = () => finishArrimeAndStartMatch('player');
                document.getElementById('bt-arrime-ai').onclick = () => finishArrimeAndStartMatch('ai');
                playClipSequence(['ganaste_arrime'], 'Ganaste el arrime. Elegí quién empieza.');
            } else {
                btns.innerHTML = `
                    <button type="button" class="bt-winner-btn" id="bt-arrime-go">▶ Empieza ${aName}</button>
                `;
                document.getElementById('bt-arrime-go').onclick = () => finishArrimeAndStartMatch('ai');
                playClipSequence(['gano_arrime_rival'], `Ganó el arrime ${aName}. Empieza ${aName}.`);
            }
            arrimeOverlay.style.display = 'flex';
        }

        function startNewMatchBySetting() {
            if (STATE.gameMode !== 'carambola' && STATE.gameMode !== 'casin') return;
            if (typeof maybeBarmanChallengeInAmateur === 'function') maybeBarmanChallengeInAmateur();
            if (startMode === 'arrime') {
                startArrime();
            } else {
                const starter = Math.random() < 0.5 ? 'player' : 'ai';
                finishArrimeAndStartMatch(starter);
            }
        }

        // Start-mode toggle button (Inicio: Arrime / Inicio: Azar)
        const startModeBtn = document.createElement('button');
        startModeBtn.id = 'btn-start-mode';
        startModeBtn.type = 'button';
        startModeBtn.className = 'btn-mode';
        function refreshStartModeBtn() {
            startModeBtn.textContent = startMode === 'arrime' ? '🎯 Inicio: Arrime' : '🎲 Inicio: Azar';
            startModeBtn.title = 'Elegí cómo definir quién empieza cada partida (Arrime o Azar)';
        }
        refreshStartModeBtn();
        startModeBtn.addEventListener('click', () => {
            startMode = startMode === 'arrime' ? 'random' : 'arrime';
            localStorage.setItem('bt_start_mode', startMode);
            refreshStartModeBtn();
            if (typeof setStatus === 'function') {
                setStatus(startMode === 'arrime'
                    ? '🎯 Inicio configurado: Arrime al comenzar Carambola o Casín.'
                    : '🎲 Inicio configurado: Sorteo al azar al comenzar Carambola o Casín.');
            }
        });

        // HTML Score Log Modal (backed by localStorage for testing Casín & Carambola scoring)
        const logOverlay = document.createElement('div');
        logOverlay.id = 'bt-log-overlay';
        logOverlay.style.cssText = 'position:fixed;inset:0;z-index:2500;background:rgba(10,5,2,0.82);display:none;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif;';
        logOverlay.innerHTML = `
            <div id="bt-rules-modal" style="width:min(860px,96vw);max-height:86vh;">
                <div class="bt-rules-head">
                    <span class="bt-rules-title">📋 REGISTRO DE PUNTAJES (localStorage)</span>
                    <div class="bt-rules-controls">
                        <button type="button" class="bt-pill active" id="bt-log-copy">📋 Copiar</button>
                        <button type="button" class="bt-pill" id="bt-log-clear">🗑️ Limpiar</button>
                        <button type="button" class="bt-close-btn" id="bt-log-close">✕</button>
                    </div>
                </div>
                <div class="bt-rules-body" id="bt-log-body" style="padding:10px 14px;"></div>
            </div>
        `;
        document.body.appendChild(logOverlay);

        function renderScoreLog() {
            const body = document.getElementById('bt-log-body');
            const rows = loadScoreLog();
            if (!rows.length) {
                body.innerHTML = '<div style="text-align:center;color:#c8b596;padding:24px;">Todavía no hay tiros registrados en esta sesión.</div>';
                return;
            }
            body.innerHTML = `
                <table style="width:100%;border-collapse:collapse;font-size:12px;">
                    <thead>
                        <tr style="border-bottom:1px solid #c9a14a;color:#f5d27a;text-align:left;">
                            <th style="padding:6px;">Hora</th>
                            <th style="padding:6px;">Modo</th>
                            <th style="padding:6px;">Tiró</th>
                            <th style="padding:6px;">Pts</th>
                            <th style="padding:6px;">Para</th>
                            <th style="padding:6px;">Bola Roja (Casín)</th>
                            <th style="padding:6px;">Detalle</th>
                            <th style="padding:6px;">Marcador</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${rows.map(r => `
                            <tr style="border-bottom:1px solid rgba(201,161,74,0.18);">
                                <td style="padding:5px 6px;color:#b8a386;">${r.time || ''}</td>
                                <td style="padding:5px 6px;">${r.mode || ''}</td>
                                <td style="padding:5px 6px;">${r.shooter || ''}</td>
                                <td style="padding:5px 6px;font-weight:800;color:${r.foul ? '#ff8585' : (r.pts > 0 ? '#7dff9b' : '#c8b596')};">${r.foul ? 'FALTA +' : '+'}${r.pts}</td>
                                <td style="padding:5px 6px;">${r.awardedTo || '-'}</td>
                                <td style="padding:5px 6px;color:#f5d27a;">${r.redHit || '-'}</td>
                                <td style="padding:5px 6px;color:#d7c099;">${r.details || ''}</td>
                                <td style="padding:5px 6px;font-weight:700;">${r.score || ''}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            `;
        }

        logOverlay.addEventListener('click', (e) => {
            if (e.target === logOverlay || e.target.id === 'bt-log-close') {
                logOverlay.style.display = 'none';
            } else if (e.target.id === 'bt-log-clear') {
                localStorage.removeItem(LOG_KEY);
                renderScoreLog();
            } else if (e.target.id === 'bt-log-copy') {
                const text = JSON.stringify(loadScoreLog(), null, 2);
                if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
                e.target.textContent = '✅ Copiado';
                setTimeout(() => { e.target.textContent = '📋 Copiar'; }, 1400);
            }
        });

        const logBtn = document.createElement('button');
        logBtn.id = 'btn-score-log';
        logBtn.type = 'button';
        logBtn.className = 'btn-mode';
        logBtn.textContent = '📋 Log';
        logBtn.title = 'Ver registro de puntajes y contacto con la bola roja';
        logBtn.addEventListener('click', () => {
            renderScoreLog();
            logOverlay.style.display = 'flex';
        });

        // Auto-run Arrime or Random start when clicking Carambola, Casín, or Reiniciar
        document.addEventListener('click', (e) => {
            const b = e.target && e.target.closest ? e.target.closest('button') : null;
            if (!b || b.id === 'bt-winner-restart' || b.id === 'bt-winner-arrime') return;
            const txt = (b.textContent || '').trim().toLowerCase();
            if (txt === 'carambola' || txt === 'casín' || txt === 'casin' || txt.includes('reiniciar')) {
                setTimeout(() => {
                    if (STATE.gameMode === 'carambola' || STATE.gameMode === 'casin') {
                        startNewMatchBySetting();
                    }
                }, 140);
            }
        });


        // =========================================================
        // 13. BAR EL TURISTA AMBIENT SOUND (Cappuccino Steamer + Bottles + Room Murmur)
        //     100% Web Audio API (zero extra downloads), toggleable via ☕ Bar button
        // =========================================================
        let barAmbientOn = localStorage.getItem('bt_bar_ambient') !== '0';
        let barAudioCtx = null;
        let barMasterGain = null;
        let barRoomNode = null;
        let barEventTimer = null;

        function ensureBarAudioCtx() {
            if (!barAudioCtx) {
                const AC = window.AudioContext || window.webkitAudioContext;
                if (!AC) return null;
                barAudioCtx = new AC();
                barMasterGain = barAudioCtx.createGain();
                barMasterGain.gain.value = 0.65;
                barMasterGain.connect(barAudioCtx.destination);
            }
            if (barAudioCtx.state === 'suspended') {
                barAudioCtx.resume().catch(() => {});
            }
            return barAudioCtx;
        }

        function startBarRoomMurmur() {
            const ac = ensureBarAudioCtx();
            if (!ac || barRoomNode) return;
            // Very soft warm bar room tone (filtered pink-ish noise)
            const bufLen = ac.sampleRate * 3;
            const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
            const data = buf.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < bufLen; i++) {
                const w = Math.random() * 2 - 1;
                b0 = 0.997 * b0 + w * 0.029;
                b1 = 0.985 * b1 + w * 0.032;
                b2 = 0.950 * b2 + w * 0.048;
                data[i] = (b0 + b1 + b2) * 0.38;
            }
            const src = ac.createBufferSource();
            src.buffer = buf;
            src.loop = true;

            const lpf = ac.createBiquadFilter();
            lpf.type = 'lowpass';
            lpf.frequency.value = 520;

            const g = ac.createGain();
            g.gain.value = 0.34;

            src.connect(lpf);
            lpf.connect(g);
            g.connect(barMasterGain);
            src.start();
            barRoomNode = src;
        }

        function stopBarAmbient() {
            if (barEventTimer) { clearTimeout(barEventTimer); barEventTimer = null; }
            if (barRoomNode) {
                try { barRoomNode.stop(); } catch (e) {}
                barRoomNode = null;
            }
        }

        // Espresso / Cappuccino steam wand submerged in milk
        // isCortado=true -> shorter burst (~1.3-1.9s), false -> full capuchino (~3.4-4.6s)
        function playCappuccinoSteam(isCortado) {
            const ac = ensureBarAudioCtx();
            if (!ac || !barAmbientOn) return;
            const dur = isCortado ? (1.3 + Math.random() * 0.6) : (3.4 + Math.random() * 1.2);
            const now = ac.currentTime;
            const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
            const d = buf.getChannelData(0);
            // Pink-ish noise for warmer, deeper body instead of harsh tap-water white noise
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < d.length; i++) {
                const w = Math.random() * 2 - 1;
                b0 = 0.996 * b0 + w * 0.05;
                b1 = 0.980 * b1 + w * 0.07;
                b2 = 0.920 * b2 + w * 0.12;
                d[i] = (b0 + b1 + b2) * 0.95;
            }

            // Layer 1: Deep submerged-in-milk throaty rumble (320-580 Hz) with gentle bubble LFO
            const srcLow = ac.createBufferSource();
            srcLow.buffer = buf;

            const lowFilter = ac.createBiquadFilter();
            lowFilter.type = 'bandpass';
            // Brief open-air hiss at start (0.2s), then drops deep as wand submerges into milk
            lowFilter.frequency.setValueAtTime(1100, now);
            lowFilter.frequency.exponentialRampToValueAtTime(340, now + 0.25);
            lowFilter.frequency.linearRampToValueAtTime(480, now + dur * 0.7);
            lowFilter.frequency.linearRampToValueAtTime(290, now + dur);
            lowFilter.Q.value = 1.9;

            const lowGain = ac.createGain();
            lowGain.gain.setValueAtTime(0.0001, now);
            lowGain.gain.linearRampToValueAtTime(0.55, now + 0.28);
            lowGain.gain.setValueAtTime(0.48, now + dur * 0.78);
            lowGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            // Subtle milk-bubbling modulation (9-13 Hz)
            const lfo = ac.createOscillator();
            const lfoGain = ac.createGain();
            lfo.frequency.value = 9 + Math.random() * 4;
            lfoGain.gain.value = 65;
            lfo.connect(lfoGain);
            lfoGain.connect(lowFilter.frequency);

            srcLow.connect(lowFilter);
            lowFilter.connect(lowGain);
            lowGain.connect(barMasterGain);

            // Layer 2: Soft muffled steam texture (950-1350 Hz)
            const srcMid = ac.createBufferSource();
            srcMid.buffer = buf;

            const midFilter = ac.createBiquadFilter();
            midFilter.type = 'bandpass';
            midFilter.frequency.setValueAtTime(1750, now);
            midFilter.frequency.exponentialRampToValueAtTime(1050, now + 0.28);
            midFilter.frequency.linearRampToValueAtTime(1250, now + dur * 0.75);
            midFilter.frequency.linearRampToValueAtTime(850, now + dur);
            midFilter.Q.value = 2.2;

            const midGain = ac.createGain();
            midGain.gain.setValueAtTime(0.0001, now);
            midGain.gain.linearRampToValueAtTime(0.18, now + 0.22);
            midGain.gain.setValueAtTime(0.14, now + dur * 0.75);
            midGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            srcMid.connect(midFilter);
            midFilter.connect(midGain);
            midGain.connect(barMasterGain);

            srcLow.start(now);
            srcMid.start(now);
            lfo.start(now);
            srcLow.stop(now + dur + 0.05);
            srcMid.stop(now + dur + 0.05);
            lfo.stop(now + dur + 0.05);
        }

        // Soft, unintelligible distant bar chatter (2-3 overlapping murmured voices across the room)
        function playDistantChatter() {
            const ac = ensureBarAudioCtx();
            if (!ac || !barAmbientOn) return;
            const dur = 2.6 + Math.random() * 2.2;
            const now = ac.currentTime;
            const voicesCount = 2 + (Math.random() < 0.5 ? 1 : 0);

            for (let v = 0; v < voicesCount; v++) {
                const vStart = now + Math.random() * 0.6;
                const vDur = Math.max(1.2, dur - (vStart - now));
                const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * vDur), ac.sampleRate);
                const d = buf.getChannelData(0);
                // Syllabic amplitude envelope so it sounds like muffled talking, not steady static
                const sylRate = 3.2 + Math.random() * 2.4;
                const phase = Math.random() * Math.PI * 2;
                let last = 0;
                for (let i = 0; i < d.length; i++) {
                    const t = i / ac.sampleRate;
                    const env = Math.max(0, 0.5 + 0.5 * Math.sin(2 * Math.PI * sylRate * t + phase) * Math.sin(2 * Math.PI * 0.7 * t));
                    last = 0.85 * last + (Math.random() * 2 - 1) * 0.15;
                    d[i] = last * env;
                }
                const src = ac.createBufferSource();
                src.buffer = buf;

                // Vocal formant bandpass (far-away muffled voice range)
                const bpf = ac.createBiquadFilter();
                bpf.type = 'bandpass';
                bpf.frequency.value = 380 + v * 170 + Math.random() * 90;
                bpf.Q.value = 2.6;

                const g = ac.createGain();
                g.gain.setValueAtTime(0.0001, vStart);
                g.gain.linearRampToValueAtTime(0.16, vStart + 0.35);
                g.gain.setValueAtTime(0.14, vStart + vDur * 0.72);
                g.gain.exponentialRampToValueAtTime(0.0001, vStart + vDur);

                src.connect(bpf);
                bpf.connect(g);
                g.connect(barMasterGain);
                src.start(vStart);
                src.stop(vStart + vDur + 0.05);
            }
        }

        // Helper: distant background voice callout (never overlaps Mateo or a charging shot)
        function speakDistantBarVoice(text, vol, pitch, rate, onDone) {
            if (!barAmbientOn || voiceAnnouncementBusy || STATE.isCharging || !('speechSynthesis' in window) || window.speechSynthesis.speaking) {
                if (onDone) onDone();
                return;
            }
            try {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                const u = new SpeechSynthesisUtterance(text);
                u.lang = selectedVoice ? selectedVoice.lang : 'es-UY';
                if (selectedVoice) u.voice = selectedVoice;
                u.volume = vol;
                u.rate = rate;
                u.pitch = pitch;
                let fired = false;
                const done = () => { if (!fired) { fired = true; if (onDone) onDone(); } };
                u.onend = done;
                u.onerror = done;
                setTimeout(done, 3200);
                window.speechSynthesis.speak(u);
            } catch (e) {
                if (onDone) onDone();
            }
        }

        // Mozo calling out to the barman from across the bar, then the espresso machine kicks in
        function playBarWaiterOrder() {
            if (!barAmbientOn) return;
            const orders = [
                { text: '¡Marche un capuchino para la mesa del fondo!', isCortado: false },
                { text: '¡Marche un capuchino!', isCortado: false },
                { text: '¡Marche un cortado con bizcochos!', isCortado: true },
                { text: '¡Marche un cortado!', isCortado: true }
            ];
            const pick = orders[Math.floor(Math.random() * orders.length)];

            speakDistantBarVoice(pick.text, 0.34, 0.86, 1.0, () => {
                if (!barAmbientOn) return;
                setTimeout(() => playCappuccinoSteam(pick.isCortado), 420);
            });
        }

        // Rare, far-away bar regular cheering for Peñarol / calling Toto
        function playDistantPenarolShout() {
            if (!barAmbientOn) return;
            const shouts = [
                '¡Totooo, vamo el Manya!',
                '¡Vamo Peñarol nomás!',
                '¡Toto, traé otra vuelta que hoy gana el Manya!',
                '¡Arriba el Carbonero, Toto!'
            ];
            const text = shouts[Math.floor(Math.random() * shouts.length)];
            // Very soft & slightly lower pitch so it sounds far from the billiard table
            speakDistantBarVoice(text, 0.27, 0.80, 0.96);
        }

        // Bottle / glass clink (double resonant tink)
        function playBottleClink() {
            const ac = ensureBarAudioCtx();
            if (!ac || !barAmbientOn) return;
            const now = ac.currentTime;
            const hits = Math.random() < 0.65 ? [0, 0.14 + Math.random() * 0.08] : [0];
            hits.forEach((offset, idx) => {
                const t = now + offset;
                const baseFreq = 2100 + Math.random() * 900 + idx * 180;
                [1, 1.47, 2.31].forEach((mult, mIdx) => {
                    const osc = ac.createOscillator();
                    const g = ac.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(baseFreq * mult, t);
                    const amp = (mIdx === 0 ? 0.34 : (mIdx === 1 ? 0.18 : 0.08));
                    g.gain.setValueAtTime(amp, t);
                    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22 + mIdx * 0.05);
                    osc.connect(g);
                    g.connect(barMasterGain);
                    osc.start(t);
                    osc.stop(t + 0.32);
                });
            });
        }

        // Porcelain coffee cup placed on saucer
        function playCupSaucer() {
            const ac = ensureBarAudioCtx();
            if (!ac || !barAmbientOn) return;
            const now = ac.currentTime;
            const osc = ac.createOscillator();
            const g = ac.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(1450 + Math.random() * 350, now);
            osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
            g.gain.setValueAtTime(0.30, now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
            osc.connect(g);
            g.connect(barMasterGain);
            osc.start(now);
            osc.stop(now + 0.13);
        }

        // Faint mixed-sex distant bar voices & far-away laughs (hard to make out, just atmosphere)
        function playFaintMixedChatterVoice() {
            if (!barAmbientOn || voiceAnnouncementBusy || STATE.isCharging || !('speechSynthesis' in window) || window.speechSynthesis.speaking) {
                playDistantChatter();
                return;
            }
            const snippets = [
                'jajaja, no me digas',
                'che, qué bárbaro',
                'sí, sí, claro',
                'jajaja, mirá vos',
                'otro día te cuento',
                'qué calor hace hoy, che',
                'jajaja, tal cual',
                'una más y nos vamos'
            ];
            const text = snippets[Math.floor(Math.random() * snippets.length)];
            try {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                const allEs = getSpanishVoicesSorted();
                const femaleHints = ['female', 'mujer', 'elena', 'valentina', 'sofia', 'sofía', 'sabina', 'helena', 'laura', 'monica', 'mónica', 'paulina', 'dalia', 'paloma'];
                const useFemale = Math.random() < 0.5;
                let pickedVoice = selectedVoice;
                if (allEs.length > 1) {
                    const fem = allEs.find(v => femaleHints.some(h => (v.name || '').toLowerCase().includes(h)));
                    const mal = allEs.find(v => !femaleHints.some(h => (v.name || '').toLowerCase().includes(h)));
                    if (useFemale && fem) pickedVoice = fem;
                    else if (!useFemale && mal) pickedVoice = mal;
                }
                const u = new SpeechSynthesisUtterance(text);
                u.lang = pickedVoice ? pickedVoice.lang : 'es-UY';
                if (pickedVoice) u.voice = pickedVoice;
                u.volume = 0.17 + Math.random() * 0.05; // Very faint & far away
                u.pitch = useFemale ? (1.18 + Math.random() * 0.12) : (0.76 + Math.random() * 0.1);
                u.rate = 1.05 + Math.random() * 0.12;
                window.speechSynthesis.speak(u);
                // Layer subtle room chatter right underneath
                playDistantChatter();
            } catch (e) {
                playDistantChatter();
            }
        }

        let firstBarOrderPlayed = false;
        function scheduleNextBarEvent(initialDelayMs) {
            if (!barAmbientOn) return;
            if (barEventTimer) clearTimeout(barEventTimer);
            // Relaxed, occasional bar ambiance every 22–45 seconds so it never distracts
            const delayMs = typeof initialDelayMs === 'number' ? initialDelayMs : (22000 + Math.random() * 23000);
            barEventTimer = setTimeout(() => {
                if (!barAmbientOn) return;
                if (!firstBarOrderPlayed) {
                    firstBarOrderPlayed = true;
                    playFaintMixedChatterVoice();
                } else {
                    const r = Math.random();
                    if (r < 0.24) playFaintMixedChatterVoice();
                    else if (r < 0.38) playDistantChatter();
                    else if (r < 0.56) playBarWaiterOrder();
                    else if (r < 0.66) playDistantPenarolShout();
                    else if (r < 0.85) playBottleClink();
                    else playCupSaucer();
                }
                scheduleNextBarEvent();
            }, delayMs);
        }

        // =========================================================
        // 14. BAR EL TURISTA ECONOMY, MENU & "MANDA LA VUELTA"
        // =========================================================
        const WALLET_KEY = 'bt_bar_wallet';
        let barWallet = parseFloat(localStorage.getItem(WALLET_KEY));
        if (isNaN(barWallet) || barWallet < 0) {
            barWallet = 10.00; // Start with $10.00 pesos so you can order right away
            localStorage.setItem(WALLET_KEY, barWallet.toFixed(2));
        }

        const BAR_MENU_ITEMS = [
            { id: 'cafe', name: 'Café', price: 1.00, icon: '☕', sound: 'cortado', spoken: 'un café' },
            { id: 'cortado', name: 'Cortado', price: 1.20, icon: '☕', sound: 'cortado', spoken: 'un cortado' },
            { id: 'capuchino', name: 'Capuchino', price: 1.50, icon: '🥛', sound: 'capuchino', spoken: 'un capuchino' },
            { id: 'bizcochos', name: 'Bizcochos', price: 1.00, icon: '🥐', sound: 'cup', spoken: 'unos bizcochos' },
            { id: 'cerveza', name: 'Cerveza', price: 2.00, icon: '🍺', sound: 'bottle', spoken: 'una cerveza' },
            { id: 'grapa', name: 'Grapa', price: 2.50, icon: '🥃', sound: 'bottle', spoken: 'una grapa' },
            { id: 'whisky', name: 'Whisky', price: 3.50, icon: '🥃', sound: 'bottle', spoken: 'un whisky' }
        ];

        function saveBarWallet() {
            localStorage.setItem(WALLET_KEY, barWallet.toFixed(2));
            refreshBarMenuBtn();
        }

        window.addBarPesos = function (amount) {
            barWallet = Math.max(0, Math.round((barWallet + amount) * 100) / 100);
            saveBarWallet();
        };

        const barMenuBtn = document.createElement('button');
        barMenuBtn.id = 'btn-bar-menu';
        barMenuBtn.type = 'button';
        barMenuBtn.className = 'btn-mode';
        function refreshBarMenuBtn() {
            barMenuBtn.textContent = `🍺 Pedir ($${barWallet.toFixed(2)})`;
            barMenuBtn.title = 'Carta de Bar El Turista — Pedir al mozo o mandar la vuelta';
        }
        refreshBarMenuBtn();

        const barMenuOverlay = document.createElement('div');
        barMenuOverlay.id = 'bt-bar-menu-overlay';
        barMenuOverlay.style.cssText = 'position:fixed;inset:0;z-index:2700;background:rgba(10,5,2,0.82);display:none;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif;';
        barMenuOverlay.innerHTML = `
            <div id="bt-rules-modal" style="width:min(440px,95vw);max-height:86vh;">
                <div class="bt-rules-head">
                    <span class="bt-rules-title">🍺 LA CARTA — BAR EL TURISTA</span>
                    <button type="button" class="bt-close-btn" id="bt-bar-menu-close">✕</button>
                </div>
                <div class="bt-rules-body" style="padding:14px 18px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding:7px 10px;background:rgba(201,161,74,0.14);border:1px solid rgba(201,161,74,0.4);border-radius:7px;">
                        <span style="font-size:13px;color:#e6d3ad;">Tu billetera:</span>
                        <strong id="bt-wallet-display" style="font-size:16px;color:#7dff9b;">$10.00</strong>
                    </div>
                    <div id="bt-bar-menu-list" style="display:flex;flex-direction:column;gap:6px;margin-bottom:12px;"></div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-size:13px;">
                        <span style="color:#d7c099;">Total seleccionado:</span>
                        <strong id="bt-bar-order-total" style="color:#f5d27a;font-size:15px;">$0.00</strong>
                    </div>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        <button type="button" class="bt-winner-btn" id="bt-bar-order-submit" style="flex:1;padding:9px 12px;font-size:13px;">📣 Pedir al Mozo</button>
                        <button type="button" class="bt-winner-btn" id="bt-bar-manda-vuelta" style="flex:1;padding:9px 12px;font-size:13px;background:linear-gradient(180deg,#ff9f43 0%,#c96a12 100%);border-color:#ffe0a8;">🍻 ¡Manda la Vuelta!</button>
                    </div>
                    <div id="bt-bar-order-msg" style="margin-top:8px;font-size:12px;color:#ff8585;text-align:center;min-height:16px;"></div>
                </div>
            </div>
        `;
        document.body.appendChild(barMenuOverlay);

        function renderBarMenu() {
            document.getElementById('bt-wallet-display').textContent = `$${barWallet.toFixed(2)}`;
            document.getElementById('bt-bar-order-msg').textContent = '';
            const listEl = document.getElementById('bt-bar-menu-list');
            listEl.innerHTML = BAR_MENU_ITEMS.map(item => `
                <label style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;border-radius:6px;background:rgba(255,255,255,0.04);border:1px solid rgba(201,161,74,0.22);cursor:pointer;">
                    <span style="display:flex;align-items:center;gap:8px;font-size:13.5px;color:#f5e8ce;">
                        <input type="checkbox" class="bt-bar-item-cb" data-id="${item.id}" data-price="${item.price}" style="accent-color:#d4af37;width:16px;height:16px;cursor:pointer;">
                        <span>${item.icon} ${item.name}</span>
                    </span>
                    <strong style="color:#f5d27a;font-size:13px;">$${item.price.toFixed(2)}</strong>
                </label>
            `).join('');

            const updateTotal = () => {
                let sum = 0;
                listEl.querySelectorAll('.bt-bar-item-cb:checked').forEach(cb => {
                    sum += parseFloat(cb.dataset.price) || 0;
                });
                document.getElementById('bt-bar-order-total').textContent = `$${sum.toFixed(2)}`;
            };
            listEl.querySelectorAll('.bt-bar-item-cb').forEach(cb => cb.addEventListener('change', updateTotal));
            updateTotal();
        }

        function triggerOrderEffects(items) {
            const hasCapu = items.some(i => i.sound === 'capuchino');
            const hasCortado = items.some(i => i.sound === 'cortado');
            const hasBottle = items.some(i => i.sound === 'bottle');
            const hasCup = items.some(i => i.sound === 'cup');

            if (hasCapu) playCappuccinoSteam(false);
            else if (hasCortado) playCappuccinoSteam(true);
            if (hasBottle) setTimeout(() => playBottleClink(), hasCapu || hasCortado ? 600 : 120);
            if (hasCup) setTimeout(() => playCupSaucer(), 350);
        }

        function callMozoForOrder(items, isVuelta) {
            const aiLow = (STATE.aiName || '').trim().toLowerCase();
            const barman = aiLow === 'toto' ? 'Julio' : (aiLow === 'julio' ? 'Toto' : (Math.random() < 0.5 ? 'Toto' : 'Julio'));
            const spokenList = items.map(i => i.spoken);
            const joined = spokenList.length > 1
                ? spokenList.slice(0, -1).join(', ') + ' y ' + spokenList[spokenList.length - 1]
                : spokenList[0];

            const player = STATE.playerName || 'el campeón';
            const phrase = isVuelta
                ? `¡${barman}! ¡Manda la vuelta ${player}! ¡Marche ${joined}!`
                : `¡${barman}! ¡Marche ${joined}!`;

            if (typeof setStatus === 'function') {
                setStatus(`📣 Mozo: "${phrase}"`);
            }

            // Temporarily ensure audio ctx is ready even if ambient was off
            ensureBarAudioCtx();
            const prevAmb = barAmbientOn;
            barAmbientOn = true;

            if ('speechSynthesis' in window) {
                try {
                    if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                    const u = new SpeechSynthesisUtterance(phrase);
                    u.lang = selectedVoice ? selectedVoice.lang : 'es-UY';
                    if (selectedVoice) u.voice = selectedVoice;
                    u.volume = 0.65;
                    u.rate = 1.02;
                    u.pitch = 0.86;
                    let doneFired = false;
                    const afterSpeak = () => {
                        if (doneFired) return;
                        doneFired = true;
                        triggerOrderEffects(items);
                        if (isVuelta) {
                            setTimeout(() => playBottleClink(), 900);
                            setTimeout(() => playFaintMixedChatterVoice(), 1200);
                        }
                        setTimeout(() => { barAmbientOn = prevAmb; }, 5200);
                    };
                    u.onend = afterSpeak;
                    u.onerror = afterSpeak;
                    setTimeout(afterSpeak, 3400);
                    window.speechSynthesis.speak(u);
                    return;
                } catch (e) {}
            }
            triggerOrderEffects(items);
            setTimeout(() => { barAmbientOn = prevAmb; }, 5200);
        }

        function executeMandaLaVuelta() {
            const count = 3 + Math.floor(Math.random() * 4); // 3 to 6 random items for the bar
            const picked = [];
            let total = 0;
            for (let i = 0; i < count; i++) {
                const it = BAR_MENU_ITEMS[Math.floor(Math.random() * BAR_MENU_ITEMS.length)];
                picked.push(it);
                total += it.price;
            }
            total = Math.round(total * 100) / 100;

            if (barWallet < total) {
                const msgEl = document.getElementById('bt-bar-order-msg');
                if (msgEl) msgEl.textContent = `No alcanza para la vuelta ($${total.toFixed(2)}). ¡Ganá una partida primero!`;
                if (typeof setStatus === 'function') setStatus(`💵 Te faltan pesos para mandar la vuelta ($${total.toFixed(2)}).`);
                return;
            }

            barWallet = Math.round((barWallet - total) * 100) / 100;
            saveBarWallet();
            barMenuOverlay.style.display = 'none';
            winnerOverlay.style.display = 'none';
            callMozoForOrder(picked, true);
        }

        document.getElementById('bt-bar-order-submit').addEventListener('click', () => {
            const checked = Array.from(document.querySelectorAll('.bt-bar-item-cb:checked'));
            const msgEl = document.getElementById('bt-bar-order-msg');
            if (!checked.length) {
                msgEl.textContent = 'Marcá al menos un producto de la carta.';
                return;
            }
            const items = checked.map(cb => BAR_MENU_ITEMS.find(i => i.id === cb.dataset.id)).filter(Boolean);
            const total = Math.round(items.reduce((s, i) => s + i.price, 0) * 100) / 100;
            if (barWallet < total) {
                msgEl.textContent = `Saldo insuficiente ($${barWallet.toFixed(2)}). Ganá partidas para sumar pesos.`;
                return;
            }
            barWallet = Math.round((barWallet - total) * 100) / 100;
            saveBarWallet();
            barMenuOverlay.style.display = 'none';
            callMozoForOrder(items, false);
        });

        document.getElementById('bt-bar-manda-vuelta').addEventListener('click', executeMandaLaVuelta);
        const winVueltaBtn = document.getElementById('bt-winner-vuelta');
        if (winVueltaBtn) winVueltaBtn.addEventListener('click', executeMandaLaVuelta);

        barMenuOverlay.addEventListener('click', (e) => {
            if (e.target === barMenuOverlay || e.target.id === 'bt-bar-menu-close') {
                barMenuOverlay.style.display = 'none';
            }
        });

        barMenuBtn.addEventListener('click', () => {
            renderBarMenu();
            barMenuOverlay.style.display = 'flex';
        });

        function startBarAmbientIfEnabled() {
            if (!barAmbientOn) return;
            startBarRoomMurmur();
            if (!barEventTimer) scheduleNextBarEvent(8000); // First gentle bar chatter after 8s
        }

        const barSoundBtn = document.createElement('button');
        barSoundBtn.id = 'btn-bar-ambient';
        barSoundBtn.type = 'button';
        barSoundBtn.className = 'btn-mode';
        function refreshBarSoundBtn() {
            barSoundBtn.textContent = barAmbientOn ? '☕ Bar' : '☕ Off';
            barSoundBtn.style.opacity = barAmbientOn ? '1' : '0.5';
            barSoundBtn.title = 'Ambiente de bar (cafetera, botellas, pocillos) Activado / Desactivado';
        }
        refreshBarSoundBtn();
        barSoundBtn.addEventListener('click', () => {
            barAmbientOn = !barAmbientOn;
            localStorage.setItem('bt_bar_ambient', barAmbientOn ? '1' : '0');
            refreshBarSoundBtn();
            if (barAmbientOn) {
                startBarAmbientIfEnabled();
                playBottleClink();
            } else {
                stopBarAmbient();
            }
        });


        // =========================================================
        // 15. PURSE ("POR PLATA") vs AMATEUR SIGN + OPPONENT TIERS
        //     - Amateur: opponents capped at User Level + 5; Toto & Julio occasionally step out from the bar to show off
        //     - Por Plata: play against the cream of the crop for a visible $15 / $25 Purse
        // =========================================================
        let stakesMode = localStorage.getItem('bt_stakes_mode') || 'purse'; // 'purse' | 'amateur'
        window.BT_STAKES_MODE = stakesMode;

        const BAR_STAFF_NAMES = new Set(['toto', 'julio']);

        function getCurrentPlayerSkill() {
            if (!Array.isArray(STATE.opponents)) return 50;
            const pName = (STATE.playerName || '').trim().toLowerCase();
            const found = STATE.opponents.find(p => (p.name || '').trim().toLowerCase() === pName);
            return found ? found.skill : 50;
        }

        // Visible Vintage Chalkboard Sign for Purse / Amateur status
        const stakesSignStyle = document.createElement('style');
        stakesSignStyle.textContent = `
            #bt-stakes-sign {
                position: fixed;
                top: 78px;
                right: 16px;
                z-index: 952;
                cursor: pointer;
                padding: 5px 12px;
                border-radius: 8px;
                font-family: Inter, system-ui, -apple-system, sans-serif;
                text-align: center;
                user-select: none;
                transition: transform 0.12s ease, box-shadow 0.15s ease;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65);
            }
            #bt-stakes-sign:hover { transform: scale(1.03); }
            #bt-stakes-sign.mode-purse {
                background: linear-gradient(180deg, #3b2408 0%, #1c1003 100%);
                border: 1.5px solid #f5d27a;
                color: #fce7b2;
                box-shadow: 0 0 14px rgba(245, 210, 122, 0.35), 0 4px 14px rgba(0, 0, 0, 0.7);
            }
            #bt-stakes-sign.mode-amateur {
                background: linear-gradient(180deg, #1b2e24 0%, #0e1913 100%);
                border: 1.5px solid #6ec295;
                color: #d8f5e5;
            }
            .bt-stakes-title {
                font-size: 11.5px;
                font-weight: 800;
                letter-spacing: 0.5px;
                text-transform: uppercase;
            }
            .bt-stakes-sub {
                font-size: 10px;
                opacity: 0.9;
                margin-top: 1px;
            }
        `;
        document.head.appendChild(stakesSignStyle);

        const stakesSign = document.createElement('div');
        stakesSign.id = 'bt-stakes-sign';
        stakesSign.title = 'Clic para cambiar entre Por Plata (Pozo) y Amateur (Amistoso)';
        document.body.appendChild(stakesSign);

        function positionStakesSign() {
            const header = document.querySelector('header');
            if (header) {
                const bottom = Math.ceil(header.getBoundingClientRect().bottom);
                stakesSign.style.top = Math.max(72, bottom + 6) + 'px';
            }
        }
        positionStakesSign();
        setTimeout(positionStakesSign, 250);
        window.addEventListener('resize', positionStakesSign);
        document.addEventListener('fullscreenchange', () => setTimeout(positionStakesSign, 120));

        const stakesBtn = document.createElement('button');
        stakesBtn.id = 'btn-stakes-mode';
        stakesBtn.type = 'button';
        stakesBtn.className = 'btn-mode';

        function refreshStakesUI() {
            window.BT_STAKES_MODE = stakesMode;
            const isMatchMode = STATE.gameMode === 'carambola' || STATE.gameMode === 'casin';
            stakesSign.style.display = isMatchMode ? 'block' : 'none';
            const uSkill = getCurrentPlayerSkill();

            if (stakesMode === 'purse') {
                stakesSign.className = 'mode-purse';
                stakesSign.innerHTML = `
                    <div class="bt-stakes-title">💰 POR PLATA — POZO $15 / $25</div>
                    <div class="bt-stakes-sub">Contra la crema del bar (clic para cambiar)</div>
                `;
                stakesBtn.textContent = '💰 Por Plata';
                stakesBtn.title = 'Jugando por el Pozo ($15 / $25) contra los mejores. Clic para cambiar a Amateur.';
            } else {
                stakesSign.className = 'mode-amateur';
                stakesSign.innerHTML = `
                    <div class="bt-stakes-title">🤝 AMATEUR (Sin Pozo)</div>
                    <div class="bt-stakes-sub">Rival máx. ${Math.min(100, uSkill + 5)}% • Toto/Julio a veces juegan</div>
                `;
                stakesBtn.textContent = '🤝 Amateur';
                stakesBtn.title = 'Jugando Amateur (hasta tu nivel + 5%). Clic para cambiar a Por Plata.';
            }
        }

        // Wrap populateOpponentSelect to enforce Amateur (<= user + 5 + Toto/Julio) vs Por Plata (Cream of the Crop)
        if (typeof window.populateOpponentSelect === 'function' && !window.populateOpponentSelect._stakesWrapped) {
            const origPopOpp = window.populateOpponentSelect;
            window.populateOpponentSelect = function () {
                const sel = document.getElementById('opponent-select');
                if (!sel || !Array.isArray(STATE.opponents)) {
                    return origPopOpp.apply(this, arguments);
                }

                const pLow = (STATE.playerName || '').trim().toLowerCase();
                const uSkill = getCurrentPlayerSkill();
                const maxAmateurSkill = Math.min(100, uSkill + 5);

                // Base opponents excluding current player
                const regulars = STATE.opponents.filter(p =>
                    (p.name || '').trim().toLowerCase() !== pLow &&
                    !BAR_STAFF_NAMES.has((p.name || '').trim().toLowerCase())
                );

                let pool = [];
                if (stakesMode === 'purse') {
                    // Cream of the crop: skill >= 75%, or top 3 strongest regulars
                    const crop = regulars.filter(p => p.skill >= 75).sort((a, b) => b.skill - a.skill);
                    pool = crop.length >= 2
                        ? crop
                        : regulars.slice().sort((a, b) => b.skill - a.skill).slice(0, 3);
                } else {
                    // Amateur: regulars <= userSkill + 5 (if none, take closest ones capped at userSkill + 5)
                    const matching = regulars.filter(p => p.skill <= maxAmateurSkill);
                    const baseList = matching.length
                        ? matching
                        : regulars.slice().sort((a, b) => a.skill - b.skill).slice(0, 3);
                    pool = baseList.map(p => ({
                        name: p.name,
                        skill: Math.min(p.skill, maxAmateurSkill),
                        tag: ''
                    }));
                    // Add Toto & Julio as occasional bar-staff challengers in Amateur mode (capped at userSkill + 5)
                    const staffSkill = Math.min(maxAmateurSkill, Math.max(40, uSkill + 2));
                    pool.push({ name: 'Toto', skill: staffSkill, tag: ' ☕Barra' });
                    pool.push({ name: 'Julio', skill: staffSkill, tag: ' ☕Barra' });
                }

                if (!pool.some(p => p.name === STATE.aiName) && pool.length > 0) {
                    STATE.aiName = pool[0].name;
                }

                sel.innerHTML = pool
                    .map(p => `<option value="${p.name}">Vs: ${p.name} (${p.skill}%${p.tag || ''})</option>`)
                    .join('');
                sel.value = STATE.aiName;
                refreshStakesUI();
            };
            window.populateOpponentSelect._stakesWrapped = true;
        }

        // In Amateur mode, Toto or Julio occasionally steps out from behind the bar to show off
        function maybeBarmanChallengeInAmateur() {
            if (stakesMode !== 'amateur') return;
            if (Math.random() < 0.30) {
                const who = Math.random() < 0.5 ? 'Toto' : 'Julio';
                STATE.aiName = who;
                if (typeof populateOpponentSelect === 'function') populateOpponentSelect();
                if (typeof updateUI === 'function') updateUI();
                if (typeof setStatus === 'function') {
                    setStatus(`🍺 ¡${who} dejó la barra un rato para jugar una amateur y lucirse!`);
                }
            }
        }

        function toggleStakesMode() {
            stakesMode = stakesMode === 'purse' ? 'amateur' : 'purse';
            localStorage.setItem('bt_stakes_mode', stakesMode);
            if (typeof populateOpponentSelect === 'function') populateOpponentSelect();
            if (stakesMode === 'amateur') maybeBarmanChallengeInAmateur();
            if (typeof updateUI === 'function') updateUI();
            refreshStakesUI();
            if (typeof setStatus === 'function') {
                setStatus(stakesMode === 'purse'
                    ? '💰 Modo POR PLATA: jugás por el pozo ($15 / $25) contra la crema del bar.'
                    : `🤝 Modo AMATEUR: rivales hasta tu nivel + 5% (sin pozo). ¡A veces se suman Toto o Julio!`);
            }
        }

        stakesSign.addEventListener('click', toggleStakesMode);
        stakesBtn.addEventListener('click', toggleStakesMode);

        // Refresh stakes sign & opponent pool on startup and mode changes
        setTimeout(() => {
            if (typeof populateOpponentSelect === 'function') populateOpponentSelect();
            refreshStakesUI();
        }, 250);
        setInterval(refreshStakesUI, 600);

        if (vcrGroup) {
            vcrGroup.appendChild(stakesBtn);
            vcrGroup.appendChild(barSoundBtn);
            vcrGroup.appendChild(barMenuBtn);
            vcrGroup.appendChild(startModeBtn);
            vcrGroup.appendChild(logBtn);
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
