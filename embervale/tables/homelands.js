// Errands that can only happen in one kind of land, two or three for each of the fourteen. How they are read stands
// in errands.js.
export const homelands = [
  // ——— Hearthvale: the brook, the barley ———
  {
    id: 'moved-brook', move: 'complaint', lands: ['hearthvale'], troubles: ['feud', 'hunger'],
    cast: {
      a: { voice: ['grand', 'dry', 'gruff', 'plain'] },
      b: { tie: ['neighbour', 'cousin', 'sibling', 'friend'] },
    },
    places: { edge: 'edge' }, name: 'The brook has moved',
    steps: [
      {
        do: 'hear', to: 'b', short: 'asked', task: 'Ask {b.full} in {town} about the hens.',
        brief: `Since the flood the brook runs in front of my hen house. It used to run behind it. So now my
          hens live on the land of {b}, and nobody has asked them. Find out what {b} means to do about it.`,
        thanks: `Do? I have had four eggs from over there since Friday. I put them on the sill, and I looked
          at them. They are very good eggs. If I have to give back the hens, I want it to be on a day when I
          am not at home.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Whose side of the water', short: 'decided',
        task: 'Tell {a.full} in {town} what should become of the brook.',
        ask: `Four eggs! And {b.he} calls that a question of borders. The brook will not be asked, and the
          hens only look at me. So I am asking you.`,
        answers: [
          {
            say: 'Dig it back into its old bed.', cost: 'A week with wet feet.', mark: ['trench', 'edge'],
            end: `A week! And at the next flood it moves again, and laughs. But my grandfather gave it that
              bed, and it slept there for sixty years. Where are the boots? Somebody has to teach it
              manners.`,
            later: `The brook is back in its bed. It lies there like a child who is only pretending to be
              asleep.`,
          },
          {
            say: 'Lay a plank across, and share the eggs.', cost: 'Every second egg is gone.',
            mark: ['eggBench', 'edge'],
            end: `Every second egg. And {b.he} could shut them in at night, when it rains? {B.he} likes to
              be out in the rain. I never have. ...One could get used to that brook, when one thinks about
              it.`,
            later: `{b} feeds the hens at six, and I feed them at eight. Only the hens know that this makes
              two breakfasts.`,
          },
        ],
      },
    ],
  },
  {
    id: 'the-last-sheaf', move: 'confession', lands: ['hearthvale'],
    cast: { a: { voice: ['gentle', 'plain', 'dry'] } }, places: { edge: 'edge' },
    name: 'One sheaf stays', mark: ['sheafTied', 'edge'],
    later: 'He is twelve now. He has told me that next year somebody younger ought to do the mowing.',
    steps: [{
      do: 'mend', at: 'edge', need: 1, look: 'sheafDown', then: 'sheafTied', thing: 'Last sheaf',
      verb: 'Set up', short: 'sheaf set up', task: 'Set up the last sheaf again by {edge}.',
      brief: `Every year we leave one sheaf standing, with a ribbon round it. This year I forgot to tell the
        new boy, and he has cut it. He is eleven. He has been proud since noon. Could it stand there again
        before he comes by?`,
      thanks: `He stopped in front of it, and turned quite red, and said that he must have missed one. Then
        he went to fetch the sickle. It took four of us to explain it to him.`,
    }],
  },
  {
    id: 'poppies-for-nobody', move: 'refusal', lands: ['hearthvale'], troubles: ['missing', 'hunger'],
    cast: { a: { voice: ['gruff', 'dry'], woman: false } },
    places: { field: { in: 'field', far: [80, 420] } },
    name: 'Not because they are pretty', mark: ['poppyJug', 'field'],
    later: 'There were poppies on my step this morning. Six. I know that hand. It ties a knot like a sailor.',
    steps: [{
      do: 'gather', at: 'field', need: 6, look: 'poppies', thing: 'Red poppies', short: 'poppies picked',
      apart: 5, task: 'Pick the 6 bunches of poppies out of the barley {field}.',
      brief: `They are a weed, and they are in my barley, and I will not have it said that I like them. Pick
        them, all six bunches. And do not throw them away. Somebody could use them. How should I know who?`,
      thanks: `Put them there. No, in the jug, or they will not last until Sunday. She always wore one.
        ...What are you looking at? They are a weed, I tell you.`,
    }],
  },
  // ——— Oldwood: people who live in trees ———
  {
    id: 'the-wall-is-thirsty', move: 'number', lands: ['oldwood'], troubles: ['sickness', 'fire', 'cold'],
    cast: { a: { voice: ['plain', 'gentle', 'anxious', 'dry'], woman: false } }, places: { edge: 'edge' },
    name: 'The wall is thirsty', mark: ['rootWet', 'edge'],
    later: 'There are four leaves now, and a bud. My wife has moved the pillow, so that it can see out.',
    steps: [{
      do: 'tend', at: 'edge', need: 3, look: 'rootDry', then: 'rootWet', thing: 'Dry root', verb: 'Water',
      apart: 4, short: 'roots watered', task: 'Water the 3 dry roots of the oak by {edge}.',
      brief: `Six of us live inside that oak, and every spring a leaf comes out of the wall above our bed.
        This year there is none. My wife says that it is sulking. I say that it is thirsty. Three pails,
        please, one for each root.`,
      thanks: `This morning there it was, as small as the ear of a mouse. We all stood round the bed in our
        nightshirts. My wife has apologised to it.`,
    }],
  },
  {
    id: 'as-old-as-the-stump', move: 'question', lands: ['oldwood'], troubles: ['missing', 'unquiet'],
    cast: { a: { voice: ['dry', 'anxious', 'gentle'] } }, places: { wood: { in: 'wood', far: [80, 480] } },
    name: 'How many candles',
    later: 'He blew out all of them in one breath. Then he asked who else was having a birthday.',
    steps: [{
      do: 'search', at: 'wood', need: 1, look: 'stump', thing: 'The old stump', verb: 'Count',
      short: 'stump counted',
      says: ['A hundred and four rings. The last ones lie as close as the pages of a book.'],
      task: 'Count the rings of the old stump {wood}.',
      brief: `How old is a man who has always told you that he is ninety-nine? My grandfather was born in
        the year when they planted the tree that lies {wood}. Count its rings. I have to buy candles for
        Sunday.`,
      thanks: `A hundred and four! Then he has cheated us out of five cakes. I shall tell him so on Sunday,
        and he will say that he cannot hear me. He hears very well. He is a hundred and four.`,
    }],
  },
  {
    id: 'the-owl-has-the-attic', move: 'object', lands: ['oldwood'], troubles: ['feud', 'beasts'],
    cast: { a: { voice: ['grand', 'anxious', 'gentle'] }, b: {} }, places: { edge: 'edge' },
    name: 'A house with a view', mark: ['birdhousesUp', 'edge'],
    later: 'She has moved in. {b} says that she paid the first rent in mice.',
    steps: [
      {
        do: 'mend', at: 'edge', need: 1, look: 'birdhousesDown', then: 'birdhousesUp',
        thing: 'Fallen owl house', verb: 'Set up', short: 'owl house set up',
        task: 'Set up the fallen owl house by {edge}.',
        brief: `This feather was in my hat, and the hat was on my head. An owl lives in my attic. I built
          her a house of her own, with a view, and the wind threw it down. Set it up, please. I need that
          attic.`,
        thanks: `Straight as a church! Now somebody has to tell her about it. I have tried, but she turns
          her head right round, until she is looking the other way.`,
      },
      {
        do: 'deliver', to: 'b', name: 'Somebody who speaks owl', short: 'asked',
        task: 'Ask {b.full} in {town} to talk to the owl.',
        brief: `{b} is up all night, and so is she. They nod to each other across the street, I have seen
          it. Ask {b.him} to put in a word for the new house. {B.he} may say that it is quiet there, and
          dry.`,
        thanks: `We do not nod. We respect each other. ...A house of her own? With a view? Then I shall
          mention it tonight. But I shall not praise it too much. She does not like to be pushed.`,
      },
    ],
  },
  // ——— Amberwood: always the last week of autumn ———
  {
    id: 'syrup-year', move: 'boast', lands: ['amberwood'],
    cast: { a: { voice: ['grand', 'dry', 'gentle'], woman: true } },
    places: { wood: { in: 'wood', far: [70, 460] } },
    name: 'Whoever he may be',
    later: 'The tall one from the mill came back for more pancakes. He said nothing at all, and ate eleven.',
    steps: [{
      do: 'gather', at: 'wood', need: 5, look: 'sapPail', thing: 'Pail of maple sap', verb: 'Fetch',
      short: 'pails fetched', apart: 6, task: 'Bring the last 5 pails of sap from the maples {wood}.',
      brief: `I am engaged! That is what you will say if anybody asks you. We only boil syrup when there is
        a wedding, and there has not been one for six years. I am so tired of dry bread. Fetch the last five
        pails.`,
      thanks: `Smell that! Half the village has been at my door to see who he is. I said that he is shy. And
        the tall one from the mill came by twice, and the second time he had combed his hair.`,
    }],
  },
  {
    id: 'well-hidden', move: 'confession', lands: ['amberwood'], troubles: ['hunger', 'raiders'],
    cast: { a: { voice: ['anxious', 'dry', 'plain', 'grand'] } }, places: { edge: 'edge' },
    name: 'Under the leaves',
    later: 'The key has a string on it now, and at the other end of the string there is me.',
    steps: [{
      do: 'search', at: 'edge', need: 4, look: 'leafHeap', thing: 'Heap of leaves', short: 'heaps searched',
      apart: 5,
      says: [
        'A rake, and two left gloves.', 'A hedgehog. It would like to be covered up again.',
        'An apple, and a list of somebody’s sins. It is a short list, and it is signed.',
        'A key, tied to a note: WELL HIDDEN.',
      ],
      task: 'Search the 4 heaps of leaves by {edge}.',
      brief: `We bury the key of the storehouse in a heap of leaves, so that no thief finds it. It has
        worked. It was last week, and there was one heap. Now there are four, and nobody has had cheese
        since Tuesday.`,
      thanks: `The key! You are the first person who has ever broken into our hiding place. And the list?
        Whose list? ...Give me that. You did not read it. It is a very common name.`,
    }],
  },
  {
    id: 'summer-under-glass', move: 'object', lands: ['amberwood'], troubles: ['cold', 'missing', 'sickness'],
    cast: { a: { voice: ['gentle', 'gruff', 'plain'] }, b: { tie: true } }, places: { edge: 'edge' },
    name: 'One green leaf',
    later: `{b} got up yesterday. {B.he} said that {b.he} only wanted to see whether the glass had been
      dusted.`,
    steps: [
      {
        do: 'search', at: 'edge', need: 3, look: 'tuft', thing: 'Sheltered corner', apart: 5,
        short: 'corners searched',
        says: [
          'Gold, and more gold.', 'A red one, with a beetle on it who thinks that he has got away with it.',
          'One leaf, quite green. It has not heard.',
        ],
        task: 'Search 3 sheltered corners by {edge} for a green leaf.',
        brief: `Under this glass I want to put a green leaf. {b} has been in bed since the summer, and says
          that there will not be another one. Everything I bring in is yellow. There must be one leaf out
          there that nobody has told.`,
        thanks: `Green. Look at that. It must have been standing behind something the whole time. Do not
          breathe on it. I shall put the glass over it before it finds out.`,
      },
      {
        do: 'deliver', to: 'b', name: 'It has not heard', short: 'brought',
        task: 'Bring the leaf to {b.full} in {town}.',
        brief: `You take it in. From me {b.he} would think that it was painted. I did paint one, on Monday.
          {B.he} noticed at once.`,
        thanks: `This one is not painted. ...It is really green. Out there? Now? Then somebody has forgotten
          to tell it. Put it where I can see it. And shut the door, will you, there is a draught, and it is
          still so young.`,
      },
    ],
  },
  // ——— Blossom: petals, tea and good manners ———
  {
    id: 'not-in-the-dark', move: 'question', lands: ['blossom'], troubles: ['shadow', 'missing', 'sickness'],
    cast: { a: { voice: ['gentle', 'plain', 'grand'] } }, places: { edge: 'edge' },
    name: 'Not in the dark', mark: ['blossomLamp', 'edge'],
    later: 'The baker still says good morning a little longer than he needs to.',
    steps: [{
      do: 'light', at: 'edge', need: 5, look: 'blossomLampOut', then: 'blossomLamp', thing: 'Paper lantern',
      apart: 4, short: 'lanterns lit', task: 'Light the 5 paper lanterns by {edge}.',
      brief: `Can you feel it as well? Tonight they all come down. It is not right that they should fall in
        the dark, with nobody there to see. Light the five lanterns by {edge}. And then stand still for a
        while.`,
      thanks: `They came down at midnight, all at once, and nobody said a word. There were eleven of us, with
        petals in our hair. The baker was holding my hand. He has not noticed it yet.`,
    }],
  },
  {
    id: 'the-third-line', move: 'number', lands: ['blossom'], troubles: ['shadow', 'feud'],
    cast: {
      a: {
        voice: ['dry', 'gentle', 'anxious', 'plain'],
        roles: [
          'Innkeeper', 'Storekeeper', 'Baker', 'Quartermaster', 'Schoolmistress', 'Schoolmaster', 'Healer',
          'Reeve', 'Weaver', 'Tea grower',
        ],
      },
    },
    places: { inn: 'inn' }, name: 'He came for one night',
    extras: {
      p: {
        name: 'Anselm Tarry', garb: 'Schoolmaster', at: 'inn', sits: true,
        hums: [
          'Do not mind me. I am only looking.', 'Something that stays. It need not be large.',
          'I had it this morning, and then somebody said good morning.',
        ],
      },
    },
    steps: [
      {
        do: 'hear', to: 'p', short: 'heard', task: 'Hear how far the poet at {inn} has got.',
        brief: `Eleven years ago a poet came for one night, and he will not leave before he has his third
          line. He is no trouble. But his room has not been swept since, and I dream of it. Go and hear how
          far he is.`,
        thanks: `THE PETAL FALLS. THE TEA GROWS COLD. Those are the two that I have. The third must be about
          something that stays. So I sit and look at the street. But everything in it falls, or grows cold.`,
      },
      {
        do: 'judge', by: null, to: 'p', name: 'Something that stays', short: 'given',
        task: 'Tell the poet at {inn} how to end.',
        ask: `You are always on the road. You must have met things that were still there the next day. Give
          me one of them. It need not rhyme.`,
        answers: [
          {
            say: 'You stayed. Write that.', cost: 'It is finished, and he has to go.',
            end: `THE PETAL FALLS. THE TEA GROWS COLD. I STAYED. ...Oh. That has been lying about in my room
              the whole time, under the shirts. Eleven years! Well. So now I must pack.`,
            later: `He packed, and said good-bye, and went out of the door. On the steps he thought of a
              second verse.`,
          },
          {
            say: 'Leave it out. Two are enough.', cost: 'There will never be a third.',
            end: `Two? And then nothing? ...One sits there, and waits for it, and it does not come, and the
              tea is cold. That is dreadful. That is very good. Do not tell anybody that it was you.`,
            later: `He reads it to everybody who comes in, and then he looks at them. They wait. He is the
              happiest man I know.`,
          },
        ],
      },
    ],
  },
  // ——— Larkmoor: wind, one tree, larks ———
  {
    id: 'one-tree-one-kite', move: 'number', lands: ['larkmoor'],
    cast: { a: { voice: ['dry', 'plain', 'anxious', 'gentle'] } },
    places: { meadow: { in: 'meadow', far: [80, 480] } },
    name: 'One tree, one kite',
    later: 'She has made a second kite. She says that a tree should have somebody of its own age to talk to.',
    steps: [{
      do: 'search', at: 'meadow', need: 1, look: 'kiteTree', thing: 'The kite in the tree', verb: 'Look at',
      short: 'kite looked at',
      says: ['The string is tied to the branch. It is a very careful knot, with a bow.'],
      task: 'See if you can free the kite {meadow}.',
      brief: `One tree is all we have on this moor, and my girl has one kite. You will have guessed the
        rest. She has been sitting under it since yesterday, holding the end of the string. See if you can
        get it down for her.`,
      thanks: `Tied? With a bow? She did that herself? ...Because the tree had nobody up there. That is what
        she said? I shall go out and sit with her. Do not tell the others. They all believe that it is
        stuck.`,
    }],
  },
  {
    id: 'three-nests', move: 'refusal', lands: ['larkmoor'], troubles: ['hunger', 'beasts'],
    cast: { a: { voice: ['gruff', 'plain', 'dry'] } }, places: { meadow: { in: 'meadow', far: [70, 380] } },
    name: 'A crooked piece of mowing', mark: ['nestStaked', 'meadow'],
    later: 'They have hatched. I know it because I have been shouted at from three sides.',
    steps: [{
      do: 'tend', at: 'meadow', need: 3, look: 'larkNest', then: 'nestStaked', thing: 'Lark’s nest',
      verb: 'Stake out', apart: 7, short: 'nests staked out',
      task: 'Set a stake beside each of the 3 nests {meadow}.',
      brief: `No, I am not mowing today. I was going to. The scythe is sharp, and the sky is dry. And then
        three larks sat there and looked at me. Put a stake by each nest, and I shall go round them
        tomorrow.`,
      thanks: `A drunkard might have mown it. Round, and round, and round again. My father would not have
        spoken to me for a week. And there is one up there now, telling everybody.`,
    }],
  },
  {
    id: 'a-hat-in-the-wind', move: 'complaint', lands: ['larkmoor'], troubles: ['feud', 'missing'],
    cast: { a: { voice: ['grand', 'gruff', 'dry'] }, b: { next: true } },
    places: { road: { in: 'road', far: [120, 560] } },
    name: 'With the wind behind it',
    later: 'The wind turned on Tuesday. There were two hats on my fence, and a very civil note.',
    steps: [
      {
        do: 'search', at: 'road', to: null, need: 1, look: 'hatOnPost', thing: 'A hat on a post',
        verb: 'Look at', short: 'hat found',
        says: [
          `It is a fine hat. Inside, on a slip of paper: NOT MINE. IT CAME FROM THE WEST. PASS IT BACK,
            PLEASE.`,
        ],
        task: 'Look for a hat {road}.',
        brief: `My hat has gone, and the wind has not even apologised! It went over the inn, and over the
          hill, and the last I saw of it, it was following {road}. It is grey, and it has never done such a
          thing before.`,
        thanks: `On the slip there is a second line, in another hand: AND WHOSE IS THE GREEN ONE THAT CAME
          WITH IT? {b.full}, {b.town}.`,
      },
      {
        do: 'deliver', by: null, to: 'b', name: 'Two hats, going east', short: 'told',
        task: 'Tell {b.full} in {b.town} where the hats come from.',
        thanks: `So they are all from over there! We have a whole shelf of hats. We thought that you did it
          on purpose. Tell them that we shall wait until the wind turns, and then we shall send them back
          the way they came.`,
      },
    ],
  },
  // ——— Mistfen: small lights and black water ———
  {
    id: 'the-tall-ones', move: 'number', lands: ['mistfen'], troubles: ['shadow', 'missing', 'unquiet'],
    cast: { a: { voice: ['plain', 'gentle', 'dry'] } }, places: { road: { in: 'road', far: [70, 420] } },
    name: 'The tall ones are ours', mark: ['roadLamp', 'road'],
    later: 'One of the small ones sits under the last lamp now. We let it. It is doing no harm there.',
    steps: [{
      do: 'light', at: 'road', need: 4, look: 'roadLampOut', then: 'roadLamp', thing: 'Tall lamp', apart: 9,
      short: 'lamps lit', task: 'Light the 4 tall lamps {road}.',
      brief: `Small lights lead people into the bog, and tall ones lead them out again. The tall ones are
        ours. Last night all four went out at once. I do not say who it was. But the small ones looked very
        pleased with themselves.`,
      thanks: `All four, right down to the water. The small ones came up to the edge of the reeds to look,
        and one of them tried to be tall. I felt quite sorry for it.`,
    }],
  },
  {
    id: 'a-little-more-salt', move: 'name', lands: ['mistfen'], troubles: ['hunger', 'missing', 'sickness'],
    cast: { a: { voice: ['dry', 'gentle', 'plain', 'gruff'] } },
    places: { shore: { in: 'shore', far: [70, 620] } },
    name: 'Put there to keep cool',
    later: 'She has given me the rest of it, with bread. It tastes of the year when my father was born.',
    steps: [{
      do: 'search', at: 'shore', need: 3, look: 'peatHole', thing: 'Peat hole', apart: 6,
      short: 'holes searched',
      says: [
        'A shoe. It must have been a good one.',
        'A tub, sealed with wax. There is a mark burned into the lid.',
        'Black water, and a frog who was here first.',
      ],
      task: 'Search the 3 peat holes {shore}.',
      brief: `My great-aunt sank a tub of butter in the bog, to keep it cool. That was sixty years ago, and
        she has only just remembered it. She is ninety-one, and she asks me every evening whether anybody
        has been to look.`,
      thanks: `That is her mark! She had the lid off before I could say a word. She put a finger in, and
        shut her eyes, and I held my breath. Then she said: a little more salt.`,
    }],
  },
  {
    id: 'the-dry-pair', move: 'boast', lands: ['mistfen'],
    cast: { a: { voice: ['grand', 'anxious', 'gentle'] }, b: {} }, places: { edge: 'edge' },
    name: 'The only dry pair',
    later: '{b} went in them, and came back wet to the knees, and was happier than I have ever seen {b.him}.',
    steps: [
      {
        do: 'tend', at: 'edge', need: 3, look: 'sockLineDown', then: 'sockLine', thing: 'Fallen washing',
        verb: 'Hang up', apart: 5, short: 'lines hung up',
        task: 'Hang up the 3 fallen lines of washing by {edge}.',
        brief: `I own the only dry pair of socks in {town}! It took eleven days, over the lamp. They are for
          {b}, for the wedding. And now the whole line lies in the mud. Hang it all up again. Quickly, there
          was a ray of sun.`,
        thanks: `Dry. Feel them. No, do not feel them, your hands are wet. All of you have wet hands. I
          shall carry them over there on a plate.`,
      },
      {
        do: 'deliver', to: 'b', name: 'On a plate', short: 'brought',
        task: 'Bring the socks to {b.full} in {town}.',
        brief: `I have thought it over. I would step into a puddle. I know myself. You walk like somebody
          who looks where he is going. Here is the plate. Hold it level.`,
        thanks: `Warm! I had forgotten that a foot can feel like that. ...I shall never stand up again. Do
          you think that one can be married sitting down, with both feet on a chair?`,
      },
    ],
  },
  // ——— Gullmark: herring and the old chapel under the sea ———
  {
    id: 'three-in-a-line', move: 'number', lands: ['gullmark'], troubles: ['missing', 'shadow', 'cold'],
    cast: { a: { voice: ['anxious', 'plain', 'gruff', 'dry'] } }, places: { edge: 'edge' },
    name: 'One behind the other', mark: ['leadLamp', 'edge'],
    later: `He brought me a herring for every lamp, and then one for you. I ate yours. It would not have
      kept.`,
    steps: [{
      do: 'light', at: 'edge', need: 3, look: 'leadLampOut', then: 'leadLamp', thing: 'Lamp on a pole',
      apart: 6, short: 'lamps lit', task: 'Light the 3 lamps on poles by {edge}.',
      brief: `Three lamps, one behind the other. From the water you steer until they are one, and then you
        are in the channel. The wind has put them out. And he is still out there, with a hold full of
        herring and no sense at all.`,
      thanks: `He came in like a cow into her stall. He says that he could have done it blind. He did do it
        blind, the last time. That is why we have a new boat.`,
    }],
  },
  {
    id: 'four-hymns', move: 'object', lands: ['gullmark'], troubles: ['unquiet', 'missing', 'hunger'],
    cast: { a: { voice: ['gentle', 'plain', 'dry'] } }, places: { edge: 'edge' },
    name: 'Caught on the steeple', mark: ['netWhole', 'edge'],
    later: `On still days we hear the bell down there now. It is late by about a hundred years, but it keeps
      time.`,
    steps: [{
      do: 'mend', at: 'edge', need: 3, look: 'netTorn', then: 'netWhole', thing: 'Torn net', apart: 6,
      short: 'nets mended', task: 'Mend the 3 torn nets by {edge}.',
      brief: `This is slate, and it came up in my net. The old chapel lies out there, under the water, and
        every year somebody catches his nets on the steeple. This year all three boats did. Mend what you
        can. I shall try to read this.`,
      thanks: `It is the board for the hymns, with the numbers still on it. Four of them. Last night we
        stood on the beach and sang all four. It seemed only polite. They must have been waiting for the
        last one.`,
    }],
  },
  {
    id: 'letter-by-gull', move: 'complaint', lands: ['gullmark'], troubles: ['feud', 'missing'],
    cast: { a: { voice: ['grand', 'dry', 'anxious'] }, b: { voice: ['gentle', 'dry', 'plain', 'gruff'] } },
    places: { shore: { in: 'shore', far: [70, 620] } },
    name: 'It took the letter as well',
    later: 'The gull sits on my gate at noon. I believe that it expects something to post.',
    steps: [
      {
        do: 'search', at: 'shore', to: null, need: 2, look: ['gullCache', 'sackLost'],
        thing: ['Gull’s hoard', 'Torn bag'], apart: 5, short: 'places searched',
        says: [
          `Four spoons, a set of teeth, and half a letter: AND SO I SHOULD LIKE TO ASK YOU, AFTER ALL THESE
            YEARS, IF`,
          'Crumbs. There has been cake here, and nobody was told.',
        ],
        task: 'Look for the gull’s hoard {shore}.',
        brief: `That bird! It has had my breakfast, my hat, and a cake. Today it took a letter out of my
          hand. I had only just finished it, after three years. It flew off along the water. The cake it may
          keep.`,
        thanks: `The other half is gone. On the back stands a name, underlined twice: {b}. The gull watches
          you from a post, and it does not look sorry.`,
      },
      {
        do: 'deliver', by: null, to: 'b', name: 'If', short: 'brought',
        task: 'Bring half a letter to {b.full} in {town}.',
        thanks: `AFTER ALL THESE YEARS, IF. And that is where it stops? If what? ...I can think of only two
          things, and I should say yes to one of them. No. I should say yes to both. Tell {a} that. And tell
          {a.him} to guess.`,
      },
    ],
  },
  // ——— Tawnyreach: tents, and grass up to your hat ———
  {
    id: 'moss-side-up', move: 'confession', lands: ['tawnyreach'],
    cast: { a: { voice: ['gentle', 'plain', 'gruff'] } },
    places: { meadow: { in: 'meadow', far: [90, 480] } },
    name: 'Moss side up', mark: ['stonesBack', 'meadow'],
    later: `I went past there. I could not find the place at first. It was the best feeling I have had all
      year.`,
    steps: [{
      do: 'tend', at: 'meadow', need: 4, look: 'hearthOld', then: 'stonesBack', thing: 'Old hearth stones',
      verb: 'Put back', apart: 7, short: 'stones put back',
      task: 'Lay the stones of the 4 old hearths back {meadow}.',
      brief: `When we move on, every stone of the hearth goes back to where it lay, with the moss side up.
        This year I was in a hurry. Nobody saw it, and that is the worst part. It was four hearths, and I
        lie awake.`,
      thanks: `Moss up, every one? Good. My grandmother used to say that a place should not be able to tell
        that you were there. It should only be a little sad, and not know why.`,
    }],
  },
  {
    id: 'not-lost', move: 'name', lands: ['tawnyreach'], troubles: ['missing', 'feud'],
    cast: { a: { voice: ['dry', 'anxious', 'grand', 'plain'] } },
    places: { field: { in: 'meadow', far: [90, 480] } },
    name: 'The dog was home by supper',
    extras: {
      w: {
        name: 'Wick Harlan', garb: 'Drover', at: 'field', sits: true,
        hums: ['Listen. ...You see? Nothing.', 'I can hear the grass thinking.'],
      },
    },
    steps: [
      {
        do: 'scout', at: 'field', to: 'w', short: 'found', task: 'Look for my brother Wick {field}.',
        brief: `Wick, my brother, went into the tall grass on Tuesday to look for the dog. The dog was home
          by supper. Would you go in and get Wick? But wear something red. I cannot send somebody after you
          as well.`,
        thanks: `Ssh! I am not lost. I was lost until Wednesday, and then I sat down. Do you hear that? That
          is nothing. There are nine of us at home, and somebody is always singing.`,
      },
      {
        do: 'judge', by: null, to: 'w', name: 'Nine people and a dog', short: 'answered',
        task: 'Tell Wick Harlan {field} what you mean to say.',
        ask: 'So you have found me. It had to happen. And what are you going to tell them?',
        answers: [
          {
            say: 'Come home. Supper is waiting.', cost: 'Nine people at one table, singing.',
            end: `What is it? Beans? ...That is not fair. All right. But I want to take a little of this
              with me. It will go into the hat, if I am careful.`,
            later: `He sits at the table with his hat on, and smiles. We have begun to sing lower. None of
              us knows why.`,
          },
          {
            say: 'I saw nobody. Stay until Sunday.', cost: 'You will have to lie to the family.',
            end: `Until Sunday! You are a prince. Say that the grass is very high this year. It is not even
              a lie. And they are to give my supper to the dog. He has earned it.`,
            later: `He walked in on Sunday with seeds in his beard, and said that he had been quite near.
              The dog looked at the floor.`,
          },
        ],
      },
    ],
  },
  // ——— Painted land: heat, red dust and shade ———
  {
    id: 'my-knee-says', move: 'boast', lands: ['painted'], troubles: ['hunger', 'fire', 'sickness'],
    cast: { a: { voice: ['grand', 'dry', 'plain', 'gruff'] } }, places: { edge: 'edge' },
    name: 'My knee says rain', mark: ['jarFull', 'edge'],
    later: 'People come and ask my knee about weddings now. It only does weather. They will not hear of it.',
    steps: [{
      do: 'tend', at: 'edge', need: 5, look: 'jarDown', then: 'jarFull', thing: 'Empty jar', verb: 'Set up',
      apart: 3.4, short: 'jars set up', task: 'Set up the 5 empty jars by {edge}.',
      brief: `My knee says that it will rain tonight! It has said so nine times in eleven years, and once it
        was right. Nobody believes my knee. Set up five jars by {edge}. Somewhere at the back, where the
        others cannot see them.`,
      thanks: `FULL! All five. They are standing in the street with their mouths open, and I am walking up
        and down with my jars. My knee does not wish to say anything more at present.`,
    }],
  },
  {
    id: 'the-last-word', move: 'question', lands: ['painted', 'cloudsteps'],
    cast: { a: { voice: ['dry', 'grand', 'gentle'], woman: true } }, places: { view: 'view' },
    name: 'Something for you to shout',
    later: `He said yesterday that I might be right about the roof. Very quietly. But I heard it, and so did
      the rock.`,
    steps: [{
      do: 'scout', at: 'view', short: 'shouted', task: 'Climb to {view}, and shout SHE WAS RIGHT.',
      brief: `Have you got a loud voice? I have been married for forty years, and never once have I had the
        last word. But the rock gives it back to you. Climb up {view} and shout: SHE WAS RIGHT. I shall open
        the window.`,
      thanks: `RIGHT, it said. Right, right, right! Five times, and he put down his spoon after the third.
        He says that the hills have always taken my side.`,
    }],
  },
  {
    id: 'shade-by-the-hour', move: 'object', lands: ['painted'], troubles: ['feud', 'fire', 'sickness'],
    cast: { a: { voice: ['grand', 'gruff', 'dry', 'anxious'] }, b: {} }, places: { square: 'square' },
    name: 'From noon until two',
    steps: [
      {
        do: 'hear', to: 'b', short: 'asked', task: 'Ask {b.full} in {town} about the shade.',
        brief: `This chalk line is where the shade of that wall ends at noon, and it is mine from noon until
          two. It says so in the will. Yesterday {b} was sitting in it, with a cushion! Ask {b.him} what
          {b.he} thinks that is.`,
        thanks: `A cushion, yes. I was sitting in the sun, and I sat quite still, and the shade came to me.
          I did not go to it. Is there anything in the will about that?`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'It came by itself', short: 'decided',
        task: 'Tell {a.full} in {town} who may sit in the shade.',
        ask: `It came to {b.him}? By itself? ...The worst of it is that I have been thinking about that all
          morning, and it does come by itself. Now what?`,
        answers: [
          {
            say: 'The will is the will. It is yours.', cost: '{b} has to sit in the sun.',
            mark: ['bench', 'square'],
            end: `So it is. ...Then I shall sit here, from noon until two, and look at {b}, who is sitting
              over there, turning red. And I am to enjoy that? I think that I shall turn my chair round.`,
            later: 'I have lent {b} my hat for two hours a day. That is not shade. I have looked it up.',
          },
          {
            say: 'Put up a cloth, and make more of it.', cost: 'The will is worth nothing then.',
            mark: ['shadeCloth', 'square'],
            end: `Make more shade? Can one simply do that? My grandfather went to court for this wall!
              ...Three posts and a cloth. I feel ill. Hold the other end.`,
            later: `There are fourteen of us under that cloth at noon. I sit in the middle. That much I did
              insist on.`,
          },
        ],
      },
    ],
  },
  // ——— Ash: the mountain gives, and takes ———
  {
    id: 'warm-ground', move: 'complaint', lands: ['ash'],
    cast: {
      a: {
        voice: ['dry', 'plain', 'gruff', 'anxious'],
        roles: [
          'Baker', 'Innkeeper', 'Potter', 'Storekeeper', 'Quartermaster', 'Glassblower', 'Charcoal burner',
          'Healer', 'Midwife', 'Gravedigger', 'Herbalist',
        ],
      },
    },
    places: { edge: 'edge' }, name: 'It does not write it down',
    later: 'I have found another warm spot. It is under the bed of the reeve.',
    steps: [{
      do: 'search', at: 'edge', need: 4, look: 'warmGround', thing: 'Warm ground', apart: 5,
      short: 'warm spots searched',
      says: [
        'A loaf, as black as the hill.', 'A loaf, just right. When you hold it to your ear, it sings.',
        'A loaf, and beside it somebody’s potato.',
        'A loaf that is still dough. The ground has gone cold here.',
      ],
      task: 'Search the 4 warm spots by {edge} for my loaves.',
      brief: `We bake in the ground here. The loaves go in at night, and in the morning they are done. But
        this morning the warm part had moved, and my four loaves with it. They are somewhere by {edge}. Go
        by the smell.`,
      thanks: `One is coal, one is dough, and that one there is the best I have ever made. And I shall never
        find the place again. That is this mountain all over. It gives, but it does not write it down.`,
    }],
  },
  {
    id: 'one-green-thing', move: 'question', lands: ['ash'], troubles: ['fire', 'hunger', 'missing'],
    cast: { a: { voice: ['anxious', 'gentle', 'gruff', 'plain'] } },
    places: { field: { in: 'meadow', far: [90, 520] } },
    name: 'Do not breathe on it', mark: ['sproutRinged', 'field'],
    later: 'There are two now. We have stopped talking about it, in case they hear us and get shy.',
    steps: [{
      do: 'tend', at: 'field', need: 1, look: 'sprout', then: 'sproutRinged', thing: 'Something green',
      verb: 'Guard', short: 'made safe', task: 'Lay a ring of stones round the green thing {field}.',
      brief: `Is it still there? It is green, and it is {field}, and there is only one. Nothing has grown
        here by itself since I was a child. I walked round it twice, and then I ran. Lay stones round it,
        before somebody treads on it.`,
      thanks: `There is a queue out there. They have brought the children. Nobody says a word. They look at
        it, and then they let the next one look. The old men have taken off their hats. To a dandelion!`,
    }],
  },
  // ——— Wolfpine: straight trees and somebody at the fence ———
  {
    id: 'mustard', move: 'confession', lands: ['wolfpine'], troubles: ['beasts', 'hunger', 'cold'],
    cast: { a: { voice: ['dry', 'plain', 'gentle'], woman: true } }, places: { edge: 'edge' },
    name: 'For whoever comes to the fence', mark: ['plateFull', 'edge'],
    later: 'About the mustard he keeps quiet. But he drank from the pump for quite some time.',
    steps: [{
      do: 'tend', at: 'edge', need: 3, look: 'plateEmpty', then: 'plateFull', thing: 'Empty plate',
      verb: 'Fill', apart: 4, short: 'plates filled', task: 'Fill the 3 plates at the fence by {edge}.',
      brief: `When the snow is deep, we put three plates by the fence for the wolves. By sunrise they are
        empty, and nobody has been eaten. My husband calls that nonsense. He is also hungry. Fill them, and
        do not let him see you.`,
      thanks: `All three were licked clean this morning, and there are tracks in the snow. Bare feet, and
        rather large. I have not said anything. But tonight there will be mustard.`,
    }],
  },
  {
    id: 'the-bent-one', move: 'number', lands: ['wolfpine'], troubles: ['cold', 'feud'],
    cast: { a: { voice: ['gruff', 'plain', 'dry'] }, b: { voice: ['gentle', 'plain', 'dry', 'anxious'] } },
    places: { wood: { in: 'wood', far: [70, 460] }, edge: 'edge' },
    name: 'One of them is crooked',
    steps: [
      {
        do: 'hear', to: 'b', short: 'heard', task: 'Ask {b.full} in {town} about the crooked pine.',
        brief: `Ten thousand pines, and all of them as straight as a rule but one. I need that one. A
          crooked trunk makes the bow of a sledge. But whenever I come with the axe, {b} is standing there.
          Find out what {b.he} sees in it.`,
        thanks: `I was crooked, too, as a child. They tied me to a board. One day my father untied me and
          took me to see that tree, and left me there for the afternoon. He never said why. ...I only go and
          say good day to it.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'A board and a tree', short: 'decided',
        task: 'Tell {a.full} in {town} what to do with the pine.',
        ask: `You have talked to {b}. I can see it, you have got the face. Well? Without a sledge we shall
          carry every log on our backs this winter.`,
        answers: [
          {
            say: 'Leave it. Bend a straight one over steam.', cost: 'Three weeks beside a kettle.',
            mark: ['sledges', 'edge'],
            end: `Three weeks. Beside a kettle. Like a cook! ...My father could do that. He never showed me
              how, because I never asked him. I shall need somebody to hold the other end. I shall ask {b}.`,
            later: 'It is a good sledge, and as crooked as you please. We have named it after the tree.',
          },
          {
            say: 'Take it. People will be cold.', cost: '{b} has nowhere to say good day.',
            mark: ['bench', 'wood'],
            end: `I shall do it at dawn, when nobody is there. ...No. I shall do it at noon, and {b} shall
              be there, and I shall ask first. The tree, I mean. And then {b}.`,
            later: `I made {b} a bench from the crooked end. It is the only one in the village that fits
              {b.his} back.`,
          },
        ],
      },
    ],
  },
  // ——— Cloudsteps: everything lies below something else ———
  {
    id: 'the-cheese-went-first', move: 'complaint', lands: ['cloudsteps'], troubles: ['feud', 'hunger'],
    cast: { a: { voice: ['dry', 'plain', 'anxious', 'gruff'] } },
    places: { road: { in: 'meadow', far: [70, 420] } },
    name: 'It was still getting faster',
    later: 'The reeve has his hat back. It smells of cheese when it rains. So do the meetings.',
    steps: [{
      do: 'search', at: 'road', need: 1, look: 'cheese', thing: 'A large cheese', verb: 'Look at',
      short: 'cheese found',
      says: ['The cheese is whole. A hat is stuck to it, and part of a clothes line.'],
      task: 'Find the cheese {road}.',
      brief: `Things do not stay dropped up here. I have dropped a cheese. It went past the chapel, and
        through my neighbour’s washing, and it was still getting faster. It must be {road} by now. Find out
        whom it has met.`,
      thanks: `That is my cheese, and that is the hat of the reeve. Good. We need not go down to him. He
        will come up to us by himself, and by then he will have no breath left for shouting.`,
    }],
  },
  {
    id: 'a-very-small-sheet', move: 'question', lands: ['cloudsteps'], troubles: ['missing', 'sickness'],
    cast: { a: { voice: ['gentle', 'anxious', 'plain'] } }, places: { edge: 'edge' },
    name: 'A very small sheet', mark: ['linen', 'edge'],
    later: 'She has my nose. The poor thing. I am so happy that I could drop something.',
    steps: [{
      do: 'tend', at: 'edge', need: 4, look: 'sockLineDown', then: 'linen', thing: 'Basket of sheets',
      verb: 'Hang up', apart: 6, short: 'sheets hung up', task: 'Hang up all 4 baskets of sheets by {edge}.',
      brief: `What does one answer to that? My daughter lives down in the valley, and on Sundays we each
        hang out a sheet. It means that all is well. Today there are two. A large one, and a very small one.
        Hang up everything I have!`,
      thanks: `She has seen it! They took the small one in, and hung it out again, and in, and out, so that
        I should be quite sure. I have packed. I am going to take those stairs like a goat.`,
    }],
  },
  // ——— Frost: soup first ———
  {
    id: 'shake-hands', move: 'number', lands: ['frost'], troubles: ['cold', 'missing', 'shadow'],
    cast: { a: { voice: ['plain', 'gruff', 'dry'] } }, places: { road: { in: 'road', far: [90, 560] } },
    name: 'Shake hands and turn left', mark: ['snowman', 'road'],
    later: 'Somebody has given one of them a pipe. Whoever is lost now asks for him by name.',
    steps: [{
      do: 'mend', at: 'road', need: 3, look: 'snowHeap', then: 'snowman', thing: 'Fallen snowman',
      verb: 'Build up', apart: 10, short: 'snowmen standing', task: 'Build up the 3 fallen snowmen {road}.',
      brief: `Twenty snowmen stand along that road, and all of them point to the village. If you are lost in
        the white, you shake hands with the nearest one, and go where the arm goes. Three have fallen down.
        Nobody here laughs about that.`,
      thanks: `And the arms are right? Last year the children turned one of them round, for fun. My uncle
        walked to the sea. Very nice, he says, but wet.`,
    }],
  },
  {
    id: 'a-bear-in-the-wall', move: 'confession', lands: ['frost'], troubles: ['cold', 'beasts'],
    cast: { a: { voice: ['dry', 'plain', 'gentle', 'anxious'] }, b: {} }, places: {},
    name: 'Not so loud on Sunday',
    later: 'It turned over in the night, and all our cups fell down. It was so warm that nobody got up.',
    steps: [{
      do: 'deliver', to: 'b', short: 'asked', task: 'Ask {b.full} in {town} to dance without a drum.',
      brief: `A bear has slept against my bedroom wall since November. It has never been so warm in there. I
        have not told anybody. But on Sunday {b} gives a dance, right behind my house, and they say that
        there will be a drum.`,
      thanks: `A bear? The whole winter? And we have burned our chairs! ...No drum, then. We can dance in
        our socks. But tell {a} that my mother is going to sleep in that room until spring, and that she
        snores as well. They will get on.`,
    }],
  },
  {
    id: 'a-word-in-the-ice', move: 'object', lands: ['frost'], troubles: ['missing', 'cold', 'feud'],
    cast: { a: { voice: ['gentle', 'plain', 'dry'] }, b: {} },
    places: { shore: { in: 'shore', far: [70, 640] } },
    name: 'What the river was saying',
    later: `The ice went out on Thursday. {b} stood on the bank and answered. It took {b.him} most of the
      morning.`,
    steps: [
      {
        do: 'search', at: 'shore', to: null, need: 1, look: 'iceLetter', thing: 'A letter in the ice',
        verb: 'Read', short: 'letter read',
        says: [
          `Under a hand of clear ice lies a page: I WAITED UNTIL IT WAS DARK. I SHALL WAIT EVERY YEAR UNTIL
            THE RIVER GOES.`,
        ],
        task: 'Read the letter in the ice {shore}.',
        brief: `I have brought my axe, and now I dare not. A letter is frozen into the ice {shore}. If I cut
          it out, it breaks. If I wait for the thaw, it swims away. You have better eyes than I. Read it
          where it lies.`,
        thanks: `There is no name on it. But the W has a little roof over it, and there is one shop sign in
          the village with a W like that. It is the one over the door of {b}.`,
      },
      {
        do: 'hear', by: null, to: 'b', name: 'Until the river goes', short: 'told',
        task: 'Tell {b.full} in {town} what the ice says.',
        thanks: `Every year. Yes. I wrote that at twenty, and I threw it off the bridge, so that nobody
          should ever read it. And it has only got as far as that? ...Is the ice thick? Then I have until
          Thursday to think of a better ending.`,
      },
    ],
  },
  // ——— Violet: stones that hum, and other people’s dreams ———
  {
    id: 'somebody-elses-dream', move: 'object', lands: ['violet'],
    cast: { a: { voice: ['gentle', 'dry', 'anxious', 'plain'] }, b: {} }, places: {},
    name: 'It is not my dream',
    later: '{b} came by with a basket of pears. They were a little blue. They tasted of being six years old.',
    steps: [{
      do: 'deliver', to: 'b', short: 'given back', task: 'Tell {b.full} in {town} about the red door.',
      brief: `A red door, and a smell of pears, and I was so happy that I woke up. But I never had a red
        door. In this wood one often gets somebody else’s dream. I think that it belongs to {b}. Take it
        back to {b.him}.`,
      thanks: `A red door. And pears? ...That is my grandmother’s kitchen. I have not dreamed of it for
        thirty years, and I had wondered where it had got to. Tell {a} that {a.he} may keep the pears.`,
    }],
  },
  {
    id: 'one-is-flat', move: 'complaint', lands: ['violet'], troubles: ['shadow', 'feud', 'sickness'],
    cast: { a: { voice: ['grand', 'dry', 'gentle', 'anxious'] } }, places: { edge: 'edge' },
    name: 'One of them is flat', mark: ['humBright', 'edge'],
    later: 'We sang until ten. The cat asked to be let out at nine.',
    steps: [{
      do: 'tend', at: 'edge', need: 4, look: 'humDull', then: 'humBright', thing: 'Humming stone',
      verb: 'Scrub', apart: 5, short: 'stones scrubbed', task: 'Scrub the 4 humming stones by {edge}.',
      brief: `In the evening the stones hum, and we sit on our steps and hum along. Since Monday one of them
        is flat. Nobody mentions it, but people stay indoors. I think it is only dirt. Scrub all four, so
        that none of them feels meant.`,
      thanks: `Listen. ...There. All four on one note. And my neighbour is out on her step again. She is
        flat as well. She always was. But one cannot scrub everybody.`,
    }],
  },
  {
    id: 'which-shadow', move: 'confession', lands: ['violet'], troubles: ['shadow', 'unquiet'],
    cast: { a: { voice: ['plain', 'anxious', 'dry'] }, b: { tie: true } },
    places: { road: { in: 'road', far: [70, 420] } },
    name: 'One shadow too many',
    steps: [
      {
        do: 'light', at: 'road', need: 3, look: 'roadLampOut', then: 'roadLamp', thing: 'Dark lamp', apart: 8,
        short: 'lamps lit', task: 'Light the 3 dark lamps {road}.',
        brief: `Everybody in this wood has two shadows, a blue one and a red one. I have three. The third
          comes home later than I do, and it is taller. Light the lamps {road}, please. I want to see where
          it goes.`,
        thanks: `I walked under the lamps, and it walked beside me, and at the last one it stood still. It
          lifted its hat. I do not wear a hat. ...My father wore a hat.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'It lifted its hat', short: 'answered',
        task: 'Tell {a.full} in {town} what you would do about it.',
        ask: `It stands by the door now. It does not want anything. It only comes in late, and it waits
          until I blow out the candle. What would you do?`,
        answers: [
          {
            say: 'Tell it that it may go home.', cost: 'It will not come again.',
            end: `Home. Yes. He never could leave before everybody was asleep. ...Father? We are all asleep.
              You can go. There, I have said it. It is rather bright in here, with only two.`,
            later: `I have two shadows now, like everybody else. I do look round for the third one, on the
              way back from the inn.`,
          },
          {
            say: 'Leave the lamp on for it.', cost: 'You will not be alone at night.',
            mark: ['benchLamp', 'road'],
            end: `Leave it on? The whole night? ...He used to read. I could put a book on the table, open,
              and turn the page every day. I have nothing against tall people.`,
            later: 'He is a slow reader. We are still at page nine. I believe that he likes the pictures.',
          },
        ],
      },
    ],
  },
];
