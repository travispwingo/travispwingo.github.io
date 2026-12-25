// Lines about people who have to live next to each other, and next to other things. How a tale is read stands in
// tables/errands.js.
export const neighbours = [
  {
    id: 'two-deeds', line: 'Two deeds', move: 'boast', troubles: ['feud'],
    cast: { a: { voice: ['grand', 'gruff', 'dry', 'plain'] }, b: { tie: true } }, places: { cellar: 'cellar', edge: 'edge' },
    steps: [
      {
        do: 'hear', to: 'b', name: 'Everybody gets the frame', short: 'heard', task: 'Hear what {b.full} in {town} says about the water.',
        brief: `The water is mine, from the spring to the last willow. I have the deed, and I have had it framed! {b} says otherwise. {b} has a loud
          voice. Go and find out if there is anything behind it.`,
        thanks: `Did {a} show you the frame? Everybody gets the frame. I have a deed too, folded up small, because I work for a living. Same water, same
          lord, same seal. Look at the date. Go on.`,
      },
      {
        do: 'search', at: 'cellar', by: 'b', to: null, need: 1, look: 'ledger', thing: 'The old lord’s book', verb: 'Open', short: 'found',
        name: 'Busy before lunch', task: 'Find the old lord’s book in {cellar}.',
        brief: `Both of them are from the same morning. Either one of us has a very good forger, or somebody was very busy before lunch. The old lord’s book is
          still in {cellar}. I will not go. {a} would say that I had written in it.`,
        thanks: `Both deeds stand in the book, one under the other, in the same ink. The old lord sold the water twice before lunch. Beside them he has written
          a note to himself: DO NOT LET THESE TWO MEET.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Do not let these two meet', short: 'decided', task: 'Tell {a.full} in {town} whose water it is.',
        ask: 'Well? One of us is a thief. I have cleared a space on the wall for whatever you say next.',
        answers: [
          {
            say: 'It is yours, by one line.', cost: '{b} must pay for every bucket.',
            end: `By one line. But first! ...So {b.he} will have to carry the water past my window, every morning, and look at me. I had thought that this
              would feel better.`,
            mark: ['bucketPost', 'edge'], later: '{b} goes by with the buckets every morning, and sings. {a} has begun to get up early for it.',
          },
          {
            say: 'It is {b}’s. You only look at it.', cost: 'The deed is only a picture now.',
            end: `A picture. It is a good frame, though. I could put the cat in it. ...{b} does use it, I will say that. I have only ever owned it.`,
            mark: ['bucketPost', 'edge'], later: 'There is a picture of a cat in that frame now. It is a better likeness than the deed was.',
          },
          {
            say: 'He cheated you both. Dig a second channel.', cost: 'Two days of digging, side by side.',
            end: `Dig? With {b}? At the same ditch, on the same day? And who would hold the lantern? ...I shall want to have the spade framed.`,
            mark: ['trench', 'edge'], later: 'Mind the new channel. Everybody falls into it once.',
          },
        ],
      },
      {
        do: 'deliver', to: 'b', if: 0, name: 'Past the window', short: 'told', task: 'Tell {b.full} in {town} how it was decided.',
        brief: `Somebody has to tell {b}. I cannot do it. I would smile, and I would not mean it, and {b.he} would see both. The first bucket can wait until
          Monday, you may say that, too.`,
        thanks: `By one line. Well. Then I shall go past that window every morning, and I shall sing. {a} has never heard me sing. There is no deed against
          that.`,
      },
      {
        do: 'deliver', to: 'b', if: 1, name: 'The first bucket', short: 'told', task: 'Tell {b.full} in {town} how it was decided.',
        brief: `Say to {b.him}: it is yours. And tell {b.him} that I said so. I should like it to be known that I said so, and I should like not to be there.`,
        thanks: `Mine? And {a} said so {a.self}, with that mouth? ...I shall take {a.him} the first bucket, then. Not a large one. But I shall fill it to the
          top.`,
      },
      {
        do: 'mend', at: 'edge', to: 'b', if: 2, need: 4, look: 'turf', then: 'trench', thing: 'Uncut turf', verb: 'Dig', apart: 4, short: 'places dug',
        name: 'Side by side', task: 'Dig the 4 places by {edge} where they will not.',
        brief: `We have begun at the two ends, so that we do not have to talk. That leaves the middle. Four places. If neither of us digs there, then
          neither of us has given way. You see how it is.`,
        thanks: `It runs! It runs on both sides. And {a} did have the spade framed. But it hangs over my door, so I count that as winning.`,
      },
    ],
  },
  {
    id: 'three-lines', line: 'Three lines', move: 'question', troubles: ['feud', 'missing', 'hunger'],
    cast: { a: { voice: ['grand', 'anxious', 'dry', 'gentle'] } },
    places: { field: { in: 'field', far: [80, 400] }, square: 'square' }, extras: { g: { name: 'Osric Penny', garb: 'Weaver', at: 'field', from: 0,
      hums: ['The coat is too good for me. That is what frightens me.',
        'I said that I would be five minutes. When was that?'] } },
    steps: [
      {
        do: 'scout', at: 'field', to: 'g', name: 'A man in a new coat', short: 'found', task: 'Find the groom {field}.',
        brief: `Have you seen a man in a new coat? He is to be married at noon. It is past noon. There are sixty people in there, and one of them has begun to
          sing. Find him. But do not run. People look when somebody runs.`,
        thanks: `Is she angry? I would be angry. I love her. I would marry her twice. But there is a speech. I have to stand up, and they will all be looking,
          and I cannot speak when there are more than two people and a goat.`,
      },
      {
        do: 'gather', at: 'field', by: 'g', to: 'g', need: 5, look: 'herb', thing: '{herb}', short: 'flowers picked', name: 'Something to hold',
        task: 'Pick 5 {herb} flowers {field}.',
        brief: `Give me something to hold. If I had flowers, I could look at them, and not at the people. Five would do. I promise that I will still be here. Most
          of me will.`,
        thanks: 'They are shaking. No, that is me. I have put the whole speech on paper, look. It is three lines. I have been at it since the spring.',
      },
      {
        do: 'judge', by: null, to: 'g', name: 'The whole speech', short: 'decided', task: 'Tell Osric Penny what to do {field}.',
        ask: `THEY SAY I TALK TOO LITTLE. SHE NEVER SAID SO. THAT IS MY WHOLE SPEECH. There. I can say it to you. I cannot say it to sixty people. Help
          me.`,
        answers: [
          {
            say: 'Say it to her. Let the others lean in.', cost: 'He has to do it himself.',
            end: `To her. Only to her. And if the others cannot hear? ...Then they will have to be quiet, for once. Oh. That is rather good.`,
            mark: ['weddingBow', 'square'], later: 'We still ask Osric what he said. PRIVATE, he says. There were sixty of us.',
          },
          {
            say: 'Give me the paper. I will read it.', cost: 'You will speak to sixty people.',
            end: `You would? Then I should only have to stand there, and be looked at, and love her? I can do that. I have been practising that for years.`,
            mark: ['weddingBow', 'square'], later: 'You read at the wedding! My aunt wants you for her funeral. She is quite well, but she likes to plan.',
          },
        ],
      },
      {
        do: 'deliver', by: 'g', to: 'a', if: 0, name: 'Sixty people like mice', short: 'told', task: 'Tell {a.full} in {town} that the groom is coming.',
        brief: `Go in before me, and say that I am coming. Do not say it loudly. If they cheer, I shall be back out here before you have shut the door.`,
        thanks: `He spoke! Nobody heard a word, and she has wept all over my best tablecloth. Sixty people were as quiet as mice. Eat something. There is a whole
          pig, and it feels neglected.`,
      },
      {
        do: 'deliver', by: 'g', to: 'a', if: 1, name: 'Read it slowly', short: 'read', task: 'Read the speech to {a.full} and the guests in {town}.',
        brief: `Here is the paper. Read it slowly, or it will be over before she has found her handkerchief. I shall be standing right behind you. If I fall down,
          read on.`,
        thanks: `You read beautifully. At the last line he said it along with you, out loud, and never noticed. Everybody else did. Eat something, quickly, before
          they start to dance.`,
      },
      {
        do: 'light', at: 'square', need: 4, look: 'candleOut', then: 'candleLit', thing: 'Cold lantern', apart: 3, short: 'lanterns lit', name: 'Now it is a wedding',
        task: 'Light the 4 lanterns in {square} for the dance.',
        brief: `They want to dance, and it is getting dark, and nobody has lit the lanterns. That was the groom’s work, and he is busy being happy. Four of them, in
          the square, if you have a hand free.`,
        thanks: 'There. NOW it is a wedding. Look at him. He has not said a word for an hour, and she has not stopped laughing.',
      },
    ],
  },
  {
    id: 'he-ran', line: 'Two words on a stone', move: 'name', troubles: ['unquiet'], only: ['unquiet', 'shadow', 'missing', 'raiders', 'sickness'],
    cast: { a: { voice: ['gentle', 'anxious', 'dry', 'plain'] }, b: {} }, places: { shrine: 'shrine' },
    extras: { p: { name: 'Perrin Cobb', called: 'Polite Dead Man', known: 2, garb: 'Schoolmaster', at: 'shrine', ghost: true, off: 3, from: 0,
      hums: ['Do excuse me. I do not mean to hover.',
        'One forgets how loud grass is.'] } },
    steps: [
      {
        do: 'hear', to: 'p', name: 'Excuse me', short: 'heard', task: 'Ask the dead man by {shrine} what he wants.',
        brief: `A dead man stands by {shrine}, with his hat in his hands. When you come near, he says excuse me. I have borne it for a week. I could bear
          howling. I cannot bear his manners any longer. Ask him what he wants.`,
        thanks: `Excuse me. It is only about the stone. I do not like to make a fuss. I have tried to lie under it, but I keep thinking that they mean somebody
          else.`,
      },
      {
        do: 'tend', at: 'shrine', by: 'p', to: null, need: 1, look: 'graveMoss', then: 'graveClean', thing: 'Mossy stone', verb: 'Clean', short: 'cleaned',
        name: 'The second from the wall', task: 'Clean the mossy stone by {shrine}.',
        brief: `It is the second one from the wall. I have tried, but my hands go through the brush. Please do not trouble about the edges.`,
        thanks: `PERRIN COBB, says the stone. HE RAN. That is all. Under it somebody has begun to carve another line, and has stopped after one letter.`,
      },
      {
        do: 'hear', by: null, to: 'b', name: 'Two words on a stone', short: 'heard', task: 'Ask {b.full} in {town} about Perrin Cobb.',
        thanks: `My grandmother carved that. He ran from the bridge, out of plain fear, and he ran right through here, screaming. So everybody woke up. We are all
          alive because he was a coward. Nobody ever knew how to put that on a stone.`,
      },
      {
        do: 'judge', by: 'b', to: 'p', name: 'Room for one more line', short: 'told', task: 'Tell the dead man by {shrine} what the stone will say.',
        brief: `There is room for one more line. I have the chisel, and I never had the courage. Do not ask him. He would only say that it does not matter. You
          decide it, and tell him.`,
        ask: 'Excuse me. Have you found out who it is for? It is quite all right if it is not me.',
        answers: [
          {
            say: 'HE RAN, AND SO WE LIVED.', cost: 'Everybody will read that he ran.',
            end: `Yes. I did run. I have stood here all these years hoping that nobody would say it. Now you have, and it is not so very heavy. And so they lived?
              All of them?`,
            mark: ['graveFlowers', 'shrine'], later: 'The children play Cobbe now. One of them runs, and all the others have to wake up.',
          },
          {
            say: 'HE WOKE US ALL.', cost: 'It leaves out the fear.',
            end: `Woke them? Is that what I was doing? That is very kind of somebody. I think that I could lie under that. I may have to practise a little, the first
              few nights.`,
            mark: ['graveFlowers', 'shrine'], later: 'Somebody said good morning to me by the shrine, and excuse me. When I turned round, there was only grass.',
          },
        ],
      },
      {
        do: 'mend', at: 'shrine', by: 'p', to: 'b', need: 1, look: 'graveClean', then: 'graveFlowers', thing: 'Perrin’s stone', verb: 'Carve', short: 'line carved',
        name: 'There is an E', task: 'Carve the last line into the stone by {shrine}.',
        brief: `Not too deep, please. And if there should be room at the end of my name, there is an E. C, O, double B, E. I never liked to mention it.`,
        thanks: `An E. All this time, and he never said a word about the E. I went by this morning, and nobody was standing there. There was a hat on the stone. Then
          there was not.`,
      },
    ],
  },
  {
    id: 'wolf-rent', line: 'The ninth night', move: 'number', troubles: ['beasts'], only: ['beasts', 'hunger', 'cold', 'missing', 'raiders'],
    cast: { a: { voice: ['anxious', 'plain', 'gentle', 'dry'] } },
    places: { meadow: { in: 'meadow', far: [70, 320] }, wood: { in: 'field', far: [220, 740] } }, foe: { who: 'beast', at: 'wood' },
    beast: { name: 'Old Latch', who: 'hound', at: 'wood' },
    steps: [
      {
        do: 'search', at: 'meadow', need: 3, look: ['gateLatch', 'pawPrint', 'woolTuft'], apart: 4, short: 'places searched', name: 'It latches the gate',
        thing: ['Fold gate', 'Great paw print', 'Tuft of wool'], verb: 'Look at',
        says: ['The latch is down. There are tooth marks on it, careful ones.',
          'It would not fit on a plate. All round it are small ones, twenty at least, and every one of them points away.',
          'There is blood on it. It is black, and smells of pitch. It is not from a sheep.'],
        task: 'Look round the sheepfold {meadow}.',
        brief: `Every ninth night a wolf takes one of my sheep. Only one, and it latches the gate behind it. I could live with a wolf. It is the latch
          that keeps me awake.`,
        thanks: `Away? The small ones were running away from it? So there are others. I have never counted any others. Oh dear. Now I shall have to
          count those as well.`,
      },
      {
        do: 'slay', at: 'wood', to: null, need: 5, name: 'The other ones', short: 'driven off', task: 'Defeat 5 {foes} {wood}.',
        brief: `The prints come from out there, {wood}. Please see to the others, to those {foes}. And if the big one stands there and looks at you, do not do
          anything before you have thought about it.`,
        thanks: `When the last of them is down, something grey stands there, as high as your shoulder and full of old scars. It looks at what you have
          done, and sneezes. Then it turns round three times, and lies down where the path comes out.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'One in nine nights', short: 'decided', task: 'Tell {a.full} in {town} about the grey wolf.',
        ask: `It guards us? For one sheep in nine nights? That is forty in a year. I lose more than that to the cousin who minds them. But there is a bounty on it.
          I nailed it up myself. What do I do?`,
        answers: [
          {
            say: 'Take down the bounty. Pay the sheep.', cost: 'One sheep every ninth night, for good.',
            end: `Then it is not a thief at all. It is rent. I shall write it down under Rent. I have been behind with mine, too, and nobody has ever been so civil
              about it.`,
            mark: ['wolfRest', 'wood'], later: 'We leave the gate on the latch on ninth nights. It seems more polite.',
          },
          {
            say: 'A wolf is a wolf. I will end it.', cost: 'Nobody will hold back the others.',
            end: `You are sure? Then do not explain it to me. Only be quick. It was always so careful with the latch.`,
            mark: ['bones', 'wood'], later: 'Something got at the geese last night. The old one never took geese.',
          },
          {
            say: 'Build a wall there, so that it need not.', cost: 'Four gaps, and the stones are heavy.',
            end: `A wall! Then it could rest a little. It limps, did you see? I have seen it from the window. I never told anybody that I look out for it.`,
            mark: ['stonewall', 'wood'], later: 'My boy waved at the grey one. It did not wave, but it thought about it.',
          },
        ],
      },
      {
        do: 'tend', at: 'meadow', if: 0, need: 1, look: 'sheep', thing: 'Grumpy ewe', verb: 'Tie up', short: 'rent paid', name: 'Written down under Rent',
        task: 'Tie the grumpy ewe to the fold gate {meadow}.',
        brief: `It is the ninth night. She is the grumpy one, with the black ear. She has bitten me twice. I thought that if somebody has to be the rent, it might as
          well be her. Would you? I cannot look at her ear.`,
        thanks: `In the morning the gate was latched, and there she stood, outside of it, without a scratch. It had brought her back. She has been very quiet since.
          So have I.`,
      },
      {
        do: 'hunt', at: 'wood', if: 1, name: 'Old Latch', task: 'Defeat Old Latch {wood}.',
        brief: `We called it Old Latch, the children and I. One should not give names. It lies {wood}, always in the same place. It will not run from you. I do not
          think that it has ever run from anybody.`,
        thanks: `So it is done. I counted the fold on the ninth night, and they were all there. I counted them on the tenth night, as well. I did not sleep on either.`,
      },
      {
        do: 'mend', at: 'wood', if: 2, need: 4, look: 'rubble', then: 'stonewall', thing: 'Fallen stones', apart: 3.4, short: 'gaps closed', name: 'So that it can rest',
        task: 'Close the 4 gaps in the old wall {wood}.',
        brief: `There was a wall out there once, in my grandfather’s time. The stones are still lying about. If you see it, say that it is for its own good. No. Say that
          it is for its leg.`,
        thanks: `The wall stops the small ones, so the old one has only the big ones to mind. It takes half of what it used to. That is either thanks, or age.`,
      },
    ],
  },
];
