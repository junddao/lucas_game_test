import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randInt, makeProblem } from '../game.js';
import { checkAnswer } from '../game.js';

// 결정적 테스트를 위해 가짜 rng(고정 시퀀스)를 쓴다.
function seqRng(values) {
  let i = 0;
  return () => values[i++ % values.length];
}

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
