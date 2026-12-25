// Errands: small human situations of one or two steps, written by hand and dealt by story/offers.js to a village
// where they fit. How they are read:
//
//   id        a word for ever: it stands in the saves
//   move      how it opens, one of eight ways. No two in one village open alike
//   troubles  what is wrong in the lands it suits best       only    told nowhere else
//   lands     kinds of land it needs (none: all)
//   cast      a is the one who asks. voice: the tempers that could say it. roles, woman: who else fits only.
//             b, c: tie (what b is to a), next (lives in the next village), or anybody
//   places    letters and what they have to be: cellar, board, shrine, post, inn, square, house, edge (the last
//             gardens), road, field, wood, meadow, shore, view, camp, or { in, far: [metres, metres] }
//   foe       { who, at }: a kind of foe that lives there      beast   { name, who, at }: one with a name
//   steps     do: one of the twelve kinds. by, to: who gives it and who hears of it (a if nothing is said; null: it
//             begins or ends on the spot). at: where. look, thing, verb: what is used there
//   mark      [look, place]: what it leaves behind for good     later   what is said to the hero afterwards
//
// {a} is a name, {a.he} {a.his} {b.sibling} a word that fits the person, {wood} a place as people call it, {n} the
// number in words and {count} in digits. Nobody says he or she of somebody whom the village has not dealt yet.
export const errands = [
  // ——— Mending ———
  {
    id: 'three-gaps', move: 'name', cast: { a: { voice: ['dry', 'plain', 'gruff'] } }, places: { edge: 'edge' },
    name: 'Three gaps and a goat', mark: ['fence', 'edge'],
    later: 'The goat has started on the gate. She is methodical, I will say that for her.',
    steps: [{
      do: 'mend', at: 'edge', need: 3, look: 'gap', then: 'fence', thing: 'Broken fence', short: 'gaps mended',
      apart: 4, task: 'Mend the 3 gaps in the fence by {edge}.',
      brief: `Three gaps in the fence, and one goat who knows about all three. The boards are lying there. I cannot go near them,
        for she watches where I walk.`,
      thanks: 'She has walked the whole length of it twice. I have never seen a goat so disappointed.',
    }],
  },
  {
    id: 'lying-sign', move: 'complaint', troubles: ['missing', 'feud'],
    cast: { a: { voice: ['grand', 'dry', 'anxious'] } }, places: { road: 'road' },
    name: 'The sign that lies', mark: ['signpost', 'road'],
    later: 'A man came through today who had meant to come here. That has not happened since autumn.',
    steps: [{
      do: 'mend', at: 'road', need: 1, look: 'fallenSign', then: 'signpost', thing: 'Fallen signpost', verb: 'Set up',
      short: 'sign set up', task: 'Set up the fallen signpost {road}.',
      brief: `The wind has turned our signpost round. For a week it has sent people very politely into a bog. One
        of them came back to thank me, and I think that he meant it badly.`,
      thanks: 'Straight? You are sure? Then the bog will have to find its own company.',
    }],
  },
  {
    id: 'wall-between', move: 'refusal', troubles: ['feud'], cast: { a: { voice: ['gruff', 'plain'] }, b: { tie: true } },
    places: { field: { in: 'field', far: [80, 420] } }, name: 'The wall between us', mark: ['stonewall', 'field'],
    later: 'There was a cabbage on my side of the wall this morning. I have put a jar on the other.',
    steps: [{
      do: 'mend', at: 'field', need: 4, look: 'rubble', then: 'stonewall', thing: 'Fallen stones', short: 'stones set',
      apart: 3, task: 'Rebuild the wall {field} in {count} places.',
      brief: `I will not mend that wall. If I mend it, {b} will say that I began. If {b} mends it, I will say so. Four
        places are down, and you are not from here.`,
      thanks: `So it stands, and neither of us began it. {b} nodded at it this morning. It was the wall, not me, but
        still.`,
    }],
  },
  {
    id: 'whistling-shutters', move: 'complaint', troubles: ['cold', 'shadow'],
    cast: { a: { voice: ['anxious', 'gentle'] }, b: {} }, places: { house: { in: 'house', of: 'b' } },
    name: 'The window that whistles',
    later: '{b} hums the tune now, when it is quiet. I have not had the heart to say where it is from.',
    steps: [{
      do: 'mend', at: 'house', need: 2, look: 'shutter', then: 'shutterWhole', thing: 'Loose shutter',
      short: 'shutters fixed', task: 'Fix the 2 loose shutters at {house}.',
      brief: `Two shutters are loose at the house of {b}, and when the wind stands right they whistle. It is always the same
        tune. It was {b.his} mother’s, and {b.he} sits up with it.`,
      thanks: `Quiet, at last. {b} slept until noon. Then {b.he} opened one of them again, a finger wide, and I pretended
        that I had not seen.`,
    }],
  },
  {
    id: 'cairns', move: 'number', troubles: ['cold', 'missing', 'shadow'],
    lands: ['frost', 'cloudsteps', 'larkmoor', 'wolfpine', 'mistfen'],
    cast: { a: { voice: ['plain', 'gruff'] } }, places: { road: { in: 'road', far: [150, 700] } },
    name: 'One stone on another', mark: ['cairn', 'road'],
    later: 'Two came down in the white last night. They said they went from stone to stone, like beads.',
    steps: [{
      do: 'mend', at: 'road', need: 4, look: 'cairnDown', then: 'cairn', thing: 'Fallen cairn', verb: 'Build up',
      apart: 9, short: 'cairns standing', task: 'Build up the 4 fallen cairns {road}.',
      brief: `When the white comes down you cannot see your hand. You walk from cairn to cairn. There were twelve on that
        stretch, and I can count eight. The other four are where people stop.`,
      thanks: 'Twelve. Good. I will sleep on the stormy nights, then, and leave worrying to the calm ones.',
    }],
  },
  // ——— Tending ———
  {
    id: 'water-the-beans', move: 'confession', troubles: ['hunger', 'sickness', 'fire'],
    cast: { a: { voice: ['anxious', 'gentle'] }, b: { tie: true } }, places: { edge: 'edge' }, name: 'I said I would water them',
    mark: ['beans', 'edge'],
    later: '{b} says that my hands must be good for beans. I said they must be. I am a terrible person.',
    steps: [{
      do: 'tend', at: 'edge', need: 4, look: 'dryBed', then: 'beans', thing: 'Dry bean bed', verb: 'Water', apart: 2.6,
      short: 'beds watered', task: 'Water the 4 bean beds by {edge}.',
      brief: `{b} went away for six days and I said I would water the beans. This is the sixth day. I have only just
        remembered the beans. Four beds, and {b.he} will be back for supper.`,
      thanks: `They are standing up! Not proudly, but they are standing. Come in by the back, please, and wipe your
        hands.`,
    }],
  },
  {
    id: 'names-in-moss', move: 'name', troubles: ['unquiet', 'missing'],
    cast: { a: { voice: ['gentle', 'plain'], roles: ['Gravedigger', 'Bell ringer', 'Warden', 'Healer', 'Innkeeper', 'Reeve',
      'Schoolmaster', 'Schoolmistress', 'Storekeeper'] } },
    places: { shrine: 'shrine' }, name: 'Names under the moss', mark: ['graveClean', 'shrine'],
    later: 'Somebody has put a candle at the third stone. It was not me, and I asked everyone.',
    steps: [{
      do: 'tend', at: 'shrine', need: 3, look: 'graveMoss', then: 'graveClean', thing: 'Mossy stone', verb: 'Clean',
      apart: 3, short: 'stones read', task: 'Clean the 3 mossy stones at {shrine}, and read them.',
      says: ['Under the moss: Joan, who kept bees.', 'Under the moss: Two brothers. They are not named, only counted.',
        'Under the moss: Here lies a stranger. We were kind to him, too late.'],
      brief: `Nobody has read those three stones since before the moss. I would like to know whom I greet every morning.
        A wet cloth will do, and a little patience.`,
      thanks: `Joan, and the brothers, and one we were late for. Good morning, then. It is better when you know whom you
        mean.`,
    }],
  },
  {
    id: 'coughing-sheep', move: 'number', troubles: ['sickness', 'beasts', 'hunger'],
    lands: ['hearthvale', 'larkmoor', 'cloudsteps', 'wolfpine', 'tawnyreach', 'blossom'],
    cast: { a: { voice: ['dry', 'anxious', 'gentle'] } }, places: { meadow: { in: 'meadow', far: [70, 320] } },
    name: 'Four that cough',
    later: 'They follow me now. All four. I went to the privy this morning and had an audience.',
    steps: [{
      do: 'tend', at: 'meadow', need: 4, look: 'sheep', thing: 'Coughing sheep', verb: 'Dose', apart: 5,
      short: 'sheep dosed', task: 'Dose the 4 coughing sheep {meadow}.',
      brief: `Four of my sheep have a cough. The other thirty have caught it as well, but only because they think it is the
        thing to do. Dose the four, and the rest will lose interest.`,
      thanks: 'Not a sound out there. I had got used to it, you know. It was like living beside a theatre.',
    }],
  },
  {
    id: 'the-good-horse', move: 'confession', troubles: ['hunger', 'fire', 'raiders'],
    cast: { a: { voice: ['gruff', 'plain'] } }, places: { meadow: { in: 'field', far: [70, 300] } },
    name: 'The good horse', mark: ['horseGrave', 'meadow'],
    later: 'There is grass on it already. She was always quick.',
    steps: [{
      do: 'tend', at: 'meadow', need: 3, look: 'stonePile', then: 'laidStone', thing: 'Field stone', verb: 'Lay',
      apart: 2, short: 'stones laid', task: 'Lay the last 3 stones on the mare’s grave {meadow}.',
      brief: `She pulled my plough for nineteen years. I dug the hole myself. I put on all the stones but three, and then I
        came in to wash my hands, and I have been washing them since Monday.`,
      thanks: 'Right. Then that is done. I will go and see what the other one wants. He is no good, but he is trying.',
    }],
  },
  {
    id: 'clean-buckets', move: 'complaint', troubles: ['sickness'], only: ['sickness'],
    cast: { a: { voice: ['grand', 'anxious', 'gruff'] } }, places: { square: 'square' }, name: 'Ash and hot water',
    later: 'They scrub them without being told now. I shall miss telling them.',
    steps: [{
      do: 'tend', at: 'square', need: 4, look: 'pail', then: 'pailClean', thing: 'Foul bucket', verb: 'Scrub', apart: 2.2,
      short: 'buckets scrubbed', task: 'Scrub the 4 foul buckets in {square}.',
      brief: `Everybody here boils the water and nobody washes the bucket. I have explained it four times, once with a
        drawing. Take the ash and the hot water, and do it where they can all see you.`,
      thanks: `They watched you as if you were a play. Then the baker’s boy went home and washed his own. That is one! I
        have written him down.`,
    }],
  },
  // ——— Lighting ———
  {
    id: 'empty-house', move: 'object', troubles: ['missing', 'shadow'],
    cast: { a: { voice: ['gentle', 'dry'] }, b: { tie: true } }, places: { house: 'house' }, name: 'A lamp in the window',
    mark: ['windowLamp', 'house'],
    later: 'Two people have asked me who moved in. I said that nobody had, yet.',
    steps: [{
      do: 'light', at: 'house', need: 1, look: 'darkLamp', then: 'windowLamp', thing: 'Cold lamp', short: 'lamp lit',
      task: 'Light the lamp at {house}.',
      brief: `That house has been empty for two winters. People walk round it now, on the far side of the road. It only
        needs a lamp. My {b.tie} thinks that I am wasting oil, so here is the oil, and you never got it from me.`,
      thanks: `There. {b} walked straight past it this evening, on the near side, and told me all about the waste of it.`,
    }],
  },
  {
    id: 'four-lanterns', move: 'number', troubles: ['shadow', 'missing', 'raiders'],
    cast: { a: { voice: ['plain', 'anxious', 'gruff', 'gentle'] } }, places: { road: 'road' }, name: 'Oil for three',
    mark: ['roadLamp', 'road'], later: 'Somebody has filled my lamp for me. I had only gone out for bread.',
    steps: [{
      do: 'light', at: 'road', need: 4, look: 'roadLampOut', then: 'roadLamp', thing: 'Cold road lamp', apart: 8,
      short: 'lamps lit', task: 'Light the 4 cold lamps {road}.',
      brief: `Four lamps stand {road}, and this week I had oil for three. I stood there with the can and tried to say which of
        them matters least. Then I went home and emptied my own. Now light all four.`,
      thanks: 'All four. My kitchen is as black as a boot. I sat in it and looked out of the window, and it was very fine.',
    }],
  },
  {
    id: 'one-candle-each', move: 'number', troubles: ['missing', 'unquiet', 'raiders'],
    cast: { a: { voice: ['gentle', 'plain', 'anxious'] } }, places: { shrine: 'shrine' }, name: 'One for each of them',
    later: 'Five candles, and only four last night. One walked in at noon and asked what everybody was staring at.',
    steps: [{
      do: 'light', at: 'shrine', need: 5, look: 'candleOut', then: 'candleLit', thing: 'Cold candle', apart: 1.4,
      short: 'candles lit', task: 'Light 5 candles at {shrine}, one for each who is out.',
      brief: `Five are out on the roads tonight. We put up a candle for each, and whoever comes home blows out the one that
        is his. My hands are not steady this week. Would you?`,
      thanks: 'Five lights. It does not bring anybody home, I know that. It only makes it worth looking up.',
    }],
  },
  {
    id: 'frost-pots', move: 'question', troubles: ['cold', 'hunger'],
    lands: ['hearthvale', 'amberwood', 'blossom', 'wolfpine', 'cloudsteps', 'frost', 'larkmoor'],
    cast: { a: { voice: ['anxious', 'grand', 'plain'] } }, places: { edge: 'edge' }, name: 'A fire for the plum trees',
    later: 'There is one blossom. ONE. I have sat with it all morning, so that it does not feel alone.',
    steps: [{
      do: 'light', at: 'edge', need: 3, look: 'firePotOut', then: 'firePot', thing: 'Cold fire pot', apart: 4.5,
      short: 'pots burning', task: 'Light the 3 fire pots under the plum trees by {edge}.',
      brief: `Have you ever tried to keep a plum tree warm? You cannot put a coat on it. I tried a coat. Three pots of coals
        will do it, if somebody lights them all at once and I am only one person.`,
      thanks: 'Smoke in the branches, and not a leaf black. Whatever anybody says about the coat, forget it.',
    }],
  },
  // ——— Gathering ———
  {
    id: 'wrong-grave', move: 'confession', troubles: ['unquiet', 'missing'],
    cast: { a: { voice: ['dry', 'gentle', 'plain'] } }, places: { wood: { in: 'field', far: [80, 420] }, shrine: 'shrine' },
    name: 'Flowers for the wrong grave',
    later: 'I went by with two bunches today. One for my aunt, and one for whoever has had mine for fifteen years.',
    steps: [
      {
        do: 'gather', at: 'wood', need: 5, look: 'herb', thing: '{herb}', short: 'flowers picked',
        task: 'Pick 5 {herb} flowers {wood}.',
        brief: `Fifteen years I have put flowers on my aunt’s grave. This spring I read the stone. It is not my aunt. I do
          not know who it is. Fetch me five {herb} flowers, will you? I have some catching up to do.`,
        thanks: 'Lovely. She liked the pale ones. Or he did. Somebody has had a very good time of it, anyway.',
      },
      {
        do: 'tend', at: 'shrine', need: 2, look: 'graveBare', then: 'graveFlowers', thing: 'Bare grave', verb: 'Lay flowers',
        apart: 3, short: 'graves', name: 'Fifteen years late', task: 'Lay flowers on both graves at {shrine}.',
        brief: `Put them on both, please. My aunt is the small stone behind the big one. You will know it because nobody
          has been there. I will come along as soon as I have thought of what to say.`,
        thanks: 'I went, after you. I told her about the mistake. I do believe she would have laughed until she had to sit.',
      },
    ],
  },
  {
    id: 'soup', move: 'name', troubles: ['sickness', 'cold'],
    cast: { a: { voice: ['dry', 'gruff', 'gentle'] }, b: { tie: ['spouse', 'sibling', 'cousin'] } },
    places: { wood: { in: 'field', far: [80, 420] } }, name: 'Soup for somebody who is well',
    later: '{b} brought the pot back. It was clean. In our family that is a speech.',
    steps: [
      {
        do: 'gather', at: 'wood', need: 4, look: 'herb', thing: '{herb}', short: 'plants gathered',
        task: 'Gather 4 {herb} plants {wood}.',
        brief: `My {b.tie} says that {b.he} is perfectly well. {B.he} said so lying down, with a hat on. Four {herb} plants, and I
          can make a soup that does not argue.`,
        thanks: 'That will do it. Mind your face over the pot. It clears the head, and sometimes the eyebrows.',
      },
      {
        do: 'deliver', to: 'b', name: 'It is only soup', short: 'soup brought', task: 'Bring the soup to {b.full} in {town}.',
        brief: `Take it to {b} while it is hot. If {b.he} asks, it was left over. If {b.he} asks again, I made too much. Do not
          say that anybody is worried. We do not do that here.`,
        thanks: `Left over, was it? With my own name scratched into the lid. Sit down, then, and hold this spoon, and do not
          tell a soul that I ate it all.`,
      },
    ],
  },
  {
    id: 'first-tonic', move: 'confession', troubles: ['sickness', 'hunger'],
    cast: { a: { voice: ['gentle', 'anxious', 'dry'], roles: ['Herbalist', 'Healer', 'Midwife', 'Tea grower', 'Beekeeper'] } },
    places: { wood: { in: 'field', far: [80, 480] } }, name: 'Somebody else’s first tonic',
    later: 'She sold a bottle to the smith. He has asked for another. I have gone behind the shed to be proud.',
    steps: [{
      do: 'gather', at: 'wood', need: 6, look: 'herb', thing: '{herb}', short: 'plants gathered',
      task: 'Gather 6 {herb} plants {wood}.',
      brief: `The girl who helps me is ready to mix a tonic by herself. I am the one who is not ready. Six {herb} plants,
        fresh ones. Then I shall go for a very long walk, so that I cannot say anything.`,
      thanks: 'I came back too early and she sent me out again. It is the right colour. I looked through the keyhole.',
    }],
  },
  {
    id: 'flowers-for-bees', move: 'question', troubles: ['beasts', 'hunger', 'cold'],
    lands: ['hearthvale', 'larkmoor', 'blossom', 'oldwood', 'amberwood', 'tawnyreach', 'cloudsteps'],
    cast: { a: { voice: ['gentle', 'grand', 'anxious'] } }, places: { wood: { in: 'field', far: [80, 480] }, edge: 'edge' },
    name: 'An invitation', mark: ['hives', 'edge'],
    later: 'They are back. One of them stung me on the nose. I have not been so happy since the wedding.',
    steps: [
      {
        do: 'gather', at: 'wood', need: 5, look: 'herb', thing: '{herb}', short: 'flowers picked',
        task: 'Pick 5 {herb} flowers {wood}.',
        brief: `What do you send to somebody who has moved out without a word? My bees went on Thursday. I have thought about
          it, and I have decided on flowers. Five {herb}, the ones they used to fly so far for.`,
        thanks: 'Smell that. If I were a bee, I would forgive me.',
      },
      {
        do: 'tend', at: 'edge', need: 2, look: 'hiveEmpty', then: 'hives', thing: 'Empty hive', verb: 'Dress', apart: 3.4,
        short: 'hives dressed', name: 'The front door of a hive', task: 'Dress the 2 empty hives by {edge}.',
        brief: `Round the door of each hive, not on top. They are particular about doors. And say something friendly. It
          does not matter what. They go by the tone.`,
        thanks: 'I have put a chair out there. I shall sit with my back to them, so that nobody feels watched.',
      },
    ],
  },
  // ——— Carrying ———
  {
    id: 'twelve-slates', move: 'refusal', troubles: ['feud', 'cold'],
    cast: { a: { voice: ['gruff', 'dry', 'plain'] }, b: { tie: 'sibling' } }, name: 'Found on the road',
    later: '{b} has used them. {B.he} has used them badly. It is the best week I have had in years.',
    steps: [{
      do: 'deliver', to: 'b', short: 'slates brought', task: 'Bring 12 slates to {b.full} in {town}.',
      brief: `My {b.sibling}’s roof leaks. We do not speak, so I cannot have noticed. Here are twelve slates. You found
        them on the road, if anybody should ask, and you have never seen me before.`,
      thanks: `On the road. Twelve of them, all the same size, tied up with my {a.sibling}’s knot. Well. I had better use them,
        then, before {a.he} loses any more.`,
    }],
  },
  {
    id: 'unsent-letter', move: 'object', troubles: ['feud', 'missing'],
    cast: { a: { voice: ['gentle', 'dry', 'plain'] }, b: { next: true } }, name: 'The drawer is full',
    later: 'A letter came from {b.town}. I have put it in the drawer. I will read it when I am braver. Tomorrow, say.',
    steps: [{
      do: 'deliver', to: 'b', short: 'letter brought', task: 'Bring the letter to {b.full} in {b.town}.',
      brief: `I have written this letter every spring and put it in the drawer. Now the drawer will not shut. It goes to {b} in
        {b.town}. You need not wait for an answer. I would rather you did not.`,
      thanks: `From {a.full}? I know that hand. I thought {a.he} had... never mind what I thought. Would you look at the door for
        a minute, please? There is dust in here.`,
    }],
  },
  {
    id: 'hammer-on-loan', move: 'object', cast: { a: { voice: ['anxious', 'dry', 'gentle'] }, b: { next: true, voice: ['gruff',
      'dry', 'plain', 'grand'] } }, name: 'Lent for an afternoon',
    later: 'It is a strange thing to have nobody’s hammer on the wall. I keep reaching for it.',
    steps: [{
      do: 'deliver', to: 'b', short: 'hammer returned', task: 'Take the hammer back to {b.full} in {b.town}.',
      brief: `I borrowed this hammer from {b} in {b.town}. For an afternoon. That was the year they built the bridge. I have
        meant to take it back ever since, and each year it has grown heavier.`,
      thanks: `Ha! My hammer. I bought another one the same week. I only wanted to see how long it would take. Tell {a} nothing.
        I will walk over and be terrible about it in person.`,
    }],
  },
  {
    id: 'seed-for-them', move: 'refusal', troubles: ['hunger', 'fire', 'cold'],
    cast: { a: { voice: ['plain', 'gruff', 'gentle'] }, b: { next: true } }, name: 'Two sacks of seed',
    later: 'They have sown it. {b} sent word that the crows of {b.town} send me their regards.',
    steps: [{
      do: 'deliver', to: 'b', short: 'seed brought', task: 'Bring the seed corn to {b.full} in {b.town}.',
      brief: `We have no bread to spare for {b.town}. I had to say that to {b}, and I have not slept well on it. But I
        counted again. This is seed, not bread, so I did not lie. Go before I count once more.`,
      thanks: `Seed. {a} told me no to my face, and I called {a.him} a thing that I shall have to walk over and take back. There is
        a field behind the last house that has been waiting for this.`,
    }],
  },
  {
    id: 'watchmans-loaf', move: 'name', troubles: ['raiders', 'shadow', 'beasts', 'missing'],
    cast: { a: { voice: ['gentle', 'anxious', 'gruff'] }, b: { roles: ['Warden', 'Watchman', 'Watchwoman', 'Flight trainer',
      'Stable master'] } }, name: 'Bread for the one who stays up',
    later: '{b} says there was too much salt in it. {B.he} also says there was not enough of it.',
    steps: [{
      do: 'deliver', to: 'b', short: 'loaf brought', task: 'Bring the warm loaf to {b.full} in {town}.',
      brief: `{b} has not sat down to a meal since this began. {B.he} says that somebody has to look. Then somebody has to eat as
        well. Take {b.him} this loaf, and stand there until it is gone. That is the important part.`,
      thanks: `You are going to stand there, are you? {a} sent you. All right. I am eating. Look, this is me, eating. Would you
        keep an eye on that corner while I do it?`,
    }],
  },
  {
    id: 'a-better-apology', move: 'confession', troubles: ['feud'],
    cast: { a: { voice: ['anxious', 'grand', 'dry'] }, b: { tie: true } }, name: 'The third try',
    later: '{b} is speaking to me again. Mostly about the first two apologies.',
    steps: [{
      do: 'deliver', to: 'b', short: 'apology made', task: 'Bring the apology to {b.full} in {town}.',
      brief: `I have said something to {b} that was true, and I have been sorry for it ever since. I tried to apologise twice.
        The first time I explained it. The second time I gave examples. This one is a cheese.`,
      thanks: `Another one? The last apology had examples in it. ...It is a cheese. Oh. Well, there is nothing in a cheese that
        I can argue with. Tell {a} that I am thinking about it. With bread.`,
    }],
  },
  // ——— Looking from a height, or along a road ———
  {
    id: 'the-bend', move: 'confession', cast: { a: { voice: ['plain', 'gentle', 'dry'] } },
    places: { road: { in: 'road', far: [160, 620] } }, name: 'As far as the bend',
    later: 'I went. On Sunday, as I said I would. It has a very good tree that you did not mention.',
    steps: [{
      do: 'scout', at: 'road', short: 'seen the bend', task: 'Walk out to the bend {road}.',
      brief: `It is only a bend. {Road}, where the ground turns away. I have not
        been past it since the bad winter.
        Would you go and see that it is still there?`,
      thanks: 'Still there. Well. Then perhaps I will walk out on Sunday and tell it so myself.',
    }],
  },
  {
    id: 'count-the-smokes', move: 'number', troubles: ['raiders', 'fire'],
    cast: { a: { voice: ['gruff', 'plain', 'dry'] } }, places: { view: 'view' }, name: 'One smoke, two smokes',
    later: 'The third smoke was the brother after all. He has bought himself a second oven, and told nobody.',
    steps: [{
      do: 'scout', at: 'view', short: 'smokes counted', task: 'Count the smokes from {view}.',
      brief: `From {view} you can see every chimney in {land}. One smoke in the hills is the charcoal burner. Two is his
        brother. Three is somebody I do not know. Go up and count.`,
      thanks: 'Three. And you are sure that you did not count the brother twice? No. Then I will have the gate oiled tonight.',
    }],
  },
  {
    id: 'from-memory', move: 'boast', cast: { a: { voice: ['grand', 'anxious'] } }, places: { view: 'view' },
    name: 'Painted from memory',
    later: 'I have put in the tree. It is the only good thing in the picture, and everybody says so.',
    steps: [{
      do: 'scout', at: 'view', short: 'view seen', task: 'Look at {land} from {view}.',
      brief: `My picture of {land} hangs in twenty houses. I painted it from memory, as the great ones do. Now a child
        tells me that there is a tree in the middle of it. Go up to {view} and look, and come back without a tree.`,
      thanks: 'A large tree. In the middle. For how long? ...I see. Older than I am. Bring me the green. No, the other green.',
    }],
  },
  {
    id: 'up-there', move: 'name', troubles: ['feud', 'missing', 'beasts'],
    cast: { a: { voice: ['anxious', 'gentle', 'plain'] } }, places: { view: 'view' }, name: 'Not worried in the least',
    extras: { p: { name: 'Wendel', garb: 'Farmer', at: 'view', sits: true,
      hums: ['I can see our roof from here. That is not why I came.',
        'It is windier than I said it was.'] } },
    later: 'Wendel came down, and we said nothing about it. He had two helpings. That was the apology.',
    steps: [
      {
        do: 'scout', at: 'view', to: 'p', short: 'looked for', task: 'Look for Wendel at {view}.',
        brief: `My nephew and I had words. He always goes up to {view} when we have words, and sits there until I am sorry. I
          was sorry by noon. It is late now, and I am not worried in the least. Would you look?`,
        thanks: `Did {a} say sorry, or did {a.he} say that {a.he} was sorry by noon? By noon. I thought so. I have been sorry since
          ten. It is not the same.`,
      },
      {
        do: 'deliver', by: 'p', to: 'a', name: 'Say that I was reading', short: 'told', task: 'Tell {a.full} in {town} that Wendel is coming.',
        brief: `Tell {a.him} that I am coming down. Tell {a.him} slowly, so that we get there at about the same time. And say that I
          was reading. I was not reading. It is far too windy up here.`,
        thanks: `Reading. Up there, in that wind. Is he eating enough? No, you would not know. Thank you. I will put a plate out,
          and be in the next room when he finds it.`,
      },
    ],
  },
  {
    id: 'what-the-camp-eats', move: 'question', troubles: ['raiders', 'hunger'],
    cast: { a: { voice: ['plain', 'dry', 'gruff'], roles: ['Warden', 'Watchman', 'Watchwoman', 'Reeve', 'Carter', 'Drover',
      'Stable master', 'Innkeeper'] } }, places: { road: { in: 'road', far: [160, 700] } }, name: 'What they left behind',
    later: 'I had a pot of soup carried out to the road. The pot came back washed. I do not know what to do with that.',
    steps: [
      {
        do: 'search', at: 'road', to: null, need: 3, look: ['campAsh', 'bootsOld', 'crateOpen'], short: 'things looked at',
        thing: ['Cold ashes', 'Old boots', 'Open crate'], verb: 'Look at', apart: 3.4,
        says: ['Turnip peel in the ashes. They have peeled it twice.', 'The soles are gone. Somebody has cut new ones from a drum.',
          'One loaf, cut into seven pieces. Six are gone, and the seventh is wrapped up.'],
        task: 'Look through the camp that was left {road}.',
        brief: `Do thieves sweep? Somebody slept {road} last night and swept up after himself. I want to know who we are
          dealing with before I shout at him. There is not much left. Look at what there is.`,
        thanks: `One loaf for seven people, and one of them did not come back for his piece. They have wrapped it in a clean
          cloth and put a stone on it, so that no bird gets it.`,
      },
      {
        do: 'hear', by: null, to: 'a', name: 'The seventh piece', short: 'told', task: 'Tell {a.full} in {town} what you saw.',
        thanks: `Seven people, one loaf, and they swept. I came here ready to be angry. Now I have a clean anger and nothing to
          put it on. Sit down. I need to think about soup.`,
      },
    ],
  },
  // ——— Searching ———
  {
    id: 'thrown-ring', move: 'object', troubles: ['feud'], cast: { a: { voice: ['gentle', 'dry', 'anxious'] }, b: { tie: true } },
    places: { field: { in: 'field', far: [80, 380] } }, name: 'The ring that was thrown',
    steps: [
      {
        do: 'search', at: 'field', to: 'a', need: 4, look: 'tuft', thing: 'Tall tuft', apart: 5, short: 'places searched',
        says: ['Grass, and a snail that would rather be left alone.', 'A button. It is a good button, but it is a button.',
          'A hole. Something looks at you from inside, and you look away first.', 'A ring, with a blade of grass grown through it.'],
        task: 'Search the 4 tall tufts {field} for a ring.',
        brief: `There is a ring of mine {field}. I lost it. When I say lost, I mean that I threw it, and I threw it well. That was in spring. I
          am not taking anything back. I would only like to know where it is.`,
        thanks: 'Through the middle of it? The grass has grown through the middle? Do not take it off. Give it here as it is.',
      },
      {
        do: 'judge', by: null, to: 'a', name: 'What to do with a ring', short: 'answered',
        task: 'Tell {a.full} in {town} what you would do.',
        ask: `Now I have it in my hand, and I have thrown it once already. I could send it back. I could keep it. You found it.
          What would you do?`,
        answers: [
          { say: 'Keep it. It is yours.', cost: 'Someone will ask, one day.',
            later: 'I have it on a string, in the kitchen. When the light is right it throws a spot on the wall.', end: `Mine. Yes. It was the other half that I threw,
            not this one. I shall put it on a string, where it can see what is for supper.` },
          { say: 'Send it back.', cost: 'Then it is over.',
            later: 'It came back to me, by the carter. There is a second blade of grass in it now. I am still working out what that means.', end: `Then it is over, and somebody will have to say so, and it seems to be
            me. Very well. I will send it with the grass still in it. That ought to be answer enough.` },
        ],
      },
    ],
  },
  {
    id: 'mondays-cart', move: 'number', troubles: ['raiders', 'missing', 'beasts'],
    cast: { a: { voice: ['anxious', 'plain', 'dry'] } }, places: { road: { in: 'road', far: [200, 740] } }, name: 'Monday’s cart',
    later: 'The carter walked in this morning with a mule and a long story. The mule had the better part in it.',
    steps: [{
      do: 'search', at: 'road', need: 3, look: ['cartWreck', 'crateOpen', 'sackLost'], short: 'searched',
      thing: ['Broken cart', 'Burst crate', 'Lost sack'], apart: 4.6, task: 'Search the cart that never came, {road}.',
      says: ['The axle broke. Nobody broke it. That is something.', 'Empty, but packed out neatly, a layer at a time.',
        'Under the sack is a note: GONE FOR A WHEEL. MULE WITH ME. BACK THURSDAY. PLEASE DO NOT TOUCH THE EGGS.'],
      brief: `On Monday the cart from {road.to} should have been here. It is Wednesday, and I have been out to look at the road
        thirty times. I have to stop. Look at it for me, a good way out, and tell me what you find.`,
      thanks: 'Back on Thursday! That is tomorrow. Then I only have to look at the road until tomorrow. Were the eggs all right?',
    }],
  },
  {
    id: 'coin-with-a-hole', move: 'object', troubles: ['hunger', 'fire', 'sickness'],
    cast: { a: { voice: ['dry', 'grand', 'plain'] }, b: {} }, places: { square: 'square' }, name: 'A coin with a hole in it',
    later: 'I have a hole in a coin, and {b} has a coin in a hole. We have agreed to call it even.',
    steps: [{
      do: 'search', at: 'square', need: 3, look: ['crackStone', 'pail', 'sackLost'], short: 'places searched', apart: 2.6,
      thing: ['Loose stone', 'Old bucket', 'Empty sack'], verb: 'Look under', task: 'Look for a lucky coin in {square}.',
      says: ['Ants. They have done very well for themselves.', 'A second bucket, inside the first. Nobody will believe this.',
        'Here it is: one copper, with a hole where the king’s nose should be.'],
      brief: `I carried a coin with a hole in it for thirty years. It never brought me any luck, but nothing fell on me either.
        On Tuesday I lost it here in the square. On Wednesday a shutter fell on me. Draw your own conclusions.`,
      thanks: 'That is the one. You can see the sky through his nose. I shall sleep under a roof again tonight.',
    }],
  },
  {
    id: 'whose-boots', move: 'object', troubles: ['missing', 'shadow'],
    cast: { a: { voice: ['plain', 'gentle', 'gruff'] } }, places: { wood: { in: 'field', far: [120, 520] } },
    name: 'Boots, side by side',
    later: 'She came by for her boots. She said thank you, and that they had been killing her for years.',
    steps: [
      {
        do: 'search', at: 'wood', to: null, need: 3, look: ['bootsOld', 'coatHung', 'letterStone'], short: 'signs found', apart: 5,
        thing: ['Pair of boots', 'Coat on a branch', 'Folded paper'], verb: 'Look at',
        says: ['Good boots. They were not dropped. They stand side by side, as if beside a bed.', 'The pockets are empty, and turned out neatly.',
          'It is not a letter. It is a list, and every line of it is crossed out.'],
        task: 'Look at what stands {wood}.',
        brief: `Somebody has left a pair of boots {wood}. Good ones, side by side. I have not touched them. I walked back
          rather quickly. You look like a person who walks back slowly. Would you see what else is there?`,
        thanks: `The list says: rent, the roof, his mother, the goose, Friday. All of it crossed out with one long line. At the
          bottom, in the same hand and much larger, it says: THE SEA.`,
      },
      {
        do: 'hear', by: null, to: 'a', name: 'Every line crossed out', short: 'told', task: 'Tell {a.full} in {town} what you found.',
        thanks: `The sea. Without her boots. I know whose they are, then. She did not get lost, she got out. I will oil them, and
          put them by my door, and I will not say a word to his mother.`,
      },
    ],
  },
  {
    id: 'the-wrong-almanac', move: 'complaint', troubles: ['hunger', 'cold', 'shadow'],
    cast: { a: { voice: ['grand', 'anxious', 'dry'], roles: ['Schoolmaster', 'Schoolmistress', 'Reeve', 'Bell ringer', 'Storekeeper',
      'Quartermaster', 'Warden', 'Lamplighter', 'Watchman', 'Watchwoman', 'Baker'] }, b: {} }, places: { board: 'board' }, name: 'It said fair',
    later: 'I have written an almanac of my own. It says: look up. I am told that it is very good.',
    steps: [
      {
        do: 'search', at: 'board', need: 3, look: 'paper', thing: 'Pinned page', verb: 'Read', apart: 1.6, short: 'pages read',
        says: ['FAIR, it says, for the day of the great hail.', 'FAIR, it says, for the week when the bridge went.',
          'FAIR, it says. And very small, along the edge: I only wanted you all to have something to look forward to.'],
        task: 'Read the 3 almanac pages by {board}.',
        brief: `Our almanac said FAIR for the whole month, and I have hung out washing six times and taken in soup. The pages
          are pinned up by {board}. Find me the mistake. I should like to write to somebody.`,
        thanks: 'Along the edge? Let me see. That is not printed. That is written in by hand. And I know that hand.',
      },
      {
        do: 'hear', to: 'b', name: 'Who wrote FAIR', short: 'heard', task: 'Ask {b.full} in {town} about the almanac.',
        brief: `That is {b}’s hand. I will not go. I would shout, and then I would be sorry, and it would rain on both of us.
          You ask {b.him}. Ask kindly. You may leave out the washing.`,
        thanks: `Yes, that was me. The real one said rain from here to harvest. I told them so at the inn, and nobody spoke for an
          hour. So I pinned up another. I would do it again. I am sorry about the washing.`,
      },
    ],
  },
  // ——— Hearing, and judging ———
  {
    id: 'last-verse', move: 'question', troubles: ['unquiet', 'missing', 'shadow'],
    cast: { a: { voice: ['gentle', 'grand', 'anxious'] }, b: { voice: ['gruff', 'plain', 'dry'] } }, name: 'The last verse',
    later: 'We sang it to the end last night. Then nobody knew what to do, so we sang it again.',
    steps: [{
      do: 'hear', to: 'b', short: 'heard', task: 'Ask {b.full} in {town} how the song ends.',
      brief: `Do you know the song about the miller’s lamp? Everybody here does, up to the last verse. Then we all hum. {b}
        knows how it ends, and has never said, and leaves the room when we get there. Would you ask?`,
      thanks: `It ends badly. She waits, and he does not come. My mother used to stop before it, and say that the rest was lost. I
        stop there too. But you asked straight out, so: she keeps the lamp lit. That is the last line. It is not such a bad one.`,
    }],
  },
  {
    id: 'the-short-barrel', move: 'complaint', troubles: ['feud', 'hunger'],
    cast: { a: { voice: ['grand', 'gruff', 'anxious'] }, b: { tie: true, voice: ['dry', 'plain', 'gentle', 'gruff', 'anxious'] } },
    name: 'The short barrel',
    later: 'We measure together now, both with a hand on it. It takes twice as long and I have learned a great deal.',
    steps: [
      {
        do: 'hear', to: 'b', short: 'heard', task: 'Hear what {b.full} in {town} says about the barrel.',
        brief: `Forty measures I paid for, and thirty-six I got! {b} filled that barrel, and {b} says that it was full. It cannot
          have been full and thirty-six. Go and hear {b.him}, and look at {b.his} hands while {b.he} talks.`,
        thanks: `It was full when it left me. I knocked on it, and it said nothing, as a full one does. But it stood in the sun behind
          {a}’s house for two days, and I could smell it from here. Barrels drink too, you know.`,
      },
      {
        do: 'judge', by: 'b', to: 'a', name: 'Four measures', short: 'decided', task: 'Tell {a.full} in {town} who owes whom.',
        brief: `Say it as you like. I will not pay for the sun. But {a} has children in that house, and I have not. Decide it
          between us, and I will hold my tongue.`,
        ask: 'Well? Was it full, or was it not? I have my own opinion, but I would like to hear it from somebody else.',
        answers: [
          { say: 'It was full. The sun drank it.', cost: 'Four measures lost, and nobody to blame.', end: `The sun. I left it in the
            sun myself, for the shade was full of my firewood. That is a great deal to hear in one breath. Four measures. Yes.` },
          { say: 'Two measures each.', cost: 'Both of them will grumble.', end: `Two each. That is not justice, that is arithmetic. But
            {b} will hate it exactly as much as I do, and I find that I can live with that.` },
        ],
      },
    ],
  },
  {
    id: 'two-pies', move: 'refusal', troubles: ['feud', 'hunger'],
    cast: { a: { voice: ['dry', 'anxious', 'gentle'] }, b: { tie: true, voice: ['grand', 'gruff', 'plain', 'anxious', 'dry'] } }, name: 'Two pies',
    later: 'Next year they will bake one pie together. We have hidden the knives.',
    steps: [
      {
        do: 'hear', to: 'b', short: 'pies tasted', task: 'Try the pie of {b.full} in {town}.',
        brief: `Ask somebody else to judge the pies. Last year I did it, and nobody greeted my dog for a month. There are two of
          them, and none is mine, thank heaven. Begin with {b}, who is standing beside it as if it were a birth.`,
        thanks: `Slowly. SLOWLY. That is butter from the hill, and my grandmother’s thumb went round that edge in spirit. The other
          pie? I have heard that there is another pie. I am sure that it is hot.`,
      },
      {
        do: 'judge', by: 'b', to: 'a', name: 'The better pie', short: 'judged', task: 'Tell {a.full} in {town} which pie is better.',
        brief: `Now go and say it to {a}, out loud, and look at me when you do. I shall be quite calm. I have been practising
          being calm since Sunday.`,
        ask: 'You have crumbs on you. So you have been at both. Quickly, which one? They are both looking at us.',
        answers: [
          { say: 'The one with the thumbed edge.', cost: 'The other baker heats your bath.', end: `Bold. The other one belongs to the
            woman who heats the water at the inn. I would wash quickly for a while, if I were you.` },
          { say: 'The other one, with the plums.', cost: 'You have been looked at.', end: `So it was the plums. Do you feel that? On
            the back of your neck? That is {b}, being calm. Walk, do not run.` },
          { say: 'I have eaten both of them.', cost: 'There is no pie left.', end: `Both? Whole? ...That is not a verdict, it is a
            crime, and it is the wisest thing that anybody has done here in years.` },
        ],
      },
    ],
  },
  {
    id: 'whose-goat', move: 'question', troubles: ['feud', 'beasts', 'hunger'],
    lands: ['hearthvale', 'larkmoor', 'cloudsteps', 'wolfpine', 'tawnyreach', 'painted', 'blossom', 'gullmark', 'amberwood'],
    cast: { a: { voice: ['gruff', 'plain', 'dry'] }, b: {} }, name: 'Whose goat is it?',
    later: 'She goes to one of us for breakfast and to the other for supper. She has put on a good deal of weight.',
    steps: [
      {
        do: 'hear', to: 'b', short: 'heard', task: 'Ask {b.full} in {town} whose goat it is.',
        brief: `Is it a theft if the goat walks in by herself? She was mine until the thaw. Now she sleeps at {b}’s and will not
          look at me. {b} says that she chose. I say that nobody asks a goat. Go and hear {b}.`,
        thanks: `She came in out of the snow with ice on her chin. I waited three weeks for somebody to ask after her. Nobody did. I
          have not stolen a goat. I have been stolen by one.`,
      },
      {
        do: 'judge', by: 'b', to: 'a', name: 'Nobody asks a goat', short: 'decided', task: 'Tell {a.full} in {town} where the goat belongs.',
        brief: `If you say that she goes back, she goes back. I will carry her over myself. But tell {a} about the ice on her
          chin. {A.he} ought to hear about that.`,
        ask: 'So? Did {b} say that the goat chose? {B.he} says that to everybody. What do you say?',
        answers: [
          { say: 'She stays where she was warm.', cost: '{a} loses a goat.', end: `Three weeks. I thought that she was in the upper shed. I
            did not look. ...She can stay. But I will bring the hay. She is used to my hay.` },
          { say: 'She goes home. You will look after her.', cost: '{b} loses a friend.', end: `I will. Every night, with a lamp. And {b} can
            come and see that I do. {B.he} need not knock.` },
        ],
      },
    ],
  },
  {
    id: 'three-tellings', move: 'number', troubles: ['shadow', 'unquiet', 'missing', 'raiders'],
    cast: { a: { voice: ['plain', 'dry', 'gruff'] }, b: { voice: ['anxious', 'grand', 'gentle'] } }, name: 'What {b} saw',
    later: 'I asked my wife what I look like from behind, at night, with a lamp. She said: long. That was the word.',
    steps: [{
      do: 'hear', to: 'b', short: 'heard', task: 'Ask {b.full} in {town} what walked past.',
      brief: `{b} saw something in the road last night. I have been told about it three times now, by people who were not there, and
        it has got taller each time. Go and ask {b} {b.self}, before it needs a new door.`,
      thanks: `It was as tall as that window. It had a light where the belly should be, and no head. It went by quite slowly, and it was
        humming. It was the humming that I minded. It sounded so very much as if it were on its way home.`,
    }],
  },
  // ——— Small things that never leave the village ———
  {
    id: 'lost-tooth', move: 'object', troubles: ['cold', 'hunger', 'feud'], cast: { a: { voice: ['gentle', 'dry', 'grand'] } },
    places: { inn: 'inn' }, name: 'A letter to a tooth', later: 'The next one is loose. He has begun to write early.',
    steps: [{
      do: 'search', at: 'inn', need: 3, look: ['crackStone', 'pail', 'sackLost'], thing: ['Gap in the paving', 'Slop bucket', 'Old sack'],
      apart: 2.4, short: 'places searched', task: 'Search round {inn} for a lost tooth.',
      says: ['A cherry stone. For a moment you had hopes.', 'A white button. It comes from a better class of shirt.',
        'A tooth, as small as a grain of rice, with its whole life behind it.'],
      brief: `My grandson lost a tooth in {inn} yesterday. He has written it a letter, and the letter asks it to come home.
        Would you search round there? It is small and white, and a great deal depends on it.`,
      thanks: 'That is the one! He has read the letter out to it. It seems that the two of them have made it up.',
    }],
  },
  {
    id: 'the-baby-sleeps', move: 'number', troubles: ['sickness', 'shadow', 'beasts'], cast: { a: { voice: ['anxious', 'gentle', 'plain'] } },
    places: { edge: 'edge' }, name: 'The baby is asleep', later: 'He can say a word now. The word is GATE.',
    steps: [{
      do: 'tend', at: 'edge', need: 3, look: 'gateSmall', thing: 'Squeaking gate', verb: 'Oil', apart: 4.5, short: 'gates oiled',
      task: 'Oil the 3 squeaking gates by {edge}.',
      brief: `Quietly, please. He is asleep. That is the first time since the harvest. But three gates squeak by {edge}, and
        whoever goes through them has no children. Here is the oil. I have been holding in a sneeze since noon.`,
      thanks: 'Not a sound. I have had a cup of tea, hot, right to the bottom. I had forgotten that it goes all the way down.',
    }],
  },
  {
    id: 'twice-invited', move: 'confession', troubles: ['feud', 'hunger'], cast: { a: { voice: ['anxious', 'grand', 'gentle'] }, b: {} },
    name: 'Supper for two', later: 'We had supper, all three of us. Everybody was extremely well.',
    steps: [{
      do: 'deliver', to: 'b', short: 'excuse made', task: 'Tell {b.full} in {town} that {a} is ill.',
      brief: `Two people are coming to supper tonight, and I have told each of them that there will be nobody else. One must hear that I am
        ill. Go to {b}, {b.he} will be kind about it. A cough, you may say. A small one.`,
      thanks: `Ill? I can see {a.him} from here. {A.he} is laying the table. Then say to {a.him} that I am ill as well, thank heaven. I had
        promised somebody else.`,
    }],
  },
  {
    id: 'fourth-leg', move: 'name', troubles: ['feud', 'sickness', 'missing'], cast: { a: { voice: ['dry', 'gruff', 'plain'] } }, places: { board: 'board' },
    name: 'The fourth leg', mark: ['bench', 'board'], later: 'Somebody has sawn the leg off again. They all look very pleased.',
    steps: [{
      do: 'mend', at: 'board', need: 1, look: 'benchBroken', then: 'bench', thing: 'Bench with three legs', short: 'bench mended',
      task: 'Mend the bench by {board}.',
      brief: `That bench by {board} has three legs. The old men take turns at being the fourth. Yesterday the fourth one sneezed, and we lost two of
        them in the flower bed. Mend it, please, before somebody laughs himself to death.`,
      thanks: 'They have been sitting on it since noon, and none of them looks happy. I think that they liked to be needed.',
    }],
  },
  {
    id: 'a-name-for-a-calf', move: 'question', troubles: ['hunger', 'beasts', 'cold'],
    lands: ['hearthvale', 'larkmoor', 'cloudsteps', 'wolfpine', 'tawnyreach', 'painted', 'blossom', 'gullmark', 'amberwood', 'oldwood'],
    cast: { a: { voice: ['dry', 'gentle', 'plain'] }, b: { voice: ['gruff', 'plain', 'dry', 'grand'] } }, name: 'A name for a calf',
    steps: [
      {
        do: 'hear', to: 'b', short: 'heard', task: 'Ask {b.full} in {town} what to call the calf.',
        brief: `Is Duchess a name for a calf? My daughter says that it is. {b} says that it should be Supper. I say nothing, because I have to live
          with both of them. Ask {b}, and see if {b.he} means it.`,
        thanks: `A calf is a calf. You give it a name, and then it looks at you. I named one, as a child. It was called Button. I do not wish to speak
          about what we had for the feast that year.`,
      },
      {
        do: 'judge', by: 'b', to: 'a', name: 'It looks at you', short: 'named', task: 'Tell {a.full} in {town} what to call the calf.',
        brief: `Say whatever name you please. It is nothing to me. I have work to do. Only do not say that name in front of the calf before it is certain.
          They remember things, calves do.`,
        ask: 'So, what is it? She has already made the ribbon. It is a long ribbon. There is room on it for anything.',
        answers: [
          { say: 'Duchess.', cost: 'It will sleep indoors by Friday.', later: 'Duchess has her own chair. We are looking for another one for me.',
            end: 'Duchess. Then I had better widen the kitchen door. I have seen how these things go.' },
          { say: 'Button.', cost: '{b} will hear it every day.', later: '{b} comes by every morning, to complain about Button. {B.he} brings carrots.',
            end: `Button? {b} told you about Button? {B.he} has never told anybody about Button. ...Yes. Button. And {b.he} shall be the first to feed it.` },
        ],
      },
    ],
  },
  {
    id: 'nettles', move: 'complaint', troubles: ['hunger', 'cold', 'sickness'],
    lands: ['hearthvale', 'larkmoor', 'oldwood', 'wolfpine', 'amberwood', 'blossom', 'mistfen', 'gullmark', 'cloudsteps', 'violet'],
    cast: { a: { voice: ['gruff', 'grand', 'dry'] } }, places: { edge: 'edge' }, name: 'In praise of nettles',
    later: 'Your blisters, have they gone? The soup was excellent. I thought of you.',
    steps: [{
      do: 'gather', at: 'edge', need: 6, look: 'nettle', thing: 'Tall nettle', verb: 'Cut', apart: 2.4, short: 'nettles cut',
      task: 'Gather 6 tall nettles by {edge}.',
      brief: `Everybody pulls up nettles, and I should like to know who told them to! I make a cloth of them that nobody can wear, and a soup that
        everybody asks for. Six tall ones, by {edge}. Take gloves. I have none, but take gloves.`,
      thanks: 'Show me your hands. Yes. That is how everybody does it the first time. Put them in the butter. Not in the good butter.',
    }],
  },
];
