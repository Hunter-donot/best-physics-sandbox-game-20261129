// Challenges: goals beyond free play. Each one watches the live world and
// awards points through onEvent, which main.js turns into floating text,
// sound and a HUD update.

class TwChallenges {
  constructor(world) {
    this.world = world;
    this.score = 0;
    this.done = { bridge: false, knock: false, goal: false };
    this.bridgeTimer = 0;
    this.targets = [];
    this.onEvent = null;
  }

  addTarget(box) {
    this.targets.push({ box, x0: box.cx0, y0: box.cy0, down: false });
  }

  reset() {
    this.score = 0;
    this.done = { bridge: false, knock: false, goal: false };
    this.bridgeTimer = 0;
    this.targets = [];
  }

  award(points, x, y, text) {
    this.score += points;
    if (this.onEvent) this.onEvent({ points, x, y, text });
  }

  update(dt) {
    // 1. Bridge the Gap: hold 3 crates on the bridge for 5 seconds.
    if (!this.done.bridge) {
      let held = 0;
      for (const b of this.world.boxes) {
        if (b.kind !== 'crate') continue;
        const c = twBoxCenter(b);
        if (c.x > 530 && c.x < 750 && c.y < 645 && twBoxSpeed(b) < 2) held++;
      }
      if (held >= 3) {
        this.bridgeTimer += dt;
        if (this.bridgeTimer >= 5) {
          this.done.bridge = true;
          this.award(500, 640, 590, 'BRIDGE HELD! +500');
        }
      } else {
        this.bridgeTimer = 0;
      }
    }
    // 2. Knock 'Em Down: every red target off its ledge.
    for (const t of this.targets) {
      if (t.down) continue;
      const c = twBoxCenter(t.box);
      if (c.y > 600 || Math.abs(c.x - t.x0) > 90) {
        t.down = true;
        this.award(50, c.x, c.y - 40, 'TARGET DOWN +50');
      }
    }
    if (!this.done.knock && this.targets.length > 0 && this.targets.every((t) => t.down)) {
      this.done.knock = true;
      this.award(300, 1050, 470, 'ALL TARGETS DOWN! +300');
    }
    // 3. Score a Goal: drop a ball into the hoop on the right.
    if (!this.done.goal) {
      const bk = TUMBLE_CONFIG.BASKET;
      for (const p of this.world.particles) {
        if (p.dead || p.kind !== 'ball' || p.r < 14) continue;
        if (p.x > bk.x && p.x < bk.x + bk.w && p.y > bk.y && p.y < bk.y + bk.h && p.vy > 0.5) {
          this.done.goal = true;
          this.award(400, p.x, p.y - 40, 'GOAL! +400');
          break;
        }
      }
    }
  }
}
