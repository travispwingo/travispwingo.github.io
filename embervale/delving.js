// The way into a dungeon and out again.
import { dungeons, siteOf } from './realm.js';
import { dungeonAt } from './dungeons.js';

const PI = Math.PI;
export const delving = {
  get dungeon() {
    return dungeonAt(this.p.x);
  },
  enter(id) {
    const p = this.p,
      d = dungeons.find((x) => x.id === id);
    if (!d || p.corpse || this.flight) return;
    if (this.fighting) return this.error('You cannot leave a fight.');
    this.clear();
    // A cleared or long abandoned dungeon fills up again.
    const residents = this.entities.filter((e) => e.kind === 'enemy' && e.zone === id);
    const king = residents.filter((e) => e.rank === 'boss').at(-1);
    if (!this.live(king) || this.time - (this.lastDelve || -1e9) > 600)
      for (const e of residents) {
        this.disengage(e);
        e.until = e.summoned ? 1e9 : 0;
        e.drops = null;
        e.x = e.home.x;
        e.z = e.home.z;
      }
    this.lastDelve = this.time;
    p.riding = false;
    // Well inside, with the way out behind the camera and the first hall ahead.
    p.x = d.x;
    p.z = d.z - 3;
    this.yaw = 0;
    this.playerYaw = PI;
    this.gather();
    this.sound('portal');
    this.log(d.lore, 'yell');
    this.save();
  },
  leave() {
    const p = this.p,
      d = this.dungeon;
    if (!d) return;
    if (this.fighting && !p.corpse) return this.error('You cannot leave a fight.');
    const s = siteOf(d.zone, 'portal');
    this.lastDelve = this.time;
    this.clear();
    p.x = s.x;
    p.z = s.z + 6;
    this.yaw = PI;
    this.playerYaw = 0;
    this.gather();
    this.sound('portal');
    this.save();
  },
};
