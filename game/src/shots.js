// Staged scenes for screenshots: ?shot=start|play|harvest|end (with &seed=N)
// arranges a fixed, lively garden, then the page paints it twice and sets
// window.__shotReady so the screenshot tool knows the frame is ready.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { cropById } from './config.js';

const DEMO_PLANTS = [
  // [plot index, crop id, growth 0..1]
  [0, 'lettuce', 0.3], [1, 'lettuce', 1], [2, 'carrot', 0.55], [3, 'carrot', 1],
  [4, 'tomato', 0.75], [5, 'tomato', 1], [6, 'sunflower', 0.5], [7, 'sunflower', 1],
  [8, 'strawberry', 0.85], [9, 'strawberry', 1], [10, 'pumpkin', 0.6], [11, 'pumpkin', 1],
  [12, 'lettuce', 0.8], [13, 'carrot', 0.25], [14, 'tomato', 0.45], [15, 'sunflower', 0.9],
  [18, 'strawberry', 0.4], [19, 'pumpkin', 0.3],
];

function plantDemo(world, plants) {
  for (const [i, id, growth] of plants) {
    const plot = world.state.plots[i];
    plot.crop = id;
    plot.growth = growth;
    plot.moisture = 40 + ((i * 37) % 55);
  }
}

export function stageShot(name, world) {
  const s = world.state;
  if (name === 'start') {
    plantDemo(world, DEMO_PLANTS);
    s.day = 1;
    s.tool = 'water';
    return { screen: SCREEN_TITLE, best: 120 };
  }
  if (name === 'play') {
    plantDemo(world, DEMO_PLANTS);
    s.plots[16].weed = true;
    s.plots[17].weed = true;
    s.plots[4].pest = true;
    s.day = 5;
    s.coins = 86;
    s.earned = 74;
    s.seeds = { lettuce: 2, carrot: 1, sunflower: 3, tomato: 2, strawberry: 1, pumpkin: 1 };
    s.harvested = { lettuce: 3, carrot: 2 };
    s.stats = { planted: 14, harvestedCount: 5, weedsPulled: 3, pestsShooed: 1, watered: 22 };
    s.tool = 'water';
    s.message = 'Tomatoes are ripe and sparkling — harvest them with the basket!';
    s.messageTimer = 99;
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'harvest') {
    plantDemo(world, [
      [0, 'tomato', 1], [1, 'tomato', 1], [2, 'strawberry', 1], [3, 'strawberry', 1],
      [4, 'pumpkin', 1], [5, 'sunflower', 1], [6, 'carrot', 1], [7, 'lettuce', 1],
      [8, 'tomato', 0.9], [9, 'strawberry', 0.9], [12, 'pumpkin', 0.8], [13, 'sunflower', 0.85],
    ]);
    s.day = 9;
    s.coins = 214;
    s.earned = 202;
    s.seeds = { lettuce: 1, carrot: 0, sunflower: 2, tomato: 3, strawberry: 2, pumpkin: 1 };
    s.harvested = { lettuce: 4, carrot: 3, tomato: 5, strawberry: 2, sunflower: 1 };
    s.stats = { planted: 26, harvestedCount: 15, weedsPulled: 6, pestsShooed: 3, watered: 48 };
    s.tool = 'harvest';
    s.message = 'A bumper harvest! Ripe crops sparkle — click them with the basket.';
    s.messageTimer = 99;
    return { screen: SCREEN_PLAY, best: 214 };
  }
  if (name === 'end') {
    plantDemo(world, DEMO_PLANTS);
    s.day = 21;
    s.coins = 342;
    s.earned = 330;
    s.harvested = { lettuce: 6, carrot: 5, tomato: 7, strawberry: 4, sunflower: 3, pumpkin: 2 };
    s.stats = { planted: 41, harvestedCount: 27, weedsPulled: 11, pestsShooed: 5, watered: 96 };
    s.over = true;
    s.won = true;
    return { screen: SCREEN_OVER, best: 342 };
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
