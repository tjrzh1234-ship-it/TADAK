/* 모닥불, 바람, 배경음악은 sound 폴더의 녹음을 튼다. 파일과 크기는 settings.js의 SOUND에 있다.
   발소리, 종소리, 파쇄기 소리는 여기서 만든다 */
const createSound = ctx => {
  const rate = ctx.sampleRate;
  const rand = (min, max) => min + Math.random() * (max - min);

  const master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.ratio.value = 6;
  master.gain.value = 0.9;
  master.connect(limiter);
  limiter.connect(ctx.destination);

  /* 반복해서 흐르는 녹음 하나.
     loop를 적으면 앞뒤 여유분을 뺀 그 길이(초)만 되풀이해서 이음매가 들리지 않는다.
     내 컴퓨터에서 바로 열면(file://) 브라우저가 파일을 읽지 못하게 막으므로 audio 태그로 대신 튼다 */
  const tracks = [];
  const local = location.protocol === 'file:';
  function track({ file, volume, loop }, out) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(out);
    const item = { gain, tag: null, target: 0 };
    item.level = (amount, seconds) => {
      item.target = amount * volume;
      gain.gain.setTargetAtTime(item.target, ctx.currentTime, seconds);
    };
    item.play = (buffer, node, speed = 1, offset = 0) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.playbackRate.value = speed;
      if (loop) {
        source.loopStart = 0.1;
        source.loopEnd = 0.1 + loop;
      }
      source.connect(node);
      source.start(0, 0.1 + offset);
    };
    if (local) {
      item.tag = new Audio(file);
      item.tag.loop = true;
      item.tag.volume = 0;
      item.tag.play().catch(() => {});
      item.ready = new Promise(() => {});
    } else {
      item.ready = fetch(file)
        .then(response => response.arrayBuffer())
        .then(bytes => new Promise((done, fail) => ctx.decodeAudioData(bytes, done, fail)));
      item.ready.then(buffer => item.play(buffer, gain)).catch(() => console.warn('소리 파일을 못 읽었어요:', file));
    }
    tracks.push(item);
    return item;
  }

  // 가까우면 또렷하고 멀면 낮은 소리만 들리게 한다
  const fireTone = ctx.createBiquadFilter();
  fireTone.type = 'lowpass';
  fireTone.frequency.value = 5000;
  fireTone.connect(master);
  const fireTrack = track(SOUND.fire, fireTone);
  const windTrack = track(SOUND.wind, master);
  const musicTrack = track(SOUND.music, master);
  windTrack.level(1, 1.5);

  // 종이를 태우는 동안에는 같은 녹음을 조금 느리게 겹쳐서 불을 키운다
  const blazeGain = ctx.createGain();
  blazeGain.gain.value = 0;
  blazeGain.connect(fireTrack.gain);
  fireTrack.ready.then(buffer => fireTrack.play(buffer, blazeGain, 0.82, 31)).catch(() => {});

  /* near: 0(멀리)~1(바로 앞), roar: 0~1 종이를 태우는 동안 */
  function fire(near, roar) {
    const now = ctx.currentTime;
    fireTrack.level((0.26 + 0.74 * near) * (1 + roar * 0.15), 0.3);
    fireTone.frequency.setTargetAtTime(2200 + 13000 * near, now, 0.3);
    blazeGain.gain.setTargetAtTime(roar, now, 0.6);
    if (musicOn && Math.abs(near - nearFire) > 0.05) {
      nearFire = near;
      musicTrack.level(1 + 0.3 * near, 0.8);
    }
  }

  /* 발소리. 바닥마다 결이 다르다. 음이 도드라지면 플라스틱처럼 들려서 모두 잡음으로만 빚는다
     dirt 사박, grass 스륵, stone 낮고 짧은 톡, snow 뽀드득, wet 젖은 바닥에 얹히는 찰박 */
  const burst = (seconds, shape) => {
    const buffer = ctx.createBuffer(1, Math.round(rate * seconds), rate);
    shape(buffer.getChannelData(0));
    return buffer;
  };
  const noise = () => Math.random() * 2 - 1;
  const makeDirt = data => {
    let thud = 0,
      grit = 0,
      grain = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      if (Math.random() < 0.004) grain = Math.random();
      grain *= 0.992;
      const white = noise();
      thud += (white - thud) * 0.03;
      grit += (white - grit) * 0.28;
      data[i] = Math.min(1, t / 0.006) * (thud * 2.4 * Math.exp(-t / 0.03) + grit * grain * 0.5 * Math.exp(-t / 0.05));
    }
  };
  // 풀잎이 눌리며 스치는 소리. 시작이 부드럽고 높은 바람 소리에 가깝다
  const makeGrass = data => {
    const long = data.length / rate;
    const second = rand(0.07, 0.11);
    let low = 0,
      soft = 0,
      blade = 0,
      thud = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const white = noise();
      low += (white - low) * 0.12;
      soft += (white - low - soft) * 0.5;
      if (Math.random() < 0.0035) blade = rand(0.3, 1);
      blade *= 0.9955;
      thud += (white - thud) * 0.025;
      const press = Math.sin(Math.PI * Math.min(1, t / (second * 1.5))) ** 2;
      const lift = Math.exp(-(((t - second * 1.9) / 0.03) ** 2)) * 0.55;
      data[i] = (soft * (0.16 + 0.5 * blade) * (press + lift) + thud * 1.1 * Math.exp(-t / 0.035) * Math.min(1, t / 0.008)) * Math.min(1, (long - t) / 0.03);
    }
  };
  // 돌: 울림 없이 짧고 단단하다
  const makeStone = data => {
    let knock = 0,
      body = 0,
      edge = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const white = noise();
      body += (white - body) * 0.055;
      knock += (body - knock) * 0.4;
      edge += (white - edge) * 0.45;
      const scrape = Math.exp(-(((t - 0.055) / 0.022) ** 2)) * 0.05;
      data[i] = Math.min(1, t / 0.0015) * (knock * 3.1 * Math.exp(-t / 0.016) + edge * (0.3 * Math.exp(-t / 0.0045) + scrape));
    }
  };
  // 눈: 잔 알갱이가 촘촘히 부서지며 눌린다
  const makeSnow = data => {
    let low = 0,
      soft = 0,
      grain = 0,
      wait = 0,
      pack = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const white = noise();
      const weight = Math.sin(Math.PI * Math.min(1, t / 0.2)) ** 1.4;
      if (--wait < 0) {
        grain = rand(0.35, 1);
        wait = rate * rand(0.0022, 0.0075);
      }
      grain *= 0.987;
      low += (white - low) * 0.09;
      soft += (white - low - soft) * 0.3;
      pack += (white - pack) * 0.04;
      data[i] = weight * (soft * (0.1 + grain * 0.95) + pack * 0.7);
    }
  };
  const makeWet = data => {
    let low = 0,
      soft = 0,
      drop = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const white = noise();
      low += (white - low) * 0.2;
      soft += (low - soft) * 0.35;
      if (Math.random() < 0.0016) drop = Math.random();
      drop *= 0.994;
      data[i] = Math.min(1, t / 0.01) * soft * (0.55 * Math.exp(-t / 0.05) + drop * 0.5 * Math.exp(-t / 0.09));
    }
  };
  const STEPS = {
    dirt: { make: makeDirt, seconds: 0.16, volume: 0.37 },
    grass: { make: makeGrass, seconds: 0.26, volume: 0.26 },
    stone: { make: makeStone, seconds: 0.12, volume: 0.35 },
    snow: { make: makeSnow, seconds: 0.24, volume: 0.27 },
    bush: { make: makeGrass, seconds: 0.34, volume: 0.42 },
    wet: { make: makeWet, seconds: 0.24, volume: 0.3 },
  };
  for (const kind of Object.values(STEPS)) kind.takes = Array.from({ length: 6 }, () => burst(kind.seconds, kind.make));
  const steps = STEPS.dirt.takes;

  let lastTake = -1;
  function playStep(kind, loud) {
    const { takes, volume } = STEPS[kind];
    // 같은 소리가 잇달아 나오면 기계처럼 들린다
    let take = Math.floor(Math.random() * (takes.length - 1));
    if (take >= lastTake) take++;
    lastTake = take;
    const node = ctx.createBufferSource();
    const gain = ctx.createGain();
    node.buffer = takes[take % takes.length];
    node.playbackRate.value = rand(0.9, 1.1);
    gain.gain.value = volume * loud * SOUND.steps * rand(0.85, 1.1);
    node.connect(gain);
    gain.connect(master);
    node.start();
  }
  function step(kind, run, wet, loud = 1) {
    playStep(kind, loud * (1 + run * 0.8));
    if (wet && kind !== 'snow') playStep('wet', loud * (1 + run * 0.6));
  }

  // 토닥토닥: 목도리를 가볍게 두드리는 소리
  function pat() {
    for (let i = 0; i < 6; i++) {
      const node = ctx.createBufferSource();
      const gain = ctx.createGain();
      const soft = ctx.createBiquadFilter();
      node.buffer = steps[i % steps.length];
      node.playbackRate.value = rand(0.62, 0.72);
      soft.type = 'lowpass';
      soft.frequency.value = 420;
      gain.gain.value = 0.55;
      node.connect(soft);
      soft.connect(gain);
      gain.connect(master);
      node.start(ctx.currentTime + 0.35 + i * 0.37);
    }
  }

  // 파쇄기: 종이가 갈리는 거친 소리
  function shred() {
    const node = ctx.createBufferSource();
    const gain = ctx.createGain();
    node.buffer = steps[Math.floor(Math.random() * steps.length)];
    node.playbackRate.value = rand(1.9, 3);
    gain.gain.value = 0.7;
    node.connect(gain);
    gain.connect(master);
    node.start();
  }

  /* 폭죽 터지는 소리. 멀리서 울리는 낮은 '퍽'과 뒤따르는 잔불 소리 */
  const boomBuffer = ctx.createBuffer(2, Math.round(rate * 2.2), rate);
  const fizzBuffer = ctx.createBuffer(2, Math.round(rate * 1.8), rate);
  for (let ch = 0; ch < 2; ch++) {
    const deep = boomBuffer.getChannelData(ch);
    const fizz = fizzBuffer.getChannelData(ch);
    let low = 0;
    let lower = 0;
    let grain = 0;
    for (let i = 0; i < deep.length; i++) {
      const t = i / rate;
      low += (Math.random() * 2 - 1 - low) * (0.05 * Math.exp(-t * 3) + 0.008);
      lower += (low - lower) * 0.25;
      deep[i] = lower * Math.min(1, t / 0.004) * (5 * Math.exp(-t / 0.12) + 2.2 * Math.exp(-t / 0.55));
    }
    for (let i = 0; i < fizz.length; i++) {
      const t = i / rate;
      if (Math.random() < 0.0016) grain = Math.random();
      grain *= 0.985;
      fizz[i] = (Math.random() * 2 - 1) * grain * 0.3 * Math.min(1, t / 0.3) * Math.exp(-t / 0.7);
    }
  }
  function boom(size, crackle) {
    const play = (buffer, volume, late) => {
      const node = ctx.createBufferSource();
      const gain = ctx.createGain();
      node.buffer = buffer;
      node.playbackRate.value = rand(0.85, 1.15) / size;
      gain.gain.value = volume * size * SOUND.fireworks;
      node.connect(gain);
      gain.connect(master);
      node.start(ctx.currentTime + late);
    };
    play(boomBuffer, 1, 0.12);
    if (crackle) play(fizzBuffer, 0.5, 0.5);
  }

  function bell(freq = 528, volume = 0.13) {
    [1, 2.76, 5.4].forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      osc.frequency.value = freq * ratio;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume / (1 + i * 2.2), now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5 / (1 + i));
      osc.connect(gain);
      gain.connect(master);
      osc.start(now);
      osc.stop(now + 4.6);
    });
  }

  // 불 가까이에서는 음악이 불소리에 묻히지 않게 조금 키운다
  let musicOn = false;
  let nearFire = 0;
  /* 빗소리. 비가 오는 날에만 파일을 받는다 */
  let rainTrack = null;
  function rain(amount) {
    if (!amount && !rainTrack) return;
    rainTrack ??= track(SOUND.rain, master);
    rainTrack.level(amount, 1.5);
  }

  const music = on => {
    musicOn = on;
    musicTrack.level(on ? 1 + 0.3 * nearFire : 0, 0.8);
  };

  let muted = false;
  function mute(on) {
    muted = on;
    master.gain.setTargetAtTime(on ? 0 : 0.9, ctx.currentTime, 0.05);
  }

  // audio 태그로 트는 경우의 음량은 매 프레임 조금씩 따라가게 한다
  function tick() {
    for (const { tag, target } of tracks) {
      if (tag) tag.volume = Math.min(1, tag.volume + ((muted ? 0 : target) - tag.volume) * 0.06);
    }
  }
  document.addEventListener('visibilitychange', () => {
    for (const { tag } of tracks) if (tag) document.hidden ? tag.pause() : tag.play().catch(() => {});
  });

  return { fire, rain, step, pat, shred, bell, boom, music, mute, tick };
};
