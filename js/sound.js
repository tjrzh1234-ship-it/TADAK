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

  // 흙길 발소리
  const steps = Array.from({ length: 5 }, () => {
    const buffer = ctx.createBuffer(1, Math.round(rate * 0.16), rate);
    const data = buffer.getChannelData(0);
    let thud = 0;
    let grit = 0;
    let grain = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate;
      const white = Math.random() * 2 - 1;
      if (Math.random() < 0.004) grain = Math.random();
      grain *= 0.992;
      thud += (white - thud) * 0.03;
      grit += (white - grit) * 0.28;
      const attack = Math.min(1, t / 0.006);
      data[i] = attack * (thud * 2.4 * Math.exp(-t / 0.03) + grit * grain * 0.5 * Math.exp(-t / 0.05));
    }
    return buffer;
  });
  function step(run) {
    const node = ctx.createBufferSource();
    const gain = ctx.createGain();
    node.buffer = steps[Math.floor(Math.random() * steps.length)];
    node.playbackRate.value = rand(0.88, 1.12);
    gain.gain.value = 0.3 + run * 0.25;
    node.connect(gain);
    gain.connect(master);
    node.start();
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

  return { fire, step, pat, shred, bell, boom, music, mute, tick };
};
