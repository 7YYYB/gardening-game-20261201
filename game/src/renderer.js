/**
 * Mediterranean terracotta courtyard 2D Canvas renderer:
 * raised cedar beds, soil moisture & fertility textures, 4-stage botanical crop art,
 * stone water fountain, fluttering atmosphere, and hammered-brass watering can in hand.
 */

import { CROP_MAP, getCropStage } from './crops.js';

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const PLOT_W = 158;
export const PLOT_H = 104;
const INNER_GAP = 10;
const FRAME_PAD = 12;
const BED_W = PLOT_W * 2 + INNER_GAP + FRAME_PAD * 2;
const BED_H = PLOT_H * 2 + INNER_GAP + FRAME_PAD * 2;
const BED_GAP_X = 28;
const BED_GAP_Y = 22;
const CLUSTER_START_X = 296;
const CLUSTER_START_Y = 82;

export const FOUNTAIN_BOUNDS = { x: 136, y: 196, radius: 74 };

export function getPlotRect(plot) {
  const bedCol = Math.floor(plot.col / 2);
  const bedRow = Math.floor(plot.row / 2);
  const localCol = plot.col % 2;
  const localRow = plot.row % 2;
  const bedX = CLUSTER_START_X + bedCol * (BED_W + BED_GAP_X);
  const bedY = CLUSTER_START_Y + bedRow * (BED_H + BED_GAP_Y);
  return {
    x: bedX + FRAME_PAD + localCol * (PLOT_W + INNER_GAP),
    y: bedY + FRAME_PAD + localRow * (PLOT_H + INNER_GAP),
    w: PLOT_W,
    h: PLOT_H,
    bedX,
    bedY,
  };
}

export function getBedRects() {
  const rects = [];
  for (let bedRow = 0; bedRow < 2; bedRow++) {
    for (let bedCol = 0; bedCol < 2; bedCol++) {
      rects.push({
        bedId: bedRow * 2 + bedCol,
        x: CLUSTER_START_X + bedCol * (BED_W + BED_GAP_X),
        y: CLUSTER_START_Y + bedRow * (BED_H + BED_GAP_Y),
        w: BED_W,
        h: BED_H,
      });
    }
  }
  return rects;
}

