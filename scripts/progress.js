export const levels = [
  { id: 'escape', number: 1, name: 'Escape Room', file: 'escaperoom.html', color: 'blue' },
  {
    id: 'adventure',
    number: 2,
    name: 'Choose Your Adventure',
    file: 'chooseyouradventure.html',
    color: 'green',
  },
  { id: 'builder', number: 3, name: 'Code Builder', file: 'codebuilder.html', color: 'orange' },
  { id: 'debug', number: 4, name: 'Debug Dash', file: 'debugdash.html', color: 'purple' },
  { id: 'lab', number: 5, name: 'Creative Lab', file: 'creativelab.html', color: 'coral' },
];
export function completedLevels(profile) {
  return levels
    .filter((level) =>
      Object.entries(profile.records).some(
        ([key, record]) =>
          (record.completed === true || record.score > 0) &&
          (key === level.id || (level.id === 'adventure' && key.startsWith('adventure:'))),
      ),
    )
    .map((level) => level.id);
}
export function markLevelComplete(profile, key) {
  return {
    ...profile,
    records: {
      ...profile.records,
      [key]: { score: 0, streak: 0, ...profile.records[key], completed: true },
    },
  };
}

// Each game scores on its own scale, so best scores are shown per game, never compared.
// Adventure keeps a record per path and difficulty; its best is the highest of those.
export function bestScore(profile, levelId) {
  return Math.max(
    0,
    ...Object.entries(profile.records)
      .filter(
        ([key]) => key === levelId || (levelId === 'adventure' && key.startsWith('adventure:')),
      )
      .map(([, record]) => record.score || 0),
  );
}

// ---- Daily activity: XP, the day streak and today's goal ----
export const DAILY_GOAL = 2;
const KEEP_DAYS = 60;

// The local calendar day, e.g. '2026-12-17'.
export function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function previousDay(date) {
  const day = new Date(date);
  day.setDate(day.getDate() - 1);
  return day;
}

// Records one finished round (or Creative Lab mission) and the XP it earned.
export function logRound(profile, xp, date = new Date()) {
  const activity = profile.activity || { xp: 0, days: {} };
  const today = dayKey(date);
  const kept = Object.keys(activity.days)
    .sort()
    .slice(-KEEP_DAYS + 1)
    .map((day) => [day, activity.days[day]]);
  const days = Object.fromEntries(kept);
  days[today] = (days[today] || 0) + 1;
  return { ...profile, activity: { xp: activity.xp + Math.max(0, Math.round(xp)), days } };
}

export function roundsOn(profile, date = new Date()) {
  return profile.activity?.days[dayKey(date)] || 0;
}

// Days in a row with at least one round. A streak stays alive until a whole day is missed,
// so yesterday's streak still shows this morning.
export function dayStreak(profile, date = new Date()) {
  const days = profile.activity?.days || {};
  let day = days[dayKey(date)] ? date : previousDay(date);
  let streak = 0;
  while (days[dayKey(day)]) {
    streak++;
    day = previousDay(day);
  }
  return streak;
}

// XP for a finished quiz or puzzle round: 10 for finishing, 10 more per first-try answer.
export const roundXp = (firstTryCorrect) => 10 + 10 * firstTryCorrect;
export const MISSION_XP = 20;

// The first game on the path that isn't finished yet, or null when all five are.
export function nextLevel(completed) {
  return levels.find((level) => !completed.includes(level.id))?.id ?? null;
}
