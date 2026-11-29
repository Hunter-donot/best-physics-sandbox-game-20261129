// Screenshot scenes: ?shot=cover | build | collapse | play builds a finished
// scene and lets the physics run, so a headless capture shows the game in
// motion. Every scene is built only from the material factories.

// Targets are 48 wide so three of them fit the 180-wide ledge with a
// gap between them: touching corner particles would shove each other.
function twPlaceTargets(game, xs) {
  for (const x of xs) {
    const box = twMakeBox(game.world, x, 516, 48, 48, 0, 'target');
    game.challenges.addTarget(box);
  }
}

function twApplyShot(game, name) {
  const w = game.world;
  if (name === 'cover') {
    twBuildBridge(w);
    const tower = twBuildTower(w, 300, 660);
    for (const p of tower.parts[4]) p.setVelocity(2.2, -0.8);
    for (const p of tower.parts[3]) p.setVelocity(1.0, 0);
    twBuildCar(w, 900, 660);
    twBuildDominoes(w, 360, 660, 4);
    twPlaceTargets(game, [988, 1050, 1112]);
    twWreckingBall(w, 640, 30, 250);
    twMakeBox(w, 170, 632, 56, 56, 0.08, 'crate');
    twMakeBox(w, 240, 632, 56, 56, -0.05, 'crate');
    game.setTool('beam');
    // A bomb at the tower base, timed to blow while the shot is running.
    game.schedule(30, () => {
      const b = twMakeBomb(w, 300, 618);
      b.fuse = 18;
    });
    game.effects.burst(300, 600, 10, '#cbb59a', 2);
    return;
  }
  if (name === 'build') {
    // Half of a truss tower, still going up: the first two levels stand,
    // the upper levels are not built yet, a rope hangs from the top joint,
    // and the next beam is being dragged in as a ghost preview.
    const tower = twBuildTower(w, 380, 660, 2);
    const ropePts = [];
    for (let i = 0; i < 5; i++) ropePts.push({ x: 418, y: 548 + i * 20 });
    twMakeRope(w, ropePts, true);
    twMakeBall(w, 560, 630, 17);
    twMakeBox(w, 700, 300, 56, 56, 0.3, 'crate');
    twPlaceTargets(game, [988, 1050, 1112]);
    game.setTool('beam');
    game.preview = { x1: 412, y1: 548, x2: 560, y2: 460 };
    return;
  }
  if (name === 'collapse') {
    const tower = twBuildTower(w, 300, 660);
    // The tower is already failing: its base leg and both braces are
    // snapped, so it topples as the bomb goes off.
    tower.sticks[0].broken = true;
    tower.sticks[3].broken = true;
    tower.sticks[4].broken = true;
    for (const p of tower.parts[4]) p.setVelocity(4.5, -1);
    for (const p of tower.parts[3]) p.setVelocity(2, 0);
    // The first four dominoes already lie flat; the rest still stand.
    for (let i = 0; i < 4; i++) {
      twMakeBox(w, 700 + i * 52, 653, 14, 48, -1.35, 'wood');
    }
    for (let i = 4; i < 10; i++) {
      twMakeBox(w, 700 + i * 52, 636, 14, 48, 0, 'wood');
    }
    const ball = twMakeBall(w, 900, 300, 18);
    ball.setVelocity(5, 0);
    twPlaceTargets(game, [988, 1050, 1112]);
    game.setTool('bomb');
    game.schedule(15, () => {
      const b = twMakeBomb(w, 300, 618);
      b.fuse = 16;
    });
    game.effects.burst(300, 640, 14, '#cbb59a', 2.5);
    return;
  }
  if (name === 'play') {
    twBuildBridge(w);
    w.platforms.push({ x: 780, y: 640, w: 120, h: 20, kind: 'ramp' });
    w.platforms.push({ x: 900, y: 620, w: 120, h: 20, kind: 'ramp' });
    w.platforms.push({ x: 1020, y: 600, w: 120, h: 20, kind: 'ramp' });
    const car = twBuildCar(w, 820, 640);
    for (const p of car.chassis.parts) p.setVelocity(2.5, 0);
    // Targets already knocked down on the ground, challenge checked.
    for (const x of [1000, 1070, 1140]) {
      const box = twMakeBox(w, x, 654, 48, 48, -1.4, 'target');
      game.challenges.addTarget(box);
    }
    for (const t of game.challenges.targets) t.down = true;
    game.challenges.done.knock = true;
    game.challenges.score = 350;
    // A ball arcing towards the hoop.
    const ball = twMakeBall(w, 950, 420, 17);
    ball.setVelocity(7, -2);
    twMakeBox(w, 470, 632, 56, 56, 0.06, 'crate');
    game.setTool('grab');
    return;
  }
}
