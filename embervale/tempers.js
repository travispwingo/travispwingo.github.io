import { MathUtils } from './lib/three.module.min.js';
import { footing } from './ground.js';

// Moods for everybody. Whoever watches a creature sets `userData.temper` (daze, fear, sleep and sting, each from 0
// to 1) and `userData.flinch` (seconds since the last blow). Some bodies act these in a way of their own. The rest
// borrow the plain version here, laid over whatever they are doing.
const { clamp, smoothstep } = MathUtils;
const roamers = ['Boar', 'Hedgebreaker', 'Wolf', 'Timber wolf', 'Red fox', 'Spirit fox', 'Spirit wolf', 'Grimjaw'];
roamers.push('Frost wolf', 'Fire hound', 'Amber bear', 'Snow leopard', 'Red stag', 'Spirit stag', 'Doe');
// Those of made land lie down on their bellies to sleep, with their legs folded under them (stride.js).
const grazers = ['Dapple doe', 'Dapple stag', 'Woolback sheep', 'Woolback ram', 'Meadow hare', 'Snow hare', 'Dusk hare'];
const heavies = ['Ice giant', 'Hrimgar', 'Halvard', 'Yeti', 'Bog beast', 'Gargoyle', 'Hawk', 'Owl', 'Vulture'];
const own = {
  daze: [...heavies, 'Wasp', 'Murk frog', 'Ashsting', 'Skarrax'],
  fear: [...heavies, 'Ashsting', 'Skarrax'],
  sleep: [...heavies, ...grazers, 'Wasp', 'Murk frog', 'Ashsting', 'Skarrax'],
  sting: [...heavies, 'Wasp', 'Murk frog', 'Ashsting', 'Skarrax'],
  flinch: [...heavies, ...roamers, ...grazers, 'Wasp', 'Murk frog'],
};
const trunkNames = ['root', 'chest', 'hips', 'belly', 'belly2'];

export function tempered(name, group) {
  const lent = Object.fromEntries(Object.entries(own).map(([mood, names]) => [mood, !names.includes(name)]));
  if (!group.userData.pose) return group;
  const bones = [];
  group.traverse((o) => o.isBone && bones.push(o));
  winking(group, bones);
  if (!Object.values(lent).some(Boolean)) return group;
  const root = bones.find((bone) => !bone.parent.isBone);
  if (!root) return group;
  const rig = Object.fromEntries(bones.filter((bone) => bone.name).map((bone) => [bone.name, bone]));
  const tall = (group.userData.height ?? 2) / group.scale.y,
    head = rig.head;
  // Statues of stone and bone have no measured flesh, so they can lean and settle but not fold their legs.
  const soft = Boolean(root.userData.touch),
    soil = soft && footing(rig),
    trunk = trunkNames.map((n) => rig[n]).filter(Boolean),
    legs = [];
  let drop = 0.13 * tall;
  if (soft) {
    soil.place(root);
    // A leg is a chain that hangs from the trunk and reaches the ground.
    for (const bone of bones) {
      if (bone.children.some((o) => o.isBone) || trunk.includes(bone) || /head|jaw|tail|eye|lid/.test(bone.name)) continue;
      const chain = [];
      for (let up = bone; up?.isBone && !trunk.includes(up); up = up.parent) chain.unshift(up);
      if (soil.lowest(chain) < 0.1 * tall) legs.push(chain);
    }
    drop = Math.max(0, soil.lowest(trunk));
  }
  // What this layer bends is put back before the body moves on, so that nothing adds up from frame to frame.
  const bent = [root, head, rig.neck, ...legs.flat()].filter(Boolean).map((bone) => ({
    bone,
    position: bone.position.clone(),
    turn: bone.quaternion.clone(),
  }));
  let dirty = false;
  const { pose } = group.userData;
  const side = name.length % 2 ? 1 : -1;

  group.userData.pose = (t, ...now) => {
    if (dirty)
      for (const { bone, position, turn } of bent) {
        bone.position.copy(position);
        bone.quaternion.copy(turn);
      }
    dirty = false;
    pose(t, ...now);
    const { temper, flinch = 9, fall = 0 } = group.userData,
      alive = 1 - smoothstep(fall, 0, 0.2),
      of = (mood) => (lent[mood] ? (temper?.[mood] ?? 0) * alive : 0);
    const daze = of('daze'),
      fear = of('fear'),
      sleep = of('sleep'),
      blow = lent.flinch ? Math.sin(Math.PI * clamp(flinch / 0.4, 0, 1)) * alive : 0,
      hurt = Math.max(blow, of('sting'));
    if (daze + fear + sleep + hurt < 0.004) return;
    dirty = true;
    for (const save of bent) {
      save.position.copy(save.bone.position);
      save.turn.copy(save.bone.quaternion);
    }
    const drunk = Math.sin(t * 2.2);
    root.position.x += 0.035 * tall * drunk * daze + 0.008 * tall * Math.sin(t * 46) * fear;
    root.position.y -= drop * sleep + 0.05 * tall * fear;
    root.position.z -= 0.075 * tall * hurt + 0.03 * tall * fear;
    root.rotation.x += (soft ? 0 : 0.22) * sleep - 0.17 * hurt;
    root.rotation.y += 0.2 * Math.sin(t * 1.4) * daze + 0.1 * side * hurt;
    root.rotation.z += 0.08 * drunk * daze + 0.09 * side * hurt;
    if (head) {
      const glance = Math.sin(t * 3.1);
      head.rotation.x += 0.28 * daze + 0.2 * fear + 0.35 * sleep - 0.25 * hurt;
      head.rotation.y += 0.45 * Math.sign(glance) * smoothstep(Math.abs(glance), 0.1, 0.4) * fear;
      head.rotation.z += 0.25 * Math.sin(t * 1.7) * daze + 0.2 * side * sleep;
    }
    if (!soft) return;
    // Asleep, the flanks rise and fall slowly.
    root.position.y += 0.012 * tall * Math.sin(t * 1.6) * sleep;
    soil.place(root);
    for (const chain of legs) soil.lay(chain, 0, 1.6);
    if (sleep && head) soil.lay([rig.neck, head].filter(Boolean), 0, 1);
  };
  return group;
}

// Eyes close in sleep and in death, and blink now and then. No two creatures blink together.
let born = 0;
function winking(group, bones) {
  const eyes = bones.filter((bone) => /^eye\d/.test(bone.name)),
    lids = bones.filter((bone) => /^lid\d/.test(bone.name));
  if (!eyes.length) return;
  const { pose } = group.userData;
  // Seconds by which this one winks earlier than the clock.
  group.userData.wink = born = (born + 1.7) % 5.3;
  let last;
  group.userData.pose = (t, ...now) => {
    pose(t, ...now);
    const { temper, fall = 0, wink: own } = group.userData,
      wink = 1 - Math.min(1, Math.abs(((t + own) % 5.3) - 0.12) / 0.12),
      shut = Math.max(wink, smoothstep(temper?.sleep ?? 0, 0.2, 0.7), smoothstep(fall, 0.5, 1)),
      open = 1 - 0.97 * shut;
    if (open === last) return;
    last = open;
    for (const eye of eyes) eye.scale.y = open;
    for (const lid of lids) lid.scale.y = 1.001 - open;
  };
}
