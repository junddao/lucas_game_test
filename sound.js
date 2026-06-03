// 의존성 없는 간단한 비프음. 정답=밝은 음, 오답=낮은 음.
let muted = false;
let ctx = null;
let bgmTimer = null;
let bgmStep = 0;

export function setMuted(value) {
  muted = !!value;
  if (muted) stopBgm();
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
  if (audio.state === 'suspended') audio.resume().catch(() => {});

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

function playBgmNote(audio, frequency, start, duration, volume) {
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

function tickBgm() {
  const audio = getCtx();
  if (!audio || muted) return;

  const melody = [262, 330, 392, 330, 294, 349, 440, 349];
  const bass = [131, 131, 147, 147, 165, 165, 147, 147];
  const now = audio.currentTime;
  const note = bgmStep % melody.length;

  playBgmNote(audio, bass[note], now, 0.28, 0.035);
  playBgmNote(audio, melody[note], now + 0.03, 0.18, 0.028);
  bgmStep += 1;
}

export function startBgm(isMuted = muted) {
  if (isMuted || bgmTimer) return;
  const audio = getCtx();
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume().catch(() => {});

  tickBgm();
  bgmTimer = window.setInterval(tickBgm, 420);
}

export function stopBgm() {
  if (!bgmTimer) return;
  window.clearInterval(bgmTimer);
  bgmTimer = null;
}
