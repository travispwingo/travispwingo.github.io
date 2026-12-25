// Lines about what a village lives on: bread, water, warmth and work. How a tale is read stands in
// tables/errands.js. A line has a name of its own, a turn, and an answer that changes how it ends: `if` belongs to
// one answer only, `mark` and `later` to the ending. `ask` is what the one says who waits for the answer.
export const hearth = [
  {
    id: 'winter-stores', line: 'Winter stores', move: 'complaint', troubles: ['hunger', 'cold'],
    cast: { a: { voice: ['dry', 'anxious', 'gentle', 'plain'] } },
    places: { cellar: 'cellar', barn: { in: 'field', far: [90, 420] } },
    extras: {
      k: { name: 'Pip Carrow', called: 'Girl with a Jar', known: 2, garb: 'Child', at: 'barn', woman: true, small: true, from: 1,
        hums: ['I can count to a hundred. After that I begin again.',
          'You may stay, if you do not step in the hay.',
          'He snores. Do not tell him that I said so.'] },
      m: { name: 'Tam Sorrel', called: 'Hurt Man', known: 5, at: 'barn', sits: true, off: 3.2, from: 1,
        hums: ['It only hurts when I laugh. So it hardly hurts.',
          'I have told her not to come. I have not told her very loudly.'] },
    },
    steps: [
      {
        do: 'search', at: 'cellar', need: 3, look: ['jars', 'flour', 'cheese'], apart: 1.7, short: 'places searched',
        thing: ['Row of jars', 'Spilt flour', 'Half a cheese'], name: 'Half a cheese',
        says: ['Two jars are gone from the lowest shelf. Nobody has touched the one above it, where the good plums are.',
          'Small footprints in the flour, in and out. One of the shoes has a hole in it.',
          'The cut is crooked, and the rest has been wrapped up again, as if it were asleep.'],
        task: 'Search {cellar} for signs of the thief.',
        brief: `Somebody is stealing from the winter store. Two jars of plums, a blanket, half a cheese. The other half
          has been wrapped up again, and that is the part that worries me.`,
        thanks: `Cannot reach the second shelf. Oh. Then leave the big boots off when you go after them. If you frighten a
          child on my stairs, I will never hear the end of it from me.`,
      },
      {
        do: 'scout', at: 'barn', to: null, name: 'Flour on the path', short: 'followed', also: [['barn', 'barn']],
        task: 'Follow the small footprints to the barn {barn}.',
        brief: `There is flour on the step, and flour on the path, and it goes out to the old hay barn {barn}. Nobody has
          used it since my father’s time. Go quietly. Look first, and knock afterwards.`,
        thanks: `A girl sits in the straw with a jar in both arms. Beside her lies a man with a raider’s red scarf, and a leg
          that has gone a bad colour. She has been reading to him.`,
      },
      {
        do: 'hear', by: null, to: 'k', name: 'A whole cellar of winter', short: 'heard', also: [['barn', 'barn']],
        task: 'Speak with Pip Carrow in the hay barn {barn}.',
        thanks: `He is not a raider now. He said so. He threw his sword in the pond, and I saw where. He only needs the
          winter, and we have a whole cellar of winter.`,
      },
      {
        do: 'judge', by: 'k', to: 'a', name: 'It is not rats', short: 'told', also: [['barn', 'barn']],
        task: 'Tell {a.full} in {town} who takes the plums.',
        brief: `You are going to tell, are you not? You have the face for it. Then tell it properly. Tell about the leg, and
          that he says thank you for the plums every single time.`,
        ask: 'I can see from your face that it is not rats. Who have I been feeding?',
        answers: [
          {
            say: 'A hurt man, and Pip has been nursing him.', cost: '{a} will decide what becomes of him.',
            end: `A raider. In my father’s barn, on my plums. ...She reads to him? What does she read? No, do not tell me.
              Somebody has to see to that leg, and I have only ever done geese.`,
            mark: ['barnMended', 'barn'], later: 'That new roofer hums. Nobody hums on a roof unless he means to come down.',
          },
          {
            say: 'Rats. Leave out a second blanket.', cost: 'He stays hidden, and owes you.',
            end: `Rats. With a hole in one shoe. I see. And would these rats have any use for clean linen, and a bottle of the
              strong stuff? I am only asking. It will be on the stairs.`,
            mark: ['barnLamp', 'barn'], later: 'The barn light is on again. We have all agreed that it is the moon.',
          },
        ],
      },
      {
        do: 'tend', at: 'barn', to: 'm', need: 1, look: 'linen', thing: 'Hot water and linen', verb: 'Bind the leg', short: 'leg bound',
        name: 'Hot water and linen', also: [['barn', 'barn']], task: 'Bind the man’s leg in the hay barn {barn}.',
        brief: `The bottle is for the leg. If he wants it for something else, it is for that as well. But be quick. A leg like
          that does not wait until we have all made up our minds.`,
        thanks: `Your water is too hot and your hands are cold, and I have had worse from people who liked me. My name is Tam. I
          can fix a roof, when I can stand.`,
      },
      {
        do: 'deliver', by: 'm', to: 'a', if: 0, name: 'The key to the cellar', short: 'told', also: [['barn', 'barn']],
        task: 'Tell {a.full} in {town} what Tam offers.',
        brief: `Tell the one with the cellar that I can pay. Not now. But I was a roofer before I was a fool, and I have been
          lying here for two weeks, looking at the holes in this one.`,
        thanks: `He can have the loft by the chimney, where I can see him. The girl can have the cellar key. If she is going to
          rob me, she can use the stairs like a person.`,
      },
      {
        do: 'deliver', by: 'm', to: 'a', if: 1, name: 'A taste for plums', short: 'told', also: [['barn', 'barn']],
        task: 'Tell {a.full} in {town} what the rats would like.',
        brief: `Nobody in {town} knows that I am here? Then I had better not hum. Would you say to somebody, in general, that the
          plums were very good? One ought to say that to somebody.`,
        thanks: `Rats, with a taste for plums, and with manners. I have put out the second blanket, and a spoon. I will not have
          rats eating with their fingers.`,
      },
    ],
  },
  {
    id: 'seed-corn', line: 'Seed corn', move: 'number', troubles: ['hunger', 'fire'],
    cast: { a: { voice: ['plain', 'gruff', 'anxious', 'dry'] }, b: { next: true } },
    places: { cellar: 'cellar', road: { in: 'road', to: 'b', far: [150, 640] }, edge: 'edge' },
    steps: [
      {
        do: 'search', at: 'cellar', need: 3, look: ['sackOpen', 'bread', 'bowl'], apart: 1.7, short: 'places searched',
        name: 'They left the bread', thing: ['Open seed sack', 'Row of loaves', 'Empty bowl'],
        says: ['Half of it is gone, measured out with a cup. What is left has been tied up again, with a better knot.',
          'Whoever it was stood right beside them, hungry, and took none.',
          'In the bowl lies a ring. It is thin, and it has been worn for a long time.'],
        task: 'Look round the seed sacks in {cellar}.',
        brief: `Nineteen sacks of seed corn went down into that cellar, and fourteen are there. The thief stood next to the
          bread, and left the bread. I have known thieves all my life, and I do not know that one.`,
        thanks: `A ring? Then that is not a thief. That is somebody who is paying. And nobody pays for seed with a ring, unless
          there is nothing else left to pay with.`,
      },
      {
        do: 'scout', at: 'road', to: null, name: 'Corn in the ruts', short: 'followed', also: [['milestone', 'road']],
        task: 'Follow the spilt corn {road}.',
        brief: `One of the sacks must have had a hole in it. There is corn in the ruts {road}. I would go, but if I find them
          I shall have to say something, and I have not thought of it yet.`,
        thanks: `The trail is thin, for somebody has picked it up again in the dark, corn by corn. There are knee prints beside
          it, large ones and small ones. It ends at a milestone. The stone says: {b.town}.`,
      },
      {
        do: 'hear', by: null, to: 'b', name: 'Five, and not one more', short: 'heard', task: 'Speak with {b.full} in {b.town}.',
        thanks: `Fourteen left? Then we counted right. We would have asked. We did ask, in spring, and our letter came back with a
          stamp on it. So we came at night, and left the ring. It was my mother’s.`,
      },
      {
        do: 'judge', by: 'b', to: 'a', name: 'It is in the ground', short: 'told', task: 'Tell {a.full} in {town} where the seed went.',
        brief: `It is in the ground already. You can have the ground, if you want to dig. Say to {a} whatever you must. But say
          as well that nobody from here has touched the bread.`,
        ask: 'You have been to {b.town}. There is a different mud on you. Well, who was it, and what am I to do about it?',
        answers: [
          {
            say: 'They were starving. Let it grow.', cost: 'Five sacks, and a thin year for you both.',
            end: `A stamp? I know that stamp. It is mine. I put it on everything that looks like asking. ...Five sacks. Take them
              their ring. And I had better learn to open my letters.`,
            mark: ['cornRow', 'edge'], later: 'Two from {b.town} came to help with our harvest. Nobody had asked them. They had brought bread.',
          },
          {
            say: 'Share the harvest, half and half.', cost: 'Two villages must trust each other.',
            end: `Half. They sow, and we sow, and in autumn we count it together. We shall hate it. Good. People who hate a thing
              together have at least begun to talk.`,
            mark: ['tallyPost', 'edge'], later: 'We counted the corn with {b.town}. It took two days. We agreed at the first try, and counted again.',
          },
        ],
      },
      {
        do: 'deliver', to: 'b', if: 0, name: 'Not the price', short: 'ring brought', task: 'Bring the ring back to {b.full} in {b.town}.',
        brief: `Say that it was too small for me. Say that the cat brought it in. Say what you like, but do not come back with it.
          I have looked at that ring for two nights, and it has looked at me.`,
        thanks: `That was the price. ...No, I see. It was not. Would you put it on the table? I cannot take it just now, my hands are
          all over flour. It is your flour. That is the trouble with everything today.`,
      },
      {
        do: 'deliver', to: 'b', if: 1, name: 'Half a stick', short: 'tally brought', task: 'Bring half of the tally stick to {b.full} in {b.town}.',
        brief: `I have cut a notch for every sack, and split the stick down the middle. One half is theirs. When the harvest is in,
          we put them together, and either they fit or somebody has to blush.`,
        thanks: `Half a stick. And {a} has the other half? So neither of us can cheat without the other one seeing it. That is the
          nicest thing that {town} has ever sent us.`,
      },
    ],
  },
  {
    id: 'the-apprentice', line: 'Thirty coats', move: 'boast', troubles: ['cold', 'beasts'],
    cast: {
      a: { voice: ['gruff', 'grand', 'plain', 'dry', 'anxious'], roles: ['Weaver', 'Cobbler', 'Trapper', 'Shepherd', 'Shepherdess', 'Drover',
        'Net mender', 'Storekeeper', 'Quartermaster'] },
      b: { not: ['Warden', 'Innkeeper', 'Flight trainer', 'Reeve', 'Healer', 'Midwife'] },
    },
    places: { wood: { in: 'field', far: [120, 620] }, house: 'house' }, foe: { who: 'furred', at: 'wood' },
    steps: [
      {
        do: 'trophy', at: 'wood', need: 5, trophy: 'winter pelt', short: 'pelts', name: 'Thirty coats by winter',
        task: 'Bring 5 winter pelts from {foes} {wood}.',
        brief: `Thirty coats a year, and never one late, since I could hold a needle! I lack five pelts from the {foes}. {b} would
          go, but {b.he} has work to do. {B.he} has had a great deal of work to do lately.`,
        thanks: 'Put them down. No, over there, by {b}. I do not touch them first any more. It is better for the pelts.',
      },
      {
        do: 'hear', to: 'b', name: 'Whose seams are these?', short: 'heard', task: 'Ask {b.full} in {town} how the coats are coming on.',
        brief: `Go and ask {b} if the work is good this year. {B.he} will say that it is. Then look at {b.his} face for me. I cannot
          see from here whether {b.he} is blushing.`,
        thanks: `It is good. It is... can you keep a thing to yourself? They are my seams. All of them, since the spring. {a}’s hands
          shake so much that {a.he} cannot thread a needle. {A.he} thinks that I have not seen it.`,
      },
      {
        do: 'judge', by: 'b', to: 'a', name: 'Is the work good?', short: 'told', task: 'Tell {a.full} in {town} what you think of the coats.',
        brief: `I do not want the shop. I want {a} to shout at me again. But people say how fine {a.his} work is this year, and I
          stand beside it with my mouth shut. Say something to {a.him}, or say nothing. I can do neither.`,
        ask: 'You have been a long time about it. Well? Is the work good?',
        answers: [
          {
            say: 'It is {b}’s work, and you know it.', cost: '{a} must put down the needle.',
            end: `Yes. I know my own seams, and I have not seen one since the spring. I thought that if I said nothing, {b.he} could go
              on being the helper. It is a good thing to be. Nobody looks at your hands.`,
            mark: ['shopSign', 'house'], later: 'Have you seen the sign? It is dreadful. Everybody who comes by is shown the sign.',
          },
          {
            say: 'It is the best you have ever made.', cost: '{b} stays in the shade.',
            end: `Is it. ...You lie very kindly. I shall tell {b} that you said so, and I shall say it slowly. Then perhaps we shall
              both know that we both know.`,
            mark: ['coatHung', 'house'], later: 'Every coat here has a small crooked stitch inside the collar. Nobody will say whose it is.',
          },
        ],
      },
      {
        do: 'mend', at: 'house', to: 'b', if: 0, need: 1, look: 'signDown', then: 'shopSign', thing: 'New shop sign', verb: 'Hang up',
        short: 'sign hung', name: 'A new sign', task: 'Hang the new shop sign at {house}.',
        brief: `I have painted a sign. It took me four days, and it looks as if a hen had walked over it. It has {b}’s name on it,
          above mine. Hang it up before I find a reason not to.`,
        thanks: `My name is first. And it is all crooked. {a} did that {a.self}, with those hands. I am never going to have it painted
          over. Never.`,
      },
      {
        do: 'deliver', to: 'b', if: 1, name: 'A pattern', short: 'coat brought', task: 'Bring the old coat to {b.full} in {town}.',
        brief: `This is the last coat that I made myself, five winters ago. I kept it back. Tell {b} that it is a pattern, for {b.him}
          to learn from. {B.he} will know what it is.`,
        thanks: `A pattern. Look at the sleeves. They are exactly as long as my arms. I was still growing five winters ago. How did
          {a.he} know how long they would get?`,
      },
    ],
  },
  {
    id: 'the-cure', line: 'Pennies in the well', move: 'complaint', troubles: ['sickness'],
    cast: { a: { voice: ['anxious', 'plain', 'gruff', 'dry', 'grand'] }, b: { roles: ['Healer', 'Herbalist', 'Midwife', 'Tea grower'] } },
    places: { square: 'square', wood: { in: 'field', far: [80, 480] } },
    steps: [
      {
        do: 'search', at: 'square', need: 3, look: ['pail', 'crackStone', 'bagsDrying'], apart: 2.4, short: 'places searched',
        thing: ['Well bucket', 'Loose stone', 'Row of small bags'], name: 'It tastes of pennies',
        says: ['The bucket is clean. It is the rope that is green, from the middle down.',
          'Under the stone hangs a small bag on a string. It smells of mint, and of something behind the mint.',
          'Empty bags, washed, and hung up to dry. Somebody has been doing this for weeks.'],
        task: 'Look round the well in {square}.',
        brief: `The water tastes of pennies, and sixteen people are in bed. I have looked down the well, and it looked up at me,
          and neither of us learned anything. Would you try? You have not drunk from it yet.`,
        thanks: `Mint? In the well? There is only one person here who grows that kind. And {b.he} has not slept since the new moon,
          because of all the sick.`,
      },
      {
        do: 'hear', to: 'b', name: 'Something behind the mint', short: 'heard', task: 'Ask {b.full} in {town} about the bag in the well.',
        brief: `It will be {b}. {B.he} has brought half of this village into the world, or back into it. I do not want to ask {b.him}.
          I do not even want to have thought of it. Please ask gently.`,
        thanks: `That is mine. It is against the cough. One bag a week, so that nobody has to ask, and nobody has to pay. It is a
          good cure. I have written it all... how many are in bed? Since which day?`,
      },
      {
        do: 'gather', at: 'wood', by: 'b', need: 6, look: 'herb', thing: '{herb}', short: 'plants gathered', name: 'Since the first bag',
        task: 'Gather 6 {herb} plants {wood}.',
        brief: `Since the first bag, then. All those nights I sat beside them, and it was me. One thing draws it out again, and that
          is {herb}. Six plants. Please hurry, and please do not say anything yet.`,
        thanks: `That is enough for everybody. Stand there by the door, so that I can see your face while I stir. I am going to count
          the drops out loud. You are going to count along.`,
      },
      {
        do: 'judge', by: 'b', to: 'a', name: 'What was in the water', short: 'told', task: 'Tell {a.full} in {town} what was in the water.',
        brief: `They will be up in two days, and somebody will ask. You may say it, or we can say that it was the rope. I
          have sewn up half of this village. I wonder if they would let me do it again.`,
        ask: 'Half of them are sitting up and want soup! So what was it? You have the look of somebody who knows.',
        answers: [
          {
            say: 'Let {b} tell you {b.self}.', cost: 'It will take all of {b.his} courage.',
            end: `{b}? ...Oh. No, say nothing more. I shall go over there with a chair, and sit down, and be in no hurry at all. That
              is how {b.he} has always done it with us.`,
            mark: ['wellGarland', 'square'], later: '{b} counts the drops out loud now, so that you can count along. It is like a very short song.',
          },
          {
            say: 'It was the rope. It was old.', cost: '{b} carries it alone.',
            end: `The rope. I see. I have used that rope for twenty years, and I never knew that it could blush. Very well. It was the
              rope, and the rope will be more careful.`,
            mark: ['wellGarland', 'square'], later: 'We have a new rope. It is a very good rope. We do not talk about the old one.',
          },
        ],
      },
      {
        do: 'mend', at: 'square', to: 'b', if: 0, need: 1, look: 'ropeOld', then: 'ropeNew', thing: 'Green rope', verb: 'Replace',
        short: 'rope hung', name: 'A new rope', task: 'Hang a new rope on the well in {square}.',
        brief: `A new rope, all the same. For the look of it. And go by {b}’s door afterwards, would you? {B.he} will want to hear that
          somebody has drunk.`,
        thanks: `I told them. All of them, out in the square. It was quiet for a long time. Then old Marta held out her arm, and said that
          her bandage wanted changing. So I changed it.`,
      },
      {
        do: 'mend', at: 'square', to: 'b', if: 1, need: 1, look: 'ropeOld', then: 'ropeNew', thing: 'Green rope', verb: 'Replace',
        short: 'rope hung', name: 'The rope was old', task: 'Hang a new rope on the well in {square}.',
        brief: `Then we had better have a new one, or somebody will wonder. Make a good knot. And when you go by {b}’s door, say that the
          rope is sorry. No. Say that nobody is angry with the rope.`,
        thanks: `They have sent me a cake. FOR ALL YOUR TROUBLE, it says on it. I cut it into sixteen pieces, and carried them round. I
          kept none. It is a start.`,
      },
    ],
  },
  {
    id: 'second-fire', line: 'The second fire', move: 'complaint', troubles: ['fire'], only: ['fire', 'hunger', 'raiders', 'feud'],
    cast: { a: { voice: ['gruff', 'plain', 'anxious', 'dry'] } },
    places: { field: { in: 'field', far: [70, 320] }, wood: { in: 'field', far: [200, 700] }, edge: 'edge' }, foe: { who: 'any', at: 'wood' },
    extras: { p: { name: 'Brannock', called: 'Man with the Torch', known: 2, garb: 'Trapper', at: 'wood', from: 1,
      hums: ['Wind from the east. That is good. Good enough.',
        'It is not angry, you know. It is only hungry.'] } },
    steps: [
      {
        do: 'search', at: 'field', need: 3, look: ['torchStub', 'burnt', 'bootPrints'], apart: 5, short: 'places searched',
        thing: ['Burnt torch', 'Black strip', 'Boot prints'], verb: 'Look at', name: 'Nobody burns straight',
        says: ['The torch was put into the ground upright, as one does with a candle.',
          'The strip is as wide as a cart, and quite straight. Nobody burns straight in anger.',
          'They are on the wrong side of the fire. Somebody stood with his back to it, and looked at {town}.'],
        task: 'Look at the burnt strip {field}.',
        brief: `The hill is on fire, and we carry water. That is bad enough. But every morning there is a second fire, on our side of
          the first. Somebody lights it. I would like to meet that man with both hands free.`,
        thanks: `Straight? Fire does not go straight. I have fought it for a month, and it never has. So it is somebody who knows what
          he is doing. That is much worse.`,
      },
      {
        do: 'scout', at: 'wood', to: 'p', name: 'A cook’s smoke', short: 'found', task: 'Find the man with the torch {wood}.',
        brief: `There is a thin blue smoke {wood}. That is not the hill, that is somebody’s breakfast. Go and see who it is. Carry a
          bucket, so that he knows which side you are on.`,
        thanks: `A bucket! Put it down, it is no use here. Water only makes it cross. I take away its supper. I burn a strip before it
          comes, and when it comes, there is nothing on the plate.`,
      },
      {
        do: 'slay', at: 'wood', by: 'p', to: 'p', need: 4, name: 'Fire I understand', short: 'driven off', task: 'Defeat 4 {foes} {wood}.',
        brief: `I would have finished the last strip by now. But there are {foes} about, and I am seventy-four. I can see to the fire, or
          I can see to them. Which of the two would you like?`,
        thanks: 'I had hoped that you would take those. Fire I understand. It only wants to eat. Sit down a moment, you are smoking.',
      },
      {
        do: 'judge', by: 'p', to: 'a', name: 'The last strip', short: 'decided', task: 'Tell {a.full} in {town} what the man with the torch needs.',
        brief: `The last strip goes through the gardens, by {edge}. It must burn tonight, or all of {town} will. Nobody ever thanks the
          man with the torch, so you had better ask them.`,
        ask: `So he burns our fields to save our fields, and now he wants the gardens as well. My beans are in there. What do you say?
          Quickly, the wind is turning.`,
        answers: [
          {
            say: 'Burn it. I will hold the torch.', cost: 'No garden will bear this year.',
            end: `Then do it before I look at the beans again. I shall stand here with every bucket that we own, and hate you for one night.
              After that we shall see.`,
            mark: ['cornRow', 'edge'], later: 'It comes up greener where it burnt. {a} has beans like sabres.',
          },
          {
            say: 'Dig it. All of you, all night.', cost: 'It may not be ready in time.',
            end: `With what? ...With spades. Yes. I know what one digs with. Ring the bell. No, I shall ring it. They run faster when they
              think that it is already here.`,
            mark: ['trench', 'edge'], later: 'On warm evenings people sit on the edge of that ditch now, and let their legs hang.',
          },
        ],
      },
      {
        do: 'light', at: 'edge', to: 'p', if: 0, need: 4, look: 'strawHeap', then: 'burnt', thing: 'Dry straw', apart: 4, short: 'places lit',
        name: 'Nothing on the plate', task: 'Light the strip by {edge} in 4 places.',
        brief: `Here is the torch. There are four heaps of straw, and the wind is behind you. Do not think of it as my garden. Think of it as
          a very large broom.`,
        thanks: `Look at it. It came down that hill like a king, and found the table cleared. Now it will go away and lie down. Somebody
          ought to say something kind to the one with the beans.`,
      },
      {
        do: 'mend', at: 'edge', to: 'p', if: 1, need: 4, look: 'turf', then: 'trench', thing: 'Uncut turf', verb: 'Dig', apart: 4, short: 'places dug',
        name: 'Sixty people and a ditch', task: 'Dig the last 4 places of the ditch by {edge}.',
        brief: `Sixty people, and only one ditch, and still there are four places that nobody has begun, because each of them thought that it
          was somebody else’s. Take this spade. It is the good one.`,
        thanks: `I have done this alone for forty years, and I never thought of asking. It stopped right in front of your boots, did you see?
          It sniffed at them.`,
      },
    ],
  },
];
