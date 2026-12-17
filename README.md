# Coding Adventure

A browser-based coding game where students learn programming concepts through interactive challenges. Built for Years 7–12 and beginner programmers.

![Coding Adventure home screen](docs/screenshots/home.png)

## Play

[Play Coding Adventure](https://coding-adventure-sigma.vercel.app/)

No account or download required.

## The games

### Escape Room

Catch six moving bugs. Each one asks a beginner coding question.

### Choose Your Adventure

Pick front-end or back-end and a level, then answer five questions set around a student club's website.

### Code Builder

Put lines of JavaScript in the right order by dragging or with the keyboard, then see what the finished program prints.

### Debug Dash

Read six short programs, from beginner to advanced, and find the line that breaks each one.

### Creative Lab

Give Pip a list of steps to reach a flag. Three missions build up to needing a loop: the Repeat block runs the next action four times. There's also free play with no goal.

## Features

- 88 quiz questions: 16 general and 12 for each Adventure path and level, plus 15 Debug Dash bugs. The wrong options are real beginner mix-ups, and each one says why it's wrong when you pick it.
- A wrong answer is crossed out and you try again. The answer is only shown after two misses.
- At the end of a round, "Worth another look" lists the questions you missed, with the answers.
- Scoring: 150 points on the first try, 100 on the second, 50 once the answer has been shown. A streak counts first-try answers in a row.
- 9 Code Builder puzzles, with hints that get more specific each time you miss.
- Questions and answer order are shuffled every run, with no repeats within a run.
- Personal bests and solved Lab missions are saved in your browser, separately for each game.
- Every game works by keyboard and on phones, and nothing moves if your system asks for reduced motion.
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
npm run test:e2e     # plays every game in Chrome, at desktop and phone sizes
npm run check        # every script parses, and every linked file exists
npm run lint         # ESLint
npm run format:check # Prettier
```

The game itself has no dependencies; `npm install` only adds ESLint, Prettier and Playwright. The browser tests use the Chrome you already have. GitHub Actions runs all of these on every push. See [docs/TESTING.md](docs/TESTING.md) for what the tests cover and how to try the failure cases in a browser.

## Screenshots

[Home](docs/screenshots/home.png) · [Escape Room](docs/screenshots/escape-room.png) · [Adventure](docs/screenshots/adventure.png) · [Code Builder](docs/screenshots/code-builder.png) · [Debug Dash](docs/screenshots/debug-dash.png) · [Creative Lab](docs/screenshots/creative-lab.png)

Where the art and fonts come from is in [assets/README.md](assets/README.md). Creative Lab only runs its own fixed list of commands, never code typed by a player.

## Background

Coding Adventure started as a team hackathon project: [Milktea0408/Hackathon](https://github.com/Milktea0408/Hackathon). This is my continuation of it, built with help from AI coding tools. I finished Choose Your Adventure, rewrote the questions, added Code Builder, Debug Dash and Creative Lab, and added scoring, saved progress, keyboard and phone support, and tests.

The team's history is kept in this repo up to commit `c3750cd`. [CONTRIBUTIONS.md](CONTRIBUTIONS.md) sets out what came from the team and what I added. The team's original work stays theirs: no new licence covers it.
