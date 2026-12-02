// Sunny Patch renderer: every pixel is drawn on one canvas — sky, beds, crops
// at five growth stages, the gardener with her watering can, the seed shop,
// the season calendar and the screens. No images, no fonts loaded.

import { CROPS, cropById, DAYS_PER_SEASON, FIELD, FONT, GOAL_COINS, GRID, PALETTE, PANEL, SEASONS, TOTAL_DAYS, WEATHER } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leaf(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -len / 2, len * 0.28, len / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function createRenderer(canvas, world) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let viewW = 0;
  let viewH = 0;

  function resize() {
    viewW = canvas.clientWidth || window.innerWidth;
    viewH = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawSky(season, t) {
    const sky = SEASONS[season].sky;
    const g = ctx.createLinearGradient(0, 0, 0, 420);
    g.addColorStop(0, sky[0]);
    g.addColorStop(1, sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, 520);
    // Sun
    const sunX = 1180;
    const sunY = 62;
    ctx.fillStyle = '#ffd94d';
    circle(ctx, sunX, sunY, 30);
    ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
    circle(ctx, sunX, sunY, 44);
    // Clouds drift
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (const c of world.state.clouds) {
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, 46, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x + 30, c.y + 6, 34, 13, 0, 0, Math.PI * 2);
      ctx.ellipse(c.x - 32, c.y + 6, 30, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    void t;
  }

  function drawLawn() {
    ctx.fillStyle = PALETTE.grass;
    ctx.fillRect(0, 470, FIELD.width, 250);
    ctx.fillStyle = PALETTE.grassDark;
    for (let i = 0; i < 40; i++) {
      const x = (i * 137) % 1280;
      const y = 490 + ((i * 53) % 200);
      ctx.fillRect(x, y, 26, 4);
    }
    // Wooden fence along the back of the garden
    ctx.fillStyle = '#a9805a';
    ctx.fillRect(16, 66, GRID.width + 16, 10);
    ctx.fillStyle = '#c49a6c';
    for (let x = 24; x < 640; x += 46) ctx.fillRect(x, 44, 8, 32);
  }

  function drawPlant(crop, stage, cx, cy, s, t, sway) {
    const scale = s / 92;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.sin(t * 1.4 + sway) * 0.05 * (stage + 1));
    ctx.scale(scale, scale);
    const leafC = crop.leaf;
    if (stage === 0) {
      // Freshly sown: a little mound and two cotyledons.
      ctx.fillStyle = '#6b4423';
      ctx.beginPath();
      ctx.ellipse(0, 12, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      leaf(ctx, -3, 6, 12, -0.5, leafC);
      leaf(ctx, 3, 6, 12, 0.5, leafC);
    } else if (stage === 1) {
      leaf(ctx, 0, 8, 20, -0.7, leafC);
      leaf(ctx, 0, 8, 20, 0.1, leafC);
      leaf(ctx, 0, 8, 20, 0.8, leafC);
      ctx.fillStyle = '#3a7d2c';
      ctx.fillRect(-2, 4, 4, 10);
    } else if (crop.id === 'sunflower') {
      ctx.strokeStyle = '#3f8f3a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -26 - stage * 4);
      ctx.stroke();
      leaf(ctx, 0, -6, 22, -0.9, leafC);
      leaf(ctx, 0, -14, 22, 0.9, leafC);
      if (stage >= 3) {
        const hy = -30 - stage * 4;
        ctx.fillStyle = '#f7c948';
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * 16, hy + Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#6b4423';
        circle(ctx, 0, hy, 12);
        ctx.fillStyle = '#3a2a12';
        for (let i = 0; i < 6; i++) circle(ctx, (i % 3) * 7 - 7, Math.floor(i / 3) * 7 - 3, 1.6);
      } else {
        ctx.fillStyle = '#7bc043';
        circle(ctx, 0, -28 - stage * 4, 8);
      }
    } else if (crop.id === 'pumpkin') {
      ctx.strokeStyle = '#3f8f3a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, 12);
      ctx.quadraticCurveTo(0, -6, 18, 12);
      ctx.stroke();
      leaf(ctx, -12, 4, 18, -1.1, leafC);
      leaf(ctx, 10, 2, 18, 0.9, leafC);
      if (stage >= 3) {
        ctx.fillStyle = crop.color;
        circle(ctx, 4, 4, stage === 4 ? 17 : 11);
        ctx.strokeStyle = '#b85c10';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(4, 4, stage === 4 ? 17 : 11, -0.6, 0.6);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4, -12);
        ctx.lineTo(4, -18);
        ctx.stroke();
      }
    } else if (crop.id === 'carrot') {
      leaf(ctx, -8, 6, 26, -0.6, leafC);
      leaf(ctx, 0, 4, 30, 0, leafC);
      leaf(ctx, 8, 6, 26, 0.6, leafC);
      if (stage >= 3) {
        ctx.fillStyle = crop.color;
        ctx.beginPath();
        ctx.moveTo(-8, 6);
        ctx.lineTo(8, 6);
        ctx.lineTo(2, 16);
        ctx.lineTo(-2, 16);
        ctx.closePath();
        ctx.fill();
      }
    } else if (crop.id === 'lettuce') {
      const r = 8 + stage * 5;
      ctx.fillStyle = leafC;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        circle(ctx, Math.cos(a) * r * 0.6, 4 + Math.sin(a) * r * 0.4, r * 0.55);
      }
      ctx.fillStyle = '#9ed67a';
      circle(ctx, 0, 2, r * 0.5);
    } else if (crop.id === 'tomato' || crop.id === 'strawberry') {
      leaf(ctx, -10, 8, 24, -0.8, leafC);
      leaf(ctx, 0, 6, 28, -0.1, leafC);
      leaf(ctx, 10, 8, 24, 0.8, leafC);
      leaf(ctx, -4, 2, 20, -1.4, leafC);
      leaf(ctx, 5, 2, 20, 1.4, leafC);
      if (stage >= 3) {
        const fruits = crop.id === 'tomato' ? 4 : 5;
        for (let i = 0; i < fruits; i++) {
          const fx = [-14, 6, -2, 14, 0][i];
          const fy = [-2, 2, 10, -4, -8][i];
          ctx.fillStyle = crop.color;
          circle(ctx, fx, fy, crop.id === 'tomato' ? (stage === 4 ? 8 : 5) : (stage === 4 ? 5 : 3.5));
          if (crop.id === 'strawberry' && stage === 4) {
            ctx.fillStyle = '#fff3c4';
            circle(ctx, fx - 1, fy - 1, 1);
          }
        }
      }
    }
    ctx.restore();
  }

  function drawPlot(plot, i, t, hover) {
    const col = i % GRID.cols;
    const row = Math.floor(i / GRID.cols);
    const x = GRID.x + col * (GRID.plot + GRID.gap);
    const y = GRID.y + row * (GRID.plot + GRID.gap);
    const wet = plot.moisture / 100;
    // Soil: darker when wet.
    ctx.fillStyle = plot.moisture > 25 ? PALETTE.soilWet : PALETTE.soilDry;
    roundRect(ctx, x, y, GRID.plot, GRID.plot, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.soilEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Furrows
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let f = 1; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(x + 8, y + f * 30);
      ctx.lineTo(x + GRID.plot - 8, y + f * 30);
      ctx.stroke();
    }
    // Moisture droplet when dry
    if (plot.moisture <= 25 && plot.crop) {
      ctx.fillStyle = '#e8b23a';
      ctx.beginPath();
      ctx.moveTo(x + GRID.plot - 12, y + 8);
      ctx.quadraticCurveTo(x + GRID.plot - 4, y + 16, x + GRID.plot - 12, y + 22);
      ctx.quadraticCurveTo(x + GRID.plot - 20, y + 16, x + GRID.plot - 12, y + 8);
      ctx.fill();
    }
    if (plot.crop) {
      const crop = cropById(plot.crop);
      drawPlant(crop, world.stageOf(plot), x + GRID.plot / 2, y + GRID.plot / 2 + 12, GRID.plot, t, i * 1.7);
      if (world.stageOf(plot) === 4) {
        // Ripe sparkle
        const tw = 0.5 + 0.5 * Math.sin(t * 4 + i);
        ctx.fillStyle = `rgba(255, 240, 140, ${0.5 + tw * 0.5})`;
        const sx = x + 16 + ((i * 37) % 60);
        const sy = y + 14 + ((i * 23) % 20);
        ctx.beginPath();
        ctx.moveTo(sx, sy - 6);
        ctx.lineTo(sx + 2, sy - 2);
        ctx.lineTo(sx + 6, sy);
        ctx.lineTo(sx + 2, sy + 2);
        ctx.lineTo(sx, sy + 6);
        ctx.lineTo(sx - 2, sy + 2);
        ctx.lineTo(sx - 6, sy);
        ctx.lineTo(sx - 2, sy - 2);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (plot.weed) {
      ctx.strokeStyle = '#2f6b2f';
      ctx.lineWidth = 3;
      for (let w = 0; w < 5; w++) {
        const wx = x + 14 + w * 16;
        ctx.beginPath();
        ctx.moveTo(wx, y + GRID.plot - 10);
        ctx.quadraticCurveTo(wx + 4, y + 40, wx + (w % 2 ? 8 : -6), y + 26);
        ctx.stroke();
      }
    }
    if (plot.pest) {
      const px = x + GRID.plot / 2 + Math.sin(t * 6 + i) * 6;
      const py = y + 30;
      ctx.fillStyle = '#222';
      circle(ctx, px, py, 7);
      ctx.strokeStyle = '#222';
      ctx.lineWidth = 2;
      for (let l = 0; l < 3; l++) {
        ctx.beginPath();
        ctx.moveTo(px - 5, py - 2 + l * 3);
        ctx.lineTo(px - 11, py - 6 + l * 5);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(px + 5, py - 2 + l * 3);
        ctx.lineTo(px + 11, py - 6 + l * 5);
        ctx.stroke();
      }
      ctx.fillStyle = '#e0492f';
      circle(ctx, px - 2, py - 2, 1.6);
      circle(ctx, px + 2, py - 2, 1.6);
    }
    if (plot.flash > 0) {
      ctx.fillStyle = `rgba(74, 163, 223, ${plot.flash * 0.5})`;
      roundRect(ctx, x, y, GRID.plot, GRID.plot, 10);
      ctx.fill();
    }
    if (hover) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      roundRect(ctx, x - 2, y - 2, GRID.plot + 4, GRID.plot + 4, 12);
      ctx.stroke();
    }
  }

  function drawGardener(tool, t) {
    const gx = 92;
    const gy = 596;
    const bob = Math.sin(t * 2) * 2;
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 52, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Legs
    ctx.strokeStyle = '#5a4632';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(gx - 8, gy + 18);
    ctx.lineTo(gx - 10, gy + 50);
    ctx.moveTo(gx + 8, gy + 18);
    ctx.lineTo(gx + 10, gy + 50);
    ctx.stroke();
    // Dress
    ctx.fillStyle = '#e07b39';
    ctx.beginPath();
    ctx.moveTo(gx - 16, gy - 12);
    ctx.lineTo(gx + 16, gy - 12);
    ctx.lineTo(gx + 22, gy + 22);
    ctx.lineTo(gx - 22, gy + 22);
    ctx.closePath();
    ctx.fill();
    // Apron
    ctx.fillStyle = '#fbf3df';
    ctx.beginPath();
    ctx.moveTo(gx - 10, gy - 8);
    ctx.lineTo(gx + 10, gy - 8);
    ctx.lineTo(gx + 13, gy + 20);
    ctx.lineTo(gx - 13, gy + 20);
    ctx.closePath();
    ctx.fill();
    // Arms reaching right, holding the tool
    ctx.strokeStyle = '#f2c9a0';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(gx + 10, gy - 4);
    ctx.lineTo(gx + 34, gy + 2 + bob);
    ctx.stroke();
    // Head + straw hat
    ctx.fillStyle = '#f2c9a0';
    circle(ctx, gx, gy - 26, 13);
    ctx.fillStyle = '#f2c94c';
    ctx.beginPath();
    ctx.ellipse(gx, gy - 34, 24, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b23a';
    ctx.beginPath();
    ctx.arc(gx, gy - 36, 11, Math.PI, 0);
    ctx.fill();
    // Hair
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.arc(gx, gy - 28, 12, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    // The tool in hand
    const hx = gx + 40;
    const hy = gy + 4 + bob;
    if (tool === 'water') {
      ctx.fillStyle = '#4aa3df';
      roundRect(ctx, hx - 4, hy - 14, 22, 18, 4);
      ctx.fill();
      ctx.strokeStyle = '#2f7fb8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(hx + 18, hy - 10);
      ctx.lineTo(hx + 30, hy - 16);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx - 4, hy - 10);
      ctx.arc(hx - 8, hy - 5, 6, Math.PI / 2, Math.PI * 1.5);
      ctx.stroke();
      // Droplets from the spout
      ctx.fillStyle = '#7cc4f2';
      for (let d = 0; d < 3; d++) {
        circle(ctx, hx + 32 + d * 4, hy - 12 + ((t * 60 + d * 14) % 26), 2.5);
      }
    } else if (tool === 'shovel') {
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(hx, hy - 16);
      ctx.lineTo(hx + 6, hy + 6);
      ctx.stroke();
      ctx.fillStyle = '#9aa3ab';
      ctx.beginPath();
      ctx.moveTo(hx + 6, hy + 4);
      ctx.lineTo(hx + 14, hy + 12);
      ctx.lineTo(hx + 2, hy + 16);
      ctx.closePath();
      ctx.fill();
    } else if (tool === 'harvest') {
      ctx.fillStyle = '#c98f4e';
      roundRect(ctx, hx - 2, hy - 12, 20, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#e0492f';
      circle(ctx, hx + 4, hy - 12, 4);
      circle(ctx, hx + 12, hy - 14, 4);
      ctx.fillStyle = '#7bc043';
      circle(ctx, hx + 8, hy - 10, 3);
    } else {
      // Seed packet
      ctx.fillStyle = '#fbf3df';
      ctx.fillRect(hx - 4, hy - 16, 18, 22);
      ctx.strokeStyle = '#d8c49a';
      ctx.lineWidth = 2;
      ctx.strokeRect(hx - 4, hy - 16, 18, 22);
      const crop = cropById(tool);
      ctx.fillStyle = crop ? crop.color : '#7bc043';
      circle(ctx, hx + 5, hy - 5, 5);
    }
  }

  function drawHud(state, best) {
    ctx.fillStyle = PALETTE.hud;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 26px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText('Sunny Patch', 18, 40);
    // Coins + goal
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText(`Coins: ${state.coins}`, 205, 40);
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = '#d9e8c8';
    ctx.fillText(`Goal ${GOAL_COINS}`, 340, 40);
    const gw = 110;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 420, 26, gw, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#f2c94c';
    roundRect(ctx, 420, 26, gw * Math.min(1, state.coins / GOAL_COINS), 12, 6);
    ctx.fill();
    // Season calendar: 21 day dots in 3 season rows
    const season = world.seasonIndex();
    ctx.font = 'bold 15px ' + FONT;
    ctx.fillStyle = PALETTE.hudText;
    ctx.textAlign = 'left';
    ctx.fillText(`${SEASONS[season].name} · Day ${world.seasonDay()}/${DAYS_PER_SEASON}`, 560, 22);
    for (let d = 1; d <= TOTAL_DAYS; d++) {
      const s = Math.floor((d - 1) / DAYS_PER_SEASON);
      const sd = (d - 1) % DAYS_PER_SEASON;
      const dx = 560 + sd * 20;
      const dy = 38 + s * 9;
      ctx.fillStyle = d < state.day ? '#ffffff' : SEASONS[s].color;
      ctx.globalAlpha = d < state.day ? 0.95 : (s === season ? 0.9 : 0.45);
      circle(ctx, dx + 5, dy, d === state.day ? 6 : 4.5);
      ctx.globalAlpha = 1;
      if (d === state.day) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx + 5, dy, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Weather
    const w = WEATHER[state.weather];
    ctx.font = '20px ' + FONT;
    ctx.textAlign = 'left';
    ctx.fillText(`${w.icon} ${w.label}`, 760, 40);
    // Harvested + best
    ctx.font = '16px ' + FONT;
    ctx.fillStyle = '#d9e8c8';
    ctx.fillText(`Harvested ${state.stats.harvestedCount}  ·  Best ${Math.max(best, state.coins)}`, 900, 40);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '15px ' + FONT;
    ctx.textAlign = 'right';
    ctx.fillText('[P] pause  ·  [M] sound', 1262, 40);
    ctx.textAlign = 'left';
  }

  function drawShop(state, hoverShop, hoverTool) {
    const s = state;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, PANEL.x, PANEL.y, PANEL.width, PANEL.height, 14);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText('Seed Shop — click to buy & plant', PANEL.x + 16, PANEL.y + 32);
    ctx.font = '14px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('In-season crops grow 1.5× faster and sell for double.', PANEL.x + 16, PANEL.y + 50 - 6);
    const cardW = 284;
    const cardH = 96;
    const startX = PANEL.x + 8;
    const startY = PANEL.y + 52;
    CROPS.forEach((crop, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const cx = startX + col * (cardW + 12);
      const cy = startY + row * (cardH + 10);
      const owned = s.seeds[crop.id] || 0;
      const selected = s.tool === crop.id;
      const hover = hoverShop === crop.id;
      ctx.fillStyle = selected ? '#e6f3d8' : (hover ? '#f5ecd2' : '#ffffff');
      roundRect(ctx, cx, cy, cardW, cardH, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#4e9b47' : '#e0d3b0';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      // Mini plant icon
      drawPlant(crop, 4, cx + 34, cy + 52, 64, 0, i);
      ctx.fillStyle = PALETTE.text;
      ctx.font = 'bold 17px ' + FONT;
      ctx.fillText(`${i + 1}. ${crop.name}`, cx + 66, cy + 26);
      ctx.font = '14px ' + FONT;
      ctx.fillStyle = PALETTE.muted;
      const seasonTag = SEASONS[crop.season].name;
      ctx.fillText(`${crop.days}d · ${crop.cost}c → ${crop.sell}c · ${seasonTag}`, cx + 66, cy + 48);
      ctx.fillStyle = owned > 0 ? '#2e7d32' : '#b3261e';
      ctx.font = 'bold 14px ' + FONT;
      ctx.fillText(owned > 0 ? `Seeds: ${owned} · click a bed to plant` : 'Seeds: 0 · click to buy', cx + 66, cy + 74);
    });
    // Tool buttons
    const tools = [
      { id: 'water', label: 'Water (Q)' },
      { id: 'shovel', label: 'Shovel (X)' },
      { id: 'harvest', label: 'Harvest (H)' },
    ];
    const by = PANEL.y + 392;
    tools.forEach((tool, i) => {
      const bx = PANEL.x + 8 + i * 140;
      const selected = s.tool === tool.id;
      const hover = hoverTool === tool.id;
      ctx.fillStyle = selected ? PALETTE.button : (hover ? '#eef3e4' : '#ffffff');
      roundRect(ctx, bx, by, 130, 44, 10);
      ctx.fill();
      ctx.strokeStyle = selected ? '#2e7d32' : '#d8c49a';
      ctx.lineWidth = selected ? 3 : 1.5;
      ctx.stroke();
      ctx.fillStyle = selected ? '#ffffff' : PALETTE.text;
      ctx.font = 'bold 15px ' + FONT;
      ctx.textAlign = 'center';
      ctx.fillText(tool.label, bx + 65, by + 28);
      ctx.textAlign = 'left';
    });
    // End day button
    const ex = PANEL.x + 428;
    const endHover = hoverTool === 'endday';
    ctx.fillStyle = endHover ? '#d98a2b' : '#e07b39';
    roundRect(ctx, ex, by, 160, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 16px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('End Day (N)', ex + 80, by + 28);
    ctx.textAlign = 'left';
    // Harvest basket
    const basketY = PANEL.y + 456;
    ctx.fillStyle = PALETTE.text;
    ctx.font = 'bold 18px ' + FONT;
    ctx.fillText('Harvest Basket', PANEL.x + 16, basketY);
    const names = Object.keys(s.harvested);
    ctx.font = '15px ' + FONT;
    if (names.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Nothing harvested yet — ripe crops sparkle.', PANEL.x + 16, basketY + 26);
    } else {
      ctx.fillStyle = PALETTE.text;
      ctx.fillText(
        names.map((id) => `${cropById(id).name} ×${s.harvested[id]}`).join('   '),
        PANEL.x + 16, basketY + 26,
      );
    }
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '14px ' + FONT;
    ctx.fillText(`Planted ${s.stats.planted} · Watered ${s.stats.watered} · Weeds pulled ${s.stats.weedsPulled} · Pests shooed ${s.stats.pestsShooed}`, PANEL.x + 16, basketY + 52);
    ctx.fillText('Dry beds stall growth — keep them watered.', PANEL.x + 16, basketY + 74);
    ctx.fillText('Weeds slow crops; aphids eat them in 2 days.', PANEL.x + 16, basketY + 94);
  }

  function drawBottomBar(state, t) {
    // Gardener with the watering can, bottom-left
    drawGardener(state.tool, t);
    // Message bar
    ctx.fillStyle = 'rgba(46, 74, 47, 0.92)';
    roundRect(ctx, 220, 636, 1020, 64, 12);
    ctx.fill();
    ctx.fillStyle = '#fdf6e3';
    ctx.font = '17px ' + FONT;
    ctx.textAlign = 'left';
    const msg = state.messageTimer > 0 || state.message ? state.message : 'Click a bed to tend it.';
    ctx.fillText(msg, 240, 662);
    // Tool hint
    const toolHint = state.tool === 'water' ? 'Watering can: click a bed to water it'
      : state.tool === 'shovel' ? 'Shovel: click a weed or aphid to clear it'
      : state.tool === 'harvest' ? 'Basket: click a ripe, sparkling crop to harvest'
      : `${cropById(state.tool)?.name || ''} seed: click an empty bed to plant`;
    ctx.fillStyle = '#d9e8c8';
    ctx.font = '14px ' + FONT;
    ctx.fillText(toolHint, 240, 686);
    void t;
  }

  function drawParticles() {
    for (const p of world.state.particles) {
      ctx.globalAlpha = 1 - p.age / p.life;
      ctx.fillStyle = p.color;
      circle(ctx, p.x, p.y, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawTitle(state, best, t) {
    // Dim the garden behind the title card
    ctx.fillStyle = 'rgba(20, 40, 20, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(251, 243, 223, 0.97)';
    roundRect(ctx, 290, 120, 700, 420, 20);
    ctx.fill();
    ctx.strokeStyle = '#4e9b47';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#2e4a2f';
    ctx.font = 'bold 58px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Sunny Patch', 640, 210);
    ctx.font = '22px ' + FONT;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('A tiny gardening game — plant, water, harvest, repeat.', 640, 252);
    ctx.font = '17px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    const lines = [
      'Buy seeds in the shop, plant them in the beds, keep them watered.',
      'Weeds slow crops down — pull them. Aphids eat crops in 2 days — shoo them.',
      'In-season crops grow faster and sell for double. Reach 300 coins in 21 days!',
    ];
    lines.forEach((line, i) => ctx.fillText(line, 640, 296 + i * 28));
    const pulse = 0.6 + 0.4 * Math.sin(t * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 24px ' + FONT;
    ctx.fillText('Click or press Space to start', 640, 420);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.muted;
    ctx.font = '16px ' + FONT;
    ctx.fillText(`Best score: ${best} coins   ·   Keys: 1–6 seeds, Q water, X shovel, H harvest, N end day, P pause`, 640, 500);
    ctx.textAlign = 'left';
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = '#fdf6e3';
    ctx.font = 'bold 44px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText('Paused', 640, 330);
    ctx.font = '20px ' + FONT;
    ctx.fillStyle = '#fdf6e3';
    ctx.fillText('Press P or click to keep gardening', 640, 372);
    ctx.textAlign = 'left';
  }

  function drawOver(state, best, t) {
    ctx.fillStyle = 'rgba(20, 40, 20, 0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = 'rgba(251, 243, 223, 0.97)';
    roundRect(ctx, 330, 130, 620, 400, 20);
    ctx.fill();
    ctx.strokeStyle = state.won ? '#f2c94c' : '#c0392b';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#2e4a2f';
    ctx.font = 'bold 46px ' + FONT;
    ctx.textAlign = 'center';
    ctx.fillText(state.won ? 'Season Complete!' : 'Season Over', 640, 210);
    ctx.font = '22px ' + FONT;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(
      state.won
        ? `You reached ${GOAL_COINS} coins — the garden thrived!`
        : `You ended with ${state.coins} coins — ${GOAL_COINS} was the goal.`,
      640, 256,
    );
    ctx.font = '19px ' + FONT;
    const rows = [
      `Final coins: ${state.coins}   ·   Earned: ${state.earned}`,
      `Crops harvested: ${state.stats.harvestedCount}   ·   Planted: ${state.stats.planted}`,
      `Weeds pulled: ${state.stats.weedsPulled}   ·   Pests shooed: ${state.stats.pestsShooed}`,
      `Best: ${Math.max(best, state.coins)} coins`,
    ];
    rows.forEach((row, i) => ctx.fillText(row, 640, 306 + i * 32));
    const pulse = 0.6 + 0.4 * Math.sin(t * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#2e7d32';
    ctx.font = 'bold 22px ' + FONT;
    ctx.fillText('Press Space to play again', 640, 470);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }

  function drawCursor(mouse, screen) {
    if (screen !== SCREEN_PLAY || mouse.x < 0) return;
    const x = mouse.x;
    const y = mouse.y;
    ctx.save();
    ctx.translate(x, y);
    if (world.state.tool === 'water') {
      ctx.fillStyle = '#4aa3df';
      roundRect(ctx, -4, -12, 20, 15, 3);
      ctx.fill();
      ctx.strokeStyle = '#2f7fb8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(16, -8);
      ctx.lineTo(26, -14);
      ctx.stroke();
    } else if (world.state.tool === 'shovel') {
      ctx.strokeStyle = '#8a5a33';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.lineTo(8, 6);
      ctx.stroke();
      ctx.fillStyle = '#9aa3ab';
      ctx.beginPath();
      ctx.moveTo(8, 4);
      ctx.lineTo(16, 12);
      ctx.lineTo(4, 16);
      ctx.closePath();
      ctx.fill();
    } else if (world.state.tool === 'harvest') {
      ctx.fillStyle = '#c98f4e';
      roundRect(ctx, -8, -10, 18, 13, 4);
      ctx.fill();
    } else {
      ctx.fillStyle = '#fbf3df';
      ctx.fillRect(-6, -14, 14, 18);
      ctx.strokeStyle = '#d8c49a';
      ctx.strokeRect(-6, -14, 14, 18);
      const crop = cropById(world.state.tool);
      ctx.fillStyle = crop ? crop.color : '#7bc043';
      circle(ctx, 1, -5, 4);
    }
    ctx.restore();
  }

  function draw(state, screen, best, mouse, hover) {
    const t = state.dayT;
    const scale = Math.min(viewW / FIELD.width, viewH / FIELD.height);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (viewW - FIELD.width * scale) / 2, dpr * (viewH - FIELD.height * scale) / 2);
    const season = world.seasonIndex();
    drawSky(season, t);
    drawLawn();
    for (let i = 0; i < state.plots.length; i++) {
      drawPlot(state.plots[i], i, t, hover.hoverPlot === i && screen === SCREEN_PLAY);
    }
    drawParticles();
    drawHud(state, best);
    drawShop(state, hover.hoverShop, hover.hoverTool);
    drawBottomBar(state, t);
    drawCursor(mouse, screen);
    if (screen === SCREEN_TITLE) drawTitle(state, best, t);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best, t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw, resize };
}
