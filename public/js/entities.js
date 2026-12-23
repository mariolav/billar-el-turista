const POOL_BALL_COLORS = {
    1: '#f2c318', 9: '#f2c318',
    2: '#1d5ec4', 10: '#1d5ec4',
    3: '#d62828', 11: '#d62828',
    4: '#5b2c86', 12: '#5b2c86',
    5: '#f06a1a', 13: '#f06a1a',
    6: '#177a42', 14: '#177a42',
    7: '#7d1c24', 15: '#7d1c24',
    8: '#181818'
};

class Ball {
    constructor(x, y, r, color, type, hasProDots = false, poolNum = null) {
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        this.r = r;
        this.color = color;
        this.type = type;
        this.hasProDots = hasProDots;
        this.poolNum = poolNum;
        this.hasCollidedThisTurn = new Set();
        this.spinX = 0;
        this.spinY = 0;
        this.curve = 0;
        this.spinAppliedOnHit = false;

        // Start tilted so 3 spots are clearly visible right away and orbit when spinning
        this.ux = { x: 1, y: 0, z: 0 };
        this.uy = { x: 0, y: 1, z: 0 };
        this.uz = { x: 0, y: 0, z: 1 };
        this.ux = this.rotateVec(this.ux, 0.7, 0.7, 0, 0.65);
        this.uy = this.rotateVec(this.uy, 0.7, 0.7, 0, 0.65);
        this.uz = this.rotateVec(this.uz, 0.7, 0.7, 0, 0.65);
    }

    rotateVec(v, ax, ay, az, angle) {
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
        const dot = ax * v.x + ay * v.y + az * v.z;
        const cx = ay * v.z - az * v.y;
        const cy = az * v.x - ax * v.z;
        const cz = ax * v.y - ay * v.x;
        return {
            x: v.x * cosA + cx * sinA + ax * dot * (1 - cosA),
            y: v.y * cosA + cy * sinA + ay * dot * (1 - cosA),
            z: v.z * cosA + cz * sinA + az * dot * (1 - cosA)
        };
    }

    rotateBasis(dx, dy, dt = 1) {
        // 1. Forward rolling + Follow (topspin) / Draw (backspin) rotation
        const dist = Math.hypot(dx, dy);
        if (dist > 0.005) {
            const spinMult = 1 + this.spinY * 2.2;
            const angle = (dist / this.r) * spinMult;
            const ax = -dy / dist;
            const ay = dx / dist;
            this.ux = this.rotateVec(this.ux, ax, ay, 0, angle);
            this.uy = this.rotateVec(this.uy, ax, ay, 0, angle);
            this.uz = this.rotateVec(this.uz, ax, ay, 0, angle);
        }

        // 2. Side-spin (English) & Massé rotation around vertical Z-axis
        const totalSideSpin = this.spinX + this.curve * 2.5;
        if (Math.abs(totalSideSpin) > 0.03) {
            const zAngle = -totalSideSpin * 0.35 * dt;
            this.ux = this.rotateVec(this.ux, 0, 0, 1, zAngle);
            this.uy = this.rotateVec(this.uy, 0, 0, 1, zAngle);
            this.uz = this.rotateVec(this.uz, 0, 0, 1, zAngle);
        }
    }

