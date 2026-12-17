// Plays every game from start to finish in a real browser, on desktop and phone sizes.
import { test, expect } from '@playwright/test';
import { questions } from '../scripts/questions.js';
import { builderChallenges, debugChallenges } from '../scripts/challenges.js';
import { warmUpFor } from '../scripts/warm-up.js';

// Fails the test on any console error or uncaught exception.
test.beforeEach(async ({ page }) => {
  const errors = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  page.errorsSeen = errors;
});
test.afterEach(async ({ page }) => {
  expect(page.errorsSeen, 'console errors').toEqual([]);
});

const answerButton = (scope, text) =>
  scope.locator('.answer').filter({ has: scope.page().getByText(text, { exact: true }) });

// Answers the question on screen. With miss: true it picks two wrong answers first.
async function answer(scope, question, { miss = false } = {}) {
  const right = question.options[question.answer];
  if (miss) {
    const wrong = question.options.filter((o) => o !== right);
    for (const option of wrong.slice(0, 2)) await answerButton(scope, option).click();
    await expect(scope.locator('.answer.is-revealed')).toHaveCount(1);
    await expect(scope.locator('.feedback')).toContainText(`The answer is ${right}.`);
  }
  await answerButton(scope, right).click();
  await expect(scope.locator('.feedback.correct')).toBeVisible();
  await scope.getByRole('button', { name: 'Continue →' }).click();
}

test('home lists five games with sample questions and nothing too small to tap', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.stop')).toHaveCount(5);
  await expect(page.locator('.stop .sample')).toHaveCount(5);
  // A fresh visitor starts at the first game, with nothing earned yet.
  await expect(page.locator('.stop.is-next')).toHaveAttribute('data-level', 'escape');
  await expect(page.locator('#xp-total')).toHaveText('0');
  await expect(page.locator('#goal-text')).toHaveText('0 of 2 done');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  expect(overflow).toBe(false);
  // Every stop's card stays on screen, even on a phone.
  const offscreen = await page.evaluate(() =>
    [...document.querySelectorAll('.stop-card')]
      .map((card) => [card.querySelector('.stop-name').textContent, card.getBoundingClientRect()])
      .filter(([, r]) => r.left < 0 || r.right > document.documentElement.clientWidth)
      .map(([name]) => name),
  );
  expect(offscreen).toEqual([]);
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('a, button')]
      .map((el) => [el.textContent.trim(), el.getBoundingClientRect()])
      .filter(([, r]) => r.width > 0 && (r.width < 44 || r.height < 44))
      .map(([text]) => text),
  );
  expect(small).toEqual([]);
});

test('Escape Room: catch six bugs, miss one twice, and review it at the end', async ({ page }) => {
  await page.goto('/escaperoom.html');
  await page.getByRole('button', { name: /Start/ }).click();
  const dialog = page.locator('dialog');
  for (let n = 1; n <= 6; n++) {
    await page.getByRole('button', { name: `Catch bug ${n}` }).click();
    const title = await dialog.locator('h2').textContent();
    await answer(
      dialog,
      questions.find((q) => q.question === title),
      { miss: n === 1 },
    );
  }
  await expect(page.locator('#result')).toContainText('Bug forest is clear!');
  await expect(page.locator('.review-missed li')).toHaveCount(1);
  await expect(page.locator('.result-stats')).toContainText('800');
  // Five first-try answers: 10 XP for finishing plus 10 for each.
  await expect(page.locator('.xp-earned')).toHaveText('+60 XP · 1-day streak');

  // The path moves on to the next game and the stats count the round.
  await page.goto('/');
  await expect(page.locator('[data-level="escape"]')).toHaveClass(/is-done/);
  await expect(page.locator('.stop.is-next')).toHaveAttribute('data-level', 'adventure');
  await expect(page.locator('#xp-total')).toHaveText('60');
  await expect(page.locator('#day-streak')).toHaveText('1');
  await expect(page.locator('#goal-text')).toHaveText('1 of 2 done');
});

test('Warm-up question explains a wrong answer, then accepts the right one', async ({ page }) => {
  await page.goto('/');
  const warmUp = warmUpFor(new Date());
  const wrong = warmUp.options.find((o) => !o.correct);
  const right = warmUp.options.find((o) => o.correct);
  await expect(page.locator('#warmup-question')).toHaveText(warmUp.question);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#warmup-feedback')).toHaveText('Pick an answer first.');
  await page.getByRole('button', { name: wrong.text, exact: true }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#warmup-feedback')).toContainText(wrong.why);
  await page.getByRole('button', { name: right.text, exact: true }).click();
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.locator('#warmup-feedback')).toHaveText(`Right! ${warmUp.explanation}`);
});

