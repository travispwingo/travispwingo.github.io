// Errands with a fight in them. None of them is only a number to be brought down: something is found, was meant
// for somebody else, or turns out to be other than it looked. A village tells one at a time, and the next one that
// a hero hears is about another beast, in another kind of place, and another kind of work (story/offers.js). How
// they are read stands in errands.js; `from` is the level of a hero who can be asked for the hardest.
export const hunts = [
  // ——— What lay behind it: nests ———
  {
    id: 'count-them-home', move: 'complaint', troubles: ['beasts', 'raiders'],
    cast: { a: { voice: ['gruff', 'plain'] } }, places: { road: { in: 'field', far: [130, 560] } },
    foe: { who: 'beast', at: 'road' }, name: 'Everybody home by dark',
    later: `We walk round by the other side now. It takes longer. Nobody has complained, and I have counted
      that, too.`,
    steps: [
      {
        do: 'slay', at: 'road', need: 4, short: 'driven off', task: 'Defeat 4 {foes} {road}.',
        brief: `They come down to the road at dusk, those {foes}. So I stand at the gate every evening and
          count my people in. I would like to stop counting. Take a good blade, and do not be polite.`,
        thanks: `Everybody home, and I had not finished my bread. Only, my girl was watching from the wall.
          She says that they never ran at anybody. They only ran round and round one spot.`,
      },
      {
        do: 'search', at: 'road', need: 1, look: 'denHollow', thing: 'The trampled spot', verb: 'Look at',
        short: 'spot searched', name: 'Round and round one spot',
        says: [
          `Four small ones in a hollow, all in a heap, asleep. An old one lies behind them, and does not
            take her eyes off you.`,
        ],
        task: 'Look at the trampled spot {road}.',
        brief: `It is not my business what they do at home. But it goes on turning round in my head, and I
          want to eat my supper in peace. You know the place. Go and see what is so special about it.`,
        thanks: `Small ones. So they stood guard. And there I was at my gate, and I called it an attack.
          ...We shall keep off that side until the autumn. We can walk round. They could not.`,
      },
    ],
  },
  {
    id: 'thirty-children-one-pen', move: 'number', troubles: ['feud', 'hunger', 'cold'],
    cast: { a: { voice: ['anxious', 'grand', 'dry', 'gentle'] } },
    places: { road: { in: 'field', far: [130, 620] } }, foe: { who: 'feathered', at: 'road' },
    name: 'Thirty children, one pen',
    later: 'They have all written their names. On paper, on the wall, and on one another.',
    steps: [
      {
        do: 'trophy', at: 'road', need: 5, trophy: 'long quill', short: 'quills',
        task: 'Bring 5 long quills from {foes} {road}.',
        brief: `There are thirty children in the school and one pen. They write one letter each and pass it
          on. It took us until Thursday to spell BUTTER. The {foes} have the best quills, and do not care to
          part with them. Five, please.`,
        thanks: `Five! That is six children to a pen. ...Wait. There is a strip of paper round this one.
          BUTER, it says. That is ours. That is from Tuesday, when somebody had left the window open.`,
      },
      {
        do: 'search', at: 'road', need: 1, look: 'paperNest', thing: 'A nest full of paper',
        verb: 'Look into', short: 'nest found', name: 'Lined with spelling',
        says: [
          `The nest is lined with paper, sheet upon sheet. BUTTR. BUTR. BUTTER. The right ones are in the
            middle, where it is softest.`,
        ],
        task: 'Look for the nest {road} where our paper goes.',
        brief: `Forty sheets have vanished since the summer, and I have made thirty children turn out their
          pockets for it. If those birds are the thieves, then I must say sorry thirty times. Find out for
          me, before I begin.`,
        thanks: `They have kept them all? And the right ones are in the middle? I read that out in class.
          You should have seen their faces. We shall write them something longer next week. We might try
          CUCUMBER.`,
      },
    ],
  },
  {
    id: 'the-landlady', move: 'name', from: 24, troubles: ['beasts', 'hunger', 'missing'],
    cast: { a: { voice: ['plain', 'gruff', 'dry'] } },
    places: { wood: { in: 'field', far: [180, 760] }, edge: 'edge' },
    beast: { name: 'The Landlady', at: 'wood' },
    name: 'The Landlady',
    steps: [
      {
        do: 'hunt', at: 'wood', task: 'Defeat the Landlady {wood}.',
        brief: `The Landlady, we call her, for we live here only as long as she likes. She took eleven cows
          this year, and two men who went after the cows. My grandfather was afraid of her mother. I am
          tired of paying rent.`,
        thanks: `She is dead? The Landlady? ...And why do you look like that? You have something under your
          coat. What did she have in there?`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'What she had in there', short: 'decided',
        task: 'Show {a.full} in {town} what you found, and decide.',
        ask: `Only one. And it cannot even see yet. It has put its nose into your hand, and now your hand
          cannot move. I know what my neighbours would say. What do you say?`,
        answers: [
          {
            say: 'Raise it here, behind a good fence.', cost: 'It will grow.', mark: ['gateSmall', 'edge'],
            end: `It will grow. People say that about children, too. ...I have a cow that lost her calf to
              that mother. We shall put the two of them in one stable, and see what they make of it.`,
            later: 'It is as high as my belt now. It sleeps beside the cow, and it is afraid of the geese.',
          },
          {
            say: 'Carry it over the hills, far from here.', cost: 'There are cows on the other side as well.',
            mark: ['cairn', 'edge'],
            end: `Over the hills. That is what my grandfather did with the mother. He told me so when he was
              dying, and he was still not sure. ...I shall walk with you as far as the ridge.`,
            later: `I go up to the ridge now and then, and look over. I hope that nothing looks back. I also
              hope that something does.`,
          },
        ],
      },
    ],
  },
  // ——— What was meant for something else: traps, bait, lights ———
  {
    id: 'stern-letter', move: 'boast', troubles: ['hunger', 'beasts'],
    cast: { a: { voice: ['grand'] } }, places: { meadow: { in: 'field', far: [90, 420] } },
    foe: { who: 'beast', at: 'meadow' }, name: 'A stern letter',
    later: 'The turnip has been carved. It looks remarkably like you, for a turnip.',
    steps: [
      {
        do: 'search', at: 'meadow', need: 3, look: 'trapShut', thing: 'Sprung trap', apart: 6,
        short: 'traps looked at',
        says: [
          'In the trap there is a boot. It is a left boot.',
          'In the trap there is a hat, and a very rude note.',
          'In the trap there is half a letter. It has been chewed.',
        ],
        task: 'Look into the 3 traps {meadow}.',
        brief: `This garden has fed {town} for sixty years! This week it fed {foes}. I wrote them a stern
          letter and nailed it to a post. They ate the letter. They ate the post. So I set three traps. Go
          and see whom I have caught.`,
        thanks: `That is the boot of the reeve. And that is my own brother’s hat. And not one of the {foes}!
          They have walked round my traps as if they could read. They CAN read. They have read my letter.`,
      },
      {
        do: 'slay', at: 'meadow', need: 4, short: 'answered', task: 'Defeat 4 {foes} {meadow}.',
        name: 'The second letter',
        brief: `Enough paper! You will be the second letter. Four of them should be sufficient, and those
          will pass it on to the rest. And should you meet a man with one boot, then you have never heard of
          me.`,
        thanks: `Victory! I shall have it carved into something. Nothing large. A turnip, perhaps. We have
          one left.`,
      },
    ],
  },
  {
    id: 'it-took-the-trap', move: 'confession', troubles: ['beasts', 'cold', 'missing'],
    cast: { a: { voice: ['dry', 'plain', 'anxious', 'gentle'] } },
    places: { field: { in: 'field', far: [160, 700] } }, beast: { name: 'Clank', at: 'field' },
    name: 'It was meant for a marten',
    later: 'I have caught the marten. It was in the kitchen the whole time.',
    steps: [
      {
        do: 'scout', at: 'field', to: null, short: 'trail followed',
        task: 'Follow the furrow that leads out {field}.',
        brief: `I set a trap for a marten. A marten is this long. Last night something stepped into it, and
          walked off with the trap, and with the post that it was chained to. How far did it get? Look, and
          do not go too close.`,
        thanks: `The post has ploughed a furrow through everything, as straight as a road. It ends at a
          bush. Behind the bush something turns over in its sleep, and it goes: clank.`,
      },
      {
        do: 'hunt', by: null, to: 'a', at: 'field',
        name: 'It goes clank', task: 'Defeat Clank {field}.',
        thanks: `My trap! It is quite flat. ...No, it is round now. I shall hang it over the door, and
          underneath I shall write MARTEN. And I am going to need a larger mouse for the cat.`,
      },
    ],
  },
  {
    id: 'the-evening-walk', move: 'object', troubles: ['fire', 'shadow', 'unquiet'],
    cast: { a: { voice: ['dry', 'gentle', 'grand'] } }, places: { wood: { in: 'field', far: [120, 560] } },
    foe: { who: 'odd', at: 'wood' }, name: 'The end of my evening walk',
    later: 'I have had my walk. Nothing walked beside me. It was a little dull, and I was grateful.',
    steps: [
      {
        do: 'light', at: 'wood', need: 3, look: 'firePotOut', then: 'firePot', thing: 'Cold fire pot',
        apart: 5, short: 'fires lit', task: 'Light the 3 fire pots {wood}.',
        brief: `This stick has been round {town} with me every evening for twenty years. Now there are
          {foes} {wood}, and it stands in its corner and looks at me. They come to a fire, I am told. Light
          three, then we need not go looking.`,
        thanks: `Three fires. And do you see that, out there between the trunks? They want to know who has
          moved in. The stick has noticed it as well.`,
      },
      {
        do: 'slay', at: 'wood', need: 4, short: 'put to rest', task: 'Defeat 4 {foes} {wood}.',
        name: 'Whoever comes to the fire',
        brief: `Now you only have to stand where it is bright, and wait. I would come along, but somebody
          has to hold the stick. It is hard to be looked at by a stick. Four of them, I think.`,
        thanks: `Then we shall go out tonight, the stick and I. It has been pretending to be asleep, but I
          saw it move.`,
      },
    ],
  },
  {
    id: 'tulip-and-i', move: 'boast', troubles: ['beasts', 'feud'],
    cast: { a: { voice: ['grand', 'gentle', 'dry'] } }, places: { wood: { in: 'field', far: [180, 740] } },
    beast: { name: 'Tulip', at: 'wood' }, name: 'Tulip and I',
    later: 'The book sells better than ever. People like an honest ending.',
    steps: [
      {
        do: 'gather', at: 'wood', need: 4, look: 'herb', thing: '{herb}', short: 'handfuls picked',
        task: 'Pick 4 handfuls of {herb} {wood}.',
        brief: `I wrote TULIP AND I, or how to raise a wild beast by kindness alone! Tulip has grown since.
          She has eaten the printer’s cart, with the whole second edition. She only comes to the smell of
          {herb}. That is chapter three. Pick some.`,
        thanks: `That is the smell! It takes me right back. She was as long as my shoe, and she slept in my
          hat. Chapter one has a picture of it. She has eaten all of the pictures.`,
      },
      {
        do: 'hunt', at: 'wood', task: 'Defeat Tulip {wood}.',
        name: 'The last chapter',
        brief: `Put it into your hat, and stand still. She will come. She has always come when one called.
          And when she lays her head to one side, then please think of the printer, and not of the hat. It
          pains me. Go.`,
        thanks: `Poor Tulip. She always came when I called. That was the trouble. There will have to be a
          last chapter: ON FENCES.`,
      },
    ],
  },
  // ——— Trails, and what limps along them ———
  {
    id: 'old-patience', move: 'name', troubles: ['beasts', 'hunger'],
    cast: { a: { voice: ['dry', 'plain', 'gruff'] } }, places: { wood: { in: 'field', far: [180, 740] } },
    beast: { name: 'Old Patience', at: 'wood' },
    name: 'Old Patience',
    later: `The dogs went up there to look. They came home by the short way, quite cheerful, like people
      after a funeral.`,
    steps: [
      {
        do: 'search', at: 'wood', need: 3, look: 'pawPrint', thing: 'Place where it lay', verb: 'Read',
        apart: 9, short: 'places read',
        says: [
          'Here it has lain for a long time. The grass is worn down to the earth.',
          'Three paws in the mud, and a long scratch where the fourth should be.',
          'From here you can see the road, the gate, and the bench by the well.',
        ],
        task: 'Read the 3 places {wood} where Old Patience lay.',
        brief: `Nine dogs have gone up after Old Patience. Nine dogs came home slowly, by another road, and
          will not talk about it. It does not hunt us. It waits, and sooner or later we walk by. Find out
          how it chooses its places.`,
        thanks: `Three paws? So that is why it waits. It cannot run. And we took it for wisdom! We have been
          afraid of its patience for all these years, and it only had a bad leg.`,
      },
      {
        do: 'hunt', at: 'wood', task: 'Defeat Old Patience {wood}.',
        name: 'It cannot run',
        brief: `Then somebody has to go up who does not wait until it is his turn. It is no less dangerous
          for that. It is only a little more like us. I should be glad if it were over quickly, for both of
          you.`,
        thanks: `So it was you who came by, this time. I hope that it was surprised. We never once managed
          to surprise it.`,
      },
    ],
  },
  {
    id: 'the-hoe', move: 'boast', from: 14, troubles: ['raiders', 'fire', 'feud'],
    cast: { a: { voice: ['gruff', 'dry', 'grand', 'plain'] } },
    places: { road: { in: 'road', far: [180, 720] } },
    beast: { name: 'Limping Harl', who: 'folk', at: 'road' },
    name: 'He limps, and that was me',
    later: 'I have hung up the hoe. Then I took it down again. The beans do not care what it has done.',
    steps: [{
      do: 'hunt', at: 'road', task: 'Defeat Limping Harl {road}.',
      brief: `He drags his left foot, Limping Harl, and that was me! He had me by the collar, and I had a
        hoe. Every year since then he burns down a barn of ours. I am seventy. He is {road}. It would be my
        turn.`,
      thanks: `Did he say anything? ...He asked whether the one with the hoe was still alive? And you said
        yes? And then? ...He laughed. Fifty years. I do believe that I was the last one who had ever seen
        him run.`,
    }],
  },
  {
    id: 'bell-on-its-neck', move: 'question', troubles: ['shadow', 'unquiet', 'missing', 'fire'],
    cast: { a: { voice: ['plain', 'anxious', 'gentle'] }, b: {} },
    places: { wood: { in: 'field', far: [180, 740] } }, beast: { name: 'Bellwether', at: 'wood' },
    name: 'It wears a bell',
    later: `{b} has hung the bell on the gate. It rings a little when nobody is there. We all say good
      evening to it.`,
    steps: [
      {
        do: 'hunt', at: 'wood', task: 'Defeat Bellwether {wood}.',
        brief: `Who puts a bell on a thing like that? You hear it at night, going round us in a wide ring.
          Ting, and then nothing, and ting, a little nearer. Somebody was fond of it once. That does not
          help us now.`,
        thanks: `Is that the bell? There is something scratched into it. GOOD GIRL, it says. ...I know that
          G. Nobody else in {town} makes a G like that.`,
      },
      {
        do: 'deliver', to: 'b', name: 'Good girl', short: 'bell brought',
        task: 'Bring the bell to {b.full} in {town}.',
        brief: `Fifteen years ago something small got out of {b}’s yard. {B.he} never talks about it. But
          {b.his} gate has been standing open ever since, day and night, in any weather. Bring {b.him} the
          bell. I cannot do it.`,
        thanks: `GOOD GIRL. I scratched that in with a nail, when she still fitted into my hat. Every night,
          you say? Always round and round? ...Then she was not hunting. She was looking for the gate.`,
      },
    ],
  },
  {
    id: 'the-short-way', move: 'number', troubles: ['missing', 'raiders', 'beasts'],
    cast: { a: { voice: ['anxious'] } }, places: { wood: { in: 'field', far: [160, 700] } },
    foe: { who: 'any', at: 'wood' }, name: 'Four hours by the hill',
    later: 'Forty minutes, there and back. I ran part of it, but only because I wanted to.',
    steps: [
      {
        do: 'slay', at: 'wood', need: 5, short: 'cleared away',
        task: 'Clear 5 {foes} off the short way {wood}.',
        brief: `Forty minutes, that is the short way. Round by the hill it is four hours. Nobody takes the
          short way, because of the {foes}. I counted seven of them, from rather far off, and then I counted
          my steps home. It was eight hundred.`,
        thanks: `It is clear? Then I have told everybody. They nodded, and they thanked me, and then they
          went round by the hill. Nobody wants to be the first. I do not either, to be honest.`,
      },
      {
        do: 'light', at: 'wood', need: 2, look: 'roadLampOut', then: 'roadLamp', thing: 'Old lamp', apart: 12,
        short: 'lamps lit', task: 'Light the 2 old lamps {wood}.',
        name: 'Nobody wants to be first',
        brief: `There used to be two lamps in there. If they were burning, one would always see the next
          one, and then it would only be a short way twice over. That much I could manage. Would you light
          them?`,
        thanks: `There was a whole procession last night! All of them with baskets, and all very loud, so
          that nobody should notice how fast they were walking. And I went in front. For the first ten
          steps, but I did.`,
      },
    ],
  },
  // ——— The dead, and what they want ———
  {
    id: 'standing-in-the-field', move: 'name', troubles: ['unquiet', 'shadow'],
    lands: ['larkmoor', 'violet', 'frost', 'mistfen', 'hearthvale', 'oldwood', 'gullmark'],
    cast: { a: { voice: ['gentle', 'anxious'] } }, places: { field: { in: 'field', far: [140, 620] } },
    foe: { who: 'dead', at: 'field' }, name: 'They only stand there',
    later: 'I slept. In the morning I took my grandmother her tea, as I used to, and poured it on the grass.',
    steps: [
      {
        do: 'slay', at: 'field', need: 4, short: 'laid to rest', task: 'Lay 4 {foes} to rest {field}.',
        brief: `They get up at night and stand about {field}. They do no harm. My grandmother lies out
          there, and I have not dared to look if she is among them. Please let them lie down again. Gently,
          if you can.`,
        thanks: `And none of them had a blue scarf? You looked. You are sure. Thank you. ...But why did they
          get up? They have been quiet for a hundred years.`,
      },
      {
        do: 'tend', at: 'field', need: 3, look: 'stonePile', then: 'laidStone', thing: 'Taken stones',
        verb: 'Lay', apart: 4, short: 'stones laid',
        name: 'It was only for the pigs', task: 'Lay the 3 heaps of stones back {field}.',
        brief: `My uncle fetched stones from out there, for his new pigsty. They were only lying about, he
          says. He is a good man, but he does not think. I have made him bring them back. Lay them where
          they were. You know the place.`,
        thanks: `Now it is quiet. There is a draught in the pigsty, and my uncle has not said one word about
          it. He went out there himself after dark, and took his hat off at the gate. Nobody has asked him
          what he said.`,
      },
    ],
  },
  {
    id: 'at-ease', move: 'confession', from: 20, troubles: ['unquiet', 'cold', 'shadow'],
    lands: ['frost', 'gullmark', 'mistfen', 'larkmoor', 'violet', 'wolfpine', 'cloudsteps'],
    cast: { a: { voice: ['plain', 'gruff', 'gentle', 'dry'] } },
    places: { shore: { in: 'shore', far: [120, 720] } }, foe: { who: 'dead', at: 'shore' },
    name: 'The captain stood on the bank',
    later: `The boots were gone in the morning, all four pairs. And there was not one print that led back to
      the water.`,
    steps: [
      {
        do: 'tend', at: 'shore', need: 4, look: 'bootsOff', then: 'bootsWaiting', thing: 'Dry boots',
        verb: 'Put out', apart: 4, short: 'pairs put out', task: 'Set out the 4 pairs of dry boots {shore}.',
        brief: `My grandfather was their captain. One day in March he sent them over the ice, and he himself
          stood on the bank. They are still marching. My grandmother always put out dry boots for them. I
          have stopped doing it, and they have noticed.`,
        thanks: `Good. So now they have been told that you come from us. It will not stop them. Nobody ever
          said to them that they may stop. But they will know.`,
      },
      {
        do: 'slay', at: 'shore', need: 5, short: 'dismissed', task: 'Defeat 5 {foes} {shore}.',
        name: 'Somebody has to dismiss them',
        brief: `Now somebody must dismiss them. From me they would not take it, for I have his voice. So you
          will have to do it the hard way. And if there is one with a lantern, at the end, then please
          salute first.`,
        thanks: `Did he salute back? ...At ease. That is what he should have told them. Two words. He said
          them in his sleep, my grandmother used to tell me, until he was ninety. At ease. At ease.`,
      },
    ],
  },
  // ——— People ———
  {
    id: 'spelled-wrong', move: 'complaint', troubles: ['raiders', 'feud'],
    cast: { a: { voice: ['dry', 'grand'] } }, places: { road: { in: 'road', far: [170, 700] }, edge: 'edge' },
    foe: { who: 'folk', at: 'road' }, name: 'Pay hear',
    steps: [
      {
        do: 'slay', at: 'road', need: 4, short: 'turned out', task: 'Drive off 4 {foes} {road}.',
        also: [['tollSign', 'road']],
        brief: `There are men {road} who ask for a toll. They have a sign. It says PAY HEAR. I would have
          given them the coppers. It is the sign that I cannot walk past. Teach them something, would you?`,
        thanks: `Gone, all of them but one. He is standing outside with his hands up, and with a pot of
          paint in one of them. It is the one who wrote the sign. He wants to know what is wrong with it.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'What is wrong with it', short: 'decided',
        task: 'Tell {a.full} in {town} what to do with the painter.',
        ask: `He has drawn an ear beside it. A very good ear! He thought that people would then understand.
          I had prepared something severe to say, and now I cannot find it. What shall I do with him?`,
        answers: [
          {
            say: 'Put him in the school, in the front row.', cost: 'A robber beside the children.',
            mark: ['signpost', 'edge'],
            end: `In the front row. Between the twins? They will eat him alive. ...He has asked whether he
              may keep the paint. I must say, he holds a brush far better than I hold a class.`,
            later: `He has painted us a new signpost. Every word on it is right. He came back at night with
              a candle, to make sure.`,
          },
          {
            say: 'Let him go. He has had his lesson.', cost: 'He will do it again somewhere.',
            mark: ['guardPost', 'edge'],
            end: `Yes. That is only proper. ...At the door he turned round and asked me how one spells ROAD.
              I told him. I could not help it. Then he asked about BRIDGE.`,
            later: `There is a new toll out on the far road, I hear. PAY HERE, it says. I was proud, for a
              moment.`,
          },
        ],
      },
    ],
  },
  {
    id: 'the-same-three-notes', move: 'object', only: ['raiders'], troubles: ['raiders'],
    cast: { a: { voice: ['gruff', 'dry', 'grand', 'plain'] }, b: {} },
    places: { road: { in: 'field', far: [160, 700] } }, foe: { who: 'folk', at: 'road' },
    name: 'The same three notes',
    later: '{b} plays every evening now. It is a robber’s tune. Officially none of us has noticed.',
    steps: [
      {
        do: 'slay', at: 'road', need: 5, short: 'driven off',
        task: 'Take the fiddle from 5 {foes} {road}.',
        brief: `This nail is where the fiddle used to hang. They took the salt, and they took the flour. I
          can forgive that. But they are PLAYING it! Every night, out there {road}, always the same three
          notes. Get it away from them.`,
        thanks: `There it is. ...They have put a new string on it. A good one. Hm. Well. It seems that one
          can be a robber, and still know what a fiddle needs.`,
      },
      {
        do: 'deliver', to: 'b', name: 'Tuned higher', short: 'fiddle brought',
        task: 'Bring the fiddle to {b.full} in {town}.',
        brief: `It belongs to {b}. {B.he} does not miss it at all. {B.he} tells us so every evening, always
          at the hour when {b.he} used to play. You take it over there. I would only stand in the doorway
          and grin.`,
        thanks: `I had quite forgotten about it. ...May I? They have tuned it higher. That is wrong. No,
          wait. That is not wrong at all. Thirty years I have played it, and I have to learn that from
          thieves.`,
      },
    ],
  },
  {
    id: 'new-helmets', move: 'refusal', troubles: ['raiders', 'beasts', 'shadow'],
    cast: {
      a: {
        voice: ['gruff', 'gentle', 'anxious'],
        roles: [
          'Warden', 'Watchman', 'Watchwoman', 'Reeve', 'Schoolmaster', 'Schoolmistress', 'Stable master',
          'Drover', 'Trapper', 'Forester',
        ],
      },
    },
    places: { road: { in: 'field', far: [120, 600] }, square: 'square' }, foe: { who: 'any', at: 'road' },
    name: 'They have new helmets',
    later: 'The one with the scratch has asked if there could be another scratch.',
    extras: {
      r: {
        name: 'Corin Sedge', garb: 'Watchman', at: 'square', from: 1,
        hums: [
          'Look. Here. No, here. You have to look from the side.',
          'It does not hurt at all. It does hurt a little.',
        ],
      },
    },
    steps: [
      {
        do: 'slay', at: 'road', need: 5, short: 'thinned out', task: 'Defeat 5 {foes} {road}.',
        brief: `The young ones stay here, and that is that. They have new helmets, and they have asked me
          three times today. Go first, and see to five of the {foes}. Leave them a small one or two. They
          have so looked forward to it.`,
        thanks: `They came back singing. One of them has a scratch, and has shown it to everybody, twice.
          You were never out there. Do you understand me?`,
      },
      {
        do: 'hear', to: 'r', name: 'The one with the scratch', short: 'heard',
        task: 'Hear Corin Sedge in {square} tell his story.',
        brief: `He is standing in {square}, and he has told it to everybody but you. If you walk past him,
          he will notice. So let him tell it to you, too. And remember, you do not even know what {foes}
          look like.`,
        thanks: `There were nine of them! And I went like this, and it went like that, and it looked at me,
          and I thought of my mother. ...You have mud on your boots. That is the red mud from up there. It
          was you. You left us the small one. ...Please, not a word of it out there.`,
      },
    ],
  },
  // ——— What is left to be done afterwards ———
  {
    id: 'the-notice', move: 'object', troubles: ['beasts', 'raiders', 'missing'],
    cast: {
      a: {
        voice: ['grand', 'dry', 'anxious'],
        roles: [
          'Warden', 'Reeve', 'Watchman', 'Watchwoman', 'Schoolmaster', 'Schoolmistress', 'Innkeeper',
          'Quartermaster', 'Storekeeper', 'Bell ringer',
        ],
      },
    },
    places: { field: { in: 'field', far: [200, 760] }, board: 'board' },
    beast: { name: 'The Eleven-Year Guest', at: 'field' },
    name: 'The oldest notice',
    steps: [
      {
        do: 'hunt', at: 'field', task: 'Defeat the Eleven-Year Guest {field}.',
        brief: `That notice has hung on the board for eleven years. The writing has been renewed four times,
          and the reward twice. The beast has not been renewed at all, and it is still very well. I only
          want to take down that nail.`,
        thanks: `The nail is out. Eleven years! And now there is a pale square on the board, and people
          stand in front of it with proposals. Nobody warned me about that.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'The pale square', short: 'decided',
        task: 'Tell {a.full} in {town} what should hang on the board.',
        ask: `One of them wants to hang up his poem. It has eleven verses, one for each year. Quickly,
          before he comes back. What goes there?`,
        answers: [
          {
            say: 'The names of those it took.', cost: 'Somebody will have to read them out.',
            mark: ['candleRow', 'board'],
            end: `The names. Yes. There are four. I wrote that notice, you know, all four times, and every
              time I knew one more. It is odd. The writing will be the same.`,
            later: `People stop at the board now and take off their hats. Even the poet. He asked if he
              might cut the hedge there.`,
          },
          {
            say: 'Nothing. Let them look at it.', cost: 'The poet will be offended.',
            mark: ['benchLamp', 'board'],
            end: `Nothing. A place where nothing is wrong! We have never had that. ...I shall draw a thin
              line round it, so that people know that it is meant.`,
            later: `They bring visitors to see it. HERE IS NOTHING, they say. And then they look at it
              together for a while.`,
          },
        ],
      },
    ],
  },
  {
    id: 'the-ram', move: 'confession', troubles: ['beasts', 'cold'],
    cast: { a: { voice: ['gentle', 'gruff'] } },
    lands: [
      'hearthvale', 'larkmoor', 'cloudsteps', 'wolfpine', 'tawnyreach', 'frost', 'blossom', 'amberwood',
      'gullmark',
    ],
    places: { meadow: { in: 'field', far: [180, 740] } }, beast: { name: 'Ram-Taker', at: 'meadow' },
    name: 'Nobody liked the ram',
    later: `One of the lambs has knocked down a fence. It looked so proud. I had to go behind the barn for a
      moment.`,
    steps: [
      {
        do: 'hunt', at: 'meadow', task: 'Defeat Ram-Taker {meadow}.',
        brief: `It took the ram. Nobody liked the ram. He knocked down two fences and the reeve. But he
          stood between that thing and the lambs until it got light, and then only the lambs were left. I
          liked him. So. Now you know.`,
        thanks: 'Good. I went and told the lambs. They were not interested. He would have been furious.',
      },
      {
        do: 'gather', at: 'meadow', need: 4, look: 'woolTuft', thing: 'Grey wool', short: 'tufts gathered',
        apart: 7, name: 'He rubbed himself on every post', task: 'Gather 4 tufts of his wool {meadow}.',
        brief: `There is one thing more. He rubbed himself on every post out there, the old villain, and his
          wool is still hanging on them. Bring me some of it. The grey wool, that was his. It is for a... it
          is for something.`,
        thanks: `That is him, all right. It scratches! I strewed it where the lambs sleep. They sniffed, and
          then they lay down on it, all in one heap. Do not look at me like that.`,
      },
    ],
  },
  {
    id: 'hit-its-pride', move: 'confession', troubles: ['beasts', 'hunger'],
    cast: { a: { voice: ['plain', 'dry', 'anxious'] } },
    places: { field: { in: 'field', far: [100, 480] }, house: { in: 'house', of: 'a' } },
    foe: { who: 'beast', at: 'field' }, name: 'I only hit its pride',
    later: 'It comes at seven. I read to it. It does not care for poems.',
    steps: [
      {
        do: 'slay', at: 'field', need: 4, short: 'sent away', task: 'Defeat 4 {foes} {field}.',
        brief: `Once I shot at one of the {foes}. I missed, and hit its pride. Now it comes every night,
          with four others, and they look in at my window. I have said sorry through the glass. By day they
          lie {field}.`,
        thanks: `Four, you say. Then the fifth is still out there. That will be the old one. I am almost
          glad. We have got so used to one another. It is only the shutters that I am sorry about.`,
      },
      {
        do: 'mend', at: 'house', need: 2, look: 'shutter', then: 'shutterWhole', thing: 'Leaned-on shutter',
        short: 'shutters mended', name: 'The fifth one', task: 'Mend the 2 shutters at {house}.',
        brief: `They leaned on them so long that both shutters have given up. I would do it myself, but not
          with my back to the garden. If something breathes down your neck, just go on hammering. It is only
          the old one. It wants to see.`,
        thanks: `Did it come? I saw it through the gap. It looked at the shutters, and it looked at you, and
          then it lay down under the window like a dog. I have put out a dish. I believe that we are even.`,
      },
    ],
  },
  {
    id: 'one-sleeve', move: 'name', troubles: ['cold', 'feud'],
    cast: {
      a: { voice: ['dry', 'plain', 'gentle'] }, b: { tie: ['spouse', 'sibling', 'cousin', 'neighbour'] },
    },
    places: { wood: { in: 'field', far: [130, 620] } }, foe: { who: 'furred', at: 'wood' },
    name: 'A coat with one sleeve',
    later: '{b} is wearing it. {B.he} has told six people today how heavy it is.',
    steps: [
      {
        do: 'trophy', at: 'wood', need: 5, trophy: 'thick pelt', short: 'pelts',
        task: 'Bring 5 thick pelts from {foes} {wood}.',
        brief: `My {b.tie}’s coat has one sleeve left. {B.he} says that it airs {b.him}. Five thick pelts,
          and I can put the argument to {b.his} back. The {foes} have plenty, and they never say thank you
          for theirs.`,
        thanks: 'Good, thick stuff. Hold out your arm. No, further. You are about the size of the argument.',
      },
      {
        do: 'deliver', to: 'b', name: 'Two whole sleeves', short: 'coat brought',
        task: 'Bring the coat to {b.full} in {town}.',
        brief: `There, it is only pinned, but it will hold. You take it to {b}. From me {b.he} would not
          take it, there would be no need. {B.he} cannot say no to a stranger. {B.he} was too well brought
          up.`,
        thanks: `For me? There was no... ah. You are a stranger. {a} has thought of everything. It is far
          too heavy. It is the best coat I have ever had on. The second part stays between us.`,
      },
    ],
  },
  {
    id: 'a-veil', move: 'object',
    cast: {
      a: { voice: ['gentle', 'dry', 'gruff'] },
      b: { woman: true, voice: ['dry', 'plain', 'gentle', 'grand'] },
    },
    places: { wood: { in: 'field', far: [130, 620] } }, foe: { who: 'webbed', at: 'wood' },
    name: 'What a veil is made of',
    steps: [
      {
        do: 'trophy', at: 'wood', need: 5, trophy: 'spool of silk', short: 'spools',
        task: 'Take 5 silk spools from {foes} {wood}.',
        brief: `This is half a wedding veil. There is no thread finer than what the {foes} spin, and none
          that is harder to come by. Five spools. The bride is not to know what it is until she has worn it
          for a year.`,
        thanks: `Look, it holds the light and lets go of the dust. Not one word to {b}, for she is the
          bride. If she asks you, say: goats.`,
      },
      {
        do: 'judge', to: 'b', name: 'If she asks you', short: 'answered',
        task: 'Bring the veil to {b.full} in {town}.',
        brief: `Here it is, in a clean cloth. She will hold it against the window, and she will ask you, for
          she is no fool. Goats, remember. White goats, from very far away. I shall be behind that door,
          with a pillow over my face.`,
        ask: `It shines like the inside of a shell. No goat has ever looked like this. You have been out in
          the wood for it, there is a leaf in your hair. So tell me. What is it?`,
        answers: [
          {
            say: 'Spiders. It will hold for ever.', cost: 'She knows what she is wearing.',
            end: `Spiders. ...How many legs? No. Do not. And it will really hold? Then I shall wear it.
              There ought to be something like that in a marriage. Something that one would not have thought
              of oneself.`,
            later: `She wore it. In church she leaned over to me and said: eight. I have never laughed so
              much on my knees.`,
          },
          {
            say: 'Goats. White ones, from far away.', cost: 'A lie, for one year.',
            end: `Goats. And you looked me straight in the eye. Very well. In a year I shall ask you again,
              and there will be cake, and you will be ashamed of yourself in front of everybody.`,
            later: `She has begun to ask visitors where one can see these goats. Three people have told her
              that they have been there.`,
          },
        ],
      },
    ],
  },
  {
    id: 'the-warm-floor', move: 'boast', troubles: ['cold', 'sickness'], only: ['cold', 'sickness', 'hunger'],
    cast: { a: { voice: ['grand', 'anxious'] } },
    places: { wood: { in: 'field', far: [130, 620] }, square: 'square' }, foe: { who: 'furred', at: 'wood' },
    name: 'The warmest floor of all',
    later: 'Ten of them slept on it last night. I had to climb over a bishop, or a very clean goat.',
    steps: [
      {
        do: 'trophy', at: 'wood', need: 5, trophy: 'winter hide', short: 'hides',
        task: 'Bring 5 winter hides from {foes} {wood}.',
        brief: `Nobody in {land} shall sleep on a cold floor while I have a floor! I have announced it.
          Afterwards I knelt down and felt the floor. Five good hides from the {foes} would save my word,
          and a number of toes.`,
        thanks: `Lie down on that. Go on, lie down! You see? I always knew that I was a generous person.
          Only, nobody has come. They are ashamed of their cold feet, that is what it is.`,
      },
      {
        do: 'light', at: 'square', need: 4, look: 'candleOut', then: 'candleLit', thing: 'Cold candle',
        apart: 3, short: 'candles lit', name: 'So that it looks like a feast',
        task: 'Light the 4 candles in {square}.',
        brief: `Nobody knocks at a door and says that he is freezing. But if there were lights in {square},
          all the way to my house, then it would be a feast! One may go to a feast. Then one has simply
          followed the lights.`,
        thanks: `They came! All quite by chance, they said. They had only seen the lights. Eleven people,
          and each of them happened to have his blanket with him. We have agreed that it is a feast.`,
      },
    ],
  },
  {
    id: 'only-a-hat', move: 'object', troubles: ['beasts', 'missing', 'unquiet'],
    cast: { a: { woman: true, voice: ['gentle', 'dry', 'plain', 'anxious'] } },
    places: { wood: { in: 'field', far: [120, 600] } }, foe: { who: 'any', at: 'wood' },
    name: 'It is only a hat',
    later: 'He wears it indoors as well. There is an egg in it. We all walk round him very carefully.',
    steps: [{
      do: 'slay', at: 'wood', need: 5, short: 'driven off', task: 'Defeat 5 {foes} {wood}.',
      brief: `On a branch {wood} hangs my husband’s hat. The wind took it, and then the {foes} came, and he
        told me: let it go, it is a hat. He has sat at the window ever since. Drive them off. I shall get
        the hat myself.`,
      thanks: `I went with a long pole, and I sang all the way. Here it is. A bird has lived in it. He says
        that this has improved it.`,
    }],
  },
];
