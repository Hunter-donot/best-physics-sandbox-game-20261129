// Renderer: draws the whole sunset scene on one canvas — sky, hills,
// ground and platforms, the hoop, every body with its material texture,
// dust, floating score text, the build preview and the pause overlay.

class TwRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.time = 0;
  }

  draw(g) {
    const ctx = this.ctx;
    const cfg = TUMBLE_CONFIG;
    const W = cfg.WORLD_W;
    const H = cfg.WORLD_H;
    this.time += 1 / 60;
    ctx.save();
    ctx.translate(g.effects.shakeX, g.effects.shakeY);
    this.drawSky(ctx, W, H);
    this.drawGround(ctx, g.world);
    this.drawBasket(ctx);
    this.drawShadows(ctx, g.world);
    this.drawBodies(ctx, g.world);
    this.drawSticks(ctx, g.world);
    this.drawParticles(ctx, g.world);
    g.effects.drawDust(ctx);
    if (g.preview) this.drawPreview(ctx, g.preview);
    g.effects.drawFloaters(ctx);
    ctx.restore();
    if (g.paused) {
      ctx.fillStyle = 'rgba(12, 8, 22, 0.55)';
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.font = 'bold 54px system-ui, sans-serif';
      ctx.fillStyle = '#f5e8c8';
      ctx.fillText('PAUSED', W / 2, H / 2 - 8);
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillStyle = '#d8c9a8';
      ctx.fillText('Press Space to resume', W / 2, H / 2 + 30);
    }
  }

  drawSky(ctx, W, H) {
    const cfg = TUMBLE_CONFIG;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, cfg.COLORS.skyTop);
    grad.addColorStop(0.45, cfg.COLORS.skyMid);
    grad.addColorStop(0.78, cfg.COLORS.skyLow);
    grad.addColorStop(1, cfg.COLORS.horizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Sun with a soft glow.
    const glow = ctx.createRadialGradient(1060, 112, 8, 1060, 112, 130);
    glow.addColorStop(0, 'rgba(255, 217, 160, 0.9)');
    glow.addColorStop(1, 'rgba(255, 217, 160, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(920, -20, 280, 280);
    ctx.fillStyle = cfg.COLORS.sunCore;
    ctx.beginPath();
    ctx.arc(1060, 112, 36, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 235, 220, 0.16)';
    for (const c of cfg.CLOUDS) {
      const x = ((c.x + this.time * c.v) % 1500) - 110;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 62 * c.s, 15 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 34 * c.s, c.y + 6, 44 * c.s, 12 * c.s, 0, 0, Math.PI * 2);
      ctx.ellipse(x - 36 * c.s, c.y + 7, 38 * c.s, 11 * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Distant hills.
    ctx.fillStyle = cfg.COLORS.hillFar;
    ctx.beginPath();
    ctx.ellipse(300, 700, 520, 92, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cfg.COLORS.hillNear;
    ctx.beginPath();
    ctx.ellipse(1010, 722, 620, 108, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }

  drawGround(ctx, world) {
    const cfg = TUMBLE_CONFIG;
    const C = cfg.COLORS;
    for (const r of world.platforms) {
      if (r.kind === 'pit') {
        ctx.fillStyle = C.pit;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        continue;
      }
      if (r.kind === 'ground') {
        ctx.fillStyle = C.ground;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = C.groundTop;
        ctx.fillRect(r.x, r.y, r.w, 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.fillRect(r.x, r.y + 10, r.w, 2);
        // Deterministic dirt speckles.
        ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
        for (let i = 0; i < 46; i++) {
          const sx = r.x + ((i * 137.5) % r.w);
          const sy = r.y + 18 + ((i * 53.7) % (r.h - 22));
          ctx.fillRect(sx, sy, 3, 2);
        }
        continue;
      }
      if (r.kind === 'ledge') {
        ctx.fillStyle = C.wood;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = C.woodDark;
        ctx.fillRect(r.x, r.y + r.h - 4, r.w, 4);
        ctx.fillStyle = C.woodLight;
        ctx.fillRect(r.x, r.y, r.w, 3);
        // Support posts down to the ground.
        ctx.fillStyle = C.woodDark;
        ctx.fillRect(r.x + 12, r.y + r.h, 8, 660 - (r.y + r.h));
        ctx.fillRect(r.x + r.w - 20, r.y + r.h, 8, 660 - (r.y + r.h));
        continue;
      }
      // Bridge deck: wooden planks over the gap.
      if (r.kind === 'bridge') {
        ctx.fillStyle = C.wood;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = C.woodLight;
        ctx.fillRect(r.x, r.y, r.w, 3);
        ctx.fillStyle = C.woodDark;
        for (let i = 1; i < 6; i++) ctx.fillRect(r.x + i * 40, r.y, 2, r.h);
        continue;
      }
      // Ramp steps: wooden planks.
      ctx.fillStyle = C.wood;
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = C.woodLight;
      ctx.fillRect(r.x, r.y, r.w, 4);
      ctx.fillStyle = C.woodDark;
      ctx.fillRect(r.x, r.y + r.h - 3, r.w, 3);
    }
    // Gap sign and flags so the bridge goal reads at a glance.
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
    ctx.fillText('BUILD A BRIDGE ACROSS THE GAP', 641, 596);
    ctx.fillStyle = C.cream;
    ctx.fillText('BUILD A BRIDGE ACROSS THE GAP', 640, 595);
    for (const fx of [520, 760]) {
      ctx.strokeStyle = C.woodDark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(fx, 660);
      ctx.lineTo(fx, 628);
      ctx.stroke();
      ctx.fillStyle = '#ff7a3c';
      ctx.beginPath();
      ctx.moveTo(fx, 628);
      ctx.lineTo(fx + (fx === 520 ? 18 : -18), 634);
      ctx.lineTo(fx, 640);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawBasket(ctx) {
    const bk = TUMBLE_CONFIG.BASKET;
    const C = TUMBLE_CONFIG.COLORS;
    // Post down to the ground.
    ctx.fillStyle = C.steelDark;
    ctx.fillRect(bk.x + bk.w - 4, bk.y + bk.h, 8, 660 - (bk.y + bk.h));
    ctx.fillStyle = C.steel;
    ctx.fillRect(bk.x + bk.w - 4, bk.y + bk.h, 3, 660 - (bk.y + bk.h));
    // Net: a trapezoid of crossing cords.
    ctx.strokeStyle = 'rgba(245, 239, 226, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bk.x, bk.y);
    ctx.lineTo(bk.x + 14, bk.y + bk.h);
    ctx.lineTo(bk.x + bk.w - 14, bk.y + bk.h);
    ctx.lineTo(bk.x + bk.w, bk.y);
    ctx.closePath();
    ctx.stroke();
    for (let i = 1; i < 5; i++) {
      const t = i / 5;
      ctx.beginPath();
      ctx.moveTo(bk.x + t * bk.w, bk.y);
      ctx.lineTo(bk.x + 14 + t * (bk.w - 28), bk.y + bk.h);
      ctx.stroke();
    }
    for (let i = 1; i < 3; i++) {
      const y = bk.y + (i / 3) * bk.h;
      ctx.beginPath();
      ctx.moveTo(bk.x + 6 + (i / 3) * 10, y);
      ctx.lineTo(bk.x + bk.w - 6 - (i / 3) * 10, y);
      ctx.stroke();
    }
    // Rim.
    ctx.strokeStyle = '#ff7a3c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(bk.x + bk.w / 2, bk.y, bk.w / 2, 8, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = C.cream;
    ctx.fillText('SCORE HERE', bk.x + bk.w / 2, bk.y - 16);
  }

  shadowYBelow(x, y) {
    const cfg = TUMBLE_CONFIG;
    if (x > cfg.GAP.x0 && x < cfg.GAP.x1) return cfg.PIT_Y;
    if (x > cfg.LEDGE.x && x < cfg.LEDGE.x + cfg.LEDGE.w && y < cfg.LEDGE.y) return cfg.LEDGE.y;
    return cfg.GROUND_Y;
  }

  drawShadows(ctx, world) {
    const blobs = [];
    for (const p of world.particles) {
      if (p.dead || p.kind !== 'ball') continue;
      blobs.push({ x: p.x, y: p.y, r: p.r });
    }
    for (const b of world.boxes) {
      const c = twBoxCenter(b);
      blobs.push({ x: c.x, y: c.y, r: 30 });
    }
    for (const w of world.wheels) {
      blobs.push({ x: w.center.x, y: w.center.y, r: w.r });
    }
    for (const s of blobs) {
      const sy = this.shadowYBelow(s.x, s.y);
      const h = sy - s.y;
      if (h < 8) continue;
      const a = Math.max(0.04, Math.min(0.26, 0.26 - h * 0.0006));
      const rx = Math.max(6, s.r * (1 - h / 900));
      ctx.fillStyle = `rgba(20, 8, 26, ${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(s.x, sy + 4, rx, rx * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBodies(ctx, world) {
    const C = TUMBLE_CONFIG.COLORS;
    for (const b of world.boxes) {
      const pts = b.parts;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      if (b.kind === 'target') {
        ctx.fillStyle = C.target;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = C.targetDark;
        ctx.stroke();
        const c = twBoxCenter(b);
        ctx.beginPath();
        ctx.arc(c.x, c.y, 13, 0, Math.PI * 2);
        ctx.strokeStyle = C.targetRing;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = C.targetRing;
        ctx.fill();
      } else if (b.kind === 'steel') {
        ctx.fillStyle = C.steel;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = C.steelDark;
        ctx.stroke();
        ctx.fillStyle = C.steelLight;
        for (const p of pts) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (b.kind === 'wood') {
        // Domino plank: wood with a grain line along its long side.
        ctx.fillStyle = C.wood;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = C.woodDark;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo((pts[0].x + pts[3].x) / 2, (pts[0].y + pts[3].y) / 2);
        ctx.lineTo((pts[1].x + pts[2].x) / 2, (pts[1].y + pts[2].y) / 2);
        ctx.strokeStyle = 'rgba(93, 58, 26, 0.6)';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        // Crate: wood planks with an X brace.
        ctx.fillStyle = C.wood;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = C.woodDark;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        ctx.lineTo(pts[2].x, pts[2].y);
        ctx.moveTo(pts[1].x, pts[1].y);
        ctx.lineTo(pts[3].x, pts[3].y);
        ctx.strokeStyle = 'rgba(93, 58, 26, 0.55)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
        ctx.lineTo((pts[2].x + pts[3].x) / 2, (pts[2].y + pts[3].y) / 2);
        ctx.strokeStyle = 'rgba(93, 58, 26, 0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
    for (const w of world.wheels) {
      const c = w.center;
      ctx.beginPath();
      ctx.moveTo(w.rim[0].x, w.rim[0].y);
      for (let i = 1; i < w.rim.length; i++) ctx.lineTo(w.rim[i].x, w.rim[i].y);
      ctx.closePath();
      ctx.fillStyle = '#3a3f46';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1e2126';
      ctx.stroke();
      ctx.strokeStyle = '#c8ccd2';
      ctx.lineWidth = 2;
      for (const p of w.rim) {
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#c8ccd2';
      ctx.fill();
      ctx.strokeStyle = '#4a5158';
      ctx.lineWidth = 2;
      ctx.stroke();
      // Rotation marker so the spin reads on screen.
      ctx.beginPath();
      ctx.arc(w.rim[0].x, w.rim[0].y, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ff7a3c';
      ctx.fill();
    }
  }

  drawSticks(ctx, world) {
    const C = TUMBLE_CONFIG.COLORS;
    for (const s of world.sticks) {
      if (s.broken) continue;
      const a = s.a;
      const b = s.b;
      if (s.kind === 'rope') {
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2 + 4;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.strokeStyle = C.rope;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(mx, my, b.x, b.y);
        ctx.strokeStyle = C.ropeDark;
        ctx.lineWidth = 1;
        ctx.stroke();
        continue;
      }
      if (s.kind === 'steel') {
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = C.steelDark;
        ctx.lineWidth = 8;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = C.steel;
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(a.x, a.y - 1);
        ctx.lineTo(b.x, b.y - 1);
        ctx.strokeStyle = C.steelLight;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        continue;
      }
      // Wood beam: dark edge, warm body, pale grain line.
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = C.woodDark;
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = C.wood;
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = C.woodLight;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  }

  drawParticles(ctx, world) {
    const C = TUMBLE_CONFIG.COLORS;
    for (const p of world.particles) {
      if (p.dead) continue;
      if (p.kind === 'wheelrim') continue;
      if (p.kind === 'ball') {
        // Motion trail first, then the ball itself.
        if (p.trail) {
          for (let i = 0; i < p.trail.length; i++) {
            const t = p.trail[i];
            ctx.globalAlpha = (i / p.trail.length) * 0.25;
            ctx.fillStyle = C.ball;
            ctx.beginPath();
            ctx.arc(t.x, t.y, p.r * (0.4 + 0.6 * (i / p.trail.length)), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        const g = ctx.createRadialGradient(p.x - p.r * 0.35, p.y - p.r * 0.4, p.r * 0.15, p.x, p.y, p.r);
        g.addColorStop(0, '#ff8a5c');
        g.addColorStop(0.6, C.ball);
        g.addColorStop(1, C.ballDark);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = C.ballDark;
        ctx.stroke();
        continue;
      }
      if (p.kind === 'bomb') {
        const flick = Math.sin(this.time * 22) > 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = C.bomb;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#565b66';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p.x + 4, p.y - p.r + 2);
        ctx.quadraticCurveTo(p.x + 12, p.y - p.r - 6, p.x + 16, p.y - p.r - 2);
        ctx.strokeStyle = '#c8a06a';
        ctx.lineWidth = 2;
        ctx.stroke();
        if (flick) {
          ctx.beginPath();
          ctx.arc(p.x + 16, p.y - p.r - 2, 4, 0, Math.PI * 2);
          ctx.fillStyle = '#ffd76a';
          ctx.fill();
        }
        continue;
      }
      if (p.kind === 'wheel') {
        continue; // Hub is drawn with the wheel body.
      }
      if (p.kind === 'rope') {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = C.ropeDark;
        ctx.fill();
        continue;
      }
      // Wood joint (beam end, or a bolt on a box corner).
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.inBox ? 4.5 : 7, 0, Math.PI * 2);
      ctx.fillStyle = p.inBox ? C.woodDark : C.wood;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.woodDark;
      ctx.stroke();
      if (p.fixed) {
        // Pinned joints get a steel nail cross.
        ctx.beginPath();
        ctx.moveTo(p.x - 5, p.y);
        ctx.lineTo(p.x + 5, p.y);
        ctx.moveTo(p.x, p.y - 5);
        ctx.lineTo(p.x, p.y + 5);
        ctx.strokeStyle = '#e8ecf0';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }

  drawPreview(ctx, preview) {
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(preview.x1, preview.y1);
    ctx.lineTo(preview.x2, preview.y2);
    ctx.strokeStyle = 'rgba(245, 232, 200, 0.9)';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.setLineDash([]);
    for (const pt of [
      [preview.x1, preview.y1],
      [preview.x2, preview.y2],
    ]) {
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], 8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 232, 200, 0.9)';
      ctx.fill();
    }
    ctx.restore();
  }
}
