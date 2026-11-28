// The in-run heads-up display, drawn in HTML over the 3D view: score, combo and best (top left);
// the stage name, the four-stage route strip with Tom's marker and the metres left to freedom (top
// middle); feathers for lives, the farmer's state and his suspicion meter (top right); the dash
// stamina bar, a hide prompt, the control hints, bonus popups, stage banners and screen flashes.
// Popups age in game time, not CSS time, so a staged screenshot is always the same.
import { FREEDOM_Z, STAGES, escapeProgress } from '../world/stages.js';

const FEATHER_SVG = '<svg viewBox="0 0 40 64" aria-hidden="true"><path d="M20 62 C19 48 6 40 6 24 C6 10 16 2 20 2 C24 2 34 10 34 24 C34 40 21 48 20 62 Z" fill="#e0782a" stroke="#2b170c" stroke-width="3"/><path d="M20 60 L20 8" stroke="#2b170c" stroke-width="2.5"/><path d="M20 22 L10 14 M20 30 L9 24 M20 22 L30 14 M20 30 L31 24 M20 38 L11 34 M20 38 L29 34" stroke="#7a3a14" stroke-width="2"/><path d="M8 30 C8 18 14 9 20 6 C26 9 32 18 32 30" fill="none" stroke="#f4e1b0" stroke-width="3"/></svg>';

const STATE_LABELS = {
  PATROL: 'PATROLLING',
  SEARCHING: 'SEARCHING',
  CHASING: 'CHASING!',
  CORNERING: 'CORNERING!!',
  STUNNED: 'SEEING STARS',
};

const HIDE_PROMPTS = {
  'hay bale': '[E] BURROW INTO THE HAY BALE',
  'hay stack': '[E] DIVE INTO THE HAY STACK',
  'flour sacks': '[E] SQUEEZE BEHIND THE FLOUR SACKS',
  table: '[E] HIDE UNDER THE TABLE',
  'berry bush': '[E] DUCK INTO THE BERRY BUSH',
};

/** What the HUD should show for the escape run `game` (see escape-run.js) and the best score. */
export function hudViewOf(game, best) {
  const { run, tom, farmer, scoring } = game;
  const s = scoring.state;
  return {
    score: Math.round(s.score),
    multiplier: s.multiplier,
    best: Math.max(best, Math.round(s.score)),
    stageIndex: run.stageIndex,
    tomZ: tom.z,
    farmerZ: farmer.z,
    metresLeft: FREEDOM_Z - tom.z,
    lives: run.lives,
    farmerState: farmer.state,
    suspicion: farmer.suspicion,
    stamina: tom.stamina,
    exhausted: tom.exhausted,
    prompt: !tom.hidden && tom.nearHide ? HIDE_PROMPTS[tom.nearHide.kind] ?? '[E] HIDE' : null,
    hidden: tom.hidden,
    danger: farmer.state === 'CORNERING' || tom.hurt > 0,
    elapsed: run.elapsed,
  };
}

function el(tag, className, parent, html = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  if (parent) parent.appendChild(node);
  return node;
}