    update(substeps = 1) {
        const dt = 1 / substeps;

        // Lateral Massé curve acceleration (bending shots)
        const preSpd = Math.hypot(this.vx, this.vy);
        if (Math.abs(this.curve) > 0.0005 && preSpd > 0.25) {
            const px = -this.vy / preSpd;
            const py = this.vx / preSpd;
            this.vx += px * this.curve * dt;
            this.vy += py * this.curve * dt;
            this.curve *= Math.pow(0.985, dt);
        }

        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.rotateBasis(this.vx * dt, this.vy * dt, dt);

        const fric = Math.pow(TABLE.FRICTION, dt);
        this.vx *= fric;
        this.vy *= fric;

        const spinDecay = Math.pow(0.99, dt);
        this.spinX *= spinDecay;
        this.spinY *= spinDecay;

        if (Math.abs(this.vx) < 0.05) this.vx = 0;
        if (Math.abs(this.vy) < 0.05) this.vy = 0;
        if (this.vx === 0 && this.vy === 0) this.spinX *= Math.pow(0.92, dt);

        const { left, right, top, bottom } = getPlayBounds(this.r);

        // In Pool mode, only bypass cushion bounce when ball is actually entering a pocket jaw
        if (isPoolMode() && typeof getPoolPockets === 'function') {
            const pockets = getPoolPockets();
            for (const p of pockets) {
                const dx = p.x - this.x;
                const dy = p.y - this.y;
                const d = Math.hypot(dx, dy);
                const mouthR = p.kind === 'corner' ? (p.r + this.r * 1.95) : (p.r + this.r * 1.35);
                if (d < mouthR) {
                    const headingIn = (this.vx * dx + this.vy * dy) > -0.15;
                    if (headingIn || d < p.r + this.r) {
                        return;
                    }
                }
            }
        }

        // Corrected 4-cushion side-spin (English) rebound
        const speed = Math.hypot(this.vx, this.vy);
        const english = this.spinX * Math.max(1.8, speed * 0.42);

        if (this.x < left) {
            this.x = left;
            this.vx = -this.vx * TABLE.RESTITUTION;
            this.vy -= english;
            this.spinX *= 0.55;
            this.curve *= 0.25;
            playPoolSound('cushion', speed / 10);
        }
        if (this.x > right) {
            this.x = right;
            this.vx = -this.vx * TABLE.RESTITUTION;
            this.vy += english;
            this.spinX *= 0.55;
            this.curve *= 0.25;
            playPoolSound('cushion', speed / 10);
        }
        if (this.y < top) {
            this.y = top;
            this.vy = -this.vy * TABLE.RESTITUTION;
            this.vx += english;
            this.spinX *= 0.55;
            this.curve *= 0.25;
            playPoolSound('cushion', speed / 10);
        }
        if (this.y > bottom) {
            this.y = bottom;
            this.vy = -this.vy * TABLE.RESTITUTION;
            this.vx -= english;
            this.spinX *= 0.55;
            this.curve *= 0.25;
            playPoolSound('cushion', speed / 10);
        }
    }

    drawSpot(vx, vy, vz, color, baseRadius) {
        if (vz <= 0.02) return;
        const px = this.x + vx * (this.r * 0.86);
        const py = this.y + vy * (this.r * 0.86);
        const rx = baseRadius;
        const ry = baseRadius * Math.max(0.28, vz);
        const rot = Math.atan2(vy, vx);

        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r - 0.3, 0, Math.PI * 2);
        ctx.clip();

        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = color;
        ctx.globalAlpha = 0.72 + vz * 0.28;
        ctx.beginPath();
        ctx.ellipse(0, 0, ry, rx, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    draw() {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x + 1.5, this.y + 2, this.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.32)';
        ctx.fill();

        const grad = ctx.createRadialGradient(
            this.x - this.r * 0.3, this.y - this.r * 0.3, this.r * 0.1,
            this.x, this.y, this.r
        );
        if (this.color === 'white') {
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.7, '#ebe4d3');
            grad.addColorStop(1, '#baa88a');
		} else if (this.color === 'red') {
            grad.addColorStop(0, '#ff6b6b');
            grad.addColorStop(0.72, '#d41212');
            grad.addColorStop(1, '#940c0c');
        } else if (this.color === 'yellow') {
            grad.addColorStop(0, '#fff29c');
            grad.addColorStop(0.6, '#e5b81b');
            grad.addColorStop(1, '#9c7308');
        }

