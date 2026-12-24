'use strict';

(() => {
  const cover = document.getElementById('cover');
  const scene = cover.querySelector('.painting');
  const still = scene.querySelector('img');
  const quest = document.getElementById('objects');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = document.createElement('canvas');
  canvas.className = 'actors';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.width = 752;
  canvas.height = 518;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // All positions use the same coordinates as the full 1671 × 941 painting.
  ctx.setTransform(1, 0, 0, 1, -919, -423);
  ctx.imageSmoothingQuality = 'high';

  async function load(name) {
    const image = new Image();
    image.src = name;
    await image.decode();
    return image;
  }

  // Decode the two sheets once, including their alpha, before replacing the still.
  async function sheet(name) {
    const image = await load(name);
    const atlas = document.createElement('canvas');
    atlas.width = image.naturalWidth;
    atlas.height = image.naturalHeight;
    atlas.getContext('2d').drawImage(image, 0, 0);
    return atlas;
  }

  const clamp = k => Math.min(1, Math.max(0, k));
  const ease = k => k * k * (3 - 2 * k);
  const firstHour = date => date.getFullYear() === 2027 && date.getMonth() === 0 &&
    date.getDate() === 1 && date.getHours() === 0;
  let goat, guests, start = null, pet = -Infinity, timer, visible = true;
  let reaction = '';
  const people = [
    // window x, head y, final x, boots y, height, start time
    [1043, 532, 1003, 750, 162, 1.1],
    [1066, 540, 1084, 786, 159, 1.95],
    [1092, 529, 1167, 741, 169, 2.8],
    [1116, 537, 1241, 761, 158, 3.65],
    [1138, 532, 1323, 730, 152, 4.5]
  ];

  function shade(x, y, width, height) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, 'rgba(20,33,78,.63)');
    shadow.addColorStop(1, 'rgba(45,50,112,0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  // The hero frames share a baseline. The key stays in reach during the quest.
  function drawGoat(time, party) {
    const sinceTap = time - pet;
    const active = !calm.matches && quest.hidden;
    const phase = cover.classList.contains('celebrating') ? 5 : time % 16;
    let pose = 0, jump = 0, tilt = 0;
    if (active) {
      if (phase >= 2 && phase < 3.6) pose = 1;
      else if (phase >= 4 && phase < 6) pose = 2;
      else if (phase >= 6.5 && phase < 11) pose = 5;
      else if (phase >= 12 && phase < 14.5) pose = 6;
      let hop = party >= 7 && party < 9 ? party - 7.5 : phase - 8.1;
      if (reaction && sinceTap < 3.4) {
        hop = -1;
        if (reaction === 'greeting') {
          // A greeting, a hop and a curious tilt towards the guests.
          pose = sinceTap < .7 ? 3 : sinceTap < 1.65 ? 5 : sinceTap < 2.7 ? 1 : 0;
          hop = sinceTap - .7;
          if (sinceTap > 1.65) tilt = .065 * Math.sin((sinceTap - 1.65) * 4);
        } else if (reaction === 'sleep' || reaction === 'cuddle') pose = 6;
        else if (reaction === 'sneeze') {
          pose = sinceTap < .7 ? 7 : 5;
          tilt = .14 * Math.sin(sinceTap * 9) * Math.max(0, 1 - sinceTap);
        } else if (reaction === 'shake') {
          pose = 1;
          tilt = Math.sin(sinceTap * 27) * .095 * Math.max(0, 1 - sinceTap / 1.1);
        } else if (reaction === 'jump' || reaction === 'midnight') {
          pose = 5;
          hop = sinceTap;
        } else if (reaction === 'hello') {
          pose = sinceTap < 1.2 ? 3 : 1;
        } else pose = reaction === 'pet' ? 7 : 1;
      }
      if (hop >= 0 && hop < .8) {
        pose = 4;
        jump = 4 * (hop / .8) * (1 - hop / .8);
      }
    }
    const size = pose === 4 ? 248 : 232;
    const x = 1440 - jump * 22;
    const y = 839 - jump * 65;
    shade(1443, 832, 114 - 26 * jump, 22 - 7 * jump);
    // The hooves and the curled-up sleeping pose have different baselines.
    const baseline = [416, 413, 415, 416, 366, 417, 359, 416][pose];
    const cell = goat.width / 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.drawImage(goat, (pose % 4) * cell, Math.floor(pose / 4) * cell, cell, cell,
      -size / 2, -baseline * size / cell, size, size);
    ctx.restore();
  }

  function person(i, frame, x, feet, height, flip) {
    const width = height * 252 / 305;
    ctx.save();
    ctx.translate(x, feet);
    if (flip) ctx.scale(-1, 1);
    ctx.drawImage(guests, frame * 256 + 2, Math.round(i * 307.2) + 1,
      252, 305, -width / 2, -height, width, height);
    ctx.restore();
  }

  function indoors(time, party) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(1031, 526, 120, 57);
    ctx.clip();
    ctx.globalAlpha = .94;
    people.forEach(([x, head, , , , leave], i) => {
      const going = clamp((party - leave + .95) / .77);
      if (going >= 1) return;
      const phase = (time + i * 2.28) % 8.2;
      const motion = calm.matches ? 0 : Math.sin(phase * 2.3);
      const frame = going ? 2 : phase < 1.45 ? 3 : phase < 4.1 ? 0 : 1;
      person(i, frame, x + motion * 1.7 + going * 136, head + 75 + motion, 76, i > 2);
    });
    ctx.fillStyle = 'rgba(255,154,47,.19)';
    ctx.fillRect(1031, 526, 120, 57);
    ctx.fillStyle = '#532610';
    for (const x of [1071, 1113]) ctx.fillRect(x, 526, 3, 57);
    ctx.restore();
  }

  function doorway(amount) {
    if (amount <= 0) return;
    ctx.save();
    const width = amount * 95;
    const light = ctx.createLinearGradient(1248, 473, 1248, 647);
    light.addColorStop(0, '#9d4c13');
    light.addColorStop(.4, '#ffd576');
    light.addColorStop(1, '#fff0bd');
    ctx.fillStyle = light;
    ctx.shadowColor = '#ffc24a';
    ctx.shadowBlur = 16;
    ctx.fillRect(1248, 475, width, 168);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#65300f';
    ctx.fillRect(1248 + width, 475, 4, 168);
    ctx.beginPath();
    ctx.moveTo(1248, 643);
    ctx.lineTo(1248 + width, 643);
    ctx.lineTo(1215 + width, 715);
    ctx.lineTo(1155, 715);
    ctx.fillStyle = 'rgba(255,217,111,.35)';
    ctx.fill();
    ctx.restore();
  }

  function outdoors(time, party) {
    doorway(ease(clamp((party - .45) / .7)) * (1 - ease(clamp((party - 6.4) / .85))));
    const walkers = [];
    people.forEach(([, , x, y, height, leave], i) => {
      const elapsed = party - leave;
      if (elapsed < 0) return;
      const walk = clamp(elapsed / (3.4 - i * .23));
      const u = ease(walk);
      const stride = walk * (14 - i * 2);
      const bob = Math.sin(stride * Math.PI) ** 2;
      const fx = 1295 + (x - 1295) * u;
      const fy = 640 + (y - 640) * u;
      const chatting = ease(clamp((party - 11.7) / 1.5));
      const gesture = time * (1.3 + i * .08) + i * 1.8;
      const lean = chatting * Math.sin(gesture) * 2.3;
      const toast = party >= 7.25 + .16 * i && (party < 11.7 || Math.sin(gesture * .63) > -.2);
      const frame = walk < 1 ? 1 + Math.floor(stride) % 2 : toast ? 3 : 0;
      walkers.push({i, fx, fy, h: 115 + u * (height - 115), bob, lean, frame, alpha: clamp(elapsed * 4)});
    });
    walkers.sort((a, b) => a.fy - b.fy);
    for (const {i, fx, fy, h, bob, lean, frame, alpha} of walkers) {
      ctx.globalAlpha = alpha;
      shade(fx, fy, h * .38, 9);
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(lean / h);
      ctx.translate(-fx, -fy);
      person(i, frame, fx, fy - bob * 3, h, i < 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function draw() {
    clearTimeout(timer);
    if (!visible || document.hidden) return;
    const time = performance.now() / 1000;
    const outside = firstHour(new Date());
    const playing = cover.classList.contains('celebrating');
    if (playing && start === null) start = time;
    if (!playing) start = null;
    let party = -1;
    if (outside) party = 14;
    if (playing) party = time - start;
    if (calm.matches && (playing || outside)) party = 10;
    const stillTime = calm.matches ? 2 : time;
    ctx.clearRect(919, 423, 752, 518);
    indoors(stillTime, party);
    outdoors(stillTime, party);
    drawGoat(time, party);
    const moving = (party >= 0 && party < 8.6) || time - pet < 3.5 || time % 16 < 9 && time % 16 > 8;
    timer = setTimeout(draw, calm.matches ? 1000 : moving ? 40 : 125);
  }

  Promise.all([still.decode(), sheet('goat-poses.svg'), sheet('winter-guests.svg')])
    .then(([, kid, team]) => {
      goat = kid;
      guests = team;
      scene.querySelector('.goat-still').replaceWith(canvas);
      draw();
      new MutationObserver(draw).observe(cover, {attributes:true, attributeFilter:['class']});
      document.addEventListener('visibilitychange', draw);
      calm.addEventListener('change', draw);
      cover.addEventListener('goat-reaction', event => {
        reaction = event.detail;
        pet = performance.now() / 1000;
        draw();
      });
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          draw();
        }).observe(cover);
      }
    })
    .catch(error => console.warn('Оставлена статичная открытка.', error));
})();
