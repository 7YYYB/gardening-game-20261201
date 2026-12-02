/**
 * 4x4 raised garden bed state with persistent day-to-day moisture & fertility carry-over,
 * planting, watering, composting, and harvesting.
 */

import { CROP_MAP, evaluateHarvestValue, getCropStage } from './crops.js';

export const GRID_COLS = 4;
export const GRID_ROWS = 4;
export const MAX_CAN_WATER = 10;

export class CourtyardGarden {
  constructor() {
    this.plots = [];
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        this.plots.push({
          index: row * GRID_COLS + col,
          row,
          col,
          bedId: Math.floor(row / 2) * 2 + Math.floor(col / 2),
          cropId: null,
          daysGrown: 0,
          moisture: 42,
          fertility: 84,
          wateredToday: false,
          plantedDay: 0,
          pulseTimer: 0,
        });
      }
    }
    this.canWater = MAX_CAN_WATER;
    this.selectedPlotIndex = 5;
  }

  getPlot(index) {
    return this.plots[index] ?? null;
  }

  refillCan() {
    const gained = MAX_CAN_WATER - this.canWater;
    this.canWater = MAX_CAN_WATER;
    return gained;
  }

  plantPlot(index, cropId, currentDay) {
    const plot = this.getPlot(index);
    const crop = CROP_MAP[cropId];
    if (!plot || !crop || plot.cropId !== null) {
      return { ok: false, reason: 'occupied' };
    }
    plot.cropId = cropId;
    plot.daysGrown = 0;
    plot.plantedDay = currentDay;
    plot.pulseTimer = 1;
    return { ok: true, crop, plot };
  }

  waterPlot(index, bypassCan = false) {
    const plot = this.getPlot(index);
    if (!plot) return { ok: false, reason: 'invalid' };
    if (!bypassCan && this.canWater <= 0) {
      return { ok: false, reason: 'empty-can' };
    }
    if (!bypassCan) {
      this.canWater -= 1;
    }
    plot.moisture = Math.min(100, plot.moisture + 46);
    plot.wateredToday = true;
    plot.pulseTimer = 1;
    return { ok: true, plot };
  }

  compostPlot(index) {
    const plot = this.getPlot(index);
    if (!plot) return { ok: false, reason: 'invalid' };
    plot.fertility = Math.min(100, plot.fertility + 35);
    plot.pulseTimer = 1;
    return { ok: true, plot };
  }

  isPlotRipe(index) {
    const plot = this.getPlot(index);
    if (!plot || !plot.cropId) return false;
    const crop = CROP_MAP[plot.cropId];
    return getCropStage(crop, plot.daysGrown).stage === 3;
  }

  harvestPlot(index, dayInfo) {
    const plot = this.getPlot(index);
    if (!plot || !plot.cropId) return { ok: false, reason: 'empty' };
    const crop = CROP_MAP[plot.cropId];
    const { stage } = getCropStage(crop, plot.daysGrown);
    if (stage < 3) return { ok: false, reason: 'unripe' };

    const valuation = evaluateHarvestValue(crop, plot, dayInfo);
    plot.fertility = Math.max(20, Math.min(100, plot.fertility + crop.fertilityDelta));
    plot.pulseTimer = 1;

    if (crop.regrowDays > 0) {
      plot.daysGrown = Math.max(0, crop.growDays - crop.regrowDays);
    } else {
      plot.cropId = null;
      plot.daysGrown = 0;
    }

    return {
      ok: true,
      crop,
      gold: valuation.gold,
      bonuses: valuation.bonuses,
      regrowing: crop.regrowDays > 0,
      plot,
    };
  }

  /**
   * Previews overnight growth and moisture/fertility carry-over without mutating beds yet.
   */
  previewOvernight(tomorrowInfo) {
    let grewCount = 0;
    let pausedDryCount = 0;
    let ripeCount = 0;
    let moistureSum = 0;
    const isRain = tomorrowInfo.weather === 'rain';
    const evap = tomorrowInfo.label === 'Dry Heat' ? 40 : 28;

    for (const plot of this.plots) {
      let nextGrown = plot.daysGrown;
      if (plot.cropId !== null) {
        const crop = CROP_MAP[plot.cropId];
        if (plot.moisture >= 20 || plot.wateredToday) {
          nextGrown = Math.min(crop.growDays, plot.daysGrown + 1);
          grewCount += 1;
        } else {
          pausedDryCount += 1;
        }
        if (nextGrown >= crop.growDays) {
          ripeCount += 1;
        }
      }
      let nextMoisture = Math.max(10, plot.moisture - evap);
      if (isRain) nextMoisture = Math.min(100, nextMoisture + 58);
      moistureSum += nextMoisture;
    }

    return {
      grewCount,
      pausedDryCount,
      ripeCount,
      currentMoisture: this.getAverageMoisture(),
      avgMoisture: Math.round(moistureSum / this.plots.length),
      fertileBeds: this.plots.filter((p) => p.fertility >= 75).length,
      rainApplied: isRain,
    };
  }

  /**
   * Advances soil moisture, crop growth, and weather carry-over into the next morning.
   */
  advanceOvernight(tomorrowInfo) {
    let grewCount = 0;
    let pausedDryCount = 0;
    let ripeCount = 0;
    const isRain = tomorrowInfo.weather === 'rain';

    for (const plot of this.plots) {
      if (plot.cropId !== null) {
        const crop = CROP_MAP[plot.cropId];
        if (plot.moisture >= 20 || plot.wateredToday) {
          plot.daysGrown = Math.min(crop.growDays, plot.daysGrown + 1);
          grewCount += 1;
        } else {
          pausedDryCount += 1;
        }
        if (plot.daysGrown >= crop.growDays) {
          ripeCount += 1;
        }
      }

      const evap = tomorrowInfo.label === 'Dry Heat' ? 40 : 28;
      plot.moisture = Math.max(10, plot.moisture - evap);
      if (isRain) {
        plot.moisture = Math.min(100, plot.moisture + 58);
      }
      plot.wateredToday = isRain;
    }

    return {
      grewCount,
      pausedDryCount,
      ripeCount,
      avgMoisture: this.getAverageMoisture(),
      fertileBeds: this.plots.filter((p) => p.fertility >= 75).length,
      rainApplied: isRain,
    };
  }

  getAverageMoisture() {
    const sum = this.plots.reduce((acc, plot) => acc + plot.moisture, 0);
    return Math.round(sum / this.plots.length);
  }

  getAverageFertility() {
    const sum = this.plots.reduce((acc, plot) => acc + plot.fertility, 0);
    return Math.round(sum / this.plots.length);
  }
}
