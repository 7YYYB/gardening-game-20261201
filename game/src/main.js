/**
 * Game entrypoint: initializes simulation modules, canvas & DOM UI,
 * pointer/keyboard controls, and deterministic ?shot= showcase rendering.
 */

import { CourtyardAudio } from './audio.js';
import { SeasonCalendar } from './calendar.js';
import { CROPS } from './crops.js';
import { CourtyardGarden } from './garden.js';
import { COMPOST_COST, CourtyardInventory } from './inventory.js';
import { CourtyardRenderer, FOUNTAIN_BOUNDS, getPlotRect } from './renderer.js';
import { applyShowcasePreset } from './showcase.js';
import { CourtyardUI } from './ui.js';

const canvas = document.getElementById('garden-canvas');
const calendar = new SeasonCalendar(1);
const garden = new CourtyardGarden();
const inventory = new CourtyardInventory();
const renderer = new CourtyardRenderer(canvas);
const audio = new CourtyardAudio();

const state = {
  calendar,
  garden,
  inventory,
  dayInfo: calendar.getToday(),
  activeTool: 'water',
  selectedSeedId: 'sunradish',
  hoverPlotIndex: null,
  hoverFountain: false,
  activeToolPlotIndex: 5,
  pouringPulse: 0,
  ledgerSummary: null,
  isDusk: false,
};

function syncUI() {
  state.dayInfo = calendar.getToday();
  ui.renderAll(state);
}

function handleRefillCan() {
  const gained = garden.refillCan();
  audio.playRefill();
  renderer.spawnBurst(FOUNTAIN_BOUNDS.x, FOUNTAIN_BOUNDS.y, '#7de0f8', 14, 'water');
  renderer.spawnPopup(
    FOUNTAIN_BOUNDS.x,
    FOUNTAIN_BOUNDS.y - 42,
    gained > 0 ? `Can Refilled (+${gained})` : 'Can Already Full',
    '',
    '#8be8ff'
  );
  syncUI();
}

function handlePlotAction(plotIndex) {
  if (state.ledgerSummary) return;
  const plot = garden.getPlot(plotIndex);
  if (!plot) return;
  garden.selectedPlotIndex = plotIndex;
  state.activeToolPlotIndex = plotIndex;
  const rect = getPlotRect(plot);
  const cx = rect.x + rect.w / 2;
  const cy = rect.y + rect.h / 2;

  // Clicking a ripe crop always harvests cleanly unless explicitly watering/composting.
  if (garden.isPlotRipe(plotIndex) && (state.activeTool === 'harvest' || state.activeTool === 'plant')) {
    const res = garden.harvestPlot(plotIndex, state.dayInfo);
    if (res.ok) {
      inventory.addHarvest(res.crop.id, res.gold, res.bonuses);
      audio.playHarvest();
      renderer.spawnBurst(cx, cy, res.crop.palette.primary, 16, 'petal');
      renderer.spawnPopup(
        cx,
        cy - 18,
        `+${res.gold}g ${res.crop.shortName}`,
        res.bonuses[0] ?? (res.regrowing ? 'Shrub Regrows in 2d!' : 'Added to Basket'),
        '#ffe585'
      );
      syncUI();
    }
    return;
  }

  if (state.activeTool === 'plant') {
    if (plot.cropId !== null) {
      renderer.spawnPopup(cx, cy - 12, 'Bed Already Planted', '', '#ffd2a8');
      syncUI();
      return;
    }
    if (inventory.getSeedCount(state.selectedSeedId) <= 0) {
      const bought = inventory.buySeed(state.selectedSeedId, 1);
      if (!bought.ok) {
        renderer.spawnPopup(cx, cy - 12, 'Need More Gold', '', '#ffb2a2');
        syncUI();
        return;
      }
    }
    inventory.consumeSeed(state.selectedSeedId);
    const res = garden.plantPlot(plotIndex, state.selectedSeedId, calendar.day);
    if (res.ok) {
      audio.playPlant();
      renderer.spawnBurst(cx, cy + 8, '#7ec25d', 10, 'soil');
      renderer.spawnPopup(cx, cy - 14, `Planted ${res.crop.shortName}`, `Ready in ${res.crop.growDays}d`, '#d7f4b2');
    }
    syncUI();
    return;
  }

  if (state.activeTool === 'water') {
    const res = garden.waterPlot(plotIndex, false);
    if (!res.ok) {
      renderer.spawnPopup(cx, cy - 14, 'Can Empty — Click Well [F]', '', '#8de8ff');
      syncUI();
      return;
    }
    state.pouringPulse = 0.65;
    audio.playWater();
    renderer.spawnBurst(cx, cy + 6, '#58cbed', 14, 'water');
    syncUI();
    return;
  }

  if (state.activeTool === 'harvest') {
    const res = garden.harvestPlot(plotIndex, state.dayInfo);
    if (res.ok) {
      inventory.addHarvest(res.crop.id, res.gold, res.bonuses);
      audio.playHarvest();
      renderer.spawnBurst(cx, cy, res.crop.palette.primary, 16, 'petal');
      renderer.spawnPopup(cx, cy - 18, `+${res.gold}g ${res.crop.shortName}`, res.bonuses[0] ?? 'Harvested!', '#ffe585');
    } else {
      renderer.spawnPopup(cx, cy - 12, 'Not Ripe Yet', '', '#f2d9b8');
    }
    syncUI();
    return;
  }

  if (state.activeTool === 'compost') {
    if (inventory.gold < COMPOST_COST) {
      renderer.spawnPopup(cx, cy - 12, `Compost Costs ${COMPOST_COST}g`, '', '#ffb2a2');
      syncUI();
      return;
    }
    inventory.gold -= COMPOST_COST;
    garden.compostPlot(plotIndex);
    audio.playCompost();
    renderer.spawnBurst(cx, cy + 6, '#d9ab4c', 12, 'soil');
    renderer.spawnPopup(cx, cy - 14, '+35% Soil Fertility', '', '#f5d678');
    syncUI();
  }
}

