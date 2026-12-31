/* 모닥불, 발소리, 종소리, 배경음악.
   음원 파일 없이 브라우저가 직접 만든다. 녹음 파일을 쓰려면 settings.js의 SOUND에 경로를 적는다 */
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

  // 공간 울림. 잔향은 뒤로 갈수록 어두워진다
  const makeReverb = (seconds, damping) => {
    const buffer = ctx.createBuffer(2, Math.round(rate * seconds), rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < data.length; i++) {
        const t = i / data.length;
        low += (Math.random() * 2 - 1 - low) * (damping * (1 - t) + 0.04);
        data[i] = low * (1 - t) ** 3;
      }
    }
    const node = ctx.createConvolver();
    node.buffer = buffer;
    return node;
  };

  /* 모닥불 한 바퀴. 불길(낮은 울림) + 쉬익(높은 바람) + 타닥(짧은 파열음)을 섞는다.
     파열음은 특정 음높이가 없어야 플라스틱 소리가 나지 않는다 */
  function makeFire(seconds, density) {
    const length = Math.round(rate * seconds);
    const fade = Math.round(rate * 1.5);
    const buffer = ctx.createBuffer(2, length, rate);
    const left = buffer.getChannelData(0);
    const right = buffer.getChannelData(1);

    [left, right].forEach(out => {
      const raw = new Float32Array(length + fade);
      let brown = 0;
      let rumble = 0;
      let hissLow = 0;
      let hissHigh = 0;
      let flutter = 0.5;
      let target = 0.5;
      let gust = 0.5;
      for (let i = 0; i < raw.length; i++) {
        if (i % Math.round(rate * 0.09) === 0) target = Math.random() ** 1.5;
        flutter += (target - flutter) * 0.0004;
        gust += (target - gust) * 0.00003;
        const white = Math.random() * 2 - 1;
        brown = brown * 0.996 + white * 0.06;
        rumble += (brown - rumble) * 0.016;
        hissLow += (white - hissLow) * 0.42;
        hissHigh += (hissLow - hissHigh) * 0.09;
        raw[i] = (brown - rumble) * (0.13 + 0.44 * flutter) + (hissLow - hissHigh) * (0.012 + 0.036 * gust);
      }
      // 끝과 처음을 겹쳐서 이어지는 자리가 안 들리게 한다
      for (let i = 0; i < length; i++) {
        const k = i < fade ? i / fade : 1;
        out[i] = raw[i] * Math.sqrt(k) + (i < fade ? raw[length + i] * Math.sqrt(1 - k) : 0);
      }
    });

    const burst = (at, loud, decay, bright, pan) => {
      const start = Math.round(at * rate);
      const size = Math.round(rate * decay * 9);
      const gainL = Math.cos(((pan + 1) * Math.PI) / 4);
      const gainR = Math.sin(((pan + 1) * Math.PI) / 4);
      let low = 0;
      for (let i = 0; i < size; i++) {
        const t = i / rate;
        const body = Math.exp(-t / decay) + 0.09 * Math.exp(-t / (decay * 2.6));
        low += (Math.random() * 2 - 1 - low) * bright;
        const value = low * body * loud;
        const at2 = (start + i) % length;
        left[at2] += value * gainL;
        right[at2] += value * gainR;
      }
    };

    // 자잘한 불티: 대부분 아주 작고 가끔 크다. 몰려서 터지다가 잠잠해진다
    let t = 0;
    let busy = 1;
    while (t < seconds) {
      if (Math.random() < 0.05) busy = rand(0.25, 2.4);
      t += -Math.log(1 - Math.random()) / (15 * density * busy);
      const loud = Math.min(0.5, 0.03 * (1 - Math.random()) ** -0.72);
      burst(t, loud, rand(0.0007, 0.0035), rand(0.3, 0.85), rand(-0.6, 0.6));
    }

    // 장작이 갈라지는 소리: 묵직한 울림 뒤에 불티가 따라온다
    for (let at = rand(1, 3); at < seconds; at += rand(1.6, 5) / density) {
      const pan = rand(-0.4, 0.4);
      const loud = rand(0.25, 0.6);
      burst(at, loud, rand(0.004, 0.009), rand(0.3, 0.55), pan);
      burst(at, loud * 1.5, rand(0.012, 0.024), 0.045, pan);
      const count = Math.round(rand(2, 11));
      for (let i = 0; i < count; i++) {
        const late = Math.random() ** 1.6 * 0.4 + 0.012;
        burst(at + late, loud * rand(0.05, 0.4), rand(0.0008, 0.003), rand(0.35, 0.8), pan + rand(-0.3, 0.3));
      }
    }
    return buffer;
  }

  // 가까우면 또렷하고 멀면 낮은 소리만 들리게 한다
  const fireGain = ctx.createGain();
  const fireTone = ctx.createBiquadFilter();
  const fireRoom = makeReverb(0.7, 0.35);
  const fireWet = ctx.createGain();
  fireGain.gain.value = 0;
  fireTone.type = 'lowpass';
  fireTone.frequency.value = 5000;
  fireWet.gain.value = 0.22;
  fireTone.connect(fireGain);
  fireGain.connect(master);
  fireGain.connect(fireRoom);
  fireRoom.connect(fireWet);
  fireWet.connect(master);

  const blazeGain = ctx.createGain();
  blazeGain.gain.value = 0;
  blazeGain.connect(fireTone);

  const loop = (buffer, out) => {
    const node = ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.connect(out);
    node.start();
    return node;
  };
  const calmFire = loop(makeFire(23, 1), fireTone);
  loop(makeFire(13, 2.1), blazeGain);

  /* near: 0(멀리)~1(바로 앞), roar: 0~1 종이를 태우는 동안 */
  function fire(near, roar) {
    const now = ctx.currentTime;
    fireGain.gain.setTargetAtTime(0.05 + 0.95 * near, now, 0.3);
    fireTone.frequency.setTargetAtTime(700 + 12000 * near * near, now, 0.3);
    blazeGain.gain.setTargetAtTime(roar * 0.9, now, 0.6);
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

  // ---- 배경음악: 뜯는 현 소리와 옅은 화음 ----
  const musicGain = ctx.createGain();
  const musicDry = ctx.createGain();
  const musicWet = ctx.createGain();
  const hall = makeReverb(3.6, 0.3);
  musicGain.gain.value = 0;
  musicDry.gain.value = 0.55;
  musicWet.gain.value = 0.75;
  musicDry.connect(musicGain);
  hall.connect(musicWet);
  musicWet.connect(musicGain);
  musicGain.connect(master);

  const noteFreq = midi => 440 * 2 ** ((midi - 69) / 12);
  const strings = {};
  // 줄을 뜯으면 떨림이 줄을 오가며 점점 무뎌지는 것을 그대로 흉내 낸다
  function pluckBuffer(midi) {
    if (strings[midi]) return strings[midi];
    const period = rate / noteFreq(midi) - 0.5;
    const size = Math.floor(period);
    const part = period - size;
    const length = Math.round(rate * 4);
    const buffer = ctx.createBuffer(1, length, rate);
    const data = buffer.getChannelData(0);
    const pick = new Float32Array(size + 2);
    let soft = 0;
    for (let i = 0; i < size; i++) {
      soft += (Math.random() * 2 - 1 - soft) * 0.32;
      pick[i] = soft;
    }
    const spot = Math.max(1, Math.round(size * 0.22));
    const keep = 0.001 ** (period / rate / (midi < 57 ? 5 : 3.6));
    let peak = 0;
    for (let i = 0; i < length; i++) {
      const fresh = i < size ? pick[i] - pick[(i + size - spot) % size] : 0;
      const a = i > size ? data[i - size] : 0;
      const b = i > size + 1 ? data[i - size - 1] : 0;
      const c = i > size + 2 ? data[i - size - 2] : 0;
      const older = a * (1 - part) + b * part;
      const oldest = b * (1 - part) + c * part;
      data[i] = fresh + keep * 0.5 * (older + oldest);
      peak = Math.max(peak, Math.abs(data[i]));
    }
    for (let i = 0; i < length; i++) {
      data[i] *= (0.8 / peak) * Math.min(1, i / (rate * 0.002), (length - i) / (rate * 0.3));
    }
    return (strings[midi] = buffer);
  }
  function pluck(midi, at, loud, pan) {
    const node = ctx.createBufferSource();
    const gain = ctx.createGain();
    const tone = ctx.createBiquadFilter();
    node.buffer = pluckBuffer(midi);
    tone.type = 'lowpass';
    tone.frequency.value = 1500 + loud * 2600;
    gain.gain.value = loud;
    // 긴 음은 살짝 흔들어 준다
    node.detune?.setValueAtTime(0, at + 0.35);
    [12, -8, 9, -6, 4, 0].forEach((cents, i) => node.detune?.linearRampToValueAtTime(cents, at + 0.5 + i * 0.13));
    node.connect(tone);
    tone.connect(gain);
    if (ctx.createStereoPanner) {
      const side = ctx.createStereoPanner();
      side.pan.value = pan;
      gain.connect(side);
      side.connect(musicDry);
      side.connect(hall);
    } else {
      gain.connect(musicDry);
      gain.connect(hall);
    }
    node.start(at);
  }
  function pad(notes, at, seconds) {
    notes.forEach((midi, i) => {
      for (const detune of [-5, 5]) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const tone = ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.value = noteFreq(midi);
        osc.detune.value = detune + rand(-2, 2);
        tone.type = 'lowpass';
        tone.frequency.value = 620;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(0.036 - i * 0.004, at + seconds * 0.4);
        gain.gain.linearRampToValueAtTime(0, at + seconds * 1.35);
        osc.connect(tone);
        tone.connect(gain);
        gain.connect(hall);
        gain.connect(musicDry);
        osc.start(at);
        osc.stop(at + seconds * 1.4);
      }
    });
  }

  const BEAT = 0.94;
  const CHORDS = {
    Am: [45, 52, 59, 60],
    F: [41, 48, 57, 64],
    C: [48, 55, 62, 64],
    G: [43, 50, 57, 59],
    Dm: [50, 57, 60, 64],
    Em: [40, 52, 55, 62],
  };
  // [박, 음, 세기]. 라 도 레 미 솔 다섯 음만 쓴다
  const PHRASES = {
    a: [[0, 69, 0.5], [1.5, 72, 0.38], [2, 74, 0.45], [4, 76, 0.5], [6.5, 74, 0.3]],
    b: [[0, 72, 0.48], [1, 74, 0.35], [2.5, 69, 0.42], [5, 67, 0.36], [6, 69, 0.4]],
    c: [[0, 76, 0.5], [1.5, 79, 0.42], [3, 76, 0.36], [4, 74, 0.45], [5.5, 72, 0.34], [7, 69, 0.3]],
    d: [[0.5, 64, 0.4], [2, 67, 0.4], [3.5, 69, 0.45]],
    e: [[0, 81, 0.36], [2, 79, 0.36], [3, 76, 0.4], [5, 74, 0.38], [6, 76, 0.3]],
    f: [[0, 69, 0.42], [4, 64, 0.32]],
    rest: [],
  };
  const SONG = [
    ['Am', 'f'], ['F', 'a'], ['C', 'b'], ['G', 'd'],
    ['Am', 'a'], ['F', 'c'], ['C', 'd'], ['Em', 'rest'],
    ['Dm', 'e'], ['Am', 'b'], ['F', 'c'], ['G', 'f'],
    ['Am', 'e'], ['Dm', 'd'], ['Am', 'f'], ['Am', 'rest'],
  ];
  let bar = 0;
  let nextBar = 0;
  function playBar(at) {
    const [chord, phrase] = SONG[bar++ % SONG.length];
    const notes = CHORDS[chord];
    pad(notes, at, BEAT * 8);
    pluck(notes[0], at + rand(0, 0.02), 0.3, -0.15);
    if (phrase !== 'rest') pluck(notes[1], at + BEAT * 4 + rand(0, 0.02), 0.2, -0.1);
    for (const [beat, midi, loud] of PHRASES[phrase]) {
      pluck(midi, at + beat * BEAT + rand(0, 0.035), loud * rand(0.85, 1.1), rand(0.05, 0.35));
    }
  }
  let musicOn = false;
  let musicFile = null;
  function music(on) {
    musicOn = on;
    musicGain.gain.setTargetAtTime(on ? SOUND.musicVolume : 0, ctx.currentTime, 0.8);
    if (on && nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.4;
  }
  function tick() {
    if (!musicOn || musicFile || ctx.currentTime < nextBar - 1.2) return;
    playBar(Math.max(nextBar, ctx.currentTime + 0.05));
    nextBar = Math.max(nextBar, ctx.currentTime) + BEAT * 8;
  }

  // 녹음 파일이 있으면 그것으로 바꾼다. 없거나 못 열면 위에서 만든 소리를 그대로 쓴다
  const useFile = async (path, apply) => {
    if (!path) return;
    try {
      const response = await fetch(path);
      if (response.ok) apply(await ctx.decodeAudioData(await response.arrayBuffer()));
    } catch {}
  };
  useFile(SOUND.fireFile, buffer => {
    calmFire.stop();
    loop(buffer, fireTone);
  });
  useFile(SOUND.musicFile, buffer => {
    musicFile = loop(buffer, musicGain);
  });

  const mute = on => master.gain.setTargetAtTime(on ? 0 : 0.9, ctx.currentTime, 0.05);
  return { fire, step, shred, bell, music, mute, tick };
};
