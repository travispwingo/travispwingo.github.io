// What people say when nobody has work to give, and what the trouble of a land looks like. What they say about their
// trade and their land stands in talk.js. Everything a hero hears about a trouble points at something he can see
// (story/trouble.js): what cannot be seen is not told.

// The great landmarks, as people who live below them call them, by their plan (tables/landmarks.js).
export const GIANTS = {
  sweep: 'the Great Sweep', candle: 'the Old Candle', elder: 'the Lantern Tree', king: 'the Watcher', ring: 'the Sun Ring',
  span: 'the Painted Gate', ribs: 'the Worm’s Rest', viaduct: 'the Road that Ended', spire: 'the Star that Stayed',
  wave: 'the Frozen Wave', bell: 'the Drowned Bell',
};
// Beasts that leave something useful behind: pelts, quills, silk.
export const FAMILIES = {
  furred: ['boar', 'wolf', 'bear', 'greyrun', 'jackal', 'mossback', 'thornback', 'darkbear', 'floebear', 'goldcat', 'redcat',
    'leopard', 'yeti', 'rimewolf', 'stag'],
  hound: ['wolf', 'greyrun', 'rimewolf'],
  feathered: ['hawk', 'owl', 'vulture', 'cliffhawk', 'mesahawk', 'snowowl'],
  webbed: ['spider', 'weaver', 'petalweaver'],
};

// What is wrong in a land, in the words of land/kingdoms.js. `name` is what a map may call it; the lines are for the
// second, third and fourth stage, for anybody to say.
export const TROUBLES = {
  hunger: {
    name: 'A thin year',
    uneasy: ['We used to argue about whose bread was better. Now we argue about whose turn it is.',
      'The scarecrow has a better coat than I have. It also has less to guard.',
      'I sold the big pot. It made the soup look small.'],
    hard: ['Two of the stalls are shut. The third sells string.',
      'I have told the children that we eat late because it is elegant.',
      'Somebody left a cabbage on my step last night. I know who. I shall not say a word.'],
    dire: ['We ate the seed corn on Sunday. Nobody talked at the table.', 'If you have bread, please do not eat it in the square.'],
  },
  raiders: {
    name: 'The road is not safe',
    uneasy: ['There is a cart in the ditch out there. It has been there since the moon was new.',
      'We have started to bar the door. It is an ugly sound, a bar.',
      'My cousin walks round by the hill now. He says it is for the view.'],
    hard: ['They have hurdles across the road, and we have hurdles across the road. Carters bring their own gate.',
      'The Warden sleeps in his boots. I have heard him turn over.',
      'They took the salt, the nails and the fiddle. I cannot stop thinking about the fiddle.'],
    dire: ['I have my best things in a sack by the back door. It is a small sack.', 'Do not knock like that. Say your name first.'],
  },
  shadow: {
    name: 'The long nights',
    uneasy: ['I filled that lamp to the brim. It was dry before midnight.',
      'The cock has stopped crowing. He looks at me as if I should know why.',
      'It is dark earlier than it was. I say so every year, but this year I wrote it down.'],
    hard: ['We put candles on the doorstep now. Not for light. For manners.',
      'My shadow was late this morning. Only a little. But it was late.',
      'Nobody whistles after supper. Something whistled back.'],
    dire: ['It is noon, you say. If you say so.', 'Hold my hand as far as the well. I am not a child. Hold it anyway.'],
  },
  sickness: {
    name: 'Bad water',
    uneasy: ['Boil it. Then boil it again. Then have ale.',
      'He has a cough. It is only a cough. We have moved his bed nearer to the window.',
      'The bucket comes up green on Mondays. Do not ask me why Mondays.'],
    hard: ['A yellow ribbon on the door means: leave the basket, knock, and go.',
      'The healer has not sat down since Thursday. She falls asleep between two words.',
      'I washed my hands until I could see through them.'],
    dire: ['There are more ribbons than doors now.', 'Do not come any closer. It is because I like you.'],
  },
  unquiet: {
    name: 'The dead are restless',
    uneasy: ['Somebody has been digging by the shrine, from the wrong side.',
      'My grandfather’s stone has turned to face the inn. That is quite like him.',
      'I leave the gate of the graveyard open. It is worse when they rattle it.'],
    hard: ['There was a knock in the night. Three times, very polite. I did not open, and it said that it understood.',
      'We ring the bell before we bury anybody now. One ought to be sure.',
      'They only stand there. If they wanted something, one could give it to them.'],
    dire: ['I saw my brother on the road. He lifted his hat. He has been dead since the flood.', 'Do not lie down out there. Not even for a minute.'],
  },
  fire: {
    name: 'The ground is burning',
    uneasy: ['Put your hand on the ground. No, there. You see? It should not be warm.',
      'The hens are laying them boiled. I am joking. It is not very funny any more.',
      'The smoke comes up between the beans. There is no fire. There is only the smoke.'],
    hard: ['We lost the west field on Tuesday. It went from underneath, like a page.',
      'Every house has a row of buckets now. People step over them without looking.',
      'I sleep with my shoes on. The floor speaks at night.'],
    dire: ['It went under the road. It came up on this side.', 'If you hear the bell, do not run downhill. It likes downhill.'],
  },
  beasts: {
    name: 'The beasts have turned',
    uneasy: ['Look at the fence. That was not the wind. The wind does not have teeth.',
      'The dogs have asked to sleep inside. They have never asked for anything.',
      'They used to run from us. Now they walk. I liked it better when they ran.'],
    hard: ['The lambs are in the kitchen. All of them. You learn to eat standing.',
      'It stood at the edge of the light and counted us. I know what counting looks like.',
      'We walk to the well in pairs. The slow one carries the lamp.'],
    dire: ['Nobody has slept but the baby.', 'There were nine in the fold on Sunday. I will not tell you what day it is.'],
  },
  feud: {
    name: 'Two halves of a village',
    uneasy: ['Those are their benches, and these are ours. Mind which one you sit down on.',
      'There are two boards in the square now. They say the same things about each other.',
      'I bake for that side on Mondays and for this side on Tuesdays. I say that the oven is broken in between.'],
    hard: ['We have painted a line. I helped to paint it. I had to walk round by the mill to get home.',
      'My daughter is getting married over there. I will be told how it was.',
      'They have rung their own bell, half an hour early. Now nobody knows when it is noon.'],
    dire: ['Somebody threw a stone. It was not a large one. That is how they begin.', 'Choose your words. Better still, choose none.'],
  },
  missing: {
    name: 'The empty chairs',
    uneasy: ['Those are his boots, by the door. He only went to look at the snares.',
      'We put a lamp in the window. It cannot do any harm.',
      'A man with a grey dog, has he come by here? Or the dog? The dog would do.'],
    hard: ['We lay a place for each of them. It is a long table by now.',
      'They all left by the same road, and each of them had shut the garden gate.',
      'I count the children twice at night. Then I get up and count them again.'],
    dire: ['It is not that they do not come back. It is that they look so glad when they go.', 'If you hear your name out there, it is not me.'],
  },
  cold: {
    name: 'Winter has not left',
    uneasy: ['The swallows came, looked at us, and went away again.',
      'I have burned the garden bench. It was a wobbly bench. That is what I tell myself.',
      'The ink froze. I have never written so few letters.'],
    hard: ['We sleep in one room now, five of us and the calf. The calf is the best of us.',
      'I have a coat over my coat. It was my mother’s. She was right about everything.',
      'The bread has to be sawn. It is still bread.'],
    dire: ['We are down to the good chairs.', 'If you sit down out there because you are tired, get up again. Promise me that.'],
  },
};
// What anybody may say in a land at peace, and what people think about their own day.
export const CALM = [
  'The washing dried in an hour. I would like you to know that it was a very good hour.',
  'Somebody has tuned the inn’s piano. We all miss the old piano.',
  'It is a fine evening for leaning on something. I can recommend this wall.',
  'I had three things to worry about this morning, and now I can only find one.',
  'The children have taught the crow a word. We are trying to find out who taught them the word.',
  'I am waiting for the bread. The bread is not waiting for me. That is the whole story of my life.',
  'Those are good shoes. They have come a long way, and they are not complaining.',
  'My neighbour has painted his door blue. Now I look at mine all day.',
  'There will be plums this year. I am not saying how many. I am only saying it with my eyebrows.',
  'Two old friends of mine fell out, and made it up again, and it was not even noon.',
];
// Said to a hero whom somebody has met at work before.
export const KNOWN = ['There you are. I had put a cup out, in case.', 'You again. Good. I had begun to tell people that I made you up.',
  'I told my {tie} about you. I left out the part with the mud.', 'Sit down for once. The road will not roll itself up.'];

