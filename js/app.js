/* 화면, 대화창, 소리, 저장, 입장. 마을 3D는 js/world 안에 있다 */
(() => {
  const $ = i => document.getElementById(i),
    random = (a = 1, b = 0) => b + Math.random() * (a - b),
    clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    toNumber = (v, d = 0) => (Number.isFinite(v) ? v : d),
    pick = a => a[(Math.random() * a.length) | 0];
  const save = (k, v) => {
    try {
      localStorage.setItem('burn.' + k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  };
  const load = (k, d) => {
    try {
      const v = JSON.parse(localStorage.getItem('burn.' + k));
      return v == null || Array.isArray(v) !== Array.isArray(d) ? d : v;
    } catch {
      return d;
    }
  };
  const player = {
    nick: load('nick', ''),
    c: clamp(load('scarf', 0) | 0, 0, 4),
    x: Math.random() * 2.4 - 1.2,
    z: 14 + Math.random() * 1.8,
    ry: Math.PI,
    sp: 0,
    sit: 0,
    burns: 0,
    burnAt: 0,
    pats: 0,
    patTo: '',
    glide: null,
  };
  let burnLog = load('log', []),
    letters = load('letters', []),
    ashCount = toNumber(load('ash', 5), 5),
    ownedItems = load('own', {}),
    stars = load('stars', 0) | 0;
  let inside = false,
    path = [],
    arrive = null,
    rest = null;
  const isOn = i => ownedItems[i] === 1;
  const addLog = (k, m = '') => {
    burnLog.push({
      at: Date.now(),
      k,
      m,
    });
    if (burnLog.length > 3000) burnLog.shift();
    save('log', burnLog);
  };
  const addAsh = n => {
    ashCount += n;
    save('ash', ashCount);
  };

  // 인사말. '다시 보지 않기'를 누르기 전까지 들어올 때마다 뜬다
  const hello = $('hello');
  $('helloOk').onclick = () => hello.close();
  $('helloNever').onclick = () => {
    save('helloSeen', true);
    hello.close();
  };
  $('why').onclick = () => hello.showModal();
  if (!load('helloSeen', false)) hello.showModal();

  // 3D 마을
  const loadScript = src =>
    new Promise((ok, no) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = ok;
      el.onerror = () => no(Error(src));
      document.body.append(el);
    });
  let world = null,
    hero = null;
  // 표면 무늬와 마을을 한 조각씩 만들고, 사이사이 화면이 움직일 틈을 준다
  const ready = (async () => {
    const breath = () => new Promise(r => setTimeout(r, 16));
    let done = 0,
      total = WORLD_FILES.length;
    const progress = () => {
      const percent = Math.round((done / total) * 100);
      $('start').textContent = `마을을 짓는 중 ${percent}%`;
      $('load').setAttribute('aria-valuenow', percent);
      $('load').firstElementChild.style.width = percent + '%';
    };
    progress();
    const fonts = Promise.race([
      Promise.all([
        document.fonts?.load('40px "Yeon Sung"', '서고만물상우체국찻집감정소각장마음줄' + FIREWORKS.cheers.join('')),
        document.fonts?.load('40px "Gowun Dodum"', '고양이집배원부엉이서기나방떠돌이상인거북이찻집주인'),
      ]),
      new Promise(r => setTimeout(r, 2500)),
    ]).catch(() => {});
    for (const f of WORLD_FILES) {
      if (f.startsWith('07-')) await fonts;
      await breath();
      await loadScript('js/world/' + f);
      if (f.startsWith('02-')) {
        const names = [...new Set(Object.values(materials).map(m => m.o?.tex).filter(Boolean))];
        total += names.length;
        for (const name of names) {
          await breath();
          SURFACES[name].t ||= SURFACES[name]();
          done++;
          progress();
        }
      }
      done++;
      progress();
    }
    world = World;
    World.people = () => [...others].filter(([, o]) => o.a).map(([id, o]) => ({ id, x: o.x, z: o.z, sit: o.sit }));
    World.onBoom = (size, crackle) => audible() && sounds.boom(size, crackle);
    World.onTap = (k, x, z) => {
      // 앉아서도 옆 사람은 토닥일 수 있다
      if (k === 'person' && rest && !rest.timed) return patSomeone(x);
      if (busy()) return;
      if (k === 'person') return patSomeone(x);
      if (k !== 'ground') return visit(k);
      // 통나무를 누르면 가서 앉는다
      const seat = world.logSeats.find(q => Math.hypot(q.x - x, q.z - z) < 0.75);
      seat ? sitOnLog(seat) : walkTo(x, z);
    };
    hero = world.avatar(player.c, '', true);
    hero.o.visible = false;
  })();
  const walkTo = (x, z, then = null) => {
    if (rest) return;
    path = world.route(player.x, player.z, x, z);
    let l = 0,
      p = [player.x, player.z];
    for (const q of path) {
      l += Math.hypot(q[0] - p[0], q[1] - p[1]);
      p = q;
    }
    jog = l > 9;
    arrive = then;
    if (!path.length && then) {
      arrive = null;
      then();
    }
  };
  let jog = false,
    blaze = 0;
  /* 보랏빛 불꽃. 누가 피우든 정해진 시간만 탄다.
     피운 사람의 화면이 멈춰 꺼졌다는 소식이 안 와도, 받는 쪽에서 시간을 재서 끈다 */
  const POTION = ITEMS.find(i => i.id === 'potion');
  let potionUntil = load('potionUntil', 0);
  const potionLeft = () => clamp(potionUntil - Date.now(), 0, POTION.minutes * 60e3);
  const potionPeer = () => [...others.values()].find(o => o.f && Date.now() < o.fUntil);
  const purple = () => potionLeft() > 0 || !!potionPeer();
  const orbs = {},
    glowImage = c =>
      (orbs[c] ??= (() => {
        const k = document.createElement('canvas');
        k.width = k.height = 64;
        const g = k.getContext('2d'),
          r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        r.addColorStop(0, '#fff');
        r.addColorStop(0.4, 'rgba(255,255,255,.38)');
        r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r;
        g.fillRect(0, 0, 64, 64);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = c;
        g.fillRect(0, 0, 64, 64);
        return k;
      })());
  function flyStar(mine) {
    const n = mine && isOn('stardust') ? 3 : 1;
    world?.star(n, mine, mine && n === 3, stars);
    if (mine)
      setTimeout(() => {
        stars += n;
        save('stars', stars);
      }, 3400);
  }

  // 소리. 만드는 방법은 sound.js에 있다
  let AC, sounds;
  const SOUND_MODES = ['소리와 음악', '소리만', '소리 꺼짐'];
  let soundMode = clamp(load('sound', 0) | 0, 0, 2);
  const audible = () => AC && AC.state === 'running';
  function applySoundMode() {
    $('mute').textContent = SOUND_MODES[soundMode];
    if (!sounds) return;
    sounds.mute(soundMode === 2);
    sounds.music(soundMode === 0);
  }
  function sound() {
    if (AC) {
      AC.resume();
      return;
    }
    try {
      AC = new (window.AudioContext || webkitAudioContext)();
    } catch {
      return;
    }
    sounds = createSound(AC);
    applySoundMode();
  }
  function bell(freq, volume) {
    if (audible()) sounds.bell(freq, volume);
  }
  // 전화나 다른 앱 때문에 소리가 끊겼으면 다음에 화면을 누를 때 이어서 튼다
  addEventListener('pointerdown', () => AC && AC.state !== 'running' && AC.resume());
  const sky = { snow: 0, rain: 0, lying: 0, cover: 0, fog: 0 };
  let rainHeard = 0;
  function tickSound() {
    if (!audible()) return;
    const toFire = Math.hypot(player.x, player.z + 4) - 2;
    const toCamp = (Math.hypot(player.x + 9.6, player.z - 14) - 1) * 1.3;
    const near = blaze ? 1 : rest ? 0.75 : clamp(1 - Math.min(toFire, toCamp) / 22, 0, 1) ** 1.6;
    sounds.fire(near, Math.min(1, blaze + (isOn('match') ? 0.35 : 0)));
    if (rainHeard !== sky.rain) sounds.rain((rainHeard = sky.rain));
    sounds.tick();
  }
  // far: 나에게서 떨어진 거리. 다른 사람 발소리는 가까울 때만 작게 들린다
  function footstep(kind, run, far = 0) {
    if (audible() && far < 9) sounds.step(kind, run, sky.rain > 0, far ? 0.45 * (1 - far / 9) : 1);
  }
  $('mute').onclick = () => {
    soundMode = (soundMode + 1) % 3;
    save('sound', soundMode);
    sound();
    applySoundMode();
  };
  applySoundMode();
  document.addEventListener('visibilitychange', () => {
    if (AC) document.hidden ? AC.suspend() : AC.resume();
  });

  // 실시간 접속
  let room = null,
    lastSent = '';
  // a(아바타)가 없으면 접속은 했지만 아직 자리를 모르는 사람
  const others = new Map(),
    burns = new Map();
  function recent() {
    const n = Date.now();
    let c = player.burnAt && n - player.burnAt < RECENT ? 1 : 0;
    for (const t of burns.values()) if (n - t < RECENT) c++;
    return c;
  }
  function updateHud() {
    const c = recent();
    $('burned').textContent = c ? `방금 태운 사람 ${c}명` : '아직 태운 사람이 없어요';
    const sit = [...others.values()].filter(o => o.sit).length + (player.sit ? 1 : 0);
    $('here').textContent =
      (others.size ? `지금 마을에 ${1 + others.size}명` : '지금 마을에 나 혼자') +
      (sit && others.size ? `, 쉬는 중 ${sit}명` : '');
  }

  /* 내 상태 보내기. 적은 글은 보내지 않는다.
     무료 서버는 1초에 100건까지라서, 사람이 많을수록 뜸하게 보내고 받는 쪽이 사이를 이어 그린다 */
  let sentAt = 0,
    lastMotion = '';
  function share(force) {
    if (!room?.online || !inside || !others.size) return;
    const walking = player.sp > 0.3;
    const state = {
      n: player.nick || '지나가던 숯',
      c: player.c,
      x: +player.x.toFixed(2),
      z: +player.z.toFixed(2),
      r: +player.ry.toFixed(1),
      v: walking ? +player.sp.toFixed(1) : 0,
      s: player.sit,
      b: player.burns,
      t: player.burnAt,
      p: player.pats,
      to: player.patTo,
      f: potionLeft() > 0 ? 1 : 0,
      m: hero.snack >= 0 ? 1 : 0,
    };
    const text = JSON.stringify(state);
    if (!force && text === lastSent) return;
    // 멈추거나 앉거나 태운 것은 바로, 걷는 중에는 간격을 두고 알린다
    const motion = [walking, state.s, state.b, state.p, state.f, state.m].join();
    const now = Date.now();
    const gap = motion === lastMotion ? 400 + 60 * others.size : 100;
    if (!force && now - sentAt < gap) return;
    sentAt = now;
    lastSent = text;
    lastMotion = motion;
    // 늦게 들어온 사람도 굽던 중간부터 보게 지난 시간을 함께 보낸다
    if (state.m) state.m = +Math.max(0.1, hero.snack).toFixed(1);
    room.send(state).catch(() => {});
  }

  const speak = (o, t) => o?.say(t);
  // 화면 위쪽에 잠깐 떴다 사라지는 소식
  const newsLine = [];
  let newsTimer = 0;
  function news(text) {
    if (!newsLine.includes(text)) newsLine.push(text);
    if (!newsTimer) nextNews();
  }
  function nextNews() {
    const text = newsLine.shift();
    $('news').classList.toggle('on', !!text);
    if (text) $('news').textContent = text;
    // 기다리는 소식이 있으면 조금 빨리 넘긴다
    newsTimer = text ? setTimeout(nextNews, newsLine.length ? 3500 : 5000) : 0;
  }
  function peerLeft(id) {
    others.get(id)?.a.remove();
    others.delete(id);
    updateHud();
  }
  // 다른 사람이 보낸 값은 믿지 않고 하나씩 범위를 확인해서 쓴다
  const goodName = n => {
    const name = String(n || '').trim().slice(0, 10);
    return !name || BAD_NAME.test(name) ? '지나가던 숯' : name;
  };
  function peerState(id, d) {
    if (!world || !Number.isFinite(d.x) || !Number.isFinite(d.z)) return;
    const n = goodName(d.n),
      c = clamp(toNumber(d.c) | 0, 0, 4),
      x = clamp(d.x, -30, 30),
      z = clamp(d.z, -26, 26);
    let o = others.get(id);
    if (!o?.a) {
      if (others.size >= 40 && !o) return;
      o = { a: world.avatar(c, n, false), n, c, x, z, ry: toNumber(d.r), sp: 0, b: toNumber(d.b), p: toNumber(d.p) };
      others.set(id, o);
    }
    if (o.n !== n) o.a.label((o.n = n));
    if (o.c !== c) o.a.color((o.c = c));
    if (d.f === 1 && !o.f) {
      o.fUntil = Date.now() + POTION.minutes * 60e3;
      news(`${n}님이 보랏빛 불꽃을 피웠어요`);
    }
    Object.assign(o, {
      tx: x,
      tz: z,
      tr: toNumber(d.r),
      v: clamp(toNumber(d.v), 0, 6),
      at: performance.now(),
      sit: clamp(toNumber(d.s) | 0, 0, 2),
      f: d.f === 1,
    });
    const roasting = clamp(toNumber(d.m), 0, 60);
    if (!!roasting !== !!o.m) o.a.roast(roasting > 0, roasting);
    o.m = roasting;
    if (toNumber(d.t) > 0) burns.set(id, Math.min(Date.now(), d.t));
    if (toNumber(d.b) > o.b) {
      o.b = d.b;
      burns.set(id, Date.now());
      flyStar(false);
      speak(o.a, '한 장 태웠어요');
    }
    if (toNumber(d.p) > o.p) {
      o.p = d.p;
      const mine = room && d.to === room.me;
      const target = mine ? hero : others.get(d.to)?.a;
      if (target && target !== o.a) {
        o.a.pat(target);
        target.patted();
      } else speak(o.a, '토닥토닥');
      if (mine) {
        news(`${n}님이 토닥여 줬어요`);
        if (audible()) sounds.pat();
      }
    }
    updateHud();
  }
  // 서버 주소가 없거나 접속이 안 되면 혼자 있는 마을로 그대로 쓴다
  async function connect() {
    if (!SERVER.url || !SERVER.key || room) return;
    try {
      await loadScript('lib/realtime.min.js');
      await loadScript('js/room.js');
    } catch {
      return;
    }
    const known = id => {
      if (others.size < 40 && !others.has(id)) others.set(id, {});
    };
    room = openRoom({
      onJoin(id) {
        known(id);
        // 새로 온 사람에게 내 자리를 알려 준다. 여럿이 한꺼번에 보내지 않게 조금씩 어긋나게 한다
        setTimeout(share, 100 + Math.random() * 600, true);
        updateHud();
      },
      onLeave: peerLeft,
      onNews(what) {
        if (what === 'board') refreshNotes();
        if (what === 'show') setTimeout(loadShows, Math.random() * 1500);
      },
      onState: peerState,
      onOnline(ids) {
        for (const id of [...others.keys()]) if (!ids.includes(id)) peerLeft(id);
        ids.forEach(known);
        updateHud();
      },
    });
  }
  setInterval(share, 100);
  setInterval(updateHud, 5000);
  updateHud();
  /* 토닥토닥. 가까이 있는 사람에게 다가가서 토닥여 준다. 아무도 없으면 혼자 손을 흔든다 */
  let patAt = -1e9,
    patHint = false;
  const apart = o => Math.hypot(o.x - player.x, o.z - player.z);
  function someoneNear() {
    const reach = rest ? 1.8 : 7;
    let best = null;
    for (const [id, o] of others) if (o.a && apart(o) < reach && (!best || apart(o) < apart(others.get(best)))) best = id;
    return best;
  }
  function patNow(id) {
    const o = others.get(id);
    patAt = performance.now();
    player.pats++;
    player.patTo = o ? id : '';
    if (o) {
      if (!rest) player.face = Math.atan2(o.x - player.x, o.z - player.z);
      hero.pat(o.a);
      o.a.patted();
      if (audible()) sounds.pat();
    } else speak(hero, '토닥토닥');
    share();
  }
  function patSomeone(id) {
    if (!inside || player.glide || performance.now() - patAt < 2800) return;
    const o = others.get(id);
    if (!o?.a) return patNow('');
    if (apart(o) < (rest ? 1.8 : 1.45)) return patNow(id);
    if (rest) return;
    // 통나무에 앉은 사람은 앞에서, 서 있는 사람은 내가 온 쪽에서 다가간다
    const seat = o.sit === 2 && world.logSeats.find(q => Math.hypot(q.x - o.x, q.z - o.z) < 0.5);
    const from = seat ? seat.ry : Math.atan2(player.x - o.x, player.z - o.z);
    const spots = [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3.1].map(a => [o.x + Math.sin(from + a) * 1.05, o.z + Math.cos(from + a) * 1.05]);
    const spot = seat ? seat.front : spots.find(p => world.free(...p));
    if (!spot) return;
    walkTo(...spot, () => {
      if (others.has(id) && apart(o) < 1.9) patNow(id);
    });
  }
  $('pat').onclick = () => patSomeone(someoneNear());
  function tickPat() {
    const id = inside && !player.glide ? someoneNear() : null;
    $('pat').classList.toggle('near', !!id);
    if (id && !patHint && apart(others.get(id)) < 4) {
      patHint = true;
      news(`토닥토닥을 누르면 ${others.get(id).n}님에게 다가가 토닥여 줘요`);
    }
  }

  // 조작
  const keys = {},
    dir = {
      KeyW: [0, -1],
      ArrowUp: [0, -1],
      KeyS: [0, 1],
      ArrowDown: [0, 1],
      KeyA: [-1, 0],
      ArrowLeft: [-1, 0],
      KeyD: [1, 0],
      ArrowRight: [1, 0],
    };
  /* 손가락으로 조작하는 기기 */
  let onTouch = matchMedia('(pointer: coarse)').matches;
  const stick = createStick($('stick'), () => {
    path = [];
    arrive = null;
    if (rest?.log) stand();
  });
  const markTouch = () => {
    document.body.classList.toggle('touch', onTouch);
    $('wide').hidden = !onTouch;
  };
  markTouch();
  // 마우스와 터치를 다 쓰는 노트북은 화면을 처음 만질 때 조이스틱을 꺼낸다
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || onTouch) return;
    onTouch = true;
    markTouch();
  });
  const upright = () => innerHeight > innerWidth;
  async function goWide() {
    if (!(await wideScreen.open()) && upright()) news('휴대폰을 옆으로 돌리면 넓게 볼 수 있어요');
  }
  $('wide').onclick = () => (wideScreen.on ? wideScreen.close() : goWide());
  document.addEventListener('fullscreenchange', () => ($('wide').textContent = wideScreen.on ? '원래대로' : '가로로'));

  const busy = () => !inside || rest || player.glide || document.querySelector('dialog[open]');
  addEventListener('keydown', e => {
    keys.shift = e.shiftKey;
    if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.ctrlKey || e.metaKey) return;
    if (dir[e.code] && rest?.log) stand();
    if (dir[e.code] && !busy()) {
      keys[e.code] = 1;
      path = [];
      arrive = null;
      e.preventDefault();
    }
    if (e.code === 'KeyE' && !e.repeat && !busy() && near) {
      e.preventDefault();
      act();
    }
    if (e.code === 'Escape' && rest) stand();
  });
  addEventListener('keyup', e => {
    keys.shift = e.shiftKey;
    delete keys[e.code];
  });
  addEventListener('blur', () => {
    for (const k in keys) delete keys[k];
  });
  const visit = k => {
    const p =
      k === 'kiln'
        ? {
            ...KILN,
            x: 0,
            z: -4,
          }
        : k === 'board'
          ? BOARD
          : NPC[k];
    walkTo(...p.at, () => {
      player.face = Math.atan2(p.x - player.x, p.z - player.z);
      openPanel(k);
    });
  };
  const FLAME =
    "'data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 48"><g stroke="#43302a" stroke-width="2" stroke-linejoin="round"><path d="M12 40l34-7 2 6-34 7zM48 40L14 33l-2 6 34 7z" fill="#8a5c3f"/><path d="M30 3c2 9 14 14 13 25-1 8-7 11-13 11s-13-4-13-12c0-6 4-8 5-13 3 2 4 4 4 6 4-4 5-10 4-17z" fill="#e8642c"/></g><path d="M31 18c1 6 7 8 6 14-1 4-4 5-7 5s-7-2-7-6 4-5 4-8c2 1 2 2 2 3 2-2 2-5 2-8z" fill="#ffc658"/></svg>'
    ).replace(/'/g, '%27') +
    "'";
  const PAPER_ICON =
    "'data:image/svg+xml," +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 48"><path d="M2 9q28 7 56 0" fill="none" stroke="#8a5c3f" stroke-width="2.4"/><g stroke="#43302a" stroke-width="2" stroke-linejoin="round"><path d="M8 13l15 1.500-1.500 22-15-1.500z" fill="#fff3cf"/><path d="M25 14.500h14v22H25z" fill="#ffd9d2"/><path d="M42 14.500l13-2 2 21-13 2z" fill="#d3e4f5"/></g><path d="M11 21l8 .8M10.700 26l6 .6M28 22h8M28 27h6M46 20.500l7-1M46.500 26l5-.7" stroke="#8a6a55" stroke-width="1.800"/></svg>'
    ).replace(/'/g, '%27') +
    "'";
  $('dock').innerHTML = [
    ['kiln', '태우기'],
    ['cat', '고양이'],
    ['owl', '부엉이'],
    ['moth', '나방'],
    ['turtle', '거북이'],
    ['board', '마음줄'],
  ]
    .map(
      ([k, t]) =>
        `<button data-k="${k}"><i style="background-image:url(${{ kiln: FLAME, board: PAPER_ICON }[k] || `art/${k}.webp`});${['kiln', 'turtle', 'board'].includes(k) ? 'background-size:contain;background-position:center' : ''}"></i>${t}</button>`
    )
    .join('');
  $('dock').onclick = e => {
    const b = e.target.closest('button');
    if (b && !busy()) {
      b.blur();
      visit(b.dataset.k);
    }
  };
  let near = null;
  const act = () => (near.seat ? sitOnLog(near.seat) : openPanel(near.k));
  $('act').onclick = () => near && !busy() && act();

  // 대화창
  const panel = $('panel');
  let mood = '',
    weekOff = 0;
  const closePanel = () => {
    if (panel.open) panel.close();
  };
  function openPanel(k) {
    sound();
    path = [];
    const n = { kiln: KILN, board: BOARD }[k] || NPC[k];
    $('pName').textContent = n.name;
    $('pRole').textContent = n.role;
    $('pArt').src = k === 'board' ? 'art/board.svg' : `art/${k === 'kiln' ? 'sum' + player.c : k}.webp`;
    $('pSay').textContent = n.says.length ? pick(n.says) : '';
    for (const s of panel.querySelectorAll('[data-p]')) s.hidden = s.dataset.p !== k;
    // 마음줄은 글이 크게 보이도록 그림 칸 없이 넓게 연다
    panel.classList.toggle('reading', k === 'board');
    ({
      kiln() {
        $('doShred').hidden = !isOn('shredder');
        $('ask').hidden = !isOn('letters');
      },
      cat: drawLetters,
      owl() {
        weekOff = 0;
        drawWeek();
      },
      moth: drawShop,
      board() {
        noteSay('');
        openNoteForm(false);
        loadNotes();
      },
      turtle() {
        const n = [...others.values()].filter(o => o.sit).length;
        $('tea').textContent = n ? `지금 ${n}명이 불 곁에서 쉬고 있네.` : '';
      },
    })[k]();
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    if (k === 'kiln') $('worry').focus();
    else $('pClose').focus();
  }
  $('pClose').onclick = closePanel;
  panel.addEventListener('close', () => document.activeElement?.blur());
  panel.addEventListener('click', e => {
    if (e.target === panel) closePanel();
  });

  /* 가마 */
  $('moods').innerHTML = MOODS.map(m => `<button aria-pressed="false">${m}</button>`).join('');
  $('moods').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    mood = mood === b.textContent ? '' : b.textContent;
    for (const k of $('moods').children) k.setAttribute('aria-pressed', k.textContent === mood);
  };
  $('ask').onclick = () => {
    $('worry').placeholder = pick(ASKS.filter(a => a !== $('worry').placeholder));
    $('worry').focus();
  };
  $('toCat').onclick = () => {
    const t = $('worry').value;
    if (t.trim()) {
      $('letter').value = t;
      $('worry').value = '';
    }
    closePanel();
    visit('cat');
  };
  const fireDialog = $('fire');
  let run = 0;
  $('doBurn').onclick = () => ritual('burn');
  $('doShred').onclick = () => ritual('shred');
  const shredderArt = new Image();
  function ritual(kind) {
    if (kind === 'shred' && !shredderArt.src) shredderArt.src = 'art/shredder.webp';
    const t = $('worry').value.trim(),
      m = mood;
    $('worry').value = '';
    closePanel();
    fireDialog.showModal();
    $('doneB').hidden = true;
    $('doneT').textContent = kind === 'burn' ? '타는 중이에요' : '갈아 버리는 중이에요';
    $('doneP').textContent = '잠시 소리만 들어 보세요.';
    const id = ++run,
      pens = document.fonts?.load?.(`26px "Nanum Pen Script"`, t + m) ?? Promise.resolve();
    Promise.race([pens, new Promise(r => setTimeout(r, 1200))])
      .catch(() => {})
      .then(() => {
        if (id === run && fireDialog.open)
          (kind === 'burn' ? burnPaper : shredPaper)(t, m, () => done(kind, m));
      });
  }
  fireDialog.addEventListener('close', () => {
    run++;
    blaze = 0;
    document.activeElement?.blur();
  });
  $('again').onclick = () => {
    fireDialog.close();
    openPanel('kiln');
  };
  $('out').onclick = () => fireDialog.close();
  $('goTea').onclick = () => {
    fireDialog.close();
    visit('turtle');
  };
  function done(kind, m) {
    addLog(kind, m);
    addAsh(3);
    if (kind === 'burn') {
      player.burns++;
      player.burnAt = Date.now();
      share();
      flyStar(true);
    }
    blaze = 0;
    updateHud();
    const c = recent();
    $('doneT').textContent = kind === 'burn' ? '다 탔어요' : '형체도 없어요';
    $('doneP').textContent =
      (kind === 'burn'
        ? c > 1
          ? `방금 태운 사람 ${c}명. 당신만 그런 밤이 아니었어요.`
          : '불씨 하나가 올라가 별이 됐어요.'
        : '이제 아무도 못 읽어요.') + ' 재 3개를 얻었어요.';
    $('doneB').hidden = false;
    $('goTea').focus();
  }
  function wrapText(g, t, w) {
    const out = [];
    for (const para of t.split('\n')) {
      let l = '';
      for (const ch of para) {
        if (g.measureText(l + ch).width > w) {
          out.push(l);
          l = ch.trimStart();
        } else l += ch;
      }
      out.push(l);
    }
    return out;
  }
  function paper(txt, tag, w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.fillStyle = '#fbf1da';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#dccdae';
    for (let y = 58; y < h - 10; y += 28) g.fillRect(16, y, w - 32, 1);
    g.fillStyle = '#43302a';
    if (tag) {
      g.font = '22px "Yeon Sung","Malgun Gothic"';
      g.fillText(tag, 18, 34);
    }
    const f = n => {
      g.font = `${n}px "Nanum Pen Script","Malgun Gothic",cursive`;
    };
    f(26);
    let ls = wrapText(g, txt, w - 38),
      lh = 28;
    const max = ((h - 66) / 28) | 0;
    if (ls.length > max) {
      lh = Math.max(14, (h - 66) / ls.length);
      f(lh * 0.95);
      ls = wrapText(g, txt, w - 38);
      lh = Math.min(lh, (h - 66) / ls.length);
    }
    ls.forEach((l, i) => g.fillText(l, 19, 54 + i * lh));
    return c;
  }
  function burnPaper(txt, tag, end) {
    const id = ++run,
      g = $('sheet').getContext('2d', {
        willReadFrequently: true,
      }),
      w = 400,
      h = 500,
      px = 50,
      py = 90,
      pw = 300,
      ph = 390,
      pp = purple(),
      big = isOn('match') ? 1.5 : 1;
    g.clearRect(0, 0, w, h);
    g.drawImage(paper(txt, tag, pw, ph), px, py);
    const base = g.getImageData(0, 0, w, h),
      out = g.createImageData(w, h),
      s = base.data,
      o = out.data,
      when = new Float32Array(w * h);
    const gw = 34,
      gh = 42,
      a = Float32Array.from(
        {
          length: gw * gh,
        },
        Math.random
      ),
      sm = (x, y) => {
        const i = x | 0,
          j = y | 0,
          u = x - i,
          v = y - j,
          p = u * u * (3 - 2 * u),
          q = v * v * (3 - 2 * v),
          k = j * gw + i;
        return (a[k] * (1 - p) + a[k + 1] * p) * (1 - q) + (a[k + gw] * (1 - p) + a[k + gw + 1] * p) * q;
      },
      cx = random(290, 110);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        when[y * w + x] =
          clamp(Math.hypot((x - cx) * 0.75, h - 20 - y) / 480, 0, 1) * 0.86 +
          sm(x / 42, y / 42) * 0.13 +
          sm(x / 14, y / 14) * 0.05 +
          0.03;
    const dur = calm ? 6000 : isOn('match') ? 8000 : 10000,
      t0 = performance.now(),
      em = [];
    blaze = 1;
    requestAnimationFrame(function frame(now) {
      if (id !== run) return;
      const t = (Math.max(0, now - t0) / dur) * 1.1;
      for (let i = 0, k = 0; i < when.length; i++, k += 4) {
        const al = s[k + 3],
          d = when[i] - t;
        if (!al || d < 0) {
          o[k + 3] = 0;
          continue;
        }
        let r = s[k],
          G = s[k + 1],
          b = s[k + 2];
        if (d < 0.009) {
          if (pp) {
            r = 205;
            G = 120;
            b = 255;
          } else {
            r = 255;
            G = 190 - d * 9000;
            b = 70;
          }
        } else if (d < 0.035) {
          r = 38;
          G = 20;
          b = 16;
        } else if (d < 0.13) {
          const m = (d - 0.035) / 0.095;
          r = r * m + 70 * (1 - m);
          G = G * m + 38 * (1 - m);
          b = b * m + 22 * (1 - m);
        }
        o[k] = r;
        o[k + 1] = G;
        o[k + 2] = b;
        o[k + 3] = al;
      }
      g.putImageData(out, 0, 0);
      if (!calm && t < 1)
        for (let n = 0; n < 34 * big; n++) {
          const x = random(px + pw, px) | 0,
            y = random(py + ph, py) | 0;
          if (Math.abs(when[y * w + x] - t) < 0.012)
            em.push({
              x,
              y,
              l: 1,
              v: random(2.2, 0.8) * big,
              w: random(6),
              s: random(17, 6) * big,
            });
        }
      g.globalCompositeOperation = 'lighter';
      for (let i = em.length; i--;) {
        const e = em[i];
        e.y -= e.v;
        e.x += Math.sin((e.w += 0.12)) * 0.7;
        e.l -= 0.022;
        if (e.l <= 0) {
          em.splice(i, 1);
          continue;
        }
        const r = e.s * e.l;
        g.globalAlpha = e.l * 0.8;
        g.drawImage(
          glowImage(pp ? (e.l > 0.6 ? '#d9a6ff' : '#7a35ff') : e.l > 0.6 ? '#ffc04d' : '#ff5a1e'),
          e.x - r,
          e.y - r * 1.4,
          r * 2,
          r * 2.8
        );
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
      if (t < 1.12) requestAnimationFrame(frame);
      else {
        g.clearRect(0, 0, w, h);
        end();
      }
    });
  }
  function shredPaper(txt, tag, end) {
    const id = ++run,
      g = $('sheet').getContext('2d'),
      pg = paper(txt, tag, 190, 250),
      t0 = performance.now(),
      dur = 7000,
      bits = [];
    let last = 0,
      turnT = 0,
      lastN = t0;
    requestAnimationFrame(function frame(now) {
      if (id !== run) return;
      const t = Math.max(0, now - t0) / dur,
        dt = Math.min(0.05, (now - lastN) / 1000);
      lastN = now;
      g.clearRect(0, 0, 400, 500);
      const k = clamp(t * 1.05, 0, 1),
        jig = calm ? 0 : Math.sin(now * 0.05) * 1.2 * (t < 1);
      if (shredderArt.complete) g.drawImage(shredderArt, 70 + jig, 150, 250, 266);
      if (k < 1) {
        g.save();
        g.beginPath();
        g.moveTo(130 + jig, 0);
        g.lineTo(250 + jig, 0);
        g.lineTo(250 + jig, 233);
        g.lineTo(130 + jig, 207);
        g.clip();
        g.transform(1, 0.2, 0, 1, 141 + jig, 60 + k * 150);
        g.drawImage(pg, 0, 0, 96, 150);
        g.restore();
      }
      if (t < 1) {
        if (now - last > 38) {
          last = now;
          bits.push({
            x: random(225, 110),
            y: 392,
            vx: random(30, -30),
            v: random(60, 20),
            r: random(3),
            w: random(5, -5),
            h: random(46, 20),
            t: 0,
          });
          if (AC?.state === 'running' && now - turnT > 95) {
            turnT = now;
            sounds.shred();
          }
        }
      }
      for (let i = bits.length; i--;) {
        const b = bits[i];
        b.t += dt;
        b.v += 150 * dt;
        b.y += b.v * dt;
        b.x += b.vx * dt;
        b.r += b.w * dt;
        if (b.y > 540) {
          bits.splice(i, 1);
          continue;
        }
        g.save();
        g.translate(b.x, b.y);
        g.rotate(b.r * 0.5);
        g.fillStyle = '#fbf1da';
        g.fillRect(-3, 0, 6, b.h);
        g.fillStyle = '#43302a55';
        for (let y = 5; y < b.h - 3; y += 8) g.fillRect(-2, y, 4, 2);
        g.restore();
      }
      if (t < 1.2) requestAnimationFrame(frame);
      else end();
    });
  }

  /* 고양이 */
  const opens = t => {
    const d = new Date(t);
    if (d.getHours() >= 7) d.setDate(d.getDate() + 1);
    d.setHours(7, 0, 0, 0);
    return d;
  };
  const day = t => {
    const d = new Date(t);
    return `${d.getMonth() + 1}월 ${d.getDate()}일`;
  };
  function drawLetters() {
    const u = $('letters');
    u.textContent = '';
    for (const l of [...letters].reverse()) {
      const li = document.createElement('li'),
        d = document.createElement('div'),
        h = document.createElement('small'),
        b = document.createElement('button'),
        o = opens(l.at),
        ok = l.k === 'keep' || Date.now() >= o;
      h.textContent =
        l.k === 'keep' ? `${day(l.at)}에 보관` : ok ? `${day(l.at)}의 내가 보낸 편지` : `${day(l.at)}에 보냄`;
      d.append(h, ok ? String(l.text) : `봉해져 있어요. ${day(o)} 아침 7시에 열려요.`);
      b.textContent = ok ? '태우러 가기' : '버리기';
      b.onclick = () => {
        letters = letters.filter(k => k !== l);
        save('letters', letters);
        if (ok) {
          $('worry').value = String(l.text).slice(0, 300);
          closePanel();
          visit('kiln');
        } else drawLetters();
      };
      li.append(d, b);
      u.append(li);
    }
  }
  function post(k) {
    const t = $('letter').value.trim();
    if (!t) {
      $('catMsg').textContent = '한 줄이라도 적어 주시면 맡아 둘게요.';
      $('letter').focus();
      return;
    }
    letters.push({
      at: Date.now(),
      k,
      text: t,
    });
    if (!save('letters', letters)) {
      letters.pop();
      $('catMsg').textContent = '이 브라우저에서는 편지를 보관할 수 없어요.';
      return;
    }
    $('letter').value = '';
    addLog(k);
    addAsh(2);
    $('catMsg').textContent =
      (k === 'send'
        ? `접수했어요. ${day(opens(Date.now()))} 아침 7시에 배달할게요.`
        : '가방 안쪽에 잘 넣어 뒀어요.') + ' 재 2개를 얻었어요.';
    drawLetters();
  }
  $('send').onclick = () => post('send');
  $('keep').onclick = () => post('keep');

  /* 부엉이 */
  const monday = o => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7) + o * 7);
    return d;
  };
  function drawWeek() {
    const a = monday(weekOff),
      days = Array.from(
        {
          length: 7,
        },
        (_, i) => {
          const d = new Date(a);
          d.setDate(d.getDate() + i);
          return d;
        }
      ),
      z = new Date(a);
    z.setDate(z.getDate() + 7);
    const L = burnLog.filter(l => l.at >= +a && l.at < +z),
      K = [
        ['burn', '태운 종이', 'var(--clay)'],
        ['send', '내일로 보낸 글', 'var(--post)'],
        ['keep', '보관한 글', 'var(--moss)'],
      ],
      is = (l, k) => l.k === k || (k === 'burn' && l.k === 'shred'),
      n = k => L.filter(l => is(l, k)).length;
    $('wPrev').setAttribute('aria-pressed', weekOff < 0);
    $('wNow').setAttribute('aria-pressed', !weekOff);
    const b = n('burn'),
      s = n('send'),
      r = L.filter(l => l.k === 'rest').length,
      w = weekOff ? '지난주' : '이번 주';
    $('pSay').textContent = L.length
      ? `${w} 기록이오. ${b}장을 태웠고, ${s}통은 내일의 자신에게 보냈소.${r ? ` 거북이 곁에서 ${r}번 쉬었구려.` : ''}`
      : weekOff
        ? '지난주 장부는 비어 있소.'
        : '이번 주 장부는 아직 비어 있소. 첫 줄을 기다리는 중이오.';
    $('sum').innerHTML = K.map(
      ([k, t, c]) => `<div style="color:${c}"><b>${n(k)}</b><span>${t}</span></div>`
    ).join('');
    const per = days.map(d => {
        const e = new Date(d);
        e.setDate(e.getDate() + 1);
        return K.map(([k]) => L.filter(l => is(l, k) && l.at >= +d && l.at < +e).length);
      }),
      max = Math.max(4, ...per.map(p => p[0] + p[1] + p[2])),
      today = new Date().toDateString();
    $('week').innerHTML = per
      .map(
        (p, i) =>
          `<div><div class="col">${p
            .map((v, j) =>
              v
                ? `<i title="${K[j][1]} ${v}" style="height:${(v / max) * 100}%;background:${K[j][2]}"></i>`
                : ''
            )
            .reverse()
            .join(
              ''
            )}</div><span class="${days[i].toDateString() === today ? 'today' : ''}">${'월화수목금토일'[i]}</span></div>`
      )
      .join('');
    const m = MOODS.map(k => [k, L.filter(l => l.m === k).length])
      .filter(k => k[1])
      .sort((a, b) => b[1] - a[1]);
    $('moodLine').textContent = m.length ? '가져온 감정: ' + m.map(k => `${k[0]} ${k[1]}`).join(', ') : '';
  }
  $('wPrev').onclick = () => {
    weekOff = -1;
    drawWeek();
  };
  $('wNow').onclick = () => {
    weekOff = 0;
    drawWeek();
  };

  /* 나방 */
  function drawShop() {
    $('purse').textContent = `가진 재 ${ashCount}개`;
    $('shop').innerHTML = ITEMS.map(i => {
      const o = ownedItems[i.id];
      if (i.minutes) {
        const left = Math.ceil(potionLeft() / 1000);
        const label = left
          ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} 남음`
          : potionPeer()
            ? '타는 중'
            : `재 ${i.cost}개`;
        const open = !purple() && ashCount >= i.cost;
        return `<li><img src="art/${i.id}.webp" alt=""><div><b>${i.name}</b><small>${i.text}</small></div><button data-i="${i.id}" class="${open ? 'go' : ''}" ${open ? '' : 'disabled'}>${label}</button></li>`;
      }
      return `<li><img src="art/${i.id}.webp" alt=""><div><b>${i.name}</b><small>${i.text}</small></div><button data-i="${i.id}" class="${o == null && ashCount >= i.cost ? 'go' : ''}" ${o == null && ashCount < i.cost ? 'disabled' : ''}>${o == null ? `재 ${i.cost}개` : o ? '끄기' : '켜기'}</button></li>`;
    }).join('');
  }
  $('shop').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    const i = ITEMS.find(k => k.id === b.dataset.i);
    if (i.minutes) {
      if (purple() || ashCount < i.cost) return;
      addAsh(-i.cost);
      potionUntil = Date.now() + i.minutes * 60e3;
      save('potionUntil', potionUntil);
      $('pSay').textContent = `${i.name}을 피웠어요. ${i.minutes}분 동안 모두에게 보여요.`;
      drawShop();
      return;
    }
    if (ownedItems[i.id] == null) {
      if (ashCount < i.cost) return;
      addAsh(-i.cost);
      ownedItems[i.id] = 1;
      $('pSay').textContent = `${i.name}, 잘 골랐어요. 바로 켜 뒀어요.`;
    } else {
      ownedItems[i.id] = ownedItems[i.id] ? 0 : 1;
      $('pSay').textContent = `${i.name}, ${ownedItems[i.id] ? '다시 켰어요.' : '꺼 뒀어요.'}`;
    }
    save('own', ownedItems);
    drawShop();
    $('shop').querySelector(`[data-i=${i.id}]`).focus();
  };

  // 예전에 산 '계속 켜 두는' 보랏빛 불꽃은 그때 낸 재 8개로 돌려준다
  if (ownedItems.potion != null) {
    delete ownedItems.potion;
    save('own', ownedItems);
    addAsh(8);
  }
  let wasPurple = false;
  setInterval(() => {
    const now = purple();
    if (wasPurple && !now) news('보랏빛 불꽃이 사그라들었어요');
    if ((now || wasPurple) && panel.open && !$('shop').closest('section').hidden) drawShop();
    wasPurple = now;
  }, 1000);

  /* 서버에 묻고 답 듣기. 관리자로 들어와 있으면 그 증표를 함께 보낸다 */
  let admin = null;
  async function ask(path, body, method = body ? 'POST' : 'GET') {
    const response = await fetch(SERVER.url + path, {
      method,
      headers: {
        apikey: SERVER.key,
        ...(body && { 'Content-Type': 'application/json' }),
        ...(admin && { Authorization: 'Bearer ' + admin }),
      },
      body: body && JSON.stringify(body),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw Error(data?.message || data?.error_code || data?.msg || String(response.status));
    return data;
  }

  /* 마음줄 */
  const NOTE_HINT = '여기 거는 글은 태우는 글과 달리 모두에게 보이고 남아 있어요. 이름이나 전화번호는 적지 마세요.';
  const NOTE_TROUBLE = {
    empty: '한 글자라도 적어 주세요.',
    long: '80자까지만 걸 수 있어요.',
    word: '거친 말이 들어 있어요. 조금만 다듬어서 걸어 주세요.',
    link: '주소나 아이디는 걸 수 없어요.',
    phone: '전화번호 같은 개인정보는 걸 수 없어요.',
    slow: '방금 하나 거셨어요. 20초만 있다가 다시 걸어 주세요.',
    many: '오늘은 충분히 거셨어요. 내일 또 걸어 주세요.',
  };
  const NOTE_PAGE = 48;
  let notes = [],
    noteKind = 0,
    noteColor = Math.floor(Math.random() * 5),
    myNotes = load('myNotes', []),
    noteKey = load('noteKey', '');
  if (!noteKey) {
    noteKey = [...crypto.getRandomValues(new Uint8Array(20))].map(n => n.toString(16).padStart(2, '0')).join('');
    save('noteKey', noteKey);
  }
  const noteSay = text => {
    $('noteMsg').textContent = text;
    $('noteMsg').hidden = !text;
  };
  function openNoteForm(open) {
    $('noteForm').hidden = !open;
    $('openNote').parentElement.hidden = open;
    $('openNote').setAttribute('aria-expanded', open);
    if (open) {
      noteSay(NOTE_HINT);
      $('note').focus();
    }
  }
  $('openNote').onclick = () => openNoteForm(true);
  async function loadNotes(more = false) {
    if (!SERVER.url) return;
    const before = more && notes.length ? `&id=lt.${notes[notes.length - 1].id}` : '';
    try {
      const got = await ask(`/rest/v1/notes?select=id,created_at,name,kind,color,body&order=id.desc&limit=${NOTE_PAGE}${before}`);
      notes = more ? notes.concat(got) : got;
      $('moreNotes').hidden = got.length < NOTE_PAGE;
      world?.hangNotes(notes);
      drawNotes();
    } catch {
      if (panel.open) noteSay('마음줄에 닿지 못했어요. 잠시 뒤에 다시 열어 주세요.');
    }
  }
  // 소식이 한꺼번에 와도 서버에는 띄엄띄엄 묻는다
  let notesTimer = 0;
  function refreshNotes() {
    if (notesTimer) return;
    notesTimer = setTimeout(() => {
      notesTimer = 0;
      if (notes.length <= NOTE_PAGE) loadNotes();
    }, 1500 + Math.random() * 3000);
  }
  function drawNotes() {
    const list = $('notes');
    list.replaceChildren(
      ...notes.map(note => {
        const card = document.createElement('li');
        card.dataset.color = note.color;
        const words = document.createElement('p');
        words.textContent = note.body;
        const from = document.createElement('small');
        const day = new Date(note.created_at);
        from.textContent = `${note.kind ? '나에게' : '모두에게'} · ${goodName(note.name)} · ${day.getMonth() + 1}월 ${day.getDate()}일`;
        card.append(words, from);
        if (admin || myNotes.includes(note.id)) {
          const button = document.createElement('button');
          button.textContent = '내리기';
          button.dataset.id = note.id;
          card.append(button);
        }
        return card;
      })
    );
    $('noNotes').hidden = notes.length > 0;
  }
  $('moreNotes').onclick = () => loadNotes(true);
  $('notes').onclick = async e => {
    const button = e.target.closest('button');
    if (!button) return;
    // 실수로 내리지 않게 한 번 더 묻는다
    if (!button.dataset.sure) {
      button.dataset.sure = 1;
      button.textContent = '정말 내릴까요?';
      setTimeout(() => {
        delete button.dataset.sure;
        button.textContent = '내리기';
      }, 4000);
      return;
    }
    button.disabled = true;
    const id = +button.dataset.id;
    try {
      const gone = await ask('/rest/v1/rpc/take_note_down', { p_id: id, p_key: noteKey });
      if (!gone) throw Error();
      notes = notes.filter(n => n.id !== id);
      world.hangNotes(notes);
      drawNotes();
      noteSay('글을 내렸어요.');
      room?.tell('board');
    } catch {
      button.disabled = false;
      noteSay(admin ? '내리지 못했어요. 관리자로 다시 들어와 주세요.' : '내리지 못했어요. 잠시 뒤에 다시 해 주세요.');
    }
  };
  const drawChoices = () => {
    for (const b of $('noteKind').children) b.setAttribute('aria-pressed', +b.dataset.kind === noteKind);
    for (const b of $('noteColor').children) b.setAttribute('aria-pressed', +b.dataset.color === noteColor);
    $('note').dataset.color = noteColor;
  };
  $('noteKind').onclick = e => {
    const b = e.target.closest('button');
    if (b) noteKind = +b.dataset.kind;
    drawChoices();
  };
  $('noteColor').onclick = e => {
    const b = e.target.closest('button');
    if (b) noteColor = +b.dataset.color;
    drawChoices();
  };
  drawChoices();
  $('hang').onclick = async () => {
    const body = $('note').value.trim();
    if (!body) return noteSay(NOTE_TROUBLE.empty);
    $('hang').disabled = true;
    try {
      const id = await ask('/rest/v1/rpc/hang_note', {
        p_body: body,
        p_name: player.nick,
        p_kind: noteKind,
        p_color: noteColor,
        p_key: noteKey,
      });
      myNotes = [...myNotes, id].slice(-200);
      save('myNotes', myNotes);
      $('note').value = '';
      openNoteForm(false);
      noteSay('마음줄에 걸었어요. 내가 건 글은 언제든 내릴 수 있어요.');
      bell(660, 0.05);
      await loadNotes();
      room?.tell('board');
    } catch (error) {
      noteSay(NOTE_TROUBLE[error.message] || '걸지 못했어요. 잠시 뒤에 다시 해 주세요.');
    }
    $('hang').disabled = false;
  };

  /* 관리자. 주소 뒤에 ?admin 을 붙이면 마음줄 창 아래에 들어가는 칸이 보인다.
     누가 관리자인지는 서버가 판단하므로, 이 화면을 연다고 권한이 생기지는 않는다 */
  /* 서울 날씨. 서버가 30분마다 받아 둔 값을 읽는다.
     주소 뒤에 ?weather=snow (rain, sleet, cloud, fog, clear) 를 붙이면 미리 볼 수 있다 */
  const SKY_NAMES = { clear: '맑음', cloud: '흐림', fog: '안개', rain: '비', sleet: '진눈깨비', snow: '눈' };
  let skyKind = '';
  async function loadWeather() {
    const wanted = new URLSearchParams(location.search).get('weather');
    let now = null;
    if (SKY_NAMES[wanted]) now = { kind: wanted, strength: 0.65, cloud: 1, temp: wanted === 'snow' ? -2 : 8 };
    else if (SERVER.url)
      try {
        now = (await ask('/rest/v1/weather?select=kind,strength,cloud,temp,snowed_at,checked_at,source'))[0];
        // 세 시간 넘게 새 소식이 없으면 믿지 않고 맑은 날로 둔다
        if (now && Date.now() - Date.parse(now.checked_at) > 3 * 3600e3) now = null;
      } catch {
        return;
      }
    if (!SKY_NAMES[now?.kind]) {
      Object.assign(sky, { snow: 0, rain: 0, lying: 0, cover: 0, fog: 0 });
      $('sky').textContent = '';
      return;
    }
    const { kind, strength } = now;
    if (now.source === 'kma') $('credit').innerHTML = '자료: <a href="https://www.weather.go.kr/" target="_blank" rel="noopener">기상청</a> (공공누리 제1유형)';
    const wet = kind === 'rain' || kind === 'sleet';
    // 그친 뒤에도 추우면 한나절은 쌓인 눈이 남는다
    const left = now.snowed_at && now.temp < 2 && Date.now() - Date.parse(now.snowed_at) < 12 * 3600e3;
    Object.assign(sky, {
      snow: kind === 'snow' ? 0.3 + 0.7 * strength : kind === 'sleet' ? 0.25 : 0,
      rain: kind === 'rain' ? 0.25 + 0.75 * strength : kind === 'sleet' ? 0.3 : 0,
      lying: kind === 'snow' ? 0.72 + 0.28 * strength : left ? 0.6 : 0,
      cover: kind === 'clear' ? 0 : kind === 'cloud' ? 0.65 * clamp(now.cloud, 0, 1) : kind === 'fog' ? 0.7 : 0.9,
      fog: kind === 'fog' ? 1 : 0,
    });
    const degree = Math.round(now.temp) || 0;
    $('sky').textContent = `서울 ${degree}°, ${kind === 'cloud' && now.cloud < 0.6 ? '구름 조금' : SKY_NAMES[kind]}`;
    if (inside && kind !== skyKind && (wet || kind === 'snow')) news(kind === 'snow' ? '서울에 눈이 와서 마을에도 눈이 내려요' : '서울에 비가 와서 마을에도 비가 내려요');
    skyKind = inside ? kind : skyKind;
  }
  loadWeather();
  setInterval(loadWeather, 10 * 60e3);

  let extraShows = [];
  async function loadShows() {
    if (!SERVER.url) return;
    try {
      const got = await ask('/rest/v1/shows?select=id,start_at&order=id.desc&limit=1');
      extraShows = got.map(s => ({ at: Date.parse(s.start_at), turn: s.id, extra: true }));
    } catch {}
  }
  $('keeper').hidden = !new URLSearchParams(location.search).has('admin') || !SERVER.url;
  $('keeperForm').onsubmit = async e => {
    e.preventDefault();
    const say = text => ($('keeperMsg').textContent = text);
    say('확인하는 중이에요.');
    try {
      const got = await ask('/auth/v1/token?grant_type=password', { email: $('keeperMail').value.trim(), password: $('keeperPass').value });
      admin = got.access_token;
      if (!(await ask('/rest/v1/rpc/am_i_admin', {}))) throw Error('not');
      $('keeperForm').hidden = true;
      $('keeperTools').hidden = false;
      say('관리자로 들어왔어요. 모든 글을 내릴 수 있어요. 한 시간이 지나면 다시 들어와야 해요.');
      drawNotes();
    } catch (error) {
      admin = null;
      say(error.message === 'not' ? '관리자로 등록되지 않은 계정이에요.' : '이메일이나 비밀번호가 맞지 않아요.');
    }
    $('keeperPass').value = '';
  };
  $('openShow').onclick = async () => {
    try {
      await ask('/rest/v1/rpc/open_show', {});
      await loadShows();
      room?.tell('show');
      $('keeperMsg').textContent = '15초 뒤에 모두의 하늘에서 불꽃놀이가 시작돼요.';
      setTimeout(closePanel, 1500);
    } catch (error) {
      $('keeperMsg').textContent = error.message === 'busy' ? '지금 불꽃놀이가 한창이에요.' : '열지 못했어요. 관리자로 다시 들어와 주세요.';
    }
  };

  /* 거북이 */
  function sitDown(timed) {
    closePanel();
    const free = world.seats.filter(
        q => ![...others.values()].some(o => o.sit && Math.hypot(o.tx - q.x, o.tz - q.z) < 0.7)
      ),
      p = free[0] || pick(world.seats);
    walkTo(p.x, p.z, () => {
      player.x = p.x;
      player.z = p.z;
      player.face = p.ry;
      player.sit = 1;
      player.sp = 0;
      rest = {
        timed,
        t0: performance.now(),
        step: -1,
        breath: 0,
        over: false,
      };
      for (const i of ['dock', 'act', 'help']) $(i).hidden = true;
      $('pat').hidden = timed;
      $('rest').hidden = false;
      $('ring').hidden = !timed;
      $('roast').hidden = timed;
      $('restT').textContent = timed ? '' : '아무것도 안 해도 괜찮아요.';
      share();
      updateHud();
      $('stand').focus({
        preventScroll: true,
      });
      if (timed) bell();
    });
  }
  $('r3').onclick = () => sitDown(true);
  $('r0').onclick = () => sitDown(false);
  /* 큰 모닥불 둘레의 통나무 */
  const taken = q => [...others.values()].some(o => o.sit && Math.hypot(o.tx - q.x, o.tz - q.z) < 0.6);
  function sitOnLog(seat) {
    if (taken(seat)) {
      // 누가 앉아 있으면 가장 가까운 빈자리로
      const free = world.logSeats.filter(q => !taken(q));
      if (!free.length) return;
      const far = q => Math.hypot(q.x - seat.x, q.z - seat.z);
      seat = free.sort((a, b) => far(a) - far(b))[0];
    }
    walkTo(...seat.front, () => {
      if (taken(seat)) return;
      player.glide = [seat.x, seat.z];
      player.face = seat.ry;
      player.sit = 2;
      rest = { log: seat, timed: false };
      world.view.yaw = seat.ry + Math.PI + 0.45;
      world.view.pitch = 0.2;
      for (const i of ['dock', 'act', 'help']) $(i).hidden = true;
      $('rest').hidden = false;
      $('ring').hidden = true;
      $('restT').textContent = '';
      $('roast').hidden = false;
      updateHud();
    });
  }
  function stand() {
    if (rest?.log) {
      player.glide = rest.log.front;
      player.face = null;
    }
    rest = null;
    hero.roast(false);
    player.sit = 0;
    $('rest').hidden = true;
    $('help').hidden = $('dock').hidden = $('pat').hidden = false;
    document.activeElement?.blur();
    share();
    updateHud();
  }
  $('stand').onclick = stand;

  /* 마시멜로 굽기. 움직임은 09-avatar.js에 있고, 여기서는 안내 글과 카메라만 맡는다 */
  $('roast').onclick = () => {
    if (!rest || hero.snack >= 0) return;
    hero.roast(true);
    rest.roast = { text: $('restT').textContent, rang: false, cam: null };
    $('roast').hidden = true;
    share();
  };
  function tickRoast(dt) {
    const roast = rest?.roast;
    if (!roast) return;
    const t = hero.snack;
    const left = Math.ceil(world.roastTime - t);
    let text = '';
    if (t < 0) {
      text = roast.text;
      $('roast').textContent = '하나 더 굽기';
      $('roast').hidden = false;
    } else if (left > 0) text = (left > 6 ? '노릇노릇 굽는 중 ' : '거의 다 됐어요 ') + left + '초';
    if ($('restT').textContent !== text) $('restT').textContent = text;
    if (t >= world.roastTime && !roast.rang) {
      roast.rang = true;
      bell(784, 0.06);
    }

    // 굽는 모습과 먹는 얼굴이 잘 보이게 돌아갔다가 제자리로 온다. 직접 화면을 돌리면 그만둔다
    if (rest.log && !calm) {
      const view = world.view;
      if (!roast.cam)
        roast.cam = { back: { yaw: view.yaw, pitch: view.pitch, dist: view.dist }, yaw: view.yaw, pitch: view.pitch };
      const cam = roast.cam;
      if (cam && !cam.off) {
        if (Math.abs(view.yaw - cam.yaw) + Math.abs(view.pitch - cam.pitch) > 0.001) cam.off = true;
        else {
          // 굽는 동안은 마시멜로가 보이는 옆쪽, 먹을 때는 얼굴이 보이는 앞쪽
          const goal =
            t < 0
              ? cam.back
              : t < world.roastTime - 1.5
                ? { yaw: rest.log.ry + 1.95, pitch: 0.24, dist: 5.2 }
                : { yaw: rest.log.ry + 0.75, pitch: 0.36, dist: 4.5 };
          const k = 1 - Math.exp(-(t > 0 && t < 4 ? 1.4 : 2.6) * dt);
          view.yaw = cam.yaw = angle(view.yaw, goal.yaw, k);
          view.pitch = cam.pitch = view.pitch + (goal.pitch - view.pitch) * k;
          view.dist += (goal.dist - view.dist) * k;
          if (t < 0 && Math.abs(view.dist - goal.dist) < 0.05) cam.off = true;
        }
      }
    }
    if (t < 0 && (!roast.cam || roast.cam.off || calm)) rest.roast = null;
  }
  function tickRest(now) {
    if (!rest?.timed || rest.over) return;
    const t = Math.max(0, now - rest.t0) / 1000,
      left = 180 - t;
    if (left <= 0) {
      rest.over = true;
      rest.breath = 0;
      bell();
      setTimeout(bell, 1600, 396);
      addLog('rest');
      addAsh(5);
      $('ring').hidden = true;
      $('restT').textContent = '3분이 지났어요. 재 5개를 얻었어요. 더 앉아 있어도 돼요.';
      return;
    }
    const c = t % 10,
      inn = c < 4,
      k = inn ? c / 4 : 1 - (c - 4) / 6,
      e = k * k * (3 - 2 * k),
      step = Math.floor(t / 10) * 2 + (inn ? 0 : 1);
    rest.breath = e;
    $('ring').firstElementChild.style.transform = `scale(${calm ? 0.9 : 0.5 + 0.5 * e})`;
    $('breath').textContent = (inn ? '들이쉬고 ' : '내쉬고 ') + Math.ceil(inn ? 4 - c : 10 - c);
    const l = Math.ceil(left);
    const lt = `${(l / 60) | 0}분 ${String(l % 60).padStart(2, '0')}초 남음`;
    if ($('restT').textContent !== lt) $('restT').textContent = lt;
    if (step !== rest.step) {
      rest.step = step;
      if (isOn('incense') && step) bell(inn ? 660 : 440, 0.05);
    }
  }

  // 입장
  $('scarves').insertAdjacentHTML(
    'beforeend',
    SCOL.map(
      (c, i) =>
        `<button type="button" style="background:${c}" data-c="${i}" aria-label="${SCARF[i]}" aria-pressed="${i === player.c}"></button>`
    ).join('')
  );
  const wear = i => {
    player.c = i;
    hero?.color(i);
    $('mine').src = `art/sum${i}.webp`;
    for (const k of $('scarves').querySelectorAll('button'))
      k.setAttribute('aria-pressed', +k.dataset.c === i);
  };
  wear(player.c);
  $('scarves').onclick = e => {
    const b = e.target.closest('button');
    if (b) wear(+b.dataset.c);
  };
  $('nick').value = player.nick;
  $('shared').hidden = !SERVER.url;
  $('times').textContent = `매일 ${FIREWORKS.times.map(t => t.replace(':00', '시').replace('24시', '자정')).join(', ')}에 불꽃놀이가 열려요.`;
  function enter() {
    if (onTouch) {
      goWide();
      news('왼쪽 조이스틱으로 걷고, 화면을 끌어서 둘러보세요');
    }
    player.nick = $('nick').value.trim();
    if (BAD_NAME.test(player.nick)) player.nick = '';
    save('nick', player.nick);
    save('scarf', player.c);
    inside = true;
    hero.o.visible = true;
    $('intro').hidden = true;
    entered = performance.now();
    $('help').hidden = $('pat').hidden = $('dock').hidden = false;
    document.activeElement?.blur();
    connect();
    loadNotes();
    loadShows();
    loadWeather();
  }
  $('enter').onsubmit = e => {
    e.preventDefault();
    sound();
    enter();
  };

  /* 불꽃놀이 시간표. 방문자 컴퓨터의 시계로 재므로 서버가 없어도 모두 같은 때에 시작한다 */
  const KST = 9 * 3600e3,
    DAY = 86400e3;
  const demoShow = new URLSearchParams(location.search).has('show');
  let showSaid = '';
  function currentShow() {
    const now = Date.now();
    if (!inside) return null;
    const starts = [];
    if (demoShow) starts.push({ at: Math.round((performance.timeOrigin + entered) / 1000) * 1000 + 4000, turn: 0 });
    const today = Math.floor((now + KST) / DAY) * DAY - KST;
    for (const day of [today - DAY, today])
      FIREWORKS.times.forEach((time, i) => {
        const [hour, minute] = time.split(':').map(Number);
        const turn = Math.round((day + KST) / DAY) * FIREWORKS.times.length + i;
        starts.push({ at: day + (hour * 60 + minute) * 60e3, turn });
      });
    starts.push(...extraShows);
    const show = starts.find(({ at }) => now >= at - 60e3 && now < at + world.showLength * 1000);
    if (!show) return null;
    const start = show.at;
    const t = (now - start) / 1000;
    const say = t < 0 ? (show.extra ? '곧 불꽃놀이가 시작돼요' : '1분 뒤에 불꽃놀이가 시작돼요') : t < 5 ? '밤이 깊어졌어요. 하늘을 올려다보세요' : '';
    if (say && showSaid !== start + say) {
      showSaid = start + say;
      if (!demoShow || t >= 0) news(say);
    }
    if (t < 0) return null;
    const text = FIREWORKS.cheers[show.turn % FIREWORKS.cheers.length];
    if (t > world.showWords + 1 && $('cheer').textContent !== text) $('cheer').textContent = text;
    // 바닥을 내려다보고 있었다면 시작할 때 한 번 눈높이를 올려 준다
    if (t > 1.5 && t < 6 && !calm && world.view.pitch > 0.24) world.view.pitch -= (world.view.pitch - 0.2) * 0.03;
    return { t, seed: start / 1000, text };
  }

  // 매 프레임
  const SPOTS = [
    {
      k: 'kiln',
      x: 0,
      z: -4,
      r: 4.6,
      t: '종이 태우기',
    },
    {
      k: 'board',
      x: BOARD.at[0],
      z: BOARD.at[1],
      r: 2.6,
      t: '마음줄 보기',
    },
    {
      k: 'cat',
      ...NPC.cat,
      r: 3,
      t: '고양이에게 맡기기',
    },
    {
      k: 'owl',
      ...NPC.owl,
      r: 3,
      t: '기록 보기',
    },
    {
      k: 'moth',
      ...NPC.moth,
      r: 3,
      t: '가게 구경하기',
    },
    {
      k: 'turtle',
      ...NPC.turtle,
      r: 3.4,
      t: '거북이 곁에서 쉬기',
    },
  ];
  let last = 0,
    entered = -1e9;
  const angle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  const WALK = 2.5,
    RUN = 5;
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const s = now / 1000;
    let ix = 0,
      iy = 0,
      want = 0,
      head = null;
    if (!busy()) {
      for (const k in keys)
        if (dir[k]) {
          ix += dir[k][0];
          iy += dir[k][1];
        }
      if (stick.power) {
        ix = stick.x;
        iy = stick.y;
      }
      if (ix || iy) {
        const l = Math.hypot(ix, iy),
          y = world.view.yaw;
        ix /= l;
        iy /= l;
        head = Math.atan2(Math.cos(y) * ix + Math.sin(y) * iy, -Math.sin(y) * ix + Math.cos(y) * iy);
        // 조이스틱은 살짝 밀면 천천히, 끝까지 밀면 달린다
        want = stick.power ? (stick.power > 0.9 ? RUN : WALK * clamp(stick.power / 0.75, 0.4, 1)) : keys.shift ? RUN : WALK;
        player.face = null;
      } else if (path.length) {
        const [x, z] = path[0],
          d = Math.hypot(x - player.x, z - player.z);
        head = Math.atan2(x - player.x, z - player.z);
        want = jog ? RUN : WALK;
        if (path.length === 1) want = Math.min(want, Math.sqrt(d * 9) + 0.25);
      }
    }
    player.sp += (want - player.sp) * (1 - Math.exp(-(want > player.sp ? 6 : 11) * dt));
    if (player.sp < 0.03) player.sp = 0;
    if (head !== null) {
      player.ry = angle(player.ry, head, 1 - Math.exp(-11 * dt));
      const step = player.sp * dt;
      if (path.length && !ix && !iy) {
        const [x, z] = path[0],
          d = Math.hypot(x - player.x, z - player.z);
        if (d <= Math.max(step, 0.04)) {
          player.x = x;
          player.z = z;
          path.shift();
          if (!path.length) {
            player.sp = 0;
            if (arrive) {
              const f = arrive;
              arrive = null;
              f();
            }
          }
        } else {
          player.x += ((x - player.x) / d) * step;
          player.z += ((z - player.z) / d) * step;
        }
      } else {
        const go = a => {
          const x = player.x + Math.sin(a) * step,
            z = player.z + Math.cos(a) * step;
          if (!world.free(x, z)) return false;
          player.x = x;
          player.z = z;
          return true;
        };
        if (!go(player.ry) && ![0.5, -0.5, 1, -1, 1.4, -1.4].some(a => go(player.ry + a))) player.sp = 0;
      }
    } else if (player.face != null) player.ry = angle(player.ry, player.face, 1 - Math.exp(-8 * dt));
    if (inside)
      hero.update(
        dt,
        s,
        {
          x: player.x,
          z: player.z,
          ry: player.ry,
          speed: head === null ? 0 : player.sp,
          sit: player.sit,
        },
        (q, run) => {
          footstep(world.footprint(player.x, player.z, player.ry, q), run);
        }
      );
    for (const o of others.values()) {
      if (!o.a) continue;
      // 다음 소식이 올 때까지 걷던 방향으로 계속 걷게 한다
      if (o.v && now - o.at < 1600) {
        o.tx += Math.sin(o.tr) * o.v * dt;
        o.tz += Math.cos(o.tr) * o.v * dt;
      }
      const k = 1 - Math.exp(-8 * dt),
        dx = (o.tx - o.x) * k,
        dz = (o.tz - o.z) * k;
      o.x += dx;
      o.z += dz;
      const v = Math.hypot(dx, dz) / Math.max(dt, 0.001);
      o.sp += ((v > 0.12 ? Math.min(v, 6) : 0) - o.sp) * (1 - Math.exp(-10 * dt));
      o.ry = angle(o.ry, o.tr, k);
      o.a.update(dt, s, {
        x: o.x,
        z: o.z,
        ry: o.ry,
        speed: o.sp,
        sit: o.sit,
      }, (q, run) => footstep(world.footprint(o.x, o.z, o.ry, q), run, 0.1 + apart(o)));
    }
    $('stick').hidden = !onTouch || !inside || (!!rest && !rest.log);
    near = null;
    if (player.glide) {
      // 통나무에 올라앉거나 내려오는 짧은 움직임
      const [x, z] = player.glide,
        k = 1 - Math.exp(-7 * dt);
      player.x += (x - player.x) * k;
      player.z += (z - player.z) * k;
      if (Math.hypot(x - player.x, z - player.z) < 0.03) player.glide = null;
    }
    if (!busy() && !path.length) {
      let b = 1;
      for (const seat of world.logSeats) {
        const d = Math.hypot(player.x - seat.x, player.z - seat.z) / 1.5;
        if (d < b && !taken(seat)) {
          b = d;
          near = { t: '모닥불 곁에 앉기', seat };
        }
      }
      if (near) b = 0;
      for (const p of SPOTS) {
        const d = Math.hypot(player.x - p.x, player.z - p.z) / p.r;
        if (d < b) {
          b = d;
          near = p;
        }
      }
    }
    const a = $('act');
    if (a.hidden === !!near) a.hidden = !near;
    if (near && a.textContent !== near.t) a.textContent = near.t;
    tickRest(now);
    tickRoast(dt);
    tickPat();
    tickSound();
    world.tick(dt, s, {
      x: player.x,
      z: player.z,
      ry: player.ry,
      speed: player.sp,
      mode: !inside ? 'intro' : rest && !rest.log ? 'rest' : fireDialog.open ? 'burn' : 'play',
      settle: 2 + Math.min(8, (now - entered) / 300),
      goal: path.length ? path[path.length - 1] : null,
      blaze,
      breath: rest?.breath || 0,
      match: isOn('match'),
      purple: purple(),
      incense: isOn('incense'),
      show: currentShow(),
      weather: sky,
      stars,
    });
  }
  ready.then(
    () => {
      $('start').disabled = false;
      $('load').hidden = true;
      $('start').textContent = '마을로 들어가기';
      requestAnimationFrame(t => {
        last = t;
        tick(t);
      });
    },
    e => {
      console.error(e);
      $('start').textContent = '이 기기에서 3D 마을을 열지 못했어요. 새로고침해 주세요.';
    }
  );
})();
