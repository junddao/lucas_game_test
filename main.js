import {
  STAGES, QUESTIONS_PER_STAGE, makeProblem, checkAnswer,
  initState, recordCorrect, isRewardStage, finishDay,
  houseView, saveState, loadState,
} from './game.js';
import { playTone, setMuted } from './sound.js';

const $ = (id) => document.getElementById(id);
const rng = Math.random;

let state = loadState() || initState();
let current = null;     // 현재 문제
let wrongCount = 0;     // 현재 문제 오답 횟수
let locked = false;     // 중복 터치 방지

const STAGE_EMOJI = { add: '💎', sub: '🧟', mix: '🐑' };

function emojiRow(n, emoji) {
  return emoji.repeat(n);
}

function opSymbol(op) {
  return op === 'add' ? '➕' : '➖';
}

function renderStatus() {
  $('diamonds').textContent = state.diamonds;
  $('animals').textContent = state.animals;
  $('day').textContent = state.day;
  $('mute').textContent = state.muted ? '🔇' : '🔊';
}

function buildPad() {
  const pad = $('pad');
  pad.innerHTML = '';
  for (let i = 0; i <= 10; i++) {
    const b = document.createElement('button');
    b.textContent = String(i);
    b.value = String(i);
    b.addEventListener('click', () => onGuess(i));
    pad.appendChild(b);
  }
}

function showProblem() {
  const stage = STAGES[state.stageIndex];
  $('stageTitle').textContent =
    `${stage.name}  (${state.questionInStage + 1}/${QUESTIONS_PER_STAGE})`;
  const emoji = STAGE_EMOJI[stage.op] || '⬛';
  current = makeProblem(stage.op, rng);
  wrongCount = 0;
  locked = false;
  $('feedback').textContent = '';
  $('feedback').className = 'feedback';
  $('problem').innerHTML =
    `<div>${emojiRow(current.a, emoji)} ${opSymbol(current.op)} ${emojiRow(current.b, emoji)}</div>` +
    `<div style="margin-top:8px">${current.a} ${opSymbol(current.op)} ${current.b} = ?</div>`;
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
  $('stageTitle').textContent = STAGES[STAGES.length - 1].name;
  $('problem').hidden = true;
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
  $('pad').hidden = false;
  renderStatus();
  showProblem();
}

function init() {
  buildPad();
  renderStatus();
  setMuted(state.muted);
  $('mute').addEventListener('click', () => {
    state = { ...state, muted: !state.muted };
    setMuted(state.muted);
    saveState(state);
    renderStatus();
  });
  $('nextDay').addEventListener('click', startNextDay);

  if (isRewardStage(state)) showReward();
  else showProblem();
}

init();
