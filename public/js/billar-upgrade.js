/* =========================================================
   BAR EL TURISTA — Full-Viewport Aiming + Separador de Banda
   Drop-in script: include right before </body> in index.html
   ========================================================= */

(function () {
    function initUpgrade() {
        const canvas = document.querySelector('canvas');
        if (!canvas || typeof STATE === 'undefined' || typeof TABLE === 'undefined') {
            setTimeout(initUpgrade, 200);
            return;
        }

        // Helper: map any viewport (clientX, clientY) accurately to internal canvas coordinates
        // Works even when the mouse is far outside the canvas (full-screen cue leverage!)
        function getCanvasCoordsFromViewport(clientX, clientY) {
            const rect = canvas.getBoundingClientRect();
            // Account for object-fit: contain letterboxing inside the canvas element
            const canvasAspect = canvas.width / canvas.height;
            const rectAspect = rect.width / rect.height;

            let renderW = rect.width;
            let renderH = rect.height;
            let offsetX = rect.left;
            let offsetY = rect.top;

            if (rectAspect > canvasAspect) {
                renderW = rect.height * canvasAspect;
                offsetX = rect.left + (rect.width - renderW) / 2;
            } else {
                renderH = rect.width / canvasAspect;
                offsetY = rect.top + (rect.height - renderH) / 2;
            }

            return {
                x: ((clientX - offsetX) / renderW) * canvas.width,
                y: ((clientY - offsetY) / renderH) * canvas.height
            };
        }

        // 1. FULL-VIEWPORT AIMING:
        // Allow aiming from anywhere across the entire browser window so you can pull the
        // mouse far back behind the taco for ultra-fine angle control—even near a rail.
        window.addEventListener('mousemove', (e) => {
            if (STATE.shotInProgress || STATE.aiThinking || STATE.trickDemoRunning || STATE.isInstantReplay) return;
            if (STATE.currentTurn !== 'player' && STATE.gameMode !== 'trucos' && STATE.gameMode !== 'clases') return;
            if (e.target && e.target.closest && e.target.closest('header, .footer-box, .modal-overlay, .spin-widget, #btn-rail-spacer')) {
                return;
            }

            const cue = (typeof getActiveCueBall === 'function') ? getActiveCueBall() : STATE.balls[0];
            if (!cue) return;

            const pt = getCanvasCoordsFromViewport(e.clientX, e.clientY);
            const dx = pt.x - cue.x;
            const dy = pt.y - cue.y;

            // Only update if cursor is at least a few pixels from the ball center
            if (Math.hypot(dx, dy) > 4) {
                STATE.aimAngle = Math.atan2(dy, dx);
            }
        }, true);

        // Allow starting a shot drag even if the cursor is slightly outside the felt/canvas
        // (e.g., when pulling back behind a ball that is close to the cushion)
        window.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            if (e.target === canvas) return; // Canvas's own listener already handles direct clicks
            if (e.target && e.target.closest && e.target.closest('header, .footer-box, .modal-overlay, .side-panel, .left-panel, .right-panel, button, select, input, #btn-rail-spacer')) {
                return;
            }
            if (STATE.shotInProgress || STATE.aiThinking || STATE.trickDemoRunning || STATE.isInstantReplay) return;
            if (STATE.currentTurn !== 'player' && STATE.gameMode !== 'trucos' && STATE.gameMode !== 'clases') return;

            // Forward a synthetic mousedown to the canvas so the existing charge/shoot logic runs seamlessly
            canvas.dispatchEvent(new MouseEvent('mousedown', {
                bubbles: true,
                cancelable: true,
                clientX: e.clientX,
                clientY: e.clientY,
                button: e.button,
                ctrlKey: e.ctrlKey
            }));
        });

        window.addEventListener('mouseup', (e) => {
            if (e.button !== 0 || e.target === canvas) return;
            if (STATE.isCharging || STATE.isDragging) {
                canvas.dispatchEvent(new MouseEvent('mouseup', {
                    bubbles: true,
                    cancelable: true,
                    clientX: e.clientX,
                    clientY: e.clientY,
                    button: e.button,
                    ctrlKey: e.ctrlKey
                }));
            }
        });

        // 2. SEPARADOR DE BANDA (Rail Spacer Tool):
        // Detects when the player's cue ball is frozen/too close to a rail and offers a 1-click
        // official spacer gauge to nudge it cleanly off the cushion.
        const btn = document.createElement('button');
        btn.id = 'btn-rail-spacer';
        btn.type = 'button';
        btn.innerHTML = '📏 Separar de Banda';
        btn.title = 'Regla de bola pegada a la banda: separa la bola ligeramente del paño para poder tacar';
        document.body.appendChild(btn);

        const RAIL_THRESHOLD = 18; // px from cushion inner edge to trigger the spacer tool
        const SPACER_OFFSET = 26;  // px inward from cushion inner edge (approx. 1 ball diameter clearance)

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

            // Safety check: don't overlap another ball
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

        // Periodically check if the player's cue ball is close to a rail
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
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initUpgrade);
    } else {
        initUpgrade();
    }
})();
