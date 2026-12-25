// Lines about the roads, and about those who are out there. How a tale is read stands in tables/errands.js.
export const roads = [
  {
    id: 'toll-bar', line: 'The toll bar', move: 'complaint', troubles: ['raiders'],
    cast: { a: { voice: ['gruff', 'plain', 'dry', 'grand', 'anxious'], roles: ['Warden', 'Reeve', 'Innkeeper', 'Quartermaster', 'Storekeeper',
      'Schoolmaster', 'Schoolmistress', 'Stable master', 'Watchman', 'Watchwoman'] } },
    places: { road: { in: 'road', far: [180, 700] }, cellar: 'cellar' }, foe: { who: 'folk', at: 'road' },
    extras: { w: { name: 'Wat Harrow', called: 'Man at the Bar', known: 2, garb: 'Watchman', at: 'road', from: 1,
      hums: ['Up goes the bar, and down goes the bar. It passes the day.',
        'Mind the step. We have only just swept it.'] } },
    steps: [
      {
        do: 'scout', at: 'road', name: 'He gives receipts', short: 'looked over', task: 'Look over the toll bar {road}.', also: [['tollBar', 'road']],
        brief: `Somebody has put a bar across the road out there, and charges to walk under it. Four coppers a cart, one a goose. He
          gives receipts. I find the receipts very hard to forgive.`,
        thanks: `They have swept the road? And they wear army boots, with the soles gone? Then I know who they are. No. I know who they
          were. Do not ask me about it yet.`,
      },
      {
        do: 'slay', at: 'road', to: 'w', need: 5, name: 'The ones who do not sweep', short: 'driven off', also: [['tollBar', 'road']],
        task: 'Defeat 5 {foes} {road}.',
        brief: `Not everybody out there wears boots like that. {Foes} have crept in behind them, because a bar is a good place to stand.
          Drive off five. Leave the one with the receipts alone, and hear what he says.`,
        thanks: `Thank you for those five. They were not mine. Mine are the ones who sweep. Wat Harrow, sergeant, ten years, and four
          years of waiting. That will be no charge. Here is your receipt.`,
      },
      {
        do: 'search', at: 'cellar', by: 'w', to: null, need: 1, look: 'ledger', thing: 'Old pay book', verb: 'Open', short: 'found',
        name: 'The pay will follow', also: [['tollBar', 'road']], task: 'Find the old pay book in {cellar}.',
        brief: `Eleven of us walked home with a letter that said the pay would follow. Somebody has signed for it. The pay book lies in
          {cellar}. I have never gone to look. I was a sergeant, and I am still afraid of it.`,
        thanks: `PAID IN FULL, it says, beside eleven names, and one hand has signed for all eleven. You have seen that hand before. It is
          the hand of {a.full}.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'Eleven names, one hand', short: 'decided', also: [['tollBar', 'road']],
        task: 'Show {a.full} in {town} the pay book.',
        ask: `I spent it on the winter. Forty families without grain, and a chest of pay for men who I was told were dead. Then they walked
          home. I have been meaning to say so for four years. You have the book. What happens now?`,
        answers: [
          {
            say: 'Read it out in the square.', cost: '{a} will lose the good name.',
            end: `Yes. I have thought so too, every night, at about three. Give me until noon. I should like to do the reading myself. And
              take them this. It is all that I have, but it is a start.`,
            mark: ['tollOpen', 'road'], later: 'The bar is still out there, pointing straight up. Children swing on it, and give each other receipts.',
          },
          {
            say: 'Put it on the fire.', cost: 'The men will never know why.',
            end: `You would do that? ...Then I shall owe them instead, every day, and they will wonder why I am so civil. That is not getting
              off lightly. You may think that it is.`,
            mark: ['guardPost', 'road'], later: 'We have guards on that road now. They sweep it. Nobody had ever swept that road before.',
          },
        ],
      },
      {
        do: 'deliver', to: 'w', if: 0, name: 'Counted twice', short: 'pay brought', also: [['tollBar', 'road']],
        task: 'Carry the back pay to Wat Harrow {road}.',
        brief: `Count it with him, out loud, coin by coin. He will say that there is no need. Do it all the same. They have been told once
          that it was all in order.`,
        thanks: `Read out, was it? By {a} {a.self}? Forty families. I would have done the same, and then I would have told me. The bar goes up
          tonight. Say to {a.him}... no. I shall say it.`,
      },
      {
        do: 'deliver', to: 'w', if: 1, name: 'A roof and a broom', short: 'offer brought', also: [['tollBar', 'road']],
        task: 'Bring the offer to Wat Harrow {road}.',
        brief: `Ask them to come in. Say that I need eleven people who can sweep a yard and stay awake. Say that there is pay, every month,
          and that I shall count it into their hands myself.`,
        thanks: `A post, and pay, and not a word about the other thing? No, I see that there is no word. But it is a roof and a broom. I was
          married for twenty years. I know what that is. We will come.`,
      },
    ],
  },
  {
    id: 'ninth-watch', line: 'The ninth watch', move: 'name', troubles: ['raiders', 'missing', 'unquiet'],
    cast: { a: { voice: ['gentle', 'anxious', 'dry', 'plain'] }, b: { voice: ['gruff', 'plain', 'dry', 'gentle'] } },
    places: { field: { in: 'field', far: [120, 560] }, edge: 'edge' }, foe: { who: 'any', at: 'field' },
    extras: { p: { name: 'Corporal Dunmore', called: 'Old Soldier', known: 2, garb: 'Watchman', at: 'field', from: 0,
      hums: ['Nobody has relieved me. It is most irregular.',
        'Fifth hour, and all is well. So far as one can see from here.'] } },
    steps: [
      {
        do: 'scout', at: 'field', to: null, name: 'Who goes there', short: 'seen', task: 'See who shouts {field}.', also: [['watchFire', 'field']],
        brief: `Some old man {field} shouts WHO GOES THERE at my sheep. He has done it for years. Last week he put up a palisade. I do
          not mind the shouting, but the sheep have begun to stop and think about it.`,
        thanks: `One old man, in a helmet that has been mended with a spoon. Six small trenches, all of them swept. He asks you for the
          password. Then he looks at your face, and tells it to you.`,
      },
      {
        do: 'hear', by: null, to: 'p', name: 'Until relieved', short: 'heard', task: 'Speak with the old soldier {field}.', also: [['watchFire', 'field']],
        thanks: `Corporal Dunmore, ninth watch, holding the line until relieved! You are not the relief, are you? No. They will be along. It
          has only been... what does the year say, on your side?`,
      },
      {
        do: 'slay', at: 'field', by: 'p', to: 'p', need: 5, name: 'No heroics', short: 'held off', task: 'Defeat 5 {foes} {field}.', also: [['watchFire', 'field']],
        brief: `Since you are here, soldier. There are {foes} coming up on the left, and I hold the right. I have held both for some time, but
          I notice it in the knees. Five of them. No heroics.`,
        thanks: 'Clean work. I have put you in the log. I put everybody in the log. It is not a very long one.',
      },
      {
        do: 'deliver', by: 'p', to: 'b', name: 'The log of the ninth watch', short: 'log brought', task: 'Bring the log to {b.full} in {town}.',
        also: [['watchFire', 'field']],
        brief: `Take the log to the commander in {town}, and ask when we are to be relieved. I have asked before. But I never had anybody to
          send.`,
        thanks: `The ninth watch. Let me sit down. That war was over thirty-one years ago. We rang the bells. We counted those who came home,
          and we counted those who did not. Nobody thought of counting one who was still standing there.`,
      },
      {
        do: 'judge', by: 'b', to: 'p', name: 'The wrong half of the list', short: 'told', task: 'Bring Corporal Dunmore his answer {field}.',
        also: [['watchFire', 'field']],
        brief: `I ought to tell him. I wrote that list, and I put his name into the wrong half of it. But he would salute me, and I could not
          bear that. You go. Say what you think is right.`,
        ask: 'Well? What does the commander say? Stand easy. No, do not stand easy. Say it.',
        answers: [
          {
            say: 'It is over. It ended long ago.', cost: 'He has lost thirty-one years.',
            end: `Over. Who won? ...Nobody told you that, either. Thirty-one years. Then I suppose that I may sit down. Would you do it first? I
              have rather forgotten how it begins.`,
            mark: ['benchLamp', 'edge'], later: 'The old corporal was at the inn last night. Somebody dropped a tray, and he caught it.',
          },
          {
            say: 'You are relieved. There is a new post.', cost: 'He will never know what he missed.',
            end: `Relieved! In good order, with nothing lost but one spoon. And a new post, at my age? Then somebody has been reading the log after
              all.`,
            mark: ['guardPost', 'edge'], later: 'Nobody gets past the last house now without the password. The password is GOOD MORNING.',
          },
        ],
      },
      {
        do: 'light', at: 'edge', by: 'p', to: 'b', if: 0, need: 1, look: 'roadLampOut', then: 'roadLamp', thing: 'Cold lamp', short: 'lamp lit',
        name: 'Something to walk to', task: 'Light the lamp by {edge} for the corporal.', also: [['watchFire', 'field']],
        brief: `I shall come in when there is a light to walk to. I have watched your windows for years, and I was never sure which of
          them was meant.`,
        thanks: `He sat down at my table, and asked what we had all been doing in the meantime. I began with the weather. It is going to take us
          the whole winter.`,
      },
      {
        do: 'light', at: 'edge', by: 'p', to: 'b', if: 1, need: 1, look: 'roadLampOut', then: 'roadLamp', thing: 'Cold lamp', short: 'lamp lit',
        name: 'The new post', task: 'Light the lamp by {edge} for the corporal.', also: [['watchFire', 'field']],
        brief: `A post needs a lamp. Regulations. Light it, and I shall march in by it. Your windows have been in front of me for years, and I
          could never tell which of them was meant.`,
        thanks: `He has inspected the lamp. He has inspected me. I am to stand up straighter. I have not been given an order that I liked so much
          since I was young.`,
      },
    ],
  },
  {
    id: 'dark-road', line: 'The dark road', move: 'boast', troubles: ['shadow'], only: ['shadow', 'missing', 'raiders', 'unquiet'],
    cast: { a: { roles: ['Lamplighter', 'Warden', 'Watchman', 'Watchwoman', 'Stable master', 'Bell ringer', 'Carter', 'Quartermaster'] } },
    places: { road: { in: 'road', far: [120, 620] } },
    foe: { who: 'any', at: 'road' },
    steps: [
      {
        do: 'scout', at: 'road', to: null, name: 'Who puts out the lamps?', short: 'seen', task: 'See who darkens the lamps {road}.',
        also: [['roadLampOut', 'road'], ['smokeCalf', 'road']],
        brief: `In thirty years no lamp of mine has gone out by itself! Now they are dark before midnight, all of them, {road}. Somebody puts them
          out. Go there, and stay long enough to see who it is.`,
        thanks: `It is something like a calf, made of smoke. It puts its muzzle to the glass, quite gently, and the lamp goes out. Then it stands
          still and listens. Out in the dark other things had been walking towards the light. Now they stop.`,
      },
      {
        do: 'slay', at: 'road', by: null, to: 'a', need: 4, name: 'What the light brought', short: 'driven off', task: 'Defeat 4 {foes} {road}.',
        also: [['roadLampOut', 'road'], ['smokeCalf', 'road']],
        thanks: `They came to the light? To my light? Thirty years I have thought that I was keeping them off. Give me a moment. I have to sit down
          on my ladder.`,
      },
      {
        do: 'judge', by: null, to: 'a', name: 'It has more sense than I', short: 'decided', task: 'Tell {a.full} in {town} what to do about the road.',
        also: [['roadLampOut', 'road'], ['smokeCalf', 'road']],
        ask: `So it blows out my lamps to keep them away from us. It has more sense than I have. What do we do about that road? You have seen it. I
          have only ever lit it.`,
        answers: [
          {
            say: 'Leave it dark. Hang up bells.', cost: 'Everybody must learn to walk by ear.',
            end: `A lamplighter with a dark road. ...Bells, you say. One for every post, each a little higher than the last. You would know by ear how
              far it is to supper. Yes. That could be done.`,
            mark: ['bellPost', 'road'], later: 'We go by ear on that road now. On stormy nights it plays the same tune over and over.',
          },
          {
            say: 'Light it, and stand guard there.', cost: 'Somebody must stay up every night.',
            end: `Somebody. That will be me, then. I have the ladder already. And if that bit of smoke wants to sit down beside me, I shall not ask to
              see its papers.`,
            mark: ['lampCalf', 'road'], later: 'Something sits beside {a} out there at night. We do not ask. It has been given a name, though.',
          },
        ],
      },
      {
        do: 'mend', at: 'road', if: 0, need: 3, look: 'postBare', then: 'bellPost', thing: 'Bare post', verb: 'Hang a bell', apart: 8, short: 'bells hung',
        name: 'By ear', task: 'Hang 3 bells on the posts {road}.',
        brief: `Three bells. This is the low one, that is the middle one, and the small one goes nearest to home. Do not mix them up, or people will
          walk to {town} and arrive at the wrong end of it.`,
        thanks: `I walked it last night with my eyes shut. Ting, and left, and ting. Something walked beside me and breathed. I said good evening. I
          think that it did, too.`,
      },
      {
        do: 'light', at: 'road', if: 1, need: 4, look: 'roadLampOut', then: 'roadLamp', thing: 'Cold road lamp', apart: 8, short: 'lamps lit',
        name: 'Company at midnight', task: 'Light the 4 lamps {road} again.', also: [['smokeCalf', 'road']],
        brief: `Then light them, all four, and I shall come along behind you with the ladder and a very large stick. And with two cushions. One does not
          know how long such a night is.`,
        thanks: `It came at midnight, sat down, and looked at the lamp with me. It did not put it out. I believe that it has always wanted to look at one,
          and never had the time.`,
      },
    ],
  },
  {
    id: 'gone-for-bread', line: 'Gone for bread', move: 'object', troubles: ['missing'],
    cast: { a: { voice: ['gentle', 'anxious', 'gruff', 'plain', 'dry'] } },
    places: { house: 'house', wood: { in: 'field', far: [170, 640] } },
    extras: { w: { name: 'Linnet', at: 'wood', woman: true, from: 1,
      hums: ['Ta, tata. No. Ta, ta, tata. Better.',
        'I am not tired. I am only standing still.'] } },
    steps: [
      {
        do: 'search', at: 'house', need: 3, look: ['bootsOld', 'letterStone', 'crateOpen'], apart: 1.9, short: 'things looked at',
        thing: ['Work shoes', 'Folded paper', 'Oil bottle'], verb: 'Look at', name: 'One does not need a fiddle',
        says: ['She has scrubbed them, and left them here for somebody with the same feet.',
          'It lay under the flower pot. I HAVE WATERED THIS ONE TWICE, it says, SO THAT IT LASTS.',
          'It is empty. All of it has gone on the hinges of the window, so that nobody would wake up.'],
        task: 'Look round {house} for signs of Linnet.',
        brief: `Our Linnet went out for bread on Tuesday. She took the good blanket, and the fiddle. I am not a fool. One does not need a fiddle for
          bread. Look round the house for me. I have only looked from the door.`,
        thanks: `She oiled the window. She was always a considerate child. Then nobody took her. I ought to be glad. I am glad. Give me a minute to
          be glad.`,
      },
      {
        do: 'scout', at: 'wood', to: 'w', name: 'Music at night', short: 'found', task: 'Follow the sound of the fiddle {wood}.', also: [['tentSmall', 'wood']],
        brief: `The drover says there was music {wood}, two nights running. He says that it was not the wind, because the wind does not start again when
          it has made a mistake. Go and see. Please.`,
        thanks: `Did {a} send you? I thought that {a.he} would come {a.self}. I was going to go back, you know. Then I played the whole night, and nobody
          asked me to stop.`,
      },
      {
        do: 'gather', at: 'wood', by: 'w', to: 'w', need: 4, look: 'resin', thing: 'Lump of resin', short: 'lumps of resin', name: 'From the kitchen to the road',
        task: 'Gather 4 lumps of resin {wood}.', also: [['tentSmall', 'wood']],
        brief: `I could show you, if the bow would hold. It wants resin, and there is good resin on the trees here. Four lumps. I am no use at saying things.
          I can only play them.`,
        thanks: `Listen. This part is the kitchen, when everybody is asleep. This part is the road. I never knew how to get from the one to the other. And
          then on Tuesday I just walked.`,
      },
      {
        do: 'judge', by: 'w', to: 'a', name: 'On both sides of it', short: 'told', task: 'Tell {a.full} in {town} about Linnet.', also: [['tentSmall', 'wood']],
        brief: `Say that I am well. Or say that I should be fetched, if you think so. I have looked at it from both sides, and I am on both of them.`,
        ask: 'You have found her. I can see it. No, wait, let me hold on to the door. ...Now. Is she coming home?',
        answers: [
          {
            say: 'She is happy there. Let her go.', cost: 'The chair stays empty.',
            end: `Happy. Is she warm? Does she eat? ...She played it to you? I taught her that tune, you know. Only the beginning. Nobody ever told me that it went on.`,
            mark: ['fiddlerCamp', 'wood'], later: 'You can hear her at night, when the wind is right. We have stopped telling the dogs to be quiet.',
          },
          {
            say: 'Go and ask her yourself.', cost: '{a} must hear the answer.',
            end: `Myself. I have stood at this door since Tuesday and called it waiting. One can do that very well, with a door. Where is my stick?`,
            mark: ['windowLamp', 'house'], later: 'There is fiddling at the inn on Sundays. {a} beats time on the table, and thinks that nobody sees it.',
          },
        ],
      },
      {
        do: 'deliver', to: 'w', if: 0, name: 'The winter blanket', short: 'blanket brought', task: 'Bring the winter blanket to Linnet {wood}.',
        also: [['tentSmall', 'wood']],
        brief: `She took the good blanket. The good one is not the warm one. Any fool could have told her that, if she had asked, and she could not very well
          ask. Bring her this.`,
        thanks: `The winter one! It smells of the whole house. And {a} did not say that I must come back? Not one word? ...Then I will. At midsummer, with the
          fiddle, for as long as you can all stand it.`,
      },
      {
        do: 'light', at: 'house', if: 1, need: 1, look: 'darkLamp', then: 'windowLamp', thing: 'Cold lamp', short: 'lamp lit', name: 'So that it can be seen',
        task: 'Light the lamp at {house}.', also: [['tentSmall', 'wood']],
        brief: `I am going. Would you light the lamp in the window, and stay until it burns well? If we come back together, she ought to see it from the road. And
          if I come back alone, so ought I.`,
        thanks: `She walked me half of the way home, and she played all of it. She comes on Sundays now. I did not ask her to. I only said that there would be
          soup.`,
      },
    ],
  },
];
