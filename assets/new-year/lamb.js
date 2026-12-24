(() => {
  'use strict';
  const cover = document.getElementById('cover');
  const sheep = cover.querySelector('[data-secret="sheep"]');
  const music = document.getElementById('music');
  const countdown = document.getElementById('countdown');
  const gift = document.querySelector('#objects [data-item="gift"]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!sheep || !music) return;

  // Effects have their own switch and never start the music.
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'lamb-sound';
  button.setAttribute('aria-label', 'Звуки козочки, курантов и салюта');
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path class="waves" d="M16 8q4 4 0 8m3-11q7 7 0 14"/><path class="mute" d="m16 9 6 6m0-6-6 6"/></svg>';
  music.before(button);
  let enabled = true;
  try { enabled = localStorage.getItem('camomile-lamb-sound') !== 'off'; } catch {}
  const players = new Map();
  const channels = new Map();
  function stopSounds() {
    for (const clip of channels.values()) clip.pause();
    channels.clear();
  }
  function reflectSound() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? 'Выключить звуковые эффекты' : 'Включить звуковые эффекты';
  }
  reflectSound();
  button.addEventListener('click', () => {
    enabled = !enabled;
    reflectSound();
    try { localStorage.setItem('camomile-lamb-sound', enabled ? 'on' : 'off'); } catch {}
    if (!enabled) stopSounds();
    else if (!cover.classList.contains('celebrating')) play('bell', .34, 'bells');
    cover.dispatchEvent(new Event('effectschange'));
  });

  function play(name, volume, channel = 'voice') {
    if (!enabled || cover.hidden || document.hidden) return;
    if (!players.has(name)) {
      const sound = new Audio('lamb-audio/' + name + '.wav');
      sound.preload = 'auto';
      sound.addEventListener('error', () => {
        if (enabled) button.title = 'Не удалось загрузить звук козочки';
        if (name.startsWith('goat') && channels.get(channel) === sound) play('bell', .26, 'bells');
      });
      players.set(name, sound);
    }
    const clip = players.get(name);
    if (clip.error) return;
    channels.get(channel)?.pause();
    channels.set(channel, clip);
    clip.volume = volume;
    clip.currentTime = 0;
    clip.play().catch(() => {}); // Mobile browsers may require a tap before a hover sound.
  }

  let previousBleat = 0;
  function bleat(special) {
    const choices = [1, 2, 3, 4, 5].filter(n => n !== previousBleat && !players.get('goat' + n)?.error);
    const number = choices.includes(special) ? special : choices[Math.floor(Math.random() * choices.length)];
    if (!number) return play('bell', .26, 'bells');
    previousBleat = number;
    play('goat' + number, .43);
  }

  const layer = document.createElement('div');
  layer.className = 'lamb-fx';
  const note = document.createElement('output');
  note.className = 'lamb-wish';
  note.setAttribute('aria-live', 'polite');
  layer.append(note);
  cover.append(layer);

  const wishes = [
    'Пусть близкие будут рядом!', 'Вечеров без спешки!', 'Счастливых встреч!',
    'Времени для мечты!', 'Тёплых объятий!', 'Доброго утра без будильника!',
    'Пусть вас ждут хорошие новости!', 'Уютных зимних вечеров!', 'Побольше поводов улыбаться!'
  ];
  let wishIndex = Math.floor(Math.random() * wishes.length);
  let messageTimer, landingTimer, dreamTimer, petTimer;
  const canPet = () => !document.hidden && !cover.hidden && !sheep.closest('[hidden]');
  function wish() {
    wishIndex = (wishIndex + 1) % wishes.length;
    return wishes[wishIndex];
  }
  function positionNote(x, y) {
    const width = note.offsetWidth;
    note.style.left = Math.max(12, Math.min(innerWidth - width - 12, x - width * .7)) + 'px';
    note.style.top = Math.max(12, y - note.offsetHeight) + 'px';
  }
  function showMessage(message, x, y) {
    clearTimeout(messageTimer);
    note.textContent = message;
    positionNote(x, y);
    note.classList.add('visible');
    messageTimer = setTimeout(() => note.classList.remove('visible'), 3600);
  }

  // The particles are tied to the sheep's actual hit area on each screen size.
  function scatter(x, y, kind) {
    if (calm.matches || !layer.animate) return;
    const sleeping = kind === 'sleep' || kind === 'cuddle';
    const flowers = ['sneeze','cuddle','midnight'].includes(kind);
    const count = sleeping ? 6 : flowers ? 16 : 9;
    for (const previous of layer.querySelectorAll('.lamb-flake')) previous.remove();
    for (let i = 0; i < count; i++) {
      const flower = flowers && i % 2 === 0;
      const flake = document.createElement('span');
      flake.className = 'lamb-flake';
      flake.setAttribute('aria-hidden', 'true');
      flake.textContent = sleeping && !flower ? 'ᴢ' : i % 3 ? '❄' : '✦';
      flake.style.left = x + 'px';
      flake.style.top = y + 'px';
      flake.style.fontSize = (12 + Math.random() * 12) + 'px';
      if (flower) {
        const bloom = document.createElement('img');
        bloom.src = 'camomile.png';
        bloom.alt = '';
        flake.append(bloom);
      }

      const dx = (Math.random() - .68) * Math.min(innerWidth * .6, 335);
      const height = 50 + Math.random() * Math.min(innerHeight * .18, 140);
      const duration = sleeping ? 2650 : 1550 + Math.random() * 920;
      const delay = i * (sleeping ? 245 : 37);
      if (flower) flake.firstElementChild.style.animationDelay = delay + 'ms';
      layer.append(flake);
      const anim = flake.animate([
        {opacity:0, transform:'translate(0,0) scale(.3)'},
        {opacity:1, offset:.16},
        {opacity:1, transform:'translate(' + dx * .7 + 'px,-' + height + 'px) rotate(25deg)', offset:.57},
        {opacity:0, transform:'translate(' + dx + 'px,' + (sleeping ? -height-48 : 35) + 'px) rotate(80deg)'}
      ], {duration,delay,fill:'both',easing:'ease-out'});
      anim.onfinish = () => flake.remove();
    }
  }

  // Midnight greetings share the card's clock, including after a tab is restored.
  const partyLines = [
    [0, 'Ме-е-е! С Новым годом!'],
    [10000, 'Всем-всем привет!'],
    [20000, 'Счастливого Нового года!'],
    [30000, 'Пусть мечты сбываются!'],
    [40000, 'Тепла в каждый дом!'],
    [50000, 'Обнимаю всех-всех!'],
    [56667, 'С Новым 2027 годом!']
  ];
  let partyTimer;
  function endParty() {
    clearTimeout(partyTimer);
    if (!note.classList.contains('party-greeting')) return;
    clearTimeout(messageTimer);
    note.classList.remove('visible', 'party-greeting');
    cover.dispatchEvent(new CustomEvent('goat-reaction', {detail: ''}));
  }
  function greet(start, i) {
    if (i >= partyLines.length || document.hidden) return;
    const [offset, line] = partyLines[i];
    const delay = start + offset - Date.now();
    if (delay > 0) {
      partyTimer = setTimeout(() => greet(start, i), delay);
      return;
    }
    if (delay > -1800 && canPet()) {
      clearTimeout(dreamTimer);
      const box = sheep.getBoundingClientRect();
      const x = box.left + box.width * .35;
      note.classList.add('party-greeting');
      showMessage(line, x, box.top - (calm.matches ? 12 : box.height * .6));
      cover.dispatchEvent(new CustomEvent('goat-reaction', {detail: 'greeting'}));
      scatter(x, box.top, 'midnight');
    }
    greet(start, i + 1);
  }
  cover.addEventListener('goat-party', event => {
    clearTimeout(partyTimer);
    greet(event.detail, 0);
  });
  cover.addEventListener('goat-party-end', endParty);

  function react(kind, message, variation) {
    if (!canPet()) return;
    note.classList.remove('party-greeting');
    clearTimeout(landingTimer);
    clearTimeout(dreamTimer);
    cover.dispatchEvent(new CustomEvent('goat-reaction', {detail: kind}));
    const box = sheep.getBoundingClientRect();
    const x = box.left + box.width * .35;
    const y = box.top + box.height * .25;
    showMessage(message, x, box.top - 12);
    if (kind === 'sneeze') {
      play('sneeze', .46);
      landingTimer = setTimeout(() => {
        if (canPet()) scatter(x, y, kind);
      }, 320);
    } else if (kind === 'sleep') {
      play('sleep', .36);
      scatter(x, y, kind);
    } else if (kind === 'pet' || kind === 'cuddle') {
      play('pet', .4);
      play('bell', .22, 'bells');
      if (kind === 'cuddle') scatter(x, y, kind);
    } else if (kind === 'shake' || kind === 'whisper') {
      channels.get('voice')?.pause();
      play(kind === 'shake' ? 'bell' : 'sparkle', .36, 'bells');
      scatter(x, y, kind);
    } else {
      bleat(variation);
      if (kind === 'midnight') {
        scatter(x, y, kind);
      }
      if (kind === 'jump' || kind === 'midnight') {
        landingTimer = setTimeout(() => {
          if (!canPet()) return;
          play('snow', .3, 'hooves');
          scatter(x, box.bottom, 'snow');
        }, calm.matches ? 0 : 800);
      }
    }
    if (kind !== 'sleep' && kind !== 'midnight' && Math.random() < .12) {
      dreamTimer = setTimeout(() => react('sleep', 'Тихонько… мне снится снег.'), 7000);
    }
  }

  let taps = 0, burst = 0, lastTap = -Infinity;
  let stroke = 0, stroked = false, previousPointer, suppressTap = false;
  function endPet() {
    clearTimeout(petTimer);
    previousPointer = null;
    stroke = 0;
    stroked = false;
  }
  function cuddle() {
    if (stroked || !canPet()) return;
    stroked = true;
    suppressTap = true;
    react('cuddle', wish());
  }
  sheep.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    endPet();
    suppressTap = false;
    previousPointer = event;
    petTimer = setTimeout(cuddle, 1200);
  });
  sheep.addEventListener('pointermove', event => {
    if (!event.isPrimary || stroked || !canPet()) return;
    if (previousPointer) {
      const distance = Math.hypot(event.clientX - previousPointer.clientX, event.clientY - previousPointer.clientY);
      const old = stroke;
      stroke += Math.min(32, distance);
      if (old < 38 && stroke >= 38) react('pet', 'Вот так, за ушком…');
      if (stroke >= 160) cuddle();
    }
    previousPointer = event;
  });
  for (const type of ['pointerleave', 'pointerup', 'pointercancel']) sheep.addEventListener(type, endPet);
  sheep.addEventListener('contextmenu', event => event.preventDefault());

  function midnight() {
    const now = new Date();
    return (now.getFullYear() === 2027 && now.getMonth() === 0 && now.getDate() === 1 &&
      now.getHours() === 0 && now.getMinutes() === 0) || cover.classList.contains('celebrating');
  }
  sheep.addEventListener('click', event => {
    if (!canPet()) return;
    event.stopImmediatePropagation();
    if (suppressTap && event.detail) { suppressTap = false; return; }
    endPet();
    const now = performance.now();
    burst = now - lastTap < 560 ? burst + 1 : 1;
    lastTap = now;
    taps++;
    const step = (taps - 1) % 7 + 1;
    if (midnight()) react('midnight', 'Счастливого Нового Года!', 5);
    else if (step === 7) react('whisper', 'А желание уже загадали?');
    else if (burst === 4) react('sneeze', wish());
    else if (step === 3 || burst === 3) react('shake', 'Слышите мой бубенчик?');
    else if (step === 5 && burst === 1) react('jump', wish());
    else if (step === 6 && burst === 1 && Math.random() < .25) react('sleep', 'Сладких снов…');
    else if (burst <= 2) react('hello', step === 1 ? 'Ме-е-е! С праздником!' : wish(), taps <= 2 ? taps : 0);
  }, true);

  gift?.addEventListener('click', () => {
    if (document.querySelector('#objects [data-item="key"]')?.disabled) play('sparkle', .4, 'bells');
  }, true);
  function reset() {
    endPet();
    stopSounds();
    clearTimeout(messageTimer);
    clearTimeout(dreamTimer);
    clearTimeout(landingTimer);
    layer.querySelectorAll('.lamb-flake').forEach(el => el.remove());
    note.classList.remove('visible');
    cover.dispatchEvent(new CustomEvent('goat-reaction', {detail: ''}));
    lastTap = -Infinity;
    burst = 0;
    suppressTap = false;
  }
  document.getElementById('play')?.addEventListener('click', reset);
  document.getElementById('open-letter')?.addEventListener('click', reset);
  document.addEventListener('visibilitychange', () => { if (document.hidden) reset(); });
  window.addEventListener('pagehide', reset);
  window.addEventListener('resize', () => {
    if (!note.classList.contains('visible')) return;
    const box = sheep.getBoundingClientRect();
    const gap = note.classList.contains('party-greeting') && !calm.matches ? box.height * .6 : 12;
    positionNote(box.left + box.width * .35, box.top - gap);
  });
})();
