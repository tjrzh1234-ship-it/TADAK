/* 매 프레임 갱신. app.js가 World.tick()을 부른다 */

// 매 프레임
const FIRE_ORANGE = toColor('#ff7a30'),
  FIRE_PURPLE = toColor('#9a50ff'),
  GLOW_ORANGE = toColor('#ff7a2e'),
  GLOW_PURPLE = toColor('#8a4aff');
let heat = 0,
  prevT = 0,
  purpleMix = 0;

function tick(dt, s, st) {
  const now = performance.now();
  if (prevT) adapt((now - prevT) / 1000);
  prevT = now;
  Weather.update(dt, s, st.weather);
  Footprints.update(s);
  // 지나가면 잎이 벌어지고, 멀어지면 스르르 돌아온다
  walker.uWalker.value.set(st.x, st.z, st.mode === 'intro' ? 0 : 1);
  const lookUp = Fireworks.update(dt, s, st.show);
  purpleMix += ((st.purple ? 1 : 0) - purpleMix) * Math.min(1, dt * 3);
  const fl = calm ? 1 : 0.9 + 0.07 * Math.sin(s * 11) + 0.05 * Math.sin(s * 17.3) + 0.04 * Math.sin(s * 5.1);
  heat += ((st.match ? 0.4 : 0) + st.blaze + st.breath * 0.5 - heat) * Math.min(1, dt * 2);
  for (const sheet of bigFire.concat(smallFire)) {
    const { time, purple, power, fade } = sheet.material.uniforms;
    time.value = s * (calm ? 0.3 : 1);
    purple.value = purpleMix;
    power.value = heat;
    // 카메라가 불 속으로 들어가면 불길이 화면을 덮지 않게 옅어진다
    const away = Math.hypot(cam.position.x - sheet.position.x, cam.position.z - sheet.position.z);
    fade.value = 0.06 + 0.94 * smoothStep(1.4, 3.6, away);
    sheet.rotation.y = Math.atan2(cam.position.x - sheet.position.x, cam.position.z - sheet.position.z);
  }
  // 겹마다 따로 커졌다 작아졌다 한다
  const breathe = sheet => (calm ? 0 : 0.07 * Math.sin(s * 2.3 + sheet.userData.phase));
  bigFire.forEach(sheet =>
    sheet.scale.set(1 + heat * 0.08, 1 + heat * 0.2 + breathe(sheet), 1)
  );
  smallFire.forEach(sheet => (sheet.scale.y = 1 + st.breath * 0.35 + breathe(sheet)));
  fireColor.value
    .copy(FIRE_ORANGE)
    .lerp(FIRE_PURPLE, purpleMix)
    .multiplyScalar(fl * (1 + heat * 0.3));
  materials.ember.m.color
    .setRGB(1, 1, 1)
    .lerp(FIRE_PURPLE, purpleMix * 0.8)
    .multiplyScalar(fl);
  for (const [g, o] of [
    [topGlow, 0.3],
    [campGlow, 0.3],
  ]) {
    g.material.opacity = (o - Math.min(heat, 1) * 0.1) * fl;
    g.material.color.copy(GLOW_ORANGE).lerp(GLOW_PURPLE, purpleMix);
  }
  if (!calm) {
    if (Math.random() < dt * (16 + heat * 26))
      spit(live(0.7, -0.7), live(3, 1.2), FIRE_Z + live(0.7, -0.7), 0.6);
    if (Math.random() < dt * 2.5) spit(CAMP_FIRE[0], 0.8, CAMP_FIRE[1], 0.3);
  }
  embers.forEach((e, i) => {
    if (e.t > e.l) {
      emberPositions[i * 3 + 1] = -99;
      return;
    }
    e.t += dt;
    e.x += (e.vx + Math.sin(e.t * 4 + i) * 0.4) * dt;
    e.y += e.vy * dt;
    e.z += e.vz * dt;
    emberPositions.set([e.x, e.y, e.z], i * 3);
  });
  emberGeometry.attributes.position.needsUpdate = true;
  smokes.forEach(m => {
    const u = m.userData,
      t = calm ? u.o : (s * 0.07 + u.o) % 1;
    m.position.set(
      u.b.x + (Math.sin(t * 5 + u.r) * 0.2 + t * 0.6) * u.s,
      u.b.y + t * 3 * u.s,
      u.b.z + Math.cos(t * 4 + u.r) * 0.16 * u.s
    );
    m.scale.setScalar((0.3 + t * 1.5) * u.s);
    m.material.opacity = u.k * Math.min(1, t * 6) * (1 - t);
    m.material.rotation = u.r + t;
  });
  if (!calm) World.stirPapers(s);
  incenseSmoke.visible = st.incense;
  if (st.incense)
    for (const thread of incenseThreads) {
      thread.material.uniforms.time.value = calm ? 0 : s;
      thread.rotation.y = Math.atan2(cam.position.x - ALTAR.x, cam.position.z - ALTAR.z) - ALTAR.ry;
    }
  if (!calm) {
    const p = flies.geometry.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setXYZ(
        i,
        flyBase[i * 3] + Math.sin(s * 0.4 + i) * 1.6,
        flyBase[i * 3 + 1] + Math.sin(s * 0.7 + i * 2) * 0.5,
        flyBase[i * 3 + 2] + Math.cos(s * 0.35 + i * 1.3) * 1.6
      );
    p.needsUpdate = true;
    flies.material.opacity = 0.65 + 0.3 * Math.sin(s * 1.8);
    for (const m of mist) {
      const u = m.userData;
      u.a += dt * 0.004;
      m.position.x = Math.cos(u.a) * u.r;
      m.position.z = Math.sin(u.a) * u.r;
    }
    if (materials.water.m) materials.water.m.normalMap.offset.set(s * 0.006, s * 0.004);
  }
  for (const p of puffs) {
    const u = p.userData;
    if (u.t > 1) {
      p.material.opacity = 0;
      continue;
    }
    u.t += dt * 2.2;
    p.position.y = 0.12 + u.t * 0.16;
    p.scale.setScalar(0.25 + u.t * 0.6);
    p.material.opacity = Math.max(0, 0.6 * (1 - u.t));
  }
  for (let i = risers.length; i--;) {
    const r = risers[i];
    r.t += dt / 3.4;
    if (r.t < 0) {
      r.s.position.y = -50;
      continue;
    }
    if (r.t >= 1) {
      world3d.remove(r.s);
      r.s.material.dispose();
      risers.splice(i, 1);
      continue;
    }
    const k = r.t ** 2.4;
    r.s.position.set(
      mixValue(0, r.to.x, k) + Math.sin(r.t * 9) * (1 - r.t) * 0.8,
      mixValue(3.2, r.to.y, k) + r.t * (1 - r.t) * 22,
      mixValue(FIRE_Z, r.to.z, k)
    );
    r.s.scale.setScalar(1.2 + k * 6);
  }
  for (let i = glitter.length; i--;) {
    const g = glitter[i];
    g.t += dt;
    if (g.t > g.l) {
      world3d.remove(g.s);
      g.s.material.dispose();
      glitter.splice(i, 1);
      continue;
    }
    g.s.position.y -= dt * 0.7;
    g.s.position.x += (g.vx + Math.sin(g.t * 2 + g.p) * 0.3) * dt;
    g.s.material.opacity = (1 - g.t / g.l) * (0.6 + 0.4 * Math.sin(g.t * 9 + g.p));
  }
  burnStars.geometry.setDrawRange(0, Math.min(st.stars, MAXSTAR));
  burnStars.material.opacity = calm ? 0.95 : 0.85 + 0.12 * Math.sin(s * 1.6);
  /* NPC: 다가가면 몸을 돌려 바라본다 */
  for (const n of actors) {
    const d = Math.hypot(st.x - n.x, st.z - n.z),
      see = st.mode === 'play' && d < 6.5,
      want = see ? Math.atan2(st.x - n.x, st.z - n.z) : n.base;
    n.face = turn(n.face, want, 1 - Math.exp(-(n.k === 'turtle' ? 1.6 : 3.5) * dt));
    n.o.rotation.y = n.face;
    n.body.position.y = n.fly ? 0.34 + (calm ? 0 : Math.sin(s * 2.1) * 0.09) : 0;
    n.anim(calm ? 0 : s + n.x);
    lightChar(n.U, n.x, 1.2, n.z, dt);
    n.l.visible = st.mode !== 'rest';
    const c = Math.hypot(cam.position.x - n.x, cam.position.z - n.z);
    n.l.material.opacity = 1 - smoothStep(24, 34, c);
    if (n.k === 'turtle')
      steam.forEach((m, i) => {
        const t = (s * 0.2 + i / 6) % 1,
          q = n.h / 1.95;
        m.position.set(
          n.x - Math.sin(n.face) * 0.08 * q + Math.sin(t * 6 + i) * 0.07,
          (1.85 + t * 0.8) * q,
          n.z - Math.cos(n.face) * 0.08 * q
        );
        m.scale.setScalar(0.16 + t * 0.45);
        m.material.opacity = calm ? 0 : 0.55 * Math.sin(t * PI);
      });
  }
  mark.visible = !!st.goal;
  if (st.goal) {
    mark.position.x = st.goal[0];
    mark.position.z = st.goal[1];
    mark.scale.setScalar(calm ? 1 : 1 + Math.sin(s * 5) * 0.1);
  }
  const tallScreen = innerWidth < innerHeight;
  if (st.mode === 'intro') {
    const o = 0.2 + (calm ? 0 : Math.sin(s * 0.06) * 0.22),
      r = tallScreen ? 47 : 36;
    want.set(Math.sin(o) * r, tallScreen ? 21 : 15, Math.cos(o) * r - 2);
    aim.set(tallScreen ? 0 : -Math.cos(o) * 7, tallScreen ? -7 : 1.4, tallScreen ? -2 : -2 + Math.sin(o) * 7);
  } else if (st.mode === 'rest') {
    const o = 0.35 + (calm ? 0 : Math.sin(s * 0.05) * 0.35),
      r = tallScreen ? 11.5 : 8.6;
    want.set(CAMP_FIRE[0] + Math.sin(o) * r, 3.7, CAMP_FIRE[1] + Math.cos(o) * r);
    aim.set(CAMP_FIRE[0] - 0.9, 1.7, CAMP_FIRE[1] - 1.6);
  } else if (st.mode === 'burn') {
    const o = 0.72 + (calm ? 0 : Math.sin(s * 0.11) * 0.12),
      r = tallScreen ? 8 : 6;
    want.set(Math.sin(o) * r, 1.9, FIRE_Z + Math.cos(o) * r);
    aim.set(0, tallScreen ? 1.3 : 1.75, FIRE_Z);
  } else {
    if (st.speed > 0.5 && performance.now() - touched > 1600 && !st.goal) {
      const back = st.ry + PI,
        d = Math.atan2(Math.sin(back - view.yaw), Math.cos(back - view.yaw));
      view.yaw += d * (1 - Math.min(1, Math.abs(d) / PI)) * dt * 0.9;
    }
    let d = view.dist;
    const c = Math.cos(view.pitch),
      dir = [Math.sin(view.yaw) * c, Math.sin(view.pitch), Math.cos(view.yaw) * c];
    for (let k = 1.2; k < d; k += 0.3) {
      const x = st.x + dir[0] * k,
        y = 1.5 + dir[1] * k,
        z = st.z + dir[2] * k;
      if (
        tall.some(t => y < t[3] && Math.hypot(x - t[0], z - t[1]) < t[2]) ||
        (y < 3.3 && (Math.abs(x) > WALL_X - 0.6 || Math.abs(z) > WALL_Z - 0.6))
      ) {
        d = Math.max(2.4, k - 0.3);
        break;
      }
    }
    near += (d - near) * (1 - Math.exp(-(d < near ? 14 : 3) * dt));
    want.set(st.x + dir[0] * near, 1.5 + dir[1] * near, st.z + dir[2] * near);
    aim.set(st.x, mixValue(2.5, 1.4, clamp((view.pitch - 0.2) / 0.6, 0, 1)), st.z);
  }
  // 불꽃놀이 동안에는 하늘이 보이게 고개를 든다
  if (st.mode === 'play' || st.mode === 'rest') aim.y += lookUp * 0.22 * want.distanceTo(aim);
  const e = first ? 1 : 1 - Math.exp(-(st.mode === 'play' ? st.settle : st.mode === 'burn' ? 2.6 : 1.6) * dt);
  first = false;
  eye.lerp(want, e);
  look.lerp(aim, e);
  cam.position.copy(eye);
  cam.lookAt(look);
  const kx = st.mode === 'intro' ? 0 : look.x,
    kz = st.mode === 'intro' ? 0 : look.z,
    R2 = st.mode === 'intro' ? 40 : 21;
  if (moonLight.shadow.camera.right !== R2) {
    Object.assign(moonLight.shadow.camera, {
      left: -R2,
      right: R2,
      top: R2,
      bottom: -R2,
    });
    moonLight.shadow.camera.updateProjectionMatrix();
  }
  moonLight.target.position.set(kx, 0, kz);
  moonLight.position.set(kx + 16, 26, kz - 10);
  sky.position.set(cam.position.x, 0, cam.position.z);
  if (quality) comp.render(dt);
  else renderer.render(world3d, cam);
}

const World = {
  tick,
  avatar,
  route,
  free,
  star,
  puff: puffAt,
  view,
  seats: SEATS,
  logSeats: LOG_SEATS,
  roastTime: ROAST_TIME,
};
