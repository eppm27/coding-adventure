import test from 'node:test';
import assert from 'node:assert/strict';
import { builderChallenges, debugChallenges } from '../scripts/challenges.js';
import {
  progressiveChallenges,
  shuffledOrder,
  moveBlock,
  isCorrectOrder,
  executeProgram,
  missionComplete,
  initialLabState,
} from '../scripts/new-game-state.js';
import {
  createState,
  completeChallenge,
  selectQuestions,
  answerQuestion,
  validQuestion,
} from '../scripts/game-state.js';
import { bestScore, completedLevels, markLevelComplete } from '../scripts/progress.js';
import { load, save, saveLabMission, updateRecord } from '../scripts/storage.js';
test('builder challenges have complete, unambiguous order permutations', () => {
  assert.equal(builderChallenges.length, 9);
  for (const challenge of builderChallenges) {
    assert.ok(challenge.prompt && challenge.explanation);
    assert.equal(challenge.correctOrder.length, challenge.blocks.length);
    assert.deepEqual(
      [...challenge.correctOrder].sort((a, b) => a - b),
      challenge.blocks.map((_, index) => index),
    );
    const order = shuffledOrder(challenge, () => 0.99);
    assert.equal(isCorrectOrder(order, challenge.correctOrder), false);
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      challenge.correctOrder,
    );
  }
});
test('builder selection increases difficulty and varies on replay', () => {
  const first = progressiveChallenges(builderChallenges, 1, () => 0.1),
    second = progressiveChallenges(builderChallenges, 1, () => 0.9);
  assert.deepEqual(
    first.map((q) => q.difficulty),
    ['beginner', 'intermediate', 'advanced'],
  );
  assert.notDeepEqual(
    first.map((q) => q.id),
    second.map((q) => q.id),
  );
});
test('keyboard and drag reorder use the same immutable operation', () => {
  const initial = [2, 0, 1];
  assert.deepEqual(moveBlock(initial, 0, 2), [0, 1, 2]);
  assert.deepEqual(initial, [2, 0, 1]);
  for (const [from, to] of [
    [-1, 0],
    [0, 7],
    [1, 0.5],
  ])
    assert.deepEqual(moveBlock(initial, from, to), initial);
  assert.equal(isCorrectOrder([0, 1], [0, 1, 2]), false);
  assert.equal(isCorrectOrder([0, 0, 2], [0, 1, 2]), false);
});
test('builder scores retries once and completes exactly three challenges', () => {
  const selected = progressiveChallenges(builderChallenges);
  let state = createState(selected);
  state = completeChallenge(state, selected[0].id, false);
  state = completeChallenge(state, selected[0].id, true);
  assert.equal(state.score, 100);
  assert.equal(state.streak, 0);
  state = completeChallenge(state, selected[1].id, true);
  state = completeChallenge(state, selected[2].id, true);
  assert.equal(state.score, 400);
  assert.equal(state.bestStreak, 2);
  assert.equal(state.status, 'complete');
  assert.equal(completeChallenge(state, selected[2].id, true), state);
});
test('debug has 15 valid questions with code and increasing six-question sessions', () => {
  assert.equal(debugChallenges.length, 15);
  assert.ok(debugChallenges.every((q) => q.why.filter(Boolean).length === 2));
  assert.ok(debugChallenges.every((q) => validQuestion(q) && q.code));
  const selected = ['beginner', 'intermediate', 'advanced'].flatMap((d) =>
    selectQuestions(debugChallenges, 'debug', d, 2),
  );
  assert.equal(selected.length, 6);
  assert.deepEqual(
    selected.map((q) => q.difficulty),
    ['beginner', 'beginner', 'intermediate', 'intermediate', 'advanced', 'advanced'],
  );
  let state = createState(selected);
  for (const q of selected) state = answerQuestion(state, q.id, q.answer);
  assert.equal(state.status, 'complete');
  assert.equal(state.score, 900);
  assert.equal(state.bestStreak, 6);
});
test('lab runs commands in order, and repeat runs the next action four times', () => {
  const frames = executeProgram(['right', 'jump', 'say', 'color']);
  assert.deepEqual(
    frames.map((f) => f.command),
    ['right', 'jump', 'say', 'color'],
  );
  assert.equal(frames[0].x, 30);
  assert.equal(frames[1].pose, 'jump');
  assert.equal(frames[2].message, 'Hello!');
  assert.equal(frames[3].color, 1);
  assert.deepEqual(initialLabState(), { x: 10, color: 0, message: '', pose: 'idle' });
  const looped = executeProgram(['repeat', 'right', 'jump']);
  assert.deepEqual(
    looped.map((f) => f.command),
    ['right', 'right', 'right', 'right', 'jump'],
  );
  assert.equal(looped[3].x, 90);
  // A repeat with nothing to repeat does nothing.
  assert.deepEqual(executeProgram(['repeat']), []);
  assert.equal(executeProgram(['repeat', 'repeat', 'jump']).length, 4);
});
test('lab cannot leave stage bounds or execute untrusted input', () => {
  assert.ok(executeProgram(Array(8).fill('right')).every((f) => f.x <= 90));
  assert.ok(executeProgram(['repeat', 'left', 'repeat', 'left']).every((f) => f.x >= 10));
  for (const invalid of [['alert(1)'], ['__proto__'], ['constructor'], [{}], Array(9).fill('jump')])
    assert.deepEqual(executeProgram(invalid), []);
  assert.deepEqual(executeProgram(null), []);
});
test('lab missions need the flag, then a loop, then a loop there and back', () => {
  const check = (id, commands) => missionComplete(id, commands, executeProgram(commands));
  assert.equal(check('flag', ['right', 'right', 'right', 'right']), true);
  assert.equal(check('flag', ['right', 'right']), false);
  assert.equal(check('short', ['right', 'right', 'right', 'right']), false);
  assert.equal(check('short', ['repeat', 'right']), true);
  assert.equal(check('return', ['repeat', 'right', 'say', 'repeat', 'left']), true);
  assert.equal(check('return', ['repeat', 'right', 'repeat', 'left', 'say']), false);
  assert.equal(
    check('return', ['right', 'right', 'right', 'right', 'say', 'repeat', 'left']),
    false,
  );
  assert.equal(missionComplete('flag', [], []), false);
  assert.equal(missionComplete('nope', ['right'], executeProgram(['right'])), false);
});
test('solved lab missions are saved and survive a reload', () => {
  const storage = memoryStorage();
  let profile = saveLabMission(load(storage), 'flag');
  profile = saveLabMission(profile, 'flag');
  profile = saveLabMission(profile, 'short');
  save(storage, profile);
  storage.setItem(
    'coding-adventure.v1',
    storage.getItem('coding-adventure.v1').replace('"short"', '"short","hacked"'),
  );
  assert.deepEqual(load(storage).records.lab.missions, ['flag', 'short']);
});
test('five-mode completion and new records persist without deleting existing records', () => {
  let profile = load(null);
  profile = updateRecord(profile, 'escape', 900, 6);
  for (const key of ['escape', 'adventure:back-end:advanced', 'builder', 'debug', 'lab'])
    profile = markLevelComplete(profile, key);
  profile = updateRecord(profile, 'builder', 450, 3);
  let stored;
  const storage = {
    getItem: () => stored,
    setItem: (_k, v) => {
      stored = v;
    },
  };
  assert.equal(save(storage, profile), true);
  const restored = load(storage);
  assert.deepEqual(completedLevels(restored), ['escape', 'adventure', 'builder', 'debug', 'lab']);
  assert.equal(restored.records.escape.score, 900);
  assert.equal(restored.records.builder.score, 450);
  assert.equal(restored.records.builder.completed, true);
});
test('completion marking is idempotent and does not inflate score', () => {
  const initial = updateRecord(load(null), 'debug', 800, 4);
  const once = markLevelComplete(initial, 'debug');
  assert.deepEqual(markLevelComplete(once, 'debug'), once);
  assert.equal(initial.records.debug.completed, undefined);
  assert.equal(updateRecord(once, 'debug', 100, 1).records.debug.completed, true);
});
test('legacy completed-run scores still count toward the explorer journal', () => {
  const profile = updateRecord(load(null), 'escape', 700, 1);
  assert.deepEqual(completedLevels(profile), ['escape']);
  assert.deepEqual(completedLevels(load(null)), []);
});

