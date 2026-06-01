# 마인크래프트 덧셈·뺄셈 게임 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 7살 아이가 마인크래프트 테마("스티브의 하루")로 1~10 범위 덧셈·뺄셈을 배우는, 모바일 브라우저에서 동작하는 웹 게임을 만든다.

**Architecture:** 순수 로직(문제 생성·정답 판정·상태 진행·저장)을 `game.js`(ES 모듈)로 분리해 Node 내장 테스트 러너로 단위 테스트하고, UI는 `index.html`이 `game.js`를 모듈로 불러와 화면·터치 입력·피드백을 담당한다. 빌드 도구·외부 라이브러리 없음.

**Tech Stack:** 순수 HTML / CSS / JavaScript(ES 모듈), 테스트는 Node 내장 `node:test`, 로컬 실행/배포는 정적 파일(`python3 -m http.server` 또는 GitHub Pages).

> **설계 대비 변경점**: 설계 문서는 "단일 HTML 파일"을 명시했으나, 학습용 게임에서 계산 로직의 정확성이 중요하므로 테스트 가능하도록 순수 로직을 `game.js`로 분리한다. 빌드/의존성이 없다는 점은 동일하며 배포 난이도도 같다.

---

## File Structure

- `package.json` — `{"type":"module"}` 한 줄. Node가 `.js`를 ES 모듈로 해석하게 함 (의존성 없음).
- `game.js` — 순수 로직: 문제 생성기, 정답 판정, 게임 상태 전이, 보상, 집 모양, 저장/불러오기. 브라우저와 Node 양쪽에서 import 가능.
- `index.html` — UI 셸: 상태바, 문제 영역, 숫자 패드, 피드백, 집 화면. `game.js`를 `<script type="module">`로 사용.
- `styles.css` — 모바일 우선 반응형 스타일, 큰 터치 버튼, 블록풍 디자인.
- `test/game.test.mjs` — `game.js` 순수 로직 단위 테스트.
- `README.md` — 실행/배포 방법.

각 파일은 하나의 책임만 진다. 로직(`game.js`)과 표현(`index.html`/`styles.css`)을 분리해 로직을 독립적으로 테스트한다.

---

### Task 1: 프로젝트 셋업 + 덧셈 문제 생성기 (첫 실패 테스트)

**Files:**
- Create: `package.json`
- Create: `game.js`
- Test: `test/game.test.mjs`

- [ ] **Step 1: package.json 생성**

```json
{
  "name": "minecraft-math-game",
  "version": "1.0.0",
  "type": "module",
  "private": true
}
```

- [ ] **Step 2: 실패하는 테스트 작성**

`test/game.test.mjs`:

```javascript
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randInt, makeProblem } from '../game.js';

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
```

- [ ] **Step 3: 테스트 실행해서 실패 확인**

Run: `node --test`
Expected: FAIL — `game.js`에 `randInt`/`makeProblem`이 없어서 import 에러.

- [ ] **Step 4: 최소 구현 작성**

`game.js`:

```javascript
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
```

- [ ] **Step 5: 테스트 실행해서 통과 확인**

Run: `node --test`
Expected: PASS (3 tests).

- [ ] **Step 6: 커밋**

```bash
git add package.json game.js test/game.test.mjs
git commit -m "feat: add addition problem generator"
```

---

### Task 2: 뺄셈 + 혼합(mix) 문제 생성기

**Files:**
- Modify: `game.js`
- Test: `test/game.test.mjs`

- [ ] **Step 1: 실패하는 테스트 추가**

`test/game.test.mjs` 끝에 추가:

```javascript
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
```

- [ ] **Step 2: 테스트 실행해서 실패 확인**

Run: `node --test`
Expected: FAIL — `sub`에서 `unknown op` throw.

- [ ] **Step 3: 구현 추가**

`game.js`의 `makeProblem`을 아래로 교체:

```javascript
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
```

> mix는 add/sub로 치환되므로 `mix(() => 0.0)`은 add 분기(rng()<0.5)로 가고, 이후 `randInt`가 같은 rng를 재호출한다. 위 테스트는 반환된 `op`만 검증한다.

- [ ] **Step 4: 테스트 실행해서 통과 확인**

Run: `node --test`
Expected: PASS (5 tests).

- [ ] **Step 5: 커밋**

```bash
git add game.js test/game.test.mjs
git commit -m "feat: add subtraction and mixed problem generation"
```

---

### Task 3: 정답 판정

