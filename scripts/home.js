import './motion.js';
import { load, browserStorage } from './storage.js';
import {
  bestScore,
  completedLevels,
  levels,
  dayStreak,
  roundsOn,
  DAILY_GOAL,
  nextLevel,
} from './progress.js';
import { warmUpFor } from './warm-up.js';

const $ = (selector) => document.querySelector(selector);
const profile = load(browserStorage());
const completed = completedLevels(profile);
const next = nextLevel(completed);

const PIP_SAYS = {
  escape: 'Six bugs are loose in the forest. Catch them all!',
  adventure: 'Pick front-end or back-end. I’ll come too.',
  builder: 'Put the lines in order. You’ve got this!',
  debug: 'One line is broken. Can you spot it?',
  lab: 'Program me to reach the flag!',
};

// The path: finished games turn gold, the next one gets a START flag and Pip.
for (const level of levels) {
  const stop = $(`[data-level="${level.id}"]`);
  const done = completed.includes(level.id);
  const isNext = level.id === next;
  stop.classList.toggle('is-done', done);
  stop.classList.toggle('is-next', isNext);
  if (done) stop.querySelector('.stop-node use').setAttribute('href', '#icon-check');
  const best = bestScore(profile, level.id);
  stop.querySelector('.stop-status').textContent = done
    ? best
      ? `Done · best ${best}`
      : 'Done'
    : isNext
      ? 'Up next'
      : 'Not tried yet';
}

const pip = $('#path-pip');
const pipStop = $(`[data-level="${next || 'lab'}"]`);
pip.classList.toggle('pip-left', !pipStop.classList.contains('card-left'));
pipStop.append(pip);
$('#pip-says').textContent = next
  ? PIP_SAYS[next]
  : 'All five done! Try a harder Adventure level next.';
$('#pip-pose').src = next ? 'assets/pip/wave.svg' : 'assets/pip/cheer.svg';
pip.hidden = false;

// Stats, today's goal and badges.
$('#day-streak').textContent = dayStreak(profile);
$('#xp-total').textContent = profile.activity.xp;
$('#completed-count').textContent = completed.length;
const today = Math.min(roundsOn(profile), DAILY_GOAL);
$('#goal-fill').style.width = `${(today / DAILY_GOAL) * 100}%`;
$('.goal-bar').setAttribute('aria-valuenow', today);
$('#goal-text').textContent =
  today >= DAILY_GOAL ? 'Goal reached. See you tomorrow!' : `${today} of ${DAILY_GOAL} done`;

for (const level of levels) {
  const done = completed.includes(level.id);
  const badge = document.createElement('a');
  badge.href = level.file;
  badge.className = `badge ${done ? 'earned' : ''}`;
  badge.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icon-${
    { escape: 'key', adventure: 'map', builder: 'blocks', debug: 'bug', lab: 'flag' }[level.id]
  }"></use></svg>`;
  badge.setAttribute('aria-label', `${level.name}: ${done ? 'badge earned' : 'not earned yet'}`);
  $('#completion-badges').append(badge);
}
$('#streak-best').textContent = Math.max(0, ...Object.values(profile.records).map((r) => r.streak));

// Warm-up: one question a day, answered right here.
const warmUp = warmUpFor(new Date());
let picked = null;
$('#warmup-question').textContent = warmUp.question;
for (const [index, option] of warmUp.options.entries()) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'warmup-option';
  button.textContent = option.text;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    picked = index;
    for (const other of document.querySelectorAll('.warmup-option')) {
      other.setAttribute('aria-pressed', String(other === button));
    }
    $('#warmup-feedback').textContent = '';
    $('#warmup-feedback').className = 'warmup-feedback';
  });
  $('#warmup-options').append(button);
}
$('#warmup-check').addEventListener('click', () => {
  const feedback = $('#warmup-feedback');
  if (picked === null) {
    feedback.textContent = 'Pick an answer first.';
    return;
  }
  const option = warmUp.options[picked];
  feedback.className = `warmup-feedback ${option.correct ? 'correct' : 'incorrect'}`;
  feedback.textContent = option.correct
    ? `Right! ${warmUp.explanation}`
    : `Not quite. ${option.why} Have another go.`;
});
