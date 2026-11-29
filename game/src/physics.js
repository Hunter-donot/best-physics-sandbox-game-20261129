// Verlet physics engine for Tumbleworks, written from scratch.
// Particles are points with a current and a previous position; sticks hold
// them at a rest length and snap past a strain limit; circles collide with
// static rectangles, with each other, and with the world bounds.

function twClamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

class TwParticle {
  constructor(x, y, r, invMass, kind) {
    this.x = x;
    this.y = y;
    this.px = x;
    this.py = y;
    this.r = r;
    this.invMass = invMass;
    this.savedInvMass = invMass;
    this.kind = kind;
    this.fixed = false;
    this.dead = false;
    this.inBox = false;
    this.trail = null;
    this.fuse = 0;
    this.id = TwParticle.nextId++;
  }
  get vx() {
    return this.x - this.px;
  }
  get vy() {
    return this.y - this.py;
  }
  setVelocity(vx, vy) {
    this.px = this.x - vx;
    this.py = this.y - vy;
  }
  addVelocity(vx, vy) {
    this.px -= vx;
    this.py -= vy;
  }
}
TwParticle.nextId = 1;

class TwStick {
  constructor(a, b, kind, stiff, breakStrain) {
    this.a = a;
    this.b = b;
    this.kind = kind;
    this.rest = Math.hypot(b.x - a.x, b.y - a.y) || 0.001;
    this.stiff = stiff;
    this.breakStrain = breakStrain;
    this.broken = false;
  }
}

// Pin a particle in place (or release it). A pinned particle keeps its
// inverse mass saved so unpinning restores its weight.
function twPinParticle(p, fixed) {
  if (fixed) {
    p.savedInvMass = p.invMass;
    p.invMass = 0;
    p.fixed = true;
  } else {
    p.invMass = p.savedInvMass;
    p.fixed = false;
  }
}

// Push a circle out of a static rectangle and bounce / rub its velocity.
// The positional push is velocity-neutral (previous position moves with
// it), so resting contacts do not inject energy; the bounce comes from an
// explicit impulse on the pre-push velocity. A centre that ends up inside
// the rectangle is pushed out through its nearest face, so a fast body
// can never tunnel through a platform and get stuck underneath it.
function twCollideCircleRect(p, r, restitution, friction) {
  const cx = twClamp(p.x, r.x, r.x + r.w);
  const cy = twClamp(p.y, r.y, r.y + r.h);
  const dx = p.x - cx;
  const dy = p.y - cy;
  const d2 = dx * dx + dy * dy;
  let nx = 0;
  let ny = -1;
  let pushX = 0;
  let pushY = 0;
  if (d2 >= p.r * p.r) {
    // No touch, unless the centre is inside the rectangle.
    if (d2 > 1e-6) return false;
    const toLeft = p.x - r.x;
    const toRight = r.x + r.w - p.x;
    const toTop = p.y - r.y;
    const toBottom = r.y + r.h - p.y;
    const m = Math.min(toLeft, toRight, toTop, toBottom);
    if (m === toTop) {
      nx = 0;
      ny = -1;
      pushY = r.y - p.r - p.y;
    } else if (m === toBottom) {
      nx = 0;
      ny = 1;
      pushY = r.y + r.h + p.r - p.y;
    } else if (m === toLeft) {
      nx = -1;
      ny = 0;
      pushX = r.x - p.r - p.x;
    } else {
      nx = 1;
      ny = 0;
      pushX = r.x + r.w + p.r - p.x;
    }
  } else if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    nx = dx / d;
    ny = dy / d;
    pushX = nx * (p.r - d);
    pushY = ny * (p.r - d);
  } else {
    // Centre exactly on the rectangle's edge: lift it out through the top.
    pushY = r.y - p.r - p.y;
  }
  const vx = p.x - p.px;
  const vy = p.y - p.py;
  p.x += pushX;
  p.y += pushY;
  p.px += pushX;
  p.py += pushY;
  const vn = vx * nx + vy * ny;
  if (vn < 0) {
    let nvx = vx - (1 + restitution) * vn * nx;
    let nvy = vy - (1 + restitution) * vn * ny;
    const tx = -ny;
    const ty = nx;
    const vt = nvx * tx + nvy * ty;
    nvx -= vt * friction * tx;
    nvy -= vt * friction * ty;
    p.px = p.x - nvx;
    p.py = p.y - nvy;
  }
  return true;
}

