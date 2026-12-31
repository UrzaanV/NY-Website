const svgNS = 'http://www.w3.org/2000/svg';
const contours = document.getElementById('contours');
for (let i = 0; i < 19; i++) {
  const scale = 0.96 - i * 0.043;
  const ring = document.createElementNS(svgNS, 'use');
  ring.setAttribute('href', '#heart-shape');
  ring.setAttribute('transform', `translate(210 190) scale(${scale}) translate(-210 -190)`);
  contours.appendChild(ring);
}

const letter = document.getElementById('letter');
const openLetter = document.getElementById('open-letter');
openLetter.addEventListener('click', () => letter.showModal());
document.getElementById('close-letter').addEventListener('click', () => letter.close());
letter.addEventListener('click', event => {
  if (event.target === letter) {
    const bounds = letter.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) letter.close();
  }
});
letter.addEventListener('close', () => openLetter.focus());

const canvas = document.getElementById('celebration');
const context = canvas.getContext('2d');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const soundToggle = document.getElementById('sound-toggle');
let soundEnabled = true;
let audioContext;
let masterGain;
let noiseBuffer;
let width = 0;
let height = 0;
let stars = [];
let particles = [];
let flashes = [];
let timers = [];
let frame = 0;
let previousTime = 0;

function resize() {
  width = window.innerWidth;
  height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  if (!context) return;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(130, Math.round(width * height / 8500));
  stars = Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: Math.random() * 1.2 + 0.35,
    phase: Math.random() * Math.PI * 2
  }));
  if (motion.matches) draw(0);
}

const palettes = [
  ['#ff82bd', '#ffc4de', '#ffe4b8'],
  ['#d28bff', '#f4b7ff', '#ffe4b8'],
  ['#ffc477', '#ffe7b5', '#ff9bbd'],
  ['#ff72b5', '#ffadd2', '#e2b6ff']
];

function addSpark(x, y, vx, vy, color, life, size, canCrackle = false) {
  particles.push({ x, y, vx, vy, color, life, size, age: 0, canCrackle, cracked: false });
}

function burst(x, y, scale, paletteIndex) {
  if (particles.length > 2400) return;
  const palette = palettes[paletteIndex % palettes.length];
  flashes.push({ x, y, age: 0, scale });
  const count = Math.round(85 * scale);
  // Two shells give each burst a bright center and a wider falling crown.
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2 + Math.random() * 0.045;
    const speed = (95 + Math.random() * 125) * scale;
    addSpark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
      palette[i % palette.length], 1.45 + Math.random() * 0.9,
      1.2 + Math.random() * 1.8, i % 4 === 0);
  }
  for (let i = 0; i < 32; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = (35 + Math.random() * 80) * scale;
    addSpark(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
      palette[2], 0.65 + Math.random() * 0.6, 1.5 + Math.random());
  }
}

