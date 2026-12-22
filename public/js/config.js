const canvas = document.getElementById('billiardCanvas');
const ctx = canvas.getContext('2d');

const DEFAULT_OPPONENTS = [
    { name: 'Mario', skill: 90 },
    { name: 'Rafael', skill: 75 },
    { name: 'Catato', skill: 70 },
    { name: 'Daniel Plada', skill: 75 },
    { name: 'Pin Pin', skill: 65 },
    { name: 'Antelo', skill: 70 },
    { name: 'Toto', skill: 70 },
    { name: 'Julio', skill: 65 },
    { name: 'Americo', skill: 75 },
    { name: 'Emilio', skill: 70 },
    { name: 'Guillermo', skill: 65 },
    { name: 'Alfredo', skill: 70 },
    { name: 'Beto Linares', skill: 80 },
    { name: 'Quillaga', skill: 75 }
];

function loadOpponents() {
    try {
        const saved = localStorage.getItem('billar_opponents_v1');
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch (e) {}
    return DEFAULT_OPPONENTS.map(p => ({ ...p }));
}

function saveOpponents() {
    try {
        localStorage.setItem('billar_opponents_v1', JSON.stringify(STATE.opponents));
    } catch (e) {}
}

function loadPlayerName(opponents) {
    try {
        const saved = localStorage.getItem('billar_player_name_v1');
        if (saved && opponents.some(p => p.name === saved)) return saved;
    } catch (e) {}
    return opponents[0] ? opponents[0].name : 'Mario';
}

function savePlayerName() {
    try {
        localStorage.setItem('billar_player_name_v1', STATE.playerName);
    } catch (e) {}
}
function loadSavedShots() {
    try {
        const saved = localStorage.getItem('billar_saved_shots_v1');
        if (saved) {
            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (e) {}
    return [];
}

function saveSavedShots() {
    try {
        localStorage.setItem('billar_saved_shots_v1', JSON.stringify(STATE.savedShots));
    } catch (e) {}
}

const TABLE = {
    OFFSET_X: 115,
    OFFSET_Y: 85,
    WIDTH: canvas.width - 230,
    HEIGHT: canvas.height - 170,
    RAIL: 28,
    FRICTION: 0.9935,
    RESTITUTION: 0.95,
    BALL_RADIUS: 12,
    SMALL_RED_RADIUS: 10.3
};
TABLE.PLAY_W = TABLE.WIDTH - TABLE.RAIL * 2;
TABLE.PLAY_H = TABLE.HEIGHT - TABLE.RAIL * 2;
TABLE.CUSHION = 9;
TABLE.POCKET_RADIUS = 13;

function isPoolMode() {
    return STATE.gameMode === 'pool' || STATE.gameMode === 'pool9';
}

function getPlayBounds(r = 0) {
    const inset = TABLE.RAIL + TABLE.CUSHION + r;
    return {
        left: TABLE.OFFSET_X + inset,
        right: TABLE.OFFSET_X + TABLE.WIDTH - inset,
        top: TABLE.OFFSET_Y + inset,
        bottom: TABLE.OFFSET_Y + TABLE.HEIGHT - inset
    };
}

function getPoolPockets() {
    const left = TABLE.OFFSET_X + TABLE.RAIL;
    const right = TABLE.OFFSET_X + TABLE.WIDTH - TABLE.RAIL;
    const top = TABLE.OFFSET_Y + TABLE.RAIL;
    const bottom = TABLE.OFFSET_Y + TABLE.HEIGHT - TABLE.RAIL;
    const midX = TABLE.OFFSET_X + TABLE.WIDTH / 2;
    const cr = TABLE.POCKET_RADIUS + 1; // 14px corner hole
    const sr = TABLE.POCKET_RADIUS;     // 13px side hole
    return [
        { x: left - 4,  y: top - 4,    r: cr, kind: 'corner' },
        { x: midX,      y: top - 7,    r: sr, kind: 'side'   },
        { x: right + 4, y: top - 4,    r: cr, kind: 'corner' },
        { x: left - 4,  y: bottom + 4, r: cr, kind: 'corner' },
        { x: midX,      y: bottom + 7, r: sr, kind: 'side'   },
        { x: right + 4, y: bottom + 4, r: cr, kind: 'corner' }
    ];
}

const STATE = {
    gameMode: 'carambola',       // 'carambola' | 'casin' | 'clases'
    chambonHelp: false,
    laserAim: true,
	motionSpeed: 1.0,
    showTrickPath: false,
    debugLines: false,
    isPaused: false,
    ballSet: 'modern',           // 'traditional' | 'competition' | 'modern'
    currentLesson: 'follow',     // 'follow' | 'draw' | 'right_english' | 'left_english' | 'bank_pins'
    currentTrick: 'masse_curve',
    trickDemoRunning: false,
	trickTelestrator: null,
	lastShotRecord: null,
	isInstantReplay: false,
    preReplaySnapshot: null,
    savedShots: loadSavedShots(),
    playerBallColor: 'white',
    opponents: loadOpponents(),
    playerName: 'Mario',
    aiName: 'Emilio',
    aimLocked: false,
    currentTurn: 'player',
    scores: { player: 0, ai: 0 },
    carambolaStreak: { player: 0, ai: 0 },
    shotInProgress: false,
    scoredThisTurn: false,
    aiThinking: false,
    aiCueVisible: false,
    aiCuePullBack: 0,
    isCharging: false,
    power: 0,
    maxPower: 30,
    aimAngle: 0,
    spinX: 0,
    spinY: 0,
    balls: [],
    pins: [],
    firstBallHit: null,
    firstBallHitNum: null,
    cueHitPinFoul: false,
    pinsFallenThisTurn: [],
    lastShotDebug: null,
    poolGroups: { player: null, ai: null },
    poolPocketed: [],
    poolPocketedThisTurn: [],
    poolBallInHand: false,
    poolGameOver: false,
    poolWinner: null,
    fallingBalls: []
};

STATE.playerName = loadPlayerName(STATE.opponents);
const availableAIs = STATE.opponents.filter(p => p.name !== STATE.playerName);
STATE.aiName = availableAIs.length > 0
    ? availableAIs[Math.floor(Math.random() * availableAIs.length)].name
    : 'Emilio';

// Realistic Web Audio Pool Synthesizer
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function createNoiseBuffer(duration = 0.05) {
    const bufferSize = Math.floor(audioCtx.sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}
const clickNoiseBuffer = createNoiseBuffer(0.06);

let applauseAnimTimer = null;
function triggerApplauseAnimation(durationMs = 2000) {
    const el = document.getElementById('applause-overlay');
    if (!el) return;
    el.classList.remove('active');
    void el.offsetWidth; // restart CSS animation cleanly
    el.classList.add('active');
    clearTimeout(applauseAnimTimer);
    applauseAnimTimer = setTimeout(() => {
        el.classList.remove('active');
    }, durationMs);
}

function playPoolSound(type, intensity = 0.7) {
    try {
        if (audioCtx.state === 'suspended') audioCtx.resume();
        const now = audioCtx.currentTime;
        const vol = Math.max(0.08, Math.min(1, intensity));

        if (type === 'ball') {
            const noise = audioCtx.createBufferSource();
            noise.buffer = clickNoiseBuffer;
            const filter = audioCtx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(3400 + Math.random() * 500, now);
            filter.Q.setValueAtTime(2.5, now);

            const nGain = audioCtx.createGain();
            nGain.gain.setValueAtTime(vol * 0.85, now);
            nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

            noise.connect(filter);
            filter.connect(nGain);
            nGain.connect(audioCtx.destination);
            noise.start(now);
            noise.stop(now + 0.025);

            const osc = audioCtx.createOscillator();
            const oGain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(2200 + Math.random() * 350, now);
            osc.frequency.exponentialRampToValueAtTime(1100, now + 0.028);
            oGain.gain.setValueAtTime(vol * 0.45, now);
            oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

            osc.connect(oGain);
            oGain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.035);

        } else if (type === 'cue') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(420, now);
            osc.frequency.exponentialRampToValueAtTime(140, now + 0.045);
            gain.gain.setValueAtTime(vol * 0.5, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.055);

        } else if (type === 'pocket') {
            // 1. Leather pocket lip thud + crisp plastic liner clack
            const thud = audioCtx.createOscillator();
            const tGain = audioCtx.createGain();
            thud.type = 'triangle';
            thud.frequency.setValueAtTime(195, now);
            thud.frequency.exponentialRampToValueAtTime(62, now + 0.085);
            tGain.gain.setValueAtTime(vol * 0.65, now);
            tGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
            thud.connect(tGain);
            tGain.connect(audioCtx.destination);
            thud.start(now);
            thud.stop(now + 0.10);

            // 2. Short filtered noise burst (ball hitting leather/pocket liner)
            const n1 = audioCtx.createBufferSource();
            n1.buffer = clickNoiseBuffer;
            const bp1 = audioCtx.createBiquadFilter();
            bp1.type = 'bandpass';
            bp1.frequency.setValueAtTime(920, now);
            bp1.Q.setValueAtTime(1.8, now);
            const n1Gain = audioCtx.createGain();
            n1Gain.gain.setValueAtTime(vol * 0.45, now);
            n1Gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
            n1.connect(bp1);
            bp1.connect(n1Gain);
            n1Gain.connect(audioCtx.destination);
            n1.start(now);
            n1.stop(now + 0.045);

            // 3. Secondary hollow drop / rail-return rattle (70ms & 135ms later)
            [0.072, 0.135].forEach((offset, idx) => {
                const t = now + offset;
                const dropOsc = audioCtx.createOscillator();
                const dGain = audioCtx.createGain();
                dropOsc.type = 'sine';
                dropOsc.frequency.setValueAtTime(idx === 0 ? 150 : 120, t);
                dropOsc.frequency.exponentialRampToValueAtTime(idx === 0 ? 55 : 48, t + 0.09);
                dGain.gain.setValueAtTime(vol * (idx === 0 ? 0.42 : 0.24), t);
                dGain.gain.exponentialRampToValueAtTime(0.001, t + 0.10);
                dropOsc.connect(dGain);
                dGain.connect(audioCtx.destination);
                dropOsc.start(t);
                dropOsc.stop(t + 0.11);
            });

        } else if (type === 'cushion') {
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(135, now);
            osc.frequency.exponentialRampToValueAtTime(55, now + 0.07);
            gain.gain.setValueAtTime(vol * 0.4, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.085);

 
			} else if (type === 'pin') {
            // Crisp wooden pin clack + soft secondary bounce on the felt (no high-pitched chirp)
            const playWoodTap = (startTime, gainScale, freq) => {
                const noise = audioCtx.createBufferSource();
                noise.buffer = clickNoiseBuffer;
                const bp = audioCtx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.frequency.setValueAtTime(freq, startTime);
                bp.Q.setValueAtTime(3.2, startTime);

                const nGain = audioCtx.createGain();
                nGain.gain.setValueAtTime(vol * 0.45 * gainScale, startTime);
                nGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.022);

                noise.connect(bp);
                bp.connect(nGain);
                nGain.connect(audioCtx.destination);
                noise.start(startTime);
                noise.stop(startTime + 0.028);

                const osc = audioCtx.createOscillator();
                const oGain = audioCtx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq * 0.55, startTime);
                osc.frequency.exponentialRampToValueAtTime(freq * 0.28, startTime + 0.025);
                oGain.gain.setValueAtTime(vol * 0.28 * gainScale, startTime);
                oGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.028);

                osc.connect(oGain);
                oGain.connect(audioCtx.destination);
                osc.start(startTime);
                osc.stop(startTime + 0.032);
            };

            const baseFreq = 950 + Math.random() * 280;
            playWoodTap(now, 1.0, baseFreq);
            playWoodTap(now + 0.055 + Math.random() * 0.025, 0.45, baseFreq * 0.85);
        } else if (type === 'applause') {
            triggerApplauseAnimation(2000);
            /*
            // Realistic small-bar clapping (6-8 patrons clapping in rhythm around the room)
            const t = audioCtx.currentTime;
            const numClappers = 7;
            const duration = 1.9;

            for (let p = 0; p < numClappers; p++) {
                // Each person has their own clap tempo, start offset, tone, and stereo position
                const startOffset = Math.random() * 0.25;
                const period = 0.19 + Math.random() * 0.08;
                const baseFreq = 850 + Math.random() * 550;
                const panVal = (Math.random() * 1.4) - 0.7;

                let clapTime = t + startOffset;
                while (clapTime < t + duration) {
                    const progress = (clapTime - t) / duration;
                    const env = Math.sin(Math.min(1, progress) * Math.PI); // swell in & fade out
                    const clapVol = (0.14 + env * 0.22) * vol;

                    // Each real hand clap has 2-3 micro-flams (palm + fingers)
                    const taps = 2 + (Math.random() > 0.5 ? 1 : 0);
                    for (let k = 0; k < taps; k++) {
                        const tapTime = clapTime + k * (0.008 + Math.random() * 0.005);
                        const noise = audioCtx.createBufferSource();
                        noise.buffer = clickNoiseBuffer;

                        const bp = audioCtx.createBiquadFilter();
                        bp.type = 'bandpass';
                        bp.frequency.setValueAtTime(baseFreq + (Math.random() - 0.5) * 180, tapTime);
                        bp.Q.setValueAtTime(1.8, tapTime);

                        const lp = audioCtx.createBiquadFilter();
                        lp.type = 'lowpass';
                        lp.frequency.setValueAtTime(2800, tapTime);

                        const gain = audioCtx.createGain();
                        const tapVol = k === 0 ? clapVol : clapVol * 0.55;
                        gain.gain.setValueAtTime(0.001, tapTime);
                        gain.gain.linearRampToValueAtTime(tapVol, tapTime + 0.003);
                        gain.gain.exponentialRampToValueAtTime(0.001, tapTime + 0.032 + Math.random() * 0.015);

                        noise.connect(bp);
                        bp.connect(lp);
                        lp.connect(gain);

                        if (audioCtx.createStereoPanner) {
                            const panner = audioCtx.createStereoPanner();
                            panner.pan.setValueAtTime(panVal, tapTime);
                            gain.connect(panner);
                            panner.connect(audioCtx.destination);
                        } else {
                            gain.connect(audioCtx.destination);
                        }

                        noise.start(tapTime);
                        noise.stop(tapTime + 0.055);
                    }

                    clapTime += period + (Math.random() - 0.5) * 0.03;
                }
            }

            */

            // Occasional male bar crowd "ooooh!" (~45% of the time)
            if (Math.random() < 0.45) {
                const ohStart = audioCtx.currentTime + 0.08;
                const ohDur = 0.95;
                // 3 low male voices forming an "O" vowel (formants ~450 Hz and ~800 Hz)
                const basePitches = [118, 132, 148];
                basePitches.forEach((f0, idx) => {
                    const osc = audioCtx.createOscillator();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(f0 * 0.92, ohStart);
                    osc.frequency.linearRampToValueAtTime(f0 * 1.06, ohStart + 0.28);
                    osc.frequency.exponentialRampToValueAtTime(f0 * 0.88, ohStart + ohDur);

                    const f1 = audioCtx.createBiquadFilter();
                    f1.type = 'bandpass';
                    f1.frequency.setValueAtTime(440 + idx * 18, ohStart);
                    f1.Q.setValueAtTime(5.5, ohStart);

                    const f2 = audioCtx.createBiquadFilter();
                    f2.type = 'bandpass';
                    f2.frequency.setValueAtTime(820 + idx * 25, ohStart);
                    f2.Q.setValueAtTime(6.0, ohStart);

                    const vGain = audioCtx.createGain();
                    vGain.gain.setValueAtTime(0.001, ohStart);
                    vGain.gain.linearRampToValueAtTime(vol * 0.22, ohStart + 0.22);
                    vGain.gain.exponentialRampToValueAtTime(0.001, ohStart + ohDur);

                    osc.connect(f1);
                    osc.connect(f2);
                    f1.connect(vGain);
                    f2.connect(vGain);
                    vGain.connect(audioCtx.destination);

                    osc.start(ohStart);
                    osc.stop(ohStart + ohDur + 0.05);
                });
            }
        }
    } catch (e) {}
}
