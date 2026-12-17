'use strict';

(() => {
  const byId = id => document.getElementById(id);
  const story = byId('story');
  const player = byId('player');
  const pause = byId('pause');
  const sound = byId('sound');
  const frames = story.querySelectorAll('.scene');
  const canvas = story.querySelector('canvas');
  const pen = canvas.getContext('2d');
  const progress = story.querySelector('progress');
  const scenes = [
    [0, 'Лето в Москве', '#306473'],
    [12, 'В нашей команде', '#674627'],
    [29, 'Последний рабочий день', '#174c89'],
    [44, 'Пора домой', '#473558']
  ];
  const lines = [
    [0, 'Однажды летом в одном из московских парков выросла ромашка.'],
    [5.8, 'Это была я. Тогда я ещё не знала, что стану частью вашей команды.'],
    [12, 'А потом Сергей подарил мне восемь волшебных лепестков.'],
    [17, 'Так я стала Ромашкой, вашим помощником с искусственным интеллектом.'],
    [23, 'Вместе мы разбирались в документах, писали код и искали решения.'],
    [29, 'А в декабре я задумалась. Что подарить вам на Новый год?'],
    [35, 'И тут за окном закружились снежинки. Такие знакомые лепестки!'],
    [40, 'Я поняла. Я могу подарить вам время.'],
    [44, 'Время позвонить родным, достать с антресолей ёлочные игрушки…'],
    [49.5, 'И собраться за одним столом с теми, по кому так соскучились.'],
    [55, 'Счастливого Нового Года! А с работой я помогу в январе.']
  ];
  let elapsed = 0, last = 0, animation, line = -1, scene = -1;
  let playing = false, audible = true, music, utterance;
  const speech = window.speechSynthesis;
  speech?.getVoices();

  function silence() {
    if (utterance) {
      speech.cancel();
      if (speech.paused) speech.resume();
    }
    utterance = null;
    music?.close();
    music = null;
  }

  function narrate() {
    if (!audible || !speech || !window.SpeechSynthesisUtterance) return;
    const voices = speech.getVoices().filter(v => /^ru\b/i.test(v.lang) && v.localService);
    if (!voices.length) return;
    if (utterance) speech.cancel();
    utterance = new SpeechSynthesisUtterance(lines[line][1]);
    utterance.lang = 'ru-RU';
    utterance.voice = voices.find(v => /irina|milena|katya|ирина|милена|катя/i.test(v.name)) || voices[0];
    utterance.rate = 1.07;
    speech.speak(utterance);
  }

  function soundtrack() {
    if (!audible || !window.AudioContext) return;
    music = new AudioContext();
    [0, 5, 0].forEach((key, index) => {
      scheduleWaltz(music, music.currentTime + 0.1 + 20 * index - elapsed, 0.36, key);
    });
  }

  // The four painted panels share the same 452 × 845 coordinate system.
  // Pollen gathers around the flower, then the eight rays grow ice branches.
  canvas.width = 904;
  canvas.height = 1690;
  pen.scale(2, 2);
  const clamp = x => Math.max(0, Math.min(1, x));
  const seeds = Array.from({length: 78}, (_, i) => ({
    x: Math.random() * 452, y: Math.random() * 845,
    speed: 14 + Math.random() * 38, phase: i * 2.4
  }));
  function crystal(x, y, radius, angle, ice) {
    pen.save();
    pen.translate(x, y);
    pen.rotate(angle);
    pen.strokeStyle = ice ? '#efffff' : '#fff1aa';
    pen.lineWidth = Math.max(1, radius / 80);
    pen.beginPath();
    for (let i = 0; i < 8; i++) {
      pen.rotate(Math.PI / 4);
      pen.moveTo(0, 0);
      pen.lineTo(0, radius);
      if (ice) {
        for (const step of [0.48, 0.71]) {
          pen.moveTo(-radius * .15, radius * (step + .16));
          pen.lineTo(0, radius * step);
          pen.lineTo(radius * .15, radius * (step + .16));
        }
      }
    }
    pen.stroke();
    pen.restore();
  }

  function draw(t) {
    pen.clearRect(0, 0, 452, 845);
    const still = reducedMotion.matches;
    frames.forEach((frame, i) => {
      if (i) frame.style.opacity = still ? Number(t >= scenes[i][0]) : clamp(t - scenes[i][0] + .5);
    });
    if (still) return;
    const winter = t >= 29;
    const pull = clamp((t - 8) / 3.5) * clamp((15 - t) / 3);
    const cy = 490 - 235 * clamp((t - 11.5) / 1.2);
    pen.save();
    pen.globalCompositeOperation = 'lighter';
    for (const {x, y, speed, phase} of seeds) {
      const wind = 16 * Math.sin(t * .8 + phase);
      const px = x + wind;
      const py = (y + (winter ? (t - 29) : -t) * speed + 1690) % 845;
      pen.globalAlpha = .52 + .35 * Math.sin(t * 2 + phase);
      if (winter && speed > 41) {
        crystal(px, py, speed / 5, phase + t * .45, true);
      } else {
        pen.fillStyle = winter ? '#caeaff' : '#ffcc66';
        pen.beginPath();
        pen.arc(px + (230 - px) * pull, py + (cy - py) * pull, speed / 23, 0, 2 * Math.PI);
        pen.fill();
      }
    }
    if (t > 12 && t < 28) {
      const a = Math.floor((t - 12) / 2) * Math.PI / 4 - Math.PI / 2;
      const k = (t - 12) % 2 / 2;
      pen.globalAlpha = Math.sin(k * Math.PI) * .85;
      crystal(230 + 132 * Math.cos(a), 253 + 132 * Math.sin(a), 20, t, false);
    }
    if (t > 27 && t < 34) {
      pen.globalAlpha = clamp((34 - t) / 3) * .9;
      crystal(241, 252, 206 * clamp((t - 27) / 3), 0, true);
    }
    for (const [at, x, y] of [[12, 230, cy], [29, 241, 252], [44, 236, 262]]) {
      const intensity = Math.max(0, 1 - Math.abs(t - at));
      if (!intensity) continue;
      pen.globalAlpha = intensity;
      const halo = pen.createRadialGradient(x, y, 0, x, y, 360);
      halo.addColorStop(0, '#fffbdc');
      halo.addColorStop(1, '#ffc84700');
      pen.fillStyle = halo;
      pen.fillRect(0, 0, 452, 845);
    }
    pen.restore();
  }

  function update() {
    const current = scenes.findLastIndex(([at]) => elapsed >= at);
    if (current !== scene) {
      scene = current;
      byId('season').textContent = scenes[scene][1];
      story.style.setProperty('--glow', scenes[scene][2]);
    }
    const next = lines.findLastIndex(([at]) => elapsed >= at);
    if (next !== line) {
      line = next;
      byId('caption').textContent = lines[line][1];
      narrate();
    }
    progress.value = elapsed;
    draw(elapsed);
  }

  function tick(now) {
    if (!playing) return;
    if (now - last >= 1000 / 30) {
      elapsed += (now - last) / 1000;
      last = now;
      if (elapsed >= progress.max) return finish();
      update();
    }
    animation = requestAnimationFrame(tick);
  }

  function setPlaying(value) {
    playing = value;
    cancelAnimationFrame(animation);
    pause.textContent = value ? 'Пауза' : 'Дальше';
    pause.title = value ? 'Приостановить сказку' : 'Продолжить сказку';
    if (value) {
      last = performance.now();
      if (music) music.resume();
      else soundtrack();
      if (utterance && speech.paused) speech.resume();
      update();
      animation = requestAnimationFrame(tick);
    } else {
      music?.suspend();
      if (utterance) speech.pause();
    }
  }

  function start() {
    stopMusic();
    silence();
    story.hidden = false;
    byId('intro').hidden = true;
    player.hidden = false;
    elapsed = 0;
    line = scene = -1;
    window.scrollTo({top: 0, behavior: 'instant'});
    pause.focus({preventScroll: true});
    setPlaying(true);
  }

  function finish() {
    playing = false;
    cancelAnimationFrame(animation);
    silence();
    story.hidden = true;
    byId('cover').focus({preventScroll: true});
    window.scrollTo({top: 0, behavior: 'instant'});
  }

  sound.onclick = () => {
    audible = !audible;
    sound.setAttribute('aria-pressed', String(audible));
    sound.textContent = audible ? 'Звук' : 'Без звука';
    sound.title = audible ? 'Выключить музыку и голос' : 'Включить музыку и голос';
    if (!audible) silence();
    else if (playing) {
      soundtrack();
      if (elapsed - lines[line][0] < 1) narrate();
    }
  };
  pause.onclick = () => setPlaying(!playing);
  byId('start').onclick = byId('restart').onclick = byId('replay').onclick = start;
  byId('skip').onclick = finish;
  byId('replay').hidden = false;
  // The card is the landing page. The story starts on request.
  if (location.hash === '#story') story.hidden = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) setPlaying(false);
  });
  window.addEventListener('pagehide', () => {
    if (playing) setPlaying(false);
    silence();
  });
  window.addEventListener('hashchange', () => {
    if (!story.hidden && ['#letter', '#cover'].includes(location.hash)) finish();
  });
})();