**Files:**
- Modify: `game.js`
- Test: `test/game.test.mjs`

- [ ] **Step 1: 실패하는 테스트 추가**

```javascript
import { checkAnswer } from '../game.js';

test('checkAnswer: 숫자/문자열 입력 모두 비교', () => {
  const p = { a: 3, b: 4, op: 'add', answer: 7 };
  assert.equal(checkAnswer(p, 7), true);
  assert.equal(checkAnswer(p, '7'), true); // 버튼 value는 문자열일 수 있음
  assert.equal(checkAnswer(p, 6), false);
});
```

> 상단의 import 줄에 `checkAnswer`를 추가하거나 위처럼 별도 import 줄을 둔다(중복 import 가능).

- [ ] **Step 2: 테스트 실행해서 실패 확인**

Run: `node --test`
Expected: FAIL — `checkAnswer` 미정의.

- [ ] **Step 3: 구현 추가**

`game.js`에 추가:

```javascript
export function checkAnswer(problem, guess) {
  return Number(guess) === problem.answer;
}
```

- [ ] **Step 4: 테스트 실행해서 통과 확인**

Run: `node --test`
Expected: PASS (6 tests).

- [ ] **Step 5: 커밋**

```bash
git add game.js test/game.test.mjs
git commit -m "feat: add answer checking"
```

---

### Task 4: 게임 상태 초기화 + 단계 정의

**Files:**
- Modify: `game.js`
- Test: `test/game.test.mjs`

- [ ] **Step 1: 실패하는 테스트 추가**

```javascript
import { initState, STAGES, QUESTIONS_PER_STAGE } from '../game.js';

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
  assert.equal(QUESTIONS_PER_STAGE, 3);
});
```

- [ ] **Step 2: 테스트 실행해서 실패 확인**

Run: `node --test`
Expected: FAIL — `initState`/`STAGES`/`QUESTIONS_PER_STAGE` 미정의.

- [ ] **Step 3: 구현 추가**

`game.js`에 추가:

```javascript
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
```

- [ ] **Step 4: 테스트 실행해서 통과 확인**

Run: `node --test`
Expected: PASS (8 tests).

- [ ] **Step 5: 커밋**

```bash
git add game.js test/game.test.mjs
git commit -m "feat: add game state and stage definitions"
```

---

### Task 5: 진행 로직 — 정답 기록 + 단계/하루 전이

**Files:**
- Modify: `game.js`
- Test: `test/game.test.mjs`

- [ ] **Step 1: 실패하는 테스트 추가**

```javascript
import { recordCorrect, isRewardStage, finishDay } from '../game.js';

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
```

- [ ] **Step 2: 테스트 실행해서 실패 확인**

Run: `node --test`
Expected: FAIL — `recordCorrect`/`isRewardStage`/`finishDay` 미정의.

- [ ] **Step 3: 구현 추가**

`game.js`에 추가:

```javascript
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
    next.stageIndex = state.stageIndex + 1; // 다음 단계 (마지막은 아침=보상)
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
```

- [ ] **Step 4: 테스트 실행해서 통과 확인**

Run: `node --test`
Expected: PASS (13 tests).

- [ ] **Step 5: 커밋**

```bash
git add game.js test/game.test.mjs
git commit -m "feat: add progression logic (record correct, finish day)"
```

---

### Task 6: 집 모양 렌더링 헬퍼

**Files:**
- Modify: `game.js`
- Test: `test/game.test.mjs`

- [ ] **Step 1: 실패하는 테스트 추가**

```javascript
import { houseView } from '../game.js';

test('houseView: 블록 0이면 토대만, 블록이 늘면 🟫 개수 증가(상한까지)', () => {
  const v0 = houseView(0);
  const v3 = houseView(3);
  const count = (s) => (s.match(/🟫/g) || []).length;
  assert.ok(count(v0) >= 1);
  assert.ok(count(v3) > count(v0), 'blocks가 늘면 벽이 더 쌓여야 함');
  // 상한: 매우 큰 값도 폭주하지 않음
  assert.ok(count(houseView(999)) <= 30);
});

test('houseView: 지붕(🔺)이 포함된다', () => {
  assert.ok(houseView(2).includes('🔺'));
});
```

- [ ] **Step 2: 테스트 실행해서 실패 확인**

Run: `node --test`
Expected: FAIL — `houseView` 미정의.

- [ ] **Step 3: 구현 추가**

