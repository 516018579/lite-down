/* 离屏文档：用 Web Audio 合成轻巧的完成/错误提示音。 */
let audioContext = null;

function getContext() {
  if (!audioContext) {
    audioContext = new AudioContext({ latencyHint: 'interactive' });
  }
  return audioContext;
}

function note(context, destination, options) {
  const { frequency, start, duration, type = 'sine', level = 0.16, detune = 0, glide = null } = options;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  if (glide) osc.frequency.exponentialRampToValueAtTime(glide, start + duration);
  osc.detune.value = detune;

  const attack = Math.min(0.018, duration * 0.2);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(level, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function playComplete(context) {
  const now = context.currentTime + 0.02;
  const master = context.createGain();
  master.gain.value = 0.85;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 5200;
  master.connect(filter);
  filter.connect(context.destination);

  const notes = [
    { frequency: 523.25, start: now + 0.0, duration: 0.34, type: 'sine', level: 0.13 },
    { frequency: 659.25, start: now + 0.075, duration: 0.34, type: 'sine', level: 0.12 },
    { frequency: 783.99, start: now + 0.15, duration: 0.42, type: 'triangle', level: 0.085 },
    { frequency: 1046.5, start: now + 0.245, duration: 0.55, type: 'sine', level: 0.1 },
    { frequency: 1318.51, start: now + 0.3, duration: 0.38, type: 'sine', level: 0.035, detune: 4 }
  ];
  notes.forEach((item) => note(context, master, item));
}

function playError(context) {
  const now = context.currentTime + 0.02;
  const master = context.createGain();
  master.gain.value = 0.8;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  master.connect(filter);
  filter.connect(context.destination);

  note(context, master, { frequency: 196, start: now, duration: 0.24, type: 'triangle', level: 0.11 });
  note(context, master, { frequency: 146.83, start: now + 0.15, duration: 0.4, type: 'triangle', level: 0.1, glide: 130 });
  note(context, master, { frequency: 98, start: now + 0.15, duration: 0.5, type: 'sine', level: 0.06 });
}

async function play(kind) {
  try {
    const context = getContext();
    if (context.state === 'suspended') {
      await context.resume();
    }
    if (kind === 'error') playError(context);
    else playComplete(context);
  } catch (error) {
    console.warn('[Lite Down] 提示音播放失败', error);
  }
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.target !== 'offscreen') return;
  if (message.type === 'PING') {
    sendResponse({ ok: true });
    return;
  }
  if (message.type === 'PLAY_SOUND') {
    play(message.kind === 'error' ? 'error' : 'complete');
    sendResponse({ ok: true });
  }
});
