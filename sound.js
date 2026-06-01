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
