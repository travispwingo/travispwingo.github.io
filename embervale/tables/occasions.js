// More errands for any village: small ones that never leave it, so that they can be told everywhere, and at the end
// those for heroes who have come far (`from` is the level), where more is at stake. How they are read stands in
// errands.js.
export const occasions = [
  {
    id: 'my-own-cousin', move: 'confession', troubles: ['missing', 'feud'],
    cast: { a: { voice: ['anxious', 'dry', 'grand', 'gentle'] }, b: {} }, places: {},
    name: 'My own cousin',
    later: '{b} still calls me by the name of my cousin when I am late. I answer to it.',
    steps: [{
      do: 'deliver', to: 'b', short: 'told', task: 'Tell {b.full} in {town} who I really am.',
      brief: `On Monday I said good-bye to everybody. They wept, and there was a cake. On Tuesday the axle
        broke. Since then I have been my own cousin, and it is not going well. Tell {b} the truth. {B.he}
        made the cake.`,
      thanks: `Still here? But I have had such a good cry! ...Tell {a} that supper is at six, as always, and
        that I should like my dish back. And say that the cousin was much more polite.`,
    }],
  },
  {
    id: 'three-floors', move: 'boast', troubles: ['feud', 'cold', 'beasts'],
    cast: { a: { voice: ['grand', 'dry', 'gentle'] } }, places: { edge: 'edge' },
    name: 'Three floors and a balcony', mark: ['birdhousesUp', 'edge'],
    later: 'A second pair has been to look at it. I have told them to ask the ground floor first.',
    steps: [{
      do: 'mend', at: 'edge', need: 1, look: 'birdhousesDown', then: 'birdhousesUp',
      thing: 'Fallen starling house', verb: 'Set up', short: 'house set up',
      task: 'Set up the starling house by {edge}.',
      brief: `Three floors, and a balcony! I built it for the starlings, and I live in one room myself. The
        wind has laid it flat, and I have a bad back from the balcony. Set it up again, before they take
        rooms somewhere else.`,
      thanks: `They have moved in. Upstairs there is a quarrel already, and on the ground floor somebody is
        pushing the furniture about. It is just like home. That is why I left home.`,
    }],
  },
  {
    id: 'the-cats-move', move: 'confession', troubles: ['feud', 'cold', 'sickness'],
    cast: { a: { voice: ['dry', 'anxious', 'plain'] }, b: {} }, places: { square: 'square' },
    name: 'The cat has walked across',
    steps: [
      {
        do: 'mend', at: 'square', need: 1, look: 'boardToppled', then: 'boardSet', thing: 'Toppled board',
        verb: 'Set up', short: 'board set up',
        task: 'Set up the board in {square} that the cat has walked across.',
        brief: `Since the spring before last {b} and I have been sitting over the same board, one move every
          evening. Today the cat walked across it. {b} does not know yet. Pick up the pieces for me, please.
          My hands are not quite steady.`,
        thanks: `There they all are. And nobody knows how they stood. That is to say, I know. I know it
          exactly. I was about to lose.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'I was about to lose', short: 'decided',
        task: 'Tell {a.full} in {town} how the pieces stood.',
        ask: `You see my difficulty. {b} will be here at six, and {b.he} will say: whose move is it? What do
          I say?`,
        answers: [
          {
            say: 'Set them as they were, and lose.', cost: 'Four more moves, and it is over.',
            end: `As they were. ...There. That is how it stood. It hurts to look at. But {b} has hoped for
              it since the spring before last, and {b.he} has not had very much else.`,
            later: `{b} won. {B.he} did not say a word, and went home, and came back, and asked who begins
              tomorrow.`,
          },
          {
            say: 'It was the cat’s move. Go on from there.', cost: 'Two more years at one board.',
            end: `The cat’s move. Then it is {b}’s turn, and {b.he} stands dreadfully, and so do I, and
              nobody knows why. Two more years! I shall fry that cat a fish.`,
            later: 'We let the cat move every Sunday now. She is ahead.',
          },
        ],
      },
    ],
  },
  {
    id: 'one-can-borrow-a-ladder', move: 'question', troubles: ['missing', 'hunger', 'sickness'],
    cast: { a: { voice: ['gentle', 'anxious', 'plain', 'dry'] }, b: { woman: true } }, places: {},
    name: 'One can borrow a ladder',
    later: 'She brought him back at six o’clock, and asked whether he would be needed on Saturday.',
    steps: [{
      do: 'deliver', to: 'b', short: 'asked', task: 'Ask {b.full} in {town} if she would be a grandmother.',
      brief: `Can one borrow a grandmother? On Friday all the children bring theirs, and little Pip has
        none. He says that one can borrow a ladder, too. {b} makes faces at children. But at night I see her
        light, and she is knitting something small.`,
      thanks: `For one day? Like a ladder? ...What does he like to eat? Wait, say nothing. I shall find it
        out by myself. That is how it is done, I believe.`,
    }],
  },
  {
    id: 'light-under-a-door', move: 'object', troubles: ['unquiet', 'missing', 'shadow'],
    cast: { a: { voice: ['gentle', 'plain', 'gruff'], woman: false }, b: {} }, places: {},
    name: 'A word that I have lost',
    later: `The room put its tongue out at me last night. I put out mine. It was the best evening for a long
      time.`,
    steps: [{
      do: 'hear', to: 'b', short: 'found', task: 'Ask {b.full} in {town} for a word that I have lost.',
      brief: `Since Tuesday a word has been missing. It is for the light that comes in under a door when you
        lie in the dark. My wife had a word for it. She had words for everything. Go to {b}, for they were
        friends.`,
      thanks: `Under the door? The tongue, she called it. LOOK, THE ROOM IS PUTTING OUT ITS TONGUE. She said
        it every evening, until I said it, too. ...I still do. He ought to know that there are two of us.`,
    }],
  },
  {
    id: 'the-jam-goes-round', move: 'object', troubles: ['hunger', 'feud'],
    cast: { a: { voice: ['gruff', 'dry', 'anxious', 'grand'] }, b: {}, c: {} }, places: {},
    name: 'A jar without a name',
    later: 'It was on my step again this morning. Still full. I have put a ribbon on it and passed it on.',
    steps: [
      {
        do: 'deliver', to: 'b', short: 'passed on', task: 'Bring the jar of plum jam to {b.full} in {town}.',
        brief: `Plum jam, and no name on it, and it was standing on my step at six in the morning. I do not
          care for surprises, and I do not care for plums. Take it to {b}. {B.he} has been looking so grey
          lately.`,
        thanks: `For me? From {a}? But {a.he} never even says good morning! ...I cannot eat plums. But do
          not tell {a.him} so. {c} was sitting all alone on Sunday. {C.he} could do with a jar.`,
      },
      {
        do: 'hear', by: 'b', to: 'c', name: 'It is still full', short: 'passed on',
        task: 'Take the jar to {c.full} in {town}.',
        brief: `Say that it is from nobody. Then {c.he} has to wonder about it, and that makes a jar last
          longer. I am going to say good morning to {a} now. We shall see what happens.`,
        thanks: `That is my own jam! I put it on {a}’s step at five, in my socks, because {a.he} had been
          looking so cross. ...And {a.he} gave it to {b}, and {b} to me? Then it has cheered up three
          people, and it is still full.`,
      },
    ],
  },
  {
    id: 'bread-at-two', move: 'complaint', troubles: ['shadow', 'sickness', 'beasts'],
    cast: { a: { voice: ['dry', 'grand', 'plain', 'anxious'] }, b: {} },
    places: { house: { in: 'house', of: 'b' } },
    name: 'Bread at two in the morning',
    steps: [
      {
        do: 'search', at: 'house', need: 1, look: 'windowLamp', thing: 'A lamp in the window',
        verb: 'Look at', short: 'cause found',
        says: ['A lamp burns here all night. It shines straight across the street, into the hen house.'],
        task: 'Look at {house} for whatever the cock can see.',
        brief: `Our cock crows at midnight now, and the baker gets up when the cock does. So there is hot
          bread at two in the morning, and we all get up and eat it. We are tired, and we are fat. What does
          that bird see?`,
        thanks: `A lamp. At {b}’s. So {b.he} sits up and reads, and the cock takes it for the sun, and I am
          eating my fourth breakfast. It is always the quiet ones.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'The sun at {b}’s', short: 'decided',
        task: 'Tell {a.full} in {town} what to do about the lamp.',
        ask: `I could go over and ask {b} to put it out. Everybody would be grateful to me. Would they not?
          Say something. There is butter on your chin.`,
        answers: [
          {
            say: 'Ask for a curtain.', cost: 'No more bread at two.',
            end: `A curtain. Yes. Then we shall sleep until six, like decent people, and have it cold. ...I
              shall miss it a little. You need not repeat that.`,
            later: `I woke up at two last night. The square was empty. Then I saw four others at their
              windows.`,
          },
          {
            say: 'Let it burn.', cost: 'Nobody here will ever sleep again.',
            end: `You mean leave it? ...It is rather pleasant, at two. Everybody stands in the square in a
              blanket, with butter on his chin. We have never talked so much. I shall take a cushion along.`,
            later: `We settled the quarrel about the well last night, at half past two, with our mouths
              full.`,
          },
        ],
      },
    ],
  },
  {
    id: 'two-lefts', move: 'confession', troubles: ['feud', 'cold', 'missing'],
    cast: {
      a: { voice: ['anxious', 'plain', 'dry', 'gruff'] }, b: { voice: ['dry', 'gentle', 'grand', 'plain'] },
    },
    places: {}, name: 'Two left shoes',
    later: '{b} has ordered another pair. {B.he} asked for one right one, for the way home.',
    steps: [{
      do: 'deliver', to: 'b', short: 'shoe brought', task: 'Bring the right shoe to {b.full} in {town}.',
      brief: `Last winter I made {b} a pair of shoes, and both of them were left ones. {B.he} has said
        nothing. {B.he} thanks me for them whenever we meet, and limps. Here is the right one. I cannot look
        at it any longer.`,
      thanks: `Oh, I knew it at the first step. In two left shoes one walks in a ring. I always arrive at
        the inn, wherever I am going. ...Put it over there. It is a beautiful shoe. I shall wear it on
        Sundays.`,
    }],
  },
  {
    id: 'nine-years-of-good-morning', move: 'number', troubles: ['feud', 'shadow'],
    cast: { a: { voice: ['gruff', 'grand', 'dry'] }, b: { voice: ['plain', 'gentle', 'anxious', 'dry'] } },
    places: {}, name: 'Nine years of good morning',
    later: '{B.he} says good morning before I do now. One has to get up very early in this village.',
    steps: [
      {
        do: 'hear', to: 'b', short: 'asked', task: 'Ask {b.full} in {town} why {b.he} never answers.',
        brief: `Nine years I have wished {b} a good morning, every day, over the fence. That makes three
          thousand and some. Not once has {b.he} answered me! I will not ask. I have my pride. You have
          none, you are only passing.`,
        thanks: `What? Come round to the other side. This ear has been shut since the fever. ...Good
          morning? {A}? I always saw {a.his} mouth going. I thought that {a.he} was chewing something.`,
      },
      {
        do: 'deliver', by: 'b', to: 'a', name: 'The other ear', short: 'told',
        task: 'Tell {a.full} in {town} about the ear.',
        brief: `Three thousand? And I have looked past every one of them, with my nose in the air! Tell
          {a.him} that it is the left ear. And tell {a.him} good morning. Say it loudly. I want to know that
          it has arrived.`,
        thanks: `The left one. ...Nine years, and I was on the wrong side! I have called {b.him} things, you
          know. Over the same fence. Very quietly. Now I have to go round the whole house every morning.
          Well. It is only a house.`,
      },
    ],
  },
  {
    id: 'the-second-cup', move: 'object', troubles: ['missing', 'unquiet', 'cold'],
    cast: { a: { voice: ['gentle', 'plain', 'dry'] }, b: { voice: ['anxious', 'gruff', 'plain', 'gentle'] } },
    places: { edge: 'edge' }, name: 'Two cups on the bench', mark: ['benchLamp', 'edge'],
    later: 'One of the cups has a chip in it now. {b} did that. I would not have it mended for anything.',
    steps: [
      {
        do: 'light', at: 'edge', need: 2, look: 'candleOut', then: 'candleLit', thing: 'Candle in a jar',
        apart: 2.4, short: 'candles lit', task: 'Light the 2 candles beside the bench by {edge}.',
        brief: `These cups go out to the bench every evening, both of them. One is mine. The other was
          always my sister’s, and my hand still takes it down. Would you light the candles out there? I have
          the pot to carry.`,
        thanks: `That is pretty. ...Every evening somebody comes by, just there, and slows down, and looks
          at the second cup, and goes on. It is {b}. I believe that {b.he} is afraid of dogs. I have no dog.`,
      },
      {
        do: 'hear', to: 'b', name: 'I have no dog', short: 'asked',
        task: 'Ask {b.full} in {town} what {b.he} sees at the bench.',
        brief: `Do ask {b.him} what it is about my bench. If something is wrong with it, then I should be
          glad to hear it. One sits on a thing every evening, and at last one does not see it any more.`,
        thanks: `There are two cups. So {a.he} is waiting for somebody. One does not sit down in a place
          like that. ...For nobody? It has been empty all this time? Hold my hat. No, give it back. I am
          going with the hat.`,
      },
    ],
  },
  {
    id: 'since-tuesday', move: 'complaint', troubles: ['sickness', 'hunger', 'feud'],
    cast: { a: { voice: ['grand', 'anxious', 'dry', 'gruff'] } }, places: {},
    name: 'Hiccups',
    steps: [{
      do: 'judge', to: 'a', short: 'frightened', task: 'Say something dreadful to {a.full} in {town}.',
      brief: `It has been... hic... since Tuesday. I have held my breath. I have drunk out of a cup
        backwards, and stood on my... hic... head. They say that only a fright helps. You must have seen
        things. Say something dreadful!`,
      ask: `Well? I am sitting down, and I have put the good... hic... cup away. Take your time. No, do not
        take your time. The waiting is dreadful enough.`,
      answers: [
        {
          say: 'Your mother is coming. She is at the gate.', cost: 'She is not at the gate.',
          end: `WHAT? Today? With the floor like this? Where is the... wait. Wait. It has gone. It has gone!
            ...You are a wicked person. Thank you. ...She is not really coming, is she?`,
          later: `My mother came on Sunday. There was no warning. You might have said that it was only a
            rehearsal.`,
        },
        {
          say: 'I like it here. I shall stay the winter.', cost: 'You will be offered the small room.',
          end: `The whole winter? In my... with those boots? ...Oh. Oh, that is very good. That went right
            down to my knees. It has stopped. You may go now. Please do. There is bread on the table, take
            the bread.`,
          later: 'I have not had them since. If I feel one coming, I think of your boots.',
        },
      ],
    }],
  },
  {
    id: 'what-plays-at-night', move: 'question', troubles: ['unquiet', 'shadow', 'fire'],
    cast: { a: { voice: ['anxious', 'grand', 'plain', 'gentle'] } }, places: { cellar: 'cellar' },
    name: 'It always stops at the same place',
    steps: [
      {
        do: 'search', at: 'cellar', to: null, need: 1, look: 'crateOpen', thing: 'Box that plays',
        verb: 'Look into', short: 'box found', task: 'Look for whatever plays at night in {cellar}.',
        says: ['A box with a wheel in it. In the wheel sits a mouse, quite out of breath.'],
        brief: `Can you hear it now? No, for it only plays at night, down in the cellar, eleven notes of a
          waltz. Then it stops, always at the same place, as if somebody had turned round. I sleep at the
          table, with a poker.`,
        thanks: `It is an old musical box. Whenever the mouse runs, the wheel turns, and it plays. After
          eleven notes it reaches a crack in the boards. Behind the crack there is cheese.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Eleven notes of a waltz', short: 'decided',
        task: 'Tell {a.full} in {town} who plays in the cellar.',
        ask: `A mouse. I have been sitting there with a poker for a week, because of a MOUSE? ...That box
          was my grandmother’s. She danced to it. I never knew what became of it. And what shall become of
          the musician?`,
        answers: [
          {
            say: 'Let it play. Leave the cheese there.', cost: 'Eleven notes, every night.',
            end: `Every night? ...I could leave the door open, down there. One would only just hear it from
              the bed. The waltz goes on after that, you know. I still have the rest of it in my head.`,
            later: `I dance the first eleven notes in the kitchen, and hum the others. The mouse has grown
              quite fat.`,
          },
          {
            say: 'Bring up the box. The mouse can walk.', cost: 'Nobody will run for it any more.',
            end: `Up here, on the shelf. Then one has to turn it by hand. ...That is how she did it, now I
              remember, with one finger, and she never looked. It is longer than I thought. Do sit down. It
              is much longer.`,
            later: `The mouse has moved to the kitchen, behind the shelf. It comes out for the waltz and
              sits there. We do not discuss it.`,
          },
        ],
      },
    ],
  },
  {
    id: 'a-heart-and-a-plus', move: 'number', troubles: ['missing', 'cold', 'feud'],
    cast: {
      a: { voice: ['dry', 'plain', 'gentle', 'grand'] }, b: { voice: ['gruff', 'plain', 'dry', 'gentle'] },
    },
    places: { inn: 'inn' }, name: 'Somebody ran out of courage',
    later: `There is a second letter in the table now. It is a little crooked. {b} needed thirty years and
      two evenings for it.`,
    steps: [
      {
        do: 'search', at: 'inn', need: 1, look: 'longTable', thing: 'Table under my plate', verb: 'Look at',
        short: 'table read', task: 'Look at the old table by {inn}.',
        says: [
          `A heart, one letter, and a plus. After the plus there is nothing. Somebody has put a plate on it,
            for years: there is a ring.`,
        ],
        brief: `Thirty years I have been sitting at the same table, with my plate on the same spot. Under
          the plate there is something carved. I know it by heart, but I should like somebody else to read
          it, who does not turn red.`,
        thanks: `A heart, and a letter, and a plus, and nothing. That is what I read, too. Only somebody who
          sat across from me could have cut it that way round. There was only ever {b}.`,
      },
      {
        do: 'hear', to: 'b', name: 'Nothing after the plus', short: 'asked',
        task: 'Ask {b.full} in {town} what comes after the plus.',
        brief: `Go and ask what comes after it. Ask as if you did not care. And if the knife only slipped,
          as I expect to hear, then leave it at that, and do not tell me for a day or two.`,
        thanks: `I was just past the plus, and then the soup came. ...And the next day {a.he} had put
          {a.his} plate on it. I thought that this was the answer. It was so that nobody should SEE it?
          Thirty years! Where is my knife?`,
      },
    ],
  },
  {
    id: 'pages-in-the-wind', move: 'boast', troubles: ['feud', 'hunger', 'raiders'],
    cast: { a: { voice: ['grand', 'anxious'] }, b: { voice: ['dry', 'gruff', 'gentle', 'plain'] } },
    places: { square: 'square' }, name: 'My speech has blown away',
    later: 'They have asked me for another speech. {b} is to throw it into the air first.',
    steps: [
      {
        do: 'gather', at: 'square', need: 5, look: 'paper', thing: 'Page of a speech', apart: 4,
        short: 'pages caught', task: 'Gather the 5 pages of the speech in {square}.',
        brief: `Forty minutes, and not a word too many! It is about the new roof of the well. I was
          practising it by the window, and then came the wind. Five pages of it are lying about in {square}.
          Quickly, before somebody reads them.`,
        thanks: `One, four, five, two... I never wrote numbers on them. Who could know that one can mix it
          up? It all follows from the beginning! Which one IS the beginning? They all start with DEAR
          FRIENDS.`,
      },
      {
        do: 'deliver', to: 'b', name: 'It all follows from the beginning', short: 'pages brought',
        task: 'Bring the pages to {b.full} in {town}.',
        brief: `Only {b} can help. {B.he} has heard all of my speeches, and never once fallen asleep, or not
          so that one could hear it. {B.he} will know the order. I shall wait here and think about my hands.`,
        thanks: `The order? Give me that. This one is good. This one we need for the stove. Here, there is a
          sentence in the middle: WE HAVE A ROOF NOW, AND I AM GLAD. That is it. That is the speech. Tell
          {a.him} that I wept.`,
      },
    ],
  },
  {
    id: 'the-face-on-the-sign', move: 'refusal', troubles: ['feud', 'fire', 'raiders'],
    cast: {
      a: { voice: ['dry', 'plain', 'gentle', 'anxious'] }, b: { woman: false, voice: ['grand', 'gruff'] },
    },
    places: { inn: 'inn' }, name: 'The ox has a face',
    steps: [
      {
        do: 'hear', to: 'b', short: 'heard', task: 'Hear {b.full} in {town} about the new sign.',
        brief: `I shall not paint it again. They asked for an ox over the door of the inn, and it is an ox.
          It has horns. But since Monday everybody stops there and laughs, and {b} goes round by the back.
          Would you hear him?`,
        thanks: `That is MY chin! And my eyebrows. They say MOO to me. Children, too. ...And it is well
          done, that is what I cannot forgive. I never knew that I had such a kind look. One does not see
          that in a mirror, one only shaves.`,
      },
      {
        do: 'judge', to: 'a', name: 'Such a kind look', short: 'decided',
        task: 'Tell {a.full} in {town} what to do about the ox.',
        brief: `So you have seen it, and you have seen me. Then you decide. I cannot go in there and say
          what I think, or they will know that it hurts. Tell {a.him} whatever you like. Only do not let
          {a.him} touch the eyes.`,
        ask: `I did not do it on purpose. I wanted something strong and good-natured, and that face simply
          came out of the brush. What shall I do now? The ladder is still standing there.`,
        answers: [
          {
            say: 'Give the ox a beard.', cost: 'It is an ox with a beard.',
            end: `A beard! Then nobody will know him. ...It will be the only ox in the world with a beard.
              People are going to come from far away. Well, that is what a sign is for.`,
            later: `{b} has let his own beard grow. Now it is exactly like him again. He goes in by the
              front door.`,
          },
          {
            say: 'Write his name underneath, in gold.', cost: 'Then everybody knows it.',
            end: `His name? In gold? ...Then nobody can laugh. Then it is an honour. You have a sly head on
              you. I shall need the small brush.`,
            later: `{b} stands under it now when strangers come, and looks the other way, so that they can
              compare.`,
          },
        ],
      },
    ],
  },
  {
    id: 'you-looked-cold', move: 'name', troubles: ['cold', 'missing', 'hunger'],
    cast: { a: { voice: ['gruff', 'plain', 'dry'], woman: false } }, places: { edge: 'edge' },
    name: 'Somebody has dressed it', mark: ['scarecrowScarf', 'edge'],
    later: `There were socks today. I have written THANK YOU on a turnip, in big letters. I am not a man of
      words.`,
    steps: [{
      do: 'search', at: 'edge', need: 1, look: 'scarecrowScarf', thing: 'The scarecrow', verb: 'Look at',
      short: 'pocket searched',
      says: ['In its pocket there is a slip of paper, in very large letters: YOU LOOKED COLD.'],
      task: 'Look in the pocket of the scarecrow by {edge}.',
      brief: `My scarecrow is wearing a scarf. On Thursday it was gloves. I put that thing up to frighten
        the crows, and not to be spoiled. I can hear something crackle in its pocket, but I have not got my
        glasses. Go and look.`,
      thanks: `YOU LOOKED COLD. That is a child’s hand. ...I stand out there every morning, beside it, since
        my wife died. We do not say much. Well. It is a good scarf. Tomorrow I shall leave it my hat as
        well.`,
    }],
  },
  {
    id: 'ordered-from-the-well', move: 'question', troubles: ['hunger', 'sickness', 'unquiet', 'cold'],
    cast: {
      a: { voice: ['gentle', 'dry', 'plain'] },
      b: { woman: false, voice: ['gruff', 'plain', 'anxious', 'dry'] },
    },
    places: {}, name: 'What they shout into the well',
    later: `{b} was at the well himself on Sunday. He looked round first, and then he shouted. What it was
      is between him and the bucket.`,
    steps: [{
      do: 'deliver', to: 'b', short: 'delivered', task: 'Tell {b.full} in {town} what the boy has ordered.',
      brief: `Children shout into our well what they wish for. I sit behind it, and I hear it all. Most of
        them want sugar. One wants his father to laugh again. I know the father. It is {b}. Tell him that it
        has been ordered.`,
      thanks: `Into the WELL? He went and shouted it into a... hm. Hm. Excuse me. As if they would send it
        up in a bucket! Two pounds of... oh dear. Oh, my ribs. Run and fetch him. Quickly, before it stops.`,
    }],
  },
  {
    id: 'nine-years-of-fiddle', move: 'name', troubles: ['feud', 'beasts', 'missing'],
    cast: { a: { voice: ['dry', 'gentle', 'grand', 'plain'] }, b: {} }, places: { edge: 'edge' },
    name: 'Pleased, a little further off',
    steps: [
      {
        do: 'hear', to: 'b', short: 'asked',
        task: 'Ask {b.full} in {town} how long it takes to learn the fiddle.',
        brief: `Everybody here is so pleased that {b} has bought a fiddle. That was on Monday. By now we
          should like to be pleased a little further off. Find out how long it takes until one can play it.
          But ask nicely. {B.he} is so happy.`,
        thanks: `Ten years, they say. But I am quick, so I say nine. Do they like it, over there? I have
          noticed that they shut all their windows as soon as I begin. I suppose that they want to keep it
          in.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'To keep it in', short: 'decided',
        task: 'Tell {a.full} in {town} what to do about the fiddle.',
        ask: `Nine years. ...And {b.he} believes that we want to keep it in? Oh dear. That makes it worse.
          There is an empty barn by the last gardens. Shall I?`,
        answers: [
          {
            say: 'Offer the barn. Barns sound well.', cost: 'It is not quite the truth.',
            mark: ['barnLamp', 'edge'],
            end: `Because of the sound! Yes. A fiddle needs room. That is even true, in a way. ...I shall
              take a chair over there, too. One chair. Somebody will have to sit on it, now and then.`,
            later: 'I sat in the barn last night. Between two of the notes there was almost a third one.',
          },
          {
            say: 'Open your windows. Nine years pass.', cost: 'Nine years of this.',
            end: `Open them? All of us? ...My mother listened to me when I learned to whistle. She used to
              say: how high that was! Very well. I shall begin, and the others will follow. Slowly.`,
            later: 'There is one tune that one can recognise now. We all hum it, very loudly, to help.',
          },
        ],
      },
    ],
  },
  {
    id: 'one-egg', move: 'boast', troubles: ['hunger', 'feud'],
    cast: { a: { voice: ['grand', 'plain', 'gruff', 'gentle'] }, b: {} }, places: {},
    name: 'With interest, four thousand',
    later: `They have rubbed out the chalk marks on their door. We stood there together and looked. It is a
      brown door, underneath.`,
    steps: [{
      do: 'deliver', to: 'b', short: 'egg brought', task: 'Bring one egg to {b.full} in {town}.',
      brief: `We pay our debts! When my grandfather was young, the family of {b} lent us an egg. With
        interest that is four thousand eggs by now, and a hen house. Take {b.him} this one. Then see whether
        {b.he} begins to reckon.`,
      thanks: `One egg. After three generations! ...My father made a chalk mark on the door every Easter,
        and he used to say: they will forget it. Come and look, there they all are. I shall fry it. No. I
        shall fry it and send half of it back.`,
    }],
  },
  {
    id: 'half-a-letter', move: 'object', troubles: ['missing', 'cold', 'hunger'],
    cast: { a: { voice: ['anxious', 'gentle', 'grand'] } }, places: { square: 'square' },
    name: 'Tuesday or Thursday', mark: ['longTable', 'square'],
    later: 'It was Thursday, and it was all of them. We had to put the baby in the bread basket.',
    steps: [{
      do: 'light', at: 'square', need: 3, look: 'candleOut', then: 'candleLit', thing: 'Cold candle',
      apart: 3, short: 'candles lit', task: 'Light the 3 candles in {square}.',
      brief: `Read this! The rain has been at it. WE COME ON T... ALL OF US, AND THE... HAS GROWN SO.
        Tuesday, or Thursday? Who has grown? I have baked for both. Light the candles in {square}, so that
        they find us by night as well.`,
      thanks: `How festive it looks! And if it is neither Tuesday nor Thursday, but only the T of TELL YOU
        LATER? ...Then we shall eat it ourselves. Sit down. You have grown so. Somebody has to have grown.`,
    }],
  },
  // ——— For those who have come far. Whoever carries more is asked for more ———
  {
    id: 'he-is-fifteen', move: 'refusal', from: 18, troubles: ['feud', 'fire', 'cold'],
    cast: { a: { voice: ['gruff', 'plain', 'gentle', 'dry'] }, b: {} },
    places: { square: 'square', edge: 'edge' },
    name: 'He is fifteen',
    extras: {
      k: {
        name: 'Rufus Hale', garb: 'Farmer', at: 'square', sits: true,
        hums: ['It went up so fast.', 'I got the horse out. Has anybody looked after the horse?'],
      },
    },
    steps: [
      {
        do: 'hear', to: 'k', short: 'heard', task: 'Hear what the boy in {square} has to say.',
        brief: `Nobody touches him while I am standing here. He has burned down the barn of {b}, with the
          whole winter in it. He is sitting in {square}, he is fifteen, and to us he says nothing. Perhaps
          he will to a stranger.`,
        thanks: `I was cold. I made it quite small. ...I ran back in for the horse. Nobody asks about the
          horse. I should have gone in for the hay instead, and now they are all going to be hungry. They
          need not think that I do not know it.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Until it gets dark', short: 'decided',
        task: 'Tell {a.full} in {town} what should become of him.',
        ask: `So he went back in for the horse. They do not want to hear that. They are standing outside
          with their lanterns. You come from somewhere else. Whatever you say, they will hold it against
          you, and not against me. Say it.`,
        answers: [
          {
            say: 'He builds the new barn, in front of you all.', cost: 'They have to look at him every day.',
            mark: ['barnMended', 'edge'],
            end: `Every day, with a hammer, while everybody walks past. That is harder than the road.
              ...Somebody will have to show him which end to hold. {b} is a good carpenter. I shall go and
              ask. I shall take the horse along.`,
            later: `The roof is on. {b} hit his own thumb, and the boy laughed, and then everybody did. I
              had been waiting for that.`,
          },
          {
            say: 'He leaves before dark, with a coat.', cost: 'He is fifteen, and it is a long road.',
            end: `Before dark. Yes. Later I could not promise anything. He gets my coat, and the good bread.
              And I shall tell him where my sister lives. That is not part of the judgement. I only happen
              to mention it.`,
            later: `My sister has written. She has a boy there who gets up at four, by himself, to look
              after the horses.`,
          },
        ],
      },
    ],
  },
  {
    id: 'muffled-buckets', move: 'number', from: 16, troubles: ['feud', 'fire', 'hunger', 'sickness'],
    cast: { a: { voice: ['plain', 'gruff', 'dry', 'gentle'] }, b: { next: true } }, places: { edge: 'edge' },
    name: 'Cloth round the handles',
    steps: [
      {
        do: 'hear', to: 'b', short: 'heard', task: 'Ask {b.full} in {b.town} about their well.',
        brief: `Eight people from {b.town} come to our well at night, with cloth round the handles, so that
          nobody hears the buckets. We have not spoken since the bridge burned. Tonight some of us will
          stand there with sticks. Find out how bad things are.`,
        thanks: `Eleven days without a drop. The last of it we gave to the children, and then to the cows,
          and then we looked at one another. ...You know about it? They all know? Then they have been lying
          in bed and listening, and nobody came out.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'They lie there and listen', short: 'decided',
        task: 'Tell {a.full} in {town} what to do tonight.',
        ask: `Eleven days. With children. ...The bridge was their doing. I want that to be said once. And
          now tell me what I am to say to the ones with the sticks.`,
        answers: [
          {
            say: 'Hang a lamp at the well, and go to bed.', cost: 'They will see that you knew.',
            mark: ['wellGarland', 'edge'],
            end: `A lamp. So that they can see the step. ...And no word about it? No. You are right. If one
              of us says something, one of them has to say something back. I shall trim the wick myself.`,
            later: `They come by day now. Yesterday one of them left a plank by the well. A new one. The
              right length for a bridge.`,
          },
          {
            say: 'Water by day, if they help build the bridge.', cost: 'It is a trade, and not a kindness.',
            mark: ['bucketPost', 'edge'],
            end: `A trade. With that I can go to the ones with the sticks. They can carry beams with the
              same hands. ...And whoever carries a beam together does not talk about who burned it. Not on
              the first day.`,
            later: 'The bridge is half done. Their half is a little higher than ours. Nobody mentions it.',
          },
        ],
      },
    ],
  },
  {
    id: 'they-had-breakfast', move: 'complaint', from: 20, troubles: ['missing', 'cold', 'feud', 'fire'],
    cast: { a: { voice: ['gruff', 'plain', 'dry', 'anxious'] } },
    places: { shore: { in: 'shore', far: [70, 700] } },
    name: 'Tonight, or not at all', mark: ['stonewall', 'shore'],
    later: `It rained again on Sunday. I went down there. It did not even creak. I went home and slept, and
      somebody asked if I was ill.`,
    steps: [{
      do: 'mend', at: 'shore', need: 5, look: 'rubble', then: 'stonewall', thing: 'Gap in the dam',
      verb: 'Close', apart: 3.4, short: 'gaps closed', task: 'Close the 5 gaps in the dam {shore}.',
      brief: `That dam is going to break tonight, and half of {town} lies below it. I have said so for three
        years, and they no longer hear it. Close the gaps before the rain comes. Nobody will thank you. They
        will not know.`,
      thanks: `I stood down there until four, in the rain. It creaked, and it held. Up there they have all
        had their breakfast, and somebody asked me why I look so tired. ...You and I know it. That will have
        to do.`,
    }],
  },
  {
    id: 'until-thursday', move: 'question', from: 22, troubles: ['sickness'],
    cast: {
      a: {
        voice: ['plain', 'gentle', 'anxious', 'gruff'],
        roles: [
          'Healer', 'Midwife', 'Herbalist', 'Warden', 'Innkeeper', 'Reeve', 'Baker', 'Beekeeper', 'Weaver',
          'Schoolmistress', 'Schoolmaster', 'Storekeeper', 'Gravedigger',
        ],
      },
    },
    places: { edge: 'edge', shrine: 'shrine' },
    name: 'One bottle, two beds',
    steps: [
      {
        do: 'gather', at: 'edge', need: 6, look: 'herb', thing: '{herb}', short: 'herbs gathered',
        task: 'Gather 6 handfuls of {herb} by {edge}.',
        brief: `Are your hands clean? Then help me. There are two in there with the fever, and I have
          medicine for one. The cart with more of it comes on Thursday. With {herb} I can make it stretch a
          little. Six handfuls, and run.`,
        thanks: `Good. That makes one dose and a half. It does not make two. I have boiled it down, and I
          have thinned it, and I have counted the drops. One and a half.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'One and a half', short: 'decided',
        task: 'Tell {a.full} in {town} who gets the medicine.',
        ask: `In the one bed lies the miller, who feeds us all. In the other there is a child that came with
          the carters, and nobody knows its name. I have not slept since Sunday. I cannot think. Say
          something.`,
        answers: [
          {
            say: 'The child gets all of it.', cost: 'The miller has to last until Thursday.',
            end: `The child. ...The miller has heard you. He is lifting his hand. He is pointing over there
              as well. All right. You hold him, he is a heavy man. We have three nights.`,
            later: `The miller is back at his wheel, as thin as a rake. The child sits on the sacks and
              tells him what he is doing wrong.`,
          },
          {
            say: 'Half each, and we sit with them.', cost: 'It may be too little for both.',
            end: `Half each. Then you take that hand, and I shall take this one. It is a long time until
              Thursday. Talk to them. Say what you like. They must hear that somebody is there.`,
            later: `They were both up by Friday. The empty bottle stands in my window. When the sun shines
              through it, I need a chair.`,
          },
        ],
      },
    ],
  },
  {
    id: 'a-wedding-without-bells', move: 'complaint', from: 20, lands: ['frost', 'cloudsteps', 'wolfpine'],
    troubles: ['cold', 'missing'],
    cast: { a: { voice: ['gruff', 'dry', 'anxious', 'plain'] } }, places: { edge: 'edge' },
    name: 'A wedding without bells', mark: ['bellTied', 'edge'],
    later: 'It came down on Wednesday, all by itself, with nobody under it. We rang every bell we have.',
    steps: [{
      do: 'tend', at: 'edge', need: 3, look: 'bellPost', then: 'bellTied', thing: 'Bell', verb: 'Muffle',
      apart: 6, short: 'bells muffled', task: 'Tie up the 3 bells by {edge}.',
      brief: `Up there hangs the snow of a whole winter, right above the roofs. It is waiting for a shot, or
        a shout, or a bell. And on Sunday there is a wedding! I cannot stop a wedding. Tie up the bells,
        with wool, all three.`,
      thanks: `They came out of the chapel, and nobody rang. The bride looked up at the slope, and she
        understood. She put a finger on his lips. We threw feathers. I have never heard anything so quiet
        and so happy.`,
    }],
  },
  {
    id: 'my-name-on-the-stone', move: 'confession', from: 28, troubles: ['unquiet', 'raiders', 'missing'],
    cast: { a: { voice: ['gruff', 'plain', 'gentle'], woman: false } }, places: { shrine: 'shrine' },
    name: 'My name is on the stone',
    steps: [
      {
        do: 'search', at: 'shrine', need: 1, look: 'nameStone', thing: 'The stone of the fallen',
        verb: 'Read', short: 'stone read',
        says: [
          `THEY HELD THE FORD. Twenty-seven names. Somebody has tried to scratch out the last one, and has
            given up.`,
        ],
        task: 'Read the names on the stone at {shrine}.',
        brief: `Read the last name on the stone at {shrine}. It says that I fell at the ford. I ran. The
          other twenty-six did not. Every year they read the names out, and I stand at the back in a big
          hat, and hear mine.`,
        thanks: `I came back after nine years, with a beard, and nobody asked. I tried to scratch it out.
          One night I had the chisel on it. But then there would only be twenty-six, and people would count.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'On Sunday they read it', short: 'answered',
        task: 'Tell {a.full} in {town} what to do on Sunday.',
        ask: `You have been in places like that ford. I can see it by the way you stand. Then you tell me.
          What does somebody do who ran?`,
        answers: [
          {
            say: 'When they read your name, say: here.', cost: 'Everybody will know what you did.',
            end: `Here. Only that? It is one word. I could practise it on the way. Here. Here. ...It weighs
              as much as a house.`,
            later: `They read my name, and I said: here. Nobody breathed. Then somebody moved up on the
              bench.`,
          },
          {
            say: 'Let them read it, and live for them.', cost: 'You will have to hear it every year.',
            end: `For twenty-six people? How does one do that? ...Tam wanted to have an orchard. He talked
              of nothing else, the whole night before. I have a spade. I could begin with Tam.`,
            later: `Tam’s trees are in the ground. Next is Osric. He wanted to learn to swim. I am
              sixty-one. God help me.`,
          },
        ],
      },
    ],
  },
  {
    id: 'nineteen-and-a-key', move: 'refusal', from: 26, troubles: ['sickness', 'raiders', 'missing', 'cold'],
    cast: {
      a: {
        voice: ['plain', 'gruff', 'dry', 'anxious'],
        roles: [
          'Warden', 'Reeve', 'Watchman', 'Watchwoman', 'Innkeeper', 'Captain', 'Healer', 'Schoolmaster',
          'Schoolmistress', 'Bell ringer',
        ],
      },
    },
    places: { field: { in: 'field', far: [90, 420] }, edge: 'edge' },
    name: 'Nineteen and a key',
    extras: {
      m: {
        name: 'Hester Vane', garb: 'Wanderer', at: 'field', woman: true,
        hums: [
          'Stay where you are. The wind is behind me.',
          'Fourteen, fifteen, sixteen. Where is... there he is. Seventeen.',
        ],
      },
    },
    steps: [
      {
        do: 'scout', at: 'field', to: 'm', short: 'spoken with',
        task: 'Speak with the strangers {field}, from upwind.',
        brief: `This is the key to the gate, and I have not turned it. Out there {field} are nineteen
          people. In their village there was fever. None of them is coughing yet. Go and talk to them. Stand
          where the wind comes from.`,
        thanks: `That is close enough. We were forty when we set out. The rest turned back, or lay down.
          Nobody has been ill for six days. I count them every hour. I would like to say that it is over,
          but I should also like not to lie to you.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Six days', short: 'decided',
        task: 'Tell {a.full} in {town} what to do with the key.',
        ask: `Six days. The healer says that it takes nine. If I open, and they bring it in with them, then
          that was me. If I do not, and it snows, then that was me as well. What would you do with this key?`,
        answers: [
          {
            say: 'Open the gate.', cost: 'If one of them coughs, it was you.', mark: ['longTable', 'edge'],
            end: `Then help me with the bar, for it is stiff. ...If this goes wrong, I shall say that I
              opened it. You will be far away by then. But I am telling you now: alone I should not have
              done it.`,
            later: `Nobody coughed. Nineteen people can sing, did you know that? In parts. We never had
              anybody for the low notes.`,
          },
          {
            say: 'Three days more. Bread, blankets and a fire.',
            cost: 'They will not forget those three days.', mark: ['fireRing', 'edge'],
            end: `Three days. I shall carry it out to them myself, and put it down halfway, and call. And I
              shall stay out there by the fire on my side. Then they can see that I am cold as well.`,
            later: `On the third evening one of them brought me tea. I was never so afraid of a cup, or so
              glad of one.`,
          },
        ],
      },
    ],
  },
  {
    id: 'the-fourth-stone', move: 'number', from: 24, only: ['fire'], troubles: ['fire'],
    cast: { a: { voice: ['plain', 'gruff', 'dry', 'anxious'] } },
    places: { field: { in: 'field', far: [70, 420] }, edge: 'edge' },
    name: 'The fourth stone',
    steps: [
      {
        do: 'search', at: 'field', need: 4, look: 'crackStone', thing: 'Marked stone', verb: 'Touch',
        apart: 9, short: 'stones touched',
        says: [
          'Cold.', 'Cold. There is no beetle under it. There used to be.',
          'Warm, like a cup that somebody has just put down.', 'You take your hand away again at once.',
        ],
        task: 'Touch the 4 marked stones {field}.',
        brief: `Four stones lie out there, with paint on them. Every morning I put my hand on each.
          Yesterday two of them were warm. If the heat ever reaches the fourth, we must all go, and leave
          everything behind. Today I do not dare to look.`,
        thanks: `The fourth. You are sure? ...And two of the others are cold. That is new. It is no longer
          coming nearer. It is coming up. The harvest is not in yet. Another two days, that is all we would
          have needed.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Two days', short: 'decided',
        task: 'Tell {a.full} in {town} whether to ring the bell.',
        ask: `If I ring, everybody runs, and the corn stays out there, and we shall go hungry this winter.
          If I wait for two days, and it comes in one, then nobody goes hungry any more. I have the rope in
          my hand.`,
        answers: [
          {
            say: 'Ring it now.', cost: 'A hungry winter, perhaps for nothing.', mark: ['bundles', 'edge'],
            end: `Now. ...Do you hear that? How quickly they come out. They have had their bundles standing
              behind the door for weeks, and nobody ever said so. Take the old man there by the arm. He is
              going to say that he can manage.`,
            later: `It broke open on the second night, in the corn. We watched from the hill. We are all
              thin this year. We are all here.`,
          },
          {
            say: 'I shall watch the stone. You bring in the corn.', cost: 'You stand there, and nobody else.',
            mark: ['tallyPost', 'edge'],
            end: `You alone? With your hand on it? ...All right. If you shout, I ring, and we drop
              everything. I am going to put my own daughter at the end of the field, where she can hear you.
              So that you know how much I believe you.`,
            later: `The last cart came in with its back wheels smoking. You should have seen the dance.
              Nobody took his shoes off for it.`,
          },
        ],
      },
    ],
  },
  {
    id: 'three-knocks', move: 'number', from: 30, troubles: ['shadow', 'unquiet', 'missing'],
    cast: { a: { voice: ['plain', 'anxious', 'gentle', 'gruff'] }, b: {} },
    places: { wood: { in: 'field', far: [160, 700] } }, beast: { name: 'The Caller', who: 'odd', at: 'wood' },
    name: 'Three knocks',
    later: `Somebody knocked last night. It was only {b}, with a pan of soup, for {b.he} had not cared to be
      alone. I still asked twice.`,
    steps: [
      {
        do: 'hear', to: 'b', short: 'heard', task: 'Hear from {b.full} in {town} what happened at the door.',
        brief: `Three knocks, very polite, every night at the same hour, and nobody is standing there. Since
          last week it can do voices. Yesterday it was my brother, and my brother has been dead for eight
          years. {b} opened the door once. Ask {b.him}.`,
        thanks: `It sounded like my girl. So I opened. There was nobody. Only the cold, and a smell of
          candles that have just gone out. And then it spoke, further off, from the wood. It was my own
          voice, and it said: thank you.`,
      },
      {
        do: 'hunt', by: null, to: 'a', at: 'wood',
        name: 'In a borrowed voice', task: 'Defeat the Caller {wood}.',
        thanks: `Whose voice did it have, at the end? ...No. Keep it. If it was one of ours, then we have
          heard it often enough, and if it was yours, then you have to live with it. Come in. Wipe your
          feet. Do you hear how quiet that door is?`,
      },
    ],
  },
];
