import { contact, fallTime, flinchTime, windUp } from './motion.js';
import { gestures } from './moves.js';
import { abilities } from './abilities.js';
import { species } from './bestiary.js';
import { SEATED } from './tables/trades.js';
import { clamp, dist, zones } from './realm.js';
import { jumpTime } from './steering.js';

// Tells every body what its owner is up to. The simulation resolves a blow in an instant, so here the wind-up
// starts before the damage, a victim flinches when the blade arrives, and a foe falls only once it is hit.
// Nothing here changes the game. motion.js lists the moods set on each figure.

const wrap = (angle) => angle - 2 * Math.PI * Math.round(angle / (2 * Math.PI));
// The gesture for each kind of special move a foe can make, in close quarters and from afar.
const moves = {
  slam: ['slam', 'nova'],
  breath: ['shout', 'nova'],
  rage: ['shout', 'bless'],
  summon: ['shout', 'bless'],
  heal: ['bless', 'bless'],
  stun: ['bash', 'spell'],
  pounce: ['chop', 'spell'],
  dot: ['thrust', 'spell'],
};
const swift = 26; // metres a second. Anything faster was moved by magic, not by its legs

export function actors(game) {
  const p = game.p;
  let now = 0,
    dt = 0;

  // Watch how something really travels, and turn it smoothly the way it faces.
  function travel(mesh, x, z, yaw, agility) {
    const u = mesh.userData,
      way = (u.way ??= { x, z, yaw, speed: 0, course: 0 });
    const dx = x - way.x,
      dz = z - way.z,
      far = Math.hypot(dx, dz);
    if (dt > 0) {
      if (far < swift * 1.4 * Math.max(dt, 0.016))
        way.speed += (far / dt - way.speed) * (1 - Math.exp(-dt * 14));
      way.yaw = wrap(way.yaw + wrap(yaw - way.yaw) * (1 - Math.exp(-dt * agility)));
      if (far > 0.004) way.course = wrap(Math.atan2(dx, dz) - way.yaw);
    }
    way.x = x;
    way.z = z;
    u.speed = way.speed;
    u.heading = way.yaw;
    u.course = way.course;
    return way;
  }
  // The clock a swing runs on. `last` is when it last struck, `due` the seconds until it strikes again,
  // and `land` how far into the motion the damage falls.
  function clock(mesh, last, due, land) {
    const way = mesh.userData.way;
    if (last !== way.last) {
      way.shift = way.ready ? land : 0;
      way.last = last;
      way.ready = false;
    }
    const since = now - last + way.shift;
    way.late = due > 0 ? 0 : (way.late ?? 0) + dt;
    way.ready = due < land + windUp && since > 0.75 && way.late < 0.3;
    return way.ready ? land - due : since;
  }
  // Stay wound up for as long as a special move takes to prepare.
  const brace = (c, land) => {
    const left = c.end - now;
    return left > land - 0.14 ? Math.min(0.14, now - c.start - windUp) : land - left;
  };

  function hero(mesh, riding) {
    const u = mesh.userData,
      way = travel(mesh, p.x, p.z, game.playerYaw, 18),
      { casting, focus, shown, swing = -9 } = game,
      channel = casting?.channel;
    u.alert = game.fighting;
    // Blows that rain down on somebody at work with a sword barely interrupt it.
    u.flinch = now - game.wounded;
    u.leap = game.jump > 0 ? clamp(1 - game.jump / jumpTime, 0.001, 0.999) : undefined;
    u.tug = !!game.fishing && now >= game.fishing.bite;
    u.task = game.held(p, 'stun') || game.held(p, 'hex')
      ? 'daze'
      : casting?.gather
        ? 'kneel'
        : game.fishing
          ? 'fish'
          : game.seated || game.held(p, 'food')
            ? 'sit'
            : undefined;
    // What is the current stroke? An ability has its own gesture, anything else is a plain attack.
    const skill = shown?.at === swing ? abilities[shown.id] : channel ? abilities[casting.id] : null,
      close = focus?.kind === 'enemy' && dist(p, focus) < 3.4 + game.girth(focus);
    const plain = p.job === 1 ? 'shot' : p.job === 0 || close ? 'blow' : skill ? 'spell' : 'bolt';
    u.act = (skill && gestures[skill.id]) || plain;
    const idle = skill && !gestures[skill.id] && !skill.dmg && !skill.dot;
    let due = 9;
    const fighting = game.auto && focus?.kind === 'enemy' && game.live(focus) && !p.corpse;
    if (fighting && !casting && !game.dash && !riding && dist(p, focus) <= game.range + game.girth(focus))
      due = Math.max(0, game.nextSwing - now);
    const melee = u.act === 'blow' || p.job === 0;
    const since = melee && p.job === 0 ? clock(mesh, swing, due, 0) : now - swing;
    return {
      way,
      moving: game.moving && !riding,
      since: idle ? 9 : since,
      // An archer draws, and a caster gathers, just before the next shot is due.
      casting: (!!casting && !casting.gather) || (p.job > 0 && due < (p.job === 1 ? 0.55 : 0.32)),
    };
  }

  // Villagers mind their own business until somebody comes near, then turn to them.
  function attend(e, way) {
    const d = dist(p, e),
      home = zones[e.zone] ?? p,
      toward = Math.atan2(p.x - e.x, p.z - e.z),
      // In the villages of the open land everybody has a place of his own and looks at his work.
      idle = home.number === undefined
        ? Math.atan2(home.x - e.x, home.z - e.z) + 0.5 * Math.sin((e.nr ?? 0) * 2.4) : e.yaw,
      aside = wrap(toward - way.yaw);
    way.heed = d < (way.heed ? 8 : 6) && !p.corpse;
    way.glance = d < 14 && !p.corpse && Math.abs(aside) < 1.9 ? clamp(aside, -1.1, 1.1) : 0;
    return way.heed ? toward : idle;
  }
  function other(mesh, e, alive) {
    const u = mesh.userData;
    u.way ??= { x: e.x, z: e.z, yaw: e.kind === 'npc' ? 0 : e.yaw || 0, speed: 0, course: 0 };
    const rigged = !!u.rig,
      facing = e.kind === 'npc' ? attend(e, u.way) : e.yaw || 0,
      way = travel(mesh, e.x, e.z, facing, rigged ? 10 : 60);
    if (e.kind === 'npc' && !way.met) way.yaw = facing;
    way.met = true;
    const held = alive && (game.held(e, 'stun') || game.held(e, 'hex')),
      melee = e.kind === 'enemy' ? (species[e.species].reach || 2.1) <= 10 : e.job === 0;
    const last = Math.max(e.struck ?? -9, e.kind === 'player' ? (e.cast ?? -9) : -9);
    // The hero's blade arrives a little after the simulation has counted the damage.
    way.owed = e.hurt === game.swing ? contact[p.job] : 0;
    // Nobody puts a weapon away while falling.
    if (alive) u.alert = e.kind === 'enemy' ? !!e.engaged : !!e.companion && game.fighting;
    // A herd tells how each of its members holds itself.
    if (e.herd) Object.assign(u, { alert: e.herd.alert, look: e.herd.look, graze: e.herd.graze });
    // Bleeding does not make anybody jump.
    if (e.hurt !== way.hurt) {
      way.hurt = e.hurt;
      if (game.effects.some((f) => f.tick && f.at === e.hurt && f.x === e.x && f.z === e.z))
        way.numb = e.hurt;
    }
    u.flinch = way.numb === e.hurt ? flinchTime : now - (e.hurt ?? -9) - way.owed;
    if (!rigged) {
      // Beasts show what ails them (daze, fear, sleep, a wound that stings) while the pose goes on.
      const temper = (u.temper ??= { daze: 0, fear: 0, sleep: 0, sting: 0 }),
        ease = 1 - Math.exp(-dt * 9),
        mood = { daze: +held, fear: +!!e.fleeing, sleep: e.herd ? e.herd.sleeps : +!!e.asleep, sting: +(way.numb === e.hurt && now - e.hurt < 0.3) }; // prettier-ignore
      for (const key in temper) temper[key] += ((alive ? mood[key] : 0) - temper[key]) * ease;
      return { held, since: now - last, casting: !!e.casting, moving: alive && !!e.moving && !held };
    }

    u.gaze = e.kind === 'npc' ? way.glance : 0;
    u.talk = e.speaking > now;
    // Travellers stop to pick the herb they came for.
    const picking = e.kind === 'player' && !e.companion && e.delay > 0 && e.stage === 0 && e.goal === null;
    u.task = held ? 'daze' : picking ? 'kneel' : e.asleep || e.sits ? 'sit' : undefined;
    // Whoever has his work in his hands goes on with it, and on a bench he plants a long handle before him.
    u.work = held || !alive ? undefined : e.work && e.sits && !SEATED.has(e.work) ? 'lean' : e.work;
    // Foreseen: the next plain attack once rested and within reach, or the end of a special move.
    const c = e.casting;
    let due = 9;
    if (alive && !held && e.kind === 'enemy' && e.engaged && e.target && !c) {
      const gap = dist(e, e.target) - (species[e.species].reach || 2.1) - game.girth(e);
      due = Math.max(e.cool - now, gap / species[e.species].speed, 0);
    } else if (e.companion && game.fighting && now - last < 3 && way.speed < 1)
      due = Math.max(0, e.cool - now);
    if (c) way.move = { kind: c.move.kind, end: c.end };
    const fresh = way.move && (c || Math.abs(last - way.move.end) < 0.1),
      special = fresh ? moves[way.move.kind]?.[melee ? 0 : 1] : null,
      healing = e.role === 'healer' && e.cool - e.cast > 2;
    u.act = special ?? (healing ? 'bless' : melee ? 'blow' : undefined);
    // Those who strike the hero have no damage delay, so their stroke lands on the very moment.
    let since = melee ? clock(mesh, last, due, contact[0]) : now - last;
    if (c && melee) since = brace(c, contact[0]);
    return {
      held,
      since: alive && !held ? since : 9,
      moving: alive && !!e.moving && way.speed > 0.25,
      casting: !melee && (!!c || due < (e.job === 1 ? 0.55 : 0.32)),
    };
  }
  // How far along its fall a body is. Party members get up again, so they rise as smoothly as they drop.
  function falling(mesh, e, lying) {
    const u = mesh.userData;
    if (!u.rig) return clamp((lying - (u.way?.owed ?? 0)) / 0.55, 0, 1) || +!!e.down;
    u.sprawl = !u.job && (e.nr ?? 0) % 3 === 1;
    if (lying >= 0) return clamp((lying - u.way.owed) / fallTime, 0, 1);
    const goal = e.down ? 1 : 0;
    if (!u.fall && !goal) return 0;
    const fall = u.fall ?? goal;
    return clamp(fall + Math.sign(goal - fall) * (dt / (goal ? fallTime : 0.8)), 0, 1);
  }

  return {
    begin(t) {
      dt = clamp(t - now, 0, 0.1);
      now = t;
    },
    hero,
    other,
    falling,
  };
}
