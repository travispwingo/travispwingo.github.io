// What a laptop and a phone can carry. `layers` is the number of squares of ground that the card holds, a
// tenth more than checks/ground.mjs needs at a gallop and in flight. `lesser` stands for smaller paintings.
export const MEANS = {
  laptop: { levels: 6, squares: 40, layers: 384, budget: 2, shade: 768, shadows: 60 },
  phone: {
    levels: 5, squares: 28, layers: 272, budget: 3, shade: 512, shadows: 40, thick: 1.7, plain: true, lesser: true,
  },
};
