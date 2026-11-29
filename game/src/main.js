// Tumbleworks main loop: input (mouse + keyboard), the fixed-step update,
// HUD and challenge panel wiring, and boot. The game runs from plain
// classic scripts loaded in order by index.html; nothing here is a module.

class TwGame {
  constructor() {
    this.canvas = document.getElementById('game');
    this.renderer = new TwRenderer(this.canvas);
    this.world = new TwWorld(TUMBLE_CONFIG);
    this.effects = new TwEffects();
    this.sfx = new TwSfx();
    this.challenges = new TwChallenges(this.world);
    this.tool = 'beam';
    this.paused = false;
    this.elapsed = 0;
    this.best = this.loadBest();
    this.frameCount = 0;
    this.acc = 0;
    this.last = performance.now();
    this.drag = null;
    this.ropeParts = null;
    this.preview = null;
    this.mouse = { x: 0, y: 0, down: false };
    this.timedEvents = [];
    this.presetCount = 0;
    this.shotMode = new URLSearchParams(window.location.search).get('shot');

    this.world.onBreak = (x, y) => {
      this.effects.burst(x, y, 8, '#cbb59a', 2);
      this.sfx.snap();
    };
    this.world.onHardHit = (x, y, v) => {
      this.effects.burst(x, y, 3, '#cbb59a', 1.2);
      this.sfx.thud(v);
    };
    this.world.onExplode = (x, y) => {
      this.effects.burst(x, y, 34, '#ffb37a', 6);
      this.effects.burst(x, y, 18, '#5b3a22', 4);
      this.effects.shake(15);
      this.sfx.boom();
    };
    this.challenges.onEvent = (ev) => {
      this.effects.addFloater(ev.x, ev.y, ev.text, '#ffd76a');
      this.sfx.chime();
      this.updateChallengePanel();
      if (ev.points >= 300) this.effects.shake(6);
    };

    this.buildToolbar();
    this.bindInput();
    this.buildDefaultOrShot();
    this.updateChallengePanel();
    this.updateHud();
    const loop = (t) => {
      this.frame(t);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // -- scenes ---------------------------------------------------------------

  clearWorld() {
    this.world = new TwWorld(TUMBLE_CONFIG);
    this.world.onBreak = (x, y) => {
      this.effects.burst(x, y, 8, '#cbb59a', 2);
      this.sfx.snap();
    };
    this.world.onHardHit = (x, y, v) => {
      this.effects.burst(x, y, 3, '#cbb59a', 1.2);
      this.sfx.thud(v);
    };
    this.world.onExplode = (x, y) => {
      this.effects.burst(x, y, 34, '#ffb37a', 6);
      this.effects.burst(x, y, 18, '#5b3a22', 4);
      this.effects.shake(15);
      this.sfx.boom();
    };
    this.challenges.world = this.world;
    this.challenges.reset();
    this.effects.dust = [];
    this.effects.floaters = [];
    this.frameCount = 0;
    this.acc = 0;
    this.timedEvents = [];
    this.preview = null;
    this.drag = null;
    this.ropeParts = null;
  }

  buildDefaultScene() {
    const w = this.world;
    twBuildTower(w, 300, 660);
    twBuildDominoes(w, 360, 660, 4);
    twMakeBox(w, 170, 632, 56, 56, 0.08, 'crate');
    twMakeBox(w, 240, 632, 56, 56, -0.05, 'crate');
    twBuildCar(w, 900, 660);
    twPlaceTargets(this, [988, 1050, 1112]);
    twWreckingBall(w, 640, 30, 240);
    twMakeBall(w, 120, 620, 17);
  }

  buildDefaultOrShot() {
    if (this.shotMode) {
      twApplyShot(this, this.shotMode);
    } else {
      this.buildDefaultScene();
    }
  }

  resetScene() {
    this.clearWorld();
    this.elapsed = 0;
    this.buildDefaultOrShot();
    this.updateChallengePanel();
    this.showToast('Scene rebuilt');
  }

  clearAll() {
    this.clearWorld();
    this.elapsed = 0;
    this.challenges.score = 0;
    this.updateChallengePanel();
    this.showToast('World cleared');
  }

  schedule(atFrame, fn) {
    this.timedEvents.push({ at: atFrame, fn, done: false });
  }

  // -- tools ----------------------------------------------------------------

  setTool(id) {
    this.tool = id;
    this.preview = null;
    this.drag = null;
    this.ropeParts = null;
    if (this.world) this.world.grab = null;
    document.querySelectorAll('#tools .tool-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === id);
    });
    const hint = document.getElementById('tool-hint');
    const def = TW_TOOL_LIST.find((t) => t.id === id);
    if (hint && def) hint.textContent = def.hint;
  }

  placePreset(id) {
    this.presetCount++;
    twPlacePreset(this.world, id, this.presetCount);
    this.sfx.place();
    const def = TW_PRESET_LIST.find((p) => p.id === id);
    this.showToast((def ? def.label : id) + ' built!');
  }

  // -- input ----------------------------------------------------------------

  toWorld(e) {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (TUMBLE_CONFIG.WORLD_W / r.width),
      y: (e.clientY - r.top) * (TUMBLE_CONFIG.WORLD_H / r.height),
    };
  }