`game.js`에 추가:

```javascript
// 집 그림을 여러 줄 문자열로 만든다. blocks가 클수록 벽이 높아진다(최대 5층).
export function houseView(blocks) {
  const width = 4;
  const wallRows = Math.max(1, Math.min(blocks + 1, 5)); // 1~5층
  const roof = '🔺'.repeat(width);
  const wall = '🟫'.repeat(width);
  const rows = [roof];
  for (let i = 0; i < wallRows; i++) rows.push(wall);
  rows.push('🚪'.padEnd(width, '🟫')); // 문 달린 1층
  return rows.join('\n');
}
```

> `width=4`, `wallRows≤5`, 마지막 줄 1칸이 문이므로 🟫 최대 개수 = 4(지붕은 🔺) → 벽 4*5 + 문줄 3 = 23 ≤ 30. 상한 테스트 통과.

- [ ] **Step 4: 테스트 실행해서 통과 확인**

Run: `node --test`
Expected: PASS (15 tests).

- [ ] **Step 5: 커밋**

```bash
git add game.js test/game.test.mjs
git commit -m "feat: add house rendering helper"
```

---

### Task 7: 저장/불러오기 (localStorage 추상화)

**Files:**
- Modify: `game.js`
- Test: `test/game.test.mjs`

- [ ] **Step 1: 실패하는 테스트 추가**

```javascript
import { saveState, loadState, STORAGE_KEY } from '../game.js';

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
```

- [ ] **Step 2: 테스트 실행해서 실패 확인**

Run: `node --test`
Expected: FAIL — `saveState`/`loadState`/`STORAGE_KEY` 미정의.

- [ ] **Step 3: 구현 추가**

`game.js`에 추가:

```javascript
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
```

- [ ] **Step 4: 테스트 실행해서 통과 확인**

Run: `node --test`
Expected: PASS (19 tests).

- [ ] **Step 5: 커밋**

```bash
git add game.js test/game.test.mjs
git commit -m "feat: add save/load with storage abstraction"
```

---

### Task 8: UI 셸 (index.html) + 스타일 (styles.css)

**Files:**
- Create: `index.html`
- Create: `styles.css`

> 이 단계는 화면 구조와 스타일만 만든다(로직 연결은 Task 9). 수동 확인.

- [ ] **Step 1: styles.css 작성**

```css
* { box-sizing: border-box; }
html, body {
  margin: 0;
  height: 100%;
  font-family: -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif;
  background: #87ceeb;
  color: #2b2b2b;
  -webkit-user-select: none;
  user-select: none;
}
#app {
  max-width: 480px;
  margin: 0 auto;
  min-height: 100%;
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.statusbar {
  display: flex;
  justify-content: space-between;
  font-size: 18px;
  font-weight: 700;
  background: #5a3d2b;
  color: #fff;
  padding: 10px 14px;
  border-radius: 12px;
}
.stage-title { font-size: 22px; font-weight: 800; text-align: center; }
.problem {
  font-size: 40px;
  text-align: center;
  line-height: 1.4;
  background: #fff;
  border: 4px solid #5a3d2b;
  border-radius: 16px;
  padding: 18px;
  min-height: 120px;
  word-break: break-word;
}
.feedback { text-align: center; font-size: 22px; font-weight: 700; min-height: 30px; }
.feedback.good { color: #1a8c2a; }
.feedback.bad { color: #c0392b; }
.pad {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}
.pad button {
  font-size: 28px;
  font-weight: 800;
  padding: 16px 0;
  border: none;
  border-radius: 14px;
  background: #7cb342;
  color: #fff;
  cursor: pointer;
  touch-action: manipulation;
}
.pad button:active { transform: translateY(2px); filter: brightness(0.92); }
.house {
  white-space: pre;
  font-size: 24px;
  text-align: center;
  line-height: 1.1;
}
.center-screen { text-align: center; font-size: 24px; }
.big-btn {
  font-size: 24px; font-weight: 800; padding: 16px 24px;
  border: none; border-radius: 16px; background: #f39c12; color: #fff; cursor: pointer;
}
.muted-toggle { background: none; border: none; font-size: 22px; cursor: pointer; }
.sparkle { animation: pop 0.4s ease; }
@keyframes pop { 0% { transform: scale(0.6); } 60% { transform: scale(1.15); } 100% { transform: scale(1); } }
```

- [ ] **Step 2: index.html 작성 (정적 골격)**

