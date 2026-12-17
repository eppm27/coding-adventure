import { shuffle } from './game-state.js';
export const difficulties = ['beginner', 'intermediate', 'advanced'];
export function progressiveChallenges(bank, perDifficulty = 1, random = Math.random) {
  return difficulties.flatMap((difficulty) =>
    shuffle(
      bank.filter((q) => q && q.difficulty === difficulty),
      random,
    ).slice(0, perDifficulty),
  );
}
export function moveBlock(order, from, to) {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to < 0 ||
    from >= order.length ||
    to >= order.length
  )
    return [...order];
  const result = [...order];
  const [block] = result.splice(from, 1);
  result.splice(to, 0, block);
  return result;
}
export function isCorrectOrder(order, expected) {
  return (
    Array.isArray(order) &&
    order.length === expected.length &&
    order.every((value, index) => value === expected[index])
  );
}
export function shuffledOrder(challenge, random = Math.random) {
  const order = shuffle(challenge.correctOrder, random);
  return isCorrectOrder(order, challenge.correctOrder) ? [...order.slice(1), order[0]] : order;
}
export const labActions = Object.freeze({
  right: { label: 'Move right', code: 'MOVE RIGHT  →', type: 'move' },
  left: { label: 'Move left', code: 'MOVE LEFT  ←', type: 'move' },
  jump: { label: 'Jump', code: 'JUMP  ↑', type: 'jump' },
  say: { label: 'Say hello', code: 'SAY  “Hello!”', type: 'say' },
  color: { label: 'Change color', code: 'CHANGE COLOR', type: 'color' },
  repeat: { label: 'Repeat next ×4', code: 'REPEAT 4 TIMES:', type: 'repeat' },
});
export const MAX_ACTIONS = 8;
export const REPEAT_TIMES = 4;
// Pip starts on the left and the flag is on the right, four moves away.
export const START_X = 10;
export const FLAG_X = 90;
export const initialLabState = () => ({ x: START_X, color: 0, message: '', pose: 'idle' });

// A bounded interpreter for predefined command IDs. No user code is evaluated.
// "repeat" runs the action after it four times, like a loop around one block.
// A repeat with nothing after it, or followed by another repeat, does nothing.
export function executeProgram(commands) {
  if (
    !Array.isArray(commands) ||
    commands.length > MAX_ACTIONS ||
    commands.some((id) => !Object.hasOwn(labActions, id))
  )
    return [];
  let state = initialLabState();
  const frames = [];
  for (let index = 0; index < commands.length; index++) {
    let times = 1;
    if (commands[index] === 'repeat') {
      const target = commands[index + 1];
      if (!target || target === 'repeat') continue;
      times = REPEAT_TIMES;
      index++;
    }
    const command = commands[index];
    for (let pass = 0; pass < times; pass++) {
      state = { ...state, pose: 'idle' };
      if (command === 'right') state.x = Math.min(FLAG_X, state.x + 20);
      if (command === 'left') state.x = Math.max(START_X, state.x - 20);
      if (command === 'jump') state.pose = 'jump';
      if (command === 'say') state.message = 'Hello!';
      if (command === 'color') state.color = (state.color + 1) % 3;
      frames.push({ ...state, command, index, pass, times });
    }
  }
  return frames;
}

// Each mission checks the finished run. They build up to needing a loop.
export const labMissions = Object.freeze([
  {
    id: 'flag',
    title: 'Reach the flag',
    goal: 'Get Pip to the flag on the right.',
    check: (commands, frames) => frames.at(-1)?.x === FLAG_X,
  },
  {
    id: 'short',
    title: 'Reach it in 2 actions',
    goal: 'Get Pip to the flag using no more than 2 actions. Repeat can help.',
    check: (commands, frames) => commands.length <= 2 && frames.at(-1)?.x === FLAG_X,
  },
  {
    id: 'return',
    title: 'There and back',
    goal: 'Say hello at the flag, then come back to the start, in 5 actions or fewer.',
    check: (commands, frames) =>
      commands.length <= 5 &&
      frames.some((f) => f.command === 'say' && f.x === FLAG_X) &&
      frames.at(-1)?.x === START_X,
  },
]);
export function missionComplete(missionId, commands, frames) {
  const mission = labMissions.find((m) => m.id === missionId);
  return Boolean(mission && frames.length && mission.check(commands, frames));
}

export function validBuilderChallenge(q) {
  return Boolean(
    q &&
    typeof q.id === 'string' &&
    typeof q.prompt === 'string' &&
    typeof q.explanation === 'string' &&
    Array.isArray(q.blocks) &&
    q.blocks.length >= 2 &&
    q.blocks.every((block) => typeof block === 'string') &&
    Array.isArray(q.correctOrder) &&
    q.correctOrder.length === q.blocks.length &&
    new Set(q.correctOrder).size === q.blocks.length &&
    q.correctOrder.every((id) => Number.isInteger(id) && id >= 0 && id < q.blocks.length),
  );
}
