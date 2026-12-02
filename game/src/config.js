// Sunny Patch — tuning, crops, seasons and palette in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SEASONS = [
  { name: 'Spring', color: '#8fce6e', sky: ['#aee3f5', '#d9f2c2'] },
  { name: 'Summer', color: '#f2b134', sky: ['#8fd0f2', '#ffe9a8'] },
  { name: 'Autumn', color: '#e07b39', sky: ['#f2c98f', '#f7e3c0'] },
];
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 21
export const GOAL_COINS = 300;
export const START_COINS = 40;

/** Crops: id, name, colour, days to mature, seed cost, sell price, favoured season index. */
export const CROPS = [
  { id: 'lettuce',    name: 'Lettuce',    color: '#7bc043', leaf: '#5da32e', days: 2, cost: 2,  sell: 6,  season: 0 },
  { id: 'carrot',     name: 'Carrot',     color: '#f08a24', leaf: '#4e9b47', days: 3, cost: 4,  sell: 12, season: 0 },
  { id: 'sunflower',  name: 'Sunflower',  color: '#f7c948', leaf: '#4e9b47', days: 3, cost: 5,  sell: 14, season: 1 },
  { id: 'tomato',     name: 'Tomato',     color: '#e0492f', leaf: '#3f8f3a', days: 4, cost: 7,  sell: 20, season: 1 },
  { id: 'strawberry', name: 'Strawberry', color: '#e83e6b', leaf: '#3f8f3a', days: 4, cost: 9,  sell: 26, season: 1 },
  { id: 'pumpkin',    name: 'Pumpkin',    color: '#ef7d1a', leaf: '#4e9b47', days: 6, cost: 15, sell: 45, season: 2 },
];
export const cropById = (id) => CROPS.find((c) => c.id === id);

/** Garden grid: 4 rows x 6 columns of plots. */
export const GRID = { rows: 4, cols: 6, plot: 92, gap: 10, x: 24, y: 84 };
GRID.width = GRID.cols * GRID.plot + (GRID.cols - 1) * GRID.gap;
GRID.height = GRID.rows * GRID.plot + (GRID.rows - 1) * GRID.gap;

/** Right-hand panel: seed shop, tools, harvest basket. */
export const PANEL = { x: 660, y: 80, width: 596, height: 560 };

export const WEATHER = {
  sunny: { label: 'Sunny', icon: '☀', rain: false },
  cloudy: { label: 'Cloudy', icon: '☁', rain: false },
  rain: { label: 'Rain', icon: '☂', rain: true },
};

export const PALETTE = {
  hud: '#2e4a2f',
  hudText: '#fdf6e3',
  panel: '#fbf3df',
  panelEdge: '#d8c49a',
  soilDry: '#8a5a33',
  soilWet: '#5f3d22',
  soilEdge: '#6b4423',
  grass: '#79b657',
  grassDark: '#5da244',
  text: '#2c2417',
  muted: '#7a6a52',
  gold: '#f2c94c',
  button: '#4e9b47',
  buttonHover: '#63b45c',
  danger: '#c0392b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-patch.best';
