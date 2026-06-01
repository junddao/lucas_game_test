// rng()는 [0,1) 난수를 반환. 테스트에서 주입 가능하게 인자로 받는다.
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// op: 'add' | 'sub' | 'mix'. 1~10 범위, 받아올림/내림 없음.
export function makeProblem(op, rng) {
  if (op === 'mix') {
    op = rng() < 0.5 ? 'add' : 'sub';
  }
  if (op === 'add') {
    const a = randInt(rng, 1, 9);
    const b = randInt(rng, 1, 10 - a);
    return { a, b, op: 'add', answer: a + b };
  }
  if (op === 'sub') {
    const a = randInt(rng, 2, 10);     // 빼이는 수(큰 수)
    const b = randInt(rng, 1, a);      // 빼는 수
    return { a, b, op: 'sub', answer: a - b };
  }
  throw new Error(`unknown op: ${op}`);
}

export function checkAnswer(problem, guess) {
  return Number(guess) === problem.answer;
}

export const QUESTIONS_PER_STAGE = 3;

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
  };
}