class TwWorld {
  constructor(cfg) {
    this.cfg = cfg;
    this.particles = [];
    this.sticks = [];
    this.boxes = [];
    this.wheels = [];
    this.cars = [];
    this.motors = [];
    this.bombs = [];
    this.platforms = cfg.PLATFORMS.map((r) => ({ x: r.x, y: r.y, w: r.w, h: r.h, kind: r.kind }));
    this.bridgeDeck = null;
    this.gravity = cfg.GRAVITY;
    this.damping = cfg.DAMPING;
    this.iterations = cfg.ITERATIONS;
    this.time = 0;
    this.grab = null;
    this.onBreak = null;
    this.onHardHit = null;
    this.onExplode = null;
  }

  addParticle(p) {
    this.particles.push(p);
    return p;
  }
  addStick(s) {
    this.sticks.push(s);
    return s;
  }

  nearestParticle(x, y, maxDist) {
    let best = null;
    let bestD = maxDist * maxDist;
    for (const p of this.particles) {
      if (p.dead) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD) {
        bestD = d2;
        best = p;
      }
    }
    return best;
  }

  eraseAt(x, y, radius) {
    let removed = 0;
    for (const p of this.particles) {
      if (p.dead || p.fixed) continue;
      const dx = p.x - x;
      const dy = p.y - y;
      if (dx * dx + dy * dy < radius * radius) {
        p.dead = true;
        removed++;
      }
    }
    return removed;
  }

  explode(p) {
    const R = 200;
    const power = 17;
    for (const q of this.particles) {
      if (q.dead || q === p || q.fixed) continue;
      const dx = q.x - p.x;
      const dy = q.y - p.y;
      const d = Math.hypot(dx, dy);
      if (d < R && d > 0.01) {
        const f = (1 - d / R) * power;
        q.addVelocity((dx / d) * f, (dy / d) * f);
      }
    }
    p.dead = true;
    if (this.onExplode) this.onExplode(p.x, p.y);
  }

  solveStick(s) {
    const a = s.a;
    const b = s.b;
    if (a.dead || b.dead) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 0.0001;
    const strain = (d - s.rest) / s.rest;
    if (Math.abs(strain) > s.breakStrain) {
      s.broken = true;
      if (this.onBreak) this.onBreak((a.x + b.x) / 2, (a.y + b.y) / 2, s.kind);
      return;
    }
    const ia = a.invMass;
    const ib = b.invMass;
    const sum = ia + ib;
    if (sum === 0) return;
    const off = ((d - s.rest) / d) * s.stiff;
    a.x += dx * off * (ia / sum);
    a.y += dy * off * (ia / sum);
    b.x -= dx * off * (ib / sum);
    b.y -= dy * off * (ib / sum);
  }

  collideAll() {
    const W = this.cfg.WORLD_W;
    const H = this.cfg.WORLD_H;
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.dead) continue;
      if (!a.fixed) {
        if (a.x < a.r) {
          const push = a.r - a.x;
          a.x += push;
          a.px += push;
          if (a.vx < 0) a.px = a.x + a.vx * 0.3;
        } else if (a.x > W - a.r) {
          const push = W - a.r - a.x;
          a.x += push;
          a.px += push;
          if (a.vx > 0) a.px = a.x + a.vx * 0.3;
        }
        if (a.y < a.r) {
          const push = a.r - a.y;
          a.y += push;
          a.py += push;
          if (a.vy < 0) a.py = a.y + a.vy * 0.3;
        }
        if (a.y > H + 80) {
          a.dead = true;
          continue;
        }
        const rest = a.kind === 'ball' ? 0.55 : 0.12;
        const fric = a.kind === 'ball' ? 0.05 : 0.12;
        for (const r of this.platforms) twCollideCircleRect(a, r, rest, fric);
      }
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.dead) continue;
        const ia = a.invMass;
        const ib = b.invMass;
        const sum = ia + ib;
        if (sum === 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const min = a.r + b.r;
        const d2 = dx * dx + dy * dy;
        if (d2 >= min * min) continue;
        let nx;
        let ny;
        let d;
        if (d2 > 0.25) {
          d = Math.sqrt(d2);
          nx = dx / d;
          ny = dy / d;
        } else {
          // Nearly coincident (stacked box corners): separate vertically,
          // never along a floating-point accident. The sign is chosen so
          // the push always separates, never attracts.
          d = 0;
          nx = 0;
          ny = a.y < b.y ? 1 : -1;
        }
        const overlap = min - d;
        // Velocity-neutral separation: previous positions move with the
        // push, so resting contacts inject no energy.
        const ax = nx * overlap * (ia / sum);
        const ay = ny * overlap * (ia / sum);
        const bx = nx * overlap * (ib / sum);
        const by = ny * overlap * (ib / sum);
        a.x -= ax;
        a.px -= ax;
        a.y -= ay;
        a.py -= ay;
        b.x += bx;
        b.px += bx;
        b.y += by;
        b.py += by;
        // Then remove any approaching velocity with a small bounce.
        const vn = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (vn > 0) {
          const jimp = (-(1 + 0.2) * vn) / sum;
          a.px -= jimp * ia * nx;
          a.py -= jimp * ia * ny;
          b.px += jimp * ib * nx;
          b.py += jimp * ib * ny;
        }
        if (vn > 5 && this.onHardHit) this.onHardHit((a.x + b.x) / 2, (a.y + b.y) / 2, vn);
      }
    }
  }

  step() {
    this.time++;
    // Wheel motors: spin the rim tangentially, but only up to a top speed,
    // so a wheel never spins itself apart.
    for (const m of this.motors) {
      const c = m.center;
      if (c.dead) continue;
      for (const p of m.rim) {
        if (p.dead) continue;
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const len = Math.hypot(dx, dy) || 1;
        const tx = (-dy / len) * m.dir;
        const ty = (dx / len) * m.dir;
        const vt = p.vx * tx + p.vy * ty;
        if (vt < 5.5) {
          p.px -= tx * m.power;
          p.py -= ty * m.power;
        }
      }
    }
    // Verlet integration.
    for (const p of this.particles) {
      if (p.dead || p.fixed) continue;
      const vx = (p.x - p.px) * this.damping;
      const vy = (p.y - p.py) * this.damping;
      p.px = p.x;
      p.py = p.y;
      p.x += vx;
      p.y += vy + this.gravity;
    }
    // Bomb fuses.
    for (const b of this.bombs) {
      if (b.dead) continue;
      b.fuse--;
      if (b.fuse <= 0) this.explode(b);
    }
    // Constraint passes: sticks, the grab spring, then collisions.
    for (let it = 0; it < this.iterations; it++) {
      for (const s of this.sticks) {
        if (!s.broken) this.solveStick(s);
      }
      if (this.grab && this.grab.p && !this.grab.p.dead) {
        const p = this.grab.p;
        p.x += (this.grab.x - p.x) * 0.35;
        p.y += (this.grab.y - p.y) * 0.35;
      }
      this.collideAll();
    }
    // Periodic tidy-up of broken sticks and dead bodies.
    if (this.time % 30 === 0 || this.particles.some((p) => p.dead)) {
      this.particles = this.particles.filter((p) => !p.dead);
      this.sticks = this.sticks.filter((s) => !s.broken && !s.a.dead && !s.b.dead);
      this.boxes = this.boxes.filter((b) => b.parts.every((p) => !p.dead));
      this.wheels = this.wheels.filter((w) => !w.center.dead);
      this.cars = this.cars.filter((c) => c.chassis.parts.every((p) => !p.dead));
      this.motors = this.motors.filter((m) => !m.center.dead);
      this.bombs = this.bombs.filter((b) => !b.dead);
    }
  }
}
