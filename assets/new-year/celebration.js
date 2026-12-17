'use strict';

(() => {
  const cover = document.getElementById('cover');
  const sky = cover.querySelector('.sky');
  const snow = cover.querySelector('.snow');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const countdown = document.getElementById('countdown');
  const canvas = document.getElementById('fireworks');
  const music = document.getElementById('music');
  const fortune = document.getElementById('fortune');
  const fortuneButton = document.getElementById('fortune-button');

  const fortunes = [
    'Весной вы вспомните о давней идее. На этот раз рядом окажется человек, который скажет «Давай попробуем».',
    'В 2027 году в вашем календаре появится любимая традиция. Начнётся она с приглашения на чай.',
    'Вас ждёт поездка, из которой вы привезёте новую мечту и совершенно неожиданный рецепт.',
    'Однажды вы отложите телефон ради долгой прогулки. Именно тогда и придёт решение старой задачи.',
    'В этом году вы чему-то научите новичка. Чуть позже он удивит вас своей находкой.',
    'У одного вашего «когда-нибудь» появится точная дата. Держите чемодан под рукой!',
    'В новом году вы найдёте занятие, ради которого захочется вставать пораньше даже в субботу.',
    'Обычный разговор за кофе положит начало делу, которым вы будете гордиться в декабре.',
    'В этом году вы услышите любимую песню в новом месте. С тех пор она будет напоминать вам о счастливом дне.',
    'Вас ждёт встреча со старым другом. Спустя пять минут покажется, что расстались только вчера.',
    'Одна маленькая автоматизация вернёт вам десятки свободных вечеров. Я уже готова помочь!',
    'Летом вы откроете красивое место совсем рядом с домом. И ещё не раз приведёте туда друзей.',
    'В 2027 году у вас появится повод собрать за одним столом тех, кто давно не виделся.',
    'Вы возьмётесь за дело, которое казалось сложным, а к осени уже будете объяснять другим, как это просто.',
    'Ваше доброе слово однажды попадёт точно в цель. Через несколько месяцев вы узнаете, как много оно значило.',
    'В новом году один спонтанный выходной станет историей, которую захочется рассказывать снова и снова.'
  ];
  const fortuneKey = 'new-year-2027.fortune.v1';
  let chosen;
  function prediction() {
    try {
      const saved = localStorage.getItem(fortuneKey);
      if (saved && fortunes.includes(saved)) chosen = saved;
    } catch { /* The same choice still lasts for this page visit. */ }
    if (!chosen) {
      chosen = fortunes[Math.floor(Math.random() * fortunes.length)];
      try { localStorage.setItem(fortuneKey, chosen); } catch {}
    }
    return chosen;
  }
  fortuneButton.hidden = false;
  fortuneButton.onclick = () => {
    document.getElementById('fortune-text').textContent = prediction();
    if (!fortune.open) fortune.showModal();
  };

  // Keep the CSS fall intact. A spring adds a temporary offset to each flake.
  const drifting = new Map();
  const pointer = { x: 0, y: 0, aimX: 0, aimY: 0 };
  let windFrame = 0, lastFrame = 0, lastMove = 0, lastSpark = 0;

  function sparkle(x, y) {
    const rect = sky.getBoundingClientRect();
    const star = document.createElement('span');
    star.className = 'snow-spark';
    star.style.left = (x - rect.left) + 'px';
    star.style.top = (y - rect.top) + 'px';
    star.style.setProperty('--drift-x', (Math.random() * 38 - 19) + 'px');
    star.style.setProperty('--lift', -(12 + Math.random() * 28) + 'px');
    star.style.setProperty('--size', (5 + Math.random() * 8) + 'px');
    star.addEventListener('animationend', () => star.remove(), {once: true});
    sky.append(star);
  }

  function resetFlake(flake) {
    flake.style.translate = '';
    flake.style.filter = '';
  }

  function stopWind() {
    cancelAnimationFrame(windFrame);
    windFrame = 0;
    drifting.forEach((state, flake) => resetFlake(flake));
    drifting.clear();
    sky.querySelectorAll('.snow-spark').forEach(star => star.remove());
  }

  function wind(now) {
    if (calm.matches || !snow.childElementCount || document.hidden) return stopWind();
    const dt = Math.max(.001, Math.min(.033, (now - lastFrame) / 1000));
    lastFrame = now;
    const age = Math.max(0, now - lastMove);
    const strength = Math.exp(-Math.max(0, age - 240) / 260);
    const smoothing = 1 - Math.exp(-16 * dt);
    const mx = (pointer.aimX - pointer.x) * smoothing;
    const my = (pointer.aimY - pointer.y) * smoothing;
    pointer.x += mx;
    pointer.y += my;
    const carry = Math.min(.033 / dt, 28 / (Math.hypot(mx, my) || 1));
    const radius = Math.min(205, window.innerWidth * .4);
    const damping = Math.exp(-13 * dt);

    // Batch the reads before writing any transforms, even on touch screens.
    if (age < 1250) {
      for (const flake of snow.querySelectorAll('i')) {
        const rect = flake.getBoundingClientRect();
        let state = drifting.get(flake);
        const dx = rect.left + rect.width / 2 - (state?.x || 0) - pointer.x;
        const dy = rect.top + rect.height / 2 - (state?.y || 0) - pointer.y;
        const distance2 = (dx * dx + dy * dy) / (radius * radius);
        if (distance2 >= 1) continue;
        if (!state) {
          state = { x: 0, y: 0, vx: 0, vy: 0 };
          drifting.set(flake, state);
        }
        // Radial push, a gentle swirl, and a little of the pointer's momentum.
        const weight = strength * (1 - distance2) ** 2;
        state.tx = weight * (.44 * dx - .76 * dy + mx * carry);
        state.ty = weight * (.44 * dy + .76 * dx + my * carry - 12);
      }
    }
    if (age < 130 && now - lastSpark > 65 && (Math.hypot(mx, my) > .35 || !lastSpark)) {
      sparkle(pointer.x, pointer.y);
      lastSpark = now;
    }

    for (const [flake, state] of drifting) {
      state.vx = (state.vx + (state.tx - state.x) * 105 * dt) * damping;
      state.vy = (state.vy + (state.ty - state.y) * 105 * dt) * damping;
      state.x += state.vx * dt;
      state.y += state.vy * dt;
      state.tx = state.ty = 0;
      const offset = Math.hypot(state.x, state.y);
      if (!flake.isConnected || (offset < .07 && Math.hypot(state.vx, state.vy) < .7)) {
        resetFlake(flake);
        drifting.delete(flake);
        continue;
      }
      flake.style.translate = state.x.toFixed(2) + 'px ' + state.y.toFixed(2) + 'px';
      flake.style.filter = 'drop-shadow(0 0 5px rgb(146 235 255 / ' + Math.min(.95, offset / 28) + '))';
    }
    windFrame = age < 1250 || drifting.size ? requestAnimationFrame(wind) : 0;
  }

  function gust(event) {
    if (calm.matches || !snow.childElementCount || event.isPrimary === false) return;
    lastMove = performance.now();
    pointer.aimX = event.clientX;
    pointer.aimY = event.clientY;
    if (!windFrame) {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      lastFrame = lastMove;
      lastSpark = 0;
      windFrame = requestAnimationFrame(wind);
    }
  }
  cover.addEventListener('pointermove', gust, {passive: true});
  cover.addEventListener('pointerdown', gust, {passive: true});
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopWind(); });
  document.getElementById('snow').addEventListener('click', stopWind);
  calm.addEventListener('change', stopWind);

  // Eight glints follow the eight petals independently of the ice crystal.
  snow.addEventListener('daisy', event => {
    if (calm.matches) return;
    const ring = document.createElement('b');
    ring.className = 'petal-stars';
    for (let i = 0; i < 8; i++) {
      const glint = document.createElement('em');
      glint.style.setProperty('--angle', (45 * i) + 'deg');
      glint.style.setProperty('--lag', (0.45 + (i * 3 % 8) * .17) + 's');
      ring.append(glint);
    }
    event.target.append(ring);
    setTimeout(() => ring.remove(), 4600);
  });

  // Two cloven hoof marks at each step from the sheep towards the door.
  const path = [[1360,854],[1314,873],[1265,858],[1235,826],[1192,804],
    [1180,767],[1150,741],[1160,709],[1196,698],[1215,675]];
  const tracks = cover.querySelector('.tracks');
  path.forEach(([x, y], i) => {
    const print = document.createElement('i');
    const [nx, ny] = path[i + 1] || [1235, 644];
    print.style.left = x / 1671 * 100 + '%';
    print.style.top = y / 941 * 100 + '%';
    print.style.width = (1.7 - .08 * i) + '%';
    print.style.rotate = (Math.atan2(ny - y, nx - x) + Math.PI / 2) + 'rad';
    print.style.animationDelay = (i * .56) + 's';
    tracks.append(print);
  });

  function meteor() {
    if (!document.hidden && !calm.matches && cover.getBoundingClientRect().bottom > 0) {
      const star = document.createElement('span');
      star.className = 'meteor';
      star.style.left = (43 + 37 * Math.random()) + '%';
      sky.append(star);
      setTimeout(() => star.remove(), 2600);
    }
    setTimeout(meteor, 14000 + Math.random() * 18000);
  }
  setTimeout(meteor, 4200);

  // Local time drives both the light over the snow and the clock on the house.
  function daylight(now) {
    const hour = now.getHours() + now.getMinutes() / 60;
    const soft = (center, width) => Math.max(0, 1 - Math.abs(hour - center) / width);
    return {
      sun: Math.max(0, Math.min(1, (hour - 7) / 3, (17 - hour) / 3)),
      dawn: soft(7.5, 2),
      dusk: soft(17, 2.5)
    };
  }
  function timeLeft(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const days = Math.floor(total / 86400);
    const fields = [Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60];
    return (days ? days + ' дн. ' : '') + fields.map(n => String(n).padStart(2, '0')).join(':');
  }

  // Bell partials have independent decay times, from the hum to the short metallic strike.
  let bells;
  const beat = 1.65;
  const length = 11 * beat + 4.5;
  function ringBells() {
    if (!window.AudioContext) return;
    try {
      bells = new AudioContext();
      const ctx = bells;
      const start = ctx.currentTime + .06;
      const partials = [[.5,.045,4.2],[1,.09,3.8],[1.194,.038,2.9],[1.51,.021,2.1],
        [2,.031,1.7],[2.75,.017,.9],[3.02,.013,.62],[4.18,.009,.32],[5.3,.005,.14]];
      for (let strike = 0; strike < 12; strike++) {
        const at = start + strike * beat;
        for (const [ratio, amplitude, decay] of partials) {
          const tone = ctx.createOscillator();
          const gain = ctx.createGain();
          tone.frequency.value = 196 * ratio;
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(amplitude, at + .009);
          gain.gain.exponentialRampToValueAtTime(.00001, at + decay);
          tone.connect(gain).connect(ctx.destination);
          tone.start(at);
          tone.stop(at + decay);
        }
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch { /* Visual celebration also works when the device blocks audio. */ }
  }

  let raf, endTimer;
  function fireworks() {
    const ctx = canvas.getContext('2d');
    if (!ctx || calm.matches) return;
    canvas.hidden = false;
    const start = performance.now();
    const colors = ['#ffe2a0','#93eaff','#ffd7ee','#fff5d4','#a2ffdc'];
    const particles = [];
    let last = 0, index = 0, w, h;
    function frame(now) {
      if (calm.matches || document.hidden) { canvas.hidden = true; return; }
      if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        const dpr = Math.min(devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
      }
      const elapsed = (now - start) / 1000;
      const dt = Math.min(.055, elapsed - last);
      last = elapsed;
      ctx.clearRect(0, 0, w, h);
      if (index < 12 && elapsed >= index * beat) {
        const x = w * ((index % 2 ? .54 : .12) + .32 * Math.random());
        const y = h * (.13 + Math.random() * .24);
        const speed = Math.min(w * .43, h * .31);
        for (let i = 0; i < 80; i++) {
          const angle = 2 * Math.PI * i / 80 + Math.random() * .065;
          const v = speed * (.45 + Math.random() * .68);
          particles.push({x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
            color: colors[i % 4 ? index % colors.length : 3], life: 1.15 + Math.random() * 1.6});
        }
        index++;
      }
      const drag = Math.exp(-1.25 * dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= dt;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        p.vx *= drag;
        p.vy = p.vy * drag + 85 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = Math.min(1, p.life) * .85;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * .065, p.y - p.vy * .065);
        ctx.stroke();
      }
      if (elapsed < length) raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  const caption = countdown.querySelector('small');
  const display = countdown.querySelector('time');
  const previewTitle = 'Посмотреть салют и послушать двенадцать ударов курантов';
  let active = false;
  function stop() {
    clearTimeout(endTimer);
    cancelAnimationFrame(raf);
    canvas.hidden = true;
    if (bells) bells.close().catch(() => {});
    bells = null;
    active = false;
    countdown.setAttribute('aria-pressed', 'false');
    countdown.title = previewTitle;
    cover.classList.remove('celebrating');
  }
  function celebrate() {
    if (active) stop();
    if (music.getAttribute('aria-pressed') === 'true') music.click();
    active = true;
    countdown.title = 'Остановить куранты и салют';
    countdown.setAttribute('aria-pressed', 'true');
    cover.classList.add('celebrating');
    endTimer = setTimeout(stop, length * 1000);
    fireworks();
    ringBells();
  }
  countdown.onclick = () => active ? stop() : celebrate();
  music.addEventListener('click', () => { if (active) stop(); });
  countdown.hidden = false;
  let previous, welcomed = false, lightingMinute;
  function tick() {
    if (document.hidden) return;
    const now = new Date();
    const ms = new Date(2027, 0, 1).getTime() - now.getTime();
    caption.textContent = ms > 0 ? 'До 2027 года' : '2027 год наступил!';
    display.textContent = ms > 0 ? timeLeft(ms) : 'Куранты и салют';
    if (!welcomed && ms <= 0 && ms > -60000 && (previous === undefined || previous > 0)) {
      welcomed = true;
      celebrate();
    }
    previous = ms;
    const minute = now.getHours() * 60 + now.getMinutes();
    if (lightingMinute !== minute) {
      lightingMinute = minute;
      for (const [key, value] of Object.entries(daylight(now))) {
        cover.style.setProperty('--' + key, value);
      }
    }
  }
  tick();
  setInterval(tick, 1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else tick();
  });
  window.addEventListener('pagehide', stop);
})();
