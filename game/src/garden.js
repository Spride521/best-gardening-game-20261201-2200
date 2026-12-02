// Sunnypatch Garden — garden rules.
// Every rule that changes the state lives here: planting, watering,
// harvesting, weeding, pests, the shop, the market stall and the dawn
// roll that ends each day. The renderer and the input layer only call in.

import {
  CAN_MAX,
  CROPS,
  CROP_ORDER,
  GOAL_COINS,
  MAX_PESTS,
  PEST_BITE,
  PEST_CHANCE,
  SEASON_DAYS,
  WEATHER,
  WEED_EMPTY_CHANCE,
  WEED_PLANTED_CHANCE,
  WEED_SPREAD_CHANCE,
} from './config.js';
import { neighbours, weatherToday } from './state.js';

export function isMature(plot) {
  return plot.crop !== null && plot.growth >= 100;
}

export function stageOf(plot) {
  if (plot.crop === null) return -1;
  if (plot.growth >= 100) return 4;
  if (plot.growth >= 75) return 3;
  if (plot.growth >= 45) return 2;
  if (plot.growth >= 15) return 1;
  return 0;
}

export function say(state, text) {
  state.message = text;
  state.messageAt = Date.now();
}

// One click on a bed, dispatched by the selected tool. Returns a short
// action tag the sound layer and the toast use: planted, watered, harvested,
// weeded, shooed, empty-can, no-seed, blocked, nothing.
export function clickPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || state.phase !== 'play') return 'nothing';

  // A pest is shooed away by any click on its bed, before the tool acts.
  if (plot.pest) {
    plot.pest = false;
    state.stats.pestsShooed += 1;
    say(state, 'Shooed the aphids away! The plant can breathe again.');
    return 'shooed';
  }

  if (state.tool === 'can') return waterPlot(state, index);
  if (state.tool === 'harvest') return harvestPlot(state, index);
  if (state.tool === 'shovel') return shovelPlot(state, index);
  return plantPlot(state, index, state.tool);
}

export function plantPlot(state, index, cropId) {
  const plot = state.plots[index];
  const crop = CROPS[cropId];
  if (!crop) return 'nothing';
  if (plot.crop !== null) {
    say(state, 'This bed is already planted.');
    return 'blocked';
  }
  if (plot.weed) {
    say(state, 'Pull the weed first — use the shovel.');
    return 'blocked';
  }
  if (state.seeds[cropId] <= 0) {
    say(state, `No ${crop.name} seeds left — buy more at the shop.`);
    return 'no-seed';
  }
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.dryDays = 0;
  state.stats.planted += 1;
  state.fx.push({ kind: 'sprout', plot: index, at: Date.now() });
  say(state, `${crop.name} planted. Keep its soil damp and it will grow.`);
  return 'planted';
}

export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (state.canWater <= 0) {
    say(state, 'The can is empty — click the pond to refill it.');
    return 'empty-can';
  }
  if (plot.moisture >= 3) {
    say(state, 'This soil is already soaked.');
    return 'blocked';
  }
  state.canWater -= 1;
  plot.moisture = Math.min(3, plot.moisture + 1);
  state.stats.watered += 1;
  state.fx.push({ kind: 'drops', plot: index, at: Date.now() });
  if (plot.crop) say(state, `${CROPS[plot.crop].name} watered.`);
  return 'watered';
}

export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!isMature(plot)) {
    if (plot.crop) say(state, `${CROPS[plot.crop].name} is not ripe yet — ${Math.floor(plot.growth)}% grown.`);
    else say(state, 'Nothing to harvest here yet.');
    return 'blocked';
  }
  const crop = CROPS[plot.crop];
  state.harvest[plot.crop] += 1;
  state.stats.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.dryDays = 0;
  // The aphids lived on the plant: they go with it, instead of lingering
  // on the empty bed waiting to be clicked away.
  plot.pest = false;
  state.fx.push({ kind: 'coins', plot: index, at: Date.now(), text: `+1 ${crop.name}` });
  say(state, `Harvested a ${crop.name}! Sell it at the market stall.`);
  return 'harvested';
}

export function shovelPlot(state, index) {
  const plot = state.plots[index];
  if (plot.weed) {
    plot.weed = false;
    state.stats.weedsPulled += 1;
    state.fx.push({ kind: 'puff', plot: index, at: Date.now() });
    say(state, 'Weed pulled. The bed is clear again.');
    return 'weeded';
  }
  if (plot.crop !== null) {
    say(state, 'That plant is still growing — the shovel stays away.');
    return 'blocked';
  }
  say(state, 'Nothing to clear here.');
  return 'blocked';
}

export function refillCan(state) {
  if (state.canWater >= CAN_MAX) {
    say(state, 'The watering can is already full.');
    return 'blocked';
  }
  state.canWater = CAN_MAX;
  say(state, 'Can refilled at the pond. Fresh and ready.');
  return 'refilled';
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (!crop) return 'nothing';
  // No shopping during the night transition: a purchase must not land
  // while the dawn roll is already pending.
  if (state.phase !== 'play' || state.night) return 'nothing';
  if (state.coins < crop.seedCost) {
    say(state, `Not enough coins for ${crop.name} seeds (${crop.seedCost}🪙).`);
    return 'no-coins';
  }
  state.coins -= crop.seedCost;
  state.seeds[cropId] += 1;
  say(state, `Bought 1 ${crop.name} seed for ${crop.seedCost}🪙.`);
  return 'bought';
}

