/**
 * Deterministic showcase presets that replay real garden simulation steps
 * from Day 1 forward for ?shot=planting | cover | harvest | ledger.
 */

export function applyShowcasePreset(shotName, ctx) {
  const { calendar, garden, inventory } = ctx;

  const advanceMorning = () => {
    const tomorrow = calendar.nextDay();
    garden.advanceOvernight(tomorrow);
    garden.refillCan();
  };

  // Day 1 Morning: plant long-schedule heirloom crops & early cashflow radishes.
  const day1Plant = [
    [0, 'sunradish'],
    [1, 'sunradish'],
    [2, 'moonmelon'],
    [4, 'amber_fig'],
    [5, 'moonmelon'],
    [8, 'amber_fig'],
  ];
  for (const [plotIdx, cropId] of day1Plant) {
    inventory.consumeSeed(cropId);
    garden.plantPlot(plotIdx, cropId, calendar.day);
    garden.waterPlot(plotIdx, true);
  }

  // Advance to Day 2.
  advanceMorning();

  // Day 2 Morning: buy extra seeds and plant mid-schedule rotation crops (Clover Pea, Bluebell Mint, Saffron).
  inventory.gold = 310;
  inventory.buySeed('sunradish', 4);
  inventory.buySeed('clover_pea', 3);
  inventory.buySeed('bluebell_mint', 4);
  inventory.buySeed('amber_fig', 1);
  inventory.buySeed('saffron_crocus', 3);
  inventory.buySeed('moonmelon', 2);

  const day2Plant = [
    [3, 'clover_pea'],
    [6, 'bluebell_mint'],
    [10, 'saffron_crocus'],
    [12, 'saffron_crocus'],
  ];
  for (const [plotIdx, cropId] of day2Plant) {
    inventory.consumeSeed(cropId);
    garden.plantPlot(plotIdx, cropId, calendar.day);
    garden.waterPlot(plotIdx, true);
  }

  // Water all Day 1 plots on Day 2.
  for (const [plotIdx] of day1Plant) {
    garden.waterPlot(plotIdx, true);
  }

  // Advance to Day 3 Morning.
  advanceMorning();

  // On Day 3 Morning, harvest the 2 ripe Day 1 Sunradishes and replant fresh seeds.
  for (const idx of [0, 1]) {
    const res = garden.harvestPlot(idx, calendar.getToday());
    if (res.ok) inventory.addHarvest(res.crop.id, res.gold, res.bonuses);
  }
  inventory.sellAllHarvest();

  // Plant fresh Stage 0 seeds on Day 3 for early-planting showcase contrast!
  garden.plantPlot(0, 'sunradish', calendar.day);
  inventory.consumeSeed('sunradish');
  garden.waterPlot(0, true);

  garden.plantPlot(9, 'sunradish', calendar.day);
  inventory.consumeSeed('sunradish');
  garden.waterPlot(9, true);

  garden.plantPlot(11, 'amber_fig', calendar.day);
  inventory.consumeSeed('amber_fig');
  garden.waterPlot(11, true);

  // Leave plots 1, 7, 13, 14, 15 unplanted on Day 3 (with plot 14 drier) to show soil contrast.
  garden.getPlot(14).moisture = 24;
  garden.getPlot(15).moisture = 28;

  if (shotName === 'planting') {
    garden.waterPlot(5, true);
    garden.selectedPlotIndex = 5;
    return {
      activeTool: 'plant',
      selectedSeedId: 'clover_pea',
      activeToolPlotIndex: 5,
      hoverPlotIndex: 5,
      pouringPulse: 0,
      ledgerSummary: null,
      isDusk: false,
    };
  }

  // Water active crops on Day 3 and advance to Day 4 (Spring Rain!).
  for (const idx of [2, 3, 4, 5, 6, 8, 9, 10, 11, 12]) {
    garden.waterPlot(idx, true);
  }
  advanceMorning(); // Day 4 (Spring Rain automatically waters beds!)

  // Plant additional Day 4 crops so Day 5 displays all 4 growth stages richly.
  garden.plantPlot(1, 'clover_pea', calendar.day);
  inventory.consumeSeed('clover_pea');
  garden.plantPlot(7, 'bluebell_mint', calendar.day);
  inventory.consumeSeed('bluebell_mint');
  garden.plantPlot(13, 'clover_pea', calendar.day);
  inventory.consumeSeed('clover_pea');

  // Advance to Day 5 Morning.
  advanceMorning();

  // On Day 5 Morning:
  // Plots 0, 9 (Sunradish) -> Ripe! Harvest plot 9 into basket, leave plot 0 ripe & glowing!
  // Plot 3 (Clover Pea) -> Ripe! Harvest plot 3? Leave plot 3 ripe & blooming, harvest plot 4 (Amber Fig)?
  // Actually let's harvest plot 9 (Sunradish) and replant Stage 0 Sunradish on plot 14, plus Stage 0 Moonmelon on plot 15!
  const ripeHarvest9 = garden.harvestPlot(9, calendar.getToday());
  if (ripeHarvest9.ok) inventory.addHarvest(ripeHarvest9.crop.id, ripeHarvest9.gold, ripeHarvest9.bonuses);
  const ripeHarvest4 = garden.harvestPlot(4, calendar.getToday());
  if (ripeHarvest4.ok) inventory.addHarvest(ripeHarvest4.crop.id, ripeHarvest4.gold, ripeHarvest4.bonuses);
  const ripeHarvest6 = garden.harvestPlot(6, calendar.getToday());
  if (ripeHarvest6.ok) inventory.addHarvest(ripeHarvest6.crop.id, ripeHarvest6.gold, ripeHarvest6.bonuses);

  // Replant 9, 6, 14, 15 so Day 5 cover shows Stage 0, Stage 1, Stage 2, and Stage 3 simultaneously!
  garden.plantPlot(9, 'sunradish', calendar.day);
  inventory.consumeSeed('sunradish');
  garden.plantPlot(6, 'clover_pea', calendar.day);
  inventory.consumeSeed('clover_pea');
  garden.plantPlot(14, 'saffron_crocus', calendar.day);
  inventory.consumeSeed('saffron_crocus');
  garden.plantPlot(15, 'moonmelon', calendar.day);
  inventory.consumeSeed('moonmelon');

  // Water some beds with the can, leaving can at 7/10 and plot 5 actively being watered!
  garden.waterPlot(0, true);
  garden.waterPlot(2, true);
  garden.waterPlot(5);
  garden.waterPlot(8);
  garden.waterPlot(10);

  if (shotName === 'cover') {
    garden.selectedPlotIndex = 5;
    return {
      activeTool: 'water',
      selectedSeedId: 'sunradish',
      activeToolPlotIndex: 5,
      hoverPlotIndex: 5,
      pouringPulse: 1,
      ledgerSummary: null,
      isDusk: false,
    };
  }

  // Advance through Day 6 into Day 7 Market Festival!
  for (const plot of garden.plots) {
    if (plot.cropId) garden.waterPlot(plot.index, true);
  }
  advanceMorning(); // Day 6
  for (const plot of garden.plots) {
    if (plot.cropId) garden.waterPlot(plot.index, true);
  }
  advanceMorning(); // Day 7 (Mid-Spring Market Festival!)

  // On Day 7 Morning: harvest 1 ripe Moonmelon (Plot 2 -> +190g Festival 2x!) & 1 Amber Fig into basket.
  const festMelon = garden.harvestPlot(2, calendar.getToday());
  if (festMelon.ok) inventory.addHarvest(festMelon.crop.id, festMelon.gold, festMelon.bonuses);
  const festFig = garden.harvestPlot(8, calendar.getToday());
  if (festFig.ok) inventory.addHarvest(festFig.crop.id, festFig.gold, festFig.bonuses);

  if (shotName === 'harvest') {
    garden.selectedPlotIndex = 5;
    return {
      activeTool: 'harvest',
      selectedSeedId: 'moonmelon',
      activeToolPlotIndex: 5,
      hoverPlotIndex: 5,
      pouringPulse: 0,
      ledgerSummary: null,
      isDusk: false,
      showcasePopup: {
        plotIndex: 2,
        text: '+190g Moonmelon',
        subtext: 'Mid-Spring Festival 2x!',
        accent: '#ffe27a',
      },
    };
  }

  // For 'ledger': harvest remaining ripe festival crops, sell basket, and close Day 7 into the End-of-Day Ledger!
  for (const idx of [4, 5, 7, 10, 12, 13]) {
    if (garden.isPlotRipe(idx)) {
      const res = garden.harvestPlot(idx, calendar.getToday());
      if (res.ok) inventory.addHarvest(res.crop.id, res.gold, res.bonuses);
    }
  }
  inventory.sellAllHarvest();

  const earnings = inventory.getTodayEarningsSummary();
  const closedDay = calendar.day;
  const tomorrow = calendar.getTomorrow() ?? calendar.getToday();
  const overnight = garden.previewOvernight(tomorrow);

  return {
    activeTool: 'water',
    selectedSeedId: 'moonmelon',
    activeToolPlotIndex: 5,
    hoverPlotIndex: 5,
    pouringPulse: 0,
    isDusk: true,
    ledgerSummary: {
      closedDay,
      earnings,
      overnight,
    },
  };
}
