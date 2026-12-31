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
let width = 0;
let height = 0;
let stars = [];
let particles = [];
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

function burst(x, y) {
  const colors = ['#ff9aca', '#ffe0b8', '#d69aff', '#ff70b2'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2;
    const speed = 75 + Math.random() * 150;
    particles.push({
      x, y, oldX: x, oldY: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1.2 + Math.random() * 0.8,
      age: 0,
      color,
      size: 1.2 + Math.random() * 1.5
    });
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
  for (const p of particles) {
    p.age += dt;
    p.oldX = p.x;
    p.oldY = p.y;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.pow(0.4, dt);
    p.vy = p.vy * Math.pow(0.4, dt) + 65 * dt;
    context.globalAlpha = Math.max(0, 1 - p.age / p.life);
    context.strokeStyle = p.color;
    context.lineWidth = p.size;
    context.beginPath();
    context.moveTo(p.oldX, p.oldY);
    context.lineTo(p.x, p.y);
    context.stroke();
  }
  context.globalAlpha = 1;
  particles = particles.filter(p => p.age < p.life);
}

function animate(time) {
  draw(time);
  if (!motion.matches) frame = requestAnimationFrame(animate);
}

function syncMotion() {
  cancelAnimationFrame(frame);
  previousTime = 0;
  particles = [];
  if (motion.matches) draw(0);
  else frame = requestAnimationFrame(animate);
}

document.getElementById('fireworks').addEventListener('click', () => {
  const message = document.getElementById('celebration-message');
  message.textContent = 'Here’s to another beautiful year together! ♥';
  if (motion.matches || !context) return;
  burst(width * 0.72, height * 0.25);
  window.setTimeout(() => burst(width * 0.4, height * 0.22), 180);
  window.setTimeout(() => burst(width * 0.85, height * 0.52), 360);
});

window.addEventListener('resize', resize);
motion.addEventListener('change', syncMotion);
resize();
syncMotion();
