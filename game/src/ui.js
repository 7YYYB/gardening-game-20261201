/**
 * DOM HUD synchronization: Season Calendar strip, Seed Satchel, Harvest Basket,
 * Plot Soil Inspector, and End-of-Day Summary & Seed Market overlay.
 */

import { CROP_MAP, CROPS, evaluateHarvestValue, getCropStage } from './crops.js';
import { COMPOST_COST } from './inventory.js';
import { MAX_CAN_WATER } from './garden.js';

const TOOL_SPECS = [
  { id: 'plant', key: '1', label: 'Plant' },
  { id: 'water', key: '2', label: 'Water Can' },
  { id: 'harvest', key: '3', label: 'Harvest' },
  { id: 'compost', key: '4', label: 'Compost' },
];

function toolSvg(toolId) {
  if (toolId === 'water') {
    return `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
      <path d="M11 12h13v11H11z" fill="#d99a32" stroke="#6f430f" stroke-width="1.8"/>
      <path d="M24 13c4 0 5 8 0 9" fill="none" stroke="#8a5514" stroke-width="2.4"/>
      <path d="M11 19L4 12l2-3 6 5" fill="#e8b84f" stroke="#6f430f" stroke-width="1.4"/>
      <circle cx="4" cy="23" r="1.8" fill="#3daed1"/><circle cx="7" cy="26" r="1.6" fill="#3daed1"/>
    </svg>`;
  }
  if (toolId === 'plant') {
    return `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
      <path d="M5 24l10-10 4 4L9 28H5z" fill="#b9c6d0" stroke="#53606b" stroke-width="1.6"/>
      <path d="M16 13l7-7 3 3-7 7z" fill="#9a5b35" stroke="#5a321a" stroke-width="1.6"/>
    </svg>`;
  }
  if (toolId === 'harvest') {
    return `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
      <path d="M6 15h20l-2.5 11h-15z" fill="#c98e4c" stroke="#6d431b" stroke-width="1.7"/>
      <path d="M10 15c0-6 12-6 12 0" fill="none" stroke="#7c4f21" stroke-width="2"/>
      <circle cx="13" cy="14" r="3.4" fill="#e05644"/><circle cx="19" cy="14" r="3.4" fill="#63baa3"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true">
    <path d="M7 22c1-7 4-11 9-11s8 4 9 11z" fill="#704a2b" stroke="#472c16" stroke-width="1.6"/>
    <circle cx="13" cy="17" r="1.6" fill="#dfb24b"/><circle cx="19" cy="18" r="1.6" fill="#dfb24b"/>
    <circle cx="16" cy="14" r="1.6" fill="#97c462"/>
  </svg>`;
}

function cropBadgeSvg(cropId, size = 20) {
  if (cropId === 'sunradish') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
      <path d="M12 3c-2 2-3 5 0 6 3-1 2-4 0-6z" fill="#4e8a42"/>
      <circle cx="12" cy="14" r="6" fill="#d9483b" stroke="#8b2019" stroke-width="1.4"/>
      <circle cx="10" cy="12" r="1.5" fill="#ffc4b8"/>
    </svg>`;
  }
  if (cropId === 'clover_pea') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
      <ellipse cx="12" cy="13" rx="4" ry="8" transform="rotate(-24 12 13)" fill="#78c455" stroke="#3c752b" stroke-width="1.4"/>
      <circle cx="16" cy="8" r="3" fill="#fff7dd" stroke="#c8b37c" stroke-width="1"/>
    </svg>`;
  }
  if (cropId === 'bluebell_mint') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
      <path d="M12 4l-6 10h12z" fill="#3b79d6" stroke="#224e91" stroke-width="1.4"/>
      <ellipse cx="9" cy="18" rx="4" ry="2.4" fill="#469672"/><ellipse cx="15" cy="18" rx="4" ry="2.4" fill="#469672"/>
    </svg>`;
  }
  if (cropId === 'amber_fig') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
      <circle cx="12" cy="14" r="6" fill="#e59225" stroke="#8a4c0e" stroke-width="1.4"/>
      <path d="M12 5c2 0 4 2 2 4-2 0-4-2-2-4z" fill="#5b8e42"/>
    </svg>`;
  }
  if (cropId === 'saffron_crocus') {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
      <ellipse cx="9" cy="12" rx="4" ry="7" transform="rotate(-18 9 12)" fill="#7a49b8"/>
      <ellipse cx="15" cy="12" rx="4" ry="7" transform="rotate(18 15 12)" fill="#9662d6"/>
      <path d="M12 13V4" stroke="#ff5722" stroke-width="2.2" stroke-linecap="round"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">
    <ellipse cx="12" cy="13" rx="7.5" ry="6.2" fill="#6cc7ac" stroke="#286d59" stroke-width="1.4"/>
    <path d="M12 7c2 3 2 9 0 12" fill="none" stroke="#2b755f" stroke-width="1.4"/>
    <circle cx="9.5" cy="10.5" r="1.4" fill="#f3fff9"/>
  </svg>`;
}

export class CourtyardUI {
  constructor(callbacks) {
    this.cb = callbacks;
    this.els = {
      goldAmount: document.getElementById('gold-amount'),
      canAmount: document.getElementById('can-amount'),
      canFillBar: document.getElementById('can-fill-bar'),
      canPill: document.getElementById('can-pill'),
      seasonName: document.getElementById('season-name'),
      dayCounter: document.getElementById('day-counter'),
      weatherBadge: document.getElementById('weather-badge'),
      festivalCountdown: document.getElementById('festival-countdown'),
      calendarStrip: document.getElementById('calendar-strip'),
      toolGrid: document.getElementById('tool-grid'),
      seedGrid: document.getElementById('seed-grid'),
      harvestGrid: document.getElementById('harvest-grid'),
      basketTotalValue: document.getElementById('basket-total-value'),
      sellAllBtn: document.getElementById('sell-all-btn'),
      harvestAllBtn: document.getElementById('harvest-all-btn'),
      endDayBtn: document.getElementById('end-day-btn'),
      inspector: document.getElementById('plot-inspector'),
      ledgerBackdrop: document.getElementById('ledger-backdrop'),
      ledgerModal: document.getElementById('ledger-modal'),
    };
    this.bindStaticButtons();
  }

  bindStaticButtons() {
    this.els.canPill.addEventListener('click', () => this.cb.onRefillCan());
    this.els.sellAllBtn.addEventListener('click', () => this.cb.onSellAll());
    this.els.harvestAllBtn.addEventListener('click', () => this.cb.onHarvestAll());
    this.els.endDayBtn.addEventListener('click', () => this.cb.onEndDay());
  }

  renderAll(state) {
    this.renderHeaderAndCalendar(state);
    this.renderTools(state);
    this.renderSeeds(state);
    this.renderHarvestBasket(state);
    this.renderInspector(state);
    this.renderLedgerModal(state);
  }

  renderHeaderAndCalendar(state) {
    const today = state.dayInfo;
    this.els.goldAmount.textContent = `${state.inventory.gold}g`;
    this.els.canAmount.textContent = `${state.garden.canWater}/${MAX_CAN_WATER}`;
    this.els.canFillBar.style.width = `${(state.garden.canWater / MAX_CAN_WATER) * 100}%`;

    this.els.seasonName.textContent = `${state.calendar.seasonName.toUpperCase()} • WK ${state.calendar.week}`;
    this.els.dayCounter.textContent = `DAY ${state.calendar.day} / 14`;

    const weatherIcon = today.weather === 'rain' ? '🌧' : today.weather === 'breeze' ? '🌤' : '☀';
    this.els.weatherBadge.textContent = `${weatherIcon} ${today.label}`;
    this.els.weatherBadge.classList.toggle('rain', today.weather === 'rain');

    const left = state.calendar.daysUntilFestival();
    if (today.isFestival) {
      this.els.festivalCountdown.textContent = `★ ${today.festivalName} (2x!)`;
    } else {
      const targetDay = state.calendar.day <= 7 ? 7 : 14;
      this.els.festivalCountdown.textContent = `★ Day ${targetDay} Festival (${left}d)`;
    }

    const weekDays = state.calendar.getVisibleWeekDays();
    this.els.calendarStrip.innerHTML = weekDays
      .map((d) => {
        const icon = d.weather === 'rain' ? '🌧' : d.weather === 'breeze' ? '⛅' : '☀';
        const classes = ['cal-day'];
        if (d.day < state.calendar.day) classes.push('past');
        if (d.day === state.calendar.day) classes.push('today');
        if (d.isFestival) classes.push('festival');
        return `<div class="${classes.join(' ')}" title="Day ${d.day}: ${d.label}${d.isFestival ? ' • ' + d.festivalName : ''}">
          <span class="cal-day-num">D${d.day}</span>
          <span class="cal-day-icon">${icon}</span>
          ${d.isFestival ? '<span class="cal-day-tag">★ 2x</span>' : ''}
        </div>`;
      })
      .join('');
  }

  renderTools(state) {
    this.els.toolGrid.innerHTML = TOOL_SPECS.map((tool) => {
      const active = state.activeTool === tool.id;
      const waterCls = active && tool.id === 'water' ? 'water-active' : '';
      return `<button type="button" class="tool-btn ${active ? 'active' : ''} ${waterCls}" data-tool="${tool.id}">
        <span class="tool-key">${tool.key}</span>
        <span class="tool-icon">${toolSvg(tool.id)}</span>
        <span class="tool-label">${tool.label}</span>
      </button>`;
    }).join('');

    for (const btn of this.els.toolGrid.querySelectorAll('.tool-btn')) {
      btn.addEventListener('click', () => this.cb.onSelectTool(btn.dataset.tool));
    }
  }

  renderSeeds(state) {
    this.els.seedGrid.innerHTML = CROPS.map((crop) => {
      const count = state.inventory.getSeedCount(crop.id);
      const selected = state.selectedSeedId === crop.id && state.activeTool === 'plant';
      const emptyCls = count === 0 ? 'empty' : '';
      return `<button type="button" class="seed-card ${selected ? 'selected' : ''} ${emptyCls}" data-seed="${crop.id}" title="${crop.description}">
        <div class="seed-top">
          <span class="seed-name">${crop.shortName}</span>
          <span class="seed-days">${crop.growDays}d</span>
        </div>
        <div class="seed-mid">
          ${cropBadgeSvg(crop.id, 18)}
          ${count > 0
            ? `<span class="seed-count">×${count}</span>`
            : `<span class="seed-buy-tag">+${crop.seedCost}g</span>`}
        </div>
        <span class="seed-trait">${crop.traitTag}</span>
      </button>`;
    }).join('');

    for (const card of this.els.seedGrid.querySelectorAll('.seed-card')) {
      card.addEventListener('click', () => this.cb.onSelectSeed(card.dataset.seed));
    }
  }

  renderHarvestBasket(state) {
    const entries = state.inventory.getBasketEntries();
    const total = state.inventory.getBasketTotalValue();
    this.els.basketTotalValue.textContent = `${total}g`;

    const slots = [];
    for (let i = 0; i < 6; i++) {
      const item = entries[i];
      if (item) {
        slots.push(`<button type="button" class="harvest-slot" data-harvest="${item.cropId}" title="Click to sell ${item.name} (+${item.totalValue}g)">
          ${cropBadgeSvg(item.cropId, 20)}
          <div class="harvest-info">
            <span class="harvest-name">${item.name.split(' ')[0]} ×${item.count}</span>
            <span class="harvest-val">+${item.totalValue}g</span>
          </div>
        </button>`);
      } else {
        slots.push('<div class="harvest-slot empty-slot">Basket Slot</div>');
      }
    }
    this.els.harvestGrid.innerHTML = slots.join('');

    for (const btn of this.els.harvestGrid.querySelectorAll('.harvest-slot[data-harvest]')) {
      btn.addEventListener('click', () => this.cb.onSellCrop(btn.dataset.harvest));
    }
  }

  renderInspector(state) {
    const idx = state.hoverPlotIndex ?? state.garden.selectedPlotIndex;
    const plot = state.garden.getPlot(idx);
    if (!plot) return;

    const coordLabel = `Bed ${plot.bedId + 1} • R${plot.row + 1}C${plot.col + 1}`;
    let title = 'Empty Loam Plot';
    let stageLine = 'Ready to Sow or Enrich';
    let note = 'Plant fast Sunradish (2d), Clover Pea (+25% soil), or Moonmelon for the Day 7 Festival!';

    if (plot.cropId) {
      const crop = CROP_MAP[plot.cropId];
      const stage = getCropStage(crop, plot.daysGrown);
      const daysLeft = Math.max(0, crop.growDays - plot.daysGrown);
      const val = evaluateHarvestValue(crop, plot, state.dayInfo);
      title = crop.name;
      stageLine = stage.stage === 3
        ? `Stage 4/4 • Ripe (+${val.gold}g)`
        : `Stage ${stage.stage + 1}/4 • ${stage.label} (${daysLeft}d left)`;
      note = `${crop.traitTag} • ${plot.moisture < 20 ? 'Needs Water to grow overnight!' : 'Watered for overnight growth.'}`;
    }

    this.els.inspector.innerHTML = `
      <div class="inspector-head">
        <span class="inspector-title">${title}</span>
        <span class="inspector-coord">${coordLabel}</span>
      </div>
      <div class="inspector-stage">${stageLine}</div>
      <div class="inspector-note">${note}</div>
      <div class="soil-bar-row">
        <span>Moisture</span>
        <div class="soil-track"><div class="soil-fill-moisture" style="width:${plot.moisture}%"></div></div>
        <strong>${plot.moisture}%</strong>
      </div>
      <div class="soil-bar-row">
        <span>Fertility</span>
        <div class="soil-track"><div class="soil-fill-fertility" style="width:${plot.fertility}%"></div></div>
        <strong>${plot.fertility}%</strong>
      </div>
    `;
  }

  renderLedgerModal(state) {
    if (!state.ledgerSummary) {
      this.els.ledgerBackdrop.classList.add('hidden');
      return;
    }

    const s = state.ledgerSummary;
    const tomorrow = state.calendar.getTomorrow() ?? state.calendar.getToday();
    const tomorrowIcon = tomorrow.weather === 'rain' ? '🌧' : tomorrow.weather === 'breeze' ? '🌤' : '☀';

    const earningsRows = s.earnings.rows.length > 0
      ? s.earnings.rows.map((r) => `<div class="ledger-row">
          <span>${r.name} ×${r.count}${r.bonus ? ` <em style="color:#a44621">(${r.bonus})</em>` : ''}</span>
          <strong>+${r.gold}g</strong>
        </div>`).join('')
      : '<div class="ledger-row"><span>Quiet tending day (no harvests sold yet)</span><strong>0g</strong></div>';

    const marketItems = CROPS.map((crop) => {
      const count = state.inventory.getSeedCount(crop.id);
      const canAfford = state.inventory.gold >= crop.seedCost;
      return `<div class="market-item">
        <div>
          <strong>${crop.shortName}</strong> <span style="color:#6c513d">(${crop.growDays}d • ×${count})</span><br/>
          <span style="font-size:10px;color:#7a593f">${crop.traitTag}</span>
        </div>
        <button type="button" class="market-buy-btn" data-market-buy="${crop.id}" ${canAfford ? '' : 'disabled'}>+${crop.seedCost}g</button>
      </div>`;
    }).join('');

    this.els.ledgerModal.innerHTML = `
      <div class="ledger-header">
        <div>
          <h2 class="ledger-title" id="ledger-title">Day ${s.closedDay} Courtyard Ledger</h2>
          <p class="ledger-subtitle">Soil moisture & fertility carry cleanly into Day ${tomorrow.day} (${tomorrowIcon} ${tomorrow.label})</p>
        </div>
        <div class="stat-pill gold-pill">
          <span class="pill-label">TREASURY</span>
          <strong class="pill-value">${state.inventory.gold}g</strong>
        </div>
      </div>

      <div class="ledger-columns">
        <div class="ledger-box">
          <h3>Harvest & Soil Carry-Over</h3>
          <div class="ledger-list">
            ${earningsRows}
            <hr style="border:none;border-top:1px solid rgba(120,82,48,0.2);margin:4px 0"/>
            <div class="ledger-row"><span>Crops Grown Overnight</span><strong>${s.overnight.grewCount} beds</strong></div>
            <div class="ledger-row"><span>Ripe Ready Tomorrow</span><strong>${s.overnight.ripeCount} beds</strong></div>
            <div class="ledger-row"><span>Soil Moisture Carried</span><strong>${s.overnight.currentMoisture ?? s.overnight.avgMoisture}% → ${s.overnight.avgMoisture}%</strong></div>
            <div class="ledger-row"><span>Rich Fertile Beds (≥75%)</span><strong>${s.overnight.fertileBeds}/16</strong></div>
          </div>
        </div>

        <div class="ledger-box">
          <h3>Courtyard Seed Market (Restock)</h3>
          <div class="market-grid">
            ${marketItems}
            <div class="market-item" style="grid-column:span 2;background:#f7efd9">
              <div>
                <strong>Compost Soil Boost</strong> <span style="color:#6c513d">(+35% Fertility on click)</span>
              </div>
              <span style="font-weight:700;color:#4c7742">${COMPOST_COST}g/use</span>
            </div>
          </div>
        </div>
      </div>

      <div class="ledger-footer">
        <div class="carryover-pill">
          Tomorrow Forecast: ${tomorrowIcon} Day ${tomorrow.day} ${tomorrow.label}${tomorrow.weather === 'rain' ? ' (+58% Free Rain Moisture!)' : ''}
        </div>
        <button type="button" class="action-btn primary-btn" id="start-next-day-btn">
          Begin Day ${tomorrow.day} ${tomorrowIcon} ▸
        </button>
      </div>
    `;

    this.els.ledgerBackdrop.classList.remove('hidden');

    for (const btn of this.els.ledgerModal.querySelectorAll('[data-market-buy]')) {
      btn.addEventListener('click', () => this.cb.onMarketBuy(btn.dataset.marketBuy));
    }
    document.getElementById('start-next-day-btn').addEventListener('click', () => this.cb.onStartNextDay());
  }
}