export class CourtyardRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.popups = [];
    this.ambientTime = 0;
  }

  spawnBurst(x, y, color, count = 12, mode = 'splash') {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const speed = mode === 'water' ? 28 + Math.random() * 55 : 22 + Math.random() * 62;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (mode === 'water' ? 35 : 25),
        size: mode === 'water' ? 3.2 + Math.random() * 2.4 : 3.5 + Math.random() * 3,
        color,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
        mode,
      });
    }
  }

  spawnPopup(x, y, text, subtext = '', accent = '#ffe48a') {
    this.popups.push({
      x,
      y,
      text,
      subtext,
      accent,
      life: 0,
      maxLife: 1.6,
    });
  }

  update(dt) {
    this.ambientTime += dt;
    this.particles = this.particles.filter((p) => {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      return p.life < p.maxLife;
    });
    this.popups = this.popups.filter((pop) => {
      pop.life += dt;
      pop.y -= 20 * dt;
      return pop.life < pop.maxLife;
    });
  }

  render(state) {
    const ctx = this.ctx;
    ctx.save();
    this.drawCourtyardFloor(ctx, state.dayInfo, state.isDusk);
    this.drawSideCourtyardDecor(ctx, state.dayInfo, state.isDusk, state.hoverFountain);
    this.drawRaisedBeds(ctx, state);
    this.drawAtmosphere(ctx, state.dayInfo, state.isDusk);
    this.drawActiveToolInHand(ctx, state);
    this.drawParticlesAndPopups(ctx);
    ctx.restore();
  }

  drawCourtyardFloor(ctx, dayInfo, isDusk) {
    const skyTint = isDusk ? '#d19874' : dayInfo.weather === 'rain' ? '#c8b8a6' : '#e5b288';
    ctx.fillStyle = skyTint;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle terracotta stone paver grid across the courtyard.
    const tileW = 64;
    const tileH = 44;
    for (let row = 0; row < Math.ceil(CANVAS_H / tileH); row++) {
      const offset = (row % 2) * (tileW / 2);
      for (let col = -1; col < Math.ceil(CANVAS_W / tileW) + 1; col++) {
        const tx = col * tileW + offset;
        const ty = row * tileH;
        const hash = Math.abs(Math.sin(row * 17.3 + col * 31.7));
        let base;
        if (isDusk) {
          base = hash > 0.65 ? '#bd8262' : hash > 0.3 ? '#b27758' : '#a86e50';
        } else if (dayInfo.weather === 'rain') {
          base = hash > 0.65 ? '#c89b7e' : hash > 0.3 ? '#bd8f72' : '#b28468';
        } else {
          base = hash > 0.65 ? '#e4ab82' : hash > 0.3 ? '#d99a70' : '#cf8e64';
        }
        ctx.fillStyle = base;
        ctx.fillRect(tx + 1.5, ty + 1.5, tileW - 3, tileH - 3);
        ctx.fillStyle = 'rgba(255, 240, 218, 0.14)';
        ctx.fillRect(tx + 2, ty + 2, tileW - 4, 3);
      }
    }

    // Soft stone apron framing the 4 raised beds.
    ctx.fillStyle = isDusk ? 'rgba(90, 56, 38, 0.25)' : 'rgba(252, 240, 215, 0.26)';
    this.roundRect(ctx, CLUSTER_START_X - 18, CLUSTER_START_Y - 12, BED_W * 2 + BED_GAP_X + 36, BED_H * 2 + BED_GAP_Y + 24, 22);
    ctx.fill();
  }

  drawSideCourtyardDecor(ctx, dayInfo, isDusk, hoverFountain) {
    // 1. Left Courtyard Stone Water Fountain (clickable refill source).
    const fx = FOUNTAIN_BOUNDS.x;
    const fy = FOUNTAIN_BOUNDS.y;
    ctx.save();
    ctx.fillStyle = 'rgba(42, 22, 11, 0.28)';
    ctx.beginPath();
    ctx.ellipse(fx + 6, fy + 10, 68, 60, 0, 0, Math.PI * 2);
    ctx.fill();

    // Carved limestone outer ring.
    const rimGrad = ctx.createRadialGradient(fx - 16, fy - 16, 18, fx, fy, 68);
    rimGrad.addColorStop(0, '#f4ebd7');
    rimGrad.addColorStop(0.75, '#d5c1a2');
    rimGrad.addColorStop(1, '#ae9472');
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = hoverFountain ? 3.5 : 2;
    ctx.strokeStyle = hoverFountain ? '#44b8dc' : '#856c4e';
    ctx.stroke();

    // Turquoise water basin.
    const waterGrad = ctx.createRadialGradient(fx - 10, fy - 12, 8, fx, fy, 50);
    waterGrad.addColorStop(0, '#7fe0f4');
    waterGrad.addColorStop(0.55, '#3b9ec0');
    waterGrad.addColorStop(1, '#226b87');
    ctx.fillStyle = waterGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, 49, 0, Math.PI * 2);
    ctx.fill();

    // Animated water ripples, lily pad, terracotta spout & central stone finial.
    const ripple = (this.ambientTime * 18) % 24;
    ctx.strokeStyle = 'rgba(235, 252, 255, 0.48)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(fx, fy, 14 + ripple, 0, Math.PI * 2);
    ctx.stroke();

    // Small courtyard water lily pad on the basin.
    ctx.fillStyle = '#4e914d';
    ctx.beginPath();
    ctx.arc(fx - 21, fy + 16, 10, 0.25, Math.PI * 2 - 0.25);
    ctx.lineTo(fx - 21, fy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3d6';
    ctx.beginPath();
    ctx.arc(fx - 23, fy + 13, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Carved stone finial & pouring terracotta spout.
    ctx.fillStyle = '#e7dac2';
    ctx.beginPath();
    ctx.arc(fx, fy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9a8060';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#7ad4ec';
    ctx.beginPath();
    ctx.arc(fx, fy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c4f4ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(fx + 6, fy + 2);
    ctx.quadraticCurveTo(fx + 20, fy + 6, fx + 24, fy + 20);
    ctx.stroke();

    // Fountain badge below basin.
    ctx.fillStyle = 'rgba(42, 27, 18, 0.82)';
    this.roundRect(ctx, fx - 54, fy + 68, 108, 22, 9);
    ctx.fill();
    ctx.fillStyle = '#e8f9ff';
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WATER WELL [F]', fx, fy + 83);
    ctx.restore();

    // 2. Right Courtyard Decorative Potted Olive Tree & Terracotta Amphora.
    this.drawPottedOlive(ctx, 1146, 212);
    this.drawTerracottaAmphoraCluster(ctx, 1142, 466, dayInfo);

    // 3. Festival Bunting on Day 7 / Day 14.
    if (dayInfo.isFestival) {
      this.drawFestivalPennants(ctx, isDusk);
    }
  }

  drawPottedOlive(ctx, cx, cy) {
    ctx.save();
    ctx.fillStyle = 'rgba(42, 22, 11, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 6, cy + 48, 44, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    // Terracotta planter.
    ctx.fillStyle = '#c45f3d';
    ctx.beginPath();
    ctx.moveTo(cx - 28, cy + 12);
    ctx.lineTo(cx + 28, cy + 12);
    ctx.lineTo(cx + 20, cy + 50);
    ctx.lineTo(cx - 20, cy + 50);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#d77752';
    this.roundRect(ctx, cx - 32, cy + 6, 64, 10, 4);
    ctx.fill();

    // Trunk & olive canopy.
    ctx.strokeStyle = '#6c4932';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.quadraticCurveTo(cx - 4, cy - 22, cx + 2, cy - 46);
    ctx.stroke();

    const puffs = [
      { dx: -24, dy: -46, r: 24, c: '#658b52' },
      { dx: 22, dy: -42, r: 23, c: '#5c8149' },
      { dx: 0, dy: -66, r: 28, c: '#79a163' },
      { dx: -10, dy: -36, r: 21, c: '#8ab072' },
    ];
    for (const puff of puffs) {
      ctx.fillStyle = puff.c;
      ctx.beginPath();
      ctx.arc(cx + puff.dx, cy + puff.dy, puff.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawTerracottaAmphoraCluster(ctx, cx, cy, dayInfo) {
    ctx.save();
    ctx.fillStyle = 'rgba(42, 22, 11, 0.24)';
    ctx.beginPath();
    ctx.ellipse(cx + 4, cy + 44, 52, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Woven harvest crate beside terracotta pot.
    ctx.fillStyle = '#a97442';
    this.roundRect(ctx, cx - 44, cy - 4, 58, 44, 8);
    ctx.fill();
    ctx.strokeStyle = '#754b26';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = '#c58f58';
    ctx.beginPath();
    ctx.moveTo(cx - 42, cy + 12);
    ctx.lineTo(cx + 12, cy + 12);
    ctx.moveTo(cx - 42, cy + 26);
    ctx.lineTo(cx + 12, cy + 26);
    ctx.stroke();

    // Glazed cobalt herb pot.
    ctx.fillStyle = '#336e8a';
    ctx.beginPath();
    ctx.arc(cx + 26, cy + 20, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e91b0';
    this.roundRect(ctx, cx + 8, cy - 4, 36, 9, 4);
    ctx.fill();

    // Lavender sprigs.
    for (let i = -2; i <= 2; i++) {
      ctx.strokeStyle = '#4d7c49';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx + 26 + i * 5, cy - 4);
      ctx.lineTo(cx + 26 + i * 7, cy - 34 - Math.abs(i) * 2);
      ctx.stroke();
      ctx.fillStyle = dayInfo.isFestival ? '#e7a12f' : '#8558ba';
      ctx.beginPath();
      ctx.arc(cx + 26 + i * 7, cy - 36 - Math.abs(i) * 2, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawFestivalPennants(ctx, isDusk) {
    ctx.save();
    ctx.strokeStyle = '#6c3e24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(270, 80);
    ctx.quadraticCurveTo(640, 102, 1025, 80);
    ctx.stroke();
    const colors = ['#e65c47', '#f0b83e', '#59a66b', '#4b8ad6', '#a465cc'];
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13;
      const x = 275 + t * 745;
      const y = 80 + Math.sin(t * Math.PI) * 11;
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = isDusk ? 0.78 : 0.94;
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x + 10, y);
      ctx.lineTo(x, y + 17);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  drawRaisedBeds(ctx, state) {
    const bedRects = getBedRects();
    for (const bed of bedRects) {
      ctx.save();
      // Drop shadow under raised cedar box.
      ctx.fillStyle = 'rgba(38, 19, 9, 0.34)';
      this.roundRect(ctx, bed.x + 6, bed.y + 8, bed.w, bed.h, 14);
      ctx.fill();

      // Cedar timber rim.
      const woodGrad = ctx.createLinearGradient(bed.x, bed.y, bed.x, bed.y + bed.h);
      woodGrad.addColorStop(0, '#b5764c');
      woodGrad.addColorStop(0.5, '#955a36');
      woodGrad.addColorStop(1, '#754123');
      ctx.fillStyle = woodGrad;
      this.roundRect(ctx, bed.x, bed.y, bed.w, bed.h, 14);
      ctx.fill();

      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#5c3119';
      ctx.stroke();

      // Top timber highlight & brass corner rivets.
      ctx.strokeStyle = 'rgba(255, 224, 185, 0.35)';
      ctx.lineWidth = 1.5;
      this.roundRect(ctx, bed.x + 3, bed.y + 3, bed.w - 6, bed.h - 6, 11);
      ctx.stroke();

      const corners = [
        [bed.x + 8, bed.y + 8],
        [bed.x + bed.w - 8, bed.y + 8],
        [bed.x + 8, bed.y + bed.h - 8],
        [bed.x + bed.w - 8, bed.y + bed.h - 8],
      ];
      ctx.fillStyle = '#d9a441';
      for (const [cx, cy] of corners) {
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Draw each of the 16 plots inside the 4 cedar beds.
    for (const plot of state.garden.plots) {
      this.drawSinglePlot(ctx, plot, state);
    }
  }

  drawSinglePlot(ctx, plot, state) {
    const rect = getPlotRect(plot);
    const isHovered = state.hoverPlotIndex === plot.index;
    const isSelected = state.garden.selectedPlotIndex === plot.index;
    const isActiveTarget = state.activeToolPlotIndex === plot.index;

    ctx.save();
    // Soil base color responds visibly to moisture (dry ochre vs rich espresso loam).
    const m = Math.max(0, Math.min(1, plot.moisture / 100));
    const r = Math.round(182 - m * 98);
    const g = Math.round(134 - m * 82);
    const b = Math.round(92 - m * 58);
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    this.roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 9);
    ctx.fill();

    // Inner recessed soil bevel.
    ctx.strokeStyle = 'rgba(35, 18, 9, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Tilled soil ridges.
    ctx.strokeStyle = m > 0.65 ? 'rgba(34, 18, 10, 0.36)' : 'rgba(110, 68, 40, 0.28)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) {
      const ry = rect.y + 20 + row * 21;
      ctx.beginPath();
      ctx.moveTo(rect.x + 12, ry);
      ctx.lineTo(rect.x + rect.w - 12, ry);
      ctx.stroke();
    }

    // Visual fertility flecks (golden organic humus when fertile >= 70%).
    if (plot.fertility >= 70) {
      ctx.fillStyle = 'rgba(224, 178, 88, 0.42)';
      for (let i = 0; i < 9; i++) {
        const fx = rect.x + 18 + ((plot.index * 37 + i * 29) % (rect.w - 36));
        const fy = rect.y + 14 + ((plot.index * 23 + i * 41) % (rect.h - 28));
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Dry crack accents if soil moisture is low (< 35%).
    if (plot.moisture < 35) {
      ctx.strokeStyle = 'rgba(94, 62, 39, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rect.x + 26, rect.y + 30);
      ctx.lineTo(rect.x + 38, rect.y + 36);
      ctx.lineTo(rect.x + 34, rect.y + 48);
      ctx.moveTo(rect.x + rect.w - 34, rect.y + 62);
      ctx.lineTo(rect.x + rect.w - 22, rect.y + 70);
      ctx.stroke();
    }

    // Glistening moisture beads on freshly watered plots.
    if (plot.wateredToday || plot.moisture >= 76) {
      ctx.fillStyle = 'rgba(130, 224, 245, 0.52)';
      for (let i = 0; i < 6; i++) {
        const wx = rect.x + 20 + ((plot.index * 19 + i * 31) % (rect.w - 40));
        const wy = rect.y + 16 + ((plot.index * 43 + i * 17) % (rect.h - 32));
        ctx.beginPath();
        ctx.arc(wx, wy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw botanical crop illustration at its current growth stage.
    if (plot.cropId) {
      const crop = CROP_MAP[plot.cropId];
      const stageInfo = getCropStage(crop, plot.daysGrown);
      const pulse = plot.pulseTimer > 0 ? 1 + Math.sin(plot.pulseTimer * Math.PI) * 0.08 : 1;

      if (stageInfo.stage === 3) {
        const glowAlpha = 0.25 + 0.1 * Math.sin(this.ambientTime * 3.2 + plot.index);
        const halo = ctx.createRadialGradient(
          rect.x + rect.w / 2,
          rect.y + rect.h / 2,
          6,
          rect.x + rect.w / 2,
          rect.y + rect.h / 2,
          52
        );
        halo.addColorStop(0, `rgba(255, 232, 140, ${glowAlpha})`);
        halo.addColorStop(1, 'rgba(255, 232, 140, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);
      }

      ctx.save();
      ctx.translate(rect.x + rect.w / 2, rect.y + rect.h * 0.62);
      ctx.scale(pulse, pulse);
      this.drawCropBotanical(ctx, crop, stageInfo.stage, plot.index, state.dayInfo);
      ctx.restore();

      // Subtle stage pill in top-left of occupied plot.
      const stageLabels = ['SEED', 'SPROUT', 'BUD', 'RIPE ★'];
      const stageText = stageLabels[stageInfo.stage] ?? 'GROW';
      const pillW = stageInfo.stage === 3 ? 48 : stageInfo.stage === 1 ? 46 : 38;
      ctx.fillStyle = stageInfo.stage === 3 ? 'rgba(218, 142, 32, 0.94)' : 'rgba(43, 29, 20, 0.76)';
      this.roundRect(ctx, rect.x + 6, rect.y + 6, pillW, 15, 5);
      ctx.fill();
      ctx.fillStyle = '#fff9eb';
      ctx.font = '800 9px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(stageText, rect.x + 6 + pillW / 2, rect.y + 17);
    }

    // Compact bottom-right moisture & fertility indicator pips on every bed plot.
    ctx.fillStyle = 'rgba(34, 20, 12, 0.62)';
    this.roundRect(ctx, rect.x + rect.w - 38, rect.y + rect.h - 15, 32, 10, 4);
    ctx.fill();
    ctx.fillStyle = plot.moisture >= 60 ? '#65d4f2' : plot.moisture >= 35 ? '#489ec0' : '#c97b55';
    ctx.fillRect(rect.x + rect.w - 35, rect.y + rect.h - 12, Math.max(2, (plot.moisture / 100) * 12), 4);
    ctx.fillStyle = plot.fertility >= 75 ? '#edc355' : '#8da356';
    ctx.fillRect(rect.x + rect.w - 20, rect.y + rect.h - 12, Math.max(2, (plot.fertility / 100) * 11), 4);

    // Active / selected highlight frame.
    if (isActiveTarget || isHovered || isSelected) {
      ctx.strokeStyle = isActiveTarget
        ? '#5fe0ff'
        : isHovered
          ? '#ffe58f'
          : 'rgba(255, 244, 210, 0.72)';
      ctx.lineWidth = isActiveTarget ? 3 : 2.2;
      this.roundRect(ctx, rect.x + 1, rect.y + 1, rect.w - 2, rect.h - 2, 8);
      ctx.stroke();
    }

    ctx.restore();
  }

  drawCropBotanical(ctx, crop, stage, seedOffset, dayInfo) {
    const sway = Math.sin(this.ambientTime * 2.1 + seedOffset * 0.9) * (stage >= 2 ? 2.2 : 0.8);
    if (stage === 0) {
      // Stage 0: Seeds tucked into a neat central soil mound.
      ctx.fillStyle = 'rgba(54, 31, 18, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 8, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      const offsets = [-14, 0, 14];
      for (const ox of offsets) {
        ctx.fillStyle = crop.id === 'moonmelon' ? '#d7efe2' : crop.id === 'sunradish' ? '#d2624c' : '#e6cf9b';
        ctx.beginPath();
        ctx.ellipse(ox, 4, 4.8, 3.3, ox * 0.04, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(42, 24, 12, 0.45)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      return;
    }

    if (stage === 1) {
      // Stage 1: Species-distinct young sprouts.
      if (crop.id === 'saffron_crocus') {
        for (const ox of [-5, 0, 5]) {
          ctx.strokeStyle = ox === 0 ? '#4d8f56' : '#64aa6a';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(ox, 12);
          ctx.lineTo(ox * 1.4, -14 + Math.abs(ox));
          ctx.stroke();
        }
        return;
      }
      ctx.strokeStyle = crop.id === 'sunradish' ? '#c95c4b' : '#569745';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 12);
      ctx.quadraticCurveTo(sway * 0.4, -2, sway, -14);
      ctx.stroke();

      const leafW = crop.id === 'moonmelon' || crop.id === 'amber_fig' ? 12 : 9.5;
      const leafH = crop.id === 'moonmelon' ? 7 : 5.5;
      ctx.fillStyle = crop.id === 'moonmelon' ? '#58a88d' : '#7ec25d';
      ctx.beginPath();
      ctx.ellipse(sway - leafW * 0.85, -14, leafW, leafH, -0.42, 0, Math.PI * 2);
      ctx.ellipse(sway + leafW * 0.85, -14, leafW, leafH, 0.42, 0, Math.PI * 2);
      ctx.fill();
      if (crop.id === 'clover_pea') {
        ctx.strokeStyle = '#73bd58';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(sway + 4, -21, 4, 0, Math.PI * 1.4);
        ctx.stroke();
      }
      return;
    }

    // Stage 2 (Leafy Budding) & Stage 3 (Full Botanical Flowering/Fruiting Ripe).
    ctx.save();
    ctx.translate(sway * 0.5, 0);
    if (crop.id === 'sunradish') this.drawSunradish(ctx, stage);
    else if (crop.id === 'clover_pea') this.drawCloverPea(ctx, stage);
    else if (crop.id === 'bluebell_mint') this.drawBluebellMint(ctx, stage);
    else if (crop.id === 'amber_fig') this.drawAmberFig(ctx, stage);
    else if (crop.id === 'saffron_crocus') this.drawSaffronCrocus(ctx, stage);
    else if (crop.id === 'moonmelon') this.drawMoonmelon(ctx, stage, dayInfo.isFestival);
    ctx.restore();
  }

  drawSunradish(ctx, stage) {
    // Lush ruffled leaf crown.
    const leafAngles = [-0.85, -0.4, 0, 0.4, 0.85];
    for (let i = 0; i < leafAngles.length; i++) {
      const ang = leafAngles[i];
      ctx.save();
      ctx.translate(0, stage === 3 ? -2 : 4);
      ctx.rotate(ang);
      ctx.fillStyle = i % 2 === 0 ? '#4d9243' : '#65ab51';
      ctx.beginPath();
      ctx.ellipse(0, -18, 8, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (stage === 2) {
      ctx.fillStyle = '#d9695b';
      ctx.beginPath();
      ctx.arc(0, 8, 7, Math.PI, 0);
      ctx.fill();
    } else {
      // Plump crimson-coral sunradish bulbs!
      for (const rx of [-12, 11, 0]) {
        const rSize = rx === 0 ? 14 : 10.5;
        const ry = rx === 0 ? 8 : 6;
        const grad = ctx.createRadialGradient(rx - 4, ry - 5, 2, rx, ry, rSize);
        grad.addColorStop(0, '#ff8e72');
        grad.addColorStop(0.6, '#dc4035');
        grad.addColorStop(1, '#9d211d');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(rx, ry, rSize, rSize * 0.9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 232, 214, 0.75)';
        ctx.beginPath();
        ctx.ellipse(rx - 4, ry - 4, 4, 2.2, -0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawCloverPea(ctx, stage) {
    // Arching vine & trefoil foliage.
    ctx.strokeStyle = '#3f7f41';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-18, 12);
    ctx.quadraticCurveTo(-8, -22, 16, -26);
    ctx.moveTo(14, 12);
    ctx.quadraticCurveTo(6, -18, -14, -22);
    ctx.stroke();

    const foliage = [
      [-18, -4], [-4, -18], [16, -8], [4, -26], [-12, -20], [18, -22],
    ];
    for (const [lx, ly] of foliage) {
      ctx.fillStyle = '#5da452';
      ctx.beginPath();
      ctx.arc(lx, ly, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (stage === 3) {
      // Ivory pea blossoms & bright jade pods.
      const pods = [[-16, 4, -0.35], [16, 3, 0.35], [0, -10, 0.15]];
      for (const [px, py, rot] of pods) {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(rot);
        ctx.fillStyle = '#87cd61';
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.5, 11.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3c7733';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
      const blooms = [[-10, -24], [12, -25], [2, -31]];
      for (const [bx, by] of blooms) {
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(bx, by, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f2c75c';
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = '#dcedc4';
      ctx.beginPath();
      ctx.arc(0, -24, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBluebellMint(ctx, stage) {
    // Tiered aromatic mint leaves.
    for (let tier = 0; tier < 3; tier++) {
      const y = 8 - tier * 10;
      const spread = 16 - tier * 3;
      ctx.fillStyle = tier === 2 ? '#4da37c' : '#3a8465';
      ctx.beginPath();
      ctx.ellipse(-spread, y, 10, 5.5, -0.3, 0, Math.PI * 2);
      ctx.ellipse(spread, y, 10, 5.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual flower spires.
    ctx.strokeStyle = '#367558';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-8, 4);
    ctx.quadraticCurveTo(-12, -16, -6, -30);
    ctx.moveTo(8, 4);
    ctx.quadraticCurveTo(12, -18, 7, -32);
    ctx.stroke();

    if (stage === 2) {
      ctx.fillStyle = '#5c93d9';
      ctx.beginPath();
      ctx.arc(-6, -28, 4.5, 0, Math.PI * 2);
      ctx.arc(7, -30, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const bells = [[-11, -18], [-7, -26], [-4, -33], [11, -19], [8, -28], [5, -35]];
      for (const [bx, by] of bells) {
        ctx.fillStyle = '#3b79d6';
        ctx.beginPath();
        ctx.moveTo(bx, by - 5);
        ctx.lineTo(bx - 5.5, by + 4);
        ctx.lineTo(bx + 5.5, by + 4);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#b9dcff';
        ctx.beginPath();
        ctx.arc(bx, by + 3, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawAmberFig(ctx, stage) {
    // Woody branching shrub.
    ctx.strokeStyle = '#6c4830';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(0, -12);
    ctx.moveTo(0, -4);
    ctx.lineTo(-16, -16);
    ctx.moveTo(0, -6);
    ctx.lineTo(16, -18);
    ctx.stroke();

    // Broad scalloped canopy.
    const canopy = [
      [-18, -16, 12, '#4d7e39'],
      [18, -17, 12, '#4d7e39'],
      [0, -24, 14, '#5e9644'],
      [-8, -10, 11, '#6ba34f'],
      [10, -11, 11, '#6ba34f'],
    ];
    for (const [cx, cy, r, col] of canopy) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (stage === 2) {
      ctx.fillStyle = '#97bf55';
      ctx.beginPath();
      ctx.arc(-12, -8, 4.5, 0, Math.PI * 2);
      ctx.arc(13, -10, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Glossy golden-amber figs hanging beneath leaves!
      const figs = [[-16, -5], [0, -12], [16, -6], [-7, 2], [9, 1]];
      for (const [fx, fy] of figs) {
        const grad = ctx.createRadialGradient(fx - 2, fy - 2, 1.5, fx, fy, 7.5);
        grad.addColorStop(0, '#ffe98f');
        grad.addColorStop(0.6, '#e59225');
        grad.addColorStop(1, '#9e5310');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(fx, fy, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawSaffronCrocus(ctx, stage) {
    // Slender silver-veined grass blades.
    for (let i = -3; i <= 3; i++) {
      ctx.strokeStyle = i % 2 === 0 ? '#41774b' : '#589461';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(i * 3, 12);
      ctx.quadraticCurveTo(i * 6, -12, i * 9, -24 + Math.abs(i) * 2);
      ctx.stroke();
    }

    if (stage === 2) {
      for (const bx of [-10, 10]) {
        ctx.fillStyle = '#7345b2';
        ctx.beginPath();
        ctx.ellipse(bx, -18, 5, 10, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Twin royal-violet crocus goblets with scarlet saffron threads.
      const blooms = [-12, 12];
      for (const bx of blooms) {
        ctx.save();
        ctx.translate(bx, -20);
        for (const pAngle of [-0.45, 0, 0.45]) {
          ctx.save();
          ctx.rotate(pAngle);
          ctx.fillStyle = pAngle === 0 ? '#8d5ad2' : '#7342b6';
          ctx.beginPath();
          ctx.ellipse(0, -4, 6.5, 12, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        // Fiery scarlet-orange saffron stigmas!
        ctx.strokeStyle = '#ff5722';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(-4, -15);
        ctx.moveTo(0, -4);
        ctx.lineTo(0, -17);
        ctx.moveTo(0, -4);
        ctx.lineTo(4, -15);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawMoonmelon(ctx, stage, isFestival) {
    // Trailing jade vine & star-lobed leaves.
    ctx.strokeStyle = '#2f6d58';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.bezierCurveTo(-10, -8, 12, 14, 28, -4);
    ctx.stroke();

    const leaves = [[-22, 2], [22, -4], [-10, -14], [12, -14]];
    for (const [lx, ly] of leaves) {
      ctx.fillStyle = '#3f846b';
      ctx.beginPath();
      ctx.arc(lx, ly, 9.5, 0, Math.PI * 2);
      ctx.fill();
    }

    if (stage === 2) {
      // Moonflower blossom buds.
      ctx.fillStyle = '#e7f8ef';
      ctx.beginPath();
      ctx.arc(0, -10, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7ad4b6';
      ctx.beginPath();
      ctx.arc(0, -10, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Luminous striped silver-jade heirloom Moonmelon!
      const grad = ctx.createRadialGradient(-6, -4, 3, 0, 2, 22);
      grad.addColorStop(0, '#f4fff9');
      grad.addColorStop(0.5, '#8ad9bf');
      grad.addColorStop(1, '#317a65');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Botanical melon stripes.
      ctx.strokeStyle = 'rgba(30, 88, 72, 0.55)';
      ctx.lineWidth = 2;
      for (const sx of [-9, 0, 9]) {
        ctx.beginPath();
        ctx.moveTo(sx * 0.4, -14);
        ctx.quadraticCurveTo(sx, 2, sx * 0.4, 18);
        ctx.stroke();
      }
      if (isFestival) {
        ctx.strokeStyle = 'rgba(255, 224, 114, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 2, 23, 19, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  drawActiveToolInHand(ctx, state) {
    const idx = state.activeToolPlotIndex ?? state.hoverPlotIndex ?? state.garden.selectedPlotIndex;
    const plot = state.garden.getPlot(idx);
    if (!plot) return;
    const rect = getPlotRect(plot);
    const tx = rect.x + rect.w * 0.66;
    const ty = rect.y + rect.h * 0.34;

    if (state.activeTool === 'water') {
      this.drawBrassWateringCanInHand(ctx, tx, ty, state.pouringPulse > 0);
    } else if (state.activeTool === 'plant') {
      this.drawPlantingTrowel(ctx, tx, ty, state.selectedSeedId);
    } else if (state.activeTool === 'harvest') {
      this.drawHarvestBasketTool(ctx, tx, ty);
    } else if (state.activeTool === 'compost') {
      this.drawCompostScoop(ctx, tx, ty);
    }
  }

  /**
   * Renders a detailed hammered-brass watering can gripped in hand, pouring sparkling
   * turquoise water droplets onto the active plot.
   */
  drawBrassWateringCanInHand(ctx, x, y, intensePour) {
    ctx.save();
    ctx.translate(x + 28, y - 30);

    // Subtle pouring stream onto the bed below-left.
    const dropPhase = (this.ambientTime * 4) % 1;
    const dropCount = intensePour ? 14 : 9;
    for (let i = 0; i < dropCount; i++) {
      const t = ((i / dropCount) + dropPhase) % 1;
      const spread = (i % 3 - 1) * 8;
      const dx = -52 - t * 30 + spread * t;
      const dy = 14 + t * 50 + Math.sin(t * Math.PI) * -5;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 224, 252, 0.95)' : 'rgba(226, 251, 255, 0.95)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 2.7, 4.8, -0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    // Concentric turquoise splash rings on soil surface.
    ctx.strokeStyle = 'rgba(110, 228, 255, 0.78)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-78, 64, 14 + dropPhase * 14, 6 + dropPhase * 5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Tilted hammered-brass watering can + gardener's gloved hand holding the arched handle.
    ctx.scale(1.18, 1.18);
    ctx.rotate(-0.42);

    // Curved rear brass handle.
    ctx.strokeStyle = '#b47a20';
    ctx.lineWidth = 5.4;
    ctx.beginPath();
    ctx.arc(18, -6, 21, -1.25, 1.45);
    ctx.stroke();

    // Gardener sleeve cuff & hand clasping the handle!
    ctx.fillStyle = '#f5ebd6';
    this.roundRect(ctx, 31, -25, 24, 17, 5);
    ctx.fill();
    ctx.strokeStyle = '#c4ae8c';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#dfa983';
    ctx.beginPath();
    ctx.ellipse(27, -14, 11, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9a6847';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Long tapered brass spout & rose head.
    ctx.fillStyle = '#d89e36';
    ctx.beginPath();
    ctx.moveTo(-18, 8);
    ctx.lineTo(-50, -11);
    ctx.lineTo(-46, -18);
    ctx.lineTo(-14, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7d4f12';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Flared brass watering rose.
    ctx.fillStyle = '#f5cf6e';
    ctx.beginPath();
    ctx.ellipse(-51, -16, 6.5, 11.5, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Hammered-brass body.
    const canGrad = ctx.createLinearGradient(-22, -20, 20, 22);
    canGrad.addColorStop(0, '#fae088');
    canGrad.addColorStop(0.45, '#d6972e');
    canGrad.addColorStop(1, '#8c5513');
    ctx.fillStyle = canGrad;
    this.roundRect(ctx, -23, -17, 46, 36, 9);
    ctx.fill();
    ctx.strokeStyle = '#6b3e0c';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Decorative brass band & water inside top opening.
    ctx.strokeStyle = 'rgba(255, 238, 178, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-21, 2);
    ctx.lineTo(21, 2);
    ctx.stroke();

    ctx.fillStyle = '#5ec4e2';
    ctx.beginPath();
    ctx.ellipse(-6, -15, 12, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f9e39d';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }

  drawPlantingTrowel(ctx, x, y, seedId) {
    const crop = CROP_MAP[seedId];
    ctx.save();
    ctx.translate(x + 16, y - 16);
    ctx.rotate(-0.45);
    // Steel blade.
    ctx.fillStyle = '#cbd4dc';
    ctx.beginPath();
    ctx.moveTo(-26, 4);
    ctx.lineTo(-4, -7);
    ctx.lineTo(-4, 13);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5f6972';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Cedar handle + hand.
    ctx.fillStyle = '#995732';
    this.roundRect(ctx, -4, -3, 24, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#dfa983';
    ctx.beginPath();
    ctx.ellipse(12, 2, 9, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    if (crop) {
      ctx.fillStyle = crop.palette.primary;
      ctx.beginPath();
      ctx.arc(-28, 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawHarvestBasketTool(ctx, x, y) {
    ctx.save();
    ctx.translate(x + 18, y - 12);
    // Woven willow basket in hand.
    ctx.fillStyle = '#c88d4b';
    ctx.beginPath();
    ctx.moveTo(-20, -4);
    ctx.lineTo(20, -4);
    ctx.lineTo(14, 18);
    ctx.lineTo(-14, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#754b21';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -4, 16, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = '#8ad9bf';
    ctx.beginPath();
    ctx.arc(-5, -6, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e3962b';
    ctx.beginPath();
    ctx.arc(6, -5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawCompostScoop(ctx, x, y) {
    ctx.save();
    ctx.translate(x + 16, y - 14);
    ctx.rotate(-0.35);
    ctx.fillStyle = '#9c673b';
    this.roundRect(ctx, -20, -7, 28, 14, 5);
    ctx.fill();
    ctx.fillStyle = '#cfa450';
    ctx.beginPath();
    ctx.arc(-14, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d4123';
    this.roundRect(ctx, 8, -3, 18, 6, 3);
    ctx.fill();
    ctx.restore();
  }

  drawAtmosphere(ctx, dayInfo, isDusk) {
    if (isDusk) {
      const duskGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      duskGrad.addColorStop(0, 'rgba(54, 34, 62, 0.24)');
      duskGrad.addColorStop(1, 'rgba(182, 92, 46, 0.16)');
      ctx.fillStyle = duskGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    } else if (dayInfo.weather === 'rain') {
      ctx.strokeStyle = 'rgba(180, 228, 248, 0.34)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 42; i++) {
        const rx = ((i * 193 + this.ambientTime * 210) % (CANVAS_W + 80)) - 40;
        const ry = ((i * 137 + this.ambientTime * 540) % (CANVAS_H + 60)) - 30;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 9, ry + 20);
        ctx.stroke();
      }
    } else {
      // Warm diagonal Mediterranean sunbeams.
      const beam = ctx.createLinearGradient(120, 0, 740, 480);
      beam.addColorStop(0, 'rgba(255, 245, 200, 0.16)');
      beam.addColorStop(1, 'rgba(255, 245, 200, 0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(180, 0);
      ctx.lineTo(480, 0);
      ctx.lineTo(860, 580);
      ctx.lineTo(420, 580);
      ctx.closePath();
      ctx.fill();

      // Gentle courtyard butterfly gliding near the blooms.
      const bx = 640 + Math.sin(this.ambientTime * 0.9) * 145;
      const by = 285 + Math.cos(this.ambientTime * 1.4) * 58;
      const wing = 4 + Math.abs(Math.sin(this.ambientTime * 9)) * 6;
      ctx.fillStyle = '#ffe588';
      ctx.beginPath();
      ctx.ellipse(bx - 3, by, wing, 4.5, -0.4, 0, Math.PI * 2);
      ctx.ellipse(bx + 3, by, wing, 4.5, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawParticlesAndPopups(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const pop of this.popups) {
      const alpha = Math.min(1, (1 - pop.life / pop.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '800 15px "Trebuchet MS", sans-serif';
      const width = Math.max(ctx.measureText(pop.text).width, ctx.measureText(pop.subtext).width) + 26;
      const h = pop.subtext ? 42 : 26;
      ctx.fillStyle = 'rgba(42, 24, 15, 0.9)';
      this.roundRect(ctx, pop.x - width / 2, pop.y - h / 2, width, h, 10);
      ctx.fill();
      ctx.strokeStyle = pop.accent;
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = pop.accent;
      ctx.fillText(pop.text, pop.x, pop.y + (pop.subtext ? -2 : 5));
      if (pop.subtext) {
        ctx.font = '700 11px "Trebuchet MS", sans-serif';
        ctx.fillStyle = '#fff5dc';
        ctx.fillText(pop.subtext, pop.x, pop.y + 14);
      }
      ctx.restore();
    }
  }

  roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
