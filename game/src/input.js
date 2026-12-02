// Keyboard and mouse input, mapped onto the 1280x720 logical field.
// The canvas is scaled to the window; clicks are converted back to field
// coordinates so the game plays the same at any window size.

import { CROPS, GRID, PANEL } from './config.js';

export const ACTION_CONFIRM = 1 << 0;
export const ACTION_PAUSE = 1 << 1;
export const ACTION_END_DAY = 1 << 2;
export const ACTION_MUTE = 1 << 3;

export function createInput(canvas, world, audio) {
  let actions = 0;
  const mouse = { x: -1, y: -1, down: false, clicked: false, clickX: 0, clickY: 0 };
  let hoverPlot = -1;
  let hoverShop = null;
  let hoverTool = null;

  function toField(e) {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / 1280, rect.height / 720);
    const ox = (rect.width - 1280 * scale) / 2;
    const oy = (rect.height - 720 * scale) / 2;
    return {
      x: (e.clientX - rect.left - ox) / scale,
      y: (e.clientY - rect.top - oy) / scale,
    };
  }

  function plotAt(x, y) {
    for (let row = 0; row < GRID.rows; row++) {
      for (let col = 0; col < GRID.cols; col++) {
        const px = GRID.x + col * (GRID.plot + GRID.gap);
        const py = GRID.y + row * (GRID.plot + GRID.gap);
        if (x >= px && x < px + GRID.plot && y >= py && y < py + GRID.plot) {
          return row * GRID.cols + col;
        }
      }
    }
    return -1;
  }

  function shopAt(x, y) {
    // Seed shop cards: 2 columns x 3 rows inside the right panel.
    const cardW = 284;
    const cardH = 96;
    const startX = PANEL.x + 8;
    const startY = PANEL.y + 52;
    for (let i = 0; i < CROPS.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = startX + col * (cardW + 12);
      const cy = startY + row * (cardH + 10);
      if (x >= cx && x < cx + cardW && y >= cy && y < cy + cardH) return CROPS[i].id;
    }
    return null;
  }

  function toolButtonAt(x, y) {
    // Tool buttons row: water, shovel, harvest, end day.
    const buttons = [
      { id: 'water', x: PANEL.x + 8, w: 130 },
      { id: 'shovel', x: PANEL.x + 148, w: 130 },
      { id: 'harvest', x: PANEL.x + 288, w: 130 },
      { id: 'endday', x: PANEL.x + 428, w: 160 },
    ];
    const by = PANEL.y + 392;
    for (const b of buttons) {
      if (x >= b.x && x < b.x + b.w && y >= by && y < by + 44) return b.id;
    }
    return null;
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toField(e);
    mouse.x = p.x;
    mouse.y = p.y;
    hoverPlot = plotAt(p.x, p.y);
    hoverShop = shopAt(p.x, p.y);
    hoverTool = toolButtonAt(p.x, p.y);
  });
  canvas.addEventListener('mouseleave', () => {
    mouse.x = -1;
    mouse.y = -1;
    hoverPlot = -1;
    hoverShop = null;
    hoverTool = null;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toField(e);
    mouse.down = true;
    mouse.clicked = true;
    mouse.clickX = p.x;
    mouse.clickY = p.y;
    audio.unlock();
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });

  window.addEventListener('keydown', (e) => {
    audio.unlock();
    const key = e.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      actions |= ACTION_CONFIRM;
      e.preventDefault();
    } else if (key === 'p' || key === 'escape') {
      actions |= ACTION_PAUSE;
    } else if (key === 'n') {
      actions |= ACTION_END_DAY;
    } else if (key === 'm') {
      actions |= ACTION_MUTE;
    } else if (key === 'q' || key === 'w') {
      world.state.tool = 'water';
    } else if (key === 'x') {
      world.state.tool = 'shovel';
    } else if (key === 'h') {
      world.state.tool = 'harvest';
    } else if (/^[1-6]$/.test(key)) {
      const crop = CROPS[Number(key) - 1];
      if (crop) world.state.tool = crop.id;
    }
  });

  function takeClick() {
    if (!mouse.clicked) return null;
    mouse.clicked = false;
    return { x: mouse.clickX, y: mouse.clickY };
  }

  return {
    takeActions() {
      const a = actions;
      actions = 0;
      return a;
    },
    takeClick,
    plotAt,
    shopAt,
    toolButtonAt,
    get mouse() {
      return mouse;
    },
    get hoverPlot() {
      return hoverPlot;
    },
    get hoverShop() {
      return hoverShop;
    },
    get hoverTool() {
      return hoverTool;
    },
  };
}
