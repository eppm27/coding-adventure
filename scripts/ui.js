import { pointsFor } from './game-state.js';

export const $ = (selector) => document.querySelector(selector);
export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
export function focusHeading(container) {
  const heading = container.querySelector('h1, h2');
  if (heading) {
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    if (container.tagName === 'DIALOG') container.scrollTop = 0;
    else container.scrollIntoView({ block: 'start' });
  }
}
// A wrong answer is crossed out and the player tries again. The answer is only revealed after
// two misses, and a revealed answer is worth fewer points (see pointsFor in game-state.js).
export function renderQuestion(container, question, { titleId, onAnswer, onContinue }) {
  container.replaceChildren();
  const scene = element('p', 'scenario', question.scenario);
  const title = element('h2', 'question-title', question.question);
  title.id = titleId;
  const options = element('div', 'answer-options');
  const feedback = element('div', 'feedback');
  feedback.setAttribute('role', 'status');
  feedback.setAttribute('aria-live', 'polite');
  const next = element('button', 'button continue-button', 'Continue →');
  next.hidden = true;
  next.onclick = () => {
    next.disabled = true;
    onContinue();
  };
  let misses = 0;
  let solved = false;
  const buttons = question.options.map((text, index) => {
    const button = element('button', 'answer');
    const key = element('span', 'answer-key', String.fromCharCode(65 + index));
    key.setAttribute('aria-hidden', 'true');
    button.append(key, element('span', '', text));
    button.onclick = () => {
      if (solved || button.getAttribute('aria-disabled') === 'true') return;
      const correct = onAnswer(index);
      if (correct) {
        solved = true;
        feedback.className = 'feedback correct';
        feedback.replaceChildren(
          element('strong', '', `Correct! +${pointsFor(misses + 1)} points`),
          element('p', '', question.explanation),
        );
        button.classList.add('is-correct');
        buttons.forEach((b) => {
          b.disabled = true;
        });
        next.hidden = false;
        next.focus();
        return;
      }
      misses++;
      button.classList.add('is-wrong');
      button.setAttribute('aria-disabled', 'true');
      feedback.className = 'feedback incorrect';
      // Say why this option is wrong, so a miss still teaches something.
      const why = question.why?.[index];
      if (misses < 2) {
        feedback.replaceChildren(
          element('strong', '', 'Not quite.'),
          ...(why ? [element('p', '', why)] : []),
          element('p', 'retry-note', 'That one’s crossed out. Have another go.'),
        );
        return;
      }
      buttons[question.answer].classList.add('is-revealed');
      feedback.replaceChildren(
        element('strong', '', 'Not quite.'),
        ...(why ? [element('p', '', why)] : []),
        element('p', 'reveal', `The answer is ${question.options[question.answer]}.`),
        element('p', '', question.explanation),
        element('p', 'retry-note', 'Choose it to carry on.'),
      );
    };
    options.append(button);
    return button;
  });
  container.append(scene, title, options, feedback, next);
}