  bindInput() {
    this.canvas.addEventListener('mousedown', (e) => {
      this.sfx.ensure();
      const p = this.toWorld(e);
      this.mouse.down = true;
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.onPress(p.x, p.y);
    });
    this.canvas.addEventListener('mousemove', (e) => {
      const p = this.toWorld(e);
      this.mouse.x = p.x;
      this.mouse.y = p.y;
      this.onMove(p.x, p.y);
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
      this.onRelease();
    });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        this.togglePause();
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        this.resetScene();
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        this.clearAll();
        return;
      }
      const def = TW_TOOL_LIST.find((t) => t.key === e.key);
      if (def) {
        this.sfx.ensure();
        this.setTool(def.id);
        this.sfx.click();
      }
    });
    document.getElementById('btn-pause').addEventListener('click', () => this.togglePause());
    document.getElementById('btn-reset').addEventListener('click', () => this.resetScene());
    document.getElementById('btn-clear').addEventListener('click', () => this.clearAll());
    document.getElementById('btn-sound').addEventListener('click', (e) => {
      this.sfx.enabled = !this.sfx.enabled;
      e.target.textContent = this.sfx.enabled ? 'Sound: On' : 'Sound: Off';
    });
  }

  onPress(x, y) {
    const w = this.world;
    switch (this.tool) {
      case 'beam':
        this.drag = { kind: 'beam', x0: x, y0: y };
        this.preview = { x1: x, y1: y, x2: x, y2: y };
        break;
      case 'box':
        twMakeBox(w, x, y, 56, 56, (Math.random() - 0.5) * 0.12, 'crate');
        this.sfx.place();
        break;
      case 'ball':
        twMakeBall(w, x, y, 17);
        this.sfx.place();
        break;
      case 'wheel':
        twMakeWheel(w, x, y, 30, true);
        this.sfx.place();
        break;
      case 'rope': {
        const p0 = w.addParticle(new TwParticle(x, y, 4, 1, 'rope'));
        twPinParticle(p0, true);
        this.ropeParts = [p0];
        this.drag = { kind: 'rope', lastX: x, lastY: y };
        break;
      }
      case 'pin': {
        const p = w.nearestParticle(x, y, 26);
        if (p) {
          twPinParticle(p, !p.fixed);
          this.sfx.click();
          this.effects.addFloater(p.x, p.y - 18, p.fixed ? 'PINNED' : 'FREE', '#f5e8c8');
        }
        break;
      }
      case 'bomb': {
        const b = twMakeBomb(w, x, y);
        b.fuse = 30;
        this.sfx.place();
        break;
      }
      case 'grab': {
        const p = w.nearestParticle(x, y, 44);
        if (p && !p.fixed) w.grab = { p, x, y };
        break;
      }
      case 'eraser':
        if (w.eraseAt(x, y, 28) > 0) {
          this.effects.burst(x, y, 6, '#cbb59a', 1.5);
          this.sfx.snap();
        }
        this.drag = { kind: 'eraser' };
        break;
      default:
        break;
    }
  }

  onMove(x, y) {
    const w = this.world;
    if (w.grab) {
      w.grab.x = x;
      w.grab.y = y;
    }
    if (!this.drag) return;
    if (this.drag.kind === 'beam') {
      this.preview = { x1: this.drag.x0, y1: this.drag.y0, x2: x, y2: y };
    } else if (this.drag.kind === 'rope' && this.ropeParts) {
      const dx = x - this.drag.lastX;
      const dy = y - this.drag.lastY;
      if (dx * dx + dy * dy > 18 * 18) {
        const p = w.addParticle(new TwParticle(x, y, 4, 1, 'rope'));
        const last = this.ropeParts[this.ropeParts.length - 1];
        w.addStick(new TwStick(last, p, 'rope', 0.95, 0.6));
        this.ropeParts.push(p);
        this.drag.lastX = x;
        this.drag.lastY = y;
      }
    } else if (this.drag.kind === 'eraser' && this.mouse.down) {
      if (w.eraseAt(x, y, 28) > 0) this.effects.burst(x, y, 4, '#cbb59a', 1.2);
    }
  }

  onRelease() {
    if (this.drag && this.drag.kind === 'beam' && this.preview) {
      const len = Math.hypot(this.preview.x2 - this.preview.x1, this.preview.y2 - this.preview.y1);
      if (len >= 24) {
        twMakeBeam(this.world, this.preview.x1, this.preview.y1, this.preview.x2, this.preview.y2);
        this.sfx.place();
      }
    }
    this.drag = null;
    this.ropeParts = null;
    if (this.tool === 'beam' && !this.shotMode) this.preview = null;
    if (this.world) this.world.grab = null;
  }

  togglePause() {
    this.paused = !this.paused;
    document.getElementById('btn-pause').textContent = this.paused ? 'Resume' : 'Pause';
  }

  // -- loop -----------------------------------------------------------------

  frame(t) {
    let dt = (t - this.last) / 1000;
    this.last = t;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    if (!this.paused) {
      this.acc += dt;
      let n = 0;
      while (this.acc >= 1 / 60 && n < 4) {
        this.step(1 / 60);
        this.acc -= 1 / 60;
        n++;
      }
      if (n === 4) this.acc = 0;
    }
    this.renderer.draw({
      world: this.world,
      effects: this.effects,
      preview: this.preview,
      paused: this.paused,
    });
    this.updateHud();
  }

  step(dt) {
    this.frameCount++;
    for (const ev of this.timedEvents) {
      if (!ev.done && this.frameCount >= ev.at) {
        ev.done = true;
        ev.fn();
      }
    }
    // Cars patrol their platform: they turn around at the walls and at
    // the gap edges, but a car rolling on the bridge deck (wheels above
    // the ground) is allowed to cross.
    for (const car of this.world.cars) {
      const c = twBoxCenter(car.chassis);
      const wheelY = (car.wheels[0].center.y + car.wheels[1].center.y) / 2;
      const onGround = wheelY > 630;
      if (car.dir > 0) {
        if (c.x > 1190) this.setCarDir(car, -1);
        else if (onGround && c.x > 460 && c.x < 520) this.setCarDir(car, -1);
      } else {
        if (c.x < 90) this.setCarDir(car, 1);
        else if (onGround && c.x < 820 && c.x > 760) this.setCarDir(car, 1);
      }
    }
    this.world.step();
    this.challenges.update(dt);
    this.effects.update(dt);
    // Motion trails for balls.
    for (const p of this.world.particles) {
      if (p.trail) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 10) p.trail.shift();
      }
    }
    this.elapsed += dt;
  }

  setCarDir(car, dir) {
    car.dir = dir;
    for (const w of car.wheels) if (w.motor) w.motor.dir = dir;
  }

  // -- UI -------------------------------------------------------------------

  buildToolbar() {
    const toolsEl = document.getElementById('tools');
    for (const t of TW_TOOL_LIST) {
      const b = document.createElement('button');
      b.className = 'tool-btn';
      b.dataset.tool = t.id;
      b.title = t.hint + '  (key ' + t.key + ')';
      b.innerHTML = '<span class="k">' + t.key + '</span>' + t.label;
      b.addEventListener('click', () => {
        this.sfx.ensure();
        this.setTool(t.id);
        this.sfx.click();
      });
      toolsEl.appendChild(b);
    }
    const presetsEl = document.getElementById('presets');
    for (const p of TW_PRESET_LIST) {
      const b = document.createElement('button');
      b.className = 'preset-btn';
      b.textContent = p.label;
      b.addEventListener('click', () => {
        this.sfx.ensure();
        this.placePreset(p.id);
      });
      presetsEl.appendChild(b);
    }
    this.setTool('beam');
  }

  updateHud() {
    document.getElementById('hud-score').textContent = String(this.challenges.score);
    const best = Math.max(this.best, this.challenges.score);
    document.getElementById('hud-best').textContent = String(best);
    if (this.challenges.score > this.best) {
      this.best = this.challenges.score;
      this.saveBest();
    }
    const m = Math.floor(this.elapsed / 60);
    const s = Math.floor(this.elapsed % 60);
    document.getElementById('hud-time').textContent = m + ':' + String(s).padStart(2, '0');
    const bridgeBar = document.getElementById('bridge-prog');
    if (bridgeBar) bridgeBar.style.width = Math.min(100, (this.challenges.bridgeTimer / 5) * 100) + '%';
  }

  updateChallengePanel() {
    const set = (id, done) => {
      const el = document.getElementById(id);
      if (el) el.classList.toggle('done', done);
    };
    set('ch-bridge', this.challenges.done.bridge);
    set('ch-knock', this.challenges.done.knock);
    set('ch-goal', this.challenges.done.goal);
  }

  showToast(text) {
    const el = document.getElementById('toast');
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 1600);
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem('tumbleworks-best') || 0) || 0;
    } catch (e) {
      return 0;
    }
  }

  saveBest() {
    try {
      window.localStorage.setItem('tumbleworks-best', String(this.best));
    } catch (e) {
      // Best score is decoration; never break the game for it.
    }
  }
}

// Boot: the scripts above have already run, so the DOM is ready.
new TwGame();