        if (this.poolNum !== null && this.poolNum > 0) {
            const pColor = POOL_BALL_COLORS[this.poolNum] || '#d62828';
            const isStripe = this.poolNum >= 9;

            ctx.save();
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
            ctx.clip();

            // Base color fill
            ctx.fillStyle = pColor;
            ctx.fillRect(this.x - this.r, this.y - this.r, this.r * 2, this.r * 2);

            // 3D spinning ivory polar caps for striped balls (9-15)
            if (isStripe) {
                const caps = [this.uy, { x: -this.uy.x, y: -this.uy.y, z: -this.uy.z }];
                ctx.fillStyle = '#f5f1e6';
                for (const cap of caps) {
                    if (cap.z <= -0.35) continue;
                    const cx = this.x + cap.x * this.r * 0.78;
                    const cy = this.y + cap.y * this.r * 0.78;
                    const ang = Math.atan2(cap.y, cap.x);
                    const rx = this.r * 0.68 * Math.max(0.28, Math.abs(cap.z));
                    const ry = this.r * 0.68;
                    ctx.save();
                    ctx.translate(cx, cy);
                    ctx.rotate(ang);
                    ctx.beginPath();
                    ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
            }

            // 3D spinning white number circles on both opposite sides (+uz and -uz)
            const numAxes = [
                { v: this.uz, flip: 1 },
                { v: { x: -this.uz.x, y: -this.uz.y, z: -this.uz.z }, flip: -1 }
            ];
            const spinRot = Math.atan2(this.ux.y, this.ux.x);
            for (const item of numAxes) {
                const v = item.v;
                if (v.z <= 0.12) continue;
                const px = this.x + v.x * this.r * 0.76;
                const py = this.y + v.y * this.r * 0.76;
                const radAngle = Math.atan2(v.y, v.x);
                const foreshorten = Math.max(0.24, v.z);

                ctx.save();
                ctx.translate(px, py);
                ctx.rotate(radAngle);
                ctx.scale(foreshorten, 1);
                ctx.rotate(-radAngle + spinRot + (item.flip < 0 ? Math.PI : 0));

                ctx.beginPath();
                ctx.arc(0, 0, this.r * 0.46, 0, Math.PI * 2);
                ctx.fillStyle = '#faf7f0';
                ctx.fill();

                ctx.fillStyle = '#111111';
                ctx.font = `bold ${Math.round(this.r * 0.74)}px Inter, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(this.poolNum), 0, 0.5);
                ctx.restore();
            }

            // 3D sphere shading overlay (on top of stripe & number for glossy resin look)
            const shade = ctx.createRadialGradient(
                this.x - this.r * 0.32, this.y - this.r * 0.32, this.r * 0.08,
                this.x, this.y, this.r
            );
            shade.addColorStop(0, 'rgba(255,255,255,0.42)');
            shade.addColorStop(0.55, 'rgba(255,255,255,0.0)');
            shade.addColorStop(1, 'rgba(0,0,0,0.45)');
            ctx.fillStyle = shade;
            ctx.fillRect(this.x - this.r, this.y - this.r, this.r * 2, this.r * 2);

            ctx.restore();
            ctx.restore();
            return;
        }

        ctx.beginPath();
        ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();


        // Modern Pro-Cup 6 spots (White, Yellow, and subtle ivory spots on Red so all balls visibly spin)
        const axes = [
            this.ux, { x: -this.ux.x, y: -this.ux.y, z: -this.ux.z },
            this.uy, { x: -this.uy.x, y: -this.uy.y, z: -this.uy.z },
            this.uz, { x: -this.uz.x, y: -this.uz.y, z: -this.uz.z }
        ];

        if (this.hasProDots) {
            for (const a of axes) {
                this.drawSpot(a.x, a.y, a.z, '#d90d0d', 2.9);
            }
/*         } else if (this.color === 'red' && STATE.ballSet === 'modern') {
            for (const a of axes) {
                this.drawSpot(a.x, a.y, a.z, 'rgba(255, 240, 210, 0.85)', 2.1);
            } */
        } else if (this.type === 'white_dotted') {
            this.drawSpot(this.uz.x, this.uz.y, this.uz.z, '#1a1510', 2.0);
            this.drawSpot(-this.uz.x, -this.uz.y, -this.uz.z, '#1a1510', 2.0);
        }

        // Subtle spin ring when heavy English or Massé curve is active
        const spinMag = Math.abs(this.spinX) + Math.abs(this.curve) * 2;
        if (spinMag > 0.35 && (Math.abs(this.vx) > 0.1 || Math.abs(this.vy) > 0.1)) {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.r + 2.2, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(255, 215, 0, ${Math.min(0.5, spinMag * 0.28)})`;
            ctx.lineWidth = 1.4;
            ctx.setLineDash([4, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Specular highlight
        ctx.beginPath();
        ctx.arc(this.x - this.r * 0.3, this.y - this.r * 0.3, this.r * 0.18, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.fill();
        ctx.restore();
    }
}

class Pin {
    constructor(x, y, isCenter = false) {
        this.x = x;
        this.y = y;
        this.r = 2.6;
        this.isCenter = isCenter;
        this.standing = true;
        this.fallProgress = 0; // 0 = upright, 1 = lying flat on the felt
        this.fallAngle = -Math.PI / 4;
    }

    draw() {
        // Reset fall animation when pins are stood back up
        if (this.standing && this.fallProgress > 0) {
            this.fallProgress = 0;
        }
        // Smoothly animate tipping over when knocked down
        if (!this.standing && this.fallProgress < 1) {
            this.fallProgress = Math.min(1, this.fallProgress + 0.14);
        }

        const height = 14; // 3D standing height off the felt
        ctx.save();
        ctx.translate(this.x, this.y);

        if (this.standing) {
            // 1. Cast shadow on the green felt (angled down-right from overhead bar lamp)
            ctx.beginPath();
            ctx.moveTo(0, 1);
            ctx.lineTo(7, 4.5);
            ctx.lineTo(5, 6.5);
            ctx.lineTo(-1.5, 1.5);
            ctx.closePath();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
            ctx.fill();

            // 2. Base contact ring
            ctx.beginPath();
            ctx.ellipse(0, 0.5, this.r + 0.6, this.r * 0.65, 0, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fill();

            // 3. Standing 3D tapered body (projecting upward)
            const bodyGrad = ctx.createLinearGradient(-this.r, 0, this.r, 0);
            if (this.isCenter) {
                bodyGrad.addColorStop(0, '#ff6b6b');
                bodyGrad.addColorStop(0.45, '#cc0000');
                bodyGrad.addColorStop(1, '#5e0000');
            } else {
                bodyGrad.addColorStop(0, '#ffffff');
                bodyGrad.addColorStop(0.5, '#e8dec6');
                bodyGrad.addColorStop(1, '#8c7a5b');
            }

            ctx.beginPath();
            ctx.moveTo(-this.r, 0);
            ctx.quadraticCurveTo(-this.r * 1.15, -height * 0.35, -this.r * 0.55, -height * 0.72);
            ctx.lineTo(-this.r * 0.75, -height * 0.88);
            ctx.arc(0, -height * 0.9, this.r * 0.75, Math.PI, 0, false);
            ctx.lineTo(this.r * 0.55, -height * 0.72);
            ctx.quadraticCurveTo(this.r * 1.15, -height * 0.35, this.r, 0);
            ctx.closePath();
            ctx.fillStyle = bodyGrad;
            ctx.fill();

            // 4. Subtle 3D specular highlight on the head
            ctx.beginPath();
            ctx.arc(-this.r * 0.25, -height * 0.92, this.r * 0.26, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
            ctx.fill();
		} else {
            // Fallen 3D pin lying on the felt with tapered silhouette & dark base
            const p = this.fallProgress;
            const len = height * (0.45 + 0.55 * p);
            const r = this.r;

            ctx.rotate(this.fallAngle);

            // 1. Contact shadow hugging the green felt underneath
            ctx.save();
            ctx.translate(1.5, 2.2);
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.95);
            ctx.quadraticCurveTo(len * 0.35, -r * 1.15, len * 0.72, -r * 0.55);
            ctx.lineTo(len * 0.88, -r * 0.75);
            ctx.arc(len * 0.9, 0, r * 0.75, -Math.PI / 2, Math.PI / 2, false);
            ctx.lineTo(len * 0.72, r * 0.55);
            ctx.quadraticCurveTo(len * 0.35, r * 1.15, 0, r * 0.95);
            ctx.closePath();
            ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
            ctx.fill();
            ctx.restore();

            // 2. Tapered 3D body lying sideways (cylindrical shading across width)
            const bodyGrad = ctx.createLinearGradient(0, -r, 0, r);
            if (this.isCenter) {
                bodyGrad.addColorStop(0, '#ff7070');
                bodyGrad.addColorStop(0.45, '#cc0000');
                bodyGrad.addColorStop(1, '#520000');
            } else {
                bodyGrad.addColorStop(0, '#ffffff');
                bodyGrad.addColorStop(0.5, '#e5dac0');
                bodyGrad.addColorStop(1, '#7a694c');
            }

            ctx.beginPath();
            ctx.moveTo(0, -r * 0.95);
            ctx.quadraticCurveTo(len * 0.35, -r * 1.15, len * 0.72, -r * 0.55);
            ctx.lineTo(len * 0.88, -r * 0.75);
            ctx.arc(len * 0.9, 0, r * 0.75, -Math.PI / 2, Math.PI / 2, false);
            ctx.lineTo(len * 0.72, r * 0.55);
            ctx.quadraticCurveTo(len * 0.35, r * 1.15, 0, r * 0.95);
            ctx.closePath();
            ctx.fillStyle = bodyGrad;
            ctx.fill();

            // 3. Dark felt/wood bottom cap at the base (gives the 3D "tipped over" look)
            ctx.beginPath();
            ctx.ellipse(0.4, 0, r * 0.42, r * 0.92, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#182b1e';
            ctx.fill();
            ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.lineWidth = 0.7;
            ctx.stroke();

            // 4. Subtle highlight along the top ridge of the fallen pin
            ctx.beginPath();
            ctx.arc(len * 0.9, -r * 0.25, r * 0.22, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
            ctx.fill();
        }

        ctx.restore();
    }
}