import { reducedMotion as motion } from './motion.js';
import {
  labActions,
  labMissions,
  executeProgram,
  initialLabState,
  missionComplete,
  moveBlock,
  MAX_ACTIONS,
  FLAG_X,
  START_X,
} from './new-game-state.js';
import { $, element } from './ui.js';
import { load, save, browserStorage, saveLabMission } from './storage.js';
import { markLevelComplete, logRound, MISSION_XP } from './progress.js';

let commands = [],
  timer = 0,
  running = false,
  runToken = 0,
  // Index into labMissions, or -1 for free play.
  mission = 0;
const solved = new Set(load(browserStorage()).records.lab?.missions || []);
// Start on the first mission that hasn't been solved yet.
mission = Math.max(
  0,
  labMissions.findIndex((m) => !solved.has(m.id)),
);

for (const [id, action] of Object.entries(labActions)) {
  const button = element('button', id === 'repeat' ? 'repeat-action' : '', action.label);
  button.type = 'button';
  button.onclick = () => {
    if (commands.length < MAX_ACTIONS && !running) {
      commands.push(id);
      renderProgram();
      $('#lab-log').textContent =
        `Added ${action.label.toLowerCase()}. ${commands.length} of ${MAX_ACTIONS} actions.`;
    }
  };
  $('#lab-add').append(button);
}
$('#background').onchange = () => {
  $('#lab-stage').className = `lab-stage ${$('#background').value}`;
};
$('#character').onchange = () => {
  const image = $('#character-image');
  image.src = `assets/${$('#character').value}.svg`;
  image.alt = $('#character').value === 'mascot' ? 'Pip the explorer' : 'A friendly bug';
};
$('#starter').onclick = () => {
  commands = ['right', 'jump', 'say'];
  renderProgram();
  $('#lab-log').textContent = 'A starter plan is ready: move, jump, say hello. Try running it!';
};
$('#run').onclick = run;
$('#mobile-run').onclick = () => {
  run();
  $('#lab-stage').tabIndex = -1;
  $('#lab-stage').focus({ preventScroll: true });
  $('#lab-stage').scrollIntoView({ block: 'start' });
};
$('#stop').onclick = () => {
  cancelRun();
  $('#lab-log').textContent = 'Stopped. Change a step, or run again from the start.';
};
$('#reset-lab').onclick = () => {
  cancelRun();
  commands = [];
  $('#background').value = 'forest';
  $('#character').value = 'mascot';
  $('#background').onchange();
  $('#character').onchange();
  paint(initialLabState());
  renderProgram();
  $('#lab-log').textContent = 'A fresh start. Your solved missions are still saved.';
};
window.addEventListener('pagehide', cancelRun);

function renderMissions() {
  const tabs = $('#mission-tabs');
  tabs.replaceChildren();
  const choices = [...labMissions.map((m, i) => [i, `${i + 1}`, m]), [-1, 'Free play']];
  for (const [index, label, m] of choices) {
    const done = m && solved.has(m.id);
    const tab = element('button', 'mission-tab', done ? `${label} ✓` : label);
    tab.type = 'button';
    tab.setAttribute('aria-pressed', String(index === mission));
    tab.setAttribute(
      'aria-label',
      m ? `Mission ${label}: ${m.title}${done ? ', solved' : ''}` : 'Free play',
    );
    tab.disabled = running;
    tab.onclick = () => {
      mission = index;
      renderMissions();
      paint(initialLabState());
      $('#lab-log').textContent =
        index >= 0 ? `Mission ${index + 1}: ${labMissions[index].goal}` : 'Free play: no goal.';
    };
    tabs.append(tab);
  }
  const current = labMissions[mission];
  $('#mission-title').textContent = current
    ? `Mission ${mission + 1}: ${current.title}`
    : 'Free play';
  $('#mission-goal').textContent = current
    ? current.goal
    : 'No goal and no flag. Make Pip do whatever you like.';
  $('#lab-flag').hidden = !current;
  $('#starter').hidden = Boolean(current);
}

