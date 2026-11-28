// The menus over the 3D scene: the title screen (logo, the story in two lines, the route from
// farmyard to woods with each stage's dangers, the controls and a start button), the pause card,
// and the end card: CAUGHT! or ESCAPED!, the score, best, rank and stats, and RUN AGAIN.
import { STAGES } from '../world/stages.js';

function el(tag, className, parent, html = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (html) node.innerHTML = html;
  if (parent) parent.appendChild(node);
  return node;
}

const KEYS = [
  ['W A S D', 'run (or arrow keys)'],
  ['SPACE', 'jump &middot; hold to flutter'],
  ['SHIFT', 'dash (left mouse too)'],
  ['E', 'hide in hay, sacks, tables, bushes'],
  ['P', 'pause'],
  ['M', 'sound on / off'],
];

function controlsList(parent) {
  const list = el('div', 'keys', parent);
  for (const [key, what] of KEYS) el('div', 'key-row', list, `<kbd>${key}</kbd><span>${what}</span>`);
  return list;
}

/** Build the three screens. `onAction(name)` hears 'start', 'resume', 'restart', 'title', 'mute'. */
export function createScreens(root, onAction) {
  const title = el('section', 'screen title-screen', root);
  const logo = el('div', 'logo', title);
  el('div', 'logo-kicker', logo, 'A THANKSGIVING TURKEY ESCAPE');
  el('h1', 'logo-title', logo, 'NOT ON<br>THE MENU!');
  el('div', 'logo-tag', logo, 'Tom the turkey has one plan this Thanksgiving: <b>don\'t be dinner.</b> Sneak, flap and sprint past Farmer Grubb, his oven and his carving knife, all the way to the woods.');
  const route = el('div', 'route', title);
  STAGES.forEach((stage, i) => {
    el('div', `route-step seg-${stage.id}`, route, `<b>${i + 1}</b><span>${stage.name}</span><small>${stage.dangers}</small>`);
    el('div', 'route-arrow', route, '&#9654;');
  });
  el('div', 'route-step route-free', route, '<b>&#9733;</b><span>Freedom</span><small>the woods!</small>');
  const card = el('div', 'title-card', title);
  controlsList(card);
  const startButton = el('button', 'big-button', card, 'START THE ESCAPE <small>Enter / click</small>');
  const best = el('div', 'title-best', card);
  const soundButton = el('button', 'small-button', card, 'SOUND: ON');

  const pause = el('section', 'screen pause-screen', root);
  pause.hidden = true;
  const pauseCard = el('div', 'pause-card', pause);
  el('h2', '', pauseCard, 'PAUSED');
  el('p', '', pauseCard, 'Farmer Grubb is frozen mid-stride. For now.');
  controlsList(pauseCard);
  const resumeButton = el('button', 'big-button', pauseCard, 'RESUME <small>P / click</small>');
  const restartButton = el('button', 'small-button', pauseCard, 'RESTART RUN');
  const quitButton = el('button', 'small-button', pauseCard, 'QUIT TO TITLE');

  const end = el('section', 'screen end-screen', root);
  end.hidden = true;
  const endCard = el('div', 'end-card', end);
  const endHeadline = el('h2', 'end-headline', endCard);
  const endLine = el('p', 'end-line', endCard);
  const endScore = el('div', 'end-score', endCard);
  const endStats = el('div', 'end-stats', endCard);
  const endRank = el('div', 'end-rank', endCard);
  const againButton = el('button', 'big-button', endCard, 'RUN AGAIN <small>Enter / click</small>');
  const titleButton = el('button', 'small-button', endCard, 'TITLE SCREEN <small>Esc</small>');

  const wire = (button, name) => button.addEventListener('click', (event) => {
    event.stopPropagation();
    onAction(name);
  });
  wire(startButton, 'start');
  wire(soundButton, 'mute');
  wire(resumeButton, 'resume');
  wire(restartButton, 'restart');
  wire(quitButton, 'title');
  wire(againButton, 'restart');
  wire(titleButton, 'title');

  function showOnly(screen) {
    title.hidden = screen !== 'title';
    pause.hidden = screen !== 'pause';
    end.hidden = screen !== 'end';
  }

  return {
    showTitle(bestScore) {
      best.innerHTML = bestScore > 0 ? `BEST ESCAPE <b>${bestScore.toLocaleString('en-US')}</b>` : 'No best yet &mdash; be the first turkey out!';
      showOnly('title');
    },
    showPause() {
      showOnly('pause');
    },
    /** summary: { result, line, score, best, newBest, rank, metres, seconds, corn, closeCalls, lives, stageName } */
    showEnd(summary) {
      const escaped = summary.result === 'escaped';
      end.className = `screen end-screen ${escaped ? 'is-escaped' : 'is-caught'}`;
      endHeadline.textContent = escaped ? 'ESCAPED!' : 'CAUGHT!';
      endLine.textContent = summary.line;
      endScore.innerHTML = `<span>SCORE</span><b>${summary.score.toLocaleString('en-US')}</b>${summary.newBest ? '<em>NEW BEST!</em>' : `<small>BEST ${summary.best.toLocaleString('en-US')}</small>`}`;
      const minutes = Math.floor(summary.seconds / 60);
      const seconds = String(Math.floor(summary.seconds % 60)).padStart(2, '0');
      endStats.innerHTML = [
        ['Distance', `${Math.round(summary.metres)} m of 584`],
        ['Reached', summary.stageName],
        ['Time', `${minutes}:${seconds}`],
        ['Corn', String(summary.corn)],
        ['Close calls', String(summary.closeCalls)],
        ['Feathers left', String(summary.lives)],
      ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
      endRank.innerHTML = `RANK: <b>${summary.rank}</b>`;
      againButton.innerHTML = escaped ? 'ESCAPE AGAIN <small>Enter / click</small>' : 'TRY AGAIN <small>Enter / click</small>';
      showOnly('end');
    },
    hideAll() {
      showOnly('none');
    },
    setMuted(muted) {
      soundButton.textContent = muted ? 'SOUND: OFF (M)' : 'SOUND: ON (M)';
    },
  };
}