function draw(time) {
  if (!context) return;
  const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.04) : 0;
  previousTime = time;
  context.clearRect(0, 0, width, height);
  for (const star of stars) {
    const alpha = motion.matches ? 0.45 : 0.4 + Math.sin(time / 1100 + star.phase) * 0.23;
    context.beginPath();
    context.fillStyle = `rgba(255, 220, 236, ${alpha})`;
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  }
  context.save();
  context.globalCompositeOperation = 'lighter';
  for (const flash of flashes) {
    flash.age += dt;
    const radius = Math.max(1, (1 - flash.age / 0.32) * 35 * flash.scale);
    const glow = context.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, radius);
    glow.addColorStop(0, 'rgba(255, 232, 195, 0.9)');
    glow.addColorStop(1, 'rgba(255, 128, 192, 0)');
    context.fillStyle = glow;
    context.fillRect(flash.x - radius, flash.y - radius, radius * 2, radius * 2);
  }
  flashes = flashes.filter(flash => flash.age < 0.32);
  // New crackles are added after the loop to keep each frame bounded.
  const sparks = [];
  for (const p of particles) {
    p.age += dt;
    const oldX = p.x;
    const oldY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const drag = Math.pow(0.52, dt);
    p.vx *= drag;
    p.vy = p.vy * drag + 76 * dt;
    const fade = Math.max(0, 1 - p.age / p.life);
    if (p.canCrackle && !p.cracked && p.age > 0.4) {
      p.cracked = true;
      for (let i = 0; i < 3; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 18 + Math.random() * 45;
        sparks.push({ x: p.x, y: p.y, vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed, color: '#ffe8c8', life: 0.35 + Math.random() * 0.4,
          size: 1.2, age: 0, canCrackle: false, cracked: true });
      }
    }
    context.globalAlpha = fade * 0.8;
    context.strokeStyle = p.color;
    context.lineWidth = p.size;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(oldX - p.vx * 0.035, oldY - p.vy * 0.035);
    context.lineTo(p.x, p.y);
    context.stroke();
    context.globalAlpha = fade;
    context.fillStyle = p.color;
    context.beginPath();
    context.arc(p.x, p.y, p.size * 0.65, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
  particles = particles.filter(p => p.age < p.life).concat(sparks).slice(-2600);
}

function animate(time) {
  draw(time);
  if (!motion.matches) frame = requestAnimationFrame(animate);
}

function syncMotion() {
  cancelAnimationFrame(frame);
  timers.forEach(clearTimeout);
  timers = [];
  previousTime = 0;
  particles = [];
  flashes = [];
  if (motion.matches) draw(0);
  else frame = requestAnimationFrame(animate);
}

// Sound is synthesized only after a click, with a soft boom and short crackles.
function prepareAudio() {
  if (!soundEnabled) return false;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return false;
  try {
    if (!audioContext) {
      audioContext = new Audio();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.22;
      const compressor = audioContext.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 5;
      masterGain.connect(compressor);
      compressor.connect(audioContext.destination);
      const length = audioContext.sampleRate * 2;
      noiseBuffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
      const samples = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) samples[i] = Math.random() * 2 - 1;
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

function playFirework(at, strength) {
  if (!audioContext || !soundEnabled) return;
  const noise = audioContext.createBufferSource();
  noise.buffer = noiseBuffer;
  const filter = audioContext.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1100, at);
  filter.frequency.exponentialRampToValueAtTime(140, at + 0.5);
  const envelope = audioContext.createGain();
  envelope.gain.setValueAtTime(0.001, at);
  envelope.gain.exponentialRampToValueAtTime(strength, at + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.001, at + 0.65);
  noise.connect(filter);
  filter.connect(envelope);
  envelope.connect(masterGain);
  noise.start(at, Math.random() * 0.5);
  noise.stop(at + 0.7);
  const boom = audioContext.createOscillator();
  const boomGain = audioContext.createGain();
  boom.frequency.setValueAtTime(105, at);
  boom.frequency.exponentialRampToValueAtTime(42, at + 0.22);
  boomGain.gain.setValueAtTime(0.001, at);
  boomGain.gain.exponentialRampToValueAtTime(strength * 0.5, at + 0.015);
  boomGain.gain.exponentialRampToValueAtTime(0.001, at + 0.28);
  boom.connect(boomGain);
  boomGain.connect(masterGain);
  boom.start(at);
  boom.stop(at + 0.3);
  for (let i = 0; i < 9; i++) {
    const pop = audioContext.createBufferSource();
    pop.buffer = noiseBuffer;
    const high = audioContext.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 2400 + Math.random() * 2200;
    const gain = audioContext.createGain();
    const start = at + 0.12 + Math.random() * 0.65;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(strength * (0.12 + Math.random() * 0.2), start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.045);
    pop.connect(high);
    high.connect(gain);
    gain.connect(masterGain);
    pop.start(start, Math.random() * 1.5, 0.05);
  }
}

soundToggle.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute('aria-pressed', String(soundEnabled));
  soundToggle.textContent = soundEnabled ? 'Sound on' : 'Sound off';
  if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(soundEnabled ? 0.22 : 0, audioContext.currentTime, 0.02);
  }
});

document.getElementById('fireworks').addEventListener('click', () => {
  timers.forEach(clearTimeout);
  timers = [];
  document.getElementById('celebration-message').textContent = 'Here’s to another beautiful year together! ♥';
  const audioReady = prepareAudio();
  const positions = [
    [0, 0.76, 0.26, 1.05],
    [180, 0.32, 0.22, 0.85],
    [360, 0.88, 0.50, 0.9],
    [570, 0.52, 0.17, 0.8],
    [790, 0.19, 0.46, 0.8],
    [1020, 0.69, 0.36, 1.15]
  ];
  const start = audioReady ? audioContext.currentTime + 0.03 : 0;
  positions.forEach(([delay, x, y, scale], index) => {
    if (audioReady && index < 4) playFirework(start + delay / 1000, 0.42 * scale);
    if (motion.matches || !context) return;
    const fire = () => burst(width * x, height * y, scale, index);
    if (delay === 0) fire();
    else timers.push(window.setTimeout(fire, delay));
  });
});

window.addEventListener('resize', resize);
motion.addEventListener('change', syncMotion);
resize();
syncMotion();
