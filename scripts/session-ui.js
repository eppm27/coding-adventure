import './motion.js';
import { $, element, focusHeading } from './ui.js';
import { load, save, updateRecord, browserStorage } from './storage.js';
import { markLevelComplete, levels, logRound, roundXp, dayStreak } from './progress.js';
export function updateHUD(state, key, profile = load(browserStorage())) {
  $('#score').textContent = state.score;
  $('#streak').textContent = state.streak;
  $('#progress').textContent = `${state.completed.length} / ${state.questions.length}`;
  $('#best').textContent = profile.records[key]?.score || 0;
  $('#progress-bar').max = state.questions.length;
  $('#progress-bar').value = state.completed.length;
}
export function showResults({
  mode,
  key,
  state,
  title,
  subtitle,
  onReplay,
  onChange,
  profile = load(browserStorage()),
}) {
  if (state.status !== 'complete') return profile;
  const xp = roundXp(state.firstTryCorrect);
  profile = markLevelComplete(updateRecord(profile, key, state.score, state.bestStreak), key);
  profile = logRound(profile, xp);
  const saved = save(browserStorage(), profile);
  $('#play').hidden = true;
  const result = $('#result');
  result.hidden = false;
  result.replaceChildren();
  const mascot = element('img', 'result-mascot');
  mascot.src = 'assets/pip/cheer.svg';
  mascot.alt = 'Pip celebrates your progress';
  const stars = Math.max(1, Math.ceil((state.firstTryCorrect / state.questions.length) * 3));
  const reward = element('div', 'completion-mark', '★'.repeat(stars) + '☆'.repeat(3 - stars));
  reward.setAttribute('aria-label', `${stars} of 3 first-try stars`);
  const heading = element('h1', '', title);
  heading.id = 'result-title';
  result.append(
    mascot,
    element('p', 'eyebrow', 'LEVEL COMPLETE!'),
    reward,
    heading,
    element('p', 'result-subtitle', subtitle),
    element('p', 'xp-earned', `+${xp} XP · ${dayStreak(profile)}-day streak`),
  );
  const stats = element('div', 'result-stats');
  for (const [label, value] of [
    ['Score', state.score],
    ['First-try correct', `${state.firstTryCorrect} / ${state.questions.length}`],
    ['Best streak', state.bestStreak],
  ]) {
    const item = element('div');
    item.append(element('span', '', label), element('strong', '', String(value)));
    stats.append(item);
  }
  result.append(
    stats,
    element(
      'p',
      'record-note',
      saved
        ? `Personal best: ${profile.records[key].score} · Saved on this browser`
        : 'Browser storage is unavailable. You can still keep playing, but this result won’t survive a refresh.',
    ),
  );
  result.append(...reviewMissed(state));
  const actions = element('div', 'result-actions');
  const replay = element('button', 'button', 'Play again →');
  replay.onclick = onReplay;
  const nextLevel = levels[(levels.findIndex((l) => l.id === mode) + 1) % levels.length];
  const next = element('a', 'button', `Next game: ${nextLevel.name} →`);
  next.href = nextLevel.file;
  const home = element('a', 'button secondary', 'Choose another level');
  home.href = 'index.html#path';
  actions.append(replay, next, home);
  if (onChange) {
    const change = element('button', 'button secondary', 'Change path or difficulty');
    change.onclick = onChange;
    actions.append(change);
  }
  result.append(actions);
  focusHeading(result);
  return profile;
}
export function showEmpty() {
  $('#setup').hidden = true;
  $('#play').hidden = true;
  $('#result').hidden = true;
  $('#data-error').hidden = false;
  focusHeading($('#data-error'));
}

// Lists every question that took more than one try, with its answer and explanation,
// so the end of a round doubles as revision.
function reviewMissed(state) {
  const missed = state.questions.filter((q) => (state.attempts[q.id] || 0) > 1);
  if (!missed.length) return [];
  const section = element('section', 'review-missed');
  section.setAttribute('aria-labelledby', 'review-title');
  const heading = element('h2', '', `Worth another look (${missed.length})`);
  heading.id = 'review-title';
  const list = element('ol');
  for (const q of missed) {
    const item = element('li');
    item.append(element('h3', '', q.question || q.prompt));
    if (q.code) {
      const code = element('pre', 'code-snippet');
      code.append(element('code', '', q.code));
      item.append(code);
    }
    if (q.blocks) {
      const answer = element('pre', 'code-snippet');
      answer.append(element('code', '', q.correctOrder.map((i) => q.blocks[i]).join('\n')));
      item.append(answer);
    } else {
      const answer = element('p', 'review-answer');
      answer.append(element('span', '', 'Answer: '), element('strong', '', q.options[q.answer]));
      item.append(answer);
    }
    item.append(element('p', '', q.explanation));
    list.append(item);
  }
  section.append(heading, list);
  return [section];
}
