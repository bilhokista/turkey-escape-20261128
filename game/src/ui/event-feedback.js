// Turns what happens in a run into what the player sees, hears and feels: popups and stage banners
// on the HUD, sound effects, screen flashes, camera shake and the screen-reader status line.
// The rules (escape-run.js) only report events; this is the one place that dresses them up.

/** Build the presenter. deps: { hud, sfx, rig, announce, livesLeft() }. */
export function createEventFeedback({ hud, sfx, rig, announce, livesLeft }) {
  const handlers = {
    popup(e) {
      hud.popup(e.text, e.points, e.tone);
      if (e.tone === 'trick') sfx.play('trick');
    },
    spotted() {
      sfx.play('spotted');
      hud.flash('255,70,20');
      rig.kick(0.25);
      announce('Spotted! The farmer is chasing you.');
    },
    hurt() {
      sfx.play('hurt');
      hud.flash('255,30,20');
      rig.kick(0.8);
      announce(`Hit. ${livesLeft()} feathers left.`);
    },
    'caught-once': () => sfx.play('grabbed'),
    corn: (e) => sfx.play('corn', e.multiplier),
    jump: () => sfx.play('jump'),
    land: () => sfx.play('land'),
    step: (e) => (e.slowed === 'mud' ? sfx.play('splash') : sfx.play('step', e.dashing)),
    hide: () => sfx.play('hide'),
    unhide: () => sfx.play('hide'),
    squawk() {
      sfx.play('squawk');
      hud.popup('BUK-BAWK!', 0, 'info');
    },
    'oven-warn': () => sfx.play('ovenWarn'),
    'oven-blast'() {
      sfx.play('ovenBlast');
      rig.kick(0.15);
    },
    'knife-warn': () => sfx.play('knifeWarn'),
    'knife-launch': () => sfx.play('knifeWhoosh'),
    'knife-throw': () => sfx.play('knifeWhoosh'),
    lunge: () => sfx.play('knifeWhoosh'),
    'knife-thud': () => sfx.play('knifeThud'),
    'throw-warn': () => sfx.play('windup'),
    roll: () => sfx.play('roll'),
    'farmer-state': (e) => { if (e.state === 'CORNERING') sfx.play('windup'); },
    faceplant: () => sfx.play('faceplant'),
    stage(e) {
      hud.showBanner(`STAGE ${e.index + 1}: ${e.name.toUpperCase()}`, e.hint);
      hud.popup('STAGE CLEAR!', e.points, 'good');
      sfx.play('stage');
      announce(`Stage ${e.index + 1}: ${e.name}.`);
    },
    caught() {
      sfx.play('caught');
      hud.flash('120,0,0');
    },
    escaped() {
      sfx.play('escaped');
      hud.flash('255,240,160');
    },
  };

  /** Present one event from the run (unknown types are ignored). */
  return function present(event) {
    const handler = handlers[event.type];
    if (handler) handler(event);
  };
}
