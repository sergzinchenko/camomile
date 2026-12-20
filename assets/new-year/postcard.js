'use strict';

(() => {
  const cover = document.getElementById('cover');
  const letter = document.getElementById('letter');
  const play = document.getElementById('play');
  const link = cover.querySelector('a[href="#letter"]');
  const back = letter.querySelector('a[href="#cover"]');
  const guide = document.getElementById('card-guide');

  // Keep the original quest control and its existing game listeners.
  const actions = document.createElement('div');
  actions.className = 'postcard-actions';
  const open = document.createElement('button');
  open.type = 'button';
  open.id = 'open-letter';
  open.setAttribute('aria-controls', 'letter');
  open.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M3 6l9 7 9-7"/></svg>Открыть письмо';
  const help = document.createElement('button');
  help.type = 'button';
  help.id = 'card-help';
  help.textContent = '?';
  help.title = 'Что можно делать на открытке?';
  help.setAttribute('aria-label', help.title);
  help.setAttribute('aria-haspopup', 'dialog');
  help.setAttribute('aria-controls', 'card-guide');
  link.replaceWith(actions);
  actions.append(play, open, help);

  // Center the controls on the final line of text, even when the heading is wider.
  const heading = document.getElementById('greeting');
  const lines = document.createRange();
  lines.selectNodeContents(heading);
  function alignActions() {
    if (cover.hidden) return;
    const line = Array.from(lines.getClientRects()).filter(r => r.width > 1).pop();
    if (!line) return;
    actions.style.translate = 'none';
    const box = actions.getBoundingClientRect();
    const center = line.left + line.width / 2;
    const maxLeft = document.documentElement.clientWidth - box.width - 8;
    const left = Math.max(8, Math.min(center - box.width / 2, maxLeft));
    actions.style.translate = (left - box.left) + 'px 0';
  }
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(alignActions);
    observer.observe(heading);
    observer.observe(actions);
  }
  window.addEventListener('resize', alignActions);
  heading.addEventListener('animationend', alignActions);
  if (document.fonts) document.fonts.ready.then(alignActions);
  alignActions();

  // The letter has no scrollable or focusable content until explicitly opened.
  const close = document.createElement('button');
  close.type = 'button';
  close.id = 'close-letter';
  close.setAttribute('aria-label', 'Закрыть письмо и вернуться к открытке');
  close.textContent = '×';
  letter.prepend(close);
  const title = document.getElementById('salutation');
  title.tabIndex = -1;
  // Paint ranges so that selection, line breaks and the italic quote stay intact.
  const paper = letter.querySelector('.paper');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  let inkFrame = 0;
  let following = false;

  // A reader can take over scrolling without stopping the writing.
  function stopFollowing() { following = false; }
  window.addEventListener('wheel', stopFollowing, {passive: true});
  window.addEventListener('touchmove', stopFollowing, {passive: true});
  window.addEventListener('keydown', event => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key)) {
      stopFollowing();
    }
  });

  function createInkFollower() {
    const glyph = document.createRange();
    const signature = paper.querySelector('.signature');
    let previous, expectedY, from, target, started;
    let moving = false;
    following = true;

    return function follow(point, now) {
      if (!following || !point) return false;
      const y = window.scrollY;
      // Also respect a scrollbar drag. Allow for fractional device pixels.
      if (expectedY !== undefined && Math.abs(y - expectedY) > 2) {
        stopFollowing();
        return false;
      }
      if (point !== previous) {
        previous = point;
        glyph.setStart(point.node, point.offset);
        glyph.setEnd(point.node, point.endOffset);
        const bottom = glyph.getBoundingClientRect().bottom;
        const height = document.documentElement.clientHeight;
        const limit = Math.max(0, document.scrollingElement.scrollHeight - height);
        // Keep the new line in the lower third, then bring the closing controls into view.
        const position = signature?.contains(point.node) && signature.offsetHeight + 180 < height
          ? limit : y + bottom - height * .69;
        const next = Math.min(limit, Math.round(position));
        if (next > y + 3 && (!moving || Math.abs(next - target) > 3)) {
          from = y;
          target = next;
          started = now;
          moving = true;
        }
      }
      if (!moving) return false;
      const progress = Math.min(1, (now - started) / 850);
      const ease = (1 - Math.cos(Math.PI * progress)) / 2;
      expectedY = from + (target - from) * ease;
      // The ink animation drives easing, so bypass the page's CSS smooth scroll.
      if (Math.abs(y - expectedY) >= .5) window.scrollTo({top: expectedY, behavior: 'instant'});
      moving = progress < 1;
      return moving;
    };
  }

  function finishWriting() {
    if (!inkFrame) return;
    stopFollowing();
    cancelAnimationFrame(inkFrame);
    inkFrame = 0;
    for (const name of ['ink-blank', 'ink-light', 'ink-gold', 'ink-warm']) {
      CSS.highlights.delete(name);
    }
    paper.classList.remove('writing');
  }

  function writeGreeting() {
    finishWriting();
    if (still.matches || !window.CSS?.highlights || !window.Highlight) return;

    const points = [];
    // Scale the whole letter to the reading pace, including punctuation pauses.
    const wordsPerMinute = 200 / 1.5;
    let words = 0;
    let beats = 0;
    for (const block of paper.querySelectorAll('#salutation, p')) {
      const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      words += (block.textContent.match(/[\p{L}\p{N}]+/gu) || []).length;
      const pace = block.id || block.classList.contains('signature') ? 1.35 : 1;
      let node;
      while ((node = walker.nextNode())) {
        let offset = 0;
        for (const char of node.data) {
          points.push({node, offset, endOffset: offset + char.length, time: beats});
          offset += char.length;
          beats += /\s/.test(char) ? 0.6 : pace;
          if (/[,;:—]/.test(char)) beats += 2;
          if (/[.!?…]/.test(char) && node.data[offset] !== '.') beats += 4;
        }
      }
      beats += 5;
    }
    if (!points.length) return;
    const msPerBeat = 60000 * Math.max(words, 1) / (wordsPerMinute * beats);
    for (const point of points) point.time = 110 + point.time * msPerBeat;
    const last = points[points.length - 1];
    points.push({node: last.node, offset: last.node.length, time: Infinity});

    // Each band follows the tip of the pen, from pale light to dry ink.
    const bands = [['ink-blank', 0], ['ink-light', 64], ['ink-gold', 150], ['ink-warm', 310]]
      .map(([name, delay]) => {
        const range = document.createRange();
        CSS.highlights.set(name, new Highlight(range));
        return {range, delay, cursor: 0};
      });
    const follow = createInkFollower();
    const start = performance.now();
    function draw(now) {
      let end = points[points.length - 1];
      for (const band of bands) {
        while (points[band.cursor].time <= now - start - band.delay) band.cursor++;
        const point = points[band.cursor];
        if (band.from !== point || band.to !== end) {
          band.range.setStart(point.node, point.offset);
          band.range.setEnd(end.node, end.offset);
          band.from = point;
          band.to = end;
        }
        end = point;
      }
      let scrolling = false;
      if (following) {
        try {
          scrolling = follow(points[bands[0].cursor - 1], now);
        } catch (error) {
          stopFollowing();
          console.warn('Не удалось прокрутить письмо. Продолжаем без прокрутки.', error);
        }
      }
      if (!scrolling && end === points[points.length - 1]) finishWriting();
      else inkFrame = requestAnimationFrame(draw);
    }
    paper.classList.add('writing');
    draw(start);
  }

  paper.addEventListener('click', finishWriting);
  paper.addEventListener('focusin', event => {
    if (event.target.matches('button, a')) finishWriting();
  });
  still.addEventListener('change', finishWriting);

  function showLetter(reading) {
    if (reading) writeGreeting();
    else finishWriting();
    letter.hidden = !reading;
    cover.hidden = reading;
    open.setAttribute('aria-expanded', String(reading));
  }
  showLetter(false);
  document.documentElement.classList.add('postcard-ready');
  open.addEventListener('click', () => {
    showLetter(true);
    window.scrollTo({top: 0, behavior: 'instant'});
    title.focus({preventScroll: true});
  });
  function returnToCover() {
    showLetter(false);
    alignActions();
    window.scrollTo({top: 0, behavior: 'instant'});
    open.focus({preventScroll: true});
  }
  close.addEventListener('click', returnToCover);
  back.addEventListener('click', event => {
    event.preventDefault();
    returnToCover();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !letter.hidden &&
        !document.querySelector('dialog[open]')) returnToCover();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && !letter.hidden) returnToCover();
  });

  const guideKey = 'camomile.new-year.2027.guide';
  function showGuide() {
    guide.showModal();
    guide.scrollTop = 0;
    try {
      localStorage.setItem(guideKey, 'seen');
    } catch { /* The guide also works when storage is disabled. */ }
  }
  help.addEventListener('click', showGuide);
  document.getElementById('guide-ok').addEventListener('click', () => {
    guide.close();
    play.focus({preventScroll: true});
  });
  let seen = false;
  try {
    seen = localStorage.getItem(guideKey) === 'seen';
  } catch { /* Treat a private visit as a first visit. */ }
  if (!seen) showGuide();
})();
