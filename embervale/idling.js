// A creature's quiet hours: asleep, on patrol, or strolling a few steps and standing a while.
import { dist } from './realm.js';
import { species } from './bestiary.js';

export const idling = {
  pass(e, dt) {
    const t = this.time;
    if (t - (e.hurt || 0) > 8) e.hp = e.max;
    // Camp folk turn in after dark. Only the watch stays up.
    if (e.sleeper) e.asleep = e.sleeper === 'always' || this.dark;
    if (e.asleep) return;
    if (e.patrol) return this.march(e, dt);
    if (e.rank === 'boss' || e.rank === 'world') {
      if (dist(e, e.home) > 0.3) this.walk(e, e.home, dt * 1.6);
      return;
    }
    const s = (e.stroll ??= { rest: t + Math.random() * 6, goal: null, by: 0 });
    if (t < s.rest) return;
    if (!s.goal) {
      const a = Math.random() * 6.28,
        r = (0.3 + 0.7 * Math.random()) * (e.pack ? 2.2 : species[e.species].type === 'beast' ? 6 : 4);
      s.goal = { x: e.home.x + Math.sin(a) * r, z: e.home.z + Math.cos(a) * r };
      s.by = t + 8;
      // Nobody strolls into a wall or a tree. Next moment, next idea.
      if (this.solids.near(s.goal.x, s.goal.z).some((q) => dist(q, s.goal) < q.r + 0.4)) return (s.goal = null);
    }
    if (dist(e, s.goal) > 0.25 && t < s.by) return this.walk(e, s.goal, dt * 1.5);
    s.goal = null;
    s.rest = t + 3 + Math.random() * 8;
  },
  // The first of a patrol walks from post to post and back. The others keep a step or two behind.
  march(e, dt) {
    const { path, lead, place } = e.patrol,
      t = this.time;
    e.home = { x: e.x, z: e.z };
    if (lead && lead !== e && this.live(lead) && !lead.evading) {
      const yaw = lead.yaw || 0,
        side = place % 2 ? 1.1 : -1.1,
        back = 1.4 + place * 0.7;
      const spot = {
        x: lead.x - Math.sin(yaw) * back + Math.cos(yaw) * side,
        z: lead.z - Math.cos(yaw) * back - Math.sin(yaw) * side,
      };
      const far = dist(e, spot);
      if (far > (lead.moving ? 0.15 : 0.7)) this.walk(e, spot, dt * Math.min(4, 1.9 + far * 0.6));
      return;
    }
    const m = (e.patrol.march ??= { to: 0, way: 1, rest: 0 });
    if (t < m.rest) return;
    if (dist(e, path[m.to]) > 0.5) return this.walk(e, path[m.to], dt * 1.9);
    if (m.to + m.way < 0 || m.to + m.way >= path.length) {
      m.way *= -1;
      m.rest = t + 4 + Math.random() * 5;
    }
    m.to += m.way;
  },
};