function handleHarvestAll() {
  if (state.ledgerSummary) return;
  let count = 0;
  let sum = 0;
  for (const plot of garden.plots) {
    if (garden.isPlotRipe(plot.index)) {
      const res = garden.harvestPlot(plot.index, state.dayInfo);
      if (res.ok) {
        inventory.addHarvest(res.crop.id, res.gold, res.bonuses);
        const r = getPlotRect(plot);
        renderer.spawnBurst(r.x + r.w / 2, r.y + r.h / 2, res.crop.palette.primary, 12, 'petal');
        count += 1;
        sum += res.gold;
      }
    }
  }
  if (count > 0) {
    audio.playHarvest();
    renderer.spawnPopup(640, 315, `Harvested ${count} Beds`, `Basket +${sum}g Value`, '#ffe585');
  } else {
    renderer.spawnPopup(640, 315, 'No Ripe Crops Yet', '', '#f3dcc0');
  }
  syncUI();
}

function handleSellAll() {
  const sold = inventory.sellAllHarvest();
  if (sold.gold > 0) {
    audio.playCoin();
    renderer.spawnPopup(980, 560, `Sold Basket +${sold.gold}g`, `${sold.items} crops sold`, '#ffe27a');
    syncUI();
  }
}

function handleEndDay() {
  if (state.ledgerSummary) return;
  audio.playEndDay();
  const closedDay = calendar.day;
  const earnings = inventory.getTodayEarningsSummary();
  const tomorrow = calendar.getTomorrow() ?? calendar.getToday();
  const overnight = garden.previewOvernight(tomorrow);
  state.isDusk = true;
  state.ledgerSummary = { closedDay, earnings, overnight };
  syncUI();
}

function handleStartNextDay() {
  if (!state.ledgerSummary) return;
  const tomorrow = calendar.nextDay();
  garden.advanceOvernight(tomorrow);
  state.ledgerSummary = null;
  state.isDusk = false;
  inventory.resetDailyLedger();
  garden.refillCan();
  audio.playRefill();
  syncUI();
}

const ui = new CourtyardUI({
  onSelectTool(toolId) {
    state.activeTool = toolId;
    syncUI();
  },
  onSelectSeed(seedId) {
    if (inventory.getSeedCount(seedId) === 0) {
      const bought = inventory.buySeed(seedId, 1);
      if (bought.ok) audio.playCoin();
    }
    state.selectedSeedId = seedId;
    state.activeTool = 'plant';
    syncUI();
  },
  onSellCrop(cropId) {
    const gold = inventory.sellSingleCrop(cropId);
    if (gold > 0) {
      audio.playCoin();
      syncUI();
    }
  },
  onSellAll: handleSellAll,
  onHarvestAll: handleHarvestAll,
  onRefillCan: handleRefillCan,
  onEndDay: handleEndDay,
  onMarketBuy(seedId) {
    const res = inventory.buySeed(seedId, 1);
    if (res.ok) {
      audio.playCoin();
      syncUI();
    }
  },
  onStartNextDay: handleStartNextDay,
});

function hitTestCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * canvas.width;
  const y = ((clientY - rect.top) / rect.height) * canvas.height;
  const dx = x - FOUNTAIN_BOUNDS.x;
  const dy = y - FOUNTAIN_BOUNDS.y;
  if (dx * dx + dy * dy <= FOUNTAIN_BOUNDS.radius * FOUNTAIN_BOUNDS.radius) {
    return { kind: 'fountain' };
  }
  for (const plot of garden.plots) {
    const pr = getPlotRect(plot);
    if (x >= pr.x && x <= pr.x + pr.w && y >= pr.y && y <= pr.y + pr.h) {
      return { kind: 'plot', index: plot.index };
    }
  }
  return { kind: 'none' };
}

canvas.addEventListener('mousemove', (e) => {
  const hit = hitTestCanvas(e.clientX, e.clientY);
  const nextFountain = hit.kind === 'fountain';
  const nextPlot = hit.kind === 'plot' ? hit.index : null;
  if (nextFountain !== state.hoverFountain || nextPlot !== state.hoverPlotIndex) {
    state.hoverFountain = nextFountain;
    state.hoverPlotIndex = nextPlot;
    if (nextPlot !== null) state.activeToolPlotIndex = nextPlot;
    ui.renderInspector(state);
  }
});

canvas.addEventListener('click', (e) => {
  audio.unlock();
  const hit = hitTestCanvas(e.clientX, e.clientY);
  if (hit.kind === 'fountain') {
    handleRefillCan();
  } else if (hit.kind === 'plot') {
    handlePlotAction(hit.index);
  }
});

window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (key === '1') { state.activeTool = 'plant'; syncUI(); }
  else if (key === '2') { state.activeTool = 'water'; syncUI(); }
  else if (key === '3') { state.activeTool = 'harvest'; syncUI(); }
  else if (key === '4') { state.activeTool = 'compost'; syncUI(); }
  else if (key === 'f') { handleRefillCan(); }
  else if (key === 'h') { handleHarvestAll(); }
  else if (key === 's') { handleSellAll(); }
  else if (key === ' ') {
    e.preventDefault();
    if (state.ledgerSummary) handleStartNextDay();
    else handleEndDay();
  } else if (key === 'arrowright' || key === 'd') {
    garden.selectedPlotIndex = (garden.selectedPlotIndex + 1) % 16;
    state.activeToolPlotIndex = garden.selectedPlotIndex;
    ui.renderInspector(state);
  } else if (key === 'arrowleft' || key === 'a') {
    garden.selectedPlotIndex = (garden.selectedPlotIndex + 15) % 16;
    state.activeToolPlotIndex = garden.selectedPlotIndex;
    ui.renderInspector(state);
  } else if (key === 'arrowdown') {
    garden.selectedPlotIndex = (garden.selectedPlotIndex + 4) % 16;
    state.activeToolPlotIndex = garden.selectedPlotIndex;
    ui.renderInspector(state);
  } else if (key === 'arrowup' || key === 'w') {
    garden.selectedPlotIndex = (garden.selectedPlotIndex + 12) % 16;
    state.activeToolPlotIndex = garden.selectedPlotIndex;
    ui.renderInspector(state);
  } else if (key === 'enter') {
    handlePlotAction(garden.selectedPlotIndex);
  } else if (key === 'q' || key === 'e') {
    const ids = CROPS.map((c) => c.id);
    const cur = ids.indexOf(state.selectedSeedId);
    const next = (cur + (key === 'e' ? 1 : ids.length - 1)) % ids.length;
    state.selectedSeedId = ids[next];
    state.activeTool = 'plant';
    syncUI();
  }
});

// Check deterministic ?shot= parameter for real in-browser verification & screenshots.
const params = new URLSearchParams(window.location.search);
const shotMode = params.get('shot');
if (shotMode) {
  const preset = applyShowcasePreset(shotMode, { calendar, garden, inventory });
  state.activeTool = preset.activeTool;
  state.selectedSeedId = preset.selectedSeedId;
  state.activeToolPlotIndex = preset.activeToolPlotIndex;
  state.hoverPlotIndex = preset.hoverPlotIndex;
  state.pouringPulse = preset.pouringPulse;
  state.ledgerSummary = preset.ledgerSummary;
  state.isDusk = preset.isDusk;
  if (preset.showcasePopup) {
    const pr = getPlotRect(garden.getPlot(preset.showcasePopup.plotIndex));
    renderer.spawnPopup(
      pr.x + pr.w / 2,
      pr.y + 18,
      preset.showcasePopup.text,
      preset.showcasePopup.subtext,
      preset.showcasePopup.accent
    );
  }
}

syncUI();

let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (state.pouringPulse > 0) {
    state.pouringPulse = Math.max(0, state.pouringPulse - dt);
  }
  for (const plot of garden.plots) {
    if (plot.pulseTimer > 0) {
      plot.pulseTimer = Math.max(0, plot.pulseTimer - dt * 2.8);
    }
  }
  renderer.update(dt);
  renderer.render(state);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