export function createHud(root) {
  const hud = el('div', 'hud', root);
  hud.hidden = true;

  const scorePanel = el('div', 'hud-panel hud-score', hud);
  el('div', 'hud-label', scorePanel, 'SCORE');
  const score = el('div', 'hud-score-value', scorePanel, '0');
  const combo = el('div', 'hud-combo', scorePanel);
  const best = el('div', 'hud-best', scorePanel);

  const route = el('div', 'hud-panel hud-route', hud);
  const stageName = el('div', 'hud-stage-name', route);
  const strip = el('div', 'hud-strip', route);
  const segments = STAGES.map((stage) => {
    const seg = el('div', `hud-seg seg-${stage.id}`, strip);
    el('span', '', seg, stage.id === 'kitchen' ? 'KITCHEN' : stage.id.toUpperCase());
    return seg;
  });
  el('div', 'hud-flag', strip, 'FREE');
  const marker = el('div', 'hud-marker', strip, '<i></i>');
  const chaser = el('div', 'hud-chaser', strip, '<i></i>');
  const distance = el('div', 'hud-distance', route);

  const livesPanel = el('div', 'hud-panel hud-lives', hud);
  const feathers = el('div', 'hud-feathers', livesPanel);
  const featherIcons = [0, 1, 2].map(() => el('span', 'hud-feather', feathers, FEATHER_SVG));
  const farmerState = el('div', 'hud-farmer', livesPanel);
  const suspicion = el('div', 'hud-suspicion', livesPanel, '<i></i>');

  const stamina = el('div', 'hud-panel hud-stamina', hud);
  el('div', 'hud-label', stamina, 'DASH / FLUTTER');
  const staminaBar = el('div', 'hud-bar', stamina, '<i></i>');

  const prompt = el('div', 'hud-prompt', hud);
  const hiddenBadge = el('div', 'hud-hidden', hud, 'HIDDEN &mdash; hold still... move or press E to bolt');
  const popups = el('div', 'hud-popups', hud);
  const banner = el('div', 'hud-banner', hud);
  const controls = el('div', 'hud-controls', hud,
    '<b>WASD</b> run <b>SPACE</b> jump (hold to flutter) <b>SHIFT</b> dash <b>E</b> hide <b>P</b> pause <b>M</b> sound');
  const vignette = el('div', 'hud-vignette', root);
  const flashLayer = el('div', 'hud-flash', root);

  const live = [];
  let bannerAge = 99;
  let flashAge = 99;
  let flashColor = '255,40,20';

  /** Show a popup: big words, optional points, tone good | trick | bad | info. */
  function popup(text, points = 0, tone = 'good') {
    const node = el('div', `hud-popup tone-${tone}`, popups, `${text}${points > 0 ? ` <em>+${points}</em>` : ''}`);
    live.push({ node, age: 0, slot: live.length });
    while (live.length > 4) live.shift().node.remove();
  }

  /** The big stage title that sweeps in when Tom enters a stage. */
  function showBanner(title, subtitle) {
    banner.innerHTML = `<div class="hud-banner-title">${title}</div><div class="hud-banner-sub">${subtitle}</div>`;
    bannerAge = 0;
  }

  function flash(rgb = '255,40,20') {
    flashColor = rgb;
    flashAge = 0;
  }

  /** Age popups, banner and flash by `dt` seconds of game time. */
  function tick(dt) {
    for (let i = live.length - 1; i >= 0; i -= 1) {
      const p = live[i];
      p.age += dt;
      const t = p.age;
      const scale = t < 0.12 ? 0.6 + (t / 0.12) * 0.55 : t < 0.25 ? 1.15 - ((t - 0.12) / 0.13) * 0.15 : 1;
      p.node.style.transform = `translate(-50%, 0) scale(${scale.toFixed(3)})`;
      p.node.style.opacity = String(Math.max(0, Math.min(1, 1.9 - t)));
      if (t > 1.9) {
        p.node.remove();
        live.splice(i, 1);
      }
    }
    live.forEach((p, i) => { p.node.style.top = `${(live.length - 1 - i) * 54}px`; });
    bannerAge += dt;
    banner.style.opacity = String(bannerAge < 2.6 ? Math.min(1, bannerAge * 4, (2.6 - bannerAge) * 2) : 0);
    banner.style.transform = `translate(-50%, 0) scale(${(bannerAge < 0.2 ? 0.8 + bannerAge : 1).toFixed(3)})`;
    flashAge += dt;
    flashLayer.style.background = `rgba(${flashColor},${Math.max(0, 0.45 - flashAge * 1.2).toFixed(3)})`;
  }

  // The last value written to each element, so a frame only touches what changed.
  const written = new Map();
  function write(node, key, value, apply) {
    if (written.get(key) === value) return;
    written.set(key, value);
    apply(node, value);
  }
  const setText = (node, value) => { node.textContent = value; };
  const setHtml = (node, value) => { node.innerHTML = value; };

  /** Redraw from the run's view of things. */
  function update(view) {
    hud.hidden = false;
    write(score, 'score', view.score.toLocaleString('en-US'), setText);
    write(combo, 'combo', view.multiplier > 1 ? `COMBO x${view.multiplier}` : '', setText);
    combo.style.visibility = view.multiplier > 1 ? 'visible' : 'hidden';
    write(best, 'best', `BEST ${view.best.toLocaleString('en-US')}`, setText);
    const stage = STAGES[view.stageIndex];
    write(stageName, 'stage', `STAGE ${view.stageIndex + 1}/4 · ${stage.name.toUpperCase()}`, setText);
    segments.forEach((seg, i) => seg.classList.toggle('done', i < view.stageIndex));
    segments.forEach((seg, i) => seg.classList.toggle('now', i === view.stageIndex));
    marker.style.left = `${(escapeProgress(view.tomZ) * 100).toFixed(2)}%`;
    chaser.style.left = `${(escapeProgress(view.farmerZ) * 100).toFixed(2)}%`;
    chaser.className = `hud-chaser state-${view.farmerState.toLowerCase()}`;
    write(distance, 'distance', `<b>${Math.max(0, Math.ceil(view.metresLeft))} m</b> to freedom`, setHtml);
    featherIcons.forEach((icon, i) => icon.classList.toggle('lost', i >= view.lives));
    farmerState.className = `hud-farmer state-${view.farmerState.toLowerCase()}`;
    write(farmerState, 'farmer', `<span>FARMER</span> ${STATE_LABELS[view.farmerState] ?? view.farmerState}`, setHtml);
    suspicion.style.visibility = view.farmerState === 'PATROL' || view.farmerState === 'SEARCHING' ? 'visible' : 'hidden';
    suspicion.firstChild.style.width = `${Math.round(Math.min(1, view.suspicion) * 100)}%`;
    staminaBar.firstChild.style.width = `${Math.round(view.stamina)}%`;
    staminaBar.classList.toggle('tired', view.exhausted);
    write(prompt, 'prompt', view.prompt ?? '', setText);
    prompt.style.visibility = view.prompt ? 'visible' : 'hidden';
    hiddenBadge.style.visibility = view.hidden ? 'visible' : 'hidden';
    vignette.className = `hud-vignette ${view.hidden ? 'is-hidden' : ''} ${view.danger ? 'is-danger' : ''}`;
    controls.style.opacity = view.elapsed < 25 || view.paused ? '1' : '0.75';
  }

  function hide() {
    hud.hidden = true;
    vignette.className = 'hud-vignette';
  }

  function clear() {
    for (const p of live) p.node.remove();
    live.length = 0;
    bannerAge = 99;
    flashAge = 99;
    tick(0);
  }

  return { update, tick, popup, showBanner, flash, hide, clear };
}
