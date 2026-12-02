// Sunny Patch world: the garden state and every rule that changes it.
// A plot holds one crop (or nothing), a moisture level, an optional weed and
// an optional pest. Days advance only when the player ends the day, so the
// garden is a calm turn-based puzzle inside a real-time canvas.

import {
  CROPS, cropById, DAYS_PER_SEASON, GOAL_COINS, GRID, SEASONS, START_COINS, TOTAL_DAYS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_OVER = 1 << 0;
export const EVENT_WIN = 1 << 1;

const PLOT_COUNT = GRID.rows * GRID.cols;

function emptyPlot() {
  return { crop: null, growth: 0, moisture: 55, weed: false, pest: false, pestDays: 0, flash: 0 };
}

export function createWorld(random) {
  const state = {
    day: 1,
    coins: START_COINS,
    earned: 0,
    seeds: { lettuce: 3, carrot: 2, sunflower: 2, tomato: 1, strawberry: 1, pumpkin: 0 },
    harvested: {},
    plots: [],
    tool: 'water',
    weather: 'sunny',
    message: 'Pick a seed, plant it, water it, harvest it!',
    messageTimer: 0,
    over: false,
    won: false,
    stats: { planted: 0, harvestedCount: 0, weedsPulled: 0, pestsShooed: 0, watered: 0 },
    particles: [],
    clouds: [],
    dayT: 0,
  };
  for (let i = 0; i < PLOT_COUNT; i++) state.plots.push(emptyPlot());
  for (let i = 0; i < 4; i++) {
    state.clouds.push({ x: random.next() * 1280, y: 20 + random.next() * 60, speed: 6 + random.next() * 10 });
  }

  function seasonIndex(day = state.day) {
    return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  }
  function seasonDay(day = state.day) {
    return ((day - 1) % DAYS_PER_SEASON) + 1;
  }
  function seasonOf(crop) {
    return seasonIndex();
  }
  function growthFactor(crop) {
    if (crop.season === seasonIndex()) return 1.5; // favoured season: grows half as fast again
    if (crop.season === (seasonIndex() + 1) % SEASONS.length) return 0.6; // next season's crop: slow
    return 1;
  }
  function stageOf(plot) {
    if (!plot.crop) return -1;
    if (plot.growth >= 0.95) return 4;
    if (plot.growth >= 0.7) return 3;
    if (plot.growth >= 0.45) return 2;
    if (plot.growth >= 0.2) return 1;
    return 0;
  }
  function sellPrice(crop) {
    return crop.season === seasonIndex() ? crop.sell * 2 : crop.sell;
  }
  function setMessage(text, seconds = 4) {
    state.message = text;
    state.messageTimer = seconds;
  }
  function burst(x, y, color, n = 10) {
    for (let i = 0; i < n; i++) {
      state.particles.push({
        x, y,
        vx: (random.next() - 0.5) * 160,
        vy: -40 - random.next() * 120,
        life: 0.5 + random.next() * 0.4,
        age: 0,
        color,
        size: 3 + random.next() * 4,
      });
    }
  }
  function plotCenter(i) {
    const col = i % GRID.cols;
    const row = Math.floor(i / GRID.cols);
    return {
      x: GRID.x + col * (GRID.plot + GRID.gap) + GRID.plot / 2,
      y: GRID.y + row * (GRID.plot + GRID.gap) + GRID.plot / 2,
    };
  }

  function rollWeather() {
    const r = random.next();
    if (r < 0.2) return 'rain';
    if (r < 0.45) return 'cloudy';
    return 'sunny';
  }

  function endDay() {
    if (state.over) return EVENT_NONE;
    // Rain waters every bed before growth is counted.
    const rain = state.weather === 'rain';
    for (const plot of state.plots) {
      if (rain) plot.moisture = 100;
      if (plot.crop) {
        const crop = cropById(plot.crop);
        if (plot.moisture > 25 && !plot.weed) {
          plot.growth = Math.min(1, plot.growth + growthFactor(crop) / crop.days);
        } else if (plot.weed) {
          plot.growth = Math.min(1, plot.growth + (growthFactor(crop) / crop.days) * 0.4);
        }
        if (plot.pest) {
          plot.pestDays += 1;
          if (plot.pestDays >= 2) {
            plot.crop = null; // aphids ate it
            plot.growth = 0;
            plot.pest = false;
            plot.pestDays = 0;
            plot.weed = true;
          }
        }
      }
      plot.moisture = Math.max(0, plot.moisture - (state.weather === 'sunny' ? 38 : 26));
      // Weeds creep in overnight, more often on damp empty beds.
      if (!plot.weed && random.chance(plot.crop ? 0.07 : 0.14)) plot.weed = true;
      // Aphids find leafy crops.
      if (plot.crop && !plot.pest && stageOf(plot) >= 2 && random.chance(0.1)) {
        plot.pest = true;
        plot.pestDays = 0;
      }
    }
    state.day += 1;
    state.weather = rollWeather();
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      return state.won ? EVENT_WIN : EVENT_OVER;
    }
    const season = SEASONS[seasonIndex()];
    setMessage(
      state.weather === 'rain'
        ? `Day ${state.day} — ${season.name}: rain watered every bed!`
        : `Day ${state.day} — ${season.name} ${seasonDay()}/${DAYS_PER_SEASON}. ${season.name === 'Summer' ? 'Tomatoes love the sun!' : season.name === 'Autumn' ? 'Pumpkins are in season!' : 'Lettuce and carrots thrive now!'}`,
      5,
    );
    return EVENT_NONE;
  }

  function plant(i, cropId) {
    const plot = state.plots[i];
    const crop = cropById(cropId);
    if (!crop || state.over) return 'error';
    if (plot.crop) { setMessage('That bed is already planted.'); return 'error'; }
    if (plot.weed) { setMessage('Pull the weed first (shovel).'); return 'error'; }
    if ((state.seeds[cropId] || 0) <= 0) { setMessage(`No ${crop.name} seeds left — buy more in the shop.`); return 'error'; }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 45);
    state.stats.planted += 1;
    const c = plotCenter(i);
    burst(c.x, c.y, '#8a5a33', 8);
    setMessage(`${crop.name} planted! Water it to help it grow.`);
    return 'plant';
  }

  function water(i) {
    const plot = state.plots[i];
    if (state.over) return 'error';
    if (plot.moisture >= 100) { setMessage('This bed is soaked already.'); return 'error'; }
    plot.moisture = Math.min(100, plot.moisture + 65);
    plot.flash = 0.5;
    state.stats.watered += 1;
    const c = plotCenter(i);
    burst(c.x, c.y - 10, '#4aa3df', 12);
    return 'water';
  }

  function shovel(i) {
    const plot = state.plots[i];
    if (state.over) return 'error';
    if (plot.pest) {
      plot.pest = false;
      plot.pestDays = 0;
      state.stats.pestsShooed += 1;
      const c = plotCenter(i);
      burst(c.x, c.y - 20, '#3a3a3a', 8);
      setMessage('Aphids shooed away! The crop is safe.');
      return 'pest';
    }
    if (plot.weed) {
      plot.weed = false;
      state.stats.weedsPulled += 1;
      const c = plotCenter(i);
      burst(c.x, c.y, '#4e9b47', 8);
      setMessage('Weed pulled. The bed can breathe again.');
      return 'weed';
    }
    if (plot.crop) { setMessage('That crop is still growing — leave it be.'); return 'error'; }
    setMessage('Nothing to clear here.');
    return 'error';
  }

  function harvest(i) {
    const plot = state.plots[i];
    if (state.over) return 'error';
    if (!plot.crop) { setMessage('Nothing to harvest here.'); return 'error'; }
    if (stageOf(plot) < 4) {
      const crop = cropById(plot.crop);
      setMessage(`${crop.name} is not ripe yet — wait for it to fully grow.`);
      return 'error';
    }
    const crop = cropById(plot.crop);
    const price = sellPrice(crop);
    state.coins += price;
    state.earned += price;
    state.harvested[crop.id] = (state.harvested[crop.id] || 0) + 1;
    state.stats.harvestedCount += 1;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 30);
    const c = plotCenter(i);
    burst(c.x, c.y - 10, crop.color, 14);
    burst(c.x, c.y - 10, '#f2c94c', 8);
    setMessage(`Harvested ${crop.name} for ${price} coins${crop.season === seasonIndex() ? ' (in-season bonus!)' : ''}!`);
    return 'harvest';
  }

  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (!crop || state.over) return 'error';
    if (state.coins < crop.cost) { setMessage(`Not enough coins for ${crop.name} seeds (${crop.cost}).`); return 'error'; }
    state.coins -= crop.cost;
    state.seeds[cropId] = (state.seeds[cropId] || 0) + 1;
    state.tool = cropId; // buying a seed picks it up ready to plant
    setMessage(`Bought a ${crop.name} seed. Click an empty bed to plant it.`);
    return 'coin';
  }

  function reset() {
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.seeds = { lettuce: 3, carrot: 2, sunflower: 2, tomato: 1, strawberry: 1, pumpkin: 0 };
    state.harvested = {};
    state.plots = [];
    for (let i = 0; i < PLOT_COUNT; i++) state.plots.push(emptyPlot());
    state.tool = 'water';
    state.weather = 'sunny';
    state.message = 'Pick a seed, plant it, water it, harvest it!';
    state.messageTimer = 0;
    state.over = false;
    state.won = false;
    state.stats = { planted: 0, harvestedCount: 0, weedsPulled: 0, pestsShooed: 0, watered: 0 };
    state.particles = [];
  }

  function step(dt, demo) {
    state.dayT += dt;
    for (const cloud of state.clouds) {
      cloud.x += cloud.speed * dt;
      if (cloud.x > 1340) cloud.x = -120;
    }
    for (const p of state.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
    }
    state.particles = state.particles.filter((p) => p.age < p.life);
    for (const plot of state.plots) if (plot.flash > 0) plot.flash -= dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;
    // On the title screen the garden idles: a breeze sways nothing, but the
    // clouds drift and the day counter stays put.
    void demo;
  }

  return {
    state,
    seasonIndex,
    seasonDay,
    stageOf,
    sellPrice,
    growthFactor,
    plotCenter,
    endDay,
    plant,
    water,
    shovel,
    harvest,
    buySeed,
    setMessage,
    reset,
    step,
    crops: CROPS,
  };
}
