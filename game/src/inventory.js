/**
 * Seed satchel, harvest basket, gold ledger, and market transactions.
 */

import { CROP_MAP, CROPS } from './crops.js';

export const COMPOST_COST = 14;

export class CourtyardInventory {
  constructor() {
    this.gold = 92;
    this.seeds = {
      sunradish: 4,
      clover_pea: 3,
      bluebell_mint: 2,
      amber_fig: 2,
      saffron_crocus: 1,
      moonmelon: 1,
    };
    this.harvestBasket = {};
    this.todayLedger = [];
    this.totalEarned = 0;
  }

  getSeedCount(cropId) {
    return this.seeds[cropId] ?? 0;
  }

  consumeSeed(cropId) {
    const count = this.getSeedCount(cropId);
    if (count <= 0) return false;
    this.seeds[cropId] = count - 1;
    return true;
  }

  buySeed(cropId, quantity = 1) {
    const crop = CROP_MAP[cropId];
    if (!crop) return { ok: false, reason: 'unknown' };
    const totalCost = crop.seedCost * quantity;
    if (this.gold < totalCost) return { ok: false, reason: 'gold' };
    this.gold -= totalCost;
    this.seeds[cropId] = (this.seeds[cropId] ?? 0) + quantity;
    return { ok: true, crop, spent: totalCost };
  }

  addHarvest(cropId, unitGold, bonuses = []) {
    const crop = CROP_MAP[cropId];
    if (!crop) return;
    if (!this.harvestBasket[cropId]) {
      this.harvestBasket[cropId] = {
        cropId,
        name: crop.name,
        count: 0,
        totalValue: 0,
      };
    }
    this.harvestBasket[cropId].count += 1;
    this.harvestBasket[cropId].totalValue += unitGold;
    this.todayLedger.push({
      cropId,
      name: crop.name,
      gold: unitGold,
      bonuses,
    });
  }

  getBasketEntries() {
    return CROPS.map((crop) => this.harvestBasket[crop.id]).filter(
      (entry) => entry && entry.count > 0
    );
  }

  getBasketTotalValue() {
    return this.getBasketEntries().reduce((sum, entry) => sum + entry.totalValue, 0);
  }

  sellSingleCrop(cropId) {
    const entry = this.harvestBasket[cropId];
    if (!entry || entry.count <= 0) return 0;
    const gold = entry.totalValue;
    this.gold += gold;
    this.totalEarned += gold;
    delete this.harvestBasket[cropId];
    return gold;
  }

  sellAllHarvest() {
    const total = this.getBasketTotalValue();
    if (total <= 0) return { gold: 0, items: 0 };
    const items = this.getBasketEntries().reduce((sum, entry) => sum + entry.count, 0);
    this.gold += total;
    this.totalEarned += total;
    this.harvestBasket = {};
    return { gold: total, items };
  }

  getTodayEarningsSummary() {
    const grouped = {};
    let total = 0;
    for (const row of this.todayLedger) {
      if (!grouped[row.cropId]) {
        grouped[row.cropId] = { name: row.name, count: 0, gold: 0, bonus: row.bonuses[0] ?? '' };
      }
      grouped[row.cropId].count += 1;
      grouped[row.cropId].gold += row.gold;
      if (row.bonuses.length > 0 && !grouped[row.cropId].bonus) {
        grouped[row.cropId].bonus = row.bonuses[0];
      }
      total += row.gold;
    }
    return { rows: Object.values(grouped), total };
  }

  resetDailyLedger() {
    this.todayLedger = [];
  }
}
