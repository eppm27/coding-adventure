import test from 'node:test';
import assert from 'node:assert/strict';
import { logRound, dayStreak, roundsOn, roundXp, nextLevel, dayKey } from '../scripts/progress.js';
import { load, save } from '../scripts/storage.js';
import { warmUpFor } from '../scripts/warm-up.js';
import { questions } from '../scripts/questions.js';

const on = (y, m, d) => new Date(y, m - 1, d, 15, 30);

function memoryStorage() {
  let value = null;
  return { getItem: () => value, setItem: (_k, v) => (value = v) };
}

test('finished rounds add XP and count towards the day', () => {
  let profile = load(null);
  profile = logRound(profile, roundXp(5), on(2026, 12, 17));
  profile = logRound(profile, roundXp(0), on(2026, 12, 17));
  assert.equal(profile.activity.xp, 70);
  assert.equal(roundsOn(profile, on(2026, 12, 17)), 2);
  assert.equal(roundsOn(profile, on(2026, 12, 16)), 0);
});

test('the day streak counts days in a row and survives until a day is missed', () => {
  let profile = load(null);
  for (const day of [14, 15, 16]) profile = logRound(profile, 10, on(2026, 12, day));
  assert.equal(dayStreak(profile, on(2026, 12, 16)), 3);
  // Next morning, before playing: still alive.
  assert.equal(dayStreak(profile, on(2026, 12, 17)), 3);
  // A whole day missed: gone.
  assert.equal(dayStreak(profile, on(2026, 12, 18)), 0);
  // Across a month boundary.
  let turn = load(null);
  for (const [m, d] of [
    [11, 30],
    [12, 1],
  ])
    turn = logRound(turn, 10, on(2026, m, d));
  assert.equal(dayStreak(turn, on(2026, 12, 1)), 2);
});

test('only the last 60 days of activity are kept', () => {
  let profile = load(null);
  for (let d = 0; d < 75; d++) profile = logRound(profile, 1, new Date(2026, 0, 1 + d));
  assert.equal(Object.keys(profile.activity.days).length, 60);
  assert.equal(profile.activity.xp, 75);
  assert.ok(profile.activity.days[dayKey(new Date(2026, 0, 75))]);
});

test('activity survives a reload and bad values are dropped', () => {
  const storage = memoryStorage();
  save(storage, logRound(load(null), 30, on(2026, 12, 17)));
  assert.deepEqual(load(storage).activity, { xp: 30, days: { '2026-12-17': 1 } });
  storage.setItem(
    'coding-adventure.v1',
    JSON.stringify({
      activity: { xp: -5, days: { yesterday: 3, '2026-12-17': 'two', '2026-12-16': 2 } },
    }),
  );
  assert.deepEqual(load(storage).activity, { xp: 0, days: { '2026-12-16': 2 } });
});

test('the path points at the first unfinished game', () => {
  assert.equal(nextLevel([]), 'escape');
  assert.equal(nextLevel(['escape', 'adventure']), 'builder');
  assert.equal(nextLevel(['escape', 'builder']), 'adventure');
  assert.equal(nextLevel(['escape', 'adventure', 'builder', 'debug', 'lab']), null);
});

test('the warm-up is the same all day, beginner level, with one right answer', () => {
  const morning = warmUpFor(new Date(2026, 11, 17, 7));
  const evening = warmUpFor(new Date(2026, 11, 17, 22));
  assert.deepEqual(morning, evening);
  const seen = new Set();
  for (let d = 1; d <= 30; d++) {
    const warmUp = warmUpFor(new Date(2026, 10, d));
    seen.add(warmUp.id);
    const source = questions.find((q) => q.id === warmUp.id);
    assert.equal(source.difficulty, 'beginner');
    assert.equal(warmUp.options.filter((o) => o.correct).length, 1);
    for (const option of warmUp.options.filter((o) => !o.correct)) assert.ok(option.why);
  }
  assert.ok(seen.size > 10, 'different days should mostly get different questions');
});
