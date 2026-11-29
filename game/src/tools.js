// Toolbar tools and one-click presets. Tools only describe what a click
// or drag does; the mouse handling lives in main.js. Presets are whole
// structures built from the material factories in materials.js.

const TW_TOOL_LIST = [
  { id: 'beam', key: '1', label: 'Beam', hint: 'Drag to place a wooden beam' },
  { id: 'box', key: '2', label: 'Box', hint: 'Click to drop a crate' },
  { id: 'ball', key: '3', label: 'Ball', hint: 'Click to drop a heavy ball' },
  { id: 'wheel', key: '4', label: 'Wheel', hint: 'Click to drop a motor wheel' },
  { id: 'rope', key: '5', label: 'Rope', hint: 'Drag to hang a rope' },
  { id: 'pin', key: '6', label: 'Pin', hint: 'Click a joint to pin or unpin it' },
  { id: 'bomb', key: '7', label: 'Bomb', hint: 'Click to plant a bomb' },
  { id: 'grab', key: '8', label: 'Grab', hint: 'Drag bodies around' },
  { id: 'eraser', key: '9', label: 'Eraser', hint: 'Click or drag to delete parts' },
];

const TW_PRESET_LIST = [
  { id: 'tower', label: 'Tower' },
  { id: 'bridge', label: 'Bridge' },
  { id: 'car', label: 'Car' },
  { id: 'dominoes', label: 'Dominoes' },
  { id: 'catapult', label: 'Catapult' },
];

// A tower is a lattice mast, not a stack of boxes: two legs of joints
// joined by horizontal beams and an X-brace on every level, so the whole
// tower is one rigid truss that stands on its own. Boxes stacked
// corner-to-corner cannot hold each other in this engine, so a tower
// built that way only ever collapses.
function twBuildTower(world, x, groundY, levels = 4) {
  const half = 32;
  const h = 56;
  const pts = [];
  for (let i = 0; i <= levels; i++) {
    pts.push([
      world.addParticle(new TwParticle(x - half, groundY - i * h, 7, 1, 'wood')),
      world.addParticle(new TwParticle(x + half, groundY - i * h, 7, 1, 'wood')),
    ]);
  }
  const sticks = [];
  for (let i = 0; i < levels; i++) {
    sticks.push(world.addStick(new TwStick(pts[i][0], pts[i + 1][0], 'wood', 1, 0.12)));
    sticks.push(world.addStick(new TwStick(pts[i][1], pts[i + 1][1], 'wood', 1, 0.12)));
    sticks.push(world.addStick(new TwStick(pts[i][0], pts[i][1], 'wood', 1, 0.12)));
    sticks.push(world.addStick(new TwStick(pts[i][0], pts[i + 1][1], 'wood', 1, 0.12)));
    sticks.push(world.addStick(new TwStick(pts[i][1], pts[i + 1][0], 'wood', 1, 0.12)));
  }
  sticks.push(world.addStick(new TwStick(pts[levels][0], pts[levels][1], 'wood', 1, 0.12)));
  return { parts: pts, sticks };
}

// Three pinned beams spanning the gap, with a brace beam on top, plus a
// plank deck the crates can rest on. The deck is a static platform: beams
// alone have no surface for a crate to sit on, the deck is the road.
function twBuildBridge(world) {
  const y = 640;
  const xs = [520, 600, 680, 760];
  const pts = xs.map((x) => world.addParticle(new TwParticle(x, y, 7, 1, 'wood')));
  twPinParticle(pts[0], true);
  twPinParticle(pts[3], true);
  const sticks = [];
  for (let i = 0; i < 3; i++) sticks.push(world.addStick(new TwStick(pts[i], pts[i + 1], 'wood', 1, 0.15)));
  const braceA = world.addParticle(new TwParticle(560, 612, 7, 1, 'wood'));
  const braceB = world.addParticle(new TwParticle(720, 612, 7, 1, 'wood'));
  sticks.push(world.addStick(new TwStick(braceA, pts[1], 'wood', 1, 0.15)));
  sticks.push(world.addStick(new TwStick(braceB, pts[2], 'wood', 1, 0.15)));
  sticks.push(world.addStick(new TwStick(braceA, braceB, 'wood', 1, 0.15)));
  if (!world.bridgeDeck) {
    const deck = { x: 520, y: 640, w: 240, h: 8, kind: 'bridge' };
    world.platforms.push(deck);
    world.bridgeDeck = deck;
  }
  return { parts: pts, sticks };
}

function twBuildCar(world, x, groundY) {
  const chassis = twMakeBox(world, x, groundY - 46, 84, 30, 0, 'steel');
  const w1 = twMakeWheel(world, x - 26, groundY - 20, 20, true);
  const w2 = twMakeWheel(world, x + 26, groundY - 20, 20, true);
  const sticks = [
    world.addStick(new TwStick(chassis.parts[3], w1.center, 'steel', 0.8, 0.3)),
    world.addStick(new TwStick(chassis.parts[2], w2.center, 'steel', 0.8, 0.3)),
  ];
  const car = { chassis, wheels: [w1, w2], sticks, dir: 1 };
  world.cars.push(car);
  return car;
}

function twBuildDominoes(world, x0, groundY, n) {
  const out = [];
  for (let i = 0; i < n; i++) out.push(twMakeBox(world, x0 + i * 46, groundY - 24, 14, 48, 0, 'wood'));
  return out;
}

// A lever arm pinned at a fulcrum, a counterweight ball on the short end
// and an ammo ball resting at the long end. Grab the arm to fire it.
function twBuildCatapult(world, x, groundY) {
  const base = twMakeBox(world, x, groundY - 28, 70, 56, 0, 'wood');
  const fulcrum = world.addParticle(new TwParticle(x, groundY - 90, 7, 1, 'wood'));
  twPinParticle(fulcrum, true);
  const armA = world.addParticle(new TwParticle(x - 80, groundY - 60, 7, 1, 'wood'));
  const armB = world.addParticle(new TwParticle(x + 95, groundY - 130, 7, 1, 'wood'));
  const s1 = world.addStick(new TwStick(armA, fulcrum, 'wood', 1, 0.1));
  const s2 = world.addStick(new TwStick(fulcrum, armB, 'wood', 1, 0.1));
  const weight = twMakeBall(world, x - 80, groundY - 96, 16);
  const link = world.addStick(new TwStick(weight, armA, 'steel', 1, 0.3));
  const ammo = twMakeBall(world, x + 95, groundY - 168, 15);
  return { base, fulcrum, armA, armB, weight, ammo, sticks: [s1, s2, link] };
}

function twPlacePreset(world, id, n) {
  switch (id) {
    case 'tower':
      return twBuildTower(world, 280 + (n % 3) * 100, 660);
    case 'bridge':
      return twBuildBridge(world);
    case 'car':
      return twBuildCar(world, 150 + (n % 4) * 60, 660);
    case 'dominoes':
      return twBuildDominoes(world, 820 + (n % 3) * 20, 660, 8);
    case 'catapult':
      return twBuildCatapult(world, 200 + (n % 3) * 80, 660);
    default:
      return null;
  }
}
