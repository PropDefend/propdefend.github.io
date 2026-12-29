/*
 * The old computer behind the tiny icon in the footer. A toy: every command is
 * pretend, nothing leaves the page, and what a visitor types is only ever shown
 * as text. Loaded by nav.js the first time somebody presses the icon.
 */
(() => {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const KEY = 'pd-console';
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = '/styles/console.css?v=c2dd2fdeb2';
  document.head.append(css);

  const dialog = document.createElement('dialog');
  dialog.className = 'pc';
  dialog.setAttribute('aria-label', 'An old computer');
  dialog.innerHTML = `
    <div class="pc__case">
      <div class="pc__bezel">
        <div class="pc__screen" tabindex="-1">
          <div class="pc__hud" aria-hidden="true"></div>
          <div class="pc__out" role="log" aria-live="polite"></div>
          <form class="pc__line" autocomplete="off"><label class="pc__prompt" for="pc-in"></label><span class="pc__typed" aria-hidden="true"></span><span class="pc__cursor" aria-hidden="true"></span><input class="pc__in" id="pc-in" type="text" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" aria-label="Type a command"></form>
          <canvas class="pc__fx" aria-hidden="true" hidden></canvas>
        </div>
      </div>
      <div class="pc__front">
        <span class="pc__badge">PropCom <b>386</b></span>
        <span class="pc__slot" aria-hidden="true"></span>
        <span class="pc__light" aria-hidden="true"></span>
        <button class="pc__power" type="button" aria-label="Turn off the computer">Power</button>
      </div>
    </div>`;
  document.body.append(dialog);
  const $ = (s) => dialog.querySelector(s);
  const out = $('.pc__out'), form = $('.pc__line'), input = $('.pc__in'), typed = $('.pc__typed'), promptEl = $('.pc__prompt'), screen = $('.pc__screen'), hud = $('.pc__hud'), fx = $('.pc__fx');

  // ── State ──────────────────────────────────────────────────────────
  let save = { found: [], best: 0 };
  try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* a fresh start */ }
  if (!Array.isArray(save.found)) save.found = [];
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* kept for this visit only */ } };
  const g = { lives: 3, cash: 0, god: false, dir: [], mode: 'dos', host: 'Router', history: [], at: 0, busy: false, keys: null, ask: null, sound: false, run: 0, started: Date.now(), bootedOnce: false };

  const wait = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));
  const print = (text = '', cls = '') => {
    const p = document.createElement('div');
    p.className = `pc__row ${cls}`;
    p.textContent = text === '' ? ' ' : text;
    out.append(p);
    while (out.childElementCount > 400) out.firstChild.remove();
    screen.scrollTop = screen.scrollHeight;
    return p;
  };
  const lines = async (list, ms = 45, cls = '') => {
    const run = g.run;
    for (const l of list) { if (run !== g.run) return; print(l, cls); await wait(ms); }
  };
  let audio = null;
  const beep = (hz = 660, ms = 70, at = 0) => {
    if (!g.sound) return;
    audio = audio || new AudioContext();
    const o = audio.createOscillator(), v = audio.createGain();
    o.type = 'square'; o.frequency.value = hz; v.gain.value = 0.03;
    o.connect(v).connect(audio.destination); o.start(audio.currentTime + at / 1000); o.stop(audio.currentTime + (at + ms) / 1000);
  };
  const tune = (notes) => notes.forEach((n, i) => beep(n, 90, i * 100));
  const effect = (name, ms = 1600) => {
    if (still) return;
    screen.classList.add(`fx-${name}`);
    setTimeout(() => screen.classList.remove(`fx-${name}`), ms);
  };
  const drawHud = () => {
    hud.textContent = `LIVES ${g.god ? '∞' : g.lives}   CASH $${g.cash.toLocaleString('en-US')}   SECRETS ${save.found.length}/${SECRETS.length}`;
  };
  const prompt = () => {
    if (g.ask) return '? ';
    if (g.mode === 'user') return `${g.host}>`;
    if (g.mode === 'enable') return `${g.host}#`;
    if (g.mode === 'config') return `${g.host}(config)#`;
    if (g.mode === 'if') return `${g.host}(config-if)#`;
    if (g.mode === 'unix') return `guest@propcom:~${g.dir.length ? `/${g.dir.join('/').toLowerCase()}` : ''}$ `;
    return `C:\\${g.dir.join('\\')}>`;
  };
  const drawPrompt = () => { promptEl.textContent = prompt(); };

  // ── The disk ───────────────────────────────────────────────────────
  const DISK = {
    'README.TXT': ['Welcome to the PropCom 386, the finest office computer of 1989.', '', 'It has two games (SNAKE and PHISH), a few real commands from DOS,', 'Unix and Cisco, and a lot of secrets. Old cheat codes still work.', '', 'Type HELP to begin. Type SECRETS for hints.'],
    'PASSWORDS.TXT': ['Nice try.', '', 'This is why we recommend a password manager.'],
    'RENT.WK1': ['Unit 1 ........ paid', 'Unit 2 ........ paid', 'Unit 3 ........ "the check is in the mail"', 'Unit 4 ........ paid in quarters'],
    'INVOICE_FINAL_v2.PDF.EXE': null,
    GAMES: { 'SNAKE.EXE': null, 'PHISH.EXE': null },
    SECRET: { 'HINT1.TXT': ['Doom players never die. Five letters, starts with ID.'], 'HINT2.TXT': ['Up, up, down, down. You know the rest.'], 'HINT3.TXT': ['A certain simulated family got rich with one word.'], 'HINT4.TXT': ['In 1983 a computer asked if you wanted to play a game. Its name was his son\'s.'] },
  };
  const here = () => g.dir.reduce((d, n) => d[n], DISK);
  const find = (name) => Object.keys(here()).find((k) => k.toLowerCase() === String(name || '').toLowerCase());
  const isDir = (v) => v && !Array.isArray(v);

  // ── Secrets: the name shown in SECRETS, a hint, the words, what happens ─
  const money = (n) => { g.cash += n; tune([880, 1175]); };
  const SECRETS = [
    ['Konami code', '1986. Ten button presses, thirty lives. The arrow keys work too.', /^(konami|(up ?){2}(down ?){2}(left ?right ?){2}b ?a( ?start)?)$/, async () => { g.lives = 30; effect('rainbow', 3000); tune([523, 659, 784, 1047]); await lines(['*** 30 LIVES ***', 'You remembered. Your thumbs remembered.']); }],
    ['God mode', 'Doom, 1993. Starts with ID.', /^iddqd$/, async () => { g.god = !g.god; effect('gold'); await lines([g.god ? 'Degreelessness mode ON. Nothing can hurt you.' : 'Degreelessness mode OFF. Mind the demons.', 'Your computer still needs its updates.']); }],
    ['All the weapons', 'Doom again. Keys, full ammo.', /^idkfa$/, async () => { await lines(['Very happy ammo added.', '  [x] Antivirus     [x] Backups', '  [x] 2-step        [x] The blue key']); }],
    ['Walk through walls', 'Quake and Doom players hated doors.', /^(noclip|idclip|idspispopd)$/, async () => { effect('noclip', 2500); await lines(['noclip ON', 'You walked through the firewall. We will be talking about that.']); }],
    ['Half-Life', 'impulse, then a number.', /^(impulse 101|sv_cheats 1)$/, async () => { await lines(['Rise and shine.', 'You picked up: one crowbar.']); }],
    ['San Andreas', 'Money, armor and health, in seven letters.', /^hesoyam$/, async () => { money(250000); g.lives = Math.max(g.lives, 3); await lines(['CHEAT ACTIVATED', '+$250,000, full health, full armor.', 'All we had to do was follow the train.']); }],
    ['The Sims', 'One word: it is what every miner wants.', /^motherlode$/, async () => { money(50000); await lines(['+$50,000', 'Please put the ladder back in the pool.']); }],
    ['The first Sims', 'Citizen Kane\'s last word.', /^rosebud(;!)*$/, async () => { money(1000); await lines(['+$1,000', 'Now type it 400 more times, like we did.']); }],
    ['StarCraft riches', 'Jerry Maguire shouted it.', /^show me the money$/, async () => { money(10000); await lines(['+10,000 minerals, +10,000 gas', 'You must construct additional pylons.']); }],
    ['StarCraft power', 'An Archon says it.', /^power overwhelming$/, async () => { g.god = true; effect('shake', 900); await lines(['POWER OVERWHELMING', 'God mode ON.']); }],
    ['Age of Empires', 'A question that gives you a very fast car.', /^how ?do ?you ?turn ?this ?on$/, async () => { await lines(['        ______', '   ____/_|____\\___', '  |  _   |     _  |>', "  '-(_)-------(_)-'", 'A sports car has arrived at your town center.'], 80); }],
    ['Wololo', 'What the priest sings.', /^wololo$/, async () => { screen.classList.toggle('is-blue'); await lines(['Wololo.', 'Your screen has been converted.']); }],
    ['Colossal Cave', '1976. A magic word with no vowels.', /^(xyzzy|plugh)$/, async () => { await lines(['A hollow voice says "Fool."', 'You are in a maze of twisty little passages, all alike.']); }],
    ['The white house', 'Zork. There is a small mailbox here.', /^(open|look in) mailbox$/, async () => { await lines(['Opening the small mailbox reveals a leaflet.', '"WELCOME! Your rent is due on the 1st."']); }],
    ['Eaten', 'What lives in the dark in Zork?', /^(grue|what is a grue\??)$/, async () => { if (!g.god) g.lives -= 1; await lines(['It is pitch black. You are likely to be eaten by a grue.', g.god ? 'The grue looks at your god mode and leaves.' : 'You have been eaten by a grue. -1 life.']); }],
    ['Metroid', 'A first and last name, 1986.', /^justin bailey( [- ]*)?$/, async () => { await lines(['PASSWORD ACCEPTED', 'Samus reports for duty, with 255 missiles.']); }],
    ['Punch-Out', 'Ten digits that take you straight to the champ.', /^007[ -]?373[ -]?5963$/, async () => { effect('shake', 700); if (!g.god) g.lives -= 1; await lines(['You skipped to the last fight.', g.god ? 'He cannot hurt you. He looks confused.' : 'It lasted 11 seconds. -1 life.']); }],
    ['Mortal Kombat', 'Genesis owners knew it. It sounds like a band.', /^abacabb$/, async () => { effect('red', 1500); await lines(['FINISH HIM!', '(Your parents have entered the room.)']); }],
    ['Barrel roll', 'Peppy\'s advice.', /^(do a )?barrel roll$/, async () => { effect('roll', 1300); await lines(['Use the boost to get through!']); }],
    ['Hadouken', 'Down, forward, punch.', /^hadou?ken!?$/, async () => { effect('shake', 600); await lines(['HADOUKEN!   ~~~~~=====((((@)'], 60); }],
    ['Leeroy', 'At least he had chicken.', /^leeroy( jenkins)?!*$/, async () => { if (!g.god) g.lives -= 1; await lines(['LEEEEEROOOOY...', 'Nobody waited for the plan. ' + (g.god ? 'You lived, somehow.' : '-1 life.')]); }],
    ['The cake', 'Portal. Is it real?', /^(the )?cake( is a lie)?$/, async () => { await lines(['      ,   ,', '    __|___|__', '   |~~~~~~~~~|', '   |_________|', 'It is a lie. So was that "free gift card" email.'], 70); }],
    ['All your base', 'Zero Wing, 1991. Badly translated.', /^all your base( are belong to us)?$/, async () => { await lines(['Somebody set up us the bomb.', 'We get signal. Main screen turn on.', 'You have no chance to survive make your time.', '', '(Scam emails used to be this easy to spot.)'], 220); }],
    ['Minecraft', 'A slash command for builders.', /^\/?gamemode (creative|1|c)$/, async () => { g.god = true; await lines(['Set own game mode to Creative Mode', 'You may now fly. Please do not dig straight down.']); }],
    ['Skyrim', 'Hey, you. You are finally awake. (Three letters.)', /^(tgm|fus ro dah!?)$/, async () => { effect('shake', 700); await lines(['FUS RO DAH!', 'You used to be an administrator like us,', 'then you took an arrow to the knee.']); }],
    ['Among Us', 'When someone vents.', /^(sus|amogus|among us|emergency meeting)$/, async () => { await lines(['EMERGENCY MEETING', 'The email from "the owner" was the impostor.', '1 impostor remains.']); }],
    ['Six seven', 'Ask anyone under 15.', /^(6 ?7|67|six seven)$/, async () => { effect('wobble', 1500); await lines(['six sevennnn', '(If you are over 30, ask a teenager. They will not explain it either.)']); }],
    ['WarGames', 'The professor\'s password.', /^joshua$/, async () => { await lines(['GREETINGS PROFESSOR FALKEN.', '', 'SHALL WE PLAY A GAME?', '', '  SNAKE', '  PHISH', '  GLOBAL THERMONUCLEAR RENT INCREASE', '', 'THE ONLY WINNING MOVE IS NOT TO CLICK.'], 260); }],
    ['Hackers', 'The best film ever made about computers, 1995.', /^hack the (planet|gibson)!*$/, async () => { await rain(3500); await lines(['HACK THE PLANET!', 'Their password was GOD. It is always GOD. Use a longer one.']); }],
    ['Red pill', 'Follow the white rabbit.', /^(matrix|red ?pill|follow the white rabbit|there is no spoon)$/, async () => { await rain(4500); await lines(['Wake up, Neo...', 'The invoice has you.']); }],
    ['HAL', '2001. Ask about the doors.', /^open the pod bay doors( ?,? ?hal)?\.?$/, async () => { await lines(["I'm sorry, Dave. I'm afraid I can't do that.", 'You do not have admin rights for doors.'], 400); }],
    ['The answer', 'Life, the universe and everything.', /^42$/, async () => { await lines(["Correct. Don't panic, and bring a towel."]); }],
    ['A certain email show', 'He checks his email wearing boxing gloves.', /^(strong ?bad|strongbad_email\.exe|trogdor|burninate)$/, async () => { effect('red', 1400); await lines(['How do you type with boxing gloves on?', 'Consummate V\'s! The countryside has been burninated.', 'Your homeowner policy may not cover dragons.'], 200); }],
    ['Sandwich', 'Ask politely, as the administrator.', /^sudo make me a sandwich$/, async () => { await lines(['Okay.', '   .-----------.', '  (_____________)', '  ~~~~~~~~~~~~~~~', '  (_____________)'], 80); }],
    ['Clippy', 'It looks like you are writing a letter.', /^clippy$/, async () => { await lines(['   __', '  /  \\', '  |  |', '  @  @    It looks like you are being phished.', '  || ||   Would you like help?', '  || ||', '  |\\_/|', '  \\___/']); }],
    ['Dial-up', 'The sound of the internet in 1996.', /^(dial ?up|aol|you'?ve got mail|atdt.*)$/, async () => { [440, 480, 1200, 2100, 1650, 980, 2250, 1800, 600].forEach((n, i) => beep(n, 170, i * 180)); await lines(['ATDT 555-0199', 'eeeee-KRRRRR-bong-bong-KSHHHHHHH', 'CONNECT 28800', "You've got mail! (Don't open the attachment.)", '', 'Mom picked up the phone. NO CARRIER'], 550); }],
    ['The numbers', 'Lost. Six numbers, typed in every 108 minutes. What if you stop?', /^(4[ ,]+8[ ,]+15[ ,]+16[ ,]+23[ ,]+42|hack ?me|dharma)$/, async () => {
      const run = g.run;
      await lines(['ACCEPTED.', 'The clock goes back to 108:00.', '...'], 700);
      await wait(700);
      await lines(['The clock did not go back to 108:00.', '', 'What did you do?'], 900, 'is-bright');
      await wait(1100);
      if (run !== g.run) return;
      if (!window.pdMeltdown) await new Promise((r) => { const s = document.createElement('script'); s.src = '/scripts/meltdown.js?v=c2dd2fdeb2'; s.onload = r; s.onerror = r; document.head.append(s); });
      if (!window.pdMeltdown) { print('Nothing happened. Lucky you.'); return; }
      close();
      setTimeout(() => window.pdMeltdown(), 450);
    }],
  ];

  const secret = async (text) => {
    const s = SECRETS.find((x) => x[2].test(text));
    if (!s) return false;
    const isNew = !save.found.includes(s[0]);
    if (isNew) { save.found.push(s[0]); store(); }
    await s[3]();
    if (isNew) {
      print(`* SECRET FOUND: ${s[0]} (${save.found.length} of ${SECRETS.length})`, 'is-bright');
      if (save.found.length === SECRETS.length) await lines(['', '************************************', '  YOU FOUND EVERY SECRET.', '  You should probably work in security.', '************************************'], 120, 'is-bright');
    }
    if (g.lives <= 0) { await lines(['', 'GAME OVER', 'Insert coin.  ...  Fine, have three more.'], 400); g.lives = 3; }
    drawHud();
    return true;
  };

  // ── Falling green letters ──────────────────────────────────────────
  const rain = (ms) => new Promise((done) => {
    if (still) { done(); return; }
    fx.hidden = false;
    fx.width = screen.clientWidth; fx.height = screen.clientHeight;
    fx.style.top = `${screen.scrollTop}px`;
    const c = fx.getContext('2d'), size = 14, cols = Math.ceil(fx.width / size), y = Array.from({ length: cols }, () => Math.random() * -30);
    const color = getComputedStyle(screen).color, end = performance.now() + ms;
    const tick = () => {
      c.fillStyle = 'rgba(0,10,4,0.16)'; c.fillRect(0, 0, fx.width, fx.height);
      c.fillStyle = color; c.font = `${size}px monospace`;
      y.forEach((v, i) => { c.fillText(String.fromCharCode(0x30a0 + Math.random() * 90), i * size, v * size); y[i] = v * size > fx.height && Math.random() > 0.95 ? 0 : v + 0.6; });
      if (performance.now() < end && dialog.open) requestAnimationFrame(tick); else { fx.hidden = true; done(); }
    };
    tick();
  });

  // ── Games ──────────────────────────────────────────────────────────
  const snake = () => new Promise((done) => {
    const W = 30, H = 14, run = g.run;
    let body = [[8, 7], [7, 7], [6, 7]], d = [1, 0], next = d, food = [20, 7], score = 0, timer = 0;
    print('SNAKE. Arrow keys, WASD, or swipe. Eat the rent checks ($). Q quits.');
    const box = print('', 'pc__board');
    const draw = () => {
      const rows = Array.from({ length: H }, () => Array(W).fill(' '));
      rows[food[1]][food[0]] = '$';
      body.forEach(([x, y], i) => { rows[y][x] = i ? 'o' : '@'; });
      box.textContent = `+${'-'.repeat(W)}+\n${rows.map((r) => `|${r.join('')}|`).join('\n')}\n+${'-'.repeat(W)}+\n SCORE ${score}   BEST ${save.best}`;
      screen.scrollTop = screen.scrollHeight;
    };
    const stop = (why) => {
      clearInterval(timer); g.keys = null; screen.removeEventListener('pointerdown', down); screen.removeEventListener('pointerup', up);
      if (score > save.best) { save.best = score; store(); print('NEW HIGH SCORE!', 'is-bright'); }
      g.cash += score * 100; drawHud(); print(`${why} You collected ${score} rent check${score === 1 ? '' : 's'}.`); done();
    };
    const turn = (x, y) => { if (x !== -d[0] || y !== -d[1]) next = [x, y]; };
    g.keys = (k) => {
      const m = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] }[k];
      if (m) { turn(...m); return true; }
      if (k === 'q' || k === 'escape') { stop('Game over.'); return true; }
      return false;
    };
    let p = null;
    const down = (e) => { p = [e.clientX, e.clientY]; };
    const up = (e) => { if (!p) return; const x = e.clientX - p[0], y = e.clientY - p[1]; if (Math.hypot(x, y) > 18) turn(...(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)])); p = null; };
    screen.addEventListener('pointerdown', down); screen.addEventListener('pointerup', up);
    timer = setInterval(() => {
      if (run !== g.run || !dialog.open) { stop('Game over.'); return; }
      d = next;
      let [x, y] = [body[0][0] + d[0], body[0][1] + d[1]];
      if (g.god) { x = (x + W) % W; y = (y + H) % H; }
      if (x < 0 || y < 0 || x >= W || y >= H || (!g.god && body.some((b) => b[0] === x && b[1] === y))) { beep(140, 250); stop('Crash!'); return; }
      body.unshift([x, y]);
      if (x === food[0] && y === food[1]) {
        score += 1; beep(990, 50);
        do { food = [Math.floor(Math.random() * W), Math.floor(Math.random() * H)]; } while (body.some((b) => b[0] === food[0] && b[1] === food[1]));
      } else body.pop();
      draw();
    }, 120);
    draw();
    screen.focus({ preventScroll: true });   // the command line is hidden, so the keys come here
  });

  const MAIL = [
    ['From: Owner <owner@oakstreet-payments.example>\n"Wire $8,400 to this new account before noon. I am in a meeting. Do not call."', true, 'A new account, a rush and "do not call". That is three clues in one email.'],
    ['From: a resident you know, replying to your message\n"Thanks! See you Tuesday at 10 for the walk-through."', false, 'An answer to something you asked, with nothing to click or pay.'],
    ['From: Microsoft Support <help@micros0ft-login.example>\n"Your mailbox closes today. Sign in here to keep it."', true, 'Look at the zero in "micros0ft". And real mailboxes do not close by lunchtime.'],
    ['A phone call. It sounds exactly like your boss.\n"I need gift cards for a client. Read me the numbers on the back."', true, 'AI can copy a voice. Hang up and call the number you know.'],
    ['From: your plumber, at the address you always use\n"Invoice attached for unit 12. Same bank details as always."', false, 'Expected, from the usual address, and nothing changed. Checking the total is still smart.'],
    ['From: an applicant\n"My documents are here: application.pdf.exe"', true, 'A file that ends in .exe is a program, not a document.'],
  ];
  const question = (text) => new Promise((r) => { print(text); g.ask = r; g.busy = false; drawPrompt(); form.hidden = false; input.focus({ preventScroll: true }); screen.scrollTop = screen.scrollHeight; });
  const phish = async () => {
    const run = g.run; let right = 0;
    await lines(['PHISH OR LEGIT?', `${MAIL.length} messages. Type P for a phish, L for legit, Q to quit.`, '']);
    for (const [text, bad, why] of MAIL) {
      print(text, 'is-mail');
      let a = '';
      while (!/^[plq]/.test(a)) { a = (await question('P or L?')).toLowerCase(); if (run !== g.run) return; }
      if (a[0] === 'q') return;
      const ok = (a[0] === 'p') === bad;
      if (ok) { right += 1; beep(990, 80); } else { beep(150, 220); effect('shake', 350); }
      print(`${ok ? 'RIGHT.' : 'NOT QUITE.'} ${why}`, 'is-bright'); print();
    }
    g.cash += right * 500; drawHud();
    print(`You got ${right} of ${MAIL.length}.`);
    print(right === MAIL.length ? 'Perfect. Scammers hate you.' : 'Good practice. We teach this for a living: propdefend.com/services/security-awareness-staff-training/');
  };

  // ── Commands ───────────────────────────────────────────────────────
  const HELP = ['Things this computer knows:', '', '  HELP  CLS  DIR  CD  TYPE  VER  DATE  TIME  ECHO  COLOR  PING', '  TRACERT  IPCONFIG  NETSTAT  TREE  FORMAT  SHUTDOWN  EXIT', '', '  Unix:   type BASH, then LS  PWD  CAT  WHOAMI  UNAME  PS  TOP  SUDO', '          VIM  UPTIME  FORTUNE  COWSAY  NEOFETCH  RM', '  Cisco:  type CISCO, then ENABLE  SHOW VERSION  CONFIGURE TERMINAL', '', '  Games:  SNAKE  PHISH', '  Extras: SECRETS  SOUND ON  HISTORY', '', 'Old cheat codes work too. Try the one you still remember.'];
  const FORTUNES = ['A person who changes your bank details by email is not your vendor.', 'You will soon install an update. It will ask at a bad time.', 'The password on the sticky note is known to all who enter.', 'There is no cloud. It is just someone else\'s computer.', 'A backup you never tested is a wish.', 'He who clicks first, reads second, calls us third.'];
  const COLORS = { green: '', amber: 'is-amber', white: 'is-white', blue: 'is-blue' };
  const setColor = (c) => { screen.classList.remove('is-amber', 'is-white', 'is-blue'); if (COLORS[c]) screen.classList.add(COLORS[c]); };
  const LOCAL = '192.0.2.38';

  const list = (long) => {
    const items = Object.entries(here());
    if (g.mode === 'unix' && !long) { print(items.map(([k, v]) => (isDir(v) ? `${k.toLowerCase()}/` : k.toLowerCase())).join('  ')); return; }
    print(` Directory of C:\\${g.dir.join('\\')}`); print();
    items.forEach(([k, v]) => print(isDir(v) ? `${k.padEnd(28)}<DIR>       06-12-89` : `${k.padEnd(28)}${String((k.length * 731) % 9000 + 200).padStart(7)}     06-12-89`));
    print(`${String(items.length).padStart(9)} item(s)      640 KB free. Ought to be enough for anybody.`);
  };
  const open = async (name) => {
    const k = find(name);
    if (!k) { print(name ? 'File not found' : 'Which file?'); return; }
    if (k === 'SNAKE.EXE') { await snake(); return; }
    if (k === 'PHISH.EXE') { await phish(); return; }
    if (/INVOICE/.test(k)) { await virus(); return; }
    const v = here()[k];
    if (isDir(v)) { print('That is a folder. Try CD.'); return; }
    await lines(v, 30);
  };
  const virus = async () => {
    print('Opening invoice...'); await wait(700); effect('shake', 1500); effect('red', 1500);
    await lines(['YOUR FILES ARE BEING ENCRYPTED', '[####......] 40%', '[########..] 80%'], 500);
    await wait(500);
    await lines(['', '...stopped.', 'Relax, it is pretend. But a real one looks just like that,', 'and the file name ended in .PDF.EXE.'], 200, 'is-bright');
  };
  const ping = async (host) => {
    const h = (host || 'propdefend.com').slice(0, 60);
    print(`Pinging ${h} with 32 bytes of data:`); print();
    for (let i = 0; i < 4; i += 1) { await wait(450); print(`Reply from ${h}: bytes=32 time=${12 + ((h.length * 7 + i * 5) % 30)}ms TTL=57`); beep(880, 30); }
    print(); print('Packets: Sent = 4, Received = 4, Lost = 0 (0% loss). All pretend.');
  };

  const cisco = async (t, text) => {
    const m = g.mode;
    if (/^(ex|exit|quit|end)$/.test(t)) { g.mode = { if: 'config', config: 'enable', enable: 'user', user: 'dos' }[m]; if (t === 'end' && m !== 'user') g.mode = 'enable'; if (g.mode === 'dos') print('Connection to router closed.'); return true; }
    if (/^en(able)?$/.test(t)) { g.mode = 'enable'; print('Password: ********'); print('(It was "cisco". Please change that.)'); return true; }
    if (m === 'user' && !/^(sh|\?)/.test(t)) return false;
    if (/^conf(igure)?( t(erminal)?)?$/.test(t)) { g.mode = 'config'; print('Enter configuration commands, one per line. End with EXIT.'); return true; }
    if (/^hostname \S/.test(t) && m === 'config') { g.host = text.slice(9).replace(/[^\w-]/g, '').slice(0, 20) || 'Router'; return true; }
    if (/^int(erface)? /.test(t) && /config|if/.test(m)) { g.mode = 'if'; return true; }
    if (/^no shut(down)?$/.test(t) && m === 'if') { await lines(['%LINK-3-UPDOWN: Interface GigabitEthernet0/1, changed state to up', '%LINEPROTO-5-UPDOWN: Line protocol changed state to up'], 400); return true; }
    if (/^shut(down)?$/.test(t) && m === 'if') { print('%LINK-5-CHANGED: Interface administratively down'); print('Somewhere, a phone starts ringing.'); return true; }
    if (/^(wr(ite)?( mem(ory)?)?|copy run(ning-config)? start(up-config)?)$/.test(t)) { await wait(500); print('Building configuration...'); await wait(700); print('[OK]'); return true; }
    if (/^reload$/.test(t)) { print('Proceed with reload? [confirm]'); await wait(800); await lines(['System Bootstrap, Version 12.4', 'Loading... !!!!!!!!!!!!!!!!!!!!!!!!!!!!', 'It was DNS. It is always DNS.'], 500); g.mode = 'user'; return true; }
    if (/^sh(ow)? ver(sion)?$/.test(t)) { await lines(['Pretend IOS Software, PropCom 386, Version 12.4(1989)', `${g.host} uptime is 11 years, 3 weeks, 2 days`, 'System returned to ROM by someone tripping on the cable', 'Configuration register is 0x2102']); return true; }
    if (/^sh(ow)? ip int(erface)?( br(ief)?)?$/.test(t)) { await lines(['Interface              IP-Address      OK? Method Status', 'GigabitEthernet0/0     192.0.2.1       YES manual up', 'GigabitEthernet0/1     198.51.100.1    YES manual up', 'CoffeeMachine0/0       unassigned      YES unset  brewing']); return true; }
    if (/^sh(ow)? run(ning-config)?$/.test(t)) { await lines(['Building configuration...', '!', `hostname ${g.host}`, 'enable secret 5 <nice try>', '!', 'interface GigabitEthernet0/1', ' description DO NOT UNPLUG - SERIOUSLY, DAVE', '!', 'banner motd "Authorized rent collectors only"', '!', 'end'], 60); return true; }
    if (/^(\?|help|sh(ow)?( \?)?)$/.test(t)) { await lines(['  enable                    configure terminal', '  show version              hostname <name>', '  show ip interface brief   interface g0/1, then no shutdown', '  show running-config       write memory, reload, exit']); return true; }
    return false;
  };

  const run = async (raw) => {
    const text = raw.trim(), t = text.toLowerCase().replace(/\s+/g, ' ');
    if (!t) return;
    if (/^(user|enable|config|if)$/.test(g.mode)) { if (await cisco(t, text)) return; if (await secret(t)) return; if (!/^(help|cls|clear|secrets|sound)/.test(t)) { print("% Invalid input detected at '^' marker."); print('Type ? for the commands, EXIT to leave the router.'); return; } }
    if (await secret(t)) return;
    const [cmd, ...rest] = t.split(' '), arg = rest.join(' '), args = text.split(/\s+/).slice(1).join(' ');
    const unix = g.mode === 'unix';
    switch (cmd.replace(/\.(exe|com|bat)$/, '')) {
      case 'help': case '?': case 'man': await lines(HELP, 20); break;
      case 'secrets': case 'cheats': case 'hints':
        print(`SECRETS: ${save.found.length} of ${SECRETS.length}`); print();
        SECRETS.forEach(([n, h]) => { const f = save.found.includes(n); print(`${f ? '[x]' : '[ ]'} ${f ? n : h}`, f ? 'is-bright' : ''); });
        break;
      case 'cls': case 'clear': out.textContent = ''; break;
      case 'dir': case 'ls': case 'll': list(cmd !== 'ls' || /-l/.test(arg)); break;
      case 'tree': Object.entries(DISK).forEach(([k, v]) => { print(`+-- ${k}`); if (isDir(v)) Object.keys(v).forEach((x) => print(`|   +-- ${x}`)); }); break;
      case 'cd': case 'chdir': case 'cd..': case 'cd\\': {
        if (cmd === 'cd..' || arg === '..') g.dir.pop();
        else if (cmd === 'cd\\' || /^[\\/~]$/.test(arg) || (unix && !arg)) g.dir = [];
        else if (arg) { const k = find(arg.replace(/[\\/]$/, '')); if (k && isDir(here()[k])) g.dir.push(k); else print(unix ? `cd: ${args}: No such file or directory` : 'The system cannot find the path specified.'); }
        else print(`C:\\${g.dir.join('\\')}`);
        break;
      }
      case 'pwd': print(`/home/guest/${g.dir.join('/').toLowerCase()}`); break;
      case 'type': case 'cat': case 'more': case 'less': case 'start': case 'open': case 'run': await open(arg); break;
      case 'snake': await snake(); break;
      case 'phish': await phish(); break;
      case 'invoice_final_v2.pdf': await virus(); break;
      case 'ver': print('PropCom DOS Version 6.22 (pretend)'); break;
      case 'uname': print('PropUX propcom 1.0.0 #1 SMP Mon Jun 12 1989 i386'); break;
      case 'date': print(new Date().toDateString().replace(/\d{4}$/, '1989')); break;
      case 'time': print(new Date().toLocaleTimeString()); break;
      case 'echo': print(args); break;
      case 'whoami': print(g.god ? 'an unkillable guest' : 'guest'); break;
      case 'hostname': print('PROPCOM-386'); break;
      case 'history': g.history.slice(-20).forEach((h, i) => print(`${String(i + 1).padStart(4)}  ${h}`)); break;
      case 'color': if (arg in COLORS) setColor(arg); else print('COLOR GREEN, AMBER, WHITE or BLUE'); break;
      case 'sound': g.sound = arg === 'on'; print(`Sound is ${g.sound ? 'on' : 'off'}.`); beep(); break;
      case 'ping': await ping(args); break;
      case 'tracert': case 'traceroute': await lines(['Tracing the route, maximum 30 hops:', '  1    1 ms   your desk', '  2    4 ms   the router nobody has restarted since 2019', '  3   12 ms   a squirrel on a cable', '  4   19 ms   Salt Lake City', '  5   20 ms   destination reached. It waved back.'], 420); break;
      case 'ipconfig': case 'ifconfig': case 'ip': await lines(['Ethernet adapter Local Area Connection:', '', `   IP Address. . . . . . . : ${LOCAL}`, '   Subnet Mask . . . . . . : 255.255.255.0', '   Default Gateway . . . . : 192.0.2.1', '   (Not your real address. We are not that kind of website.)']); break;
      case 'netstat': await lines(['Proto  Local Address      Foreign Address        State', 'TCP    192.0.2.38:80      your-landlord:443      LISTENING', 'TCP    192.0.2.38:1989    the-90s:23             TIME_WAIT', 'TCP    192.0.2.38:7       echo-echo-echo:7       ESTABLISHED']); break;
      case 'ps': case 'top': case 'tasklist': await lines(['  PID  %CPU  COMMAND', '    1   0.1  init', '   38   2.0  minesweeper (hidden, boss is coming)', '   86  12.4  antivirus', '  404   0.0  motivation (not found)', ' 1989  85.5  chrome (3 tabs)']); break;
      case 'kill': print(arg.includes('1989') ? 'chrome: I am inevitable.' : 'Process ended. It had a family.'); break;
      case 'uptime': print(`up ${Math.max(1, Math.round((Date.now() - g.started) / 1000))} seconds, 1 user, load average: 0.38, 0.86, 3.86`); break;
      case 'fortune': print(FORTUNES[Math.floor(Math.random() * FORTUNES.length)]); break;
      case 'cowsay': { const s = (args || 'Moo. Turn on 2-step sign-in.').slice(0, 48); await lines([` ${'_'.repeat(s.length + 2)}`, `< ${s} >`, ` ${'-'.repeat(s.length + 2)}`, '        \\   ^__^', '         \\  (oo)\\_______', '            (__)\\       )\\/\\', '                ||----w |', '                ||     ||']); break; }
      case 'sl': await lines(['      ====        ________                ___________', '  _D _|  |_______/        \\__I_I_____===__|_________|', '   |(_)---  |   H\\________/ |   |        =|___ ___|', '   /     |  |   H  |  |     |   |         ||_| |_||', '  |oooooo|__|___H__/__|_____/[][]~\\_______|       |', 'You meant LS. You got a steam locomotive.'], 60); break;
      case 'neofetch': await lines(['  ######        guest@propcom', '  ##  ####      -------------', '  ##  #  ##     OS: PropUX 1.0 / DOS 6.22', '  ##  #  ##     CPU: 386, with the turbo button pressed', '      ####      Memory: 640K', '                Monitor: heavy']); break;
      case 'bash': case 'unix': case 'linux': case 'sh': case 'zsh': g.mode = 'unix'; print('Last login: Mon Jun 12 1989 on tty1'); break;
      case 'dos': case 'cmd': case 'command': g.mode = 'dos'; break;
      case 'cisco': case 'telnet': case 'router': case 'ssh': g.mode = 'user'; print('Connected to a pretend router. Type ? for commands, EXIT to leave.'); break;
      case 'win': case 'windows': print('Windows 3.1 needs 7 more floppy disks. Please insert disk 1.'); break;
      case 'sudo': case 'su': print('guest is not in the sudoers file. This incident will be reported.'); print('(To Dave. Dave is on vacation.)'); break;
      case 'make': print('What? Make it yourself.'); break;
      case 'vim': case 'vi': case 'emacs': case 'nano': g.vim = cmd.startsWith('vi'); print(g.vim ? 'You are now in vim. Nobody has ever found the way out.' : `${cmd} opened. Your colleagues have started an argument about it.`); break;
      case ':q': case ':q!': case ':wq': print(g.vim ? 'You escaped vim! Put it on your resume.' : 'You were not even in vim. Good instincts.'); g.vim = false; break;
      case 'mkdir': case 'touch': case 'copy': case 'cp': case 'mv': case 'move': case 'chmod': print('Disk is write protected. Somebody moved the little tab.'); break;
      case 'rm': case 'del': case 'deltree': case 'format':
        if (cmd === 'rm' && !/-\w*r/.test(arg)) { print('rm: nothing removed. This is a pretend disk.'); break; }
        await lines(['WARNING: ALL DATA WILL BE LOST', 'Deleting residents ........ done', 'Deleting leases ........... done', 'Deleting everything else .. done'], 420); effect('off', 1700); await wait(1700);
        await lines(['', 'Restored from backup. You are welcome.'], 300, 'is-bright'); break;
      case 'shutdown': case 'reboot': case 'restart': if (cmd === 'shutdown' && !/(-|\/)r/.test(arg)) { print('It is now safe to turn off your computer.'); await wait(1200); close(); } else await boot(); break;
      case 'exit': case 'quit': case 'logout': if (unix) g.mode = 'dos'; else close(); break;
      case 'hello': case 'hi': print('Hello. It has been a long time since anyone typed to me.'); break;
      case 'joke': print('Why did the hacker break up with the internet? Too many bad connections.'); break;
      default: {
        if (find(cmd)) { await open(cmd); break; }
        print(unix ? `${cmd}: command not found` : 'Bad command or file name'); beep(200, 90);
        if (Math.random() < 0.3) print('Try HELP, or an old cheat code.');
      }
    }
  };

  const boot = async () => {
    g.run += 1; const run0 = g.run;
    out.textContent = ''; form.hidden = true; hud.hidden = true; g.mode = 'dos'; g.dir = []; g.ask = null; g.keys = null;
    const mem = print('');
    for (let k = 0; k <= 640; k += 64) { if (run0 !== g.run) return; mem.textContent = `${String(k).padStart(3, '0')} KB OK`; await wait(35); }
    beep(1000, 120);
    await lines(['PropCom 386 BIOS, (c) 1989', 'Detecting drive C: ... found it, behind the filing cabinet', 'Loading PC-DEFEND ... OK', ''], 170);
    if (run0 !== g.run) return;
    await lines(['Welcome. Type HELP, or a cheat code you still remember.', ''], 60, 'is-bright');
    hud.hidden = false; form.hidden = false; drawHud(); drawPrompt(); input.focus({ preventScroll: true });
  };

  // ── Input ──────────────────────────────────────────────────────────
  const showTyped = () => { typed.textContent = input.value; screen.scrollTop = screen.scrollHeight; };
  input.addEventListener('input', showTyped);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (g.busy) return;
    const v = input.value; input.value = ''; showTyped(); print(prompt() + v);
    if (g.ask) { const r = g.ask; g.ask = null; g.busy = true; form.hidden = true; r(v.trim()); return; }
    if (v.trim()) { g.history.push(v.trim().slice(0, 120)); } g.at = g.history.length;
    g.busy = true; form.hidden = true; const r0 = g.run;
    try { await run(v); } finally {
      if (!g.ask) g.busy = false;
      if (dialog.open && (r0 === g.run || !g.busy)) { form.hidden = false; drawHud(); drawPrompt(); input.focus({ preventScroll: true }); screen.scrollTop = screen.scrollHeight; }
    }
  });
  const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  let pressed = [];
  dialog.addEventListener('keydown', async (e) => {
    const k = e.key.toLowerCase();
    if (g.keys) { if (g.keys(k)) e.preventDefault(); return; }
    pressed = [...pressed, k].slice(-KONAMI.length);
    if (!g.busy && pressed.join() === KONAMI.join()) { e.preventDefault(); pressed = []; input.value = ''; showTyped(); g.busy = true; form.hidden = true; await secret('konami'); g.busy = false; form.hidden = false; input.focus(); return; }
    if (k === 'arrowup' || k === 'arrowdown') {
      e.preventDefault(); g.at = Math.max(0, Math.min(g.history.length, g.at + (k === 'arrowup' ? -1 : 1))); input.value = g.history[g.at] || ''; showTyped();
    } else if (k === 'c' && e.ctrlKey && !String(window.getSelection())) { input.value = ''; showTyped(); print('^C'); }
  });
  screen.addEventListener('click', () => { if (!String(window.getSelection()) && !form.hidden) input.focus({ preventScroll: true }); });

  // ── On and off ─────────────────────────────────────────────────────
  let from = null;
  const openPc = async (button) => {
    if (dialog.open) return;
    from = button;
    dialog.showModal();
    document.documentElement.classList.add('has-player');
    await boot();
  };
  const close = () => {
    if (!dialog.open || dialog.classList.contains('is-closing')) return;
    g.run += 1;
    dialog.classList.add('is-closing');
    setTimeout(() => {
      dialog.classList.remove('is-closing'); dialog.close(); g.busy = false; g.ask = null; g.keys = null;
      document.documentElement.classList.remove('has-player');
      if (from) from.focus({ preventScroll: true });
    }, still ? 0 : 320);
  };
  $('.pc__power').addEventListener('click', close);
  dialog.addEventListener('cancel', (e) => { e.preventDefault(); if (g.keys) g.keys('escape'); else close(); });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });

  window.pdConsole = { open: (b) => (css.sheet ? openPc(b) : css.addEventListener('load', () => openPc(b), { once: true })) };
})();
