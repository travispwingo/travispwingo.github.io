// The First Fires, the main story, written by hand from the first word to the last. The land only says where the
// hill lies. It is told like a line (story/lines/), with four things more:
//
//   main     it is offered once in the life of a hero, and nobody else is asked for it
//   from     the level from which it waits, and `land` the number of the land it takes place in
//   hearts   people of the six regions, who have numbers and not words for their ids
//   stands   what stands at its places for every hero, asked or not: { place: [[from this step on, look], ...] },
//            where step 99 is the end. Two looks in a row belong to the two answers
//
// Chapter one, The light on Candle Tor, teaches the way out and the way home. The oil for the light came from
// Bellwick. When the gate was shut, the keeper had one can left. He went up with it, and he kept it, in case somebody
// came by who needed it more. It was the Warden who had the gate shut, and she knows that she counted wrong.
export const fires = [
  {
    id: 'first-fires', line: 'The First Fires', main: true, from: 2, land: 0, move: 'confession',
    // Mara is a Warden herself, and two in the same coat would be taken for one.
    cast: { a: { not: ['Warden'], voice: ['plain', 'dry', 'gentle', 'gruff'] } },
    hearts: { m: { id: 1, name: 'Mara', role: 'Warden', woman: true, race: 0, x: -4, z: -2 } },
    places: { yard: 'yard', porch: 'porch', basket: 'basket', slope: 'slope', tor: 'tor', door: 'door',
      watch: 'watch' }, foe: { who: 'any', at: 'slope' },
    extras: {
      w: { name: 'Merrin Lanthorn', called: 'Woman with a Broom', known: 2, garb: 'Lamplighter', at: 'porch',
        woman: true, off: 0.1, from: 1, to: 6,
        hums: ['The third stair creaks. He always meant to see to it.',
          'He would say that I sweep like his mother.',
          'Dust to the left, cans to the right. That was the rule.'] },
      x: { name: 'Merrin Lanthorn', garb: 'Lamplighter', at: 'watch', woman: true, off: 0.1, from: 7,
        hums: ['One can. He was always careful with it.',
          'You can see our whole life from up here.'] },
    },
    stands: {
      foot: [[0, 'keeperHut']],
      tor: [[0, 'torCold'], [7, 'torReady'], [8, ['torLit', 'torShut']]],
      rest: [[0, 'keeperRest'], [99, 'keeperGrave']],
    },
    steps: [
      {
        do: 'hear', by: 'm', to: 'a', name: 'I have not asked', short: 'asked',
        task: 'Ask {a.full} in {town} about the light on Candle Tor.',
        brief: `There was a light out there once, on a hill that we call Candle Tor. It went out in the week when the gate was shut. I
          have not asked about it. Now the gate is open, and I still have not asked. Would you?`,
        thanks: `Jory Lanthorn kept it. Two full cans up the hill every evening, and two empty ones down every morning. The oil came from
          Bellwick. Then they shut the gate, and he had one can left. He went up with it all the same.`,
      },
      {
        do: 'scout', at: 'yard', by: 'a', to: 'w', name: 'It is a good path', short: 'hut found',
        task: 'Look into the hut at the foot of Candle Tor.',
        brief: `He had a hut at the foot of the hill. None of us has been there since. We say that the path is bad. It is a good path.
          Go and look, and then tell us what we ought to have seen.`,
        thanks: `I am not stealing. I am sweeping. This is my father’s hut, and I am Merrin. The lamp book is on the table. OIL FOR ONE MORE
          NIGHT, says the last page. Somebody has to sweep, in case he comes down.`,
      },
      {
        do: 'gather', at: 'yard', by: 'w', to: 'w', need: 5, look: 'resin', apart: 8, thing: 'Lump of resin',
          verb: 'Take', short: 'lumps of resin',
        name: 'What the pines weep', task: 'Gather 5 lumps of resin round the hut at the foot of Candle Tor.',
        brief: `There is no oil. I have asked in four villages. But the pines weep, and what they weep burns. Five lumps are one night.
          Take it from the old wounds, please, and not from new ones. He was particular about that.`,
        thanks: `That is a whole night, and it smells like one. It smells like his coat. I had forgotten that. Give me a moment. No, I am
          quite well. It is the smoke. ...There is no smoke yet, is there?`,
      },
      {
        do: 'mend', at: 'basket', by: 'w', to: 'w', need: 1, apart: 0.1, look: 'basketBroken', then: 'basketWhole', lasts: 6,
          thing: 'Iron fire basket', short: 'basket mended',
        name: 'Uglier than before', task: 'Mend the iron fire basket beside the hut at Candle Tor.',
        brief: `The fire basket blew down in the second winter. I dragged it here by myself. It took two days. There is a hole in it that
          one could post a goose through. You have arms like a smith. I only have opinions.`,
        thanks: `It is uglier than before, and it will outlast the hill. We have a fire to put in it, and we have something to put the fire in.
          I have not had both at once for twenty years.`,
      },
      {
        do: 'judge', by: 'w', to: 'w', name: 'A light that asks', short: 'decided',
          task: 'Tell Merrin Lanthorn by the hut who the light is for.',
        brief: `Before we carry it up, one thing. My father and I quarrelled about it until the last evening, and neither of us won. You
          have walked in the dark lately. You be the judge.`,
        ask: `Once it burns, everybody sees it. The lost do, and so do those who wait for the lost beside the road. I could put
          shutters on it, so that it looks only towards Bellwick. What do you say?`,
        answers: [
          {
            say: 'Leave it open. Anybody can get lost.', cost: 'Its light will be seen from all sides.',
            end: `Anybody. Yes. That was his word, too. He said that a light which asks who you are is only a window. Very well. Then
              it shall look at all of them, and they had better behave.`,
            later: 'I saw my own feet last night. At midnight, from THERE. I waved. Nobody waved back, but it was a good feeling.',
          },
          {
            say: 'Put up the shutters. Bellwick comes first.', cost: 'A narrow light, and quieter roads.',
            end: `Then it is a light for the way home, and for nobody’s way in. So be it. He would have argued with me until breakfast. I would have liked that very much.`,
            later: 'It looks only at Bellwick, they say. But on Sundays she leaves one shutter open. I have seen it.',
          },
        ],
      },
      {
        do: 'slay', at: 'slope', by: 'w', to: null, need: 4, name: 'Since nobody goes up', short: 'driven off',
        task: 'Defeat 4 {foes} on the path up Candle Tor.',
        brief: `Since nobody goes up any more, the {foes} have the path. I have shaken the broom at them. They know now what a broom is.
          Drive off four, and carry the basket up. I shall come after you, as far as I can.`,
        thanks: `The path is free. Every step of it is worn hollow in the middle, by the boots of a single man, who went up full and came
          down empty.`,
      },
      {
        do: 'scout', at: 'tor', by: null, to: null, name: 'In his good coat', short: 'climbed',
          task: 'Climb to the top of Candle Tor.',
        thanks: `He is here. He sits with his back to the wind, in his good coat. The can stands between his boots, and it is full to the
          brim. He never lit it. He was saving it for somebody who would need it more.`,
      },
      {
        do: 'light', at: 'door', by: null, to: 'x', need: 1, apart: 0.1, look: [], thing: 'Fire basket',
          verb: 'Light', name: 'Full to the brim', short: 'fire lit',
        task: 'Light the fire on Candle Tor.',
        says: ['It takes at once, as if it had only been waiting to be asked. Far below, somebody opens a door.'],
        thanks: `I always stop at the last bend. Today I did not. So this is where he... They said that he had run off, you know. And he
          had it between his boots the whole time. Look at it. One can. Look how far it goes.`,
      },
      {
        do: 'deliver', by: 'x', to: 'm', name: 'Counted wrong by one', short: 'told',
          task: 'Bring Mara in Bellwick the news from Candle Tor.',
        brief: `Go home now, and tell your Warden. Tell her that the can was full. She was the one who had the gate shut, that
          week. She has never asked us about it, and we have never told her that we noticed.`,
        thanks: `I saw it from the wall. Full? ...I counted everybody in, that night, and I was wrong by one, and by morning I knew. When
          you are lost out there, look for it. Every light is somebody I promised to keep. His is the largest now.`,
      },
    ],
  },
];
