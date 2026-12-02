/**
 * Botanical crop definitions, growth schedules, and harvest valuation rules
 * for Terracotta Courtyard.
 */

export const CROPS = [
  {
    id: 'sunradish',
    name: 'Sunradish',
    shortName: 'Sunradish',
    seedCost: 8,
    sellValue: 18,
    growDays: 2,
    regrowDays: 0,
    fertilityDelta: -10,
    traitTag: 'Fast 2d cash',
    description: 'Crisp crimson root & ruffled leaves. Quick two-day turnover for steady coins.',
    palette: { primary: '#d9483b', secondary: '#f7a189', leaf: '#4e8a42', highlight: '#ffd5c4' },
  },
  {
    id: 'clover_pea',
    name: 'Clover Pea',
    shortName: 'Clover Pea',
    seedCost: 12,
    sellValue: 24,
    growDays: 3,
    regrowDays: 0,
    fertilityDelta: 25,
    traitTag: '+25% Soil',
    description: 'Nitrogen-fixing ivory blossom vine. Restores +25% bed fertility when harvested.',
    palette: { primary: '#f6eed7', secondary: '#7dbb5d', leaf: '#3d7941', highlight: '#fffdf2' },
  },
  {
    id: 'bluebell_mint',
    name: 'Bluebell Mint',
    shortName: 'Blue Mint',
    seedCost: 15,
    sellValue: 30,
    growDays: 3,
    regrowDays: 0,
    fertilityDelta: -10,
    traitTag: 'Rain +50%',
    description: 'Aromatic cobalt bell blooms. Yields +50% value when harvested in rain or drenched loam.',
    palette: { primary: '#3d76c9', secondary: '#80b6f2', leaf: '#387e65', highlight: '#cde6ff' },
  },
  {
    id: 'amber_fig',
    name: 'Amber Fig-Berry',
    shortName: 'Amber Fig',
    seedCost: 28,
    sellValue: 32,
    growDays: 4,
    regrowDays: 2,
    fertilityDelta: -12,
    traitTag: 'Regrows 2d',
    description: 'Golden-amber courtyard shrub. Takes 4 days to bear fruit, then regrows every 2 days.',
    palette: { primary: '#e3962b', secondary: '#f7c85c', leaf: '#4d7c36', highlight: '#fff1ba' },
  },
  {
    id: 'saffron_crocus',
    name: 'Saffron Crocus',
    shortName: 'Saffron',
    seedCost: 32,
    sellValue: 68,
    growDays: 5,
    regrowDays: 0,
    fertilityDelta: -20,
    traitTag: 'Rich Soil +20g',
    description: 'Royal violet petals with scarlet threads. Earns +20g bonus in ≥75% fertile beds.',
    palette: { primary: '#7a49b8', secondary: '#ea592c', leaf: '#42764a', highlight: '#d8b8ff' },
  },
  {
    id: 'moonmelon',
    name: 'Moonmelon',
    shortName: 'Moonmelon',
    seedCost: 45,
    sellValue: 95,
    growDays: 6,
    regrowDays: 0,
    fertilityDelta: -25,
    traitTag: '2x Festival',
    description: 'Heirloom silver-jade vine melon. Commands 2x price at Day 7 & Day 14 Market Festivals!',
    palette: { primary: '#63baa3', secondary: '#d8f3e4', leaf: '#316b58', highlight: '#f3fff8' },
  },
];

export const CROP_MAP = Object.fromEntries(CROPS.map((crop) => [crop.id, crop]));

/**
 * Computes the discrete botanical stage (0..3) and fractional progress for a planted plot.
 */
export function getCropStage(crop, daysGrown) {
  const ratio = Math.max(0, Math.min(1, daysGrown / crop.growDays));
  if (ratio >= 1) return { stage: 3, label: 'Ripe to Harvest', ratio };
  if (ratio >= 0.5) return { stage: 2, label: 'Leafy Budding', ratio };
  if (ratio > 0) return { stage: 1, label: 'Young Sprout', ratio };
  return { stage: 0, label: 'Freshly Sown', ratio };
}

/**
 * Calculates the actual coin payout of harvesting a crop given today's calendar & plot soil.
 */
export function evaluateHarvestValue(crop, plot, dayInfo) {
  let gold = crop.sellValue;
  const bonuses = [];

  if (crop.id === 'bluebell_mint' && (dayInfo.weather === 'rain' || plot.moisture >= 85)) {
    const extra = Math.round(crop.sellValue * 0.5);
    gold += extra;
    bonuses.push('Rain Lush +50%');
  }

  if (crop.id === 'saffron_crocus' && plot.fertility >= 75) {
    gold += 20;
    bonuses.push('Rich Soil +20g');
  }

  if (crop.id === 'moonmelon' && dayInfo.isFestival) {
    gold *= 2;
    bonuses.push('Festival 2x!');
  } else if (dayInfo.isFestival) {
    const festTip = Math.round(gold * 0.15);
    gold += festTip;
    bonuses.push('Market +15%');
  }

  return { gold, bonuses };
}
