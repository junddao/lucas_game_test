import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randInt, makeProblem, DIFFICULTIES } from '../game.js';
import { checkAnswer } from '../game.js';
import { initState, STAGES, QUESTIONS_PER_STAGE } from '../game.js';
import { recordCorrect, isRewardStage, finishDay } from '../game.js';
import { houseView } from '../game.js';
import { saveState, loadState, STORAGE_KEY } from '../game.js';

test('randInt: rng 0 → min, rng 0.999 → max', () => {
  assert.equal(randInt(() => 0, 1, 9), 1);
  assert.equal(randInt(() => 0.999, 1, 9), 9);
});

test('makeProblem add: 두 수는 1 이상, 합은 10 이하', () => {
  const realRng = Math.random;
  for (let n = 0; n < 500; n++) {
    const p = makeProblem('add', realRng);
    assert.equal(p.op, 'add');
    assert.ok(p.a >= 1 && p.a <= 9, `a=${p.a}`);
    assert.ok(p.b >= 1, `b=${p.b}`);
    assert.ok(p.a + p.b <= 10, `sum=${p.a + p.b}`);
    assert.equal(p.answer, p.a + p.b);
  }
});

test('makeProblem add: 난이도에 따라 합의 최대값이 달라진다', () => {
  assert.equal(DIFFICULTIES.easy.maxAnswer, 10);
  assert.equal(DIFFICULTIES.normal.maxAnswer, 20);
  assert.equal(DIFFICULTIES.hard.maxAnswer, 50);

  for (const key of Object.keys(DIFFICULTIES)) {
    for (let n = 0; n < 500; n++) {
      const p = makeProblem('add', Math.random, key);
      assert.ok(p.a + p.b <= DIFFICULTIES[key].maxAnswer, `${key}: sum=${p.a + p.b}`);
      assert.equal(p.answer, p.a + p.b);
    }
  }
});

test('makeProblem sub: 결과는 0 이상, 큰 수는 10 이하', () => {
  const realRng = Math.random;
  for (let n = 0; n < 500; n++) {
    const p = makeProblem('sub', realRng);
    assert.equal(p.op, 'sub');
    assert.ok(p.a >= 2 && p.a <= 10, `a=${p.a}`);
    assert.ok(p.b >= 1 && p.b <= p.a, `b=${p.b}, a=${p.a}`);
    assert.ok(p.answer >= 0, `answer=${p.answer}`);
    assert.equal(p.answer, p.a - p.b);
  }
});

test('makeProblem sub: 난이도에 따라 큰 수의 최대값이 달라진다', () => {
  for (const key of Object.keys(DIFFICULTIES)) {
    for (let n = 0; n < 500; n++) {
      const p = makeProblem('sub', Math.random, key);
      assert.ok(p.a <= DIFFICULTIES[key].maxAnswer, `${key}: a=${p.a}`);
      assert.ok(p.b <= p.a, `${key}: b=${p.b}, a=${p.a}`);
      assert.equal(p.answer, p.a - p.b);
    }
  }
});

test('makeProblem mix: rng<0.5면 add, 아니면 sub', () => {
  const addP = makeProblem('mix', () => 0.0);
  assert.equal(addP.op, 'add');
  const subP = makeProblem('mix', () => 0.9);
  assert.equal(subP.op, 'sub');
});

test('checkAnswer: 숫자/문자열 입력 모두 비교', () => {
  const p = { a: 3, b: 4, op: 'add', answer: 7 };
  assert.equal(checkAnswer(p, 7), true);
  assert.equal(checkAnswer(p, '7'), true); // 버튼 value는 문자열일 수 있음
  assert.equal(checkAnswer(p, 6), false);
});

test('STAGES: 4단계(낮/저녁/밤/아침), 마지막은 보상 단계', () => {
  assert.equal(STAGES.length, 4);
  assert.deepEqual(STAGES.map(s => s.op), ['add', 'mix', 'sub', 'reward']);
  assert.equal(STAGES[3].reward, null); // 아침은 문제 없음
});