function renderProgram(focusIndex) {
  const list = $('#lab-program');
  list.replaceChildren();
  commands.forEach((id, index) => {
    const row = element('li');
    // An action straight after a repeat is the loop's body, so indent it.
    if (index > 0 && commands[index - 1] === 'repeat' && id !== 'repeat')
      row.classList.add('in-repeat');
    if (id === 'repeat') row.classList.add('is-repeat');
    row.append(element('span', '', `${index + 1}. ${labActions[id].code}`));
    for (const [symbol, label, step] of [
      ['↑', 'up', -1],
      ['↓', 'down', 1],
      ['×', 'remove', 0],
    ]) {
      const button = element('button', '', symbol);
      button.type = 'button';
      button.setAttribute(
        'aria-label',
        label === 'remove' ? `Remove action ${index + 1}` : `Move action ${index + 1} ${label}`,
      );
      button.disabled =
        running || (step !== 0 && (index + step < 0 || index + step >= commands.length));
      button.onclick = () => {
        if (step) commands = moveBlock(commands, index, index + step);
        else commands.splice(index, 1);
        renderProgram(Math.min(commands.length - 1, index + step));
        $('#lab-log').textContent = 'Plan updated. Ready to try it?';
      };
      row.append(button);
    }
    list.append(row);
  });
  $('#empty-program').hidden = commands.length > 0;
  $('#run').disabled = running || commands.length === 0;
  $('#mobile-run').disabled = running || commands.length === 0;
  $('#lab-add')
    .querySelectorAll('button')
    .forEach((button) => {
      button.disabled = running || commands.length >= MAX_ACTIONS;
    });
  if (focusIndex >= 0) list.children[focusIndex]?.querySelector('button:not(:disabled)')?.focus();
  // Removing the last action empties the list, so send focus back to the add buttons.
  else if (focusIndex === -1) $('#lab-add button:not(:disabled)')?.focus();
}
function setRunning(value) {
  running = value;
  $('#lab-settings').disabled = value;
  $('#stop').disabled = !value;
  renderProgram();
  renderMissions();
}
function cancelRun() {
  clearTimeout(timer);
  runToken++;
  setRunning(false);
  $('#lab-character').classList.remove('jumping');
}
function paint(frame) {
  const character = $('#lab-character');
  character.style.setProperty('--position', `${frame.x}%`);
  character.style.filter = `hue-rotate(${frame.color * 100}deg)`;
  character.classList.remove('jumping');
  // The interpreter still performs jump steps with reduced motion, but without displacement.
  if (frame.pose === 'jump' && !motion.matches) {
    void character.offsetWidth;
    character.classList.add('jumping');
  }
  $('#lab-speech').textContent = frame.message;
  $('#lab-speech').hidden = !frame.message;
}
const stepsAway = (x) => Math.round((FLAG_X - x) / 20);
// A nudge for a run that didn't solve the mission, based on what actually happened.
function missionHint(id, frames) {
  const end = frames.at(-1).x;
  const count = commands.length;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (id === 'return') {
    if (!frames.some((f) => f.command === 'say' && f.x === FLAG_X))
      return 'Pip needs to say hello while standing at the flag.';
    if (end !== START_X) return 'Pip said hello at the flag. Now bring Pip back to the start.';
    return `That works with ${plural(count, 'action')}. Can you do it in 5?`;
  }
  if (end !== FLAG_X) return `Pip stopped ${plural(stepsAway(end), 'step')} short of the flag.`;
  return `Pip got there with ${plural(count, 'action')}. Can Repeat do it in 2?`;
}
function finishRun(frames) {
  const current = labMissions[mission];
  if (!current) {
    $('#lab-log').textContent = `Plan finished! Pip followed ${frames.length} steps.`;
    return;
  }
  if (!missionComplete(current.id, commands, frames)) {
    $('#lab-log').textContent = `Not yet. ${missionHint(current.id, frames)}`;
    return;
  }
  solved.add(current.id);
  const before = load(browserStorage());
  const firstSolve = !before.records.lab?.missions?.includes(current.id);
  let profile = saveLabMission(before, current.id);
  if (firstSolve) profile = logRound(profile, MISSION_XP);
  const allDone = labMissions.every((m) => solved.has(m.id));
  if (allDone) profile = markLevelComplete(profile, 'lab');
  const saved = save(browserStorage(), profile);
  const next = labMissions.findIndex((m) => !solved.has(m.id));
  $('#lab-log').textContent =
    `Mission ${mission + 1} solved!` +
    (firstSolve ? ` +${MISSION_XP} XP.` : '') +
    (next >= 0 ? ` Mission ${next + 1} is next.` : '') +
    (saved ? '' : ' Storage is unavailable, so this only counts for this visit.');
  if (allDone) {
    $('#lab-done').hidden = false;
    $('#lab-saved').textContent = saved
      ? '★ Creative Lab completed · Saved on this browser'
      : 'Storage is unavailable, but your missions still count for this visit.';
  }
  renderMissions();
}
function run() {
  if (running) return;
  const frames = executeProgram(commands);
  if (!frames.length) {
    $('#lab-log').textContent = 'Add an action for Pip to do. A repeat needs an action after it.';
    return;
  }
  paint(initialLabState());
  setRunning(true);
  const token = ++runToken;
  let index = 0;
  function next() {
    if (token !== runToken) return;
    if (index === frames.length) {
      setRunning(false);
      $('#lab-character').classList.remove('jumping');
      finishRun(frames);
      return;
    }
    const frame = frames[index];
    paint(frame);
    const loop = frame.times > 1 ? ` (repeat ${frame.pass + 1} of ${frame.times})` : '';
    $('#lab-log').textContent =
      `Step ${index + 1} / ${frames.length}: ${labActions[frame.command].label}${loop}${frame.pose === 'jump' && motion.matches ? ' (reduced motion)' : ''}.`;
    index++;
    timer = setTimeout(next, motion.matches ? 250 : 600);
  }
  next();
}
paint(initialLabState());
renderMissions();
renderProgram();
