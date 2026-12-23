// The second page of the chat: every blow, miss, heal and spell of a fight in plain sentences.
const own = (name) => (/s$/.test(name) ? name + '’' : name + '’s');
export function battleLog(g) {
  const lines = [];
  const hero = (u) => u === g.p,
    name = (u) => u?.name || 'Your pet',
    // Who does it, and whose it is: 'You' and 'Your', or 'Boar' and 'Boar’s'.
    does = (u) => (hero(u) ? 'You' : name(u)),
    whose = (u) => (hero(u) ? 'Your' : own(name(u))),
    whom = (u) => (hero(u) ? 'you' : name(u)),
    verb = (u, one, many) => (hero(u) ? many : one);
  function tone(r) {
    if (r.kind === 'heal') return 'mending';
    if (hero(r.to)) return r.kind === 'hit' ? 'harm' : 'spared';
    if (hero(r.from)) return 'mine';
    return r.from === g.pet ? 'pet' : 'others';
  }
  const by = (r) => (r.name ? whose(r.from) + ' ' + r.name : does(r.from));
  const says = {
    hit(r) {
      const extra =
        (r.glance ? ' (glancing)' : '') +
        (r.blocked ? ' (blocked)' : '') +
        (r.absorbed ? ' (' + r.absorbed + ' absorbed)' : '');
      if (r.tick)
        return (
          does(r.to) +
          ' ' +
          verb(r.to, 'suffers ', 'suffer ') +
          r.amount +
          ' damage from ' +
          (r.from ? (hero(r.from) ? 'your' : whose(r.from)) + ' ' : '') +
          (r.name || 'a wound') +
          extra +
          '.'
        );
      const blow = r.crit ? 'crit' : 'hit',
        many = !r.name && hero(r.from);
      return by(r) + ' ' + blow + (many ? ' ' : 's ') + whom(r.to) + ' for ' + r.amount + extra + '.';
    },
    heal: (r) =>
      r.from && r.name
        ? whose(r.from) +
          ' ' +
          r.name +
          ' heals ' +
          whom(r.to) +
          ' for ' +
          r.amount +
          (r.crit ? ' (critical)' : '') +
          '.'
        : does(r.to) + ' ' + verb(r.to, 'recovers ', 'recover ') + r.amount + ' health.',
    miss: (r) => by(r) + (r.name || !hero(r.from) ? ' misses ' : ' miss ') + whom(r.to) + '.',
    dodge: (r) => avoid(r, 'dodges', 'dodge'),
    parry: (r) => avoid(r, 'parries', 'parry'),
    block: (r) => avoid(r, 'blocks', 'block'),
    resist: (r) => avoid(r, 'resists', 'resist'),
    absorb: (r) => avoid(r, 'absorbs', 'absorb'),
    immune: (r) => does(r.to) + verb(r.to, ' is', ' are') + ' immune' + (r.name ? ' to ' + r.name : '') + '.',
    gain: (r) => does(r.to) + verb(r.to, ' is', ' are') + ' affected by ' + r.name + '.',
    fade: (r) => r.name + ' fades from ' + whom(r.to) + '.',
    cast: (r) => does(r.from) + verb(r.from, ' begins', ' begin') + ' to cast ' + r.name + '.',
    interrupt: (r) => whose(r.to) + ' ' + (r.name || 'spell') + ' is interrupted.',
    slay: (r) =>
      does(r.to) + verb(r.to, ' dies.', ' die.') + (r.xp ? ' You gain ' + r.xp + ' experience.' : ''),
  };
  const avoid = (r, one, many) =>
    does(r.to) +
    ' ' +
    verb(r.to, one, many) +
    ' ' +
    (hero(r.from) ? 'your' : whose(r.from)) +
    ' ' +
    (r.name || 'attack') +
    '.';
  return {
    lines,
    blow(r) {
      if (!says[r.kind]) return;
      lines.push({ line: says[r.kind](r), channel: tone(r) });
      if (lines.length > 200) lines.shift();
    },
  };
}