test('Choose Your Adventure: back-end advanced, five questions', async ({ page }) => {
  await page.goto('/chooseyouradventure.html');
  await page.locator('input[value="back-end"]').check({ force: true });
  await page.locator('input[value="advanced"]').check({ force: true });
  await page.getByRole('button', { name: /Start adventure/ }).click();
  for (let n = 0; n < 5; n++) {
    const panel = page.locator('.question-panel');
    const title = await panel.locator('h2').textContent();
    const question = questions.find((q) => q.question === title);
    expect(question.category).toBe('back-end');
    expect(question.difficulty).toBe('advanced');
    await answer(panel, question);
  }
  await expect(page.locator('#result')).toContainText('You reached the summit!');
  await expect(page.locator('.review-missed')).toHaveCount(0);
});

test('Code Builder: put three programs in order and see what they print', async ({ page }) => {
  await page.goto('/codebuilder.html');
  await page.getByRole('button', { name: /Start/ }).click();
  for (let n = 0; n < 3; n++) {
    const prompt = await page.locator('#builder-prompt').textContent();
    const challenge = builderChallenges.find((c) => c.prompt === prompt);
    const wanted = challenge.correctOrder.map((i) => challenge.blocks[i]);
    // Move each block up into place, top to bottom.
    for (let target = 0; target < wanted.length; target++) {
      const current = await page.locator('.code-block code').allTextContents();
      for (let at = current.indexOf(wanted[target]); at > target; at--)
        await page.getByRole('button', { name: `Move block ${at + 1} up` }).click();
    }
    await page.getByRole('button', { name: 'Check answer' }).click();
    await expect(page.locator('.code-output pre')).toHaveText(challenge.output);
    await page.locator('#next-build').click();
  }
  await expect(page.locator('#result')).toBeVisible();
  await expect(page.locator('.result-stats')).toContainText('450');
});

test('Debug Dash: fix six bugs, from beginner to advanced', async ({ page }) => {
  await page.goto('/debugdash.html');
  await page.getByRole('button', { name: /Start/ }).click();
  for (let n = 0; n < 6; n++) {
    const code = await page.locator('.code-snippet code').textContent();
    const panel = page.locator('.question-panel');
    await answer(
      panel,
      debugChallenges.find((d) => d.code === code),
      { miss: n === 5 },
    );
  }
  await expect(page.locator('#result')).toContainText('Nice fixes');
  await expect(page.locator('.review-missed li')).toHaveCount(1);
});

test('Creative Lab: solve all three missions, using Repeat', async ({ page }) => {
  await page.goto('/creativelab.html');
  const add = (label) => page.locator('#lab-add').getByRole('button', { name: label }).click();
  const run = async () => {
    await page.locator('#run').click();
    await expect(page.locator('#stop')).toBeDisabled({ timeout: 15000 });
  };
  const clear = async () => {
    while (await page.locator('#lab-program li').count())
      await page.getByRole('button', { name: 'Remove action 1' }).click();
  };
  for (let i = 0; i < 4; i++) await add('Move right');
  await run();
  await expect(page.locator('#lab-log')).toContainText('Mission 1 solved!');

  await clear();
  await page.getByRole('button', { name: /^Mission 2/ }).click();
  await add('Repeat next ×4');
  await add('Move right');
  await run();
  await expect(page.locator('#lab-log')).toContainText('Mission 2 solved!');

  await clear();
  await page.getByRole('button', { name: /^Mission 3/ }).click();
  for (const action of ['Repeat next ×4', 'Move right', 'Say hello', 'Repeat next ×4'])
    await add(action);
  await add('Move left');
  await run();
  await expect(page.locator('#lab-done')).toBeVisible();

  // Progress survives a reload and shows on the home page.
  await page.goto('/');
  await expect(page.locator('[data-level="lab"] .stop-status')).toHaveText('Done');
  await expect(page.locator('#xp-total')).toHaveText('60');
  await expect(page.locator('#goal-text')).toHaveText('Goal reached. See you tomorrow!');
});
