// Lines about people who have been carrying something for too long: a letter, a key, a kind word, a hundred books.
// How a tale is read stands in tables/errands.js.
export const byways = [
  {
    id: 'until-ten', line: 'Until ten o’clock', move: 'complaint',
    troubles: ['unquiet', 'sickness', 'feud', 'hunger'],
    cast: {
      a: {
        voice: ['dry', 'plain', 'anxious', 'grand'],
        roles: [
          'Gravedigger', 'Reeve', 'Bell ringer', 'Warden', 'Innkeeper', 'Healer', 'Storekeeper',
          'Schoolmaster', 'Schoolmistress', 'Baker',
        ],
      },
      b: { woman: false, voice: ['gruff', 'grand', 'dry', 'plain'] },
    },
    places: { cellar: 'cellar', shrine: 'shrine' },
    extras: {
      t: {
        name: 'Gaffer Timmis', garb: 'Farmer', at: 'cellar', from: 1, sits: true,
        hums: ['Honest. He said honest.', 'Is it ten yet? No? Good.'],
      },
    },
    steps: [
      {
        do: 'search', at: 'cellar', to: null, need: 1, look: 'coffin', thing: 'The box',
        verb: 'Try the lid of', short: 'lid tried',
        name: 'Everybody has been so kind',
        says: ['The lid fits. From underneath somebody says that it pinches a little at the elbow.'],
        task: 'See if the lid fits in {cellar}.',
        brief: `Tomorrow at ten we bury Gaffer Timmis. He dropped off after lunch, and that was that.
          Everybody has been so kind about him. He would not have known where to look. He lies in the
          cellar, where it is cool. See if the lid fits.`,
        thanks: `Under the lid lies an old man with his hands folded, quite pink, with one eye open. He puts
          a finger to his lips.`,
      },
      {
        do: 'hear', by: null, to: 't', name: 'He puts a finger to his lips', short: 'heard',
        task: 'Hear Gaffer Timmis in {cellar}.',
        thanks: `Ssh! I only lay down for a nap. When I woke up, they were all standing round me, being
          KIND. To me. In sixty years nobody has said so much as good morning. ...Let me hear the rest of
          it. Only until ten. And listen, what did {b} say?`,
      },
      {
        do: 'deliver', by: 't', to: 'b', name: 'What did he say?', short: 'asked',
        task: 'Ask {b.full} in {town} about Gaffer Timmis.',
        brief: `He was standing right at the back, and I could not hear it. Go and ask him. But do not let
          him notice anything. You have to look sad. Sadder. No, now you look as if you had toothache. That
          will do.`,
        thanks: `Timmis? The most honest man in the village. That is what I said. He owed me eleven crowns,
          and he always denied it. But one forgives a thing like that, at such an hour. Why do you ask? Have
          you got toothache?`,
      },
      {
        do: 'judge', by: null, to: 't', name: 'Eleven crowns in a sock', short: 'decided',
        task: 'Tell Gaffer Timmis in {cellar} what was said.',
        ask: `Honest? He said HONEST? ...I have got his eleven crowns. They are here, in the sock. I was
          always going to, and then I never did, and then it was too late to begin. What do I do now? They
          come at ten.`,
        answers: [
          {
            say: 'Walk in at ten, alive, with the sock.', cost: 'They will never be so kind again.',
            mark: ['longTable', 'shrine'],
            end: `Alive. In front of all of them. In this shirt? ...It would have been such a nice funeral.
              Give me your arm. I have been lying down since Tuesday, and my legs believe it.`,
            later: `He says good morning to everybody now, very loudly, and then he waits. We all say it
              back. One never knows.`,
          },
          {
            say: 'Lie still, and hear it to the end.', cost: '{b} will not see his eleven crowns.',
            mark: ['graveFlowers', 'shrine'],
            end: `To the end? With the singing? ...You are a bad person. I like you. Then put the lid back,
              but not quite. And light the candles nicely. One is only buried once, as a rule.`,
            later: `At the third verse the lid began to hum along. {b} still tells it at the inn. He has
              raised it to twenty crowns.`,
          },
        ],
      },
      {
        do: 'deliver', to: 'a', by: 't', if: 0, name: 'The guest of honour can walk', short: 'told',
        task: 'Tell {a.full} in {town} that nobody is dead.',
        brief: `Go on ahead and break it to them gently. Say that there has been a small change. And say
          that they need not send the cake back. I am coming up the stairs behind you, but there are eleven
          of them.`,
        thanks: `ALIVE? But I have... it is such a good hole! ...Well. He came in at ten, and put a sock
          down in front of {b}, and nobody breathed. Then {b} said: you old fraud. And that was the kindest
          thing that was said all day.`,
      },
      {
        do: 'light', at: 'shrine', by: 't', to: 'a', if: 1, need: 4, look: 'candleOut', then: 'candleLit',
        thing: 'Funeral candle', apart: 2.6, short: 'candles lit',
        name: 'One is only buried once', task: 'Light the 4 candles at {shrine} for ten o’clock.',
        brief: `Four of them, two on each side. That is how my mother had it. And do not stand where I
          cannot see you. If I have to sneeze, then you must weep very loudly. Can you weep? Practise a
          little.`,
        thanks: `It was so beautiful. He heard all of it, from under the lid, with the eleven crowns on his
          chest. And then they sang, and he sang along. That was the end of that. {b} is still looking for a
          word. It is not going to be HONEST.`,
      },
    ],
  },
  {
    id: 'three-locks', line: 'The chest with three locks', move: 'number',
    troubles: ['hunger', 'feud', 'fire', 'sickness'],
    cast: { a: { voice: ['grand', 'plain', 'dry', 'anxious'] }, b: {}, c: {} },
    places: { cellar: 'cellar', square: 'square' },
    steps: [
      {
        do: 'hear', to: 'b', name: 'The second key', short: 'key fetched',
        task: 'Ask {b.full} in {town} for the second key.',
        brief: `Once in fifty years we open the chest, and today is the day! It has three locks. I have the
          first key, {b} has the second, and {c} says that there is no third. Everybody is already standing
          in {square}, in his Sunday coat.`,
        thanks: `Here. I have worn it round my neck since my wedding. It has made a green mark. My mother
          gave it to me, and she said: when they open it, be out of town. She laughed. But she did pack a
          bag.`,
      },
      {
        do: 'deliver', to: 'c', name: 'There is no third key', short: 'asked',
        task: 'Ask {c.full} in {town} once more about the third key.',
        brief: `So that is two. Now go to {c}. {C.he} says that there never was a third. But {c.his} ears
          turn red when {c.he} says it, and {c.he} has been wearing a high collar since Sunday.`,
        thanks: `There is no third key! ...All right. There was one. I was twenty, and I was going to be
          married, and there was a button missing on my coat. I had it melted down. It is this one here.
          Take it, and turn round while I hold my coat together.`,
      },
      {
        do: 'search', at: 'cellar', to: null, need: 1, look: 'threeLocks',
        thing: 'The chest with three locks', verb: 'Open', short: 'chest opened',
        name: 'Two keys and a button', task: 'Open the chest in {cellar}.',
        says: [
          `One key, and another key, and a button. The third lock thinks about it for some time. Then it
            gives way.`,
        ],
        brief: `A button? For fifty years that was a BUTTON? ...Go down and try. I shall stay up here and
          talk to the people. I shall speak about our forefathers, and I shall speak slowly.`,
        thanks: `There is no gold in it. There is a sheet of paper, with one line on it for every fifty
          years. The last one says: WE TOOK THE GOLD IN THE YEAR OF THE FLOOD. IT WAS BREAD BY MONDAY.
          SORRY.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'It was bread by Monday', short: 'decided',
        task: 'Tell {a.full} in {town} what was in the chest.',
        ask: `Bread. ...My own grandfather wrote that, I know his S. Out there stand two hundred people in
          their best coats, and some of them have already spent it. I have to go out there now. With what?`,
        answers: [
          {
            say: 'Read them the sheet, all of it.', cost: 'There is no gold, and they will know it.',
            mark: ['tallyPost', 'square'],
            end: `All of it? The flood, too? ...Then they will know that they are here because somebody took
              it. Every one of them. Let me clear my throat first.`,
            later: `It was quiet, and then an old woman said: it was good bread. She had been four years
              old. After that nobody asked about the gold.`,
          },
          {
            say: 'Lock it again. Put something in for the next.', cost: 'Everybody gives, and nobody gets.',
            mark: ['threeLocks', 'square'],
            end: `Put something IN? They have come here to take something out! ...Give me that button. No.
              That goes in first. For the next one who has to get married and has nothing to hold his coat
              together.`,
            later: `There are nine rings in it, and a cow, on paper. We have written: DO NOT WAIT FOR FIFTY
              YEARS IF SOMEBODY IS HUNGRY.`,
          },
        ],
      },
      {
        do: 'deliver', by: 'a', to: 'c', if: 0, name: 'The next line', short: 'told',
        task: 'Tell {c.full} in {town} what has been written down.',
        brief: `They want me to write the next line. I have written: WE OPENED IT WITH A BUTTON. Go and tell
          {c} that. {C.he} will be sitting at home, waiting for somebody to come and be angry. And bring
          {c.him} the coat button back.`,
        thanks: `With a button. For everybody to read, in fifty years. ...I got married in that coat, you
          know. It held all evening. I shall sew it on again, but on the inside. One should not show off.`,
      },
      {
        do: 'gather', at: 'square', by: 'a', to: 'b', if: 1, need: 5, look: 'giftBowl', thing: 'Bowl',
        verb: 'Empty', apart: 3, short: 'bowls collected',
        name: 'And a cow, on paper', task: 'Take the 5 bowls round {square}, for {b.full}.',
        brief: `I have put bowls out, and turned my back, so that nobody feels looked at. Now you collect
          them. Whatever is in them is in them. Bring it all to {b}. {B.he} may turn the second key, since
          {b.he} has carried it for so long.`,
        thanks: `Look at that. A thimble. A baby’s shoe. And here somebody has put in his house key. That
          must have been a mistake. ...No. There is a note on it: IF NEED BE. My mother should have stayed.
          It would have been a good day to be in town.`,
      },
    ],
  },
  {
    id: 'first-of-the-month', line: 'On the first of the month', move: 'name',
    troubles: ['missing', 'cold', 'feud', 'shadow'],
    cast: {
      a: { woman: true, voice: ['gentle', 'plain', 'dry'] },
      b: { next: true, voice: ['gentle', 'plain', 'anxious', 'gruff'] },
    },
    places: {},
    steps: [
      {
        do: 'deliver', to: 'b', name: 'For my brother, by hand', short: 'letter brought',
        task: 'Bring the letter to my brother’s house in {b.town}.',
        brief: `On the first of the month I write to my brother in {b.town}, and on the tenth he answers.
          For nine years we have not met. It is my knees. Take him this one yourself, and then tell me how
          he looks.`,
        thanks: `Come in, and shut the door behind you. ...He is dead. In the second winter already. Her
          letter was lying under the door, and I thought: just this once. That is seven years ago. I know
          everything about her knees. I have never had so much post.`,
      },
      {
        do: 'judge', by: null, to: 'b', name: 'Just this once', short: 'decided',
        task: 'Tell {b.full} in {b.town} what you are going to say.',
        ask: `I practised his handwriting. I even learned chess, because he always wrote to her about his
          moves. ...You are going to go back to her now. What will you tell her?`,
        answers: [
          {
            say: 'The truth. She has a right to it.', cost: 'No more letters, for either of you.',
            end: `Yes. ...Of course. Would you take this with you? It is already written, for the tenth. I
              had such a good joke in it, about a hen. She need not read it. But I should not know where
              else to put it.`,
            later: `{b} was here on Sunday. We did not quite know what to say. So we sat down at two tables,
              and wrote it.`,
          },
          {
            say: 'That he looks well.', cost: 'From now on you lie as well.',
            end: `Well. Yes. Say that he looks well, and that he is a little thinner. ...Thank you. I shall
              ask about you now and then, in the letters. That is, he will. Then she can tell him how you
              are.`,
            later: `A letter came on the tenth. He asks how you are. He writes that you have an honest face.
              That made me laugh.`,
          },
          {
            say: 'Come with me. Tell her yourself.', cost: 'You have to look her in the eye.',
            end: `Myself? ...For seven years I have meant to, on every ninth. I always got as far as the
              gate. Wait. I only want to put on a clean shirt. She once wrote that one can tell everything
              by the shirt.`,
            later: `{b} comes on the first now, and stays until the tenth. We play chess. {B.he} lets me
              win, and thinks that I do not notice.`,
          },
        ],
      },
      {
        do: 'deliver', to: 'a', by: 'b', if: 0, name: 'For the tenth', short: 'told',
        task: 'Tell {a.full} in {town} the truth about her brother.',
        brief: `Tell her gently. She is not as strong as she writes. And say that he had it warm at the end,
          and that I held his hand. I tried to put that into a letter, once. It did not sound like him.`,
        thanks: `I know. ...I have known it since the third letter. He never could spell KNEES. But somebody
          was sitting there, writing to me about hens. One does not simply stop that. Does {b} live alone?
          Go back once more. And tell {b.him}: I expect the next one on the tenth.`,
      },
      {
        do: 'hear', by: 'a', to: 'b', if: 0, name: 'The tenth, as usual', short: 'told',
        task: 'Tell {b.full} in {b.town} what she said.',
        brief: `And say that the joke about the hen was good. I had to sit down. {B.he} is to sign with
          {b.his} own name from now on. I want to know at last to whom I have been telling everything about
          my knees.`,
        thanks: `Since the third? All those years? And she went on asking about his cough! ...With my own
          name. I shall have to practise that. I have not written it for seven years.`,
      },
      {
        do: 'deliver', to: 'a', by: 'b', if: 1, name: 'A little thinner', short: 'told',
        task: 'Tell {a.full} in {town} that he looks well.',
        brief: `Say: a little thinner, but well. And that he is wearing the scarf. He did wear it, right to
          the end. Then that much would be true, at least.`,
        thanks: `So he looks well. And he still has his hair? ...My brother was bald at twenty. You are a
          kind person, and you are a dreadful liar. Sit down. I have known it since the third letter. He
          never could spell KNEES. But do not say anything to {b}. {B.he} would stop.`,
      },
      {
        do: 'hear', to: 'a', by: 'b', if: 2, name: 'In a clean shirt', short: 'brought along',
        task: 'Speak with {a.full} in {town} first.',
        brief: `You go in first. I shall stand by the gate. If she sits down, then I shall come in. If she
          shouts, then I shall come in as well. It is only if she says nothing that I have no plan.`,
        thanks: `I know who that is out there. I have known it since the third letter. My brother never
          could spell KNEES. ...Look at that, a clean shirt. Seven years! Go and open the gate. And tell
          {b.him} that there is soup, and that {b.he} still owes me a move.`,
      },
    ],
  },
  {
    id: 'a-hundred-and-six', line: 'A hundred and six books', move: 'question',
    troubles: ['cold', 'hunger', 'sickness'], from: 12,
    lands: ['frost', 'wolfpine', 'cloudsteps', 'larkmoor'],
    cast: {
      a: { voice: ['plain', 'gruff', 'anxious', 'gentle'] },
      b: { voice: ['gentle', 'dry', 'plain', 'anxious'] },
    },
    places: { cellar: 'cellar', square: 'square', wood: { in: 'field', far: [140, 700] } },
    steps: [
      {
        do: 'search', at: 'cellar', need: 3, look: ['lastLogs', 'chairPile', 'bookChest'],
        thing: ['Last logs', 'Broken chairs', 'Chest of books'], verb: 'Count', apart: 2.6,
        short: 'heaps counted', name: 'What is left to burn',
        says: [
          'Eleven logs. One of them is damp.', 'Two chairs, and half a third.',
          'Books. A hundred and six of them. They are sorted, and somebody has dusted them.',
        ],
        task: 'Count what is left to burn in {cellar}.',
        brief: `Can you count? I have counted three times, and I would so like to have been wrong. It is
          about what is left to burn, down in the cellar. The old people say that there are fourteen days of
          frost still to come.`,
        thanks: `Eleven logs, and two chairs. That is four days. ...And the books. You need not say
          anything. I saw them as well. Everybody has seen them, and nobody has said it.`,
      },
      {
        do: 'hear', to: 'b', name: 'Nobody has said it', short: 'heard',
        task: 'Speak with {b.full} in {town} about the books.',
        brief: `They belong to {b}, if they belong to anybody. Every child here has learned to read from
          them. I cannot ask {b.him} that. I learned to read from them, too. I got as far as page nine.`,
        thanks: `I know why you have come. My father copied out forty of them himself. I have taken them all
          off the shelf, and I have sorted them. By how well they would burn. The one about the stars comes
          last. ...I only want somebody else to say it.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Fourteen days', short: 'decided',
        task: 'Tell {a.full} in {town} what is going to be burned.',
        ask: `{b} has sorted them? ...There are eleven children, and one of them is four weeks old. Fourteen
          days. There is dead wood out there {wood}, but nobody has come back from there since the snow. Say
          it.`,
        answers: [
          {
            say: 'Burn the books, but read each one first.', cost: 'A hundred and six books.',
            mark: ['firePot', 'square'],
            end: `Read them first. ...All of them? Aloud? Then we should have to sit close together, and
              somebody would always be reading, and somebody would always be awake. Yes. Light the pots.
              Everybody is to come.`,
            later: `The baker knows the whole book about the stars. The smith has the cough remedies. It is
              an odd library, but it can walk.`,
          },
          {
            say: 'I shall fetch the wood.', cost: 'You go out there alone.', mark: ['woodStack', 'square'],
            end: `You? Alone? ...I shall not say no. I should like to, but I have thought of the four weeks.
              Take my gloves. And if you are not back by dark, then we begin with the book about fishing.
              Nobody will miss that one.`,
            later: `We had two logs left when it thawed. I have put them in the case where the book about
              fishing was.`,
          },
        ],
      },
      {
        do: 'light', at: 'square', by: 'a', to: 'b', if: 0, need: 3, look: 'firePotOut', then: 'firePot',
        thing: 'Cold fire pot', apart: 3.4, short: 'fires lit',
        name: 'The one about the stars comes last', task: 'Light the 3 fire pots in {square}, for {b.full}.',
        brief: `Three pots, close together. {b} is bringing the first basket. {B.he} asks whether you would
          put the first one in. {B.he} says that {b.his} hand will not open.`,
        thanks: `We read so slowly. Everybody has learned a page by heart, or ten. When the stars went in,
          nobody was looking into the fire. They were all looking at the baker, and he said it from
          beginning to end. ...I had thought that I should be poorer now.`,
      },
      {
        do: 'gather', at: 'wood', by: 'a', to: 'a', if: 1, need: 6, look: 'deadWood', thing: 'Dead wood',
        verb: 'Load', apart: 8, short: 'loads fetched',
        name: 'Take my gloves', task: 'Gather 6 loads of dead wood {wood}.',
        brief: `Only what lies on the snow. Whatever is under it is wet. If you hear something, do not run,
          for one falls. We are going to keep a lamp burning on the wall. I shall hold it myself.`,
        thanks: `You came out of the white with a whole tree on your back. ...I was not weeping. That was
          the lamp, it smokes. Come to the stove. {b} is reading to them, the one about the stars. We can
          take our time over it now.`,
      },
    ],
  },
  {
    id: 'thirty-four-mouths', line: 'Thirty-four mouths', move: 'refusal', from: 16,
    only: ['raiders', 'hunger', 'feud'], troubles: ['raiders', 'hunger'],
    cast: {
      a: {
        voice: ['plain', 'gentle', 'dry', 'gruff'],
        roles: [
          'Schoolmaster', 'Schoolmistress', 'Warden', 'Reeve', 'Innkeeper', 'Baker', 'Midwife', 'Healer',
          'Captain', 'Storekeeper', 'Weaver', 'Watchman', 'Watchwoman',
        ],
      },
    },
    places: { field: { in: 'field', far: [120, 460] }, road: { in: 'road', far: [260, 760] }, edge: 'edge' },
    foe: { who: 'folk', at: 'road' },
    extras: {
      c: {
        name: 'Ysolde Marrack', garb: 'Trapper', at: 'field', woman: true,
        hums: [
          'Thirty-four. Nine sacks. It does not come out, whichever way I turn it.',
          'We have washed. You can tell them that.',
        ],
      },
    },
    steps: [
      {
        do: 'scout', at: 'field', to: 'c', name: 'Without a pitchfork', short: 'spoken with',
        task: 'Speak with the woman who is waiting {field}.',
        brief: `No, I shall not ring the bell yet. There is a woman {field}, by herself, with a white cloth
          on a stick. Her people have taken our corn since the spring. Go to her, without a pitchfork. We
          have tried pitchforks.`,
        thanks: `One of you, and not twelve? Then sit down. I can do sums, that is my trouble. We are forty,
          and there are nine sacks, and there is a winter. {a} knows me. I sat in the third row, and I
          learned to count there. ...I am tired of robbing people. I want to be neighbours.`,
      },
      {
        do: 'slay', at: 'road', by: 'c', to: 'c', need: 6, short: 'stopped',
        name: 'Six who left last night', task: 'Stop 6 {foes} {road}.',
        brief: `Six of mine do not care for sums. They left last night to burn your storehouse, so that
          nobody can make peace over it. I cannot raise a hand against my own. But I can tell you which way
          they went.`,
        thanks: `All six. ...The tall one could sing. You need not know that. I only wanted to have said it
          to somebody. Thirty-four, then. Go in and tell them that. Say that I have told you the truth, and
          what it cost.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'She sat in the third row', short: 'decided',
        task: 'Tell {a.full} in {town} what you have seen.',
        ask: `So she told you herself where they were. ...She was always the first to put up her hand. They
          are all sitting in the inn, shouting. They want it from somebody who has been out there. What do
          we do with thirty-four people?`,
        answers: [
          {
            say: 'Give them the fallow land. Let them stay.', cost: 'Your neighbours have robbed you.',
            mark: ['furrowsNew', 'edge'],
            end: `The fallow land. Nobody has wanted it for twenty years. ...They will hate me for a winter.
              And at harvest they will need hands, and there will be sixty-eight of them. That is a sum that
              I can explain.`,
            later: `They have ploughed as far as the brook. Yesterday one of them brought back a sack. The
              same sack. Washed.`,
          },
          {
            say: 'Bread for the road, and no more than that.', cost: 'In spring they will be hungry again.',
            mark: ['bundles', 'edge'],
            end: `Bread for the road. That will find a majority. ...I taught her that one shares what one
              has. It was a sum with apples. She will remember it. I should like to be the one who brings
              her the bread.`,
            later: `Somebody has carved a number into the milestone: 34. And under it in the spring: 35.
              They have had a child.`,
          },
        ],
      },
      {
        do: 'tend', at: 'field', by: 'a', to: 'c', if: 0, need: 4, look: 'turf', then: 'trench',
        thing: 'Corner of the field', verb: 'Mark out', apart: 9, short: 'corners marked',
        name: 'Four corners', task: 'Mark the 4 corners of the new land {field}.',
        brief: `Then we do it properly, with four corners, so that nobody can move them at night. Cut the
          turf, and show her where it begins. And give her this slate. It is hers. She left it under the
          bench, the day when she ran away.`,
        thanks: `From there to there? All of it? ...My slate. The sum is still on it. FORTY LESS SIX. And I
          had got it wrong! Look. Thirty-five, it says. I must have counted somebody who was not there yet.`,
      },
      {
        do: 'deliver', by: 'a', to: 'c', if: 1, name: 'A sum with apples', short: 'bread brought',
        task: 'Bring the bread to Ysolde Marrack {field}.',
        brief: `Thirty-four loaves. I have counted them twice. I meant to come along, and then I put on my
          coat, and I took it off again. Say to her... no. Do not say anything. Give her the slate that is
          lying on top.`,
        thanks: `Thirty-four. To the loaf. ...That is my old slate. IF THERE ARE TEN APPLES, AND ONE OF YOU
          HAS NONE. I never finished it. Tell {a} that I know what the answer is. And that we shall not come
          this way again. For {a.his} sake.`,
      },
    ],
  },
  {
    id: 'both-have-packed', line: 'The water has to go somewhere', move: 'object', from: 34,
    troubles: ['hunger', 'sickness', 'missing', 'feud'],
    cast: {
      a: {
        voice: ['plain', 'gruff', 'dry', 'anxious'],
        roles: [
          'Reeve', 'Warden', 'Innkeeper', 'Schoolmaster', 'Schoolmistress', 'Storekeeper', 'Captain', 'Baker',
          'Watchman', 'Watchwoman', 'Farmer', 'Healer', 'Beekeeper', 'Bell ringer',
        ],
      },
      b: { next: true, voice: ['gentle', 'plain', 'dry', 'gruff'] },
    },
    places: { shore: { in: 'shore', far: [90, 900] }, edge: 'edge' },
    steps: [
      {
        do: 'search', at: 'shore', need: 3, look: 'stonewall', thing: 'Wall of the dam', verb: 'Look over',
        apart: 5, short: 'places seen', name: 'As thin as a hair',
        says: [
          'Dry, as far up as an arm can reach.', 'Damp. The moss on it is new, and very green.',
          'A thread of water, as thin as a hair. When you put your ear to it, it sings.',
        ],
        task: 'Look over the dam in 3 places {shore}.',
        brief: `With this stick I measure the water behind the dam, and yesterday I came to the end of the
          stick. My father built that wall. For forty years I have walked past it, and looked the other
          way. Do you have good eyes?`,
        thanks: `It sings. ...Then we have until the day after tomorrow. My father told me about that, and
          made me promise to forget it. There are two gates in the wall. One of them lets the water out
          over our fields. The other one lets it out over {b.town}.`,
      },
      {
        do: 'hear', to: 'b', name: 'What lies below', short: 'spoken with',
        task: 'Speak with {b.full} in {b.town} about the dam.',
        brief: `Go over and find {b}. {B.he} got the other half of the plan from {b.his} mother. Say that
          we are only counting the gates. No. {B.he} is not stupid. Say it as it is.`,
        thanks: `So it sings on your side as well. I have known since Monday, and I lie awake. Below our
          gate lie the low houses, and sixty people in them. Below yours lies a year of bread for two
          villages. I am asking for nothing. I am only telling you what lies where.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Two gates', short: 'decided',
        task: 'Tell {a.full} in {town} which gate to open.',
        ask: `Sixty beds. And here a whole harvest, and the seed for the next one. Whichever it is, I
          shall have to do it, and afterwards I shall have to live between the two of them. You have seen
          worse things than I have. Which gate?`,
        answers: [
          {
            say: 'Yours. A field can be ploughed again.', cost: 'No harvest this year, and little the next.',
            mark: ['trench', 'edge'],
            end: `Ploughed again. My father would have said that, too, and then he would have gone out,
              and not come in until it was dark. ...All right. I shall tell them at supper. No. After
              supper. They ought to have eaten.`,
            later: `The water stood in the barley for nine days. There are fish in the barn. And every
              morning a cart comes over from {b.town}, with bread.`,
          },
          {
            say: 'Theirs. But first we empty the houses.', cost: 'Sixty people lose all that they have.',
            mark: ['longTable', 'edge'],
            end: `First the houses. And somebody has to go in and say it to them, and it cannot be me.
              They would see by my face that I am glad. ...I am glad. God forgive me. Go, and be quick.`,
            later: `Sixty people are living in our barns, and nobody can hear himself think. We finished
              the first new house last week. On the hill, this time.`,
          },
        ],
      },
      {
        do: 'tend', at: 'shore', by: 'a', to: 'b', if: 0, need: 3, look: 'sluiceShut', then: 'sluiceOpen',
        thing: 'Old sluice', verb: 'Open', apart: 7, short: 'sluices open', name: 'As if it had been easy',
        task: 'Open the 3 sluices of the dam {shore}.',
        brief: `Three sluices, and forty years of rust on them. My hands are no good today. Open them, and do
          not look round when it comes. Then go to {b}, and say that they can go to bed. Say it as if it
          had been easy.`,
        thanks: `You have opened YOURS? ...But there is nobody in the low houses. We carried the last bed
          up the hill this morning. We had agreed on it, all sixty of us. We were going to come over
          tonight, and tell you that you may open ours.`,
      },
      {
        do: 'deliver', by: 'b', to: 'a', if: 0, name: 'Do not explain it', short: 'loaf brought',
        task: 'Bring the loaf to {a.full} in {town}.',
        brief: `Take this loaf over to {a}, and do not explain it. No, do. Say that we were standing on
          the hill, beside our own beds, and heard the water go the other way. Nobody could speak. And
          then somebody went and lit the oven.`,
        thanks: `They had carried up their beds. And we had... Then there was nobody below that wall any
          more, on either side? We could have tossed a coin for it. ...Give me the loaf. No. You cut it. I
          cannot see properly just now.`,
      },
      {
        do: 'deliver', by: 'a', to: 'b', if: 1, name: 'Until tomorrow at noon', short: 'told',
        task: 'Tell {b.full} in {b.town} to empty the low houses.',
        brief: `Say that they have until tomorrow at noon. Say that we have carts, and barns, and soup.
          And say that it was I who decided it, and nobody else. They ought to have a face for it.`,
        thanks: `You need not go on. Look behind you. That is the last of the beds. We began on Tuesday,
          all sixty of us, without a word. For somebody over there would have had to ask it of us, and
          nobody ought to have to ask a thing like that. Open it.`,
      },
      {
        do: 'tend', at: 'shore', by: 'b', to: 'a', if: 1, need: 3, look: 'sluiceShut', then: 'sluiceOpen',
        thing: 'Old sluice', verb: 'Open', apart: 7, short: 'sluices open',
        name: 'The second house from the left', task: 'Open the 3 sluices of the dam {shore}.',
        brief: `It ought to be my hand, but I was born in the second house from the left. There are three
          bars. Afterwards, go to {a}, and say that there is nothing to forgive. And say that we are
          bringing our own spoons.`,
        thanks: `It went past us like a herd. The second house from the left stood the longest. ...There
          they come, up the road, with their beds on their backs. Come and give me a hand. I have a great
          many cows to move.`,
      },
    ],
  },
];
