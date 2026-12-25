// Whatever stands in one place and comes and goes as a whole: villages and camps. It is raised when the eye
// comes near, a piece at a time, and taken down again behind it.
//
//   comers.add(list, { near, far, make, plan })     list: { id, x, z }, make: { *raise(plan), drop(id), update }
//   `tag` in front of the id tells two kinds of work for the same place apart in the queue
//
// `plan(one)` is a promise for what `make.raise` wants to know, or the thing itself.
export function makeComers({ queue }) {
  const kinds = [];
  function add(list, { near, far, make, plan = (one) => one, tag = '' }) {
    kinds.push({ list, near, far, make, plan, tag, here: new Map() });
  }
  function follow({ x, z }) {
    for (const { list, near, far, make, plan, tag, here } of kinds)
      for (const one of list) {
        const away = Math.hypot(one.x - x, one.z - z),
          { id } = one;
        if (away < near && !here.has(id)) {
          const ticket = { done: false };
          here.set(id, ticket);
          Promise.resolve(plan(one)).then((what) => {
            if (what && here.get(id) === ticket) queue.push(2.5, tag + id, raising(make, what, ticket));
            else ticket.done = true;
          }, (error) => {
            console.error(error);
            ticket.done = true;
          });
        } else if (away > far && here.delete(id)) {
          queue.cancel(tag + id);
          make.drop(id);
        }
      }
  }
  // A village that breaks off halfway counts as done as well, or the curtain would wait for it for ever.
  function* raising(make, what, ticket) {
    try {
      yield* make.raise(what);
    } finally {
      ticket.done = true;
    }
  }
  return {
    add,
    follow,
    // Whether everything within so many metres of a place stands.
    stands: ({ x, z }, reach) => kinds.every(({ list, near, here }) =>
      list.every((one) => Math.hypot(one.x - x, one.z - z) > Math.min(near, reach) || here.get(one.id)?.done)),
    update(camera, hero, time) {
      for (const { make } of kinds) make.update(camera, hero, time);
    },
  };
}
