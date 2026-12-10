(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- The watcher: a pixel-iris eye that follows the pointer ----------
  const NS = 'http://www.w3.org/2000/svg';
  const IRIS = ['#e2a52b', '#d98a2a', '#c24a28'];
  const SHADE = ['#fff 25%', '#000 5%', '#000 35%'];
  const iris = [];
  const eye = (() => {
    const el = (n, a, p) => {
      const e = document.createElementNS(NS, n);
      for (const k in a) e.setAttribute(k, a[k]);
      p?.append(e);
      return e;
    };
    const svg = el('svg', { viewBox: '0 0 400 240' });
    const almond = 'M10 120 Q200 -70 390 120 Q200 310 10 120Z';
    el('path', { d: almond }, el('clipPath', { id: 'almond' }, el('defs', {}, svg)));
    const lid = el('g', { class: 'lid' }, svg);
    el('path', { d: almond, fill: '#edf3ee' }, lid);
    const move = el('g', { class: 'iris', 'shape-rendering': 'crispEdges' }, el('g', { 'clip-path': 'url(#almond)' }, lid));
    // The iris is built from squares around a square pupil: this eye sees in pixels.
    const s = 13, R = 7;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const d = Math.hypot(x, y);
      if (d > R + .2) continue;
      const pupil = Math.abs(x) <= 2 && Math.abs(y) <= 2;
      const ring = d > R - 1.1 ? 2 : (x * 7 + y * 13 + 140) % 5 === 0 ? 1 : 0;
      const r = el('rect', { x: 200 + x * s - s / 2, y: 120 + y * s - s / 2, width: s + .4, height: s + .4 }, move);
      r.style.fill = pupil ? '#0b2429' : IRIS[ring];
      if (!pupil) iris.push([r, ring]);
    }
    el('rect', { x: 200 - 2.5 * s, y: 120 - 2.5 * s, width: 2 * s, height: 2 * s, fill: '#fff' }, move);
    $('#watcher').append(svg);
    return { svg, lid, move };
  })();
  const tint = c => iris.forEach(([r, ring]) => {
    r.style.fill = c ? `color-mix(in srgb, ${c}, ${SHADE[ring]})` : IRIS[ring];
  });
  const look = (x, y) => {
    const b = eye.svg.getBoundingClientRect();
    if (!b.width) return;
    const dx = x - (b.left + b.width / 2), dy = y - (b.top + b.height / 2);
    const d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 350);
    eye.move.setAttribute('transform', `translate(${dx / d * 75 * k} ${dy / d * 34 * k})`);
  };
  addEventListener('pointermove', e => look(e.clientX, e.clientY), { passive: true });
  if (!calm) setInterval(() => {
    eye.lid.style.transform = 'scaleY(.06)';
    setTimeout(() => { eye.lid.style.transform = ''; }, 130);
  }, 5200);

  // ---------- Playing a project card ----------
  // The panel is filled from the project's own section, so each text lives in index.html once.
  const hand = $('#hand'), intro = $('#intro'), played = $('#played');
  let current = null;

  function returnCard() {
    if (!current) return null;
    const card = $('.card', current);
    current.classList.remove('out');
    card.removeAttribute('tabindex');
    current = null;
    return card;
  }
  function play(li) {
    const from = li.getBoundingClientRect();
    const card = $('.card', li), project = $(card.hash);
    returnCard();
    current = li;
    $('#played-title').textContent = $('[data-title]', project).textContent;
    $('#played-lede').textContent = $('[data-lede]', project).textContent;
    const img = $('#played-img');
    img.src = project.dataset.img;
    const more = Object.assign(document.createElement('a'), { className: 'btn quiet', href: card.hash, textContent: 'Read more' });
    $('#played-links').replaceChildren(...[...$('[data-links]', project).children].map(n => n.cloneNode(true)), more);
    intro.hidden = true;
    played.hidden = false;
    li.classList.add('out');
    card.tabIndex = -1;
    const art = $('.played-art'), to = art.getBoundingClientRect();
    if (!calm) {
      const x = from.left + from.width / 2 - to.left - to.width / 2, y = from.top + from.height / 2 - to.top - to.height / 2;
      art.animate([
        { transform: `translate(${x}px,${y}px) scale(${from.width / to.width}) rotate(-6deg)` },
        { transform: 'none' },
      ], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)' });
    }
    played.focus({ preventScroll: true });
    if (to.top < 0) $('#top').scrollIntoView();
  }
  function putBack() {
    const card = returnCard();
    if (!card) return;
    played.hidden = true;
    intro.hidden = false;
    card.focus({ preventScroll: true });
  }
  $('#played-back').addEventListener('click', putBack);
  addEventListener('keydown', e => { if (e.key === 'Escape') putBack(); });

  let drag = null, dragged = false;
  for (const li of hand.children) {
    const card = $('.card', li), color = $(card.hash).dataset.color;
    li.addEventListener('pointerenter', () => tint(color));
    li.addEventListener('pointerleave', () => tint());
    card.addEventListener('focus', () => {
      const b = card.getBoundingClientRect();
      tint(color);
      look(b.left + b.width / 2, b.top);
    });
    card.addEventListener('blur', () => tint());
    li.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (!dragged || e.detail === 0) play(li);
    });
    // Mouse only: on touch, the same gesture scrolls the page or the hand.
    li.addEventListener('pointerdown', e => {
      dragged = false;
      if (e.pointerType === 'mouse' && e.button === 0) drag = { li, x: e.clientX, y: e.clientY };
    });
  }
  addEventListener('pointermove', e => {
    if (!drag) return;
    // The button was released where we couldn't see it, such as outside the window.
    if (!(e.buttons & 1)) return drop(e);
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!dragged && Math.hypot(dx, dy) < 8) return;
    dragged = true;
    drag.li.classList.add('drag');
    drag.li.style.setProperty('--dx', dx + 'px');
    drag.li.style.setProperty('--dy', dy + 'px');
  });
  const drop = e => {
    if (!drag) return;
    const { li, y } = drag;
    drag = null;
    if (!dragged) return;
    if (e.type === 'pointerup' && y - e.clientY > 110) play(li);
    li.classList.remove('drag');
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
  addEventListener('blur', drop);

  // ---------- Ventureville viewer ----------
  const G = 'assets/game/';
  const VIEWS = [
    ['battle-great-beast', 'The Three-headed Great Beast.', 'It waits at the bottom of a cliff. Attack while it stalks you and its next blow lands harder.'],
    ['battle-sand-worm', 'The Sand Worm.', 'It burrows, whips up sandstorms and erupts from below. Hold out until it retreats.'],
    ['battle-seabird', 'The Foaming Seabird.', 'It takes half damage in the air. Land enough hits to ground it.'],
    ['battle-foot-knights', 'Foot Knights.', 'They patrol the Forbidden Forest. Sneak past, or cut them down.'],
    ['forbidden-forest', 'The Forbidden Forest.', 'Where you wake up, alone, after an ordinary day ends somewhere else entirely.', true],
    ['briarwick', 'Briarwick.', 'A quiet village with a tavern, a chapel and the mystery of a lost locket.', true],
    ['western-road', 'The Western Road.', 'A bridge, a strange seabird, and travellers who are not all what they seem.', true],
    ['western-outpost', 'The Western Outpost.', 'A fortress camp of the Magic Knights, with bounties, errands and trainers.', true],
  ];
  const vImg = $('#view-img'), vPlay = $('#view-play'), vCap = $('#view-cap'), thumbs = $('#thumbs');
  let clip = null, playing = false;
  const setClip = on => {
    playing = on;
    vImg.src = G + clip + (on ? '.webp' : '-still.webp');
    vPlay.textContent = on ? 'Stop clip' : 'Play clip';
  };
  VIEWS.forEach(([file, name, text, isClip], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-pressed', i === 0);
    b.setAttribute('aria-label', name.slice(0, -1));
    b.innerHTML = `<img src="${G}${file}${isClip ? '-still' : ''}.webp" alt="" loading="lazy">`;
    b.addEventListener('click', () => {
      for (const o of thumbs.children) o.setAttribute('aria-pressed', o === b);
      clip = file;
      vPlay.hidden = !isClip;
      vImg.alt = `${name} ${text}`;
      if (isClip) setClip(false); else vImg.src = G + file + '.webp';
      const strong = document.createElement('strong');
      strong.textContent = name;
      vCap.replaceChildren(strong, ' ' + text);
    });
    thumbs.append(b);
  });
  vPlay.addEventListener('click', () => setClip(!playing));

  // ---------- Copy buttons ----------
  for (const b of document.querySelectorAll('[data-copy]')) {
    const label = b.textContent;
    b.addEventListener('click', async () => {
      let ok = true;
      try { await navigator.clipboard.writeText(b.dataset.copy); } catch { ok = false; }
      b.textContent = ok ? 'Copied' : 'Couldn’t copy';
      $('#copied').textContent = ok ? `Copied ${b.dataset.copy}` : 'The browser blocked copying. Select the text and copy it.';
      setTimeout(() => { b.textContent = label; }, 1800);
    });
  }
})();