test('best scores are kept per game, and Adventure takes its best path', () => {
  const profile = {
    records: {
      escape: { score: 900, streak: 6 },
      'adventure:front-end:beginner': { score: 450, streak: 3 },
      'adventure:back-end:advanced': { score: 600, streak: 2 },
      lab: { score: 0, streak: 0, completed: true },
    },
  };
  assert.equal(bestScore(profile, 'escape'), 900);
  assert.equal(bestScore(profile, 'adventure'), 600);
  assert.equal(bestScore(profile, 'builder'), 0);
  assert.equal(bestScore(profile, 'lab'), 0);
});

test('Code Builder blocks are all different, so only one order can be right', () => {
  for (const challenge of builderChallenges) {
    const lines = challenge.blocks.map((block) => block.trim());
    assert.equal(new Set(lines).size, lines.length, challenge.id);
    assert.ok(challenge.blocks.length >= 3, `${challenge.id} needs at least 3 blocks`);
  }
});

test('each Code Builder puzzle prints its stated output when built correctly', () => {
  for (const challenge of builderChallenges) {
    const printed = [];
    const code = challenge.correctOrder.map((index) => challenge.blocks[index]).join('\n');
    new Function('console', code)({ log: (value) => printed.push(String(value)) });
    assert.equal(printed.join('\n'), challenge.output, challenge.id);
  }
});

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
  };
}