```html
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <title>스티브의 하루 - 더하기 빼기</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div id="app">
    <div class="statusbar">
      <span>💎 <span id="diamonds">0</span></span>
      <span>🐑 <span id="animals">0</span></span>
      <span>📅 <span id="day">1</span>일</span>
      <button class="muted-toggle" id="mute" title="소리 켜기/끄기">🔊</button>
    </div>

    <div class="stage-title" id="stageTitle">☀️ 낮 - 광물 캐기</div>
    <div class="feedback" id="feedback"></div>
    <div class="problem" id="problem"></div>
    <div class="pad" id="pad"></div>

    <div class="center-screen" id="rewardScreen" hidden>
      <div class="house" id="house"></div>
      <p id="rewardText"></p>
      <button class="big-btn" id="nextDay">다음 날로 ➡️</button>
    </div>
  </div>

  <script type="module" src="main.js"></script>
</body>
</html>
```

- [ ] **Step 3: 빈 main.js 생성(다음 태스크에서 채움)**

```bash
printf '// wired up in Task 9\n' > main.js
```

- [ ] **Step 4: 정적 서버로 화면 확인**

Run: `python3 -m http.server 8000`
브라우저에서 `http://localhost:8000` 열기.
Expected: 상태바(💎 0 / 🐑 0 / 📅 1일 / 🔊), "☀️ 낮 - 광물 캐기" 제목, 빈 문제 박스가 보임. 콘솔 에러 없음(404 없음).

- [ ] **Step 5: 커밋**

```bash
git add index.html styles.css main.js
git commit -m "feat: add UI shell and styles"
```

---

### Task 9: UI ↔ 로직 연결 (main.js) — 문제 출제·입력·피드백

**Files:**
- Modify: `main.js`

> 핵심 동작: 이모지 시각화, 0~10 버튼, 정답/오답 피드백(좌절 방지: 1회 오답→힌트, 2회 오답→정답 공개 후 진행), 단계/하루 전이, 저장. 수동 확인.

- [ ] **Step 1: main.js 작성**

```javascript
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
  $('stageTitle').textContent = STAGES[3].name;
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
```

> 주의: `playTone`/`setMuted`는 Task 10에서 만드는 `sound.js`에서 온다. Task 10을 먼저 적용하거나, 임시로 `main.js` 상단의 sound import를 주석 처리하고 `playTone`/`setMuted`를 빈 함수로 두면 단독 확인 가능. 순서대로 진행하면 Task 10에서 채워진다.

- [ ] **Step 2: 임시 sound 스텁으로 단독 확인(선택)**

Task 10을 아직 안 했다면, 임시로 `sound.js`를 만들어 확인:

```bash
printf 'export function playTone(){} export function setMuted(){}\n' > sound.js
```

- [ ] **Step 3: 브라우저에서 한 판 플레이 확인**

Run: `python3 -m http.server 8000` → `http://localhost:8000`
Expected:
- 낮 단계 문제가 이모지(💎)와 숫자로 표시됨
- 정답 누르면 "와! 맞았어! ⭐" + 💎 카운트 증가
- 일부러 틀리면 1회째 "다시 세어볼까?", 2회째 정답 공개 후 진행
- 3문제 풀면 저녁(🐑)→밤(🧟)으로 단계 전환
- 밤까지 끝나면 집 화면 + "다음 날로" 버튼, 누르면 📅 일수 증가하고 다시 낮부터
- 새로고침해도 진행이 유지됨(localStorage)

- [ ] **Step 4: 커밋**

```bash
git add main.js sound.js
git commit -m "feat: wire UI to game logic"
```

---

### Task 10: 효과음 (Web Audio) + 음소거

**Files:**
- Create/Modify: `sound.js`

- [ ] **Step 1: sound.js 작성(스텁 대체)**

```javascript
// 의존성 없는 간단한 비프음. 정답=밝은 음, 오답=낮은 음.
let muted = false;
let ctx = null;

export function setMuted(value) {
  muted = !!value;
}

function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

export function playTone(kind, isMuted = muted) {
  if (isMuted) return;
  const audio = getCtx();
  if (!audio) return;
  // 모바일: 사용자 터치 이후에 호출되므로 resume 가능
  if (audio.state === 'suspended') audio.resume();

  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.connect(gain);
  gain.connect(audio.destination);

  if (kind === 'good') {
    osc.frequency.setValueAtTime(660, audio.currentTime);
    osc.frequency.setValueAtTime(880, audio.currentTime + 0.1);
  } else {
    osc.frequency.setValueAtTime(200, audio.currentTime);
  }
  gain.gain.setValueAtTime(0.2, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25);
  osc.start();
  osc.stop(audio.currentTime + 0.26);
}
```