export function sellHarvest(state) {
  // No selling during the night transition: a sale that pushes the wallet
  // over the goal must not be followed by the pending dawn mutating a
  // game that is already won.
  if (state.phase !== 'play' || state.night) return 'nothing';
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    total += state.harvest[id] * CROPS[id].sellPrice;
    count += state.harvest[id];
    state.harvest[id] = 0;
  }
  if (count === 0) {
    say(state, 'The basket is empty — harvest something ripe first.');
    return 'empty';
  }
  state.coins += total;
  state.stats.earned += total;
  say(state, `Sold ${count} crops for ${total}🪙!`);
  if (state.coins >= GOAL_COINS) state.phase = 'won';
  return 'sold';
}

// The dawn roll: growth, drying, withering, weeds and pests. Runs when the
// player ends a day. Returns a short summary for the toast line.
export function endDay(state, rng) {
  const weather = weatherToday(state);
  const w = WEATHER[weather];
  const summary = { grew: 0, withered: 0, weeds: 0, pests: 0, rained: weather === 'rainy', finalSale: 0, finalHarvested: 0 };
  // Weeds that are already there at dawn may spread; weeds that spread
  // onto a bed this dawn wait until the next dawn to spread again, so
  // propagation never depends on the order the beds are visited in.
  const weedyAtDawn = state.plots.map((p) => p.weed);

  for (let i = 0; i < state.plots.length; i++) {
    const plot = state.plots[i];
    // Rain falls before the dawn roll: a rainy dawn soaks the beds first,
    // so a thirsty crop is saved by the rain instead of withering under it.
    if (w.rain > 0) plot.moisture = Math.min(3, plot.moisture + w.rain);
    if (weedyAtDawn[i]) {
      // Weeds choke the bed and creep into a neighbouring empty bed.
      for (const n of neighbours(i)) {
        const near = state.plots[n];
        if (!near.weed && near.crop === null && rng() < WEED_SPREAD_CHANCE) {
          near.weed = true;
          summary.weeds += 1;
        }
      }
    }
    if (plot.pest) {
      plot.growth = Math.max(0, plot.growth - PEST_BITE);
    }
    if (plot.crop !== null) {
      if (plot.moisture > 0) {
        // A weed stops growth but not thirst: a dry, weed-choked bed
        // still counts its dry days.
        if (!plot.weed) {
          const crop = CROPS[plot.crop];
          const rate = plot.moisture >= 2 ? 1 : 0.55;
          plot.growth = Math.min(100, plot.growth + (100 / crop.growDays) * rate);
          if (plot.growth >= 100) summary.grew += 1;
        }
        plot.dryDays = 0;
      } else {
        plot.dryDays += 1;
        if (plot.dryDays >= 2) {
          plot.crop = null;
          plot.growth = 0;
          plot.dryDays = 0;
          // The aphids lived on the plant: they go with it.
          plot.pest = false;
          summary.withered += 1;
        }
      }
    }
    // Soil dries after growth on a dry day; rain already soaked it above.
    if (w.rain === 0) plot.moisture = Math.max(0, plot.moisture - w.dry);
    // New weeds arrive overnight.
    if (!plot.weed) {
      const chance = plot.crop === null ? WEED_EMPTY_CHANCE : WEED_PLANTED_CHANCE;
      if (rng() < chance) {
        plot.weed = true;
        summary.weeds += 1;
      }
    }
  }

  const pestsNow = state.plots.filter((p) => p.pest).length;
  if (pestsNow < MAX_PESTS) {
    const growing = state.plots
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.crop !== null && !p.pest && p.growth < 100);
    if (growing.length > 0 && rng() < PEST_CHANCE) {
      const pick = growing[Math.floor(rng() * growing.length)];
      // The aphids move in now and start nibbling from the next dawn;
      // there is no bite on arrival.
      pick.p.pest = true;
      summary.pests += 1;
    }
  }

  state.canWater = CAN_MAX;
  state.day += 1;
  if (state.day > SEASON_DAYS) {
    // The final dawn's growth can still be sold: harvest every ripe bed
    // and sell the whole basket before the result is decided, so a crop
    // that ripens on the last day and produce already in the basket are
    // never stranded.
    for (let i = 0; i < state.plots.length; i++) {
      const plot = state.plots[i];
      if (isMature(plot)) {
        state.harvest[plot.crop] += 1;
        state.stats.harvested += 1;
        summary.finalHarvested += 1;
        plot.crop = null;
        plot.growth = 0;
        plot.dryDays = 0;
        plot.pest = false;
      }
    }
    for (const id of CROP_ORDER) {
      summary.finalSale += state.harvest[id] * CROPS[id].sellPrice;
      state.harvest[id] = 0;
    }
    if (summary.finalSale > 0) {
      state.coins += summary.finalSale;
      state.stats.earned += summary.finalSale;
    }
    state.phase = state.coins >= GOAL_COINS ? 'won' : 'lost';
  } else {
    checkRelief(state);
  }
  return summary;
}

// A broke gardener is never stuck: with no coins for the cheapest seed,
// no seeds, nothing planted and an empty basket, the neighbours hand over
// one free Sunberry seed so the season can go on.
export function checkRelief(state) {
  if (state.phase !== 'play') return false;
  const cheapest = Math.min(...CROP_ORDER.map((id) => CROPS[id].seedCost));
  const seedsTotal = CROP_ORDER.reduce((n, id) => n + state.seeds[id], 0);
  const planted = state.plots.some((p) => p.crop !== null);
  const basket = CROP_ORDER.reduce((n, id) => n + state.harvest[id], 0);
  if (state.coins < cheapest && seedsTotal === 0 && !planted && basket === 0) {
    state.seeds.sunberry += 1;
    say(state, 'The neighbours took pity — a free Sunberry seed is in your pouch!');
    return true;
  }
  return false;
}
