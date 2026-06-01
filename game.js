// rng()는 [0,1) 난수를 반환. 테스트에서 주입 가능하게 인자로 받는다.
export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

// op: 'add' | 'sub' | 'mix'. 1~10 범위, 받아올림/내림 없음.
export function makeProblem(op, rng) {
  if (op === 'add') {
    const a = randInt(rng, 1, 9);
    const b = randInt(rng, 1, 10 - a); // 10 - a >= 1
    return { a, b, op: 'add', answer: a + b };
  }
  throw new Error(`unknown op: ${op}`);
}
