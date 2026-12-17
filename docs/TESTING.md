# Testing

## Automated checks

```sh
npm install
npm test             # 24 tests with Node's built-in test runner
npm run check        # every script parses, and every linked file exists
npm run lint         # ESLint
npm run format:check # Prettier
```

The tests cover the game logic rather than the page:

- **Questions:** every question and debugging challenge is complete and valid, with unique ids, three to four options and one right answer. Selection by path and difficulty never repeats a question within a run.
- **Scoring:** 150, 100, then 50 points by attempt; streaks; a solved question can't score twice; restarting gives a clean run.
- **Code Builder:** puzzles are picked one per difficulty, every block in a puzzle is different, and reordering never mutates the original.
- **Creative Lab:** only the six known commands run, with limits on steps and repeats.
- **Saving:** personal bests only go up and are kept per game and per Adventure path. Blocked, corrupted or full storage doesn't crash the game.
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

## Not covered yet

There's no automated browser test that plays each game from start to finish, and the game hasn't been tried with a screen reader or on a range of real phones.
