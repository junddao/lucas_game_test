// rng()는 [0,1) 난수를 반환. 테스트에서 주입 가능하게 인자로 받는다.
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export const DIFFICULTIES = {
  easy: { name: '쉬움', maxAnswer: 10 },
  normal: { name: '보통', maxAnswer: 20 },
  hard: { name: '어려움', maxAnswer: 50 },
};

function difficultyConfig(difficulty) {
  return DIFFICULTIES[difficulty] || DIFFICULTIES.easy;
}

// op: 'add' | 'sub' | 'mix'. 난이도별 maxAnswer 안에서 음수 없는 문제를 만든다.
export function makeProblem(op, rng, difficulty = 'easy') {
  if (op === 'mix') {
    op = rng() < 0.5 ? 'add' : 'sub';
  }
  const { maxAnswer } = difficultyConfig(difficulty);
  if (op === 'add') {
    const a = randInt(rng, 1, maxAnswer - 1);
    const b = randInt(rng, 1, maxAnswer - a);
    return { a, b, op: 'add', answer: a + b };
  }
  if (op === 'sub') {
    const a = randInt(rng, 2, maxAnswer); // 빼이는 수(큰 수)
    const b = randInt(rng, 1, a);      // 빼는 수
    return { a, b, op: 'sub', answer: a - b };
  }
  throw new Error(`unknown op: ${op}`);
}

export function checkAnswer(problem, guess) {
  return Number(guess) === problem.answer;
}

export const QUESTIONS_PER_STAGE = 3;
export const HOUSE_WIDTH = 4;

// reward: 정답 시 늘어나는 자원 키. 'reward' op 단계(아침)는 문제 없이 보상만.
export const STAGES = [
  { key: 'day',     name: '☀️ 낮 - 광물 캐기',   op: 'add', reward: 'diamonds', emoji: '💎' },
  { key: 'evening', name: '🌆 저녁 - 동물 키우기', op: 'mix', reward: 'animals',  emoji: '🐑' },
  { key: 'night',   name: '🌙 밤 - 좀비 막기',    op: 'sub', reward: 'diamonds', emoji: '🧟' },
  { key: 'morning', name: '🌄 아침 - 집 짓기',    op: 'reward', reward: null,    emoji: '🏠' },
];

export function initState() {
  return {
    day: 1,
    stageIndex: 0,
    questionInStage: 0,
    diamonds: 0,
    animals: 0,
    blocks: 0,
    muted: false,
    difficulty: null,
  };
}

export function isRewardStage(state) {
  return STAGES[state.stageIndex].op === 'reward';
}

// 정답 처리: 순수 함수. 새 상태를 반환한다.
export function recordCorrect(state) {
  const stage = STAGES[state.stageIndex];
  const next = { ...state };
  if (stage.reward === 'diamonds') next.diamonds += 1;
  else if (stage.reward === 'animals') next.animals += 1;

  next.questionInStage = state.questionInStage + 1;
  if (next.questionInStage >= QUESTIONS_PER_STAGE) {
    next.questionInStage = 0;
    next.stageIndex = Math.min(state.stageIndex + 1, STAGES.length - 1); // 다음 단계 (마지막은 아침=보상)
  }
  return next;
}

// 하루 마무리: 아침(보상) 단계에서 호출. 집 블록 +1, 다음 날로.
export function finishDay(state) {
  return {
    ...state,
    blocks: state.blocks + 1,
    day: state.day + 1,
    stageIndex: 0,
    questionInStage: 0,
  };
}

export const STORAGE_KEY = 'mc-math-save';

export function saveState(state, storage = globalThis.localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false; // localStorage 없음/용량초과 등 → 게임은 계속 동작
  }
}

export function loadState(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// 집 그림을 여러 줄 문자열로 만든다. blocks가 클수록 벽이 높아진다(최대 5층).
export function houseView(blocks) {
  const width = HOUSE_WIDTH;
  const wallRows = Math.max(1, Math.min(blocks + 1, 5)); // 1~5층
  const roof = '🔺'.repeat(width);
  const wall = '🟫'.repeat(width);
  const rows = [roof];
  for (let i = 0; i < wallRows; i++) rows.push(wall);
  rows.push('🚪' + '🟫'.repeat(width - 1)); // 문 달린 1층
  return rows.join('\n');
}
