import { resonance } from './resonance.js';
import { orchestra } from './orchestra.js';
import { notation } from './notation.js';
import { voices } from './voices.js';
import { foley } from './foley.js';
import { spellsong } from './spellsong.js';
import { wildlife } from './wildlife.js';

// The room where all sound is made, away from the picture: a worker started from the source text of the
// workshops above, so that the game needs no second file and no server. The page asks and gets back finished stretches:
//   { sound, take, urgent }            a short sound           → { sound, take, data }
//   { play: id, piece, lean? }         a piece begins          → { play: id, length, bar, marks }
//   { more: id, seconds }              its next stretch        → { more: id, left, right, over }
//   { stop: id }
// It begins by naming everything it can make: { takes: { name: how many versions there are } }.
function chamber(port, make, patience) {
  let K, players, reader, recipes;
  const concerts = new Map(),
    jobs = [];
  let working = false,
    lean = false;
  function open(rate) {
    K = make.resonance(rate);
    players = make.orchestra(K);
    reader = make.notation({ ...K, isStruck: (desk) => desk in players.struck || desk === 'cymbal' });
    recipes = { ...make.voices(K), ...make.foley(K), ...make.spellsong(K), ...make.wildlife(K) };
    const takes = Object.fromEntries(Object.entries(recipes).map(([name, r]) => [name, r.takes || 1]));
    port.postMessage({ takes });
  }
  function* sound({ sound: name, take }) {
    const recipe = recipes[name];
    if (!recipe) return;
    let seed = take * 7919 + 17;
    for (let i = 0; i < name.length; i++) seed = (seed * 31 + name.charCodeAt(i)) >>> 0;
    const roll = K.chance(seed);
    for (let i = 0; i < 5; i++) roll();
    let data = new Float32Array(Math.ceil((recipe.long + 0.05) * K.rate));
    recipe.make(data, (low, high) => low + (high - low) * roll());
    if (recipe.round) data = K.finish(recipe.round(data), recipe.level, 0);
    else data = K.finish(data, recipe.level);
    port.postMessage({ sound: name, take, data }, [data.buffer]);
    yield;
  }
  function* begin({ play: id, piece }) {
    const score = reader.read(piece);
    concerts.set(id, players.concert({ ...score, lean }));
    port.postMessage({ play: id, length: score.length, bar: score.bar, marks: score.marks });
    yield;
  }
  function* more({ more: id, seconds }) {
    const concert = concerts.get(id);
    if (!concert) return;
    const n = Math.round(seconds * K.rate),
      left = new Float32Array(n),
      right = new Float32Array(n);
    let spent = 0;
    for (let at = 0; at < n; at += 2048) {
      const before = performance.now();
      concert.play(left.subarray(at, at + 2048), right.subarray(at, at + 2048));
      spent += performance.now() - before;
      yield;
    }
    // A slow machine gets smaller desks from the next piece on.
    if (spent > seconds * 400) lean = true;
    port.postMessage({ more: id, left, right, over: concert.over }, [left.buffer, right.buffer]);
    if (concert.over) concerts.delete(id);
  }
  function work() {
    const until = performance.now() + patience;
    do {
      jobs.sort((a, b) => a.rank - b.rank);
      if (jobs[0].steps.next().done) jobs.shift();
    } while (jobs.length && performance.now() < until);
    if (jobs.length) setTimeout(work, 0);
    else working = false;
  }
  port.onmessage = ({ data }) => {
    if (data.rate) return open(data.rate);
    if (data.stop !== undefined) return concerts.delete(data.stop);
    const steps = data.sound ? sound(data) : data.piece ? begin(data) : more(data);
    jobs.push({ steps, rank: data.sound ? (data.urgent ? 0 : 2) : 1 });
    if (working) return;
    working = true;
    setTimeout(work, 0);
  };
}

const workshops = { resonance, orchestra, notation, voices, foley, spellsong, wildlife };
// Opens the chamber and hands every finished stretch to `answer`. Returns the function that asks for more.
export function openChamber(rate, answer) {
  let ask;
  try {
    const make = Object.entries(workshops).map(([name, f]) => name + ':' + f);
    const url = URL.createObjectURL(
      new Blob(['(' + chamber + ')(self,{' + make.join(',') + '},12)'], { type: 'text/javascript' }),
    );
    const worker = new Worker(url);
    worker.onmessage = answer;
    ask = (message) => worker.postMessage(message);
  } catch {
    // Without workers the same work is done here, a few milliseconds at a time. The answer comes a moment later,
    // as it does from a worker, for whoever asks has to have this function in hand first.
    const port = { postMessage: (data) => queueMicrotask(() => answer({ data })) };
    chamber(port, workshops, 3);
    ask = (data) => port.onmessage({ data });
  }
  ask({ rate });
  return ask;
}
