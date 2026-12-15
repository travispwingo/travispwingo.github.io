import { buildLevel, ROWS, TILES } from './level1.js';

// All measurements are tiles. Ground and ledge runs are [start, length, top].
// Lifts are [left limit, row, horizontal travel]. Each one is three tiles wide.
export const courses = [
    { name: 'Rolling Hills', sky: 1, checkpoint: 96 },
    {
        name: 'High Pines', sky: 5, checkpoint: 77, finish: 154,
        ground: [[0,22], [24,12,11], [38,17], [58,9,10], [69,20],
            [92,8,11], [103,8,9], [114,7,11], [124,14], [141,10]],
        ledges: [[14,4,9], [27,5,8], [43,4,9], [49,4,7], [61,3,7],
            [86,3,9], [93,4,8], [106,3,6], [129,4,9], [144,4,9]],
        items: [[8,8,'?BM'], [15,7,'ooo'], [26,9,'o'], [28,6,'ooo'],
            [32,10,'k'], [40,11,'g'], [44,7,'oo'], [50,5,'ooo'], [55,8,'ooo'],
            [62,5,'oo'], [66,9,'g'], [81,8,'BM?'], [87,7,'oo'], [94,6,'oo'],
            [104,8,'k'], [106,4,'ooo'], [117,9,'ooo'], [126,11,'g'],
            [130,7,'ooo'], [135,10,'p'], [139,8,'oo'], [145,7,'ooo']],
    },
    {
        name: 'Sunstone Pass', sky: 8, checkpoint: 83, finish: 166,
        ground: [[0,28], [31,20], [54,7,11], [64,6,10], [73,21],
            [97,13], [113,13], [129,21], [154,8]],
        ledges: [[19,3,9], [24,3,7], [37,4,9], [44,3,7], [66,3,7],
            [103,4,9], [118,4,9], [132,4,9], [138,4,7], [144,4,8], [156,4,9]],
        items: [[7,8,'BMB'], [12,10,'p'], [16,11,'g'], [20,7,'oo'],
            [25,5,'oo'], [28,9,'ooo'], [34,10,'p'], [38,7,'ooo'],
            [41,11,'k'], [45,5,'oo'], [51,9,'ooo'], [56,9,'ooo'],
            [66,5,'ooo'], [76,10,'p'], [88,8,'M?B'], [94,9,'ooo'],
            [100,10,'p'], [104,7,'oo'], [105,11,'k'], [110,9,'ooo'],
            [115,10,'p'], [119,7,'oo'], [123,11,'g'], [132,7,'oo'],
            [136,10,'p'], [139,5,'oo'], [142,11,'k'], [145,6,'ooo'],
            [150,9,'oooo'], [157,7,'oo']],
    },
    {
        name: 'Cloud Crossing', sky: 2, checkpoint: 74, finish: 155,
        ground: [[0,17], [26,9], [38,7,10], [48,6,9], [64,23],
            [90,7,11], [107,7,10], [117,7], [135,6,11], [144,6]],
        ledges: [[11,4,9], [29,4,9], [68,3,9], [84,3,9], [120,3,9], [145,3,9]],
        lifts: [[18,11,4], [55,10,5], [98,10,5], [125,11,6]],
        items: [[6,8,'?MB'], [12,7,'ooo'], [19,9,'ooooo'], [30,7,'oo'],
            [32,11,'g'], [40,8,'ooo'], [50,7,'oo'], [57,8,'oooo'],
            [69,7,'oo'], [78,8,'BM?'], [85,7,'oo'], [92,9,'ooo'],
            [100,8,'oooo'], [110,9,'k'], [120,7,'ooo'], [127,9,'ooooo'],
            [136,9,'ooo'], [146,7,'oo']],
    },
    {
        name: 'Sawtooth Ridge', sky: 3, checkpoint: 86, finish: 174,
        ground: [[0,15], [17,7,10], [26,6,8], [35,5,10], [43,13],
            [74,22], [99,6,10], [107,5,8], [115,5,7], [123,6,9],
            [132,9], [152,5,11], [160,9]],
        ledges: [[46,4,9], [51,4,7], [58,4,10], [65,3,8], [70,3,9],
            [78,3,9], [134,4,9], [163,3,9]],
        lifts: [[142,10,6]],
        items: [[7,8,'BMB'], [15,8,'oo'], [20,9,'g'], [27,6,'oooo'],
            [36,8,'ooo'], [47,7,'oo'], [49,11,'k'], [52,5,'oo'],
            [59,8,'oo'], [65,6,'ooo'], [70,7,'ooo'], [78,7,'ooo'],
            [90,8,'M?B'], [100,8,'ooo'], [108,6,'ooo'], [116,5,'ooo'],
            [124,7,'ooo'], [135,7,'oo'], [137,11,'g'], [144,8,'oooo'],
            [153,9,'ooo'], [164,7,'oo']],
    },
    {
        name: 'Midnight Run', sky: 7, checkpoint: 93, finish: 190,
        ground: [[0,21], [25,10], [38,7,10], [55,6,9], [64,6,11],
            [74,7], [84,20], [108,10], [129,5,10], [137,6,8],
            [146,5,10], [162,6,11], [172,9]],
        ledges: [[13,4,9], [28,4,9], [76,4,9], [85,3,8], [110,4,9],
            [175,3,9], [180,3,7], [185,2,6]],
        lifts: [[46,10,5], [119,11,6], [152,10,6]],
        items: [[7,8,'?MB'], [11,10,'p'], [14,7,'ooo'], [17,11,'k'],
            [21,9,'oooo'], [29,7,'oo'], [31,11,'g'], [39,8,'oooo'],
            [48,8,'oooo'], [56,7,'ooo'], [65,9,'oooo'], [70,8,'oooo'],
            [77,7,'oo'], [79,11,'k'], [85,6,'ooo'], [97,8,'BM?'],
            [104,9,'oooo'], [111,7,'oo'], [113,11,'k'], [121,9,'oooo'],
            [130,8,'ooo'], [138,6,'ooo'], [147,8,'ooo'], [154,8,'oooo'],
            [163,9,'ooo'], [168,8,'oooo'], [175,7,'ooo'], [180,5,'ooo'],
            [185,4,'oo']],
    },
];

export function buildCourse(index) {
    if (!index) return buildLevel();
    const { ground, ledges, items, finish } = courses[index];
    const width = finish + 26;
    const grid = Array.from({ length: ROWS }, () => Array(width).fill(-1));
    const spawns = [];
    function put(x, y, ch) {
        if (grid[y][x] !== -1) throw Error('Overlapping terrain at ' + [index, x, y]);
        if (TILES[ch]) grid[y][x] = TILES[ch];
        else spawns.push({ ch, x, y });
    }
    const [last, length] = ground.at(-1);
    const runway = last + length;
    for (const [start, length, top = 12] of [...ground, [runway, width - runway]]) {
        for (let x = start; x < start + length; x++) {
            for (let y = top; y < ROWS; y++) put(x, y, y === top ? '#' : '=');
        }
    }
    for (const [x, length, y] of ledges) {
        for (let i = 0; i < length; i++) put(x + i, y, 'S');
    }
    for (const [x, y, chars] of items) {
        [...chars].forEach((ch, i) => put(x + i, y, ch));
    }
    put(3, 11, '@');
    put(finish, 11, 'F');
    put(finish + 10, 11, 'C');
    return { grid, spawns, width };
}
