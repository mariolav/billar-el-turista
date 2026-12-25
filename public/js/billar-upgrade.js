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
            const sidePanels = document.querySelectorAll('.side-panel-left, .side-panel-right, .side-panel, .left-panel, .right-panel');

            const headerRect = header ? header.getBoundingClientRect() : null;
            const footerRect = footer ? footer.getBoundingClientRect() : null;
            const headerH = headerRect ? headerRect.height : 52;
            const footerH = (footerRect && footerRect.height > 0) ? footerRect.height : 0;

            let sideW = 0;
            sidePanels.forEach(p => {
                const r = p.getBoundingClientRect();
                if (r.width > 0 && r.height > 0) sideW += r.width;
            });

            const isSmallScreen = Math.min(window.innerWidth, window.innerHeight) <= 560;
            const minW = isSmallScreen ? 260 : 520;
            const minH = isSmallScreen ? 180 : 320;
            return {
                availW: Math.max(minW, window.innerWidth - sideW - (isSmallScreen ? 10 : 18)),
                availH: Math.max(minH, window.innerHeight - headerH - footerH - (isSmallScreen ? 4 : 8))
            };
        }

        // 1. SIZE INTERNAL FLOOR WITH TIGHTER MARGINS SO THE TABLE IS LARGER / ZOOMED IN
        const { availW, availH } = getAvailableArea();
        const FLOOR_MARGIN_Y = 78;
        const targetH = TABLE.HEIGHT + FLOOR_MARGIN_Y * 2;
        const idealW = Math.round(targetH * (availW / availH));
        const FLOOR_MARGIN_X = Math.max(68, Math.min(115, Math.round(((idealW - TABLE.WIDTH) / 2) * 0.42)));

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

        // 2. SCALE CANVAS TO FILL CENTER VIEWPORT (GUARANTEED ZERO-STRETCH + ARRANGE SCREEN)
        const ZOOM_KEY = 'bt_table_zoom';
        const OFFX_KEY = 'bt_table_offx';
        const OFFY_KEY = 'bt_table_offy';
        const _isPhoneInit = (('ontouchstart' in window) || (navigator.maxTouchPoints > 0)) && Math.min(window.screen ? window.screen.width : window.innerWidth, window.screen ? window.screen.height : window.innerHeight) <= 540;
        const DEFAULT_ZOOM = _isPhoneInit ? 1.50 : 1.0;
        const DEFAULT_OFFX = _isPhoneInit ? -90 : 0;
        const DEFAULT_OFFY = _isPhoneInit ? -40 : 0;
        let tableZoom = parseFloat(localStorage.getItem(ZOOM_KEY));
        if (isNaN(tableZoom) || tableZoom < 0.7 || tableZoom > 2.2) tableZoom = DEFAULT_ZOOM;
        let tableOffX = parseInt(localStorage.getItem(OFFX_KEY), 10);
        if (isNaN(tableOffX)) tableOffX = DEFAULT_OFFX;
        let tableOffY = parseInt(localStorage.getItem(OFFY_KEY), 10);
        if (isNaN(tableOffY)) tableOffY = DEFAULT_OFFY;

        function applyTableZoom() {
            canvas.style.transformOrigin = 'center center';
            if (tableZoom === 1.0 && tableOffX === 0 && tableOffY === 0) {
                canvas.style.transform = '';
            } else {
                canvas.style.transform = `translate(${tableOffX}px, ${tableOffY}px) scale(${tableZoom.toFixed(2)})`;
            }
            const lbl = document.getElementById('bt-zoom-val');
            if (lbl) lbl.textContent = Math.round(tableZoom * 100) + '%';
            const posLbl = document.getElementById('bt-arrange-pos-val');
            if (posLbl) posLbl.textContent = `X:${tableOffX} Y:${tableOffY}`;
            const setSummary = document.getElementById('bt-set-arrange-summary');
            if (setSummary) setSummary.textContent = `Zoom: ${Math.round(tableZoom * 100)}% | X: ${tableOffX}px | Y: ${tableOffY}px`;
        }

        function resizeCanvasDisplay() {
            const container = canvas.parentElement;
            const area = getAvailableArea();
            let maxW = area.availW;
            let maxH = area.availH;
            if (container && container.clientWidth > 60 && container.clientHeight > 60) {
                maxW = Math.min(maxW, container.clientWidth - 4);
                maxH = Math.min(maxH, container.clientHeight - 4);
            }
            const ratio = canvas.width / canvas.height;
            let w = maxW;
            let h = w / ratio;
            if (h > maxH) {
                h = maxH;
                w = h * ratio;
            }
            w = Math.max(120, Math.floor(w));
            h = Math.max(60, Math.floor(w / ratio));
            canvas.style.width = w + 'px';
            canvas.style.height = h + 'px';
            canvas.style.aspectRatio = `${canvas.width} / ${canvas.height}`;
            canvas.style.flexShrink = '0';
            applyTableZoom();
        }

        resizeCanvasDisplay();
        setTimeout(resizeCanvasDisplay, 200);
        window.addEventListener('resize', resizeCanvasDisplay);
        document.addEventListener('fullscreenchange', () => {
            setTimeout(resizeCanvasDisplay, 80);
            setTimeout(resizeCanvasDisplay, 250);
        });

        // 2.5 REMOVE UNUSED "Mostrar Ruta" AND "Debug" CHECKBOXES FROM FOOTER
        ['chk-show-path', 'chk-debug'].forEach(id => {
            const el = document.getElementById(id);
            if (el) {
                const lbl = el.closest('label');
                if (lbl) lbl.remove();
                else el.remove();
            }
        });

        // 2.6 IPAD / TABLET HEADER RESPONSIVE FIX (DOES NOT AFFECT PC > 1366px)
        const ipadHeaderStyle = document.createElement('style');
        ipadHeaderStyle.textContent = `
            @media (max-width: 1366px), (pointer: coarse) {
                header {
                    height: auto !important;
                    min-height: 52px !important;
                    max-height: none !important;
                    overflow: visible !important;
                    padding: 4px 8px !important;
                    gap: 4px 8px !important;
                }
                .header-title p {
                    display: none !important;
                }
                .controls-top {
                    gap: 4px !important;
                    justify-content: flex-start !important;
                }
                .controls-top .btn-mode,
                .controls-top .btn-reset,
                .controls-top .ball-select {
                    padding: 3px 6px !important;
                    font-size: 9.5px !important;
                    height: 22px !important;
                }
            }

            /* Phone-only compact layout (does not affect PC or iPad) */
            @media (max-width: 960px), (max-height: 500px) {
                #bt-tv-wrap {
                    transform: scale(0.56);
                    transform-origin: top right;
                    right: 54px !important;
                }
                #bt-tv-wrap.tv-big {
                    transform: scale(0.74);
                    transform-origin: top right;
                }
                #bt-spica-wrap {
                    transform: scale(0.66);
                    transform-origin: top left;
                    left: 4px !important;
                }
                #bt-stakes-sign {
                    display: none !important;
                }
                #bt-juegue-suave-sign {
                    transform: translateX(-50%) scale(0.75);
                    transform-origin: top center;
                }
                #bt-touch-power-wrap {
                    right: 6px !important;
                    bottom: 42px !important;
                }
                #bt-tp-track {
                    height: 126px !important;
                    width: 30px !important;
                }
                #bt-touch-fine-aim {
                    bottom: 8px !important;
                    gap: 6px !important;
                }
                .bt-tfa-btn {
                    padding: 4px 10px !important;
                    font-size: 11px !important;
                }
            }
        `;
        document.head.appendChild(ipadHeaderStyle);

        // 3. SEPARADOR DE BANDA AUTOMÁTICO (Auto Rail Spacer)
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

        function applyAutoRailSpacer(cue) {
            if (!cue) return;
            const prox = getRailProximity(cue);
            if (!prox.nearLeft && !prox.nearRight && !prox.nearTop && !prox.nearBottom) return;

            let targetX = cue.x;
            let targetY = cue.y;

            if (prox.nearLeft) targetX = prox.left + SPACER_OFFSET;
            if (prox.nearRight) targetX = prox.right - SPACER_OFFSET;
            if (prox.nearTop) targetY = prox.top + SPACER_OFFSET;
            if (prox.nearBottom) targetY = prox.bottom - SPACER_OFFSET;

            const wouldOverlap = STATE.balls.some(b =>
                b !== cue && Math.hypot(b.x - targetX, b.y - targetY) < (cue.r + b.r + 2)
            );
            if (wouldOverlap) return;

            cue.x = targetX;
            cue.y = targetY;
            if (typeof setStatus === 'function') {
                setStatus('📏 Bola separada automáticamente de la banda para tacar cómodo.');
            }
        }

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
            } else if (typeof window._onMateoFinishedForRss === 'function') {
                window._onMateoFinishedForRss();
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
                audio.volume = 0.45;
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
            utter.volume = 0.55;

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
                bottom: 44px;
                left: 50%;
                transform: translateX(-50%);
                z-index: 960;
                background: rgba(20, 10, 5, 0.90);
                border: 1px solid #d4af37;
                color: #f8ecd1;
                padding: 4px 10px;
                border-radius: 6px;
                font-family: Inter, system-ui, -apple-system, sans-serif;
                font-size: 11px;
                font-weight: 600;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.65);
                display: none;
                max-width: 86vw;
                text-align: center;
                pointer-events: none;
            }
            html.bt-phone-landscape #bt-shot-breakdown {
                bottom: 32px;
                font-size: 10px;
                padding: 3px 8px;
            }
            #bt-shot-breakdown .bt-pts-pos { color: #7dff9b; font-weight: 800; }
            #bt-shot-breakdown .bt-pts-foul { color: #ff8585; font-weight: 800; }
            #bt-shot-breakdown .bt-pts-detail { color: #d7c099; font-weight: 500; font-size: 10px; margin-left: 5px; }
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
            if (STATE.gameMode === 'pool' || STATE.gameMode === 'pool9') {
                if (typeof resetTable === 'function') resetTable();
            } else {
                startNewMatchBySetting();
            }
        });
        document.getElementById('bt-winner-arrime').addEventListener('click', () => { startArrime(); });

        let breakdownHideTimer = null;
        function showShotBreakdown(htmlText) {
            breakdownEl.innerHTML = htmlText;
            breakdownEl.style.display = 'block';
            if (breakdownHideTimer) clearTimeout(breakdownHideTimer);
            breakdownHideTimer = setTimeout(() => {
                breakdownEl.style.display = 'none';
            }, 2600);
        }

        function checkMatchWinner() {
            if (matchWinnerShown) return;
            const isPoolGame = STATE.gameMode === 'pool' || STATE.gameMode === 'pool9';
            const target = TARGET_SCORES[STATE.gameMode];
            if (!isPoolGame && (!target || !STATE.scores)) return;

            const pScore = (STATE.scores && STATE.scores.player) || 0;
            const aScore = (STATE.scores && STATE.scores.ai) || 0;
            const wonByPool = isPoolGame && !!STATE.poolGameOver && !!STATE.poolWinner;
            const wonByScore = !isPoolGame && (pScore >= target || aScore >= target);
            if (wonByPool || wonByScore) {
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

                const winnerTurn = wonByPool ? (STATE.poolWinner === 'player' ? 'player' : 'ai') : (pScore >= target ? 'player' : 'ai');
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
                        const isBigWin =
                            (STATE.gameMode === 'casin' && margin >= 15) ||
                            (STATE.gameMode === 'carambola' && margin >= 5) ||
                            (STATE.gameMode === 'pool' && aScore <= 2) ||
                            (STATE.gameMode === 'pool9' && aScore <= 1);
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
                const matchDesc = wonByPool
                    ? `Pool ${STATE.gameMode === 'pool9' ? 'Bola 9' : 'Bola 8'} — ${getActiveSpeakerName('player')}: ${pScore} | ${getActiveSpeakerName('ai')}: ${aScore}`
                    : `Partida a ${target} puntos — ${getActiveSpeakerName('player')}: ${pScore} | ${getActiveSpeakerName('ai')}: ${aScore}`;
                document.getElementById('bt-winner-sub').textContent = `${matchDesc}${skillNote}${prizeNote}`;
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
                } else if (!STATE.isInstantReplay && !STATE.trickDemoRunning && (mode === 'pool' || mode === 'pool9') && STATE.poolGameOver) {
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

        function drawPool9TargetHighlight() {
            if (STATE.gameMode !== 'pool9' || STATE.shotInProgress || STATE.poolGameOver || !Array.isArray(STATE.balls)) return;
            let lowest = null;
            for (const b of STATE.balls) {
                if (b && b.poolNum !== null && b.poolNum > 0) {
                    if (!lowest || b.poolNum < lowest.poolNum) lowest = b;
                }
            }
            if (!lowest) return;

            const c = canvas.getContext('2d');
            if (!c) return;
            const t = performance.now() * 0.005;
            const pulse = 0.5 + 0.5 * Math.sin(t);
            const bounce = Math.sin(t * 1.4) * 3.5;

            c.save();

            // Pulsing golden halo ring around the target ball
            c.beginPath();
            c.arc(lowest.x, lowest.y, lowest.r + 4.5 + pulse * 2.5, 0, Math.PI * 2);
            c.strokeStyle = `rgba(255, 215, 0, ${0.65 + pulse * 0.35})`;
            c.lineWidth = 2.4;
            c.stroke();

            // Bouncing downward arrow + "#N" badge above the target ball
            const tipY = lowest.y - lowest.r - 9 + bounce;
            c.fillStyle = '#ffd700';
            c.strokeStyle = '#180c04';
            c.lineWidth = 1.5;
            c.beginPath();
            c.moveTo(lowest.x, tipY);
            c.lineTo(lowest.x - 6, tipY - 8);
            c.lineTo(lowest.x + 6, tipY - 8);
            c.closePath();
            c.fill();
            c.stroke();

            const badgeY = tipY - 21;
            c.fillStyle = 'rgba(20, 10, 4, 0.88)';
            c.strokeStyle = '#ffd700';
            c.lineWidth = 1.2;
            c.beginPath();
            if (c.roundRect) c.roundRect(lowest.x - 14, badgeY - 8, 28, 16, 4);
            else c.rect(lowest.x - 14, badgeY - 8, 28, 16);
            c.fill();
            c.stroke();

            c.fillStyle = '#ffd700';
            c.font = 'bold 11px Inter, system-ui, sans-serif';
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.fillText('#' + lowest.poolNum, lowest.x, badgeY + 0.5);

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
                    drawPool9TargetHighlight();
                    return;
                }
                const touchPull = !!window._btTouchPowerDragging;
                const prevCharging = STATE.isCharging;
                if (touchPull) STATE.isCharging = true;
                const out = origDraw.apply(this, arguments);
                if (touchPull) STATE.isCharging = prevCharging;
                if (typeof arrimeActive !== 'undefined' && arrimeActive) drawArrimeVisualGuide();
                drawPool9TargetHighlight();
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
            startSpicaIfEnabled();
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
                width: 112px;
                height: 6px;
                border-radius: 4px;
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
                border: 1px solid #d4a84f;
                border-radius: 10px;
                padding: 2px 11px;
                color: #fce7b2;
                font-size: 9px;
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

        // Per-Character Voice Settings (Manolo, Radio Spica, Parroquianos, Clientas)
        const CHAR_VOICES_KEY = 'bt_char_voices';
        let charVoices = {};
        try { charVoices = JSON.parse(localStorage.getItem(CHAR_VOICES_KEY) || '{}') || {}; }
        catch (e) { charVoices = {}; }

        function saveCharVoices() {
            try { localStorage.setItem(CHAR_VOICES_KEY, JSON.stringify(charVoices)); } catch (e) {}
        }

        const VOICE_ROLES = [
            { id: 'manolo', label: '🍽️ Manolo (Mozo)', sample: '¡Toto! ¡Marche un capuchino para la mesa del fondo!' },
            { id: 'radio', label: '📻 Radio Spica', sample: '¡Gooooooooool! ¡Gooooool de Peñarol en el Estadio Centenario!' },
            { id: 'regulars', label: '🍺 Parroquianos', sample: 'Che, qué belleza Piriápolis, está lindo para la playa hoy.' },
            { id: 'female', label: '👩 Clientas', sample: 'Jajaja, mirá vos qué bárbaro, qué lindo día se puso hoy.' }
        ];
        let activeVoiceRoleTab = 'manolo';

        // Voice Picker Modal (choose & test voices per character)
        const voicePickerOverlay = document.createElement('div');
        voicePickerOverlay.id = 'bt-voice-overlay';
        voicePickerOverlay.style.cssText = 'position:fixed;inset:0;z-index:2550;background:rgba(10,5,2,0.82);display:none;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif;';
        voicePickerOverlay.innerHTML = `
            <div id="bt-rules-modal" style="width:min(560px,95vw);max-height:84vh;">
                <div class="bt-rules-head">
                    <span class="bt-rules-title">🗣️ VOCES POR PERSONAJE</span>
                    <button type="button" class="bt-close-btn" id="bt-voice-close">✕</button>
                </div>
                <div class="bt-rules-body" style="padding:14px 16px;">
                    <div id="bt-voice-role-tabs" style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;"></div>
                    <div style="font-size:11.5px;color:#d7c099;margin-bottom:10px;">
                        Elegí una voz distinta para cada personaje. Tip: en <strong>Microsoft Edge</strong> tenés varias voces naturales (Mateo, Tomás, Álvaro, Elena, etc.).
                    </div>
                    <div id="bt-voice-list" style="display:flex;flex-direction:column;gap:6px;max-height:44vh;overflow-y:auto;"></div>
                </div>
            </div>
        `;
        document.body.appendChild(voicePickerOverlay);

        function renderVoiceList() {
            const tabsEl = document.getElementById('bt-voice-role-tabs');
            const listEl = document.getElementById('bt-voice-list');
            const voices = getSpanishVoicesSorted();

            tabsEl.innerHTML = VOICE_ROLES.map(r => `
                <button type="button" class="bt-pill ${r.id === activeVoiceRoleTab ? 'active' : ''}" data-role-tab="${r.id}">${r.label}</button>
            `).join('');

            tabsEl.querySelectorAll('[data-role-tab]').forEach(tBtn => {
                tBtn.addEventListener('click', () => {
                    activeVoiceRoleTab = tBtn.dataset.roleTab;
                    renderVoiceList();
                });
            });

            if (!voices.length) {
                listEl.innerHTML = '<div style="color:#c8b596;padding:12px;text-align:center;">No se encontraron voces en español en este navegador.</div>';
                return;
            }

            const roleObj = VOICE_ROLES.find(r => r.id === activeVoiceRoleTab) || VOICE_ROLES[0];
            const savedForRole = charVoices[activeVoiceRoleTab] || '';

            const autoRow = `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:6px;background:${!savedForRole ? 'rgba(201,161,74,0.22)' : 'rgba(255,255,255,0.04)'};border:1px solid ${!savedForRole ? '#f5d27a' : 'rgba(201,161,74,0.25)'};">
                    <div style="font-size:12px;color:#f5e8ce;">
                        <strong>✨ Automático (recomendado)</strong>
                        <div style="font-size:10.5px;color:#b8a386;">Elige automáticamente una voz distinta para ${roleObj.label}</div>
                    </div>
                    <button type="button" class="bt-pill ${!savedForRole ? 'active' : ''}" data-voice-auto="1">${!savedForRole ? '✓ Activa' : 'Usar Auto'}</button>
                </div>
            `;

            listEl.innerHTML = autoRow + voices.map((v, idx) => {
                const isSel = savedForRole === v.name;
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

            const autoBtn = listEl.querySelector('[data-voice-auto]');
            if (autoBtn) {
                autoBtn.addEventListener('click', () => {
                    delete charVoices[activeVoiceRoleTab];
                    saveCharVoices();
                    renderVoiceList();
                });
            }

            listEl.querySelectorAll('[data-voice-idx]').forEach(btnEl => {
                btnEl.addEventListener('click', () => {
                    const v = voices[parseInt(btnEl.dataset.voiceIdx, 10)];
                    if (!v) return;
                    charVoices[activeVoiceRoleTab] = v.name;
                    saveCharVoices();
                    if (activeVoiceRoleTab === 'manolo') {
                        selectedVoice = v;
                        localStorage.setItem(VOICE_KEY, v.name);
                    }
                    audioUnlocked = true;
                    voiceEnabled = true;
                    voiceBtn.textContent = '🎙️';
                    voiceBtn.style.opacity = '1';
                    renderVoiceList();
                    try {
                        if (window.speechSynthesis.speaking) window.speechSynthesis.cancel();
                        const u = new SpeechSynthesisUtterance(roleObj.sample);
                        u.lang = v.lang || 'es-UY';
                        u.voice = v;
                        u.volume = 0.85;
                        u.rate = activeVoiceRoleTab === 'radio' ? 1.15 : 1.0;
                        u.pitch = activeVoiceRoleTab === 'female' ? 1.12 : (activeVoiceRoleTab === 'radio' ? 1.02 : 0.86);
                        window.speechSynthesis.speak(u);
                    } catch (e) {}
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
        voicePickBtn.textContent = '🗣️ Voces';
        voicePickBtn.title = 'Elegir voces por personaje (Manolo, Radio Spica, Parroquianos, Clientas)';
        voicePickBtn.addEventListener('click', () => {
            renderVoiceList();
            voicePickerOverlay.style.display = 'flex';
        });

        if (false && vcrGroup) {
            vcrGroup.appendChild(voiceBtn);
            vcrGroup.appendChild(voicePickBtn);
        } else if (false) {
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
            } else if (txt.includes('reiniciar') || txt === 'carambola' || txt === 'casín' || txt === 'casin' || txt.includes('pool') || txt.includes('bola 8') || txt.includes('bola 9') || txt === 'clases') {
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

            // B) Automatic rail spacer when cue ball stops frozen to a rail
            const canUseSpacer =
                !STATE.shotInProgress &&
                !STATE.aiThinking &&
                !STATE.trickDemoRunning &&
                !STATE.isInstantReplay &&
                !STATE.isCharging &&
                !STATE.isDragging &&
                !STATE.waitingModeSelect &&
                !STATE.arrimeActive &&
                !matchWinnerShown &&
                (
                    STATE.gameMode === 'carambola' ||
                    STATE.gameMode === 'casin' ||
                    STATE.gameMode === 'pool' ||
                    STATE.gameMode === 'pool9' ||
                    STATE.gameMode === 'clases' ||
                    (STATE.gameMode === 'trucos' && STATE.trickTryMode)
                ) &&
                STATE.currentTurn === 'player';

            if (canUseSpacer) {
                const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                if (cue && Math.hypot(cue.vx || 0, cue.vy || 0) < 0.05) {
                    applyAutoRailSpacer(cue);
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
            },
            pool: {
                es: `
                    <h3>🎱 Pool (Bola 8) — Reglas Simples</h3>
                    <ul>
                        <li><strong>Objetivo:</strong> Mesa con <strong>6 troneras (hoyos)</strong> y 16 bolas: 1 blanca, 7 <strong>Lisas (1–7)</strong>, 7 <strong>Rayadas (9–15)</strong> y la <strong>Bola 8 negra</strong>.</li>
                        <li><strong>Salida:</strong> Ambos jugadores tiran con la misma bola blanca. El primero que emboca una bola elige grupo (Lisas o Rayadas).</li>
                        <li><strong>Turnos:</strong> Mientras emboques bolas de tu grupo sin cometer falta, <strong>seguís tirando</strong>.</li>
                        <li><strong>Faltas (Bola en Mano):</strong> Si embocás la blanca (<em>scratch</em>) o no tocás primero una bola de tu grupo, el rival coloca la blanca donde quiera con el mouse y hace clic para ubicarla.</li>
                        <li><strong>Cómo ganar:</strong> Embocá las 7 bolas de tu grupo y luego embocá la <strong>Bola 8</strong>. <em>(Si embocás la 8 antes de tiempo o hacés falta con ella, perdés.)</em></li>
                    </ul>
                `,
                en: `
                    <h3>🎱 8-Ball Pool — Simple Rules</h3>
                    <ul>
                        <li><strong>Objective:</strong> Played on a <strong>6-pocket</strong> table with 16 balls: 1 white cue ball, 7 <strong>Solids (1–7)</strong>, 7 <strong>Stripes (9–15)</strong>, and the black <strong>8-Ball</strong>.</li>
                        <li><strong>Claiming a Group:</strong> Both players shoot the white cue ball. The first legal ball pocketed assigns your group (Solids or Stripes).</li>
                        <li><strong>Turns:</strong> Keep shooting as long as you legally pocket your own group's balls.</li>
                        <li><strong>Fouls (Ball in Hand):</strong> Pocketing the white ball (<em>scratch</em>) or failing to hit your own group first gives your opponent Ball in Hand—move the cue ball with the mouse and click once to place it.</li>
                        <li><strong>Winning:</strong> Clear all 7 of your balls, then pocket the <strong>8-Ball</strong> to win. <em>(Pocketing the 8-Ball early or scratching on it loses immediately.)</em></li>
                    </ul>
                `
            },
            pool9: {
                es: `
                    <h3>🎱 Pool (Bola 9) — Reglas Simples</h3>
                    <ul>
                        <li><strong>Objetivo:</strong> Se juega con 9 bolas numeradas del <strong>1 al 9</strong> (formadas en rombo, con la 1 adelante y la 9 en el centro) y la bola blanca.</li>
                        <li><strong>Regla de oro (orden numérico):</strong> En cada tiro, la bola blanca <strong>debe tocar primero la bola de menor número</strong> que quede en la mesa (ej: primero la #1, luego la #2, etc.).</li>
                        <li><strong>Turnos:</strong> Si tocás primero la bola más baja y embocás <strong>cualquier</strong> bola (incluso por combinación o carambola), <strong>seguís tirando</strong>.</li>
                        <li><strong>Cómo ganar:</strong> Gana el jugador que emboque legalmente la <strong>Bola 9</strong> (ya sea al final o en combinación después de tocar primero la bola más baja).</li>
                        <li><strong>Faltas (Bola en Mano):</strong> Si embocás la blanca (<em>scratch</em>), no tocás ninguna bola, o tocás una bola equivocada primero, el rival tiene <strong>Bola en Mano</strong>. Si la Bola 9 cae en una falta, se repone en el punto de pie.</li>
                    </ul>
                `,
                en: `
                    <h3>🎱 9-Ball Pool — Simple Rules</h3>
                    <ul>
                        <li><strong>Objective:</strong> Played with 9 object balls numbered <strong>1 through 9</strong> (racked in a diamond with the 1-ball in front and the 9-ball in the center) plus the white cue ball.</li>
                        <li><strong>Golden Rule (Lowest Ball First):</strong> On every shot, the cue ball <strong>must strike the lowest-numbered ball</strong> on the table first.</li>
                        <li><strong>Turns:</strong> As long as you hit the lowest ball first and legally pocket <strong>any</strong> object ball (including combinations/caroms), you <strong>keep shooting</strong>.</li>
                        <li><strong>Winning:</strong> The first player to legally pocket the <strong>9-Ball</strong> wins immediately—even via an early combination shot!</li>
                        <li><strong>Fouls (Ball in Hand):</strong> Scratching, missing all balls, or hitting the wrong ball first gives your opponent <strong>Ball in Hand</strong>. If the 9-Ball is pocketed on a foul, it is re-spotted on the foot spot.</li>
                    </ul>
                `
            },
            controles: {
                es: `
                    <h3>⌨️ Controles — Teclado y Mouse (Ruedita)</h3>
                    <ul>
                        <li><strong>Ruedita del mouse (↑ / ↓):</strong> Ajusta el efecto vertical — <strong>Alto (Corrido)</strong> / <strong>Bajo (Retroceso)</strong>.</li>
                        <li><strong>Shift + Ruedita del mouse:</strong> Ajusta el efecto lateral — <strong>Efecto Izquierdo / Derecho</strong>.</li>
                        <li><strong>Flechas ← / →:</strong> Ajuste fino del ángulo de tiro.</li>
                        <li><strong>Shift + Flechas ← / →:</strong> Ajuste ultra-fino del ángulo de tiro.</li>
                        <li><strong>Flechas ↑ / ↓:</strong> Ajusta el efecto vertical (Alto / Bajo).</li>
                        <li><strong>Teclas E / Q:</strong> Subir / bajar la elevación del taco (<strong>+10° / −10°</strong>) para tiros <strong>Massé</strong>.</li>
                        <li><strong>Esc o Ctrl</strong> <em>(mientras cargás fuerza)</em>: Cancela el tiro antes de soltar.</li>
                        <li><strong>Barra Espaciadora:</strong> Pausa / reanuda la mesa en cualquier momento (incluso con las bolas rodando).</li>
                        <li><strong>Tecla R:</strong> Reintento / reinicio rápido (reinicia el Truco, la Clase o la Partida actual).</li>
                        <li><strong>Esc</strong> <em>(con Reglas abiertas)</em>: Cierra esta ventana.</li>
                        <li><strong>Arrastrar ⠿ TV EL TURISTA:</strong> Mové la TV flotante a cualquier parte (doble clic para volver a la esquina).</li>
                    </ul>
                `,
                en: `
                    <h3>⌨️ Controls — Keyboard & Mouse (Wheel)</h3>
                    <ul>
                        <li><strong>Mouse Wheel (↑ / ↓):</strong> Adjust vertical spin — <strong>High (Follow)</strong> / <strong>Low (Draw)</strong>.</li>
                        <li><strong>Shift + Mouse Wheel:</strong> Adjust side spin — <strong>Left / Right English</strong>.</li>
                        <li><strong>Left / Right Arrows (← / →):</strong> Fine-tune aim angle.</li>
                        <li><strong>Shift + Left / Right Arrows:</strong> Ultra-fine aim angle adjustment.</li>
                        <li><strong>Up / Down Arrows (↑ / ↓):</strong> Adjust vertical spin (High / Low).</li>
                        <li><strong>E / Q Keys:</strong> Raise / lower cue elevation (<strong>+10° / −10°</strong>) for <strong>Massé</strong> shots.</li>
                        <li><strong>Esc or Ctrl</strong> <em>(while charging)</em>: Cancel the current shot before releasing.</li>
                        <li><strong>Spacebar:</strong> Pause / resume the table at any time (even while balls are rolling).</li>
                        <li><strong>R Key:</strong> Quick retry / restart (restarts current Trick, Lesson, or Match).</li>
                        <li><strong>Esc</strong> <em>(with Rules open)</em>: Close this window.</li>
                        <li><strong>Drag ⠿ TV EL TURISTA:</strong> Move the floating TV anywhere on screen (double-click to snap back to the corner).</li>
                    </ul>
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
                            <button type="button" class="bt-pill" data-game="pool">Bola 8</button>
                            <button type="button" class="bt-pill" data-game="pool9">Bola 9</button>
                            <button type="button" class="bt-pill" data-game="controles">⌨️ Controles</button>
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
            rulesGame = (STATE.gameMode === 'pool9') ? 'pool9' : ((STATE.gameMode === 'pool') ? 'pool' : ((STATE.gameMode === 'casin') ? 'casin' : 'carambola'));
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

        // Disable mouse/touch as a cue on the canvas in Trucos mode (use Demo / VCR buttons instead)
        function blockTrucosCanvasCue(e) {
            if (STATE.gameMode === 'trucos') {
                STATE.isCharging = false;
                STATE.isDragging = false;
                e.preventDefault();
                e.stopImmediatePropagation();
            }
        }
        ['mousedown', 'mousemove', 'mouseup', 'pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove', 'touchend', 'click'].forEach(ev => {
            canvas.addEventListener(ev, blockTrucosCanvasCue, true);
        });

        const gateStyle = document.createElement('style');
        gateStyle.textContent = `
            #bt-start-gate {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 100vw !important;
                height: 100dvh !important;
                box-sizing: border-box !important;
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
            startSpicaIfEnabled();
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

                    el.requestFullscreen().then(() => {
                        if (screen.orientation && screen.orientation.lock) {
                            screen.orientation.lock('landscape').catch(() => {});
                        }
                    }).catch(() => {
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
                barMasterGain.gain.value = 0.15;
                barMasterGain.connect(barAudioCtx.destination);
            }
            if (barAudioCtx.state === 'suspended') {
                barAudioCtx.resume().catch(() => {});
            }
            return barAudioCtx;
        }

        function startBarRoomMurmur() {
            // Continuous room noise removed so the bar stays clean and calm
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
            const dur = isCortado ? (1.2 + Math.random() * 0.5) : (2.6 + Math.random() * 0.9);
            const now = ac.currentTime;
            const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
            const d = buf.getChannelData(0);
            // Soft, airy white/pink blend for a gentle "sssshhhhh" steam hiss
            let prev = 0;
            for (let i = 0; i < d.length; i++) {
                const w = Math.random() * 2 - 1;
                prev = 0.55 * prev + 0.45 * w;
                d[i] = prev * 0.65;
            }

            const src = ac.createBufferSource();
            src.buffer = buf;

            const hissFilter = ac.createBiquadFilter();
            hissFilter.type = 'bandpass';
            hissFilter.frequency.setValueAtTime(3400, now);
            hissFilter.frequency.linearRampToValueAtTime(2700, now + dur * 0.7);
            hissFilter.frequency.linearRampToValueAtTime(2100, now + dur);
            hissFilter.Q.value = 1.1;

            const hissGain = ac.createGain();
            hissGain.gain.setValueAtTime(0.0001, now);
            hissGain.gain.linearRampToValueAtTime(0.14, now + 0.22);
            hissGain.gain.setValueAtTime(0.12, now + dur * 0.72);
            hissGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            src.connect(hissFilter);
            hissFilter.connect(hissGain);
            hissGain.connect(barMasterGain);
            src.start(now);
            src.stop(now + dur + 0.05);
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

        const FEMALE_VOICE_HINTS = ['female', 'mujer', 'google español', 'elena', 'valentina', 'sofia', 'sofía', 'sabina', 'helena', 'laura', 'monica', 'mónica', 'paulina', 'dalia', 'paloma', 'elisa', 'camila', 'lupe', 'penelope', 'salome', 'salomé', 'paloma'];
        const MALE_VOICE_HINTS = ['mateo', 'tomas', 'tomás', 'alvaro', 'álvaro', 'pablo', 'jorge', 'diego', 'carlos', 'raul', 'raúl', 'miguel', 'enrique', 'alonso', 'dario', 'darío', 'elias', 'elías', 'saul', 'saúl', 'arnau', 'male', 'hombre'];

        function isVoiceFemale(v) {
            const n = (v && v.name || '').toLowerCase();
            if (MALE_VOICE_HINTS.some(h => n.includes(h))) return false;
            return FEMALE_VOICE_HINTS.some(h => n.includes(h));
        }

        function pickVoiceByGender(wantFemale, preferSpainGaita) {
            const allEs = getSpanishVoicesSorted();
            if (!allEs.length) return { voice: selectedVoice, isFallbackFemale: false };
            if (wantFemale) {
                const fem = allEs.find(v => isVoiceFemale(v)) || selectedVoice;
                return { voice: fem, isFallbackFemale: false };
            }
            const males = allEs.filter(v => !isVoiceFemale(v));
            if (preferSpainGaita && males.length) {
                const spainMale = males.find(v => /es-es/i.test(v.lang || '') || /spain|españa|alvaro|pablo/i.test(v.name || ''));
                if (spainMale) return { voice: spainMale, isFallbackFemale: false };
            }
            if (males.length) return { voice: males[0], isFallbackFemale: false };
            return { voice: selectedVoice || allEs[0], isFallbackFemale: true };
        }

        function pickVoiceForRole(role) {
            const allEs = getSpanishVoicesSorted();
            const savedName = charVoices && charVoices[role];
            if (savedName && allEs.length) {
                const exact = allEs.find(v => v.name === savedName);
                if (exact) return { voice: exact, isFallbackFemale: isVoiceFemale(exact) && role !== 'female' };
            }
            if (role === 'female') return pickVoiceByGender(true, false);
            if (role === 'manolo') return pickVoiceByGender(false, true);
            if (role === 'radio') {
                // Keep Radio Spica announcer distinct from Manolo whenever multiple male voices exist
                const manoloVoice = pickVoiceForRole('manolo').voice;
                const males = allEs.filter(v => !isVoiceFemale(v));
                const distinct = males.find(v => !manoloVoice || v.name !== manoloVoice.name);
                if (distinct) return { voice: distinct, isFallbackFemale: false };
                return pickVoiceByGender(false, false);
            }
            return pickVoiceByGender(false, false);
        }

        // Helper: distant background voice callout
        function speakDistantBarVoice(text, vol, pitch, rate, onDone, wantFemale, preferSpainGaita, roleOverride) {
            if (!barAmbientOn || voiceAnnouncementBusy || STATE.isCharging || !('speechSynthesis' in window) || window.speechSynthesis.speaking) {
                if (onDone) onDone();
                return;
            }
            try {
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                const role = roleOverride || (wantFemale ? 'female' : (preferSpainGaita ? 'manolo' : 'regulars'));
                const picked = pickVoiceForRole(role);
                const v = picked.voice;
                const u = new SpeechSynthesisUtterance(text);
                u.lang = v ? v.lang : (role === 'manolo' ? 'es-ES' : 'es-UY');
                if (v) u.voice = v;
                u.volume = vol;
                u.rate = rate;
                u.pitch = (role !== 'female' && picked.isFallbackFemale) ? Math.min(pitch, 0.66) : pitch;
                let fired = false;
                const done = () => { if (!fired) { fired = true; if (onDone) onDone(); } };
                u.onend = done;
                u.onerror = done;
                setTimeout(done, 3400);
                window.speechSynthesis.speak(u);
            } catch (e) {
                if (onDone) onDone();
            }
        }

        let activeAmbientAudio = null;
        function playAmbientClip(clipKey, vol, onDone, fallbackFn) {
            if (!clipKey || voiceAnnouncementBusy || STATE.isCharging) {
                if (onDone) onDone();
                return;
            }
            if (spicaLiveAudio) {
                try { spicaLiveAudio.pause(); spicaLiveAudio.src = ''; } catch (e) {}
                spicaLiveAudio = null;
            }
            if (activeAmbientAudio) {
                try { activeAmbientAudio.pause(); activeAmbientAudio.currentTime = 0; } catch (e) {}
                activeAmbientAudio = null;
            }
            const audio = new Audio(`./audio/${clipKey}.mp3`);
            audio.volume = Math.max(0.01, Math.min(1, vol || 0.04));
            activeAmbientAudio = audio;
            let handled = false;
            const finish = () => {
                if (handled) return;
                handled = true;
                if (activeAmbientAudio === audio) activeAmbientAudio = null;
                if (onDone) onDone();
            };
            const onErr = () => {
                if (handled) return;
                handled = true;
                if (activeAmbientAudio === audio) activeAmbientAudio = null;
                if (fallbackFn) fallbackFn();
                else if (onDone) onDone();
            };
            audio.onended = finish;
            audio.onerror = onErr;
            const p = audio.play();
            if (p && typeof p.catch === 'function') p.catch(onErr);
        }

        // Manolo (el mozo gaita) calling out to the barman from far away across the bar
        function playBarWaiterOrder() {
            if (!barAmbientOn) return;
            const orders = [
                { clip: 'mozo_capu_fondo', text: '¡Marche un capuchino para la mesa del fondo!', isCortado: false },
                { clip: 'mozo_capu', text: '¡Marche un capuchino!', isCortado: false },
                { clip: 'mozo_cortado_biz', text: '¡Marche un cortado con bizcochos!', isCortado: true },
                { clip: 'mozo_cortado', text: '¡Marche un cortado!', isCortado: true }
            ];
            const pick = orders[Math.floor(Math.random() * orders.length)];
            const after = () => {
                if (!barAmbientOn) return;
                setTimeout(() => playCappuccinoSteam(pick.isCortado), 420);
            };
            playAmbientClip(pick.clip, 0.04, after, () => {
                speakDistantBarVoice(pick.text, 0.04, 0.84, 1.0, after, false, true);
            });
        }

        // Manolo telling a distant table where to get fresh bizcochos
        function playManoloPanaderiaLine(vol) {
            if (!barAmbientOn) return;
            const v = vol || 0.04;
            playAmbientClip('mozo_panaderia', v, null, () => {
                speakDistantBarVoice('Bizcochos en la panadería de al lado, fresquitos. Los elige y paga usted.', v, 0.85, 0.98, null, false, true);
            });
        }

        // Manolo muttering a tip joke a bit out of the way as he walks off
        function playManoloTipReaction(tipAmount) {
            if (!barAmbientOn) return;
            const badTipJokes = [
                { clip: 'mozo_tip_bad_1', text: '¿Y el propinero? ¡Che, tiene un cocodrilo en el bolsillo!' },
                { clip: 'mozo_tip_bad_2', text: '¡Rompé la chanchita, campeón, que el mozo también labura!' },
                { clip: 'mozo_tip_bad_3', text: 'Con esa propina no me compro ni un alfajor...' }
            ];
            const goodTipJokes = [
                { clip: 'mozo_tip_good_1', text: '¡Así da gusto, campeón! ¡Un señor de los de antes!' },
                { clip: 'mozo_tip_good_2', text: '¡Gracias maestro! ¡Que le salga la carambola!' },
                { clip: 'mozo_tip_good_3', text: '¡Qué grande! ¡Hoy sí que se rompió la chanchita!' }
            ];
            const pool = tipAmount >= 0.50 ? goodTipJokes : badTipJokes;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            playAmbientClip(pick.clip, 0.06, null, () => {
                speakDistantBarVoice(pick.text, 0.05, 0.85, 1.0, null, false, true);
            });
        }

        // Excited boys running past toward the arcade machines
        function playBoysMaquinitas() {
            if (!barAmbientOn) return;
            const lines = [
                { clip: 'boys_1', text: '¡Vamos a las maquinitas!' },
                { clip: 'boys_2', text: '¡Dale, vamos a las maquinitas!' }
            ];
            const pick = lines[Math.floor(Math.random() * lines.length)];
            playAmbientClip(pick.clip, 0.035, null, () => {
                speakDistantBarVoice(pick.text, 0.035, 1.32, 1.12, null, false, false);
            });
        }

        // Slightly tipsy guy outside the bar door trying to sweet-talk Toto ("Toto no admite borrachos")
        function playDistantPenarolShout() {
            if (!barAmbientOn) return;
            const shouts = [
                { clip: 'drunk_1', text: 'Totooo... vamo el Manya, dejame pasar que estoy bien...' },
                { clip: 'drunk_2', text: 'Totooo, vamo Peñarol nomás... ¡una solita y me voy!' },
                { clip: 'drunk_3', text: '¡Toto! Arriba el Carbonero... abrime, bo, si yo no tomé nada...' }
            ];
            const pick = shouts[Math.floor(Math.random() * shouts.length)];
            playAmbientClip(pick.clip, 0.025, null, () => {
                const picked = pickVoiceByGender(false, false);
                if (picked && !picked.isFallbackFemale) {
                    speakDistantBarVoice(pick.text, 0.025, 0.72, 0.80, null, false);
                }
            });
        }

        // Low, far-away male bar regulars chatting (Piriápolis, clubs, occasional Nacional)
        function playDistantMaleBarTalk() {
            if (!barAmbientOn) return;
            const regularLines = [
                { clip: 'bar_m_1', text: 'Está lindo para la playa hoy' },
                { clip: 'bar_m_2', text: 'Vamos a caminar por la rambla' },
                { clip: 'bar_m_3', text: 'Qué belleza Piriápolis' },

                { clip: 'bar_m_5', text: '¿Vamos al casino esta noche a la ruleta?' },
                { clip: 'bar_m_6', text: '¡Che, vamos a jugar un truco!' },
                { clip: 'bar_m_7', text: '¿No hay conga hoy?' },
                { clip: 'bar_m_8', text: 'Hoy pasé por el Piria' },
                { clip: 'bar_m_9', text: 'El Taba está a pleno' },
                { clip: 'bar_m_10', text: 'Vamo el Tabaré' },
                { clip: 'bar_m_11', text: 'Vamo el Bolié' },
                { clip: 'bar_m_12', text: 'El Fénix no baja' }
            ];
            const nacionalLines = [
                { clip: 'bar_m_nac_1', text: 'A ver cómo andan los bolsilludos hoy' },
                { clip: 'bar_m_nac_2', text: 'Los tricos vienen bravos este año' }
            ];
            const pool = Math.random() < 0.18 ? nacionalLines : regularLines;
            const pick = pool[Math.floor(Math.random() * pool.length)];
            playAmbientClip(pick.clip, 0.035, null, () => {
                speakDistantBarVoice(pick.text, 0.035, 0.84, 0.98, null, false);
            });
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

        // Distant female customer chatting casually from another table (Valentina UY & Elena AR)
        function playFaintMixedChatterVoice() {
            if (!barAmbientOn) return;
            const customerLines = [
                { clip: 'bar_f_1', text: 'Jajaja, no me digas' },
                { clip: 'bar_f_2', text: 'Che, qué lindo está para la playa hoy' },
                { clip: 'bar_f_3', text: 'Qué belleza Piriápolis' },

                { clip: 'bar_f_5', text: 'Jajaja, mirá vos qué bárbaro' },
                { clip: 'bar_f_6', text: 'Sí, sí, claro, después te cuento' }
            ];
            const pick = customerLines[Math.floor(Math.random() * customerLines.length)];
            playAmbientClip(pick.clip, 0.035, null, () => {
                speakDistantBarVoice(pick.text, 0.035, 1.15, 1.03, null, true);
            });
        }

        let firstBarOrderPlayed = false;
        function scheduleNextBarEvent(initialDelayMs) {
            if (!barAmbientOn) return;
            if (barEventTimer) clearTimeout(barEventTimer);
            // Very calm, infrequent bar ambiance every 75–130 seconds
            const delayMs = typeof initialDelayMs === 'number' ? initialDelayMs : (75000 + Math.random() * 55000);
            barEventTimer = setTimeout(() => {
                if (!barAmbientOn) return;
                // When Radio Spica or TV is ON, skip spoken chatter (only soft glass/cup clink)
                if (spicaOn || tvOn) {
                    if (Math.random() < 0.5) playBottleClink();
                    else playCupSaucer();
                    scheduleNextBarEvent();
                    return;
                }
                if (!firstBarOrderPlayed) {
                    firstBarOrderPlayed = true;
                    playBottleClink();
                } else {
                    const r = Math.random();
                    if (r < 0.35) playBottleClink();
                    else if (r < 0.60) playCupSaucer();
                    else if (r < 0.78) playBarWaiterOrder();
                    else if (r < 0.90) playDistantMaleBarTalk();
                    else playFaintMixedChatterVoice();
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
            { id: 'alfajor', name: 'Alfajor', price: 0.50, icon: '🍪', sound: 'cup', spoken: 'un alfajor' },
            { id: 'medialuna', name: 'Medialuna jamón/queso', price: 0.75, icon: '🥐', sound: 'cup', spoken: 'una medialuna de jamón y queso' },
            { id: 'cocacola', name: 'Coca-Cola', price: 0.35, icon: '🥤', sound: 'bottle', spoken: 'una Coca-Cola' },
            { id: 'malta', name: 'Malta', price: 0.40, icon: '🍺', sound: 'bottle', spoken: 'una malta' },
            { id: 'pomelo', name: 'Pomelo', price: 0.35, icon: '🍊', sound: 'bottle', spoken: 'un pomelo' },
            { id: 'cerveza', name: 'Cerveza', price: 2.00, icon: '🍺', sound: 'bottle', spoken: 'una cerveza' },
            { id: 'grapa', name: 'Grapa', price: 2.50, icon: '🥃', sound: 'bottle', spoken: 'una grapa' },
            { id: 'whisky', name: 'Whisky', price: 3.50, icon: '🥃', sound: 'bottle', spoken: 'un whisky' },
            { id: 'bizcochos', name: 'Bizcochos (panadería)', price: null, icon: '🥖', sound: 'none', spoken: 'bizcochos', bakeryNote: true }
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
                    <div id="bt-bar-menu-list" style="display:flex;flex-direction:column;gap:5px;margin-bottom:10px;max-height:42vh;overflow-y:auto;padding-right:2px;"></div>
                    <div style="margin-bottom:10px;padding:7px 9px;background:rgba(255,255,255,0.03);border:1px solid rgba(201,161,74,0.28);border-radius:7px;">
                        <div style="font-size:11.5px;color:#d7c099;margin-bottom:5px;font-weight:700;">🪙 Propina para Manolo:</div>
                        <div id="bt-bar-tip-group" style="display:flex;gap:5px;flex-wrap:wrap;">
                            <button type="button" class="bt-pill" data-tip="0">$0</button>
                            <button type="button" class="bt-pill active" data-tip="0.10">$0.10</button>
                            <button type="button" class="bt-pill" data-tip="0.50">$0.50</button>
                            <button type="button" class="bt-pill" data-tip="1.00">$1.00</button>
                            <button type="button" class="bt-pill" data-tip="2.00">$2.00</button>
                        </div>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-size:13px;">
                        <span style="color:#d7c099;">Total (con propina):</span>
                        <strong id="bt-bar-order-total" style="color:#f5d27a;font-size:15px;">$0.10</strong>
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

        let selectedTip = 0.10;
        function renderBarMenu() {
            document.getElementById('bt-wallet-display').textContent = `$${barWallet.toFixed(2)}`;
            document.getElementById('bt-bar-order-msg').textContent = '';
            const listEl = document.getElementById('bt-bar-menu-list');
            listEl.innerHTML = BAR_MENU_ITEMS.map(item => {
                if (item.bakeryNote) {
                    return `
                        <div class="bt-bakery-row" style="display:flex;align-items:center;justify-content:space-between;padding:7px 10px;border-radius:6px;background:rgba(201,161,74,0.10);border:1px dashed rgba(201,161,74,0.45);cursor:pointer;" title="Clic para preguntarle a Manolo">
                            <span style="font-size:13px;color:#f5d27a;">${item.icon} ${item.name}</span>
                            <span style="font-size:11px;color:#d7c099;font-style:italic;">Al lado, fresquitos</span>
                        </div>
                    `;
                }
                return `
                    <label style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;border-radius:6px;background:rgba(255,255,255,0.04);border:1px solid rgba(201,161,74,0.22);cursor:pointer;">
                        <span style="display:flex;align-items:center;gap:8px;font-size:13px;color:#f5e8ce;">
                            <input type="checkbox" class="bt-bar-item-cb" data-id="${item.id}" data-price="${item.price}" style="accent-color:#d4af37;width:15px;height:15px;cursor:pointer;">
                            <span>${item.icon} ${item.name}</span>
                        </span>
                        <strong style="color:#f5d27a;font-size:12.5px;">$${item.price.toFixed(2)}</strong>
                    </label>
                `;
            }).join('');

            const bakeryRow = listEl.querySelector('.bt-bakery-row');
            if (bakeryRow) {
                bakeryRow.addEventListener('click', () => {
                    document.getElementById('bt-bar-order-msg').style.color = '#f5d27a';
                    document.getElementById('bt-bar-order-msg').textContent = 'Manolo: "Bizcochos en la panadería de al lado, fresquitos. Los elige y paga usted."';
                    playManoloPanaderiaLine(0.08);
                });
            }

            const updateTotal = () => {
                let sum = 0;
                listEl.querySelectorAll('.bt-bar-item-cb:checked').forEach(cb => {
                    sum += parseFloat(cb.dataset.price) || 0;
                });
                const grand = Math.round((sum + selectedTip) * 100) / 100;
                document.getElementById('bt-bar-order-total').textContent = `$${grand.toFixed(2)}`;
            };

            const tipGroup = document.getElementById('bt-bar-tip-group');
            tipGroup.querySelectorAll('[data-tip]').forEach(btnEl => {
                btnEl.classList.toggle('active', Math.abs(parseFloat(btnEl.dataset.tip) - selectedTip) < 0.001);
                btnEl.onclick = () => {
                    selectedTip = parseFloat(btnEl.dataset.tip) || 0;
                    tipGroup.querySelectorAll('[data-tip]').forEach(b => b.classList.remove('active'));
                    btnEl.classList.add('active');
                    updateTotal();
                };
            });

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

        function callMozoForOrder(items, isVuelta, tipAmount) {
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

            let doneFired = false;
            const afterSpeak = () => {
                if (doneFired) return;
                doneFired = true;
                triggerOrderEffects(items);
                if (isVuelta) {
                    setTimeout(() => playBottleClink(), 900);
                    setTimeout(() => playFaintMixedChatterVoice(), 1200);
                } else {
                    setTimeout(() => playManoloTipReaction(typeof tipAmount === 'number' ? tipAmount : 0), 1800);
                }
                setTimeout(() => { barAmbientOn = prevAmb; }, 6200);
            };
            const mozoClip = isVuelta
                ? (barman === 'Julio' ? 'mozo_vuelta_julio' : 'mozo_vuelta_toto')
                : (barman === 'Julio' ? 'mozo_orden_julio' : 'mozo_orden_toto');

            playAmbientClip(mozoClip, 0.12, afterSpeak, () => {
                if ('speechSynthesis' in window) {
                    try {
                        if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                        const pickedMozo = pickVoiceForRole('manolo');
                        const mozoVoice = pickedMozo.voice;
                        const u = new SpeechSynthesisUtterance(phrase);
                        u.lang = mozoVoice ? mozoVoice.lang : 'es-ES';
                        if (mozoVoice) u.voice = mozoVoice;
                        u.volume = 0.10;
                        u.rate = 1.02;
                        u.pitch = pickedMozo.isFallbackFemale ? 0.66 : 0.84;
                        u.onend = afterSpeak;
                        u.onerror = afterSpeak;
                        setTimeout(afterSpeak, 3400);
                        window.speechSynthesis.speak(u);
                        return;
                    } catch (e) {}
                }
                afterSpeak();
            });
            return;
            triggerOrderEffects(items);
            setTimeout(() => { barAmbientOn = prevAmb; }, 5200);
        }

        function executeMandaLaVuelta() {
            const count = 3 + Math.floor(Math.random() * 4); // 3 to 6 random items for the bar
            const picked = [];
            let total = 0;
            const buyable = BAR_MENU_ITEMS.filter(i => !i.bakeryNote && typeof i.price === 'number');
            for (let i = 0; i < count; i++) {
                const it = buyable[Math.floor(Math.random() * buyable.length)];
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
            const itemsTotal = items.reduce((s, i) => s + (i.price || 0), 0);
            const total = Math.round((itemsTotal + selectedTip) * 100) / 100;
            if (barWallet < total) {
                msgEl.style.color = '#ff8585';
                msgEl.textContent = `Saldo insuficiente ($${barWallet.toFixed(2)}). Ganá partidas para sumar pesos.`;
                return;
            }
            barWallet = Math.round((barWallet - total) * 100) / 100;
            saveBarWallet();
            barMenuOverlay.style.display = 'none';
            callMozoForOrder(items, false, selectedTip);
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
                position: fixed !important;
                top: 76px;
                left: 148px !important;
                right: auto !important;
                transform: none !important;
                width: auto !important;
                max-width: 220px !important;
                box-sizing: border-box !important;
                z-index: 952;
                cursor: pointer;
                padding: 3px 9px;
                border-radius: 7px;
                font-family: Inter, system-ui, -apple-system, sans-serif;
                text-align: left;
                user-select: none;
                transition: transform 0.12s ease, box-shadow 0.15s ease;
                box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65);
            }
            #bt-stakes-sign:hover { transform: scale(1.03) !important; }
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
            const isMatchMode = STATE.gameMode === 'carambola' || STATE.gameMode === 'casin' || STATE.gameMode === 'pool' || STATE.gameMode === 'pool9';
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


        // =========================================================
        // 16. VINTAGE SPICA TRANSISTOR RADIO (RSS VOICE READER + AM HUM)
        //     - Detects file:// protocol (Origin null) and skips external CORS/proxy calls
        //     - On http(s)://, tries El País UY first (avoiding 422 on Montevideo Portal/Subrayado)
        //     - Never touches missing spica_radio_mix.mp3
        // =========================================================
        let spicaOn = localStorage.getItem('bt_spica_on') === '1';
        let spicaHumLevel = parseFloat(localStorage.getItem('bt_spica_hum'));
        if (isNaN(spicaHumLevel) || spicaHumLevel < 0 || spicaHumLevel > 1) spicaHumLevel = 0.25;
        let spicaBedNode = null;
        let spicaBedGain = null;
        let spicaTimer = null;
        let spicaRssItems = [];
        let spicaRssIndex = 0;
        let spicaRssFetchedAt = 0;
        let spicaRssBackoffUntil = 0;
        let spicaSourceMode = localStorage.getItem('bt_spica_source') || 'voz'; // 'voz' | 'rss'
        let spicaLiveAudio = null;

        const SPICA_STATIONS = [
            { id: 'clarin580',   name: '🎵 Radio Clarín 580',   url: 'https://radioclarin-zikoxweb.radioca.st/stream' },
            { id: 'uruguay1050', name: '📻 Radio Uruguay 1050', url: 'https://radios.iwstreaming.uy/8036/stream' },
            { id: 'clasica650',  name: '🎻 Radio Clásica 650',  url: 'https://radios.iwstreaming.uy/8032/stream' },
            { id: 'sarandi690',  name: '📻 Radio Sarandí 690',  url: 'https://radiolatina.live:10977/sarandi' },
            { id: 'carve',       name: '📻 Radio Carve 850',    url: 'https://icecast21.innovanexo.com:9000/radiocarve850.mp3' },
            { id: 'sport890',    name: '⚽ Sport 890',          url: 'https://radiolatina.live:10976/sport' },
            { id: 'delsol',      name: '☀️ DelSol FM',          url: 'https://delsol-1.nty.uy/?type=http&nocache=2780&dbl=0' },
            { id: 'oceano',      name: '🌊 Océano FM',          url: 'https://oceano-2.nty.uy/' }
        ];

        let spicaStationId = localStorage.getItem('bt_spica_station') || 'clarin580';
        if (!SPICA_STATIONS.some(s => s.id === spicaStationId)) {
            spicaStationId = SPICA_STATIONS[0].id;
            localStorage.setItem('bt_spica_station', spicaStationId);
        }

        const IS_FILE_PROTOCOL = (window.location && window.location.protocol === 'file:');
        const SPICA_RSS_FEEDS = [
            { name: 'El País UY', url: 'https://www.elpais.com.uy/rss/futbol' }
        ];

        const SPICA_FALLBACK_LINES = [
            '¡Gooooooooool! ¡Gooooool de Peñarol en el Centenario!',
            'Sale Uruguay desde el fondo con la Celeste...',
            'Clásico del Río de la Plata, Uruguay frente a Brasil...',
            'Tiro de esquina para el aurinegro en la Ámsterdam...'
        ];

        const spicaStyle = document.createElement('style');
        spicaStyle.textContent = `
            #bt-spica-wrap {
                position: fixed !important;
                top: 76px;
                left: 14px !important;
                right: auto !important;
                width: auto !important;
                max-width: 210px !important;
                z-index: 1205;
                display: flex !important;
                flex-direction: column;
                align-items: flex-start;
                gap: 3px;
                user-select: none;
                font-family: Inter, system-ui, sans-serif;
            }
            #bt-spica-radio {
                position: relative !important;
                width: 66px !important;
                min-width: 66px !important;
                max-width: 66px !important;
                height: 42px !important;
                box-sizing: border-box !important;
                border-radius: 6px;
                background: linear-gradient(155deg, #b8532a 0%, #8e3616 55%, #66220b 100%);
                border: 1.5px solid #531a08;
                box-shadow: inset 0 1px 2px rgba(255, 200, 160, 0.35), 0 3px 10px rgba(0, 0, 0, 0.72);
                cursor: pointer;
                transition: transform 0.12s ease, box-shadow 0.2s ease;
                overflow: visible;
            }
            #bt-spica-radio:hover { transform: scale(1.06); }
            #bt-spica-radio:active { transform: scale(0.96); }
            #bt-spica-radio::before {
                content: '';
                position: absolute;
                inset: 2px;
                border: 1px dashed rgba(48, 14, 4, 0.65);
                border-radius: 3px;
                pointer-events: none;
            }
            .bt-spica-wheel {
                position: absolute;
                top: -2px;
                left: 28px;
                width: 13px;
                height: 4px;
                border-radius: 2px 2px 0 0;
                background: linear-gradient(90deg, #527380 0%, #8fb8c9 50%, #44606b 100%);
                border: 1px solid #2b1006;
            }
            .bt-spica-grille {
                position: absolute;
                top: 7px;
                left: 6px;
                width: 24px;
                height: 20px;
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 2.5px;
                pointer-events: none;
            }
            .bt-spica-hole {
                width: 2.5px;
                height: 2.5px;
                border-radius: 50%;
                background: #1b0a04;
            }
            .bt-spica-brand {
                position: absolute;
                bottom: 3px;
                left: 7px;
                font-size: 6px;
                font-weight: 800;
                letter-spacing: 1px;
                color: rgba(66, 20, 6, 0.85);
                pointer-events: none;
            }
            .bt-spica-dial-bezel {
                position: absolute;
                top: 6px;
                right: 5px;
                width: 26px;
                height: 26px;
                border-radius: 50%;
                background: linear-gradient(135deg, #e7e2d5 0%, #9c9586 100%);
                border: 1px solid #3c1808;
                display: flex;
                align-items: center;
                justify-content: center;
                box-shadow: inset 0 1px 1px rgba(255,255,255,0.7), 0 1px 3px rgba(0,0,0,0.6);
                transition: box-shadow 0.25s ease;
            }
            .bt-spica-dial-face {
                width: 21px;
                height: 21px;
                border-radius: 50%;
                background: radial-gradient(circle, #f7f3e3 55%, #dcd4bc 100%);
                border: 1px solid #6f8a92;
                position: relative;
                display: flex;
                align-items: center;
                justify-content: center;
            }
            .bt-spica-bullseye {
                width: 10px;
                height: 10px;
                border-radius: 50%;
                background: radial-gradient(circle, #d63227 0%, #9e1b13 70%, #6b0f09 100%);
                border: 1px solid #f5edd6;
                display: flex;
                align-items: center;
                justify-content: center;
                color: #f7f3e3;
                font-size: 6px;
                line-height: 1;
            }
            .bt-spica-needle {
                position: absolute;
                top: 1px;
                left: 50%;
                width: 1px;
                height: 5px;
                background: #d62828;
                transform-origin: bottom center;
                transform: translateX(-50%) rotate(28deg);
            }
            .bt-spica-status {
                font-size: 8.5px;
                font-weight: 800;
                padding: 1px 5px;
                border-radius: 4px;
                white-space: nowrap;
                background: rgba(18, 9, 4, 0.88);
                border: 1px solid rgba(201, 161, 74, 0.45);
                color: #c8b596;
                cursor: pointer;
            }
            .bt-spica-hum-ctrl {
                display: none;
                align-items: center;
                gap: 3px;
                background: rgba(18, 9, 4, 0.88);
                border: 1px solid rgba(201, 161, 74, 0.4);
                border-radius: 5px;
                padding: 2px 4px;
            }
            #bt-spica-wrap.spica-on .bt-spica-hum-ctrl { display: flex; }
            #bt-spica-wrap.spica-on #bt-spica-radio {
                box-shadow: inset 0 1px 2px rgba(255, 200, 160, 0.35), 0 0 12px rgba(255, 190, 90, 0.4), 0 3px 10px rgba(0, 0, 0, 0.75);
            }
            #bt-spica-wrap.spica-on .bt-spica-dial-bezel {
                box-shadow: 0 0 8px 2px rgba(255, 205, 95, 0.75), inset 0 1px 1px rgba(255,255,255,0.8);
            }
            #bt-spica-wrap.spica-on .bt-spica-status {
                color: #7dff9b;
                border-color: #7dff9b;
            }
            #bt-spica-hum-slider {
                width: 44px !important;
                height: 8px;
                accent-color: #f5d27a;
                cursor: pointer;
                margin: 0;
            }
            #bt-spica-rss-box {
                display: none;
                width: 196px;
                box-sizing: border-box;
                margin-top: 4px;
                padding: 7px 9px;
                border-radius: 7px;
                background: rgba(18, 9, 4, 0.92);
                border: 1px solid rgba(201, 161, 74, 0.65);
                color: #f5e8ce;
                font-size: 11.5px;
                line-height: 1.35;
                text-align: left;
                box-shadow: 0 4px 14px rgba(0, 0, 0, 0.72);
                cursor: pointer;
                word-break: break-word;
            }
            #bt-spica-rss-box .bt-rss-hdr {
                font-size: 9px;
                font-weight: 800;
                letter-spacing: 0.5px;
                color: #7dff9b;
                margin-bottom: 3px;
                text-transform: uppercase;
            }
            #bt-spica-rss-box.rss-err {
                border-color: #ff6b6b;
            }
            #bt-spica-rss-box.rss-err .bt-rss-hdr {
                color: #ff8585;
            }
            #bt-spica-station-select {
                display: none;
                position: relative;
                z-index: 1210;
                pointer-events: auto !important;
                width: 156px;
                margin-top: 2px;
                padding: 3px 4px;
                font-size: 9.5px;
                font-weight: 700;
                background: rgba(18, 9, 4, 0.96);
                color: #f5d27a;
                border: 1px solid rgba(201, 161, 74, 0.7);
                border-radius: 5px;
                cursor: pointer;
                outline: none;
            }
        `;
        document.head.appendChild(spicaStyle);

        const spicaWrap = document.createElement('div');
        spicaWrap.id = 'bt-spica-wrap';
        const holesHtml = Array.from({ length: 16 }).map(() => '<span class="bt-spica-hole"></span>').join('');
        spicaWrap.innerHTML = `
            <div id="bt-spica-radio" title="Radio Spica (AM) — Clic para prender / apagar RSS o Voz">
                <div class="bt-spica-wheel"></div>
                <div class="bt-spica-grille">${holesHtml}</div>
                <div class="bt-spica-brand">SPICA</div>
                <div class="bt-spica-dial-bezel">
                    <div class="bt-spica-dial-face">
                        <div class="bt-spica-needle"></div>
                        <div class="bt-spica-bullseye">✦</div>
                    </div>
                </div>
            </div>
            <div class="bt-spica-status" id="bt-spica-status">SPICA OFF</div>
            <div class="bt-spica-hum-ctrl" title="Zumbido AM (0% = sin zumbido) y RSS / VOZ">
                <span style="font-size:8px;color:#f5d27a;">🔊</span>
                <input type="range" id="bt-spica-hum-slider" min="0" max="1" step="0.05" value="${spicaHumLevel}">
                <button type="button" id="bt-spica-src-btn" title="Cambiar entre RSS en voz y Voz local" style="font-size:7.5px;font-weight:800;padding:1px 4px;border-radius:3px;border:1px solid #c9a14a;background:#2b170b;color:#f5d27a;cursor:pointer;">RSS</button>
            </div>
            <select id="bt-spica-station-select" title="Elegir radio uruguaya en vivo"></select>
            <div id="bt-spica-rss-box" title="Clic para reintentar / actualizar RSS">
                <div class="bt-rss-hdr" id="bt-spica-rss-hdr">📡 RSS</div>
                <div id="bt-spica-rss-text">Esperando...</div>
            </div>
        `;
        document.body.appendChild(spicaWrap);

        const spicaEl = document.getElementById('bt-spica-radio');
        const spicaStatusEl = document.getElementById('bt-spica-status');
        const spicaHumSlider = document.getElementById('bt-spica-hum-slider');

        let spicaPos = null;
        try {
            const sp = JSON.parse(localStorage.getItem('bt_spica_pos') || 'null');
            if (sp && typeof sp.x === 'number' && typeof sp.y === 'number') spicaPos = sp;
        } catch (e) {}

        function positionSpicaRadio() {
            if (spicaPos) {
                const x = Math.max(4, Math.min(window.innerWidth - 60, spicaPos.x));
                const y = Math.max(36, Math.min(window.innerHeight - 50, spicaPos.y));
                spicaWrap.style.setProperty('left', x + 'px', 'important');
                spicaWrap.style.setProperty('top', y + 'px', 'important');
                return;
            }
            if (document.documentElement.classList.contains('bt-phone-landscape')) {
                spicaWrap.style.setProperty('left', '6px', 'important');
                spicaWrap.style.setProperty('top', '56px', 'important');
                return;
            }
            const header = document.querySelector('header');
            if (header) {
                const bottom = Math.ceil(header.getBoundingClientRect().bottom);
                spicaWrap.style.setProperty('top', Math.max(82, bottom + 14) + 'px', 'important');
            }
        }

        // Make Spica Radio draggable (press & drag to move, double-click to reset)
        (function makeSpicaDraggable() {
            let dragging = false, moved = false, startX = 0, startY = 0, offX = 0, offY = 0;
            spicaWrap.style.touchAction = 'none';
            spicaWrap.addEventListener('pointerdown', (e) => {
                if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'BUTTON')) return;
                dragging = true; moved = false;
                const r = spicaWrap.getBoundingClientRect();
                startX = e.clientX; startY = e.clientY;
                offX = e.clientX - r.left; offY = e.clientY - r.top;
            });
            window.addEventListener('pointermove', (e) => {
                if (!dragging) return;
                if (Math.hypot(e.clientX - startX, e.clientY - startY) > 6) moved = true;
                if (!moved) return;
                spicaPos = { x: e.clientX - offX, y: e.clientY - offY };
                positionSpicaRadio();
            });
            window.addEventListener('pointerup', () => {
                if (!dragging) return;
                dragging = false;
                if (moved && spicaPos) {
                    try { localStorage.setItem('bt_spica_pos', JSON.stringify(spicaPos)); } catch (e) {}
                    // Suppress click toggle right after dragging
                    spicaWrap._justDragged = true;
                    setTimeout(() => { spicaWrap._justDragged = false; }, 120);
                }
            });
            spicaWrap.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                spicaPos = null;
                localStorage.removeItem('bt_spica_pos');
                positionSpicaRadio();
            });
        })();
        positionSpicaRadio();
        setTimeout(positionSpicaRadio, 250);
        window.addEventListener('resize', positionSpicaRadio);
        document.addEventListener('fullscreenchange', () => setTimeout(positionSpicaRadio, 120));

        function applySpicaHumGain() {
            if (spicaBedGain && barAudioCtx) {
                spicaBedGain.gain.setTargetAtTime(spicaHumLevel * 0.015, barAudioCtx.currentTime, 0.05);
            }
            if (spicaLiveAudio) {
                spicaLiveAudio.volume = Math.max(0, Math.min(0.25, spicaHumLevel * 0.25));
            }
            if (spicaHumLevel <= 0.01 && 'speechSynthesis' in window) {
                try { window.speechSynthesis.cancel(); } catch (e) {}
            }
        }

        if (spicaHumSlider) {
            spicaHumSlider.addEventListener('input', (e) => {
                e.stopPropagation();
                spicaHumLevel = parseFloat(spicaHumSlider.value) || 0;
                localStorage.setItem('bt_spica_hum', String(spicaHumLevel));
                applySpicaHumGain();
            });
            spicaHumSlider.addEventListener('click', (e) => e.stopPropagation());
        }

        function playSpicaTuneClick() {
            const ac = ensureBarAudioCtx();
            if (!ac) return;
            const now = ac.currentTime;
            const dur = 0.22;
            const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
            const d = buf.getChannelData(0);
            for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * 0.3;
            const src = ac.createBufferSource();
            src.buffer = buf;

            const bpf = ac.createBiquadFilter();
            bpf.type = 'bandpass';
            bpf.frequency.setValueAtTime(1400, now);
            bpf.frequency.linearRampToValueAtTime(2200, now + dur);
            bpf.Q.value = 3.0;

            const g = ac.createGain();
            g.gain.setValueAtTime(Math.max(0.005, spicaHumLevel * 0.04), now);
            g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

            src.connect(bpf);
            bpf.connect(g);
            g.connect(ac.destination);
            src.start(now);
            src.stop(now + dur + 0.02);
        }

        function startSpicaBed() {
            const ac = ensureBarAudioCtx();
            if (!ac || spicaBedNode) return;
            const bufLen = ac.sampleRate * 4;
            const buf = ac.createBuffer(1, bufLen, ac.sampleRate);
            const d = buf.getChannelData(0);
            let b0 = 0, b1 = 0;
            for (let i = 0; i < bufLen; i++) {
                const t = i / ac.sampleRate;
                const swell = 0.75 + 0.25 * Math.sin(2 * Math.PI * 0.25 * t);
                const w = Math.random() * 2 - 1;
                b0 = 0.96 * b0 + w * 0.04;
                b1 = 0.85 * b1 + w * 0.15;
                const crackle = Math.random() < 0.0008 ? (Math.random() * 2 - 1) * 0.25 : 0;
                d[i] = ((b0 * 0.7 + b1 * 0.3) * swell + crackle) * 0.20;
            }
            const src = ac.createBufferSource();
            src.buffer = buf;
            src.loop = true;

            const bpf = ac.createBiquadFilter();
            bpf.type = 'bandpass';
            bpf.frequency.value = 1250;
            bpf.Q.value = 1.8;

            const g = ac.createGain();
            g.gain.value = spicaHumLevel * 0.015;

            src.connect(bpf);
            bpf.connect(g);
            g.connect(ac.destination);
            src.start();
            spicaBedNode = src;
            spicaBedGain = g;
        }

        function stopSpicaBed() {
            if (spicaTimer) { clearTimeout(spicaTimer); spicaTimer = null; }
            if ('speechSynthesis' in window) {
                try { window.speechSynthesis.cancel(); } catch (e) {}
            }
            if (spicaLiveAudio) {
                try { spicaLiveAudio.pause(); spicaLiveAudio.src = ''; } catch (e) {}
                spicaLiveAudio = null;
            }
            if (activeAmbientAudio) {
                try { activeAmbientAudio.pause(); activeAmbientAudio.currentTime = 0; } catch (e) {}
                activeAmbientAudio = null;
            }
            if (spicaBedNode) {
                try { spicaBedNode.stop(); } catch (e) {}
                spicaBedNode = null;
                spicaBedGain = null;
            }
        }

        function cleanRssText(raw) {
            return String(raw || '')
                .replace(/<!\[CDATA\[|\]\]>/g, '')
                .replace(/<[^>]+>/g, ' ')
                .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
                .replace(/\s+/g, ' ')
                .trim();
        }

        function stripOutletPrefix(text) {
            return String(text || '')
                .replace(/^(montevideo portal|el pa[ií]s( uy)?|subrayado|radio spica)\s*[:\-–—]\s*/i, '')
                .trim();
        }

        function setSpicaRssBox(headerText, bodyText, isError) {
            const box = document.getElementById('bt-spica-rss-box');
            const hdr = document.getElementById('bt-spica-rss-hdr');
            const txt = document.getElementById('bt-spica-rss-text');
            if (!box || !hdr || !txt) return;
            box.classList.toggle('rss-err', !!isError);
            hdr.textContent = headerText;
            txt.textContent = bodyText;
            box.style.display = (spicaOn && spicaSourceMode === 'rss') ? 'block' : 'none';
        }

        async function fetchUruguayanRssHeadlines(forceRefresh) {
            const now = Date.now();
            if (!forceRefresh && spicaRssItems.length && (now - spicaRssFetchedAt) < 20 * 60 * 1000) {
                return spicaRssItems;
            }
            if (IS_FILE_PROTOCOL) {
                setSpicaRssBox('⚠️ RSS LOCAL', 'Abrí desde GitHub o Docker (file:// bloquea RSS).', true);
                return [];
            }
            setSpicaRssBox('📡 RSS', 'Buscando titulares...', false);
            try {
                const resp = await fetch('./audio/spica_rss.json?t=' + now, { cache: 'no-store' });
                if (!resp.ok) {
                    setSpicaRssBox('⚠️ ERROR RSS', `No se encontró spica_rss.json (HTTP ${resp.status}).`, true);
                    return [];
                }
                const data = await resp.json();
                const list = Array.isArray(data && data.items)
                    ? data.items.map(t => stripOutletPrefix(cleanRssText(t))).filter(Boolean)
                    : [];
                if (list.length) {
                    spicaRssItems = Array.from(new Set(list));
                    spicaRssFetchedAt = now;
                    spicaRssBackoffUntil = 0;
                    return spicaRssItems;
                }
                setSpicaRssBox('⚠️ SIN RSS', 'spica_rss.json está vacío (0 titulares).', true);
                return [];
            } catch (e) {
                setSpicaRssBox('⚠️ ERROR RSS', 'No se pudo leer spica_rss.json.', true);
                return [];
            }
        }

        let spicaAnchorFlip = false;

        function pickYoungFemaleRssVoice() {
            const allEs = getSpanishVoicesSorted();
            const savedName = charVoices && charVoices.radio;
            if (savedName && allEs.length) {
                const exact = allEs.find(v => v.name === savedName);
                if (exact && isVoiceFemale(exact)) return exact;
            }
            const youngHints = ['valentina', 'sofia', 'sofía', 'camila', 'elena', 'laura', 'lupe', 'dalia', 'paloma', 'sabina', 'helena'];
            const females = allEs.filter(v => isVoiceFemale(v));
            return (
                females.find(v => youngHints.some(h => (v.name || '').toLowerCase().includes(h))) ||
                females[0] ||
                null
            );
        }

        function pickMaleRssVoice() {
            const allEs = getSpanishVoicesSorted();
            const manoloVoice = pickVoiceForRole('manolo').voice;
            const males = allEs.filter(v => !isVoiceFemale(v));
            const distinct = males.find(v => !manoloVoice || v.name !== manoloVoice.name);
            return distinct || males[0] || null;
        }

        function speakFaintRssLine(lineText, useMale) {
            if (!spicaOn || voiceAnnouncementBusy || STATE.isCharging || !('speechSynthesis' in window)) return;
            const cleaned = stripOutletPrefix(String(lineText || '').replace(/\s+—\s+[^—]+$/, ''));
            if (!cleaned) return;
            try {
                if (window.speechSynthesis.speaking) return;
                if (window.speechSynthesis.paused) window.speechSynthesis.resume();
                if (spicaHumLevel <= 0.01) return;
                const v = useMale ? pickMaleRssVoice() : pickYoungFemaleRssVoice();
                const u = new SpeechSynthesisUtterance(cleaned);
                u.lang = v ? v.lang : 'es-UY';
                if (v) u.voice = v;
                u.volume = Math.max(0.01, Math.min(0.14, spicaHumLevel * 0.14));
                u.rate = useMale ? 0.98 : 1.02;
                u.pitch = useMale ? (v ? 0.92 : 0.78) : (v ? 1.18 : 1.24);
                window.speechSynthesis.speak(u);
            } catch (e) {}
        }

        let lastRssReadAt = 0;

        function isTableIdleForRss() {
            if (!spicaOn) return false;
            if (voiceAnnouncementBusy || STATE.shotInProgress || STATE.isCharging || STATE.trickDemoRunning || STATE.isInstantReplay) {
                return false;
            }
            if (Array.isArray(STATE.balls) && STATE.balls.some(b => Math.hypot(b.vx || 0, b.vy || 0) > 0.05)) {
                return false;
            }
            return true;
        }

        async function playSpicaFootballSnippet(forceNow) {
            if (!spicaOn) return;
            if (!forceNow && !isTableIdleForRss()) return;

            // Strict separation: when in RSS mode, stop any live radio stream
            if (spicaSourceMode === 'rss') {
                if (spicaLiveAudio) {
                    try { spicaLiveAudio.pause(); spicaLiveAudio.src = ''; } catch (e) {}
                    spicaLiveAudio = null;
                }
                const items = await fetchUruguayanRssHeadlines(false);
                if (!spicaOn || spicaSourceMode !== 'rss') return;
                if (!forceNow && !isTableIdleForRss()) return;
                if (items && items.length) {
                    const idx = spicaRssIndex % items.length;
                    const line = items[idx];
                    spicaRssIndex++;
                    lastRssReadAt = Date.now();
                    const useMale = spicaAnchorFlip;
                    spicaAnchorFlip = !spicaAnchorFlip;
                    setSpicaRssBox(`📰 RSS ${idx + 1}/${items.length} ${useMale ? '👨' : '👩'}`, line, false);
                    speakFaintRssLine(line, useMale);
                }
                return;
            }

            // VOZ / RADIO mode ONLY (strictly skipped when RSS is selected)
            if (spicaSourceMode !== 'voz') return;
            const st = SPICA_STATIONS.find(s => s.id === spicaStationId) || SPICA_STATIONS[0];
            if (st && st.url) {
                startSpicaLiveStation(st);
            }
        }

        function scheduleNextSpicaSnippet(initialDelayMs) {
            if (!spicaOn) return;
            if (spicaTimer) clearTimeout(spicaTimer);
            const delayMs = typeof initialDelayMs === 'number' ? initialDelayMs : (14000 + Math.random() * 4000);
            spicaTimer = setTimeout(async () => {
                if (!spicaOn) return;
                if (isTableIdleForRss()) {
                    await playSpicaFootballSnippet(false);
                    if (spicaOn) scheduleNextSpicaSnippet();
                } else {
                    // Balls are rolling or Mateo is speaking — retry shortly
                    scheduleNextSpicaSnippet(2000);
                }
            }, delayMs);
        }

        // Trigger RSS reading right after Mateo finishes speaking (balls stopped, low CPU)
        window._onMateoFinishedForRss = function () {
            if (!spicaOn || spicaSourceMode !== 'rss') return;
            if (Date.now() - lastRssReadAt < 12000) return;
            setTimeout(() => {
                if (isTableIdleForRss()) {
                    playSpicaFootballSnippet(false);
                }
            }, 700);
        };

        function refreshSpicaSrcBtn() {
            const b = document.getElementById('bt-spica-src-btn');
            if (!b) return;
            b.textContent = (spicaSourceMode === 'rss' && !IS_FILE_PROTOCOL) ? 'RSS' : 'VOZ';
            b.style.color = (spicaSourceMode === 'rss' && !IS_FILE_PROTOCOL) ? '#7dff9b' : '#f5d27a';
        }

        function startSpicaLiveStation(st) {
            if (!st || !st.url) return;
            if (spicaLiveAudio && spicaLiveAudio._stationId === st.id && !spicaLiveAudio.paused) return;
            if (spicaLiveAudio) {
                try { spicaLiveAudio.pause(); spicaLiveAudio.src = ''; } catch (e) {}
                spicaLiveAudio = null;
            }
            const audio = new Audio(st.url);
            audio.volume = Math.max(0, Math.min(0.25, spicaHumLevel * 0.25));
            audio._stationId = st.id;
            spicaLiveAudio = audio;
            if (typeof setStatus === 'function') setStatus(`📻 Sintonizando ${st.name}...`);
            audio.onerror = () => {
                if (spicaLiveAudio === audio && typeof setStatus === 'function') {
                    setStatus(`⚠️ No se pudo conectar a ${st.name}. Probá otra emisora en el menú.`);
                }
            };
            const p = audio.play();
            if (p && typeof p.catch === 'function') {
                p.catch(() => {
                    if (spicaLiveAudio === audio && typeof setStatus === 'function') {
                        setStatus(`⚠️ ${st.name} bloqueada o sin señal. Probá otra emisora.`);
                    }
                });
            }
        }

        const spicaStationSel = document.getElementById('bt-spica-station-select');
        if (spicaStationSel) {
            spicaStationSel.innerHTML = SPICA_STATIONS.map(s => `<option value="${s.id}">${s.name}</option>`).join('');
            spicaStationSel.value = spicaStationId;
            spicaStationSel.addEventListener('pointerdown', (e) => e.stopPropagation());
            spicaStationSel.addEventListener('mousedown', (e) => e.stopPropagation());
            spicaStationSel.addEventListener('click', (e) => e.stopPropagation());
            spicaStationSel.addEventListener('change', (e) => {
                e.stopPropagation();
                spicaStationId = spicaStationSel.value;
                localStorage.setItem('bt_spica_station', spicaStationId);
                if (spicaOn && (spicaSourceMode === 'voz' || IS_FILE_PROTOCOL)) {
                    stopSpicaBed();
                    playSpicaTuneClick();
                    startSpicaBed();
                    playSpicaFootballSnippet(true);
                    scheduleNextSpicaSnippet(15000);
                }
            });
        }

        function refreshSpicaUI() {
            spicaWrap.classList.toggle('spica-on', spicaOn);
            if (spicaStatusEl) {
                spicaStatusEl.textContent = spicaOn
                    ? ((spicaSourceMode === 'rss' && !IS_FILE_PROTOCOL) ? 'SPICA RSS' : 'SPICA RADIO')
                    : 'SPICA OFF';
            }
            const rssBox = document.getElementById('bt-spica-rss-box');
            if (rssBox) {
                rssBox.style.display = (spicaOn && spicaSourceMode === 'rss') ? 'block' : 'none';
            }
            if (spicaStationSel) {
                spicaStationSel.style.display = (spicaOn && (spicaSourceMode === 'voz' || IS_FILE_PROTOCOL)) ? 'block' : 'none';
            }
            refreshSpicaSrcBtn();
        }

        function startSpicaIfEnabled() {
            if (!spicaOn) return;
            startSpicaBed();
            if (!spicaTimer) scheduleNextSpicaSnippet(1800);
        }

        function toggleSpicaRadio(e) {
            e.stopPropagation();
            if (spicaWrap._justDragged) return;
            spicaOn = !spicaOn;
            localStorage.setItem('bt_spica_on', spicaOn ? '1' : '0');
            refreshSpicaUI();
            if (spicaOn) {
                if (typeof window.btTurnOffVintageTv === 'function') window.btTurnOffVintageTv();
                playSpicaTuneClick();
                startSpicaBed();
                playSpicaFootballSnippet(true);
                scheduleNextSpicaSnippet(15000);
                if (typeof setStatus === 'function') {
                    setStatus((spicaSourceMode === 'rss' && !IS_FILE_PROTOCOL)
                        ? '📻 Radio Spica RSS prendida bajito — leyendo titulares de Uruguay.'
                        : '📻 Radio Spica Voz prendida bajito.');
                }
            } else {
                stopSpicaBed();
                if (typeof setStatus === 'function') {
                    setStatus('📻 Radio Spica apagada.');
                }
            }
        }
        spicaEl.addEventListener('click', toggleSpicaRadio);
        spicaStatusEl.addEventListener('click', toggleSpicaRadio);

        const spicaRssBoxEl = document.getElementById('bt-spica-rss-box');
        if (spicaRssBoxEl) {
            spicaRssBoxEl.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (!spicaOn || spicaSourceMode !== 'rss') return;
                const items = await fetchUruguayanRssHeadlines(true);
                if (spicaOn && items && items.length) {
                    const idx = spicaRssIndex % items.length;
                    const line = items[idx];
                    spicaRssIndex++;
                    lastRssReadAt = Date.now();
                    const useMale = spicaAnchorFlip;
                    spicaAnchorFlip = !spicaAnchorFlip;
                    setSpicaRssBox(`📰 RSS ${idx + 1}/${items.length} ${useMale ? '👨' : '👩'}`, line, false);
                    speakFaintRssLine(line, useMale);
                }
            });
        }

        const spicaSrcBtn = document.getElementById('bt-spica-src-btn');
        if (spicaSrcBtn) {
            spicaSrcBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                spicaSourceMode = spicaSourceMode === 'rss' ? 'voz' : 'rss';
                localStorage.setItem('bt_spica_source', spicaSourceMode);
                refreshSpicaUI();
                if (spicaOn) {
                    stopSpicaBed();
                    playSpicaTuneClick();
                    startSpicaBed();
                    playSpicaFootballSnippet(true);
                    scheduleNextSpicaSnippet(15000);
                }
            });
        }
        window.btTurnOffSpica = function () {
            if (!spicaOn) return;
            spicaOn = false;
            localStorage.setItem('bt_spica_on', '0');
            stopSpicaBed();
            refreshSpicaUI();
        };
        refreshSpicaUI();


        // =========================================================
        // 16.5 VINTAGE BAR CRT TV (RIGHT SIDE) — URUGUAY M3U IPTV
        //      - Loads https://iptv-org.github.io/iptv/countries/uy.m3u
        //      - Lazy-loads hls.js for .m3u8 playback in Chrome/Edge
        //      - Mutually exclusive with Radio Spica (TV ON <-> Spica OFF)
        // =========================================================
        const TV_M3U_FEEDS = [
            { code: 'uy',     label: '🇺🇾 Uruguay',   url: 'https://iptv-org.github.io/iptv/countries/uy.m3u' },
            { code: 'ar',     label: '🇦🇷 Argentina', url: 'https://iptv-org.github.io/iptv/countries/ar.m3u' },
            { code: 'sports', label: '⚽ Deportes',   url: 'https://iptv-org.github.io/iptv/categories/sports.m3u' }
        ];
        const TV_FAVS_KEY = 'bt_tv_favorites';
        let tvFavorites = [];
        try {
            const savedFavs = JSON.parse(localStorage.getItem(TV_FAVS_KEY) || '[]');
            if (Array.isArray(savedFavs)) tvFavorites = savedFavs;
        } catch (e) { tvFavorites = []; }
        function saveTvFavorites() {
            try { localStorage.setItem(TV_FAVS_KEY, JSON.stringify(tvFavorites)); } catch (e) {}
        }
        const TV_BLOCKED_KEY = 'bt_tv_blocked';
        let tvBlockedUrls = new Set();
        try {
            const savedBlk = JSON.parse(localStorage.getItem(TV_BLOCKED_KEY) || '[]');
            if (Array.isArray(savedBlk)) tvBlockedUrls = new Set(savedBlk);
        } catch (e) {}
        function saveTvBlocked() {
            try { localStorage.setItem(TV_BLOCKED_KEY, JSON.stringify(Array.from(tvBlockedUrls))); } catch (e) {}
        }
        function markTvChannelBlocked(url, chName) {
            if (!url) return;
            tvBlockedUrls.add(url);
            saveTvBlocked();
            if (tvStatusMsg) tvStatusMsg.textContent = `🚫 Ocultado (bloqueado/offline): ${chName}`;
            renderTvChannelDropdown();
        }
        const TV_FILTERED_M3U_URL = './audio/tv_channels.m3u';
        let tvOn = false;
        let tvChannels = [];
        let tvSelectedUrl = localStorage.getItem('bt_tv_channel') || '';
        let tvVol = parseFloat(localStorage.getItem('bt_tv_vol'));
        if (isNaN(tvVol) || tvVol < 0 || tvVol > 1) tvVol = 0.25;
        let tvBig = false;
        let tvPos = null;
        try {
            const sp = JSON.parse(localStorage.getItem('bt_tv_pos') || 'null');
            if (sp && typeof sp.x === 'number' && typeof sp.y === 'number') tvPos = sp;
        } catch (e) {}
        let tvHls = null;

        const tvStyle = document.createElement('style');
        tvStyle.textContent = `
            #bt-tv-wrap {
                position: fixed !important;
                top: 76px;
                right: 44px;
                left: auto;
                width: 226px !important;
                max-width: 226px !important;
                z-index: 952;
                display: flex !important;
                flex-direction: column;
                align-items: flex-end;
                gap: 3px;
                user-select: none;
                font-family: Inter, system-ui, sans-serif;
            }
            #bt-tv-wrap.tv-big {
                width: 356px !important;
                max-width: 356px !important;
                z-index: 1200;
            }
            #bt-tv-wrap.tv-big #bt-tv-cabinet {
                width: 352px;
            }
            #bt-tv-wrap.tv-big .bt-tv-screen-bezel {
                height: 200px;
            }
            #bt-tv-wrap.tv-big .bt-tv-antennas {
                margin-right: 136px;
            }
            .bt-tv-drag-bar {
                display: flex;
                align-items: center;
                justify-content: space-between;
                width: 100%;
                cursor: grab;
                touch-action: none;
                padding: 0 2px 2px 2px;
                font-size: 9px;
                font-weight: 800;
                color: #d7c099;
                letter-spacing: 0.5px;
            }
            .bt-tv-drag-bar:active { cursor: grabbing; }
            #bt-tv-size-btn {
                padding: 1px 5px;
                font-size: 10px;
                line-height: 1;
                border-radius: 4px;
                border: 1px solid rgba(201, 161, 74, 0.55);
                background: #2b170b;
                color: #f5d27a;
                cursor: pointer;
            }
            .bt-tv-antennas {
                width: 72px;
                height: 14px;
                position: relative;
                margin-right: 72px;
                margin-bottom: -3px;
                pointer-events: none;
            }
            .bt-tv-ant {
                position: absolute;
                bottom: 0;
                width: 2px;
                height: 18px;
                background: linear-gradient(180deg, #e0e0e0 0%, #7d7d7d 100%);
                border-radius: 2px;
            }
            .bt-tv-ant.left { left: 28px; transform: rotate(-32deg); transform-origin: bottom center; }
            .bt-tv-ant.right { right: 28px; transform: rotate(32deg); transform-origin: bottom center; }
            #bt-tv-cabinet {
                width: 222px;
                box-sizing: border-box;
                padding: 7px 7px 6px 7px;
                border-radius: 10px;
                background: linear-gradient(160deg, #5e3419 0%, #3b1e0c 55%, #231005 100%);
                border: 2px solid #8c5a2b;
                box-shadow: inset 0 1px 2px rgba(255, 215, 165, 0.25), 0 6px 18px rgba(0, 0, 0, 0.78);
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            .bt-tv-screen-bezel {
                position: relative;
                width: 100%;
                height: 126px;
                border-radius: 10px / 12px;
                background: #0c0e0d;
                border: 2px solid #1e1610;
                box-shadow: inset 0 0 14px rgba(0, 0, 0, 0.95);
                overflow: hidden;
                cursor: pointer;
            }
            #bt-tv-video {
                width: 100%;
                height: 100%;
                object-fit: cover;
                display: none;
                background: #000;
            }
            .bt-tv-screen-off {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                background: radial-gradient(circle at 35% 30%, #262c29 0%, #101312 65%, #060807 100%);
                color: #9ba8a0;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.6px;
                text-align: center;
                padding: 6px;
            }
            .bt-tv-crt-scan {
                position: absolute;
                inset: 0;
                pointer-events: none;
                background: repeating-linear-gradient(
                    0deg,
                    rgba(0, 0, 0, 0.14) 0px,
                    rgba(0, 0, 0, 0.14) 1px,
                    transparent 1px,
                    transparent 3px
                );
            }
            .bt-tv-controls {
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 3px;
                width: 100%;
                box-sizing: border-box;
                overflow: hidden;
            }
            #bt-tv-power-btn {
                padding: 2px 6px;
                font-size: 9px;
                font-weight: 800;
                border-radius: 4px;
                border: 1px solid rgba(201, 161, 74, 0.6);
                background: #2b170b;
                color: #c8b596;
                cursor: pointer;
                white-space: nowrap;
            }
            #bt-tv-wrap.tv-on #bt-tv-power-btn {
                color: #7dff9b;
                border-color: #7dff9b;
                background: #143622;
            }
            #bt-tv-fav-btn {
                display: none;
                padding: 3px 8px;
                font-size: 11px;
                line-height: 1;
                border-radius: 4px;
                border: 1px solid rgba(201, 161, 74, 0.55);
                background: #2b170b;
                color: #c8b596;
                cursor: pointer;
            }
            @media (pointer: coarse) {
                #bt-tv-power-btn { padding: 4px 8px !important; }
                #bt-tv-fav-btn { padding: 4px 9px !important; }
                #bt-tv-scan-btn { padding: 4px 8px !important; }
            }
            #bt-tv-wrap.tv-on #bt-tv-fav-btn { display: inline-block; }
            #bt-tv-fav-btn.is-fav {
                color: #ffd700;
                border-color: #ffd700;
                background: #47300c;
            }
            #bt-tv-scan-btn {
                display: none;
                padding: 2px 5px;
                font-size: 10px;
                line-height: 1;
                border-radius: 4px;
                border: 1px solid rgba(201, 161, 74, 0.55);
                background: #2b170b;
                color: #f5d27a;
                cursor: pointer;
            }
            #bt-tv-wrap.tv-on #bt-tv-scan-btn { display: inline-block; }
            #bt-tv-scan-btn.scanning {
                background: #5a2614;
                color: #7dff9b;
                border-color: #7dff9b;
            }
            #bt-tv-scan-bar-wrap {
                display: none;
                width: 100%;
                height: 4px;
                background: #0d0603;
                border-radius: 2px;
                overflow: hidden;
                border: 1px solid rgba(201, 161, 74, 0.35);
            }
            #bt-tv-scan-bar-fill {
                width: 0%;
                height: 100%;
                background: linear-gradient(90deg, #7dff9b, #f5d27a);
                transition: width 0.15s linear;
            }
            #bt-tv-vol-slider {
                width: 48px !important; max-width: 48px !important; min-width: 0 !important;
                height: 8px;
                accent-color: #f5d27a;
                cursor: pointer;
                margin: 0;
            }
            #bt-tv-chan-picker {
                display: none;
                position: relative;
                width: 100%;
            }
            #bt-tv-wrap.tv-on #bt-tv-chan-picker { display: block; }
            #bt-tv-chan-btn {
                width: 100%;
                box-sizing: border-box;
                display: flex;
                align-items: center;
                justify-content: space-between;
                gap: 4px;
                padding: 3px 6px;
                font-size: 9.5px;
                font-weight: 700;
                background: rgba(14, 7, 3, 0.94);
                color: #f5d27a;
                border: 1px solid rgba(201, 161, 74, 0.55);
                border-radius: 4px;
                cursor: pointer;
                text-align: left;
            }
            #bt-tv-chan-btn-label {
                overflow: hidden;
                text-overflow: ellipsis;
                white-space: nowrap;
                flex: 1;
            }
            #bt-tv-chan-menu {
                display: none;
                position: absolute;
                top: calc(100% + 3px);
                left: 0;
                right: 0;
                max-height: 240px;
                overflow-y: auto;
                background: #140a05;
                border: 1px solid #c9a14a;
                border-radius: 5px;
                box-shadow: 0 8px 22px rgba(0, 0, 0, 0.85);
                z-index: 1300;
                padding: 2px 0;
            }
            #bt-tv-chan-menu.open { display: block; }
            .bt-tv-grp-hdr {
                display: flex;
                align-items: center;
                justify-content: space-between;
                padding: 4px 7px;
                font-size: 9.5px;
                font-weight: 800;
                color: #f5d27a;
                background: #2b170b;
                border-bottom: 1px solid rgba(201, 161, 74, 0.25);
                cursor: pointer;
                user-select: none;
            }
            .bt-tv-grp-hdr:hover { background: #3d2110; }
            .bt-tv-grp-list { display: block; }
            .bt-tv-grp-list.folded { display: none; }
            .bt-tv-chan-opt {
                padding: 3px 8px 3px 14px;
                font-size: 9.5px;
                color: #f3e6cc;
                cursor: pointer;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            .bt-tv-chan-opt:hover { background: rgba(201, 161, 74, 0.22); }
            .bt-tv-chan-opt.selected {
                background: rgba(201, 161, 74, 0.35);
                color: #7dff9b;
                font-weight: 800;
            }
            #bt-tv-status-msg {
                display: none;
                font-size: 8.5px;
                color: #d7c099;
                text-align: center;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
            #bt-tv-wrap.tv-on #bt-tv-status-msg { display: block; }
        `;
        document.head.appendChild(tvStyle);

        const tvWrap = document.createElement('div');
        tvWrap.id = 'bt-tv-wrap';
        tvWrap.innerHTML = `
            <div class="bt-tv-antennas">
                <div class="bt-tv-ant left"></div>
                <div class="bt-tv-ant right"></div>
            </div>
            <div id="bt-tv-cabinet">
                <div class="bt-tv-drag-bar" id="bt-tv-drag-bar" title="Arrastrá para mover la TV (doble clic para volver a la esquina)">
                    <span>⠿ TV EL TURISTA</span>
                    <button type="button" id="bt-tv-size-btn" title="Agrandar / Achicar TV">⤢</button>
                </div>
                <div class="bt-tv-screen-bezel" id="bt-tv-screen-btn" title="TV del Bar — Clic para prender / apagar">
                    <video id="bt-tv-video" playsinline autoplay></video>
                    <div class="bt-tv-screen-off" id="bt-tv-off-label">📺 TV OFF<span style="font-size:8px;font-weight:500;margin-top:2px;opacity:0.75;">🇺🇾 UY / 🇦🇷 AR TV</span></div>
                    <div class="bt-tv-crt-scan"></div>
                </div>
                <div class="bt-tv-controls">
                    <div style="display:flex;align-items:center;gap:10px;">
                        <button type="button" id="bt-tv-power-btn">OFF</button>
                        <button type="button" id="bt-tv-fav-btn" title="Agregar o quitar de Favoritos" style="margin-left:2px;">☆</button>
                        <button type="button" id="bt-tv-scan-btn" title="Sintonizador OTA: escanear canales y ocultar los que no funcionan">📡</button>
                    </div>
                    <div style="display:flex;align-items:center;gap:3px;">
                        <span style="font-size:8px;color:#f5d27a;">🔊</span>
                        <input type="range" id="bt-tv-vol-slider" min="0" max="1" step="0.05" value="${tvVol}">
                    </div>
                </div>
                <div id="bt-tv-chan-picker">
                    <button type="button" id="bt-tv-chan-btn" title="Elegir canal (clic en cada grupo para plegar/desplegar)">
                        <span id="bt-tv-chan-btn-label">Elegir canal...</span>
                        <span>▾</span>
                    </button>
                    <div id="bt-tv-chan-menu"></div>
                </div>
                <div id="bt-tv-scan-bar-wrap"><div id="bt-tv-scan-bar-fill"></div></div>
                <div id="bt-tv-status-msg">Listo</div>
            </div>
        `;
        document.body.appendChild(tvWrap);

        const tvVideo = document.getElementById('bt-tv-video');
        const tvOffLabel = document.getElementById('bt-tv-off-label');
        const tvPowerBtn = document.getElementById('bt-tv-power-btn');
        const tvScreenBtn = document.getElementById('bt-tv-screen-btn');
        const tvVolSlider = document.getElementById('bt-tv-vol-slider');
        const tvFavBtn = document.getElementById('bt-tv-fav-btn');
        const tvScanBtn = document.getElementById('bt-tv-scan-btn');
        const tvScanBarWrap = document.getElementById('bt-tv-scan-bar-wrap');
        const tvScanBarFill = document.getElementById('bt-tv-scan-bar-fill');
        const tvChanBtn = document.getElementById('bt-tv-chan-btn');
        const tvChanBtnLabel = document.getElementById('bt-tv-chan-btn-label');
        const tvChanMenu = document.getElementById('bt-tv-chan-menu');
        const tvFoldedGroups = new Set();
        let tvFoldInitialized = false;
        let tvScanning = false;
        let tvScanAbort = false;
        const tvStatusMsg = document.getElementById('bt-tv-status-msg');
        let tvGroupedByFeed = [];

        function refreshTvFavBtn() {
            if (!tvFavBtn) return;
            const isFav = !!tvSelectedUrl && tvFavorites.some(f => f.url === tvSelectedUrl);
            tvFavBtn.textContent = isFav ? '⭐' : '☆';
            tvFavBtn.classList.toggle('is-fav', isFav);
            tvFavBtn.title = isFav ? 'Quitar canal de Favoritos' : 'Guardar canal en Favoritos';
        }

        function renderTvChannelDropdown() {
            if (!tvChanMenu) return;
            const sortByName = (a, b) => (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base' });
            const groups = [];
            const visibleFavs = tvFavorites.filter(f => !tvBlockedUrls.has(f.url)).sort(sortByName);
            if (visibleFavs.length) {
                groups.push({ key: 'favs', label: '⭐ Favoritos', items: visibleFavs, isFav: true });
            }
            const favUrlSet = new Set(visibleFavs.map(f => f.url));
            for (const g of tvGroupedByFeed) {
                const visibleItems = g.items
                    .filter(c => !tvBlockedUrls.has(c.url) && !favUrlSet.has(c.url))
                    .sort(sortByName);
                if (!visibleItems.length) continue;
                groups.push({ key: g.label, label: g.label, items: visibleItems, isFav: false });
            }

            const visibleAll = [];
            groups.forEach(g => g.items.forEach(c => visibleAll.push(c)));

            if (!tvSelectedUrl || !visibleAll.some(c => c.url === tvSelectedUrl)) {
                tvSelectedUrl = visibleAll.length ? visibleAll[0].url : '';
            }

            // On first load, fold large non-active groups so the list starts neat and compact
            if (!tvFoldInitialized && groups.length) {
                tvFoldInitialized = true;
                groups.forEach(g => {
                    const hasSelected = g.items.some(c => c.url === tvSelectedUrl);
                    if (!g.isFav && !hasSelected) tvFoldedGroups.add(g.key);
                });
            }

            const activeItem = visibleAll.find(c => c.url === tvSelectedUrl);
            if (tvChanBtnLabel) {
                tvChanBtnLabel.textContent = activeItem
                    ? ((favUrlSet.has(activeItem.url) ? '⭐ ' : '') + activeItem.name)
                    : 'Sin canales disponibles';
            }

            tvChanMenu.innerHTML = '';
            if (!groups.length) {
                const empty = document.createElement('div');
                empty.className = 'bt-tv-chan-opt';
                empty.textContent = 'Sin canales disponibles';
                tvChanMenu.appendChild(empty);
            } else {
                groups.forEach(g => {
                    const isFolded = tvFoldedGroups.has(g.key);
                    const hdr = document.createElement('div');
                    hdr.className = 'bt-tv-grp-hdr';
                    hdr.innerHTML = `<span>${isFolded ? '▸' : '▾'} ${g.label}</span><span style="opacity:0.75;">(${g.items.length})</span>`;

                    const listDiv = document.createElement('div');
                    listDiv.className = 'bt-tv-grp-list' + (isFolded ? ' folded' : '');

                    hdr.addEventListener('click', (e) => {
                        e.stopPropagation();
                        if (tvFoldedGroups.has(g.key)) {
                            tvFoldedGroups.delete(g.key);
                            listDiv.classList.remove('folded');
                            hdr.firstElementChild.textContent = `▾ ${g.label}`;
                        } else {
                            tvFoldedGroups.add(g.key);
                            listDiv.classList.add('folded');
                            hdr.firstElementChild.textContent = `▸ ${g.label}`;
                        }
                    });

                    g.items.forEach(c => {
                        const opt = document.createElement('div');
                        opt.className = 'bt-tv-chan-opt' + (c.url === tvSelectedUrl ? ' selected' : '');
                        opt.textContent = (g.isFav ? '⭐ ' : '') + c.name;
                        opt.title = c.name;
                        opt.addEventListener('click', (e) => {
                            e.stopPropagation();
                            tvSelectedUrl = c.url;
                            localStorage.setItem('bt_tv_channel', tvSelectedUrl);
                            tvChanMenu.classList.remove('open');
                            renderTvChannelDropdown();
                            if (tvOn) playTvChannel(tvSelectedUrl);
                        });
                        listDiv.appendChild(opt);
                    });

                    tvChanMenu.appendChild(hdr);
                    tvChanMenu.appendChild(listDiv);
                });
            }


            refreshTvFavBtn();
        }

        const tvDragBar = document.getElementById('bt-tv-drag-bar');
        const tvSizeBtn = document.getElementById('bt-tv-size-btn');

        function applyTvPosition() {
            const tvW = tvBig ? 356 : 226;
            if (tvPos) {
                const maxX = Math.max(10, window.innerWidth - tvW - 14);
                const maxY = Math.max(10, window.innerHeight - 120);
                const x = Math.max(6, Math.min(maxX, tvPos.x));
                const y = Math.max(6, Math.min(maxY, tvPos.y));
                tvWrap.style.setProperty('left', x + 'px', 'important');
                tvWrap.style.setProperty('top', y + 'px', 'important');
                tvWrap.style.setProperty('right', 'auto', 'important');
            } else {
                tvWrap.style.setProperty('left', 'auto', 'important');
                tvWrap.style.setProperty('right', '44px', 'important');
                const header = document.querySelector('header');
                if (header) {
                    const bottom = Math.ceil(header.getBoundingClientRect().bottom);
                    tvWrap.style.setProperty('top', Math.max(70, bottom + 4) + 'px', 'important');
                }
            }
        }

        function refreshTvSizeUI() {
            tvWrap.classList.toggle('tv-big', tvBig);
            if (tvSizeBtn) {
                tvSizeBtn.textContent = tvBig ? '⤡' : '⤢';
                tvSizeBtn.title = tvBig ? 'Achicar TV' : 'Agrandar TV';
            }
            applyTvPosition();
        }
        refreshTvSizeUI();

        if (tvSizeBtn) {
            tvSizeBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                tvBig = !tvBig;
                localStorage.setItem('bt_tv_big', tvBig ? '1' : '0');
                refreshTvSizeUI();
            });
        }

        if (tvDragBar) {
            let draggingTv = false;
            let dragOffX = 0, dragOffY = 0;
            tvDragBar.addEventListener('pointerdown', (e) => {
                if (e.target && e.target.id === 'bt-tv-size-btn') return;
                e.preventDefault();
                e.stopPropagation();
                draggingTv = true;
                const rect = tvWrap.getBoundingClientRect();
                dragOffX = e.clientX - rect.left;
                dragOffY = e.clientY - rect.top;
                tvDragBar.setPointerCapture && tvDragBar.setPointerCapture(e.pointerId);
            });
            window.addEventListener('pointermove', (e) => {
                if (!draggingTv) return;
                tvPos = { x: e.clientX - dragOffX, y: e.clientY - dragOffY };
                applyTvPosition();
            });
            window.addEventListener('pointerup', () => {
                if (!draggingTv) return;
                draggingTv = false;
                if (tvPos) {
                    try { localStorage.setItem('bt_tv_pos', JSON.stringify(tvPos)); } catch (e) {}
                }
            });
            tvDragBar.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                tvPos = null;
                localStorage.removeItem('bt_tv_pos');
                applyTvPosition();
            });
        }

        function positionVintageTv() {
            applyTvPosition();
        }
        positionVintageTv();
        setTimeout(positionVintageTv, 250);
        window.addEventListener('resize', positionVintageTv);
        document.addEventListener('fullscreenchange', () => setTimeout(positionVintageTv, 120));

        function ensureHlsLib() {
            if (window.Hls) return Promise.resolve(window.Hls);
            return new Promise((resolve) => {
                const s = document.createElement('script');
                s.src = 'https://cdn.jsdelivr.net/npm/hls.js@1/dist/hls.min.js';
                s.onload = () => resolve(window.Hls || null);
                s.onerror = () => resolve(null);
                document.head.appendChild(s);
            });
        }

        async function loadUruguayM3uChannels() {
            if (tvChannels.length) return tvChannels;
            if (tvStatusMsg) tvStatusMsg.textContent = 'Cargando canales sintonizados...';
            const allParsed = [];
            tvGroupedByFeed = [];

            // 1. Try pre-filtered M3U generated by GitHub Actions every 6 hours
            if (!IS_FILE_PROTOCOL) {
                try {
                    const resp = await fetch(TV_FILTERED_M3U_URL + '?t=' + Date.now(), { cache: 'no-store' });
                    if (resp.ok) {
                        const text = await resp.text();
                        const lines = text.split(/\r?\n/);
                        const groupMap = new Map();
                        let pendingName = '';
                        let pendingGroup = '📺 TV';
                        for (const raw of lines) {
                            const line = raw.trim();
                            if (!line) continue;
                            if (line.startsWith('#EXTINF')) {
                                const gm = line.match(/group-title="([^"]+)"/i);
                                pendingGroup = gm ? gm[1] : '📺 TV';
                                const commaIdx = line.lastIndexOf(',');
                                pendingName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : 'Canal';
                            } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
                                if (window.location.protocol === 'https:' && line.startsWith('http://')) {
                                    pendingName = '';
                                    continue;
                                }
                                const item = { name: pendingName || 'Canal', url: line, country: pendingGroup };
                                if (!groupMap.has(pendingGroup)) groupMap.set(pendingGroup, []);
                                groupMap.get(pendingGroup).push(item);
                                allParsed.push(item);
                                pendingName = '';
                            }
                        }
                        if (allParsed.length) {
                            groupMap.forEach((items, label) => tvGroupedByFeed.push({ label, items }));
                            tvChannels = allParsed;
                            renderTvChannelDropdown();
                            return tvChannels;
                        }
                    }
                } catch (e) {}
            }

            // 2. Fallback: load directly from iptv-org M3U feeds
            if (tvStatusMsg) tvStatusMsg.textContent = 'Cargando UY + AR + Deportes...';

            for (const feed of TV_M3U_FEEDS) {
                try {
                    const resp = await fetch(feed.url, { cache: 'no-store' });
                    if (!resp.ok) continue;
                    const text = await resp.text();
                    const lines = text.split(/\r?\n/);
                    const groupItems = [];
                    let pendingName = '';
                    for (const raw of lines) {
                        const line = raw.trim();
                        if (!line) continue;
                        if (line.startsWith('#EXTINF')) {
                            const commaIdx = line.lastIndexOf(',');
                            pendingName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : 'Canal';
                        } else if (!line.startsWith('#') && /^https?:\/\//i.test(line)) {
                            if (window.location.protocol === 'https:' && line.startsWith('http://')) {
                                pendingName = '';
                                continue;
                            }
                            const cleanName = pendingName || ('Canal ' + (groupItems.length + 1));
                            if (/\[\s*(geo-blocked|not 24\/7)\s*\]/i.test(cleanName)) {
                                pendingName = '';
                                continue;
                            }
                            const item = {
                                name: cleanName,
                                url: line,
                                country: feed.code
                            };
                            groupItems.push(item);
                            allParsed.push(item);
                            pendingName = '';
                        }
                    }
                    if (groupItems.length) {
                        tvGroupedByFeed.push({ label: feed.label, items: groupItems });
                    }
                } catch (e) {}
            }

            tvChannels = allParsed;
            renderTvChannelDropdown();
            if (!tvChannels.length && tvStatusMsg) tvStatusMsg.textContent = 'Error cargando M3U';
            return tvChannels;
        }

        function stopTvStream() {
            if (tvHls) {
                try { tvHls.destroy(); } catch (e) {}
                tvHls = null;
            }
            if (tvVideo) {
                try { tvVideo.pause(); tvVideo.removeAttribute('src'); tvVideo.load(); } catch (e) {}
                tvVideo.style.display = 'none';
            }
            if (tvOffLabel) tvOffLabel.style.display = 'flex';
        }

        async function playTvChannel(url) {
            if (!tvOn || !url || !tvVideo) return;
            stopTvStream();
            const ch = tvChannels.find(c => c.url === url);
            const chName = ch ? ch.name : 'Canal UY';
            if (tvStatusMsg) tvStatusMsg.textContent = `Sintonizando ${chName}...`;
            tvVideo.volume = Math.max(0, Math.min(0.45, tvVol * 0.45));
            tvVideo.style.display = 'block';
            if (tvOffLabel) tvOffLabel.style.display = 'none';

            if (/\.m3u8(\?|$)/i.test(url) && !tvVideo.canPlayType('application/vnd.apple.mpegurl')) {
                const HlsLib = await ensureHlsLib();
                if (!tvOn) return;
                if (HlsLib && HlsLib.isSupported()) {
                    tvHls = new HlsLib({ maxBufferLength: 10, maxMaxBufferLength: 20 });
                    tvHls.loadSource(url);
                    tvHls.attachMedia(tvVideo);
                    tvHls.on(HlsLib.Events.MANIFEST_PARSED, () => {
                        if (tvStatusMsg) tvStatusMsg.textContent = `▶ ${chName}`;
                        tvVideo.play().catch(() => {});
                    });
                    tvHls.on(HlsLib.Events.ERROR, (ev, data) => {
                        if (data && data.fatal && tvOn) {
                            markTvChannelBlocked(url, chName);
                        }
                    });
                    return;
                }
            }

            tvVideo.src = url;
            tvVideo.onerror = () => {
                if (tvOn) markTvChannelBlocked(url, chName);
            };
            tvVideo.play().then(() => {
                if (tvOn && tvStatusMsg) tvStatusMsg.textContent = `▶ ${chName}`;
            }).catch(() => {
                if (tvOn) markTvChannelBlocked(url, chName);
            });
        }

        function refreshTvUI() {
            tvWrap.classList.toggle('tv-on', tvOn);
            if (tvPowerBtn) tvPowerBtn.textContent = tvOn ? 'ON' : 'OFF';
        }

        window.btTurnOffVintageTv = function () {
            if (!tvOn) return;
            tvScanAbort = true;
            tvScanning = false;
            tvOn = false;
            stopTvStream();
            refreshTvUI();
        };

        async function toggleVintageTv(e) {
            if (e) e.stopPropagation();
            tvOn = !tvOn;
            refreshTvUI();
            if (tvOn) {
                // Mutual exclusion: turn Spica OFF when TV turns ON
                if (typeof window.btTurnOffSpica === 'function') window.btTurnOffSpica();
                const list = await loadUruguayM3uChannels();
                if (tvOn && list.length) {
                    const url = tvSelectedUrl || list[0].url;
                    playTvChannel(url);
                }
            } else {
                stopTvStream();
            }
        }

        if (tvPowerBtn) tvPowerBtn.addEventListener('click', toggleVintageTv);
        if (tvScreenBtn) tvScreenBtn.addEventListener('click', toggleVintageTv);

        if (tvVolSlider) {
            tvVolSlider.addEventListener('click', (e) => e.stopPropagation());
            tvVolSlider.addEventListener('input', (e) => {
                e.stopPropagation();
                tvVol = parseFloat(tvVolSlider.value) || 0;
                localStorage.setItem('bt_tv_vol', String(tvVol));
                if (tvVideo) tvVideo.volume = Math.max(0, Math.min(0.45, tvVol * 0.45));
            });
        }

        function probeTvChannelSignal(url, HlsLib) {
            return new Promise((resolve) => {
                let settled = false;
                let hls = null;
                const vid = document.createElement('video');
                vid.muted = true;
                vid.playsInline = true;
                vid.preload = 'auto';

                const finish = (ok) => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(timer);
                    try { if (hls) hls.destroy(); } catch (e) {}
                    try {
                        vid.onloadeddata = null;
                        vid.oncanplay = null;
                        vid.onerror = null;
                        vid.pause();
                        vid.removeAttribute('src');
                        vid.load();
                    } catch (e) {}
                    resolve(ok);
                };

                // Generous 5.5s timeout per channel to confirm a real video signal
                const timer = setTimeout(() => finish(false), 5500);

                vid.onloadeddata = () => finish(true);
                vid.oncanplay = () => finish(true);
                vid.onerror = () => finish(false);

                const isHlsUrl = /\.m3u8(\?|$)/i.test(url);
                if (isHlsUrl && !vid.canPlayType('application/vnd.apple.mpegurl')) {
                    if (HlsLib && HlsLib.isSupported()) {
                        try {
                            hls = new HlsLib({
                                maxBufferLength: 4,
                                maxMaxBufferLength: 6,
                                manifestLoadingTimeOut: 4000,
                                levelLoadingTimeOut: 4000,
                                fragLoadingTimeOut: 4000,
                                manifestLoadingMaxRetry: 0,
                                levelLoadingMaxRetry: 0,
                                fragLoadingMaxRetry: 0
                            });
                            hls.on(HlsLib.Events.FRAG_LOADED, () => finish(true));
                            hls.on(HlsLib.Events.ERROR, (ev, data) => {
                                if (data && data.fatal) finish(false);
                            });
                            hls.loadSource(url);
                            hls.attachMedia(vid);
                            return;
                        } catch (e) {
                            finish(false);
                            return;
                        }
                    }
                    finish(false);
                    return;
                }

                try {
                    vid.src = url;
                    vid.load();
                } catch (e) {
                    finish(false);
                }
            });
        }

        async function runTvAutoScan() {
            if (tvScanning) {
                tvScanAbort = true;
                return;
            }
            if (!tvOn) return;
            const list = await loadUruguayM3uChannels();
            if (!list.length) return;

            const prevPaused = STATE.isPaused;
            STATE.isPaused = true;

            tvScanning = true;
            tvScanAbort = false;
            stopTvStream();
            tvBlockedUrls.clear();

            const manoloMsg = '📡 Manolo está moviendo la antena en el techo para agarrar bien los canales...';
            if (typeof setStatus === 'function') setStatus(manoloMsg);
            if (tvOffLabel) {
                tvOffLabel.style.display = 'flex';
                tvOffLabel.innerHTML = '📡 SINTONIZANDO...<span style="font-size:8.5px;font-weight:600;margin-top:4px;color:#f5d27a;line-height:1.25;">Manolo está moviendo la antena en el techo para agarrar bien los canales...</span>';
            }

            if (tvScanBtn) {
                tvScanBtn.classList.add('scanning');
                tvScanBtn.textContent = '⏹';
                tvScanBtn.title = 'Detener sintonización';
            }
            if (tvScanBarWrap) tvScanBarWrap.style.display = 'block';
            if (tvScanBarFill) tvScanBarFill.style.width = '0%';

            const HlsLib = await ensureHlsLib();

            const total = list.length;
            let checked = 0;
            let okCount = 0;
            const CONCURRENCY = 2; // Slow, real-signal scan (like a TV tuner)
            let cursor = 0;

            const worker = async () => {
                while (cursor < total && !tvScanAbort && tvOn) {
                    const idx = cursor++;
                    const ch = list[idx];
                    if (tvStatusMsg) tvStatusMsg.textContent = `📡 ${checked}/${total} (OK: ${okCount}) • ${ch.name}`;
                    const ok = await probeTvChannelSignal(ch.url, HlsLib);
                    if (tvScanAbort || !tvOn) break;
                    checked++;
                    if (ok) {
                        okCount++;
                    } else {
                        tvBlockedUrls.add(ch.url);
                    }
                    const pct = Math.round((checked / total) * 100);
                    if (tvScanBarFill) tvScanBarFill.style.width = pct + '%';
                    if (tvStatusMsg) tvStatusMsg.textContent = `📡 ${checked}/${total} (OK: ${okCount}) • ${ok ? '✅' : '🚫'} ${ch.name}`;
                }
            };

            await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

            tvScanning = false;
            STATE.isPaused = prevPaused;
            saveTvBlocked();
            renderTvChannelDropdown();

            if (tvOffLabel) {
                tvOffLabel.innerHTML = '📺 TV OFF<span style="font-size:8px;font-weight:500;margin-top:2px;opacity:0.75;">🇺🇾 UY / 🇦🇷 AR TV</span>';
            }
            if (tvScanBtn) {
                tvScanBtn.classList.remove('scanning');
                tvScanBtn.textContent = '📡';
                tvScanBtn.title = 'Sintonizador OTA: escanear canales y ocultar los que no funcionan';
            }
            if (tvScanBarWrap) tvScanBarWrap.style.display = 'none';

            if (!tvOn) return;
            if (tvScanAbort) {
                if (tvStatusMsg) tvStatusMsg.textContent = `⏹ Escaneo detenido (${okCount} OK)`;
                if (typeof setStatus === 'function') setStatus(`⏹ Manolo bajó del techo — escaneo detenido (${okCount} canales OK).`);
            } else {
                if (tvStatusMsg) tvStatusMsg.textContent = `✅ Sintonizados: ${okCount} canales OK`;
                if (typeof setStatus === 'function') setStatus(`✅ ¡Listo! Manolo acomodó la antena: ${okCount} canales con buena señal.`);
            }
            if (tvSelectedUrl) {
                playTvChannel(tvSelectedUrl);
            }
        }

        if (tvScanBtn) {
            tvScanBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                runTvAutoScan();
            });
        }





        if (tvFavBtn) {
            tvFavBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if (!tvSelectedUrl) return;
                const existingIdx = tvFavorites.findIndex(f => f.url === tvSelectedUrl);
                if (existingIdx >= 0) {
                    tvFavorites.splice(existingIdx, 1);
                } else {
                    const ch = tvChannels.find(c => c.url === tvSelectedUrl);
                    const name = ch ? ch.name : 'Canal Favorito';
                    tvFavorites.unshift({ name, url: tvSelectedUrl });
                }
                saveTvFavorites();
                renderTvChannelDropdown();
            });
        }

        if (tvChanBtn && tvChanMenu) {
            tvChanBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                tvChanMenu.classList.toggle('open');
            });
            tvChanMenu.addEventListener('click', (e) => e.stopPropagation());
            document.addEventListener('click', () => {
                tvChanMenu.classList.remove('open');
            });
        }
        refreshTvUI();

        // =========================================================
        // 17. CLASES MODE: CLEAR PASS / FAIL + CAPPED PESOS REWARDS
        //     - Easy lessons (follow, draw, english): $0.50
        //     - Bank pins (Por Banda): $0.75
        //     - Massé (Clase 6): $1.00
        //     - Session cap ("tops"): $5.00 max
        // =========================================================
        const CLASS_EARN_CAP = 5.00;
        let classEarnedSession = 0;
        let classShotSnapshot = null;

        // Capture pre-shot positions in Clases mode
        if (typeof window.executeShotForce === 'function' && !window.executeShotForce._classWrapped) {
            const prevExec = window.executeShotForce;
            window.executeShotForce = function () {
                if (STATE.gameMode === 'clases' && STATE.currentTurn === 'player' && !STATE.trickDemoRunning) {
                    const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                    const red = STATE.balls.find(b => b && b.type === 'red');
                    const yel = STATE.balls.find(b => b && b.type === 'yellow');
                    classShotSnapshot = {
                        lesson: STATE.currentLesson,
                        cueStartX: cue ? cue.x : 0,
                        cueStartY: cue ? cue.y : 0,
                        redStartX: red ? red.x : 0,
                        redStartY: red ? red.y : 0,
                        yelStartX: yel ? yel.x : 0,
                        yelStartY: yel ? yel.y : 0,
                        elevDeg: STATE.cueElevation || 0,
                        spinX: STATE.spinX || 0,
                        spinY: STATE.spinY || 0
                    };
                } else {
                    classShotSnapshot = null;
                }
                return prevExec.apply(this, arguments);
            };
            window.executeShotForce._classWrapped = true;
        }

        // Evaluate PASS / FAIL when a Clases shot finishes
        if (typeof window.finishTurn === 'function' && !window.finishTurn._classWrapped) {
            const prevFinish = window.finishTurn;
            window.finishTurn = function () {
                const snap = classShotSnapshot;
                const wasClases = STATE.gameMode === 'clases' && snap;
                const preFoulPin = !!STATE.cueHitPinFoul;
                let cueHitRed = false;
                let cueHitYel = false;
                const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                const red = STATE.balls.find(b => b && b.type === 'red');
                const yel = STATE.balls.find(b => b && b.type === 'yellow');
                if (wasClases && cue && cue.hasCollidedThisTurn) {
                    const hitHas = (t) => t && (cue.hasCollidedThisTurn.has(t) || cue.hasCollidedThisTurn.has(t.type) || cue.hasCollidedThisTurn.has(t.color));
                    cueHitRed = !!hitHas(red);
                    cueHitYel = !!hitHas(yel);
                }

                const res = prevFinish.apply(this, arguments);

                if (wasClases && cue) {
                    classShotSnapshot = null;
                    let passed = false;
                    let reward = 0.50;
                    let reason = '';

                    if (snap.lesson === 'follow') {
                        reward = 0.50;
                        passed = cueHitRed && (cue.x > snap.redStartX - 10);
                        reason = passed ? '¡Buen corrido! La blanca siguió hacia adelante.' : 'Pegale con golpe ALTO (Corrido) para que la blanca siga a la roja.';
                    } else if (snap.lesson === 'draw') {
                        reward = 0.50;
                        passed = cueHitRed && (cue.x < snap.redStartX - 25);
                        reason = passed ? '¡Excelente retroceso! La blanca volvió atrás.' : 'Pegale bien BAJO (Retroceso) para que la blanca vuelva hacia atrás.';
                    } else if (snap.lesson === 'right_english') {
                        reward = 0.50;
                        passed = (cue.x > snap.cueStartX + 35);
                        reason = passed ? '¡Perfecto efecto derecho en la banda!' : 'Tirale a la banda superior con efecto DERECHO para que abra a la derecha.';
                    } else if (snap.lesson === 'left_english') {
                        reward = 0.50;
                        passed = (cue.x < snap.cueStartX - 35);
                        reason = passed ? '¡Perfecto efecto izquierdo en la banda!' : 'Tirale a la banda superior con efecto IZQUIERDO para que abra a la izquierda.';
                    } else if (snap.lesson === 'bank_pins') {
                        reward = 0.75;
                        passed = cueHitYel && !preFoulPin;
                        reason = passed ? '¡Gran tiro por banda esquivando los palitos!' : (preFoulPin ? 'Falta: tocaste los palitos con tu bola.' : 'Usá la banda para llegar a la amarilla sin tocar los palitos.');
                    } else if (snap.lesson === 'masse_practice') {
                        reward = 1.00;
                        passed = (cueHitRed || cueHitYel) && !preFoulPin && snap.elevDeg >= 20;
                        reason = passed ? '¡Tremendo Massé! Curvaste alrededor de los palitos.' : (preFoulPin ? 'Falta: tocaste los palitos.' : 'Subí la elevación (20°+) con efecto para curvar alrededor de los palitos.');
                    }

                    if (passed) {
                        let payText = '';
                        if (classEarnedSession < CLASS_EARN_CAP) {
                            const actual = Math.min(reward, Math.round((CLASS_EARN_CAP - classEarnedSession) * 100) / 100);
                            classEarnedSession = Math.round((classEarnedSession + actual) * 100) / 100;
                            if (typeof window.addBarPesos === 'function') window.addBarPesos(actual);
                            payText = ` +$${actual.toFixed(2)} pesos (Clases: $${classEarnedSession.toFixed(2)}/$${CLASS_EARN_CAP.toFixed(2)})`;
                        } else {
                            payText = ` (Tope de $${CLASS_EARN_CAP.toFixed(2)} alcanzado en Clases)`;
                        }
                        showShotBreakdown(`<span class="bt-pts-pos">✅ ¡APROBADO!${payText}</span><span class="bt-pts-detail">${reason}</span>`);
                        if (typeof setStatus === 'function') setStatus(`✅ ¡APROBADO!${payText} — ${reason}`);
                    } else {
                        showShotBreakdown(`<span class="bt-pts-foul">❌ NO PASÓ</span><span class="bt-pts-detail">${reason}</span>`);
                        if (typeof setStatus === 'function') setStatus(`❌ NO PASÓ — ${reason} (Presioná R para reintentar)`);
                    }
                }
                return res;
            };
            window.finishTurn._classWrapped = true;
        }


        // =========================================================
        // 18. BEGINNER KEY-HINTS BAR (AUTO-HIDES AT SKILL >= 90%)
        //     Gently spotlights one control group at a time for new players
        // =========================================================
        const hintStyle = document.createElement('style');
        hintStyle.textContent = `
            #bt-key-hints {
                position: fixed !important;
                bottom: 68px !important;
                left: 50% !important;
                right: auto !important;
                transform: translateX(-50%) !important;
                width: auto !important;
                max-width: 94vw !important;
                z-index: 955;
                display: none;
                align-items: center;
                justify-content: center;
                gap: 8px;
                padding: 4px 12px;
                background: rgba(16, 8, 4, 0.90);
                border: 1px solid rgba(201, 161, 74, 0.60);
                border-radius: 999px;
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.65);
                font-family: Inter, system-ui, -apple-system, sans-serif;
                font-size: 10.5px;
                color: #d7c099;
                user-select: none;
                white-space: nowrap;
                overflow: hidden;
            }
            .bt-kh-item {
                display: inline-flex;
                align-items: center;
                gap: 4px;
                padding: 2px 6px;
                border-radius: 999px;
                border: 1px solid transparent;
                transition: background 0.35s ease, border-color 0.35s ease, color 0.35s ease, box-shadow 0.35s ease;
            }
            .bt-kh-item.glow {
                background: rgba(245, 210, 122, 0.18);
                border-color: rgba(245, 210, 122, 0.78);
                color: #fff3c4;
                box-shadow: 0 0 10px rgba(245, 210, 122, 0.35);
            }
            .bt-kh-item kbd {
                display: inline-block;
                padding: 1px 5px;
                font-family: inherit;
                font-size: 9.5px;
                font-weight: 800;
                color: #170c05;
                background: linear-gradient(180deg, #f5d27a 0%, #c99b32 100%);
                border: 1px solid #fff0b8;
                border-radius: 4px;
                line-height: 1.2;
            }
            .bt-kh-sep {
                color: rgba(201, 161, 74, 0.4);
                font-size: 10px;
            }
            #bt-kh-close {
                background: transparent;
                border: none;
                color: #b8a386;
                font-size: 11px;
                cursor: pointer;
                padding: 0 2px;
                line-height: 1;
            }
            #bt-kh-close:hover { color: #f5d27a; }
        `;
        document.head.appendChild(hintStyle);

        const keyHintsEl = document.createElement('div');
        keyHintsEl.id = 'bt-key-hints';
        keyHintsEl.innerHTML = `
            <span class="bt-kh-item glow" data-kh="0"><kbd>←</kbd><kbd>→</kbd> Apuntar fino <span style="opacity:0.75;">(Shift: ultra)</span></span>
            <span class="bt-kh-sep">•</span>
            <span class="bt-kh-item" data-kh="1"><kbd>↑</kbd><kbd>↓</kbd> / <kbd>🖱️ Ruedita</kbd> Efecto <span style="opacity:0.75;">(Shift: Izq/Der)</span></span>
            <span class="bt-kh-sep">•</span>
            <span class="bt-kh-item" data-kh="2"><kbd>Q</kbd><kbd>E</kbd> Elevación (Massé)</span>
            <span class="bt-kh-sep">•</span>
            <span class="bt-kh-item" data-kh="3"><kbd>Esc</kbd> Cancelar • <kbd>Espacio</kbd> Pausa</span>
            <button type="button" id="bt-kh-close" title="Ocultar ayuda en esta sesión">✕</button>
        `;
        document.body.appendChild(keyHintsEl);

        let keyHintsDismissed = false;
        let keyHintGlowIdx = 0;

        const khCloseBtn = document.getElementById('bt-kh-close');
        if (khCloseBtn) {
            khCloseBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                keyHintsDismissed = true;
                keyHintsEl.style.display = 'none';
            });
        }

        function refreshKeyHintsVisibility() {
            if (keyHintsDismissed) {
                keyHintsEl.style.display = 'none';
                return;
            }
            const skill = getCurrentPlayerSkill();
            const isPlayableMode = STATE.gameMode === 'carambola' || STATE.gameMode === 'casin' || STATE.gameMode === 'pool' || STATE.gameMode === 'pool9';
            const shouldShow =
                skill < 90 &&
                isPlayableMode &&
                !STATE.waitingModeSelect &&
                !STATE.shotInProgress &&
                !matchWinnerShown &&
                STATE.currentTurn === 'player';
            keyHintsEl.style.display = shouldShow ? 'inline-flex' : 'none';
        }

        setInterval(refreshKeyHintsVisibility, 350);
        setInterval(() => {
            if (keyHintsEl.style.display === 'none') return;
            const items = keyHintsEl.querySelectorAll('.bt-kh-item');
            if (!items.length) return;
            keyHintGlowIdx = (keyHintGlowIdx + 1) % items.length;
            items.forEach((el, idx) => el.classList.toggle('glow', idx === keyHintGlowIdx));
        }, 4200);


        // =========================================================
        // 19. TOUCH MODE (iPAD & ANDROID TABLET) — ZERO IMPACT ON PC
        //     - 1-finger drag on felt aims el taco smoothly (never misfires)
        //     - ◀ / ▶ fine-aim thumb buttons
        //     - Vertical Pull-Back Power Bar (drag down to charge, release to shoot, drag to 0% to cancel)
        // =========================================================
        const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
        if (isTouchDevice) {
            const touchStyle = document.createElement('style');
            touchStyle.textContent = `
                #bt-touch-power-wrap {
                    position: fixed !important;
                    right: 12px !important;
                    bottom: 84px !important;
                    left: auto !important;
                    width: 44px !important;
                    z-index: 970;
                    display: none;
                    flex-direction: column;
                    align-items: center;
                    gap: 5px;
                    user-select: none;
                    touch-action: none;
                    font-family: Inter, system-ui, sans-serif;
                }
                @keyframes btTirarBlink {
                    0%, 100% {
                        box-shadow: 0 0 6px rgba(245, 210, 122, 0.45);
                        border-color: #c9a14a;
                    }
                    50% {
                        box-shadow: 0 0 16px rgba(125, 255, 155, 0.95), 0 0 24px rgba(245, 210, 122, 0.75);
                        border-color: #7dff9b;
                    }
                }
                #bt-touch-power-wrap.your-turn-blink .bt-tp-label {
                    color: #7dff9b;
                    animation: btTirarBlink 1.15s ease-in-out infinite;
                }
                #bt-touch-power-wrap.your-turn-blink #bt-tp-track {
                    animation: btTirarBlink 1.15s ease-in-out infinite;
                }
                .bt-tp-label {
                    font-size: 9px;
                    font-weight: 800;
                    color: #f5d27a;
                    background: rgba(18, 9, 4, 0.9);
                    border: 1px solid rgba(201, 161, 74, 0.55);
                    border-radius: 5px;
                    padding: 2px 5px;
                    text-align: center;
                    white-space: nowrap;
                }
                #bt-tp-track {
                    position: relative;
                    width: 34px;
                    height: 170px;
                    border-radius: 17px;
                    background: linear-gradient(180deg, rgba(20,10,5,0.92) 0%, rgba(45,20,8,0.94) 100%);
                    border: 2px solid #c9a14a;
                    box-shadow: 0 6px 18px rgba(0,0,0,0.75), inset 0 0 10px rgba(0,0,0,0.8);
                    overflow: hidden;
                    touch-action: none;
                }
                #bt-tp-fill {
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    height: 0%;
                    background: linear-gradient(180deg, #7dff9b 0%, #f5d27a 55%, #ff5c5c 100%);
                    pointer-events: none;
                }
                #bt-tp-knob {
                    position: absolute;
                    left: 3px;
                    right: 3px;
                    top: 4px;
                    height: 28px;
                    border-radius: 12px;
                    background: linear-gradient(180deg, #f5d27a 0%, #b8861e 100%);
                    border: 1.5px solid #fff3c4;
                    box-shadow: 0 2px 6px rgba(0,0,0,0.65);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 13px;
                    color: #170c05;
                    font-weight: 900;
                    pointer-events: none;
                }
                #bt-touch-fine-aim {
                    position: fixed !important;
                    left: 50% !important;
                    bottom: 66px !important;
                    right: auto !important;
                    transform: translateX(-50%) !important;
                    width: auto !important;
                    z-index: 970;
                    display: none;
                    align-items: center;
                    gap: 10px;
                    user-select: none;
                    touch-action: none;
                    font-family: Inter, system-ui, sans-serif;
                }
                .bt-tfa-btn {
                    padding: 6px 14px;
                    font-size: 13px;
                    font-weight: 800;
                    color: #f5d27a;
                    background: rgba(20, 10, 5, 0.90);
                    border: 1.5px solid #c9a14a;
                    border-radius: 999px;
                    box-shadow: 0 3px 10px rgba(0,0,0,0.65);
                    touch-action: none;
                }
                .bt-tfa-btn:active {
                    background: #c9a14a;
                    color: #170c05;
                }
            `;
            document.head.appendChild(touchStyle);

            const tpWrap = document.createElement('div');
            tpWrap.id = 'bt-touch-power-wrap';
            tpWrap.innerHTML = `
                <div class="bt-tp-label" id="bt-tp-pct">TIRAR</div>
                <div id="bt-tp-track">
                    <div id="bt-tp-fill"></div>
                    <div id="bt-tp-knob">🎱</div>
                </div>
            `;
            document.body.appendChild(tpWrap);

            const tfaWrap = document.createElement('div');
            tfaWrap.id = 'bt-touch-fine-aim';
            tfaWrap.innerHTML = `
                <button type="button" class="bt-tfa-btn" id="bt-tfa-left">◀ Fino</button>
                <button type="button" class="bt-tfa-btn" id="bt-tfa-right">Fino ▶</button>
            `;
            document.body.appendChild(tfaWrap);

            const tpTrack = document.getElementById('bt-tp-track');
            const tpFill = document.getElementById('bt-tp-fill');
            const tpKnob = document.getElementById('bt-tp-knob');
            const tpPct = document.getElementById('bt-tp-pct');
            const tfaLeft = document.getElementById('bt-tfa-left');
            const tfaRight = document.getElementById('bt-tfa-right');

            function canTouchShootNow() {
                const isPlayable =
                    STATE.gameMode === 'carambola' ||
                    STATE.gameMode === 'casin' ||
                    STATE.gameMode === 'pool' ||
                    STATE.gameMode === 'pool9' ||
                    STATE.gameMode === 'clases' ||
                    (STATE.gameMode === 'trucos' && STATE.trickTryMode);
                return (
                    isPlayable &&
                    !STATE.waitingModeSelect &&
                    !STATE.shotInProgress &&
                    !STATE.trickDemoRunning &&
                    !STATE.isInstantReplay &&
                    !STATE.poolBallInHand &&
                    !STATE.poolGameOver &&
                    !matchWinnerShown &&
                    STATE.currentTurn === 'player'
                );
            }

            // 1. Intercept canvas touch events in capture phase: 1-finger drag aims smoothly without firing
            let touchAiming = false;
            let lastTouchX = null;
            let lastTouchY = null;

            canvas.addEventListener('touchstart', (e) => {
                if (STATE.waitingModeSelect || STATE.gameMode === 'trucos') return;
                if (e.touches.length !== 1) return;
                const touch = e.touches[0];
                const rect = canvas.getBoundingClientRect();
                const mx = (touch.clientX - rect.left) * (canvas.width / rect.width);
                const my = (touch.clientY - rect.top) * (canvas.height / rect.height);

                // Ball-in-hand placement in Pool mode
                if (typeof isPoolMode === 'function' && isPoolMode() && STATE.poolBallInHand && STATE.currentTurn === 'player' && !STATE.shotInProgress) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                    if (cue && typeof clampBallToFelt === 'function') clampBallToFelt(cue, mx, my);
                    STATE.poolBallInHand = false;
                    if (typeof setStatus === 'function') setStatus('🎱 Bola blanca colocada. Apuntá con el dedo y usá la barra de la derecha para tirar.');
                    return;
                }

                // Allow ball dragging in Clases mode
                if (STATE.gameMode === 'clases' && !STATE.shotInProgress && typeof findBallAtPoint === 'function') {
                    const hitBall = findBallAtPoint(mx, my);
                    if (hitBall) return; // Let main.js handle ball dragging
                }

                if (!canTouchShootNow()) return;

                e.preventDefault();
                e.stopImmediatePropagation();
                touchAiming = true;
                lastTouchX = mx;
                lastTouchY = my;

                if (STATE.arrimeActive) {
                    STATE.aimAngle = Math.PI;
                    return;
                }
                const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                if (cue && Math.hypot(cue.x - mx, cue.y - my) > cue.r + 14) {
                    STATE.aimAngle = Math.atan2(cue.y - my, cue.x - mx);
                }
            }, { capture: true, passive: false });

            canvas.addEventListener('touchmove', (e) => {
                if (!touchAiming || e.touches.length !== 1) return;
                e.preventDefault();
                e.stopImmediatePropagation();
                if (STATE.arrimeActive) {
                    STATE.aimAngle = Math.PI;
                    return;
                }
                const touch = e.touches[0];
                const rect = canvas.getBoundingClientRect();
                const mx = (touch.clientX - rect.left) * (canvas.width / rect.width);
                const my = (touch.clientY - rect.top) * (canvas.height / rect.height);
                const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                if (cue && Math.hypot(cue.x - mx, cue.y - my) > cue.r + 14) {
                    const targetAngle = Math.atan2(cue.y - my, cue.x - mx);
                    let diff = targetAngle - STATE.aimAngle;
                    while (diff > Math.PI) diff -= Math.PI * 2;
                    while (diff < -Math.PI) diff += Math.PI * 2;
                    STATE.aimAngle += diff * 0.35;
                }
                lastTouchX = mx;
                lastTouchY = my;
            }, { capture: true, passive: false });

            canvas.addEventListener('touchend', (e) => {
                if (!touchAiming) return;
                e.stopImmediatePropagation();
                touchAiming = false;
                lastTouchX = null;
                lastTouchY = null;
            }, { capture: true });

            // 2. Fine-aim thumb buttons (hold to nudge continuously)
            let fineAimTimer = null;
            function startFineAim(dir) {
                if (fineAimTimer) clearInterval(fineAimTimer);
                if (!canTouchShootNow() || STATE.arrimeActive) return;
                STATE.aimAngle += dir * 0.0035;
                fineAimTimer = setInterval(() => {
                    if (!canTouchShootNow() || STATE.arrimeActive) {
                        clearInterval(fineAimTimer);
                        fineAimTimer = null;
                        return;
                    }
                    STATE.aimAngle += dir * 0.0035;
                }, 45);
            }
            function stopFineAim() {
                if (fineAimTimer) { clearInterval(fineAimTimer); fineAimTimer = null; }
            }
            [['touchstart', -1, tfaLeft], ['touchstart', 1, tfaRight]].forEach(([ev, dir, el]) => {
                if (!el) return;
                el.addEventListener(ev, (e) => { e.preventDefault(); e.stopPropagation(); startFineAim(dir); }, { passive: false });
                el.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); stopFineAim(); }, { passive: false });
                el.addEventListener('touchcancel', stopFineAim);
            });

            // 3. Vertical Pull-Back Power Bar (drag down to charge, release to shoot, drag back to top to cancel)
            let touchPowerDragging = false;
            let touchPowerRatio = 0;

            function updateTouchPowerVisual(ratio) {
                touchPowerRatio = Math.max(0, Math.min(1, ratio));
                const pct = Math.round(touchPowerRatio * 100);
                tpFill.style.height = pct + '%';
                const maxKnobTop = Math.max(4, tpTrack.clientHeight - 32);
                tpKnob.style.top = (4 + touchPowerRatio * (maxKnobTop - 4)) + 'px';
                tpPct.textContent = pct > 3 ? (pct + '%') : 'TIRAR';
                STATE.power = touchPowerRatio * (STATE.maxPower || 24);
                const mainFill = document.getElementById('power-fill');
                if (mainFill) mainFill.style.width = pct + '%';
            }

            tpTrack.addEventListener('touchstart', (e) => {
                if (!canTouchShootNow()) return;
                e.preventDefault();
                e.stopPropagation();
                touchPowerDragging = true;
                window._btTouchPowerDragging = true;
                STATE.aimLocked = true;
                STATE.isCharging = false; // Manual slider controls power directly
                const rect = tpTrack.getBoundingClientRect();
                const ratio = (e.touches[0].clientY - rect.top) / rect.height;
                updateTouchPowerVisual(ratio);
            }, { passive: false });

            tpTrack.addEventListener('touchmove', (e) => {
                if (!touchPowerDragging || !e.touches.length) return;
                e.preventDefault();
                e.stopPropagation();
                const rect = tpTrack.getBoundingClientRect();
                const ratio = (e.touches[0].clientY - rect.top) / rect.height;
                updateTouchPowerVisual(ratio);
            }, { passive: false });

            function finishTouchPower(cancel) {
                if (!touchPowerDragging) return;
                touchPowerDragging = false;
                window._btTouchPowerDragging = false;
                STATE.aimLocked = false;
                const finalPower = STATE.power;
                const shouldShoot = !cancel && touchPowerRatio >= 0.04 && canTouchShootNow();
                updateTouchPowerVisual(0);
                if (shouldShoot && typeof executeShot === 'function') {
                    executeShot(finalPower, STATE.aimAngle, STATE.spinX, STATE.spinY);
                } else if (typeof setStatus === 'function') {
                    setStatus('Tiro cancelado. Apuntá y tirá desde la barra derecha.');
                }
            }

            tpTrack.addEventListener('touchend', (e) => { e.preventDefault(); e.stopPropagation(); finishTouchPower(false); }, { passive: false });
            tpTrack.addEventListener('touchcancel', () => finishTouchPower(true));

            setInterval(() => {
                const show = canTouchShootNow();
                tpWrap.style.display = show ? 'flex' : 'none';
                tpWrap.classList.toggle('your-turn-blink', show && !touchPowerDragging);
                tfaWrap.style.display = (show && !STATE.arrimeActive) ? 'flex' : 'none';
            }, 200);
        }


        // =========================================================
        // 20. FORCE LANDSCAPE ON PHONES + ZERO-STRETCH PHONE LANDSCAPE LAYOUT
        //     Uses JS-toggled html.bt-phone-landscape (reliable across all mobile browsers & zoom levels)
        //     Does NOT affect PC or iPad/tablets.
        // =========================================================
        const phoneLandscapeStyle = document.createElement('style');
        phoneLandscapeStyle.textContent = `
            #bt-rotate-overlay {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                width: 100vw !important;
                height: 100dvh !important;
                box-sizing: border-box !important;
                z-index: 3500;
                background: rgba(12, 6, 3, 0.94);
                backdrop-filter: blur(5px);
                display: none;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                text-align: center;
                padding: 24px;
                color: #f5e8ce;
                font-family: Inter, system-ui, sans-serif;
            }
            #bt-rotate-overlay .bt-rot-icon {
                font-size: 48px;
                margin-bottom: 12px;
                animation: btRotPhone 1.8s ease-in-out infinite;
            }
            @keyframes btRotPhone {
                0%, 100% { transform: rotate(0deg); }
                50% { transform: rotate(-90deg); }
            }
            #bt-rotate-overlay h2 {
                margin: 0 0 8px 0;
                color: #f5d27a;
                font-size: 20px;
            }
            #bt-rotate-overlay p {
                margin: 0 0 18px 0;
                font-size: 13px;
                color: #d7c099;
                max-width: 300px;
            }
            #bt-rotate-dismiss {
                background: transparent;
                border: 1px solid rgba(201, 161, 74, 0.5);
                color: #c8b596;
                border-radius: 6px;
                padding: 6px 12px;
                font-size: 11px;
                cursor: pointer;
            }

            /* Rock-solid Phone Landscape Layout (applied via html.bt-phone-landscape) */
            html.bt-phone-landscape header {
                position: relative !important;
                z-index: 1220 !important;
                flex-wrap: nowrap !important;
                overflow-x: auto !important;
                overflow-y: hidden !important;
                -webkit-overflow-scrolling: touch;
                height: 32px !important;
                min-height: 32px !important;
                max-height: 32px !important;
                padding: 2px 6px !important;
                gap: 4px !important;
                align-items: center !important;
            }
            #bt-wake-fs-btn {
                position: fixed !important;
                top: 38px !important;
                left: 50% !important;
                transform: translateX(-50%) !important;
                z-index: 2900 !important;
                display: none;
                align-items: center;
                gap: 6px;
                padding: 6px 14px;
                border-radius: 999px;
                background: linear-gradient(180deg, #f1cf68 0%, #c4972a 100%);
                color: #170c05;
                border: 2px solid #fff0b8;
                font-family: Inter, system-ui, sans-serif;
                font-size: 12px;
                font-weight: 900;
                box-shadow: 0 4px 18px rgba(0, 0, 0, 0.85);
                cursor: pointer;
                white-space: nowrap;
            }
            html.bt-phone-landscape .header-title {
                display: none !important;
            }
            html.bt-phone-landscape .controls-top,
            html.bt-phone-landscape .vcr-group {
                flex-wrap: nowrap !important;
                white-space: nowrap !important;
                gap: 3px !important;
            }
            html.bt-phone-landscape .controls-top .btn-mode,
            html.bt-phone-landscape .controls-top .btn-reset,
            html.bt-phone-landscape .controls-top .ball-select {
                padding: 2px 5px !important;
                font-size: 9px !important;
                height: 20px !important;
                white-space: nowrap !important;
            }
            html.bt-phone-landscape:not(.bt-show-phone-footer) footer,
            html.bt-phone-landscape:not(.bt-show-phone-footer) .footer-grid,
            html.bt-phone-landscape:not(.bt-show-phone-footer) .footer-box,
            html.bt-phone-landscape .side-panel-right,
            html.bt-phone-landscape .pizarron-chicotazo,
            html.bt-phone-landscape .pizarron-menu,
            html.bt-phone-landscape #bt-juegue-suave-sign,
            html.bt-phone-landscape #bt-stakes-sign,
            html.bt-phone-landscape #bt-key-hints {
                display: none !important;
            }
            html.bt-phone-landscape.bt-show-phone-footer .footer-grid {
                height: 24px !important;
                max-height: 24px !important;
                grid-template-columns: 0px 1fr !important;
                gap: 0 !important;
            }
            html.bt-phone-landscape.bt-show-phone-footer .footer-box:first-child {
                display: none !important;
            }
            html.bt-phone-landscape.bt-show-phone-footer .footer-box {
                height: 24px !important;
                max-height: 24px !important;
                padding: 1px 8px !important;
            }
            html.bt-phone-landscape .side-panel-left {
                width: 82px !important;
                min-width: 82px !important;
                max-width: 82px !important;
                padding: 4px !important;
                gap: 4px !important;
                justify-content: flex-end !important;
            }
            html.bt-phone-landscape #ballTarget {
                width: 54px !important;
                height: 54px !important;
            }
            html.bt-phone-landscape #bt-elev-box {
                padding: 4px !important;
                margin-top: 4px !important;
                font-size: 9px !important;
            }
            html.bt-phone-landscape #bt-spica-wrap {
                transform: scale(0.54) !important;
                transform-origin: top left !important;
                left: 6px;
                top: 56px;
            }
            html.bt-phone-landscape #bt-tv-wrap {
                transform: scale(0.45) !important;
                transform-origin: top right !important;
                right: 46px !important;
                top: 36px !important;
            }
            html.bt-phone-landscape #bt-tv-wrap.tv-big {
                transform: scale(0.68) !important;
                transform-origin: top right !important;
            }
            html.bt-phone-landscape #bt-touch-power-wrap {
                right: 24px !important;
                bottom: 8px !important;
                width: 38px !important;
            }
            html.bt-phone-landscape #bt-tp-track {
                height: 136px !important;
                width: 30px !important;
            }
            html.bt-phone-landscape #bt-touch-fine-aim {
                bottom: 4px !important;
                gap: 6px !important;
            }
            html.bt-phone-landscape .bt-tfa-btn {
                padding: 3px 10px !important;
                font-size: 10.5px !important;
            }
        `;
        document.head.appendChild(phoneLandscapeStyle);

        const rotateOverlay = document.createElement('div');
        rotateOverlay.id = 'bt-rotate-overlay';
        rotateOverlay.innerHTML = `
            <div class="bt-rot-icon">📱</div>
            <h2>Girá el teléfono a horizontal</h2>
            <p>Bar El Turista se juega mucho mejor en horizontal (Landscape) para que la mesa y las bolas se vean perfectas.</p>
            <button type="button" id="bt-rotate-dismiss">Jugar igual en vertical</button>
        `;
        document.body.appendChild(rotateOverlay);

        let rotateDismissed = false;
        const rotDismissBtn = document.getElementById('bt-rotate-dismiss');
        if (rotDismissBtn) {
            rotDismissBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                rotateDismissed = true;
                rotateOverlay.style.display = 'none';
            });
        }

        (function ensureMobileViewportMeta() {
            let vp = document.querySelector('meta[name="viewport"]');
            if (!vp) {
                vp = document.createElement('meta');
                vp.name = 'viewport';
                document.head.appendChild(vp);
            }
            vp.content = 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';
            window.scrollTo(0, 0);
        })();

        function syncPhoneOrientationLayout() {
            window.scrollTo(0, 0);
            const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
            const minScreen = Math.min(window.screen ? window.screen.width : window.innerWidth, window.screen ? window.screen.height : window.innerHeight);
            const minWin = Math.min(window.innerWidth, window.innerHeight);
            // Phone detection (excludes PC and iPad which has min dimension >= 744px)
            const isPhone = isTouch && (minScreen <= 540 || minWin <= 540);
            const isLandscape = window.innerWidth > window.innerHeight;

            if (isPhone && isLandscape) {
                document.documentElement.classList.add('bt-phone-landscape');
                rotateOverlay.style.display = 'none';
            } else {
                document.documentElement.classList.remove('bt-phone-landscape');
                rotateOverlay.style.display = (isPhone && !isLandscape && !rotateDismissed) ? 'flex' : 'none';
            }

            // Always recalculate canvas with exact aspect ratio so balls are never stretched
            resizeCanvasDisplay();
            setTimeout(resizeCanvasDisplay, 120);
        }

        // Floating Fullscreen button when phone wakes up / rotates out of fullscreen
        // + auto-re-enter fullscreen on the very next tap (browsers require a user tap for requestFullscreen)
        const wakeFsBtn = document.createElement('button');
        wakeFsBtn.id = 'bt-wake-fs-btn';
        wakeFsBtn.type = 'button';
        wakeFsBtn.textContent = '⛶ Tocar para Pantalla Completa';
        document.body.appendChild(wakeFsBtn);

        let wantAutoFsOnTap = false;

        function tryEnterPhoneFullscreen() {
            const el = document.documentElement;
            if (!document.fullscreenElement && el.requestFullscreen) {
                el.requestFullscreen().then(() => {
                    wantAutoFsOnTap = false;
                    wakeFsBtn.style.display = 'none';
                    if (screen.orientation && screen.orientation.lock) {
                        screen.orientation.lock('landscape').catch(() => {});
                    }
                }).catch(() => {});
            }
        }

        wakeFsBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            tryEnterPhoneFullscreen();
        });

        function refreshWakeFsPrompt() {
            const isPhoneLs = document.documentElement.classList.contains('bt-phone-landscape');
            const needFs = isPhoneLs && !document.fullscreenElement && !playLocked;
            wantAutoFsOnTap = needFs;
            wakeFsBtn.style.display = needFs ? 'inline-flex' : 'none';
        }

        // First tap anywhere after waking up or rotating back to landscape snaps straight into fullscreen
        window.addEventListener('pointerdown', (e) => {
            if (!wantAutoFsOnTap || document.fullscreenElement || playLocked) return;
            if (e.target && e.target.closest && e.target.closest('#bt-settings-overlay, #bt-rules-overlay, #bt-bar-menu-overlay')) return;
            tryEnterPhoneFullscreen();
        }, true);

        const origSyncPhone = syncPhoneOrientationLayout;
        syncPhoneOrientationLayout = function () {
            origSyncPhone();
            refreshWakeFsPrompt();
        };

        syncPhoneOrientationLayout();
        window.addEventListener('resize', syncPhoneOrientationLayout);
        window.addEventListener('orientationchange', () => {
            setTimeout(syncPhoneOrientationLayout, 100);
            setTimeout(syncPhoneOrientationLayout, 350);
        });
        document.addEventListener('fullscreenchange', () => {
            setTimeout(syncPhoneOrientationLayout, 120);
        });
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                setTimeout(syncPhoneOrientationLayout, 150);
                setTimeout(syncPhoneOrientationLayout, 450);
            }
        });


        // =========================================================
        // 20.5 HEADER SCROLL HINT (PHONE LANDSCAPE) + ARRANGE SCREEN BAR
        // =========================================================
        const arrangeAndScrollStyle = document.createElement('style');
        arrangeAndScrollStyle.textContent = `
            #bt-header-scroll-hint {
                position: fixed !important;
                top: 0 !important;
                right: 0 !important;
                height: 32px !important;
                width: 28px !important;
                z-index: 1250;
                display: none;
                align-items: center;
                justify-content: flex-end;
                padding-right: 4px;
                background: linear-gradient(90deg, rgba(20,10,4,0) 0%, rgba(20,10,4,0.92) 45%, rgba(20,10,4,0.98) 100%);
                color: #f5d27a;
                font-size: 16px;
                font-weight: 900;
                cursor: pointer;
                user-select: none;
                border: none;
            }
            @keyframes btScrollHintNudge {
                0%, 100% { transform: translateX(0); opacity: 0.75; }
                50% { transform: translateX(2px); opacity: 1; }
            }
            #bt-header-scroll-hint span {
                display: inline-block;
                animation: btScrollHintNudge 1.4s ease-in-out infinite;
            }

            /* Arrange Screen floating bar (hidden until turned ON in ⚙️ Ajustes) */
            #bt-arrange-bar {
                position: fixed !important;
                left: 50% !important;
                bottom: 8px !important;
                transform: translateX(-50%) !important;
                right: auto !important;
                width: auto !important;
                max-width: 96vw !important;
                z-index: 2400;
                display: none;
                align-items: center;
                gap: 5px;
                flex-wrap: wrap;
                justify-content: center;
                padding: 5px 10px;
                background: rgba(16, 8, 4, 0.95);
                border: 1.5px solid #f5d27a;
                border-radius: 12px;
                box-shadow: 0 6px 22px rgba(0,0,0,0.85);
                font-family: Inter, system-ui, sans-serif;
                color: #f5d27a;
                user-select: none;
                touch-action: manipulation;
            }
            .bt-arr-btn {
                min-width: 26px;
                height: 26px;
                padding: 0 7px;
                border-radius: 6px;
                border: 1px solid rgba(201, 161, 74, 0.65);
                background: #2b170b;
                color: #f5d27a;
                font-size: 12px;
                font-weight: 800;
                cursor: pointer;
                display: inline-flex;
                align-items: center;
                justify-content: center;
            }
            .bt-arr-btn:active { background: #c9a14a; color: #170c05; }
            .bt-arr-btn.save {
                background: linear-gradient(180deg, #7dff9b 0%, #2ea84f 100%);
                color: #0b1f10;
                border-color: #c6ffd2;
            }
            .bt-arr-readout {
                font-size: 10.5px;
                font-weight: 800;
                color: #7dff9b;
                font-variant-numeric: tabular-nums;
                min-width: 36px;
                text-align: center;
            }
            .bt-arr-sep {
                width: 1px;
                height: 18px;
                background: rgba(201, 161, 74, 0.35);
                margin: 0 2px;
            }
        `;
        document.head.appendChild(arrangeAndScrollStyle);

        // Fine header scroll indicator (›) for phone landscape
        const hdrScrollHint = document.createElement('button');
        hdrScrollHint.id = 'bt-header-scroll-hint';
        hdrScrollHint.type = 'button';
        hdrScrollHint.title = 'Deslizá el menú para ver más opciones';
        hdrScrollHint.innerHTML = '<span>›</span>';
        document.body.appendChild(hdrScrollHint);

        const headerEl = document.querySelector('header');
        function refreshHeaderScrollHint() {
            if (!headerEl || !document.documentElement.classList.contains('bt-phone-landscape')) {
                hdrScrollHint.style.display = 'none';
                return;
            }
            const canScrollMore = (headerEl.scrollWidth - headerEl.clientWidth - headerEl.scrollLeft) > 8;
            hdrScrollHint.style.display = canScrollMore ? 'flex' : 'none';
        }
        if (headerEl) {
            headerEl.addEventListener('scroll', refreshHeaderScrollHint, { passive: true });
            hdrScrollHint.addEventListener('click', (e) => {
                e.stopPropagation();
                headerEl.scrollBy({ left: 160, behavior: 'smooth' });
            });
        }
        window.addEventListener('resize', refreshHeaderScrollHint);
        setInterval(refreshHeaderScrollHint, 500);

        // Arrange Screen bar (Zoom + Move + Reset + Save)
        let arrangeMode = false;
        const arrangeBar = document.createElement('div');
        arrangeBar.id = 'bt-arrange-bar';
        arrangeBar.innerHTML = `
            <span style="font-size:11px;font-weight:800;">🔍</span>
            <button type="button" class="bt-arr-btn" id="bt-zoom-out" title="Alejar">−</button>
            <span class="bt-arr-readout" id="bt-zoom-val">${Math.round(tableZoom * 100)}%</span>
            <button type="button" class="bt-arr-btn" id="bt-zoom-in" title="Acercar">+</button>
            <span class="bt-arr-sep"></span>
            <button type="button" class="bt-arr-btn" id="bt-move-left" title="Mover izquierda">◀</button>
            <button type="button" class="bt-arr-btn" id="bt-move-up" title="Mover arriba">▲</button>
            <button type="button" class="bt-arr-btn" id="bt-move-down" title="Mover abajo">▼</button>
            <button type="button" class="bt-arr-btn" id="bt-move-right" title="Mover derecha">▶</button>
            <span class="bt-arr-readout" id="bt-arrange-pos-val" style="min-width:64px;color:#d7c099;">X:${tableOffX} Y:${tableOffY}</span>
            <span class="bt-arr-sep"></span>
            <button type="button" class="bt-arr-btn" id="bt-arrange-reset" title="Restaurar a 100% centrado">↺</button>
            <button type="button" class="bt-arr-btn save" id="bt-arrange-save" title="Guardar y cerrar">💾 Guardar</button>
        `;
        document.body.appendChild(arrangeBar);

        function setArrangeMode(on) {
            arrangeMode = !!on;
            arrangeBar.style.display = arrangeMode ? 'inline-flex' : 'none';
            if (arrangeMode) applyTableZoom();
        }
        function saveArrangeValues() {
            localStorage.setItem(ZOOM_KEY, tableZoom.toFixed(2));
            localStorage.setItem(OFFX_KEY, String(tableOffX));
            localStorage.setItem(OFFY_KEY, String(tableOffY));
            applyTableZoom();
        }

        document.getElementById('bt-zoom-out').addEventListener('click', (e) => {
            e.stopPropagation();
            tableZoom = Math.max(0.7, Math.round((tableZoom - 0.05) * 20) / 20);
            saveArrangeValues();
        });
        document.getElementById('bt-zoom-in').addEventListener('click', (e) => {
            e.stopPropagation();
            tableZoom = Math.min(2.2, Math.round((tableZoom + 0.05) * 20) / 20);
            saveArrangeValues();
        });
        document.getElementById('bt-move-left').addEventListener('click', (e) => { e.stopPropagation(); tableOffX -= 10; saveArrangeValues(); });
        document.getElementById('bt-move-right').addEventListener('click', (e) => { e.stopPropagation(); tableOffX += 10; saveArrangeValues(); });
        document.getElementById('bt-move-up').addEventListener('click', (e) => { e.stopPropagation(); tableOffY -= 10; saveArrangeValues(); });
        document.getElementById('bt-move-down').addEventListener('click', (e) => { e.stopPropagation(); tableOffY += 10; saveArrangeValues(); });
        document.getElementById('bt-arrange-reset').addEventListener('click', (e) => {
            e.stopPropagation();
            tableZoom = DEFAULT_ZOOM; tableOffX = DEFAULT_OFFX; tableOffY = DEFAULT_OFFY;
            saveArrangeValues();
        });
        document.getElementById('bt-arrange-save').addEventListener('click', (e) => {
            e.stopPropagation();
            saveArrangeValues();
            setArrangeMode(false);
            if (typeof setStatus === 'function') {
                setStatus(`✅ Pantalla guardada (Zoom ${Math.round(tableZoom * 100)}%, X:${tableOffX}, Y:${tableOffY}).`);
            }
        });

        // =========================================================
        // 21. CLEAN TABLE UI + ⚙️ AJUSTES (SETTINGS) MODAL
        //     - Removes Pizarrón (AVISO AL JUGADOR) & Log button
        //     - Moves Voces, Bar sound, Rebote Banda, Velocidad & Grabación into ⚙️ Ajustes
        //     - Compact non-overwhelming scoreboards
        // =========================================================
        const cleanUiStyle = document.createElement('style');
        cleanUiStyle.textContent = `
            /* Always remove AVISO AL JUGADOR pizarrón to maximize table room */
            .pizarron-chicotazo { display: none !important; }
            /* Hide Café menu sign by default (toggleable in ⚙️ Ajustes for big screens) */
            html:not(.bt-show-cafe-sign) .pizarron-menu { display: none !important; }
            /* Hide recording buttons (Guardar / Repetir / Mis Tiros) by default (toggleable in ⚙️ Ajustes) */
            html:not(.bt-show-recording) .bt-rec-btn { display: none !important; }
            /* Hide Velocidad & Rebote Banda sliders from main bars (moved into ⚙️ Ajustes) */
            .bt-moved-to-settings { display: none !important; }
            /* Unified side-by-side compact scoreboard (Jugador + Contrario together, bright names) */
            .side-panel-right { display: none !important; }
            .side-panel-left { width: 114px !important; min-width: 114px !important; }
            #bt-unified-scoreboard {
                position: fixed !important;
                top: 70px;
                left: 50%;
                right: auto !important;
                transform: translateX(-50%);
                width: auto !important;
                z-index: 945;
                display: flex;
                align-items: stretch;
                gap: 6px;
                pointer-events: auto;
                cursor: grab;
                touch-action: none;
                user-select: none;
            }
            #bt-unified-scoreboard:active { cursor: grabbing; }
            #bt-unified-scoreboard .side-score-card {
                display: flex !important;
                flex-direction: row !important;
                align-items: center !important;
                gap: 7px !important;
                padding: 3px 10px !important;
                min-width: 108px;
                border-radius: 7px !important;
                background: rgba(18, 9, 4, 0.88) !important;
                border: 1px solid rgba(201, 161, 74, 0.55) !important;
                box-shadow: 0 3px 10px rgba(0, 0, 0, 0.65);
            }
            #bt-unified-scoreboard .side-score-card.active-turn {
                border-color: #7dff9b !important;
                box-shadow: 0 0 10px rgba(125, 255, 155, 0.35);
            }
            #bt-unified-scoreboard .side-score-card.ai-active {
                border-color: #ff9e9e !important;
                box-shadow: 0 0 10px rgba(255, 130, 130, 0.35);
            }
            #bt-unified-scoreboard .side-score-role {
                display: none !important;
            }
            #bt-unified-scoreboard .side-score-name {
                font-size: 11.5px !important;
                font-weight: 800 !important;
                color: #fce7b2 !important;
                opacity: 1 !important;
                letter-spacing: 0.4px;
            }
            #bt-unified-scoreboard .side-score-num {
                font-size: 17px !important;
                font-weight: 900 !important;
                color: #ffd700 !important;
                line-height: 1 !important;
                margin-left: auto;
            }
            html.bt-phone-landscape #bt-unified-scoreboard {
                top: 34px !important;
                transform: translateX(-50%) scale(0.82) !important;
                transform-origin: top center;
            }

            /* Footer: smaller Potencia bubble on left, much wider status bubble on right (fixes iPad clipping) */
            .footer-grid {
                grid-template-columns: minmax(150px, 0.42fr) 1.58fr !important;
                gap: 8px !important;
            }
            .footer-box {
                overflow: hidden !important;
                min-width: 0 !important;
                padding: 4px 10px !important;
            }
            #status-text {
                white-space: nowrap !important;
                overflow: hidden !important;
                text-overflow: ellipsis !important;
                font-size: 11.5px !important;
                line-height: 1.25 !important;
            }
            @media (max-width: 1366px), (pointer: coarse) {
                /* Lock viewport on iPad/tablets/phones so bleeding text never causes screen jump/scroll */
                html, body {
                    height: 100dvh !important;
                    max-height: 100dvh !important;
                    overflow: hidden !important;
                    overscroll-behavior: none !important;
                    position: fixed !important;
                    inset: 0 !important;
                    width: 100% !important;
                }
                .footer-grid {
                    height: 36px !important;
                    max-height: 36px !important;
                }
                .footer-box {
                    height: 36px !important;
                    max-height: 36px !important;
                    padding: 2px 8px !important;
                }
                .footer-box .help-hint,
                .footer-box small {
                    display: none !important;
                }
            }
        `;
        document.head.appendChild(cleanUiStyle);

        // Reparent both scorecards into one unified side-by-side scoreboard
        (function buildUnifiedScoreboard() {
            const p1Card = document.getElementById('side-score-p1');
            const aiCard = document.getElementById('side-score-ai');
            if (!p1Card || !aiCard) return;
            const unified = document.createElement('div');
            unified.id = 'bt-unified-scoreboard';
            unified.appendChild(p1Card);
            unified.appendChild(aiCard);
            document.body.appendChild(unified);

            let scorePos = null;
            try {
                const sp = JSON.parse(localStorage.getItem('bt_score_pos') || 'null');
                if (sp && typeof sp.x === 'number' && typeof sp.y === 'number') scorePos = sp;
            } catch (e) {}

            function posUnifiedScore() {
                if (scorePos) {
                    const x = Math.max(4, Math.min(window.innerWidth - 140, scorePos.x));
                    const y = Math.max(32, Math.min(window.innerHeight - 36, scorePos.y));
                    unified.style.setProperty('left', x + 'px', 'important');
                    unified.style.setProperty('top', y + 'px', 'important');
                    unified.style.setProperty('transform', document.documentElement.classList.contains('bt-phone-landscape') ? 'scale(0.82)' : 'none', 'important');
                    return;
                }
                unified.style.setProperty('left', '50%', 'important');
                unified.style.setProperty('transform', document.documentElement.classList.contains('bt-phone-landscape') ? 'translateX(-50%) scale(0.82)' : 'translateX(-50%)', 'important');
                if (document.documentElement.classList.contains('bt-phone-landscape')) {
                    unified.style.setProperty('top', '34px', 'important');
                    return;
                }
                const header = document.querySelector('header');
                const hBottom = header ? Math.ceil(header.getBoundingClientRect().bottom) : 60;
                unified.style.setProperty('top', (hBottom + 4) + 'px', 'important');
            }

            // Make Scoreboard draggable (double-click to re-center)
            let sDrag = false, sOffX = 0, sOffY = 0;
            unified.addEventListener('pointerdown', (e) => {
                e.preventDefault();
                e.stopPropagation();
                sDrag = true;
                const r = unified.getBoundingClientRect();
                sOffX = e.clientX - r.left;
                sOffY = e.clientY - r.top;
            });
            window.addEventListener('pointermove', (e) => {
                if (!sDrag) return;
                scorePos = { x: e.clientX - sOffX, y: e.clientY - sOffY };
                posUnifiedScore();
            });
            window.addEventListener('pointerup', () => {
                if (!sDrag) return;
                sDrag = false;
                if (scorePos) {
                    try { localStorage.setItem('bt_score_pos', JSON.stringify(scorePos)); } catch (e) {}
                }
            });
            unified.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                scorePos = null;
                localStorage.removeItem('bt_score_pos');
                posUnifiedScore();
            });
            posUnifiedScore();
            setTimeout(posUnifiedScore, 250);
            window.addEventListener('resize', posUnifiedScore);
            document.addEventListener('fullscreenchange', () => setTimeout(posUnifiedScore, 120));

            // Push Juegue Suave lamp slightly below the unified scoreboard so they never collide
            const origPosJuegue = positionJuegueSign;
            positionJuegueSign = function () {
                origPosJuegue();
                if (unified.offsetHeight > 0 && !document.documentElement.classList.contains('bt-phone-landscape')) {
                    const uBottom = Math.ceil(unified.getBoundingClientRect().bottom);
                    juegueSign.style.top = (uBottom + 2) + 'px';
                }
            };
            setTimeout(positionJuegueSign, 300);
        })();

        // Tag original recording buttons in .vcr-group so Settings can show/hide them
        if (vcrGroup) {
            Array.from(vcrGroup.querySelectorAll('button')).forEach(b => {
                const t = (b.textContent || '').toLowerCase();
                const oc = (b.getAttribute('onclick') || '').toLowerCase();
                if (t.includes('guardar') || t.includes('repetir') || t.includes('tiros') || oc.includes('save') || oc.includes('replay')) {
                    b.classList.add('bt-rec-btn');
                }
            });
        }

        // Hide original Velocidad & Rebote Banda slider wrappers from main UI (controlled via ⚙️ Ajustes)
        let origSpeedSlider = null;
        let origBounceSlider = null;
        document.querySelectorAll('input[type="range"]').forEach(el => {
            const idStr = (el.id + ' ' + el.name + ' ' + (el.getAttribute('oninput') || '')).toLowerCase();
            if (/speed|vel|motion/.test(idStr)) {
                origSpeedSlider = el;
                const wrap = el.closest('label, .speed-control, .slider-group, div');
                if (wrap && !wrap.classList.contains('controls-top') && !wrap.classList.contains('vcr-group')) {
                    wrap.classList.add('bt-moved-to-settings');
                }
            } else if (/bounce|rebote/.test(idStr)) {
                origBounceSlider = el;
                const wrap = el.closest('label, .bounce-control, .slider-group, div');
                if (wrap && !wrap.classList.contains('footer-box') && !wrap.classList.contains('footer-grid')) {
                    wrap.classList.add('bt-moved-to-settings');
                }
            }
        });

        let showRecording = localStorage.getItem('bt_show_recording') === '1';
        let showCafeSign = localStorage.getItem('bt_show_cafe_sign') === '1';
        let showPhoneFooter = localStorage.getItem('bt_show_phone_footer') === '1';
        function applyUiSettingsClasses() {
            document.documentElement.classList.toggle('bt-show-recording', showRecording);
            document.documentElement.classList.toggle('bt-show-cafe-sign', showCafeSign);
            document.documentElement.classList.toggle('bt-show-phone-footer', showPhoneFooter);
            resizeCanvasDisplay();
        }
        applyUiSettingsClasses();

        const settingsOverlay = document.createElement('div');
        settingsOverlay.id = 'bt-settings-overlay';
        settingsOverlay.style.cssText = 'position:fixed;inset:0;z-index:2750;background:rgba(10,5,2,0.82);display:none;align-items:center;justify-content:center;padding:16px;font-family:Inter,system-ui,-apple-system,sans-serif;';
        settingsOverlay.innerHTML = `
            <div id="bt-rules-modal" style="width:min(430px,95vw);max-height:86vh;">
                <div class="bt-rules-head">
                    <span class="bt-rules-title">⚙️ AJUSTES — BAR EL TURISTA</span>
                    <button type="button" class="bt-close-btn" id="bt-settings-close">✕</button>
                </div>
                <div class="bt-rules-body" style="padding:14px 18px;display:flex;flex-direction:column;gap:12px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span>🎙️ Voz del relator (turnos y puntos)</span>
                        <button type="button" class="bt-pill active" id="bt-set-voice-toggle">Activada</button>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span>🗣️ Voces por personaje</span>
                        <button type="button" class="bt-pill" id="bt-set-voice-picker">Elegir voces...</button>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;">
                        <span>☕ Ambiente de bar (cafetera, botellas)</span>
                        <button type="button" class="bt-pill active" id="bt-set-bar-sound">Activado</button>
                    </div>
                    <hr style="border:none;border-top:1px solid rgba(201,161,74,0.25);margin:2px 0;">
                    <div>
                        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                            <span>⚡ Velocidad de mesa</span>
                            <strong id="bt-set-speed-val" style="color:#f5d27a;">100%</strong>
                        </div>
                        <input type="range" id="bt-set-speed-slider" min="25" max="100" step="5" value="100" style="width:100%;accent-color:#d4af37;">
                    </div>
                    <div>
                        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                            <span>🎱 Rebote de banda</span>
                            <strong id="bt-set-bounce-val" style="color:#f5d27a;">0.95</strong>
                        </div>
                        <input type="range" id="bt-set-bounce-slider" min="0.55" max="1.10" step="0.05" value="0.95" style="width:100%;accent-color:#d4af37;">
                    </div>
                    <hr style="border:none;border-top:1px solid rgba(201,161,74,0.25);margin:2px 0;">
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;">
                        <input type="checkbox" id="bt-set-show-rec" style="accent-color:#d4af37;width:15px;height:15px;">
                        <span>💾 Mostrar botones de Grabación / VCR (pantalla grande)</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;">
                        <input type="checkbox" id="bt-set-show-cafe" style="accent-color:#d4af37;width:15px;height:15px;">
                        <span>☕ Mostrar cartel "El Turista" (Café con leche, etc.)</span>
                    </label>
                    <label style="display:flex;align-items:center;gap:8px;cursor:pointer;font-size:12.5px;">
                        <input type="checkbox" id="bt-set-show-phone-footer" style="accent-color:#d4af37;width:15px;height:15px;">
                        <span>💬 Mostrar barra de avisos abajo (teléfono)</span>
                    </label>
                    <hr style="border:none;border-top:1px solid rgba(201,161,74,0.25);margin:2px 0;">
                    <div>
                        <div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:4px;">
                            <span>📻 Volumen Radio Spica</span>
                            <strong id="bt-set-spica-vol-val" style="color:#f5d27a;">25%</strong>
                        </div>
                        <input type="range" id="bt-set-spica-vol-slider" min="0" max="100" step="5" value="25" style="width:100%;accent-color:#d4af37;">
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 8px;background:rgba(201,161,74,0.10);border:1px solid rgba(201,161,74,0.35);border-radius:7px;">
                        <div style="font-size:11.5px;">
                            <div style="font-weight:800;color:#f5d27a;">📐 Acomodar pantalla</div>
                            <div id="bt-set-arrange-summary" style="color:#7dff9b;font-size:11px;font-variant-numeric:tabular-nums;">Zoom: 100% | X: 0px | Y: 0px</div>
                        </div>
                        <button type="button" class="bt-pill active" id="bt-set-arrange-btn">Acomodar...</button>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 8px;background:rgba(255,255,255,0.03);border:1px solid rgba(201,161,74,0.28);border-radius:7px;">
                        <span style="font-size:11.5px;color:#d7c099;font-weight:700;">💾 Perfil de pantalla (.json)</span>
                        <div style="display:flex;gap:6px;">
                            <button type="button" class="bt-pill active" id="bt-set-export-btn" title="Descargar archivo con tus ajustes y posiciones">📤 Exportar</button>
                            <button type="button" class="bt-pill" id="bt-set-import-btn" title="Cargar archivo de ajustes (.json)">📥 Importar</button>
                            <input type="file" id="bt-set-import-file" accept=".json,application/json" style="display:none;">
                        </div>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(settingsOverlay);

        function syncSettingsModalUI() {
            const vt = document.getElementById('bt-set-voice-toggle');
            if (vt) {
                vt.textContent = voiceEnabled ? 'Activada' : 'Silenciada';
                vt.classList.toggle('active', voiceEnabled);
            }
            const bs = document.getElementById('bt-set-bar-sound');
            if (bs) {
                bs.textContent = barAmbientOn ? 'Activado' : 'Apagado';
                bs.classList.toggle('active', barAmbientOn);
            }
            const spd = Math.round((STATE.motionSpeed || 1) * 100);
            const spSlider = document.getElementById('bt-set-speed-slider');
            const spVal = document.getElementById('bt-set-speed-val');
            if (spSlider) spSlider.value = spd;
            if (spVal) spVal.textContent = spd + '%';

            const bnc = (TABLE && typeof TABLE.RESTITUTION === 'number') ? TABLE.RESTITUTION : 0.95;
            const bSlider = document.getElementById('bt-set-bounce-slider');
            const bVal = document.getElementById('bt-set-bounce-val');
            if (bSlider) bSlider.value = bnc.toFixed(2);
            if (bVal) bVal.textContent = bnc.toFixed(2);

            const recCb = document.getElementById('bt-set-show-rec');
            if (recCb) recCb.checked = showRecording;
            const cafeCb = document.getElementById('bt-set-show-cafe');
            if (cafeCb) cafeCb.checked = showCafeSign;
            const pfCb = document.getElementById('bt-set-show-phone-footer');
            if (pfCb) pfCb.checked = showPhoneFooter;
            const spVolSlider = document.getElementById('bt-set-spica-vol-slider');
            const spVolVal = document.getElementById('bt-set-spica-vol-val');
            const spPct = Math.round((spicaHumLevel || 0) * 100);
            if (spVolSlider) spVolSlider.value = spPct;
            if (spVolVal) spVolVal.textContent = spPct + '%';
            const setSummary = document.getElementById('bt-set-arrange-summary');
            if (setSummary) setSummary.textContent = `Zoom: ${Math.round(tableZoom * 100)}% | X: ${tableOffX}px | Y: ${tableOffY}px`;
        }

        document.getElementById('bt-set-voice-toggle').addEventListener('click', () => {
            voiceBtn.click();
            syncSettingsModalUI();
        });
        document.getElementById('bt-set-voice-picker').addEventListener('click', () => {
            settingsOverlay.style.display = 'none';
            renderVoiceList();
            voicePickerOverlay.style.display = 'flex';
        });
        document.getElementById('bt-set-bar-sound').addEventListener('click', () => {
            barSoundBtn.click();
            syncSettingsModalUI();
        });
        document.getElementById('bt-set-speed-slider').addEventListener('input', (e) => {
            const pct = parseInt(e.target.value, 10) || 100;
            const val = pct / 100;
            STATE.motionSpeed = val;
            if (typeof updateMotionSpeed === 'function') updateMotionSpeed(val);
            if (origSpeedSlider) {
                const maxV = parseFloat(origSpeedSlider.max) || 100;
                origSpeedSlider.value = maxV <= 2 ? val : pct;
            }
            document.getElementById('bt-set-speed-val').textContent = pct + '%';
        });
        document.getElementById('bt-set-bounce-slider').addEventListener('input', (e) => {
            const val = parseFloat(e.target.value) || 0.95;
            if (typeof updateBounce === 'function') updateBounce(val);
            else if (typeof TABLE !== 'undefined') TABLE.RESTITUTION = val;
            if (origBounceSlider) origBounceSlider.value = val;
            document.getElementById('bt-set-bounce-val').textContent = val.toFixed(2);
        });
        document.getElementById('bt-set-show-rec').addEventListener('change', (e) => {
            showRecording = !!e.target.checked;
            localStorage.setItem('bt_show_recording', showRecording ? '1' : '0');
            applyUiSettingsClasses();
        });
        document.getElementById('bt-set-show-cafe').addEventListener('change', (e) => {
            showCafeSign = !!e.target.checked;
            localStorage.setItem('bt_show_cafe_sign', showCafeSign ? '1' : '0');
            applyUiSettingsClasses();
        });
        document.getElementById('bt-set-show-phone-footer').addEventListener('change', (e) => {
            showPhoneFooter = !!e.target.checked;
            localStorage.setItem('bt_show_phone_footer', showPhoneFooter ? '1' : '0');
            applyUiSettingsClasses();
        });
        document.getElementById('bt-set-spica-vol-slider').addEventListener('input', (e) => {
            const pct = parseInt(e.target.value, 10) || 0;
            spicaHumLevel = pct / 100;
            localStorage.setItem('bt_spica_hum', String(spicaHumLevel));
            if (spicaHumSlider) spicaHumSlider.value = spicaHumLevel;
            applySpicaHumGain();
            document.getElementById('bt-set-spica-vol-val').textContent = pct + '%';
        });
        document.getElementById('bt-set-arrange-btn').addEventListener('click', () => {
            settingsOverlay.style.display = 'none';
            setArrangeMode(true);
        });

        // Export / Import all Bar El Turista layout & UI settings as a JSON file
        const BT_EXPORT_KEYS = [
            'bt_table_zoom', 'bt_table_offx', 'bt_table_offy',
            'bt_spica_pos', 'bt_tv_pos', 'bt_tv_big', 'bt_score_pos',
            'bt_spica_hum', 'bt_tv_vol', 'bt_spica_source', 'bt_spica_station',
            'bt_show_recording', 'bt_show_cafe_sign', 'bt_show_phone_footer',
            'bt_start_mode', 'bt_stakes_mode', 'bt_bar_ambient'
        ];

        document.getElementById('bt-set-export-btn').addEventListener('click', () => {
            const payload = {
                app: 'Bar El Turista',
                exportedAt: new Date().toISOString(),
                screen: { w: window.innerWidth, h: window.innerHeight },
                settings: {}
            };
            BT_EXPORT_KEYS.forEach(k => {
                const v = localStorage.getItem(k);
                if (v !== null) payload.settings[k] = v;
            });
            // Ensure current live arrange values are always included
            payload.settings.bt_table_zoom = tableZoom.toFixed(2);
            payload.settings.bt_table_offx = String(tableOffX);
            payload.settings.bt_table_offy = String(tableOffY);

            const jsonStr = JSON.stringify(payload, null, 2);
            const blob = new Blob([jsonStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'billar-ajustes.json';
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
            if (typeof setStatus === 'function') {
                setStatus('📤 Ajustes exportados a billar-ajustes.json.');
            }
        });

        const importFileInput = document.getElementById('bt-set-import-file');
        document.getElementById('bt-set-import-btn').addEventListener('click', () => {
            if (importFileInput) {
                importFileInput.value = '';
                importFileInput.click();
            }
        });

        if (importFileInput) {
            importFileInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    try {
                        const data = JSON.parse(String(reader.result || '{}'));
                        const s = (data && data.settings && typeof data.settings === 'object') ? data.settings : data;
                        let count = 0;
                        BT_EXPORT_KEYS.forEach(k => {
                            if (s && s[k] !== undefined && s[k] !== null) {
                                localStorage.setItem(k, String(s[k]));
                                count++;
                            }
                        });
                        if (count > 0) {
                            if (typeof setStatus === 'function') {
                                setStatus(`📥 ${count} ajustes importados. Recargando...`);
                            }
                            setTimeout(() => window.location.reload(), 350);
                        }
                    } catch (err) {
                        if (typeof setStatus === 'function') {
                            setStatus('⚠️ Archivo de ajustes inválido.');
                        }
                    }
                };
                reader.readAsText(file);
            });
        }
        settingsOverlay.addEventListener('click', (e) => {
            if (e.target === settingsOverlay || e.target.id === 'bt-settings-close') {
                settingsOverlay.style.display = 'none';
            }
        });

        const settingsBtn = document.createElement('button');
        settingsBtn.id = 'btn-settings-modal';
        settingsBtn.type = 'button';
        settingsBtn.className = 'btn-mode';
        settingsBtn.textContent = '⚙️';
        settingsBtn.title = 'Ajustes (Voces, Sonido Bar, Velocidad, Rebote Banda, Grabación)';
        settingsBtn.addEventListener('click', () => {
            syncSettingsModalUI();
            settingsOverlay.style.display = 'flex';
        });

        // Style Fullscreen button so it is prominent & easy to tap
        fsBtn.style.cssText = 'background:linear-gradient(180deg,#f1cf68 0%,#c4972a 100%) !important;color:#170c05 !important;border:1.5px solid #fff0b8 !important;font-weight:900 !important;padding:2px 8px !important;box-shadow:0 0 8px rgba(245,210,122,0.45);';
        settingsBtn.style.cssText = 'background:#3b210e !important;border:1.5px solid #d4af37 !important;font-weight:800 !important;padding:2px 7px !important;';

        const controlsTopEl = document.querySelector('.controls-top');
        if (controlsTopEl) {
            // Place Settings & Fullscreen on the far LEFT so phones & tablets never have to scroll for them
            controlsTopEl.insertBefore(fsBtn, controlsTopEl.firstChild);
            controlsTopEl.insertBefore(settingsBtn, controlsTopEl.firstChild);
        } else if (vcrGroup) {
            vcrGroup.appendChild(settingsBtn);
            vcrGroup.appendChild(fsBtn);
        }

        if (vcrGroup) {
            vcrGroup.appendChild(stakesBtn);
            vcrGroup.appendChild(barMenuBtn);
            vcrGroup.appendChild(startModeBtn);
            vcrGroup.appendChild(rulesBtn);
        } else {
            rulesBtn.style.cssText = 'position:fixed;bottom:58px;right:54px;z-index:950;';
            fsBtn.style.cssText = 'position:fixed;bottom:58px;right:126px;z-index:950;';
            document.body.appendChild(rulesBtn);
            document.body.appendChild(fsBtn);
        }


        // 21.5 SHOW SKILL % IN "SOS:" DROPDOWN + LONGER LASER AIM
        if (typeof window.populatePlayerSelect === 'function' && !window.populatePlayerSelect._pctWrapped) {
            window.populatePlayerSelect = function () {
                const sel = document.getElementById('player-select');
                if (!sel || !Array.isArray(STATE.opponents)) return;
                sel.innerHTML = STATE.opponents
                    .map(p => `<option value="${p.name}">Sos: ${p.name} (${p.skill}%)</option>`)
                    .join('');
                sel.value = STATE.playerName;
            };
            window.populatePlayerSelect._pctWrapped = true;
            window.populatePlayerSelect();
        }

        if (typeof window.getPlayerLaserMaxDist === 'function' && !window.getPlayerLaserMaxDist._longWrapped) {
            window.getPlayerLaserMaxDist = function () {
                return 1400; // Full-table laser length regardless of skill %
            };
            window.getPlayerLaserMaxDist._longWrapped = true;
        }
        if (typeof window.getLaserGuideScale === 'function' && !window.getLaserGuideScale._longWrapped) {
            const origGuideScale = window.getLaserGuideScale;
            window.getLaserGuideScale = function () {
                return Math.max(1.35, origGuideScale() * 1.45);
            };
            window.getLaserGuideScale._longWrapped = true;
        }

        // =========================================================
        // 22. ASUS ROG XBOX ALLY X / XBOX CONTROLLER SUPPORT (GAMEPAD API)
        //     - Right Stick: Aim cue | LT / RT: Fine aim Left / Right
        //     - Left Stick: Efecto (Spin) | B or L3: Center Spin
        //     - D-Pad Up / Down: Elevación (Massé)
        //     - LB / RB: Switch game mode (Carambola, Casín, Bola 8, Bola 9, Clases, Trucos)
        //     - Hold A: Charge power, Release A: Shoot (also confirms Start/Winner/Arrime)
        //     - X: Cancel shot while charging (or close open modal)
        //     - View (Back): Toggle ⚙️ Ajustes | Menu (Start): Pause / Resume
        // =========================================================
        (function initXboxControllerSupport() {
            if (!('getGamepads' in navigator)) return;

            const MODE_ORDER = ['carambola', 'casin', 'pool', 'pool9', 'clases', 'trucos'];
            let gpConnected = false;
            let gpCharging = false;
            let gpChargeDir = 1;
            let gpShotCancelled = false;
            let prevBtns = {};
            let lastFrameTime = performance.now();

            function isBtnPressed(gp, idx) {
                const b = gp.buttons && gp.buttons[idx];
                return !!(b && (b.pressed || b.value > 0.5));
            }
            function justPressed(gp, idx) {
                return isBtnPressed(gp, idx) && !prevBtns[idx];
            }
            function justReleased(gp, idx) {
                return !isBtnPressed(gp, idx) && !!prevBtns[idx];
            }
            function applyDeadzone(val, dz) {
                if (Math.abs(val) < dz) return 0;
                const sign = val < 0 ? -1 : 1;
                return sign * ((Math.abs(val) - dz) / (1 - dz));
            }

            function canGpShootNow() {
                const isPlayable =
                    STATE.gameMode === 'carambola' ||
                    STATE.gameMode === 'casin' ||
                    STATE.gameMode === 'pool' ||
                    STATE.gameMode === 'pool9' ||
                    STATE.gameMode === 'clases' ||
                    (STATE.gameMode === 'trucos' && STATE.trickTryMode);
                return (
                    isPlayable &&
                    !playLocked &&
                    !STATE.waitingModeSelect &&
                    !STATE.shotInProgress &&
                    !STATE.trickDemoRunning &&
                    !STATE.isInstantReplay &&
                    !STATE.poolBallInHand &&
                    !STATE.poolGameOver &&
                    !STATE.isPaused &&
                    !matchWinnerShown &&
                    STATE.currentTurn === 'player'
                );
            }

            function closeAnyOpenModal() {
                const overlays = [
                    'bt-settings-overlay',
                    'bt-rules-overlay',
                    'bt-bar-menu-overlay',
                    'bt-voice-overlay',
                    'bt-log-overlay'
                ];
                let closed = false;
                overlays.forEach(id => {
                    const el = document.getElementById(id);
                    if (el && el.style.display === 'flex') {
                        el.style.display = 'none';
                        closed = true;
                    }
                });
                return closed;
            }

            function anyModalOpen() {
                return ['bt-settings-overlay', 'bt-rules-overlay', 'bt-bar-menu-overlay', 'bt-voice-overlay', 'bt-log-overlay']
                    .some(id => {
                        const el = document.getElementById(id);
                        return el && el.style.display === 'flex';
                    });
            }

            // Header Menu Navigation with LB / RB + Y to confirm
            const gpMenuStyle = document.createElement('style');
            gpMenuStyle.textContent = `
                .bt-gp-focus {
                    outline: 2.5px solid #7dff9b !important;
                    outline-offset: 1px !important;
                    box-shadow: 0 0 12px rgba(125, 255, 155, 0.9), 0 0 20px rgba(245, 210, 122, 0.6) !important;
                    transform: scale(1.06);
                    position: relative;
                    z-index: 1260;
                }
            `;
            document.head.appendChild(gpMenuStyle);

            let gpMenuEl = null;

            function getVisibleHeaderItems() {
                const hdr = document.querySelector('header');
                if (!hdr) return [];
                return Array.from(hdr.querySelectorAll('button, select')).filter(el => {
                    const st = window.getComputedStyle(el);
                    return st.display !== 'none' && st.visibility !== 'hidden' && el.offsetWidth > 0 && el.offsetHeight > 0;
                });
            }

            function clearGpMenuFocus() {
                if (gpMenuEl) {
                    gpMenuEl.classList.remove('bt-gp-focus');
                    gpMenuEl = null;
                }
            }

            function moveGpMenuFocus(dir) {
                const items = getVisibleHeaderItems();
                if (!items.length) return;
                let idx = gpMenuEl ? items.indexOf(gpMenuEl) : -1;
                if (idx === -1) {
                    idx = dir > 0 ? 0 : items.length - 1;
                } else {
                    idx = (idx + dir + items.length) % items.length;
                }
                clearGpMenuFocus();
                gpMenuEl = items[idx];
                gpMenuEl.classList.add('bt-gp-focus');
                if (gpMenuEl.scrollIntoView) {
                    gpMenuEl.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
                }
                const label = (gpMenuEl.tagName === 'SELECT' && gpMenuEl.selectedOptions[0])
                    ? gpMenuEl.selectedOptions[0].textContent.trim()
                    : (gpMenuEl.textContent || gpMenuEl.title || '').trim();
                if (typeof setStatus === 'function') {
                    setStatus(`🎮 Menú: [ ${label} ] — Presioná Y para elegir (LB/RB para mover)`);
                }
            }

            function activateGpMenuFocus() {
                if (!gpMenuEl) return false;
                const el = gpMenuEl;
                if (el.tagName === 'SELECT') {
                    if (el.options && el.options.length > 0) {
                        el.selectedIndex = (el.selectedIndex + 1) % el.options.length;
                        el.dispatchEvent(new Event('change', { bubbles: true }));
                        const optTxt = el.options[el.selectedIndex] ? el.options[el.selectedIndex].textContent.trim() : '';
                        if (typeof setStatus === 'function') setStatus(`🎮 Elegido: ${optTxt} (Y para siguiente)`);
                    }
                    return true;
                }
                clearGpMenuFocus();
                el.click();
                return true;
            }

            window.addEventListener('gamepadconnected', (e) => {
                gpConnected = true;
                if (typeof setStatus === 'function') {
                    setStatus(`🎮 Control conectado (${e.gamepad.id.slice(0, 28)}) — Stick Der: Apuntar | Izq: Efecto | LT/RT: Fino | A: Tirar | X: Cancelar`);
                }
            });
            window.addEventListener('gamepaddisconnected', () => {
                gpConnected = false;
                gpCharging = false;
                STATE.isCharging = false;
            });

            function pollGamepad(now) {
                const dt = Math.min(0.05, Math.max(0.004, (now - lastFrameTime) / 1000));
                lastFrameTime = now;

                const pads = navigator.getGamepads ? navigator.getGamepads() : [];
                let gp = null;
                for (let i = 0; i < pads.length; i++) {
                    if (pads[i] && pads[i].connected) { gp = pads[i]; break; }
                }

                if (gp) {
                    if (!gpConnected) {
                        gpConnected = true;
                        if (typeof setStatus === 'function') {
                            setStatus('🎮 Control Xbox listo — Stick Der: Apuntar | Izq: Efecto | LT/RT: Fino | D-Pad: Elevación | A: Tirar | X: Cancelar');
                        }
                    }

                    // 1. Start Gate / Winner / Arrime quick confirm with A (0)
                    if (playLocked) {
                        if (justPressed(gp, 0)) {
                            const enterBtn = document.getElementById('bt-enter-fs') || document.getElementById('bt-skip-fs');
                            if (enterBtn) enterBtn.click();
                        }
                    } else if (arrimeOverlay && arrimeOverlay.style.display === 'flex') {
                        if (justPressed(gp, 0)) {
                            const btn = document.getElementById('bt-arrime-p1') || document.getElementById('bt-arrime-go');
                            if (btn) btn.click();
                        } else if (justPressed(gp, 1)) {
                            const btn = document.getElementById('bt-arrime-ai');
                            if (btn) btn.click();
                        }
                    } else if (winnerOverlay && winnerOverlay.style.display === 'flex') {
                        if (justPressed(gp, 0)) {
                            const btn = document.getElementById('bt-winner-restart');
                            if (btn) btn.click();
                        }
                    } else if (anyModalOpen()) {
                        // Close modal with B (1), X (2), or View (8)
                        if (justPressed(gp, 1) || justPressed(gp, 2) || justPressed(gp, 8)) {
                            closeAnyOpenModal();
                        }
                    } else {
                        // 2. View / Back (8) -> Toggle ⚙️ Ajustes
                        if (justPressed(gp, 8)) {
                            settingsBtn.click();
                        }

                        // 3. Menu / Start (9) -> Pause / Resume
                        if (justPressed(gp, 9)) {
                            STATE.isPaused = !STATE.isPaused;
                            if (typeof setStatus === 'function') {
                                setStatus(STATE.isPaused ? '⏸ PAUSA (Start para seguir)' : '▶ Reanudado');
                            }
                        }

                        // 4. LB (4) / RB (5) -> Move highlight in top menu | Y (3) -> Confirm/Select
                        if (!gpCharging && !STATE.shotInProgress) {
                            if (justPressed(gp, 4)) moveGpMenuFocus(-1);
                            if (justPressed(gp, 5)) moveGpMenuFocus(1);
                            if (gpMenuEl && justPressed(gp, 3)) {
                                activateGpMenuFocus();
                            }
                            if (gpMenuEl && (justPressed(gp, 1) || justPressed(gp, 2))) {
                                clearGpMenuFocus();
                            }
                        }

                        // 5. Pool Ball-in-Hand placement with Left Stick + A
                        if (typeof isPoolMode === 'function' && isPoolMode() && STATE.poolBallInHand && STATE.currentTurn === 'player' && !STATE.shotInProgress) {
                            const lx = applyDeadzone(gp.axes[0] || 0, 0.16);
                            const ly = applyDeadzone(gp.axes[1] || 0, 0.16);
                            const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
                            if (cue && (lx !== 0 || ly !== 0) && typeof clampBallToFelt === 'function') {
                                clampBallToFelt(cue, cue.x + lx * 320 * dt, cue.y + ly * 320 * dt);
                            }
                            if (justPressed(gp, 0)) {
                                STATE.poolBallInHand = false;
                                if (typeof setStatus === 'function') setStatus('🎱 Bola blanca colocada. Apuntá con Stick Der y mantené A para tirar.');
                            }
                        } else if (canGpShootNow()) {
                            // 6. Right Stick (axes 2) -> Aim cue smoothly
                            if (!STATE.arrimeActive && !gpCharging) {
                                const rx = applyDeadzone(gp.axes[2] || 0, 0.14);
                                if (rx !== 0) {
                                    // Non-linear response curve for smooth precision
                                    const curved = Math.sign(rx) * Math.pow(Math.abs(rx), 1.6);
                                    STATE.aimAngle += curved * 1.9 * dt;
                                }

                                // 7. LT (6) / RT (7) -> Fine aim Left / Right
                                const ltVal = (gp.buttons[6] && gp.buttons[6].value) || 0;
                                const rtVal = (gp.buttons[7] && gp.buttons[7].value) || 0;
                                if (ltVal > 0.08) STATE.aimAngle -= ltVal * 0.28 * dt;
                                if (rtVal > 0.08) STATE.aimAngle += rtVal * 0.28 * dt;

                                // D-Pad Left (14) / Right (15) -> Ultra-fine aim nudge
                                if (isBtnPressed(gp, 14)) STATE.aimAngle -= 0.12 * dt;
                                if (isBtnPressed(gp, 15)) STATE.aimAngle += 0.12 * dt;
                            }

                            // 8. Left Stick (axes 0, 1) -> Efecto (Spin)
                            const lx = applyDeadzone(gp.axes[0] || 0, 0.16);
                            const ly = applyDeadzone(gp.axes[1] || 0, 0.16);
                            if (lx !== 0 || ly !== 0) {
                                let sx = (STATE.spinX || 0) + lx * 1.45 * dt;
                                let sy = (STATE.spinY || 0) - ly * 1.45 * dt; // Stick up = Corrido (Alto)
                                const dist = Math.hypot(sx, sy);
                                if (dist > 0.9) {
                                    sx = (sx / dist) * 0.9;
                                    sy = (sy / dist) * 0.9;
                                }
                                STATE.spinX = sx;
                                STATE.spinY = sy;
                                if (typeof updateSpinUI === 'function') updateSpinUI();
                            }

                            // B (1) or L3 (10) -> Center Spin
                            if (justPressed(gp, 1) || justPressed(gp, 10)) {
                                STATE.spinX = 0;
                                STATE.spinY = 0;
                                if (typeof updateSpinUI === 'function') updateSpinUI();
                            }

                            // 9. D-Pad Up (12) / Down (13) -> Elevación (Massé)
                            if (justPressed(gp, 12)) {
                                STATE.cueElevation = Math.min(80, (STATE.cueElevation || 0) + 5);
                                syncElevationUI();
                            }
                            if (justPressed(gp, 13)) {
                                STATE.cueElevation = Math.max(0, (STATE.cueElevation || 0) - 5);
                                syncElevationUI();
                            }

                            // 10. Hold A (0) to charge power, Release A to shoot, X (2) to cancel
                            if (justPressed(gp, 0)) {
                                clearGpMenuFocus();
                                gpCharging = true;
                                gpShotCancelled = false;
                                gpChargeDir = 1;
                                STATE.isCharging = true;
                                STATE.power = 0.8;
                            }

                            if (gpCharging) {
                                // X (2) cancels the charging shot immediately
                                if (justPressed(gp, 2)) {
                                    gpCharging = false;
                                    gpShotCancelled = true;
                                    STATE.isCharging = false;
                                    STATE.power = 0;
                                    const pf = document.getElementById('power-fill');
                                    if (pf) pf.style.width = '0%';
                                    if (typeof setStatus === 'function') setStatus('❌ Tiro cancelado (X).');
                                } else if (isBtnPressed(gp, 0)) {
                                    const maxP = STATE.maxPower || 24;
                                    STATE.power += gpChargeDir * (maxP * 0.85) * dt;
                                    if (STATE.power >= maxP) {
                                        STATE.power = maxP;
                                        gpChargeDir = -1;
                                    } else if (STATE.power <= 0.8) {
                                        STATE.power = 0.8;
                                        gpChargeDir = 1;
                                    }
                                    const pf = document.getElementById('power-fill');
                                    if (pf) pf.style.width = Math.round((STATE.power / maxP) * 100) + '%';
                                } else if (justReleased(gp, 0)) {
                                    const finalPower = STATE.power;
                                    gpCharging = false;
                                    STATE.isCharging = false;
                                    STATE.power = 0;
                                    const pf = document.getElementById('power-fill');
                                    if (pf) pf.style.width = '0%';
                                    if (!gpShotCancelled && finalPower >= 0.8 && typeof executeShot === 'function') {
                                        executeShot(finalPower, STATE.aimAngle, STATE.spinX, STATE.spinY);
                                    }
                                }
                            }
                        } else if (gpCharging) {
                            gpCharging = false;
                            STATE.isCharging = false;
                            STATE.power = 0;
                        }
                    }

                    // Snapshot button states for edge detection next frame
                    const nextBtns = {};
                    for (let b = 0; b < (gp.buttons ? gp.buttons.length : 0); b++) {
                        nextBtns[b] = isBtnPressed(gp, b);
                    }
                    prevBtns = nextBtns;
                }

                requestAnimationFrame(pollGamepad);
            }

            requestAnimationFrame(pollGamepad);
        })();

    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUpgrade);
    } else {
        initUpgrade();
    }
})();
