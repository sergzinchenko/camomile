'use strict';

const snow = document.querySelector('.snow');
const snowButton = document.querySelector('#snow');
const musicButton = document.querySelector('#music');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let bloomTimer;

function shine(flake) {
  flake.classList.add('bloom');
  flake.dispatchEvent(new Event('daisy', { bubbles: true }));
  const origin = flake.getBoundingClientRect();
  const radius = Math.min(210, window.innerWidth * .38);
  // Light reaches the nearest snow first. Keep each flake on its own trajectory.
  for (const neighbor of snow.querySelectorAll('i')) {
    if (neighbor.classList.contains('bloom')) continue;
    const rect = neighbor.getBoundingClientRect();
    const distance = Math.hypot(rect.left - origin.left, rect.top - origin.top);
    if (distance > radius) continue;
    neighbor.animate([
      { filter: 'brightness(1) drop-shadow(0 0 0 transparent)' },
      { filter: 'brightness(1.6) drop-shadow(0 0 5px #85eaff) drop-shadow(0 0 3px #fff3ba)', opacity: 1, offset: .35 },
      { filter: 'brightness(1) drop-shadow(0 0 0 transparent)' }
    ], { delay: 650 + distance * 5, duration: 1100, easing: 'ease-out' });
  }
}

// Cover all six areas in a shuffled cycle, including the sky behind the title.
let areas = [];
function nextCrystal(candidates, bounds) {
  if (!areas.length) {
    areas = [0, 1, 2, 3, 4, 5];
    for (let i = areas.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [areas[i], areas[j]] = [areas[j], areas[i]];
    }
  }
  const area = areas.pop();
  const x = (area % 3 + .16 + Math.random() * .68) / 3;
  const y = (area < 3 ? .075 : .42) + Math.random() * .32;
  let best, nearest = Infinity;
  for (const flake of candidates) {
    const rect = flake.getBoundingClientRect();
    const dx = (rect.left - bounds.left) / bounds.width - x;
    const dy = (rect.top - bounds.top) / bounds.height - y;
    const score = dx * dx + dy * dy;
    if (score < nearest) {
      nearest = score;
      best = flake;
    }
  }
  return best;
}

function bloom(source = null) {
  if (!snow.childElementCount) return;
  clearTimeout(bloomTimer);
  const bounds = snow.getBoundingClientRect();
  if (!document.hidden && bounds.bottom > 0 && bounds.top < window.innerHeight) {
    const candidates = [...snow.querySelectorAll('.crystal:not(.bloom)')].filter(flake => {
      const {top, left} = flake.getBoundingClientRect();
      return top > 32 && top < Math.min(window.innerHeight - 64, bounds.top + bounds.height * .76) &&
        left > 22 && left < bounds.width - 50;
    });
    if (source) {
      // The final wave travels outwards from the gift.
      const distance = flake => {
        const rect = flake.getBoundingClientRect();
        return Math.hypot(rect.left - source.left - source.width / 2, rect.top - source.top - source.height / 2);
      };
      candidates.sort((a, b) => distance(a) - distance(b));
      const count = Math.min(candidates.length, 3);
      for (let i = 0; i < count; i++) {
        const flake = candidates[Math.floor(i * candidates.length / count)];
        if (!i) shine(flake);
        else setTimeout(() => {
          if (flake.isConnected && !document.hidden && snow.offsetWidth) shine(flake);
        }, i * 480);
      }
    } else if (candidates.length) {
      shine(nextCrystal(candidates, bounds));
    }
  }
  bloomTimer = setTimeout(bloom, source ? 5800 : 4800 + Math.random() * 1700);
}

snow.addEventListener('animationend', event => {
  if (event.animationName === 'open-petals') event.target.classList.remove('bloom');
});

function setSnow(enabled) {
  snowButton.setAttribute('aria-pressed', String(enabled));
  snowButton.title = enabled ? 'Остановить снегопад' : 'Включить снегопад';
  clearTimeout(bloomTimer);
  snow.replaceChildren();
  if (!enabled) return;
  const crystals = window.innerWidth < 680 ? 15 : 24;
  for (let i = 0; i < 52 + crystals; i++) {
    const flake = document.createElement('i');
    const crystal = i < crystals;
    const duration = (crystal ? 23 : 12) + Math.random() * 12;
    const phase = crystal ? (i + Math.random()) / crystals : Math.random();
    if (crystal) {
      flake.className = 'crystal';
      flake.append(document.createElement('span'));
    } else flake.style.opacity = 0.2 + Math.random() * 0.55;
    const column = (i * 7) % crystals;
    flake.style.left = (crystal ? 5 + (column + Math.random()) * 88 / crystals : Math.random() * 100) + '%';
    flake.style.setProperty('--size', (crystal ? 14 + Math.random() * 9 : 1 + Math.random() * 3) + 'px');
    flake.style.setProperty('--drift', Math.random() * 64 - 32 + 'px');
    flake.style.animationDuration = duration + 's';
    flake.style.animationDelay = -phase * duration + 's';
    snow.append(flake);
  }
  bloomTimer = setTimeout(bloom, 850);
}
setSnow(!reducedMotion.matches);
snowButton.hidden = false;
snowButton.onclick = () => setSnow(!snow.childElementCount);
reducedMotion.addEventListener('change', () => setSnow(!reducedMotion.matches));

// A short music-box waltz, played once and only on request.
let audio;
function stopMusic() {
  if (audio) audio.close();
  audio = null;
  musicButton.setAttribute('aria-pressed', 'false');
  musicButton.title = 'Включить мелодию';
}

function playMusic() {
  if (audio) return stopMusic();
  const context = new AudioContext();
  audio = context;
  musicButton.setAttribute('aria-pressed', 'true');
  musicButton.title = 'Остановить мелодию';
  scheduleWaltz(context, context.currentTime + 0.08, 1, 0, () => {
    if (audio === context) stopMusic();
  });
}

function scheduleWaltz(context, start, volume, transpose, onEnd) {
  const bars = [
    [50, 66, 69, 76, 78], [47, 74, 73, 71], [43, 69, 71, 74, 78], [45, 76, 73],
    [50, 66, 69, 76, 78], [47, 81, 78, 74], [43, 71, 74, 73, 69], [50, 74]
  ];
  bars.forEach(([bass, ...notes], bar) => {
    [bass, ...notes].forEach((note, i) => {
      const t = start + bar * 2.1 + Math.max(0, i - 1) * 0.45;
      const bell = context.createOscillator();
      const gain = context.createGain();
      if (t < context.currentTime) return;
      bell.frequency.value = 440 * 2 ** ((note + transpose - 69) / 12);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume * (i ? 0.085 : 0.055), t + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      bell.connect(gain).connect(context.destination);
      bell.start(t);
      bell.stop(t + 2.5);
      if (onEnd && bar === bars.length - 1 && i === notes.length) bell.onended = onEnd;
    });
  });
}
if (window.AudioContext) {
  musicButton.hidden = false;
  musicButton.onclick = playMusic;
  window.addEventListener('pagehide', stopMusic);
}