- [ ] **Step 2: 브라우저에서 소리 확인**

Run: `python3 -m http.server 8000` → `http://localhost:8000`
Expected: 정답 시 밝은 "삑↑" 음, 오답 시 낮은 음. 🔊 버튼 누르면 🔇로 바뀌고 소리 안 남. 새로고침 후에도 음소거 상태 유지.

- [ ] **Step 3: 커밋**

```bash
git add sound.js
git commit -m "feat: add sound effects with mute toggle"
```

---

### Task 11: README + 배포 안내, 전체 점검

**Files:**
- Create: `README.md`

- [ ] **Step 1: README.md 작성**

```markdown
# 스티브의 하루 — 더하기·빼기 게임

마인크래프트 테마로 1~10 덧셈·뺄셈을 배우는 웹 게임 (7살 대상).

## 로컬에서 실행
```bash
python3 -m http.server 8000
# 브라우저에서 http://localhost:8000 열기
```

## 핸드폰에서 하기
- 같은 와이파이라면: PC에서 위 서버를 켜고, 폰 브라우저에서 `http://<PC-IP>:8000`
- 또는 GitHub Pages 등 무료 정적 호스팅에 `index.html`, `game.js`, `main.js`, `sound.js`, `styles.css`를 올리고 링크 접속

## 테스트
```bash
node --test
```

## 구성
- `game.js` — 순수 게임 로직(테스트 대상)
- `main.js` — 화면/입력 연결
- `sound.js` — 효과음
- `index.html` / `styles.css` — UI
```

- [ ] **Step 2: 전체 테스트 실행**

Run: `node --test`
Expected: 모든 테스트 PASS (19개).

- [ ] **Step 3: 전체 플레이 점검 체크리스트**

`http://localhost:8000`에서:
- [ ] 낮→저녁→밤→집짓기 한 사이클 완주
- [ ] 정답/오답 피드백, 힌트, 정답 공개 동작
- [ ] 💎/🐑/📅 카운터 갱신
- [ ] 집이 날마다 한 층씩 성장
- [ ] 새로고침 후 진행 유지
- [ ] 음소거 토글 동작

- [ ] **Step 4: 커밋**

```bash
git add README.md
git commit -m "docs: add README with run and deploy instructions"
```

---

## Self-Review

**1. 스펙 커버리지**
- 게임 흐름(낮/저녁/밤/아침) → Task 4(STAGES), Task 5(진행), Task 9(화면) ✅
- 난이도 1~10, 받아올림/내림 없음 → Task 1·2(생성기 + 불변식 테스트) ✅
- 이모지 시각화 + 0~10 터치 버튼 → Task 8·9 ✅
- 좌절 방지(1회 힌트/2회 정답공개) → Task 9 ✅
- 단일 파일/무빌드/무의존성 → 빌드 없음, 의존성 없음(설계 대비 로직 분리 변경점 명시) ✅
- 이모지·블록풍, 공식 에셋 미사용 → Task 6·8(이모지/CSS) ✅
- localStorage 저장/이어하기 → Task 7·9 ✅
- 효과음 + 음소거 → Task 10 ✅
- 집 성장 → Task 6(houseView), Task 9(showReward/finishDay) ✅

**2. 플레이스홀더 점검**: 모든 코드 단계에 실제 코드 포함. "TODO/적절히 처리" 없음. ✅

**3. 타입/이름 일관성**: `state` 필드(day, stageIndex, questionInStage, diamonds, animals, blocks, muted)가 Task 4 정의와 5·7·9에서 일치. `STAGES[].op/reward/name/emoji` 일관. 함수 시그니처(`makeProblem(op,rng)`, `recordCorrect(state)`, `finishDay(state)`, `houseView(blocks)`, `saveState(state,storage)`, `loadState(storage)`, `checkAnswer(problem,guess)`, `playTone(kind,isMuted)`, `setMuted(value)`) 전 태스크 일치. ✅

> 알려진 단순화: 2회 오답 시에도 `recordCorrect`로 자원을 부여한다(학습 동기 유지·좌절 방지 목적). 정답을 못 맞혀도 진행시키는 의도된 설계이며 체크리스트에 명시됨.
