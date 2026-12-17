# Testing

## Automated checks

```sh
npm install
npm test             # 27 tests with Node's built-in test runner
npm run test:e2e     # 6 browser tests, each run at desktop and phone size
npm run check        # every script parses, and every linked file exists
npm run lint         # ESLint
npm run format:check # Prettier
```

GitHub Actions runs all of these on every push and pull request.

## Logic tests

The Node tests cover the game logic rather than the page:

- **Questions:** every question and debugging challenge is complete and valid, with unique ids, three to four options, one right answer and a reason for each wrong one. Shuffling keeps each reason with its option. Selection never repeats a question within a run.
- **Scoring:** 150, 100, then 50 points by attempt; streaks; a solved question can't score twice; restarting gives a clean run.
- **Code Builder:** puzzles are picked one per difficulty, every block in a puzzle is different, and each puzzle's code really prints the output the game shows.
- **Creative Lab:** only the six known commands run, Repeat runs the next action four times, and each mission accepts only real solutions.
- **Saving:** personal bests only go up and are kept per game and per Adventure path. Solved Lab missions are saved, and unknown ones are dropped. Blocked, corrupted or full storage doesn't crash the game.
- **Escape Room:** the six moving bugs stay inside the play area and never overlap, at phone and desktop widths.

## Trying the failure cases in a browser

```sh
python3 tests/serve-fixtures.py
```

Then open:

- [Reduced motion turned on](http://127.0.0.1:4174/motion/escaperoom.html)
- [Browser storage blocked](http://127.0.0.1:4174/blocked/chooseyouradventure.html)
- [Empty question bank](http://127.0.0.1:4174/empty/escaperoom.html)

The fixture server fakes those browser settings on its own pages only. It runs on your machine and isn't deployed.

## Browser tests

The Playwright tests in `e2e/` open each game in Chrome and play it to the end: Escape Room with one question missed twice, an Adventure path, three Code Builder puzzles, six Debug Dash bugs and all three Creative Lab missions. They check the results screen, the review list, the build output and that progress shows on the home page. They also fail on any console error, and check that nothing on the home page is smaller than 44px to tap.

## Not covered yet

The game hasn't been tried with a screen reader or on a range of real phones.
