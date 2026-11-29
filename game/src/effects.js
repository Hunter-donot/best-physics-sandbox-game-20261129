// Feel: dust bursts, screen shake, floating score text, and synth sounds
// made with WebAudio. No audio files: every sound is an oscillator or a
// short burst of filtered noise, and everything is guarded so the game
// still runs where audio is unavailable.

class TwEffects {
  constructor() {
    this.dust = [];
    this.floaters = [];
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
  }

  burst(x, y, n, color, speed) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.7) * speed;
      this.dust.push({
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 0.6,
        life: 0.6 + Math.random() * 0.7,
        maxLife: 1.3,
        size: 2 + Math.random() * 5,
        color: color || '#cbb59a',
      });
    }
    if (this.dust.length > 400) this.dust.splice(0, this.dust.length - 400);
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, life: 1.8, color: color || '#ffd76a' });
  }

  shake(m) {
    this.shakeMag = Math.max(this.shakeMag, m);
  }

  update(dt) {
    for (const d of this.dust) {
      d.x += d.vx;
      d.y += d.vy;
      d.vy += 0.05;
      d.vx *= 0.98;
      d.vy *= 0.98;
      d.life -= dt;
    }
    this.dust = this.dust.filter((d) => d.life > 0);
    for (const f of this.floaters) {
      f.y -= 26 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    this.shakeMag *= Math.exp(-5 * dt);
    if (this.shakeMag < 0.2) this.shakeMag = 0;
    this.shakeX = (Math.random() - 0.5) * this.shakeMag;
    this.shakeY = (Math.random() - 0.5) * this.shakeMag;
  }

  drawDust(ctx) {
    for (const d of this.dust) {
      ctx.globalAlpha = Math.max(0, (d.life / d.maxLife) * 0.75);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx) {
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      ctx.globalAlpha = Math.min(1, f.life);
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20, 10, 30, 0.85)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }
}

class TwSfx {
  constructor() {
    this.ctx = null;
    this.noiseBuf = null;
    this.enabled = true;
    this.lastThud = 0;
    this.lastSnap = 0;
  }

  ensure() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) {
          this.enabled = false;
          return;
        }
        this.ctx = new AC();
        const len = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch (e) {
      this.enabled = false;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch (e) {
      // Audio is decoration; never break the game for it.
    }
  }

  noise(dur, vol, cutoff) {
    if (!this.enabled || !this.ctx || !this.noiseBuf) return;
    try {
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = cutoff;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.ctx.destination);
      src.start(t);
      src.stop(t + dur + 0.02);
    } catch (e) {
      // Audio is decoration; never break the game for it.
    }
  }

  click() {
    this.tone(660, 0.05, 'square', 0.06);
  }
  place() {
    this.tone(220, 0.07, 'triangle', 0.12, 330);
  }
  thud(v) {
    const now = Date.now();
    if (now - this.lastThud < 90) return;
    this.lastThud = now;
    this.noise(0.09, Math.min(0.22, v * 0.03), 320);
  }
  snap() {
    const now = Date.now();
    if (now - this.lastSnap < 120) return;
    this.lastSnap = now;
    this.noise(0.05, 0.14, 1400);
    this.tone(180, 0.06, 'square', 0.05, 90);
  }
  boom() {
    this.tone(95, 0.5, 'sine', 0.45, 34);
    this.noise(0.45, 0.4, 160);
  }
  chime() {
    const notes = [523, 659, 784];
    notes.forEach((f, i) => setTimeout(() => this.tone(f, 0.2, 'sine', 0.14), i * 95));
  }
}
