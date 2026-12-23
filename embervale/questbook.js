// Quests are saved by position in this list, so only ever append to it.
// kind: kill (species), drop (a trophy from species), herb, beacon, fish/mats (hand in goods), visit (speak to someone)
// after: a quest that must be finished first. gift: reward item recipes to choose from; weapons take the hero's class.
const original = [
  ['Teeth in the grass', 'A howl at dusk', 'Ripples in the reeds', 'Danger in the ash', 'Restless shadows', 'Giants at the pass'],
  ['A brewer’s favor', 'Autumn gold', 'The healer’s garden', 'Roots of fire', 'Petals at midnight', 'A final bloom'],
  ['The old beacon', 'Amber in the dark', 'Marsh light', 'Keeper of embers', 'The violet flame', 'The last watch'],
];
const words = [
  [
    ['The boars have gone mean. One put its tusks through the miller’s door, and the miller was behind it.', 'Quieter already. You can hear the brook again.'],
    ['Wolves used to keep to the ridge. Now they sing at our windows. Thin the pack before the children learn the tune.', 'Slept through the night, first time in weeks.'],
    ['Something is moving under the reeds, and it is not the wind. Mirelings, bold as geese. Drive them back.', 'The ferryman says the water has gone still. Good still, not bad still.'],
    ['Ashstings nest wherever the ash is warm. Which is everywhere. Check your boots, then check theirs.', 'We burned the shells. Smelled dreadful. Worth it.'],
    ['Shades are only memories that forgot to leave. Remind them.', 'The candles have stopped leaning. Thank you.'],
    ['The giants have come down to the pass. Someone taught them to be afraid of something higher up. Let us give them another reason to turn around.', 'They have gone back up the mountain. I almost feel sorry for them.'],
  ],
  [
    ['I promised the brewer honeybells and promised the bees I would leave some. Four will do.', 'Smell that? That is next month’s ale.'],
    ['Flameleaf only burns the greedy. Take four, say thank you, keep your gloves on.', 'Perfect colour. No blisters? You must have said thank you.'],
    ['Star lilies open for moonlight and for healers. Bring me four and we will see about that cough going around.', 'With these the whole ward will breathe easy.'],
    ['Ember thorn grows where the ground is angriest. I need four roots, still warm.', 'Hot, hot, hot! Lovely. Put them there.'],
    ['Moon orchids close if you hurry. Walk slowly. Bring me four petals.', 'You see? Everything opens, given time.'],
    ['Frost roses are the last flower before the end of the world. I would like four, before that.', 'They will not melt. Isn’t that a hopeful thing?'],
  ],
  [
    ['The old beacon northwest of here has gone dark. No light, no road. No road, no bread. Would you?', 'I saw it from here! I may have cheered.'],
    ['Amberwood’s beacon has been out since the leaves turned. Someone wants this forest dark.', 'There. Now whoever is out there knows we are, too.'],
    ['A light in the marsh leads people under. A light on the hill leads them home. Relight ours.', 'Three boats came in on that light. Three!'],
    ['The keeper of the Ash beacon walked off and never walked back. Finish her work.', 'She kept that flame for thirty years. She would be glad it was you.'],
    ['The violet flame keeps the shadows honest. It is out. You may have noticed the shadows.', 'Better. They are pretending to be ordinary again.'],
    ['This is the last beacon. Beyond it there is no one left to signal. Light it anyway.', 'From the first hearth to the last watch, all burning. You did that.'],
  ],
];
// Six further quests in every zone: name, task, briefing, thanks.
const frontier = [
  {
    hunt: ['Eight legs too many', 'spider', 5, 'Thicket spiders have webbed the south path. My scouts went to clear it and came back dressed as laundry.', 'No more webs in my soup. Outstanding.'],
    camp: ['Red hands, light fingers', ['redcap', 'redcapper'], 6, 'The Redhand gang has a camp out past the fields. They have our seed grain, two goats and my good hat.', 'The goats came home by themselves. The hat, I fear, is lost.'],
    chief: ['The man with the red glove', 'redhand', 'Redhand was a soldier once. So was I. Go armed, and take a friend if you have one.', 'Then it is done. He taught me that sword form, you know.'],
    drop: ['Spinning silk', 'spider', 4, 'Spider silk', 'Thicket silk makes the finest bandages. The spiders disagree about ownership.', 'Soft as breath and strong as rope.'],
    goods: ['Fish for the pot', 'fish', 2, 'Reed talks about the pond all day. I would rather taste it. Two silverfin, please.', 'Now that is a supper. Sit, sit!'],
    rare: ['The thing that ate the fence', 'hedgebreaker', 'I have tracked boar all my life. This one tracks back. We call him Old Hedgebreaker.', 'He was older than the village. Mind the tusk, it still hums.'],
  },
  {
    hunt: ['Dead wood walking', 'rootwalker', 5, 'The withered ones were the heart of this forest. Something hollowed them. Lay them down gently, if they let you.', 'New shoots already. The wood forgives quickly.'],
    camp: ['An honest day’s timber', ['poacher', 'trapper'], 7, 'Cutters without a charter are felling the amber groves. Trees older than kings! Send them packing.', 'I counted the stumps. I will be counting them a long while.'],
    chief: ['Closing the mill', 'sawbones', 'Their foreman is called Sawbones. He says it is because of the saw. It is not because of the saw.', 'Good. Burn the ledger. Plant something on it.'],
    drop: ['Marrow and honey', 'bear', 4, 'Bear marrow', 'Honeyback marrow, simmered slow, will mend a bone in a week. Collecting it is less relaxing.', 'Strong bones for the whole mill. Bless you.'],
    goods: ['A feast needs meat', 'meat', 6, 'Harvest supper is tonight and my larder holds one onion. Six cuts of fresh meat would save me.', 'The onion will be a garnish. Triumph!'],
    rare: ['Grimjaw', 'grimjaw', 'The pack answers to one voice. I have heard it from inside my tent. Find Grimjaw before I hear it again.', 'So quiet. I had forgotten what the leaves sound like.'],
  },
  {
    hunt: ['Do not follow the lights', 'wisp', 6, 'Each wisp was a traveler who followed another wisp. Break the chain.', 'Rest now, all of you. Rest.'],
    camp: ['Trouble brewing', ['fenbrute', 'fenwitch'], 8, 'Witches in the willow camp, and bruisers to carry their cauldrons. They are waking something under the mire.', 'I poured their brew out on dry land. The land is no longer there.'],
    chief: ['The Fen Mother', 'fenmother', 'She delivered half the children in Reedwatch, once. Whatever wears her shawl now is not her.', 'I will tell the village she died years ago. It is true enough.'],
    drop: ['Scales for the ferry', 'snapjaw', 5, 'Snapjaw scale', 'Nothing sheds water like snapjaw scale. The ferry leaks. You see where this is going.', 'Tight as a drum. The ferryman wept.'],
    goods: ['Dry socks, warm hands', 'cloth', 6, 'Nobody in Reedwatch has had dry feet since spring. Six bolts of cloth and I can knit us a miracle.', 'Listen. No squelching.'],
    rare: ['Older than the marsh', 'weedmaw', 'That island by the willows? It moved. Its name is Weedmaw.', 'Nine boats’ worth of anchors in his belly. Nine!'],
  },
  {
    hunt: ['Fight fire', 'elemental', 6, 'The flames have learned to walk. I would like them to unlearn it.', 'The kiln is only a kiln again. Wonderful.'],
    camp: ['Banners in the smoke', ['raider', 'pyromancer'], 8, 'Ash raiders, close enough to smell our bread. Hit their camp before they get hungry.', 'I can see stars where their smoke was.'],
    chief: ['Gorrath', 'warlord', 'Warlord Gorrath burned Kilnkeep twice. I have rebuilt it three times. I am ahead, and I would like to stay there.', 'Then this is the last wall I ever have to raise. Thank you, friend.'],
    drop: ['Hot-headed', 'imp', 5, 'Smouldering horn', 'Imp horn never quite goes out. Ground fine, it will warm a sickbed all winter.', 'Careful! ...Yes, still lit. Perfect.'],
    goods: ['Boots for the wall', 'hide', 8, 'The ash eats boot leather. Eight hides and my guards can stop hopping.', 'Hear that? Marching. Not hopping.'],
    rare: ['The Red Sting', 'skarrax', 'My brother went to hunt Skarrax with a net. I have since learned a lot about nets.', 'I hung the stinger over his door. He would have laughed.'],
  },
  {
    hunt: ['Dust on the glass', 'moth', 6, 'Their dust gives lovely dreams. Three of my sentries have not woken from theirs.', 'All three awake, and very embarrassed.'],
    camp: ['The open eye', ['zealot', 'cultist'], 8, 'The cult says the sky is an eyelid. They mean to open it. Close a few of theirs.', 'The sky looks like the sky. I will take it.'],
    chief: ['Do not look away', 'prophet', 'Their Prophet has not blinked in eleven years. Be the thing it did not see coming.', 'And did it blink? ...At the end. Good.'],
    drop: ['A note held forever', 'golem', 5, 'Resonant shard', 'Strike a golem’s shard and it sings for a year. We use the sound to find lost children.', 'Listen to that. Pure as a bell.'],
    goods: ['Bottled starlight', 'essence', 6, 'The lamps here run on essence. So do the ghosts. It is awkward. Bring me six.', 'And there was light. Eerie, whispering light.'],
    rare: ['The missing hour', 'umbriel', 'Every night the bell skips from two to four. Umbriel has the hour. I want it back.', 'Three o’clock! Did you hear it? THREE O’CLOCK!'],
  },
  {
    hunt: ['Cold company', 'wraith', 7, 'They knock at the gate every night and ask to come in. They know our names.', 'No knocking last night. I nearly missed it. Nearly.'],
    camp: ['Oaths in ice', ['frostbound', 'frostseer'], 8, 'The Frostbound swore to a king under the mountain. They were our neighbours. Go carefully.', 'I read the names aloud at the shrine. All of them.'],
    chief: ['The Thane’s last oath', 'thane', 'Isvald held this pass with me for twenty winters. Now he holds it for something else. Release him.', 'Thank you. I could not have done it. I want you to know I tried.'],
    drop: ['Winter coats', 'leopard', 6, 'Winter pelt', 'A leopard pelt is worth two fires. We have one fire.', 'Warm! Actually warm! I had forgotten my own toes.'],
    goods: ['The good ore', 'ore5', 5, 'Glacial ore does not burn, so it makes a stove that lasts. Five good lumps, if your fingers hold.', 'The best stove in the coldest inn. That is a legacy.'],
    rare: ['Hrimgar', 'hrimgar', 'The other giants step around his footprints. So should you. But you will not, will you?', 'The mountain sounds different. Lighter.'],
  },
];
const journeys = [
  'Word from Ochre Mill: wolves, lumber thieves and lights in the old barrow. Their Warden asked for our best. I am sending you.',
  'Reedwatch has stopped answering letters. Go east, find the Warden, and find out why.',
  'There is smoke over the Ash March, thicker than usual. Kilnkeep needs steady hands. Take the north road.',
  'Moonspire’s bell has begun to skip an hour each night. Go west and see what is eating the time.',
  'Everything that has gone wrong runs downhill from Frostcrown. Climb. Find the source.',
];
const delve = [
  ['hollowking', 'Long live the king', 'The Hollow Barrow has opened in the west of Amberwood. The Hollow King was buried with a living court, and he is calling them to dinner. Bring a party.', 'Then the court is dismissed at last. You carry yourself like someone who has met a king.', ['skeleton', 8, 'The unquiet court', 'Before the King, his guard. Break eight of them so the rest remember they are dead.', 'They fell in rank and file, did they? Soldiers to the last.']],
  ['forgelord', 'The bargain below', 'The first smiths promised the fire something in return for its gift. Vulkhar has come to collect. The Ember Forge lies west of Kilnkeep.', 'The debt is cancelled. I can feel the ground cooling. Is this what cool feels like?', ['smith', 5, 'Struck from the ledger', 'The Bound Smiths took the bargain and cannot put down the hammer. Free five of them.', 'I hope someone would do as much for me.']],
  ['paleking', 'The last hearth', 'He is under the mountain. He always was. Every beacon you lit, he felt. Go to the Unlit Hall and finish what the first Wardens could not.', 'Do you feel that? Wind from the south. Warm. You brought the summer back.', ['frozen', 10, 'Break the ranks', 'His guard stands frozen in rows, a thousand deep. Ten fewer would be a start.', 'Every one of them was somebody. Remember that, and keep going.']],
];
export function questbook(zones) {
  const list = [];
  const add = (q) => list.push({ id: list.length, after: null, ...q });
  for (const z of zones) {
    const i = z.id,
      base = { zone: i };
    const wild = { kind: 'kill', targets: [['boar', 'wolf', 'mireling', 'ashsting', 'shade', 'giant'][i]] };
    const beast = ['boars', 'amber wolves', 'mirelings', 'ashstings', 'shades', 'ice giants'][i];
    add({ ...base, ...wild, name: original[0][i], role: 'Warden', need: 3, xp: 135 + z.level * 26, coin: 9 + i * 6, gift: [{ s: 2, l: z.level, q: 2, a: 3 }, { s: 2, l: z.level, q: 2, a: 1 }], task: 'Defeat 3 ' + beast + ' outside ' + z.town + '.', brief: words[0][i][0], thanks: words[0][i][1] });
    add({ ...base, kind: 'herb', name: original[1][i], role: 'Herbalist', need: 4, xp: 105 + z.level * 26, coin: 9 + i * 6, gift: [{ s: 0, l: z.level + 1, q: 2, a: 1 }, { s: 6, l: z.level + 1, q: 2, a: 4 }], task: 'Gather 4 ' + z.herb + ' plants in ' + z.name + '.', brief: words[1][i][0], thanks: words[1][i][1] });
    add({ ...base, kind: 'beacon', name: original[2][i], role: 'Pathfinder', need: 1, xp: 165 + z.level * 26, coin: 12 + i * 6, gift: [{ s: 3, l: z.level + 1, q: 2, a: 2 }, { s: 1, l: z.level + 1, q: 2, a: 6 }], task: 'Relight the ancient beacon northwest of the pathfinder’s camp.', brief: words[2][i][0], thanks: words[2][i][1] });
  }
  for (const z of zones) {
    const i = z.id,
      f = frontier[i],
      n = 18 + i * 6,
      xp = 120 + z.level * 34,
      coin = 15 + i * 9,
      l = z.level + 2;
    add({ zone: i, kind: 'kill', role: 'Captain', name: f.hunt[0], targets: [f.hunt[1]], need: f.hunt[2], xp, coin, gift: [{ s: 1, l, q: 2, a: 1 }, { s: 9, l, q: 2, a: 5 }], brief: f.hunt[3], thanks: f.hunt[4] });
    add({ zone: i, kind: 'kill', role: 'Captain', after: n, name: f.camp[0], targets: f.camp[1], need: f.camp[2], xp: xp * 1.3, coin: coin * 1.5, gift: [{ s: 7, l, q: 2, a: 6 }, { s: 7, l, q: 2, a: 3 }], brief: f.camp[3], thanks: f.camp[4] });
    add({ zone: i, kind: 'kill', role: 'Captain', after: n + 1, name: f.chief[0], targets: [f.chief[1]], need: 1, xp: xp * 1.8, coin: coin * 2.5, elite: true, gift: [{ s: 4, l, q: 3, a: 3 }, { s: 4, l, q: 3, a: 5 }], brief: f.chief[2], thanks: f.chief[3] });
    add({ zone: i, kind: 'drop', role: 'Herbalist', after: i * 3 + 1, name: f.drop[0], targets: [f.drop[1]], need: f.drop[2], trophy: f.drop[3], xp: xp * 1.1, coin, gift: [{ s: 8, l, q: 2, a: 2 }, { s: 8, l, q: 2, a: 3 }], brief: f.drop[4], thanks: f.drop[5] });
    add({ zone: i, kind: 'goods', role: 'Innkeeper', name: f.goods[0], goods: f.goods[1], need: f.goods[2], xp: xp * 0.9, coin: coin * 1.4, gift: null, pack: ['feast', 2], brief: f.goods[3], thanks: f.goods[4] });
    add({ zone: i, kind: 'kill', role: 'Pathfinder', after: i * 3 + 2, name: f.rare[0], targets: [f.rare[1]], need: 1, xp: xp * 1.7, coin: coin * 2, elite: true, gift: [{ s: 5, l, q: 3, a: 6 }, { s: 5, l, q: 3, a: 4 }], brief: f.rare[2], thanks: f.rare[3] });
  }
  for (let i = 0; i < 5; i++)
    add({ zone: i, kind: 'visit', role: 'Warden', after: i * 3, to: i + 1, name: 'The road to ' + zones[i + 1].town, need: 1, xp: 100 + zones[i + 1].level * 26, coin: 15 + i * 9, gift: null, pack: ['bread', 5], brief: journeys[i], thanks: 'So you are the one they sent. Good. Sit a moment, then let us talk about work.' });
  delve.forEach(([boss, name, brief, thanks, guard], i) => {
    const zone = [1, 3, 5][i],
      z = zones[zone],
      xp = 260 + z.level * 60;
    add({ zone, kind: 'kill', role: 'Warden', after: zone * 3, dungeon: 6 + i, name: guard[2], targets: [guard[0]], need: guard[1], xp, coin: 45 + i * 40, gift: [{ s: 1, l: z.level + 4, q: 3, a: 6 }, { s: 6, l: z.level + 4, q: 3, a: 4 }], brief: guard[3], thanks: guard[4] });
    add({ zone, kind: 'kill', role: 'Warden', after: zone * 3, dungeon: 6 + i, name, targets: [boss], need: 1, xp: xp * 2, coin: 120 + i * 100, elite: true, gift: [{ s: 0, l: z.level + 4, q: 3, a: 6 }, { s: 0, l: z.level + 4, q: 3, a: 3 }, { s: 0, l: z.level + 4, q: 3, a: 5 }], brief, thanks });
  });
  add({ zone: 5, kind: 'kill', role: 'Captain', after: 18 + 5 * 6 + 2, name: 'Winter has wings', targets: ['vyrnath'], need: 1, xp: 1800, coin: 600, elite: true, gift: [{ s: 3, l: 21, q: 3, a: 3 }, { s: 3, l: 21, q: 3, a: 5 }, { s: 3, l: 21, q: 3, a: 6 }], brief: 'I saved this one for last because I hoped I would never have to ask. Vyrnath has woken in the ruins. Do not go alone.', thanks: 'I watched her fall from here. I think the whole world did.' });
  for (const q of list) {
    q.xp = Math.round(q.xp);
    q.coin = Math.round(q.coin);
  }
  return list;
}
export const questCount = 66;
