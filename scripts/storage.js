const KEY = 'coding-adventure.v1';
const LAB_MISSIONS = ['flag', 'short', 'return'];
const safeNumber = (value) => (Number.isSafeInteger(value) && value >= 0 ? value : 0);
export function load(storage) {
  try {
    const parsed = JSON.parse(storage.getItem(KEY) || '{}');
    const records = {};
    if (parsed?.records && typeof parsed.records === 'object') {
      for (const [key, value] of Object.entries(parsed.records)) {
        if (
          ['escape', 'builder', 'debug', 'lab'].includes(key) ||
          /^adventure:(front-end|back-end):(beginner|intermediate|advanced)$/.test(key)
        ) {
          records[key] = {
            score: safeNumber(value?.score),
            streak: safeNumber(value?.streak),
            ...(value?.completed === true ? { completed: true } : {}),
            ...(key === 'lab' && Array.isArray(value?.missions)
              ? { missions: value.missions.filter((id) => LAB_MISSIONS.includes(id)) }
              : {}),
          };
        }
      }
    }
    const path = ['front-end', 'back-end'].includes(parsed?.path) ? parsed.path : 'front-end';
    const difficulty = ['beginner', 'intermediate', 'advanced'].includes(parsed?.difficulty)
      ? parsed.difficulty
      : 'beginner';
    return { records, path, difficulty, activity: loadActivity(parsed?.activity) };
  } catch {
    return { records: {}, path: 'front-end', difficulty: 'beginner', activity: emptyActivity() };
  }
}
const emptyActivity = () => ({ xp: 0, days: {} });
const DAY = /^\d{4}-\d{2}-\d{2}$/;

// XP and the number of rounds finished on each day, for the streak and the daily goal.
function loadActivity(value) {
  const days = {};
  if (value?.days && typeof value.days === 'object') {
    for (const [day, rounds] of Object.entries(value.days)) {
      if (DAY.test(day) && safeNumber(rounds) > 0) days[day] = safeNumber(rounds);
    }
  }
  return { xp: safeNumber(value?.xp), days };
}
export function save(storage, data) {
  try {
    storage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
export function updateRecord(data, key, score, streak) {
  const prior = data.records[key] || {};
  return {
    ...data,
    records: {
      ...data.records,
      [key]: {
        ...prior,
        score: Math.max(safeNumber(prior.score), safeNumber(score)),
        streak: Math.max(safeNumber(prior.streak), safeNumber(streak)),
      },
    },
  };
}
export function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

// Remembers a solved Creative Lab mission without touching the rest of the profile.
export function saveLabMission(data, missionId) {
  const prior = data.records.lab || { score: 0, streak: 0 };
  const missions = [...new Set([...(prior.missions || []), missionId])];
  return { ...data, records: { ...data.records, lab: { ...prior, missions } } };
}
