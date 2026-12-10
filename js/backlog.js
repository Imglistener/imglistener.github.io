// A tiny deckbuilder: clear the backlog with the tools from the projects above.
(() => {
  const $ = id => document.getElementById(id);
  const HP = 110, FOCUS = 30, ENERGY = 3, DRAW = 4, PER_TICKET = 10;

  const CARDS = [
    { name: 'GDScript', cost: 1, text: 'Clear 8.', used: 'Battles, quests and maps in Ventureville', hit: 8 },
    { name: 'Shaders', cost: 2, text: 'Clear 15.', used: 'Card and battle effects in Ventureville', hit: 15 },
    { name: 'Flutter', cost: 1, text: 'Clear 4, twice.', used: 'Internat and Caftan Halima, on phone and web', hit: 4, times: 2 },
    { name: 'Flask', cost: 1, text: 'Block 8.', used: 'The servers behind Internat and Project Assistance', block: 8 },
    { name: 'React', cost: 1, text: 'Clear 5. Draw a card.', used: 'Project Assistance and the game’s website', hit: 5, draw: 1 },
    { name: 'TypeScript', cost: 1, text: 'Clear 4. Block 4.', used: 'The Project Assistance interface', hit: 4, block: 4 },
    { name: 'PostgreSQL', cost: 0, text: 'Draw a card.', used: 'Data for Project Assistance and Caftan Halima', draw: 1 },
    { name: 'SQLite', cost: 0, text: 'Block 3.', used: 'The Internat database', block: 3 },
    { name: 'Docker', cost: 1, text: 'Restore 6 focus.', used: 'Running all of Project Assistance with one command', heal: 6 },
  ];
  const INTENTS = [
    { say: 'Next, a bug report: 9 damage.', did: 'The bug report hits', hit: 9 },
    { say: 'Next, scope creep: 5 damage, and 10 more work.', did: 'Scope creep hits', hit: 5, grow: 10 },
    { say: 'Next, a deadline: 18 damage.', did: 'The deadline hits', hit: 18 },
  ];
  const TICKETS = ['Fix the walk cycle', 'Missing icons', 'Rename everything', 'Works on my PC only', 'One more boss', 'Arabic text overlaps', 'Rebalance Blood Syphon', 'Write the docs', 'Dark mode', 'The queue won’t move', 'Retry the sync', 'Button does nothing', 'Update the changelog', 'Shrink the build'];

  const shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  let s, ticket = 0;

  function draw(n) {
    while (n-- > 0) {
      if (!s.deck.length) s.deck = shuffle(s.discard.splice(0));
      if (!s.deck.length) return;
      s.hand.push(s.deck.pop());
    }
  }
  function startTurn() {
    s.energy = ENERGY;
    s.block = 0;
    draw(DRAW);
  }
  function start() {
    s = { hp: HP, focus: FOCUS, block: 0, energy: 0, turn: 0, deck: shuffle([...CARDS]), hand: [], discard: [], over: false };
    $('pile').replaceChildren();
    startTurn();
    render('Play a card, or end your turn.');
  }

  function play(card) {
    if (s.over || card.cost > s.energy) return;
    s.energy -= card.cost;
    s.hand.splice(s.hand.indexOf(card), 1);
    const did = [];
    if (card.hit) {
      const n = card.hit * (card.times || 1);
      s.hp = Math.max(0, s.hp - n);
      did.push(`clears ${n}`);
    }
    if (card.block) { s.block += card.block; did.push(`blocks ${card.block}`); }
    if (card.heal) {
      const n = Math.min(card.heal, FOCUS - s.focus);
      s.focus += n;
      did.push(`restores ${n} focus`);
    }
    if (card.draw) { draw(card.draw); did.push('draws a card'); }
    s.discard.push(card);
    if (!s.hp) return finish('Backlog cleared. There will be a new one tomorrow.');
    render(`${card.name} ${did.join(' and ')}.`);
    ($('tools').querySelector('button:not(:disabled)') || $('end-turn')).focus({ preventScroll: true });
  }
  function endTurn() {
    if (s.over) return start();
    const move = INTENTS[s.turn++ % INTENTS.length];
    const dmg = Math.max(0, move.hit - s.block);
    s.focus = Math.max(0, s.focus - dmg);
    if (move.grow) s.hp = Math.min(HP, s.hp + move.grow);
    if (!s.focus) return finish('Buried by the backlog. Shuffle up and try again.');
    s.discard.push(...s.hand.splice(0));
    startTurn();
    render(`${move.did} for ${dmg}${move.grow ? ', and the pile grows' : ''}. Your turn.`);
  }
  function finish(msg) {
    s.over = true;
    s.discard.push(...s.hand.splice(0));
    render(msg);
    $('end-turn').focus({ preventScroll: true });
  }

  // One paper ticket for every few points of work left.
  function pile() {
    const el = $('pile'), want = Math.ceil(s.hp / PER_TICKET);
    const live = [...el.children].filter(t => !t.classList.contains('gone'));
    for (const t of live.slice(want)) {
      t.classList.add('gone');
      setTimeout(() => t.remove(), 500);
    }
    for (let i = live.length; i < want; i++) {
      const t = document.createElement('div'), row = Math.floor(i / 3), col = i % 3;
      t.className = 'ticket';
      t.textContent = TICKETS[ticket++ % TICKETS.length];
      t.style.cssText = `--l:${2 + col * 29 + row * 3}%;--b:${row * 3.4}rem;--t:${i * 47 % 13 - 6}deg`;
      el.append(t);
    }
  }
  function cardButton(c) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tool';
    b.disabled = c.cost > s.energy;
    b.setAttribute('aria-label', `${c.name}, costs ${c.cost} energy. ${c.text} Used for: ${c.used}`);
    b.innerHTML = `<strong>${c.name}<em>${c.cost}</em></strong><span>${c.text}</span><small>${c.used}</small>`;
    b.addEventListener('click', () => play(c));
    return b;
  }
  function render(msg) {
    $('foe-hp').textContent = `${s.hp} work left`;
    $('foe-fill').style.transform = `scaleX(${s.hp / HP})`;
    $('me-hp').textContent = `${s.focus} focus${s.block ? `, blocking ${s.block}` : ''}`;
    $('me-fill').style.transform = `scaleX(${s.focus / FOCUS})`;
    $('energy').textContent = `${s.energy} of ${ENERGY} energy`;
    $('intent').textContent = s.over ? '' : INTENTS[s.turn % INTENTS.length].say;
    $('end-turn').textContent = s.over ? 'Play again' : 'End turn';
    $('battle-log').textContent = msg;
    pile();
    $('tools').replaceChildren(...s.hand.map(cardButton));
  }

  $('end-turn').addEventListener('click', endTurn);
  $('battle').hidden = false;
  start();
})();
