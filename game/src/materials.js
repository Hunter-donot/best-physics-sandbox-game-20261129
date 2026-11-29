// Material factories: every buildable body is particles plus sticks.
// A beam is two joints and one stick; a box is four corners with edge and
// diagonal sticks; a ball is one heavy particle; a wheel is a hub, a rim
// ring and spokes, optionally motorised; a rope is a loose chain.

function twBoxCenter(box) {
  let x = 0;
  let y = 0;
  for (const p of box.parts) {
    x += p.x;
    y += p.y;
  }
  return { x: x / box.parts.length, y: y / box.parts.length };
}

function twBoxSpeed(box) {
  let s = 0;
  for (const p of box.parts) s += Math.hypot(p.vx, p.vy);
  return s / box.parts.length;
}

function twMakeBeam(world, x1, y1, x2, y2) {
  const a = world.addParticle(new TwParticle(x1, y1, 7, 1, 'wood'));
  const b = world.addParticle(new TwParticle(x2, y2, 7, 1, 'wood'));
  const stick = world.addStick(new TwStick(a, b, 'wood', 1, 0.1));
  return { parts: [a, b], sticks: [stick] };
}

function twMakeBox(world, cx, cy, w, h, angle, kind) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const offs = [
    [-w / 2, -h / 2],
    [w / 2, -h / 2],
    [w / 2, h / 2],
    [-w / 2, h / 2],
  ];
  const parts = offs.map(([dx, dy]) => {
    const p = world.addParticle(
      new TwParticle(cx + dx * c - dy * s, cy + dx * s + dy * c, 6, 0.9, 'wood'),
    );
    p.inBox = true;
    return p;
  });
  const stickKind = kind === 'steel' ? 'steel' : 'wood';
  const breakStrain = kind === 'target' ? 0.16 : 0.2;
  const sticks = [];
  const edge = (i, j) => sticks.push(world.addStick(new TwStick(parts[i], parts[j], stickKind, 1, breakStrain)));
  edge(0, 1);
  edge(1, 2);
  edge(2, 3);
  edge(3, 0);
  edge(0, 2);
  edge(1, 3);
  const box = { parts, sticks, kind, cx0: cx, cy0: cy };
  world.boxes.push(box);
  return box;
}

function twMakeBall(world, x, y, r) {
  const p = new TwParticle(x, y, r, 0.35, 'ball');
  p.trail = [];
  world.addParticle(p);
  return p;
}

function twMakeWheel(world, x, y, r, motor) {
  const center = world.addParticle(new TwParticle(x, y, 7, 0.6, 'wheel'));
  const rim = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rim.push(world.addParticle(new TwParticle(x + Math.cos(a) * r, y + Math.sin(a) * r, 6, 1, 'wheelrim')));
  }
  const sticks = [];
  for (let i = 0; i < 8; i++) {
    // Spokes and rim are structural: they must survive a wheel rolling
    // on the ground, where contact squashes them by a particle radius.
    sticks.push(world.addStick(new TwStick(center, rim[i], 'steel', 1, 0.5)));
    sticks.push(world.addStick(new TwStick(rim[i], rim[(i + 1) % 8], 'steel', 0.9, 0.35)));
  }
  let motorRef = null;
  if (motor) {
    motorRef = { center, rim, dir: 1, power: 0.12 };
    world.motors.push(motorRef);
  }
  const wheel = { center, rim, r, sticks, motor: motorRef };
  world.wheels.push(wheel);
  return wheel;
}

function twMakeRope(world, points, pinFirst) {
  const parts = points.map((pt) => world.addParticle(new TwParticle(pt.x, pt.y, 4, 1, 'rope')));
  if (pinFirst && parts.length > 0) twPinParticle(parts[0], true);
  const sticks = [];
  for (let i = 0; i < parts.length - 1; i++) {
    sticks.push(world.addStick(new TwStick(parts[i], parts[i + 1], 'rope', 0.95, 0.6)));
  }
  return { parts, sticks };
}

function twMakeBomb(world, x, y) {
  const p = new TwParticle(x, y, 12, 0.8, 'bomb');
  p.fuse = 30;
  world.addParticle(p);
  world.bombs.push(p);
  return p;
}

// A wrecking ball: a pinned rope with a heavy ball swinging at its end.
function twWreckingBall(world, x, y, len) {
  const n = 7;
  const points = [];
  for (let i = 0; i < n; i++) points.push({ x, y: y + (len / n) * i });
  const rope = twMakeRope(world, points, true);
  const ball = twMakeBall(world, x, y + len, 22);
  const link = world.addStick(new TwStick(rope.parts[n - 1], ball, 'rope', 1, 0.6));
  ball.setVelocity(4.5, 0);
  return { rope, ball, link };
}
