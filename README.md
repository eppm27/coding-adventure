# Coding Adventure

A browser-based coding game where students learn programming concepts through interactive challenges. Built for Years 7–12 and beginner programmers.

![Coding Adventure home screen](docs/screenshots/home.png)

## Play

[Play Coding Adventure](https://coding-adventure-sigma.vercel.app/)

No account or download required.

## Game Modes

### Escape Room

Catch six moving bugs and solve coding questions to restore Bug Forest.

### Choose Your Adventure

Choose Front-End or Back-End, select a difficulty, and solve five scenario-based challenges for a student club website.

### Code Builder

Arrange code blocks with dragging or keyboard controls across three increasingly challenging builds.

### Debug Dash

Find and fix six mistakes in short code snippets, with explanations and unlimited retries.

### Creative Lab

Choose a world and character, then assemble and repeat a safe plan of movement, speech, and color actions.

## Features

- 72 quiz questions with explanations: 12 general, 48 for Adventure and 12 for Debug Dash. The wrong options are real beginner mix-ups, not joke answers.
- 9 Code Builder puzzles across three difficulties, with hints that get more specific each time you miss.
- A wrong answer is crossed out and you try again. The answer is only shown after two misses.
- Scoring: 150 points on the first try, 100 on the second, 50 once the answer has been shown. A streak counts first-try answers in a row.
- Questions and answer order are shuffled every run, with no repeats within a run.
- Personal bests are saved in your browser, separately for each game and for each Adventure path and difficulty.
- Every game works by keyboard and on phones, and the moving bugs stop if your system asks for reduced motion.
- If browser storage is blocked or a question file is missing, the game says so and keeps working.

## How it's built

Plain HTML, CSS and JavaScript modules, with scores saved in localStorage. There's no framework, server, database or build step, so the files deploy as they are to Vercel.

Node.js is only needed for the tests and code checks.

## Run it locally

From the project folder:

```sh
python3 -m http.server 4173 --bind 127.0.0.1
```

Then open [localhost:4173](http://localhost:4173). It needs a local server rather than opening the file directly, because the scripts are JavaScript modules.

## Checks

With Node.js 20.11 or newer:

```sh
npm install
npm test             # game logic tests
npm run check        # every script parses, and every linked file exists
npm run lint         # ESLint
npm run format:check # Prettier
```

The game itself has no dependencies; `npm install` only adds ESLint and Prettier. See [docs/TESTING.md](docs/TESTING.md) for what the tests cover and how to try the failure cases in a browser.

## Screenshots

[Home](docs/screenshots/home.png) · [Escape Room](docs/screenshots/escape-room.png) · [Adventure](docs/screenshots/adventure.png) · [Code Builder](docs/screenshots/code-builder.png) · [Debug Dash](docs/screenshots/debug-dash.png) · [Creative Lab](docs/screenshots/creative-lab.png)

Where the art and fonts come from is in [assets/README.md](assets/README.md). Creative Lab only runs its own fixed list of commands, never code typed by a player.

## Background

Coding Adventure started as a team hackathon project: [Milktea0408/Hackathon](https://github.com/Milktea0408/Hackathon). This is my continuation of it, built with help from AI coding tools. I finished Choose Your Adventure, rewrote the questions, added Code Builder, Debug Dash and Creative Lab, and added scoring, saved progress, keyboard and phone support, and tests.

The team's history is kept in this repo up to commit `c3750cd`. [CONTRIBUTIONS.md](CONTRIBUTIONS.md) sets out what came from the team and what I added. The team's original work stays theirs: no new licence covers it.