// What stands about, by the trouble of the land: [from this stage on, what, where]. The first one stands beside a road
// into the village, so that a hero sees what is wrong before anybody tells him.
const way = (from, to) => ({ in: 'open', far: [from, to] });
export const SIGNS = {
  hunger: [[1, 'scarecrowField', way(70, 260)], [1, 'stallEmpty', 'square'], [2, 'potEmpty', 'edge'], [2, 'stallEmpty', 'square'],
    [3, 'bundles', 'board']],
  raiders: [[1, 'cartBurnt', way(80, 260)], [1, 'barricade', 'edge'], [2, 'barricade', way(60, 180)], [2, 'lookoutPost', 'board'],
    [3, 'bundles', 'square']],
  shadow: [[1, 'roadLampOut', way(70, 220)], [1, 'doorCandles', 'house'], [2, 'doorCandles', 'house'], [2, 'crowRing', 'edge'],
    [3, 'blackPool', 'square']],
  sickness: [[1, 'ribbonDoor', way(70, 220)], [1, 'pails', 'square'], [1, 'ribbonDoor', 'house'], [2, 'sickBeds', 'edge'],
    [3, 'bundles', 'board']],
  unquiet: [[1, 'graveRow', way(70, 220)], [1, 'doorCandles', 'house'], [2, 'graveOpen', 'shrine'], [3, 'graveOpen', 'edge']],
  fire: [[1, 'smokingCrack', way(70, 220)], [1, 'pails', 'square'], [2, 'smokingCrack', 'edge'], [2, 'burnt', way(70, 260)],
    [3, 'bundles', 'board']],
  beasts: [[1, 'bones', way(70, 260)], [1, 'fenceBitten', 'edge'], [2, 'fenceBitten', 'edge'], [2, 'fireRing', 'edge'],
    [3, 'bundles', 'board']],
  feud: [[1, 'signSplit', way(70, 240)], [1, 'twoBoards', 'board'], [2, 'ribbonLine', 'square'], [2, 'barricade', 'square'],
    [3, 'burnt', 'edge']],
  missing: [[1, 'lookoutPost', way(70, 220)], [1, 'bootsWaiting', 'house'], [2, 'longTable', 'square'], [2, 'letterPost', 'board'],
    [3, 'candleRow', 'shrine']],
  cold: [[1, 'sledges', way(70, 220)], [1, 'woodLow', 'house'], [2, 'fireRing', 'square'], [2, 'fireRing', 'edge'],
    [3, 'chairsBurning', 'square']],
};
