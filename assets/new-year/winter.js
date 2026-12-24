'use strict';

(() => {
  const cover = document.getElementById('cover');
  const scene = cover.querySelector('.painting');
  const snow = cover.querySelector('.snow');
  const objects = document.getElementById('objects');
  const secrets = document.getElementById('secrets');
  const message = document.getElementById('surprise');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const wishes = [
    'Мира вашему дому!',
    'Пусть близкие будут рядом!',
    'Побольше добрых встреч!',
    'Тёплых вечеров на кухне!',
    'Смелости начать новое!',
    'Пусть сбудется заветное!',
    'Времени для себя!',
    'Утра без будильника!',
    'Пусть вас чаще обнимают!',
    'Больше поводов смеяться!',
    'Пусть найдётся время на мечту!',
    'Уютных снежных выходных!',
    'Крепкого здоровья!',
    'Путешествия мечты!',
    'Пусть дома пахнет пирогами!',
    'Хороших новостей!',
    'Чая в любимой компании!',
    'Пусть в доме звучит музыка!',
    'Добрых людей в пути!',
    'Сил для больших затей!',
    'Маленьких чудес каждый день!',
    'Пусть вам чаще пишут друзья!',
    'Радости от любимого дела!',
    'Вечера с хорошей книгой!',
    'Пусть удача заглянет в гости!',
    'Солнца даже в январе!',
    'Смелых идей и верных друзей!',
    'Больше времени на прогулки!',
    'Пусть работа радует!',
    'Ярких открытий!',
    'Пусть будет кому сказать «Ура»!',
    'Первого шага к мечте!',
    'Пусть всё важное получится!',
    'Долгих разговоров по душам!',
    'Удачи с первой попытки!',
    'Пусть январь начнётся с улыбки!',
    'Времени на любимое хобби!',
    'Пусть вас приятно удивят!',
    'Спокойных понедельников!',
    'Лёгких решений сложных задач!',
    'Пусть код работает с первого раза!',
    'Сборок без ошибок!',
    'Чаще слышать «Давай вместе»!',
    'Пусть рутина достанется мне!',
    'Свободных вечеров!',
    'Счастья в простых вещах!',
    'До встречи за чашкой чая!',
    'Верьте в свои чудеса!',
  ];

  // Store only indexes on this device. In private browsing the deck can stay in memory.
  const key = 'new-year-2027.wishes.v1';
  let remaining = [];
  let previous = -1;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (Array.isArray(saved?.remaining) && saved.remaining.length <= wishes.length &&
        saved.remaining.every(i => Number.isInteger(i) && i >= 0 && i < wishes.length) &&
        new Set(saved.remaining).size === saved.remaining.length) {
      remaining = saved.remaining;
      previous = saved.previous;
    }
  } catch { /* Local storage may be disabled. */ }

  function drawWish() {
    if (!remaining.length) {
      remaining = wishes.map((_, i) => i);
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
      const last = remaining.length - 1;
      if (remaining[last] === previous) {
        [remaining[last], remaining[0]] = [remaining[0], remaining[last]];
      }
    }
    previous = remaining.pop();
    try { localStorage.setItem(key, JSON.stringify({ remaining, previous })); } catch {}
    return wishes[previous];
  }

  // Choose a clear space near the moving flower, allowing for the full drift of the text.
  function positionWish(label, flower, rect, duration) {
    const x = flower.left + flower.width / 2 - rect.left;
    const y = flower.top + flower.height / 2 - rect.top;
    const {width: w, height: h} = label.getBoundingClientRect();
    const fall = Math.min((rect.height + 64) * 4.6 / duration, rect.height * .18);
    const obstacles = [...cover.querySelectorAll('header, .greeting > *, .dial')].map(el => el.getBoundingClientRect());
    const limit = (v, max) => Math.max(10, Math.min(v, max - 10));
    let best;
    for (const drift of [fall, 0]) {
      const positions = [[x, y + 38], [x, y - 38 - h], [x + w / 2 + 38, y - h / 2],
        [x - w / 2 - 38, y - h / 2], [x, rect.height - h - drift - 14],
        [rect.width / 2, 78], [rect.width * .75, y], [rect.width * .25, y]];
      for (const [cx, cy] of positions) {
        const left = limit(cx - w / 2, rect.width - w);
        const top = limit(cy, rect.height - h - drift);
        const overlap = obstacles.some(b => b.width && b.height &&
          b.right > rect.left + left - 6 && b.left < rect.left + left + w + 6 &&
          b.bottom > rect.top + top - 8 && b.top < rect.top + top + h + drift + 6);
        const score = Math.hypot(left + w / 2 - x, top + h / 2 - y) +
          (overlap ? 2000 : 0) + (drift ? 0 : 65);
        if (!best || score < best.score) best = {left, top, drift, score};
      }
    }
    label.style.left = (best.left + w / 2) / rect.width * 100 + '%';
    label.style.top = best.top / rect.height * 100 + '%';
    label.style.setProperty('--fall', best.drift + 'px');
  }

  function showWish(flake) {
    if (document.hidden || !objects.hidden || !message.hidden || snow.querySelector('.snow-wish')) return;
    const rect = snow.getBoundingClientRect();
    const flower = flake.getBoundingClientRect();
    if (flower.top < 0 || flower.top > window.innerHeight || !rect.width) return;
    const label = document.createElement('b');
    label.className = 'snow-wish';
    label.textContent = drawWish();
    snow.append(label);
    positionWish(label, flower, rect, parseFloat(flake.style.animationDuration));
    label.addEventListener('animationend', () => label.remove(), {once: true});
    setTimeout(() => label.remove(), 4800);
  }
  snow.addEventListener('daisy', event => showWish(event.target));

  // Keep the current wish inside the painting after a resize or rotation.
  window.addEventListener('resize', () => {
    const label = snow.querySelector('.snow-wish');
    if (!label) return;
    const rect = snow.getBoundingClientRect();
    const box = label.getBoundingClientRect();
    if (!rect.width || !box.width) return;
    const margin = Math.min(10, Math.max(0, (rect.width - box.width) / 2));
    const left = Math.max(margin, Math.min(box.left - rect.left, rect.width - box.width - margin));
    label.style.left = (left + box.width / 2) / rect.width * 100 + '%';
  });

  const hands = ['hour', 'minute', 'second'].map(name => document.getElementById(name + '-hand'));
  function updateClock() {
    const now = new Date();
    const seconds = now.getSeconds();
    const minutes = now.getMinutes() + seconds / 60;
    const hours = now.getHours() % 12 + minutes / 60;
    const angles = [hours * 30, minutes * 6, seconds * 6];
    hands.forEach((hand, i) => hand.setAttribute('transform', 'rotate(' + angles[i] + ')'));
    if (message.dataset.active === 'clock') {
      message.textContent = 'Местное время · ' + now.toLocaleTimeString('ru-RU', {hour12: false});
    }
  }
  updateClock();
  setInterval(() => { if (!document.hidden) updateClock(); }, 1000);
  document.addEventListener('visibilitychange', updateClock);

  // The bulbs sit on the roof line, fir branches and lantern of the painting.
  const lights = scene.querySelector('.twinkles');
  const bulbs = [[1074,384],[1126,333],[1178,278],[1228,252],[1280,302],
    [1335,352],[1385,401],[1443,453],[1504,475],[1570,488],
    [1412,41],[1451,82],[1497,116],[1548,138],[1618,136],[1190,535]];
  function point(parent, name, x, y) {
    const dot = document.createElement('span');
    dot.className = name;
    dot.style.left = x / 1671 * 100 + '%';
    dot.style.top = y / 941 * 100 + '%';
    parent.append(dot);
    return dot;
  }
  bulbs.forEach(([x, y], i) => {
    const lamp = point(lights, 'bulb', x, y);
    lamp.style.animationDelay = -(i * .71) + 's';
    lamp.style.setProperty('--tint', ['#ffb32d','#5ddfff','#ff7971','#a8f4b1'][i % 4]);
  });

  function burst(x, y, count, rise = false) {
    if (calm.matches) return;
    for (let i = 0; i < count; i++) {
      const spark = point(lights, 'spark', x, y);
      spark.textContent = i % 3 ? '✦' : '✧';
      const angle = 2 * Math.PI * i / count;
      const distance = 40 + Math.random() * 65;
      const dx = Math.cos(angle) * distance;
      const dy = rise ? -Math.random() * 105 - 30 : Math.sin(angle) * distance;
      spark.style.setProperty('--flight', 'translate(' + dx + 'px,' + dy + 'px) rotate(90deg)');
      spark.style.animationDelay = Math.random() * .45 + 's';
      spark.addEventListener('animationend', () => spark.remove(), {once: true});
    }
  }

  let hideTimer;
  const found = new Set();
  function dismiss() {
    clearTimeout(hideTimer);
    message.hidden = true;
    delete message.dataset.active;
    scene.classList.remove('warm');
  }
  function reveal(button) {
    dismiss();
    snow.querySelector('.snow-wish')?.remove();
    const id = button.dataset.secret;
    const isNew = !found.has(id);
    found.add(id);
    message.dataset.active = id;
    if (id === 'clock') updateClock();
    if (id === 'gift') {
      message.textContent = 'Подарок открыт!';
      document.getElementById('fortune-button').click();
    }
    if (id === 'chimney') {
      burst(1370, 227, 16, true);
      message.textContent = 'Загадайте желание, пока летят искры!';
    }
    if (id === 'window') {
      scene.classList.add('warm');
      message.textContent = 'Чай будешь? У окна как раз есть место.';
    }
    if (id === 'wreath') {
      const festive = scene.classList.toggle('festive');
      button.setAttribute('aria-pressed', String(festive));
      message.textContent = festive ? 'Гирлянда зажглась всеми цветами!' : 'Снова тёплые золотые огоньки.';
    }
    if (id === 'sheep') {
      burst(1410, 695, 10, true);
      message.textContent = 'Козочка шепчет вам пожелание. ' + drawWish();
    }
    message.hidden = false;
    message.dataset.progress = 'Секреты · ' + found.size + ' из ' + secrets.childElementCount;
    if (isNew && found.size === secrets.childElementCount) {
      message.dataset.progress = 'Все секреты найдены!';
      burst(1135, 245, 24);
      burst(1470, 355, 24);
    }
    hideTimer = setTimeout(dismiss, 5000);
  }

  for (const button of secrets.children) button.onclick = () => reveal(button);
  function syncQuest() {
    secrets.hidden = !objects.hidden;
    if (!objects.hidden) {
      dismiss();
      snow.querySelector('.snow-wish')?.remove();
    }
  }
  new MutationObserver(syncQuest).observe(objects, {attributes:true, attributeFilter:['hidden']});
  syncQuest();
})();