test('initState: 1일차, 0단계, 자원 0', () => {
  const s = initState();
  assert.equal(s.day, 1);
  assert.equal(s.stageIndex, 0);
  assert.equal(s.questionInStage, 0);
  assert.equal(s.diamonds, 0);
  assert.equal(s.animals, 0);
  assert.equal(s.blocks, 0);
  assert.equal(s.muted, false);
  assert.equal(s.difficulty, null);
  assert.equal(QUESTIONS_PER_STAGE, 3);
});

test('recordCorrect: 정답 시 해당 자원 +1, 문제 인덱스 증가', () => {
  let s = initState(); // day 단계(reward: diamonds)
  s = recordCorrect(s);
  assert.equal(s.diamonds, 1);
  assert.equal(s.questionInStage, 1);
  assert.equal(s.stageIndex, 0); // 아직 같은 단계
});

test('recordCorrect: 3문제 다 맞히면 다음 단계로, 인덱스 리셋', () => {
  let s = initState();
  s = recordCorrect(s);
  s = recordCorrect(s);
  s = recordCorrect(s);
  assert.equal(s.stageIndex, 1);        // 저녁 단계
  assert.equal(s.questionInStage, 0);
  assert.equal(s.diamonds, 3);
});

test('recordCorrect는 원본 상태를 변경하지 않는다(순수)', () => {
  const s = initState();
  const before = JSON.stringify(s);
  recordCorrect(s);
  assert.equal(JSON.stringify(s), before);
});

test('isRewardStage: 아침(stageIndex 3)에서 true', () => {
  const s = { ...initState(), stageIndex: 3 };
  assert.equal(isRewardStage(s), true);
  assert.equal(isRewardStage(initState()), false);
});

test('finishDay: 블록 +1, 날짜 +1, 단계 리셋', () => {
  const s = { ...initState(), stageIndex: 3, blocks: 2, day: 1 };
  const next = finishDay(s);
  assert.equal(next.blocks, 3);
  assert.equal(next.day, 2);
  assert.equal(next.stageIndex, 0);
  assert.equal(next.questionInStage, 0);
});

test('finishDay는 원본 상태를 변경하지 않는다(순수)', () => {
  const s = { ...initState(), stageIndex: 3 };
  const before = JSON.stringify(s);
  finishDay(s);
  assert.equal(JSON.stringify(s), before);
});

test('houseView: 블록 0이면 토대만, 블록이 늘면 🟫 개수 증가(상한까지)', () => {
  const v0 = houseView(0);
  const v3 = houseView(3);
  const count = (s) => (s.match(/🟫/g) || []).length;
  assert.ok(count(v0) >= 1);
  assert.ok(count(v3) > count(v0), 'blocks가 늘면 벽이 더 쌓여야 함');
  // 상한: 매우 큰 값도 폭주하지 않음 (벽 5층×4 + 문 행 width-1=3 = 23)
  assert.equal(count(houseView(999)), 23);
});

test('houseView: 지붕(🔺)이 포함된다', () => {
  assert.ok(houseView(2).includes('🔺'));
});

// 메모리 기반 가짜 storage
function fakeStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
}

test('save → load 라운드트립', () => {
  const store = fakeStorage();
  const s = { ...initState(), diamonds: 5, day: 3 };
  assert.equal(saveState(s, store), true);
  const loaded = loadState(store);
  assert.deepEqual(loaded, s);
  assert.ok(STORAGE_KEY.length > 0);
});

test('저장 데이터 없으면 load는 null', () => {
  assert.equal(loadState(fakeStorage()), null);
});

test('손상된 JSON이면 load는 null(앱이 죽지 않음)', () => {
  const store = fakeStorage();
  store.setItem(STORAGE_KEY, '{깨진 json');
  assert.equal(loadState(store), null);
});

test('setItem이 실패해도 save는 false 반환(throw 안 함)', () => {
  const badStore = { getItem: () => null, setItem: () => { throw new Error('quota'); } };
  assert.equal(saveState(initState(), badStore), false);
});
