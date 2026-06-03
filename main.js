import {
  STAGES, QUESTIONS_PER_STAGE, DIFFICULTIES, makeProblem, checkAnswer,
  initState, recordCorrect, isRewardStage, finishDay,
  houseView, saveState, loadState,
} from './game.js';
import { countSlots } from './problemView.js';
import { playTone, setMuted, startBgm } from './sound.js';

const $ = (id) => document.getElementById(id);
const rng = Math.random;

let state = loadState() || initState();
let current = null;     // 현재 문제
let wrongCount = 0;     // 현재 문제 오답 횟수
let locked = false;     // 중복 터치 방지
let answerInput = '';

const STAGE_EMOJI = { add: '💎', sub: '🧟', mix: '🐑' };

function opSymbol(op) {
  return op === 'add' ? '➕' : '➖';
}

function makeCountGrid(count, emoji) {
  const grid = document.createElement('div');
  grid.className = 'count-grid';
  grid.setAttribute('aria-label', `${count}개`);

  for (const slot of countSlots(count, emoji)) {
    const cell = document.createElement('span');
    cell.className = slot.filled ? 'count-cell filled' : 'count-cell empty';
    cell.textContent = slot.label;
    grid.appendChild(cell);
  }

  return grid;
}

function makeOperand(count, emoji) {
  const operand = document.createElement('div');
  operand.className = 'operand';

  const label = document.createElement('div');
  label.className = 'operand-label';
  label.textContent = `${count}개`;

  operand.appendChild(makeCountGrid(count, emoji));
  operand.appendChild(label);
  return operand;
}

function renderProblemView(problem, emoji) {
  const problemEl = $('problem');
  problemEl.innerHTML = '';

  const visual = document.createElement('div');
  visual.className = 'problem-visual';
  visual.appendChild(makeOperand(problem.a, emoji));

  const operator = document.createElement('div');
  operator.className = 'operator';
  operator.textContent = opSymbol(problem.op);
  visual.appendChild(operator);
  visual.appendChild(makeOperand(problem.b, emoji));

  const equation = document.createElement('div');
  equation.className = 'equation';
  equation.textContent = `${problem.a} ${problem.op === 'add' ? '+' : '-'} ${problem.b} = ?`;

  problemEl.appendChild(visual);
  problemEl.appendChild(equation);
}

function renderStatus() {
  $('diamonds').textContent = state.diamonds;
  $('animals').textContent = state.animals;
  $('day').textContent = state.day;
  $('mute').textContent = state.muted ? '🔇' : '🔊';
}

function renderAnswerInput() {
  $('answerDisplay').textContent = answerInput || '?';
}

function setStageSkin(stage) {
  document.body.dataset.stage = stage.key;
}

function buildPad() {
  const pad = $('pad');
  pad.innerHTML = '';
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '←', '0', '✓'];
  for (const key of keys) {
    const b = document.createElement('button');
    b.textContent = key;
    b.value = key;
    if (key === '←') b.className = 'utility';
    if (key === '✓') b.className = 'confirm';
    b.addEventListener('click', () => onPadKey(key));
    pad.appendChild(b);
  }
}

function onPadKey(key) {
  if (locked) return;
  startBgm(state.muted);

  if (key === '←') {
    answerInput = answerInput.slice(0, -1);
    renderAnswerInput();
    return;
  }

  if (key === '✓') {
    if (!answerInput) return;
    onGuess(Number(answerInput));
    return;
  }

  if (answerInput.length >= 2) return;
  answerInput = answerInput === '0' ? key : answerInput + key;
  renderAnswerInput();
}

function showProblem() {
  const stage = STAGES[state.stageIndex];
  setStageSkin(stage);
  $('stageTitle').textContent =
    `${stage.name}  (${state.questionInStage + 1}/${QUESTIONS_PER_STAGE})`;
  const emoji = STAGE_EMOJI[stage.op] || '⬛';
  current = makeProblem(stage.op, rng, state.difficulty || 'easy');
  wrongCount = 0;
  locked = false;
  answerInput = '';
  renderAnswerInput();
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  renderProblemView(current, emoji);
}

