// Errands for those who have come very far, from level 30 on. Whoever could ask anybody asks somebody else for
// firewood: here it is about what nobody else can be asked. How they are read stands in errands.js.
export const ordeals = [
  {
    id: 'the-last-of-them', move: 'boast', from: 30, troubles: ['beasts', 'missing', 'cold'],
    cast: { a: { voice: ['gruff', 'grand', 'dry'], woman: false } },
    places: { wood: { in: 'wood', far: [120, 700] } },
    name: 'The last of them',
    steps: [
      {
        do: 'search', at: 'wood', need: 3, look: 'pawPrint', thing: 'Great track', verb: 'Read', apart: 9,
        short: 'tracks read',
        says: [
          'A paw as wide as a cartwheel. The rain has filled it, and a frog has moved in.',
          'A bed in the bracken, still warm. It is a very large bed for one.',
          'A man’s boots, and the great paws beside them, step for step, all the way to the gate.',
        ],
        task: 'Read the 3 great tracks {wood}.',
        brief: `Fifty years, and I have brought down every one of them but the last! He is out there
          {wood}, and I am seventy-eight, and my eyes are no good for tracks any more. Find out where he
          sleeps. The rest I shall do myself.`,
        thanks: `Beside my own? All the way to the gate? ...I did hear something behind me, now and then,
          when I came home at night. I thought that it was my knee.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'A very large bed for one', short: 'answered',
        task: 'Tell {a.full} in {town} what you have found.',
        ask: `So he knows where I live. And I have never locked that door. He could have had me on any
          night these ten years. ...You have seen where he sleeps. It is written all over your face. Will
          you say it, or not?`,
        answers: [
          {
            say: 'Under the leaning tree. Go and see him.', cost: 'Perhaps only one of them comes home.',
            end: `Under the leaning tree. ...I shall take the spear. No. It is too heavy for that hill. I
              shall take my pipe, and the stool. One ought to be sitting down when one has so much to talk
              about.`,
            later: `We sit there on Sundays, he on his side and I on mine. He snores. At home they think
              that I am hunting.`,
          },
          {
            say: 'I have found nothing.', cost: 'He is old, but he is not stupid.',
            end: `Nothing. ...You are a very bad liar, for somebody with such a name. Thank you. Then I
              shall have to go on looking. A man needs something to look for. So does he, I should think.`,
            later: `I went out again on Sunday. I looked very slowly, and in all the wrong places. He was
              quite close behind me.`,
          },
        ],
      },
    ],
  },
  {
    id: 'thirty-lanterns', move: 'number', from: 32, troubles: ['raiders', 'missing', 'sickness'],
    cast: { a: { voice: ['plain', 'gruff', 'anxious', 'dry'] } },
    places: { shore: { in: 'shore', far: [70, 800] }, edge: 'edge' },
    name: 'Thirty lanterns',
    steps: [
      {
        do: 'light', at: 'shore', need: 4, look: 'firePotOut', then: 'firePot', thing: 'Cold fire pot',
        apart: 5, short: 'fires lit', task: 'Light the 4 fire pots {shore}.',
        brief: `Twelve of ours went over the water on Monday, to fetch the sick out of the huts over
          there. Now it is rising. Light the four fires {shore}, to show them where the ford still is.`,
        thanks: `They have seen it. Look, there are lights coming down to the bank. ...Count them with me.
          Twelve people went over, with twelve lanterns, for I handed them out myself. I have counted
          twice now. There are thirty.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Eighteen that are not ours', short: 'decided',
        task: 'Tell {a.full} in {town} what to do with the fires.',
        ask: `It could be the sick, on their own feet. Or it could be the ones who robbed those huts, and
          our people walk in front, with a knife behind them. In an hour nobody can get across. If I put
          out the fires, nobody can get across now.`,
        answers: [
          {
            say: 'Let the fires burn.', cost: 'You will not know until they are here.',
            mark: ['firePot', 'edge'],
            end: `Then I want everybody down there who can hold a blanket, and everybody who can hold an
              axe. And you at the front, because you can do both. ...They are in the water. They are
              holding on to one another by the belt.`,
            later: `Eighteen sick people. Each had been given a light, to have something to think of
              besides his feet. My sister’s idea. She was the last.`,
          },
          {
            say: 'Put them out. I shall go over and look.', cost: 'You go into that water in the dark.',
            mark: ['tallyPost', 'edge'],
            end: `Into that? ...I shall hold the rope, and nobody touches it but me. Pull once if they are
              ours. Pull twice if they are not. And if you cannot pull any more, then I shall know that as
              well. Now go.`,
            later: `You pulled once, and then you forgot to stop. I had the marks until Sunday. And you
              came out with one under each arm.`,
          },
        ],
      },
    ],
  },
  {
    id: 'three-coppers-and-a-ham', move: 'object', from: 34, troubles: ['raiders', 'feud', 'hunger'],
    cast: { a: { voice: ['dry', 'plain', 'grand', 'anxious'], woman: false } },
    places: { board: 'board', road: { in: 'road', far: [140, 760] } }, foe: { who: 'folk', at: 'road' },
    name: 'Three coppers and a ham',
    later: 'Somebody has written under your notice: WORTH TWO HAMS. I think that it was the butcher.',
    steps: [
      {
        do: 'search', at: 'board', need: 1, look: 'paper', thing: 'Fresh notice', verb: 'Read',
        short: 'notice read',
        says: [
          `WANTED: your name, and under it a face that has your nose, at least. THREE COPPERS AND A HAM.`,
        ],
        task: 'Read the fresh notice at {board}.',
        brief: `The hammer is still warm, as you can feel. Somebody has put up a notice with your face on
          it. I would go and read it before the others do. The likeness is poor. And you must not take the
          price to heart.`,
        thanks: `I drew it, yes. There is a band out there who take our carts, one by one, and they are
          never all in one place. I needed something that every one of them wants. It was going to be you
          or my cow.`,
      },
      {
        do: 'slay', at: 'road', by: 'a', need: 6, short: 'defeated', name: 'They have brought a rope',
        task: 'Defeat the 6 {foes} who wait {road}.',
        brief: `I should have asked you first, I know. But you would have wanted to be drawn better. They
          are standing {road}, all of them, with a rope, and they cannot agree who gets the ham. You will
          not find them so busy again.`,
        thanks: `Every one of them? Then the ham is yours. A price is a price. I am keeping the picture.
          My wife finds that the nose is yours, and that all the rest is the cow. I had only ever drawn
          the cow before.`,
      },
    ],
  },
  {
    id: 'it-hums-back', move: 'confession', from: 36, troubles: ['unquiet', 'shadow', 'sickness'],
    cast: { a: { voice: ['gentle', 'plain', 'anxious', 'dry'] } },
    places: { cellar: 'cellar', square: 'square' },
    name: 'Two hundred years of evenings',
    steps: [
      {
        do: 'search', at: 'cellar', need: 3, look: 'flagsWarm', thing: 'Warm flagstones', verb: 'Listen at',
        apart: 2.6, short: 'stones heard',
        says: [
          'It breathes. One could eat an apple between two breaths.',
          'Something down there turns over, and the dust jumps.',
          'Somebody is humming, very low. When you hold your breath, it stops.',
        ],
        task: 'Hear what lies under the 3 warm stones in {cellar}.',
        brief: `Nobody knows this but me. Under {town} something is asleep, and it is larger than {town}.
          My family has hummed to it every evening for two hundred years. Since Friday I have no voice. Go
          down and hear how it is lying.`,
        thanks: `It hums? By itself? ...But that is our tune. My great-grandmother made it up, so that it
          would sleep. Then it knows it by heart. And it has been lying down there, evening after evening,
          and was not asleep at all. It was only being polite.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Only being polite', short: 'decided',
        task: 'Tell {a.full} in {town} what to do this evening.',
        ask: `So it has heard us, every one of us, and every cough. Since Friday nobody has come, and it
          hums to itself. I could go down there and say something to it. Nobody in my family has ever said
          anything. What if it answers?`,
        answers: [
          {
            say: 'Wish it a good evening.', cost: 'Then it knows that you know.', mark: ['benchLamp', 'square'],
            end: `Good evening. Yes, that is what one says. ...I shall carry a chair down, and a blanket,
              for my knees. And if {town} is standing on a slope tomorrow, then at least somebody was
              friendly first.`,
            later: `It said good evening. It needed the whole night for that. All the plates rang. I have
              told the others that it was thunder.`,
          },
          {
            say: 'Hum along. It has begun already.', cost: 'You will both go on pretending.',
            mark: ['candleRow', 'square'],
            end: `Along with it? As the second voice? ...For two hundred years we have both been so
              careful with each other, and it has gone very well. Yes. I can still manage the low part.
              Only I shall not go down there alone any more.`,
            later: `Four of us sit on the cellar steps now, every evening. It keeps time very well. The
              baker thinks that it is the wind.`,
          },
        ],
      },
    ],
  },
  {
    id: 'a-broom-handle', move: 'question', from: 40, troubles: ['missing', 'cold', 'raiders', 'feud'],
    cast: { a: { voice: ['gruff', 'plain', 'gentle', 'dry'] } }, places: { square: 'square' },
    name: 'What it is like',
    extras: {
      k: {
        name: 'Nell Arkwright', garb: 'Farmer', at: 'square', woman: true, small: true,
        hums: ['And turn, and... ow.', 'It is only a broom until I say what it is.'],
      },
    },
    steps: [
      {
        do: 'hear', to: 'k', short: 'heard', task: 'Hear what the girl in {square} wants to know.',
        brief: `When did you last sleep in a bed? My daughter is standing in {square}, with a broom
          handle, and wants to go out like you. I have told her everything, and she has heard it all. Now
          she wants it from you.`,
        thanks: `Is that a real one? Can I hold it? ...I can do the one where you turn round. I fell over,
          but I can do it. Everybody only ever tells me how it was when you won. They never tell me about
          the rest.`,
      },
      {
        do: 'judge', by: null, to: 'k', name: 'About the rest', short: 'answered',
        task: 'Tell Nell in {square} what it is like.',
        ask: `You can say it to me, I am eleven. What is it like when nobody is looking? And was it worth
          it? But do not say what they have told you to say.`,
        answers: [
          {
            say: 'Cold feet, and people who wait for you.', cost: 'She will stop laughing.',
            end: `Cold feet. ...And the people who wait, do they know where you are? Do you write to them?
              I would write. I would write every week, and draw a map with it, so that they could come and
              fetch me.`,
            later: `She draws maps now. The kitchen wall is full of them. She has been as far as the mill,
              and she wrote to me from there.`,
          },
          {
            say: 'Come along for a day, and carry this.', cost: 'You will be slow, and she will be proud.',
            end: `All of it? ...It is heavy. Is it always as heavy as that? Wait, I would rather not know. I
              am walking already. Where are we going? Is it far? Is there anything to eat there?`,
            later: `She came home after dark, and fell asleep in her soup. The broom stood in its corner
              for two days. Then it was gone again.`,
          },
          {
            say: 'It was worth it.', cost: 'Somebody at the window has heard you.',
            end: `I knew it! ...But you had to think first. You thought about it for quite a long time. I
              shall remember that as well.`,
            later: `She asked me why you were quiet for so long before you answered. I told her to keep
              that question. It will last for years.`,
          },
        ],
      },
    ],
  },
];
