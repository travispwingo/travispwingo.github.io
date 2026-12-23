import { MathUtils } from './lib/three.module.min.js';

// Shared choreography. Poses only rotate bones, so any animal with the right joints can borrow a walk.
const { lerp, clamp, smoothstep } = MathUtils;
const tau = Math.PI * 2;
export const bump = (n) => (n > 0 && n < 1 ? Math.sin(Math.PI * n) : 0);
// Strike curve: a quick wind-up, a snap at a third of the way, and a slower recovery.
export const lash = (since, length = 0.55) => {
  const n = since / length;
  if (n <= 0 || n >= 1) return 0;
  return n < 0.2
    ? -0.35 * smoothstep(n, 0, 0.2)
    : n < 0.42
      ? lerp(-0.35, 1, smoothstep(n, 0.2, 0.42))
      : 1 - smoothstep(n, 0.42, 1);
};
// Ease between standing, moving, casting and falling so that no change of mood ever pops.
export function mood(group) {
  let last,
    go = 0,
    wind = 0;
  return (t, moving, since, casting) => {
    const dt = last === undefined ? 1 : clamp(t - last, 0, 0.1);
    last = t;
    go += (Number(moving) - go) * Math.min(1, dt * 9);
    wind += (Number(casting) - wind) * Math.min(1, dt * 7);
    const fall = group.userData.fall || 0,
      alive = 1 - smoothstep(fall, 0, 0.5);
    return {
      go: go * alive,
      wind: wind * alive,
      hit: lash(since) * alive,
      fall: smoothstep(fall, 0, 1),
      alive,
    };
  };
}
export const turn = (bone, x, y = 0, z = 0) => bone?.rotation.set(x, y, z);
export const shift = (bone, x, y, z) => {
  const { rest } = bone.userData;
  bone.position.set(rest.x + x, rest.y + y, rest.z + z);
};
// Topple about the body's own centre and come to rest `lie` above the ground.
export function topple(root, fall, lie, side = 1) {
  root.rotation.z += side * 1.5 * fall;
  root.position.y = lerp(root.position.y, lie, fall);
}
export const chain = (rig, name) => {
  const list = [];
  for (let i = 1; rig[name + i]; i++) list.push(rig[name + i]);
  return list;
};
const corners = [
  ['arm', 'fore', 'paw'],
  ['hip', 'shin', 'hock'],
];
// Four legs. `beats` gives each foot's place in the stride: front left, front right, rear left, rear right.
export function legs(rig, { beats = [0, 0.5, 0.55, 0.05], reach = 0.52, fold = 0.9, stance = [0, 0] } = {}) {
  const feet = corners.flatMap((names, rear) =>
    ['L', 'R'].map((s, i) => ({
      joints: names.map((n) => rig[n + s]),
      rear,
      beat: beats[rear * 2 + i],
      side: i ? -1 : 1,
    })),
  );
  return (phase, go, fall = 0, crouch = 0) => {
    for (const { joints, rear, beat, side } of feet) {
      const at = (phase + beat) * tau,
        swing = Math.sin(at) * reach * go,
        lift = Math.max(0, Math.cos(at)) ** 1.3 * fold * go;
      const limp = fall * (side > 0 ? 0.25 : 0.5);
      joints[0].rotation.set(
        stance[rear] - swing - lift * 0.18 - crouch * (rear ? 0.35 : 0.2) + (rear ? limp : -limp),
        0,
        side * -0.1 * fall,
      );
      joints[1].rotation.x = rear ? lift * 0.85 + crouch * 0.7 : lift + crouch * 0.4 + limp;
      joints[2].rotation.x = rear
        ? -lift * 0.75 - swing * 0.35 - crouch * 0.35
        : lift * 0.7 + swing * 0.3 - crouch * 0.2;
    }
  };
}
export function sway(list, t, { speed = 2, wide = 0.16, lift = 0, drop = 0, wave = 0.7, curl = 0 } = {}) {
  list.forEach((bone, i) => {
    bone.rotation.y = wide * Math.sin(t * speed - i * wave) * (0.6 + 0.3 * i);
    bone.rotation.x = lift + drop * i + 0.4 * wide * Math.sin(t * speed * 0.63 - i * wave);
    bone.rotation.z = curl * i;
  });
}
// Legs that stick out sideways: spiders, ashstings and marsh reptiles. Neighbouring feet alternate.
export function scuttle(rig, count, { reach = 0.34, rise = 0.3, curl = [-0.25, -0.75] } = {}) {
  const feet = [];
  for (let i = 1; i <= count; i++)
    for (const s of ['L', 'R'])
      feet.push({
        hip: rig['leg' + i + s],
        knee: rig['knee' + i + s],
        s: s === 'L' ? 1 : -1,
        beat: ((i + (s === 'L' ? 0 : 1)) % 2) * 0.5,
        i,
      });
  return (phase, go, fall = 0, t = 0) => {
    for (const { hip, knee, s, beat, i } of feet) {
      const at = (phase + beat) * tau,
        lift = Math.max(0, Math.cos(at)) * rise * go;
      // At rest one foot at a time taps and resettles.
      const fidget = (1 - go) * (1 - fall) * 0.16 * bump(((t * 0.35 + i * 0.27 + s * 0.11) % 1) * 6);
      hip.rotation.set(0, -s * Math.sin(at) * reach * go, s * (lift + fidget + curl[0] * fall));
      knee.rotation.set(0, 0, s * (-lift * 0.6 - fidget + curl[1] * fall));
    }
  };
}