function onGuess(guess) {
  if (locked) return;

  if (checkAnswer(current, guess)) {
    locked = true;
    playTone('good', state.muted);
    $('feedback').textContent = '와! 맞았어! ⭐';
    $('feedback').className = 'feedback good';
    $('problem').classList.add('sparkle');
    state = recordCorrect(state);
    saveState(state);
    renderStatus();
    setTimeout(() => {
      $('problem').classList.remove('sparkle');
      afterAnswer();
    }, 800);
    return;
  }

  // 오답 처리 (혼내지 않기)
  wrongCount += 1;
  playTone('bad', state.muted);
  if (wrongCount === 1) {
    $('feedback').textContent = '괜찮아, 다시 세어볼까? 🤔';
    $('feedback').className = 'feedback bad';
  } else {
    // 2회 틀리면 정답 알려주고 넘어가기 (막히지 않게)
    locked = true;
    $('feedback').textContent = `정답은 ${current.answer} 이야! 다음에 또 해보자 💪`;
    $('feedback').className = 'feedback bad';
    state = recordCorrect(state); // 진행은 시켜주되 자원은 동일 규칙으로 부여
    saveState(state);
    renderStatus();
    setTimeout(afterAnswer, 1200);
  }
}

function afterAnswer() {
  if (isRewardStage(state)) {
    showReward();
  } else {
    showProblem();
  }
}

function showReward() {
  const stage = STAGES[STAGES.length - 1];
  setStageSkin(stage);
  $('stageTitle').textContent = stage.name;
  $('problem').hidden = true;
  $('answerDisplay').hidden = true;
  $('pad').hidden = true;
  $('feedback').textContent = '';
  $('rewardScreen').hidden = false;
  $('house').textContent = houseView(state.blocks + 1); // 이번에 지어질 모습 미리보기
  $('rewardText').textContent =
    `오늘 모은 것: 💎${state.diamonds}  🐑${state.animals}  — 집을 한 층 더 지었어! 🏠`;
}

function startNextDay() {
  state = finishDay(state);
  saveState(state);
  $('rewardScreen').hidden = true;
  $('problem').hidden = false;
  $('answerDisplay').hidden = false;
  $('pad').hidden = false;
  renderStatus();
  showProblem();
}

function startGame(difficulty) {
  state = { ...initState(), difficulty, muted: state.muted };
  saveState(state);
  $('startScreen').hidden = true;
  $('problem').hidden = false;
  $('answerDisplay').hidden = false;
  $('pad').hidden = false;
  renderStatus();
  showProblem();
}

function renderStartScreen() {
  $('problem').hidden = true;
  $('answerDisplay').hidden = true;
  $('pad').hidden = true;
  $('rewardScreen').hidden = true;
  $('startScreen').hidden = false;
  $('stageTitle').textContent = '난이도 선택';
  $('feedback').textContent = '';
  document.body.dataset.stage = 'day';
}

function init() {
  buildPad();
  renderStatus();
  setMuted(state.muted);
  $('mute').addEventListener('click', () => {
    state = { ...state, muted: !state.muted };
    setMuted(state.muted);
    startBgm(state.muted);
    saveState(state);
    renderStatus();
  });
  $('nextDay').addEventListener('click', startNextDay);
  for (const button of $('difficultyGrid').querySelectorAll('button')) {
    button.addEventListener('click', () => {
      const difficulty = button.dataset.difficulty;
      if (DIFFICULTIES[difficulty]) startGame(difficulty);
    });
  }

  if (!state.difficulty) renderStartScreen();
  else {
    $('startScreen').hidden = true;
    if (isRewardStage(state)) showReward();
    else showProblem();
  }
}

init();
