// Sunnypatch Garden — bootstrap and game loop.
// Wires the DOM around the canvas: the shop, the calendar, the tool belt,
// the overlays and the day-end ceremony. The rules live in garden.js, the
// painting in render.js; this file only connects them to the page.

import { CANVAS_H, CANVAS_W, renderGame } from './render.js';
import { attachInput } from './input.js';
import { GardenAudio } from './audio.js';
import { createGame, weatherToday, harvestValue } from './state.js';
import { applyShotPreset } from './shots.js';
import {
  CROPS,
  CROP_ORDER,
  GOAL_COINS,
  CAN_MAX,
  SEASON_DAYS,
  WEATHER,
} from './config.js';
import {
  buySeed,
  clickPlot,
  endDay,
  isMature,
  refillCan,
  sellHarvest,
} from './garden.js';

const $ = (id) => document.getElementById(id);

const MOISTURE_WORDS = ['bone dry', 'damp', 'moist', 'soaked'];

export function startGame() {
  const params = new URLSearchParams(window.location.search);
  const seedParam = params.get('seed');
  // seed=0 is a real seed: only a missing, empty or non-numeric value
  // falls back to an unseeded game. (Number('0') || default used to
  // swallow a deliberate seed of 0.)
  const seed = seedParam !== null && seedParam !== '' && !Number.isNaN(Number(seedParam))
    ? Number(seedParam)
    : undefined;
  const state = createGame(seed);
  const audio = new GardenAudio();
  const canvas = $('garden');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');

  let overlayShown = false;
  let hudTimer = 0;
  let hudDirty = true;
  // The calendar only depends on the day, so it is rebuilt when the day
  // changes instead of every half second.
  let lastCalendarDay = -1;

  // ---- HUD ----

  function renderCalendar() {
    const cal = $('calendar');
    cal.innerHTML = '';
    const today = Math.min(state.day, SEASON_DAYS);
    for (let d = 1; d <= SEASON_DAYS; d++) {
      const cell = document.createElement('div');
      const w = WEATHER[state.forecast[d - 1]];
      cell.className = 'cal-day' + (d === today ? ' today' : '') + (d < today ? ' past' : '');
      cell.innerHTML = `<span class="cal-num">${d}</span><span class="cal-w">${w.icon}</span>`;
      cell.title = `Day ${d}: ${w.label}`;
      cal.appendChild(cell);
    }
  }

  function renderShop() {
    const list = $('shopList');
    list.innerHTML = '';
    for (const id of CROP_ORDER) {
      const crop = CROPS[id];
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.innerHTML = `
        <span class="crop-dot" style="background:${crop.berry}"></span>
        <span class="shop-name">${crop.name}</span>
        <span class="shop-blurb">${crop.blurb}</span>
        <span class="shop-price">${crop.seedCost}🪙 · sells ${crop.sellPrice}🪙</span>
        <button class="buy-btn" data-crop="${id}" ${state.coins < crop.seedCost ? 'disabled' : ''}>
          Buy · ${crop.seedCost}🪙
        </button>
        <span class="pouch-count">in pouch: ${state.seeds[id]}</span>`;
      list.appendChild(card);
    }
    list.querySelectorAll('.buy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.phase !== 'play' || state.night) return;
        audio.ensure();
        const result = buySeed(state, btn.dataset.crop);
        if (result === 'bought') audio.coin();
        else audio.error();
        touch(); // coins and pouch changed
      });
    });
  }

  function renderBasket() {
    const list = $('basketList');
    list.innerHTML = '';
    let any = false;
    for (const id of CROP_ORDER) {
      if (state.harvest[id] <= 0) continue;
      any = true;
      const row = document.createElement('div');
      row.className = 'basket-row';
      row.innerHTML = `<span class="crop-dot" style="background:${CROPS[id].berry}"></span>
        <span>${CROPS[id].name}</span><span class="basket-n">× ${state.harvest[id]}</span>`;
      list.appendChild(row);
    }
    if (!any) list.innerHTML = '<div class="empty-note">Nothing harvested yet.</div>';
    const value = harvestValue(state);
    $('sellValue').textContent = value > 0 ? `worth ${value}🪙` : '';
    $('sellBtn').disabled = value <= 0;
  }

  function touch() {
    hudDirty = true;
    refreshHud();
  }

  // One line of guidance for the first half minute and beyond: what to do
  // next, and when the first crop will be ready.
  function nextStepText() {
    if (state.phase !== 'play') return '';
    const ripe = state.plots.some((p) => isMature(p));
    if (ripe) return 'A crop is RIPE! Pick the glove (6), click it, then sell the basket.';
    if (harvestValue(state) > 0) return 'Sell your basket at the market stall — those coins count toward the goal.';
    const planted = state.plots.find((p) => p.crop !== null);
    if (!planted) return 'Step 1: pick a Sunberry seed (1) and click an empty bed. Then water it with the can (5).';
    const thirsty = state.plots.some((p) => p.crop !== null && p.moisture < 2);
    if (thirsty) {
      const crop = CROPS[planted.crop];
      const daysLeft = Math.max(1, Math.ceil((100 - planted.growth) / (100 / crop.growDays)));
      return `Water your crops with the can (5). Your ${crop.name} is ${Math.floor(planted.growth)}% grown — ripe in about ${daysLeft} day${daysLeft > 1 ? 's' : ''} at full speed.`;
    }
    return 'Your crops are watered — end the day (Space) to grow them overnight.';
  }

  function refreshHud() {
    $('coins').textContent = `${state.coins}🪙`;
    // Past the last day the season is over; the label stays on day 14.
    $('dayLabel').textContent = `Day ${Math.min(state.day, SEASON_DAYS)} / ${SEASON_DAYS}`;
    const w = WEATHER[weatherToday(state)];
    $('weatherNow').textContent = `${w.icon} ${w.label}`;
    const pct = Math.min(100, Math.round((state.coins / GOAL_COINS) * 100));
    $('goalFill').style.width = `${pct}%`;
    $('goalText').textContent = `${state.coins} / ${GOAL_COINS}🪙`;
    $('canFill').style.width = `${(state.canWater / CAN_MAX) * 100}%`;
    $('canLabel').textContent = `${state.canWater} / ${CAN_MAX} water`;
    document.querySelectorAll('.tool-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.tool === state.tool);
    });
    document.querySelectorAll('.tool-btn').forEach((btn) => {
      const tool = btn.dataset.tool;
      if (CROPS[tool]) btn.querySelector('.tool-n').textContent = `× ${state.seeds[tool]}`;
    });
    if (state.day !== lastCalendarDay) {
      renderCalendar();
      lastCalendarDay = state.day;
    }
    if (hudDirty) {
      renderShop();
      renderBasket();
      hudDirty = false;
    }
    $('nextStep').textContent = nextStepText();
    $('toast').textContent = state.message;
    $('toast').classList.toggle('show', Date.now() - state.messageAt < 4500 && state.message !== '');
    if (state.phase === 'won' && !overlayShown) {
      overlayShown = true;
      showEnd(true);
    } else if (state.phase === 'lost' && !overlayShown) {
      overlayShown = true;
      showEnd(false);
    }
  }

  function showEnd(won) {
    // The season is over: the background music stops with it.
    audio.stopMusic();
    const overlay = won ? $('winOverlay') : $('loseOverlay');
    const stats = state.stats;
    $(won ? 'winStats' : 'loseStats').innerHTML =
      `Planted ${stats.planted} · Watered ${stats.watered} · Harvested ${stats.harvested} · ` +
      `Earned ${stats.earned}🪙 · Weeds pulled ${stats.weedsPulled} · Aphids shooed ${stats.pestsShooed}`;
    $(won ? 'winCoins' : 'loseCoins').textContent = won
      ? `You finished with ${state.coins}🪙 on day ${Math.min(state.day, SEASON_DAYS)} — the garden paid off!`
      : `You finished with ${state.coins}🪙 — ${GOAL_COINS}🪙 was the goal. The soil will wait for next spring.`;
    overlay.classList.add('show');
    if (won) audio.win();
    else audio.lose();
  }

  // ---- Actions ----

  function selectTool(tool) {
    state.tool = tool;
    touch(); // selection highlight changed
  }

  function soundFor(result) {
    if (result === 'planted') audio.plant();
    else if (result === 'watered') audio.water();
    else if (result === 'harvested') { audio.harvest(); audio.coin(); }
    else if (result === 'weeded') audio.pop();
    else if (result === 'shooed') audio.shoo();
    else if (result === 'refilled') audio.refill();
    else if (result === 'blocked' || result === 'no-seed' || result === 'empty-can') audio.error();
  }

  function onPlot(index) {
    if (state.phase !== 'play' || state.night) return;
    audio.ensure();
    const result = clickPlot(state, index);
    soundFor(result);
    touch(); // bed, pouch or can changed
  }

  function onPond() {
    if (state.phase !== 'play' || state.night) return;
    audio.ensure();
    const result = refillCan(state);
    soundFor(result);
    touch(); // can level changed
  }

  function onEndDay() {
    if (state.phase !== 'play' || state.night) return;
    audio.ensure();
    state.night = true;
    $('nightOverlay').classList.add('on');
    $('endDayBtn').disabled = true;
    audio.chime();
    window.setTimeout(() => {
      // If the game already ended during the transition, the pending dawn
      // must not touch it: clear the night and leave the won game alone.
      if (state.phase !== 'play') {
        state.night = false;
        $('nightOverlay').classList.remove('on');
        $('endDayBtn').disabled = false;
        return;
      }
      // The dawn draws from the state's own seeded stream, so replaying a
      // seed replays the weeds and pests.
      const summary = endDay(state, state.dawnRng);
      const bits = [];
      if (summary.rained) bits.push('Rain soaked every bed');
      if (summary.grew > 0) bits.push(`${summary.grew} crop${summary.grew > 1 ? 's' : ''} ripened`);
      if (summary.withered > 0) bits.push(`${summary.withered} crop${summary.withered > 1 ? 's' : ''} withered from thirst`);
      if (summary.weeds > 0) bits.push(`${summary.weeds} new weed${summary.weeds > 1 ? 's' : ''} sprouted`);
      if (summary.pests > 0) bits.push('Aphids moved onto a crop!');
      if (summary.finalSale > 0) bits.push(`Final harvest sold for ${summary.finalSale}🪙`);
      if (state.day === SEASON_DAYS) bits.push('Last day — harvest and sell before ending it');
      state.message = bits.length > 0
        ? `Dawn, day ${Math.min(state.day, SEASON_DAYS)}: ${bits.join(' · ')}.`
        : `Dawn, day ${Math.min(state.day, SEASON_DAYS)}.`;
      state.messageAt = Date.now();
      state.night = false;
      $('nightOverlay').classList.remove('on');
      $('endDayBtn').disabled = false;
      touch(); // a new dawn: day, weather and beds changed
    }, 1100);
  }

  // ---- Input ----

  attachInput(canvas, state, {
    onPlot,
    onPond,
    onTool: selectTool,
    onEndDay,
    onMute: () => {
      audio.setMuted(!audio.muted);
      $('muteBtn').textContent = audio.muted ? '🔇 Sound off' : '🔊 Sound on';
    },
    onHover: (index) => {
      const tip = $('tooltip');
      if (index < 0 || state.phase !== 'play') {
        tip.classList.remove('show');
        return;
      }
      const plot = state.plots[index];
      const r = canvas.getBoundingClientRect();
      const wrap = $('gardenWrap').getBoundingClientRect();
      const scaleX = r.width / CANVAS_W;
      const scaleY = r.height / CANVAS_H;
      const col = index % 5;
      const row = Math.floor(index / 5);
      const px = (24 + col * 174) * scaleX + r.left - wrap.left;
      const py = (88 + row * 122) * scaleY + r.top - wrap.top;
      tip.style.left = `${Math.min(px + 12, wrap.width - 210)}px`;
      tip.style.top = `${Math.max(py - 10, 4)}px`;
      let html;
      if (plot.pest) html = `<b>Aphids!</b><br>Click this bed to shoo them away.`;
      else if (plot.crop) {
        const crop = CROPS[plot.crop];
        html = isMature(plot)
          ? `<b>${crop.name} — RIPE!</b><br>Pick it with the harvest glove.`
          : `<b>${crop.name}</b> · ${Math.floor(plot.growth)}% grown<br>Soil: ${MOISTURE_WORDS[plot.moisture]}`;
      } else if (plot.weed) html = `<b>Weed</b><br>Pull it with the shovel, or it spreads.`;
      else html = `<b>Empty bed</b><br>Soil: ${MOISTURE_WORDS[plot.moisture]} · plant a seed!`;
      tip.innerHTML = html;
      tip.classList.add('show');
    },
  });

  document.querySelectorAll('.tool-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      audio.ensure();
      selectTool(btn.dataset.tool);
    });
  });

  $('sellBtn').addEventListener('click', () => {
    if (state.phase !== 'play' || state.night) return;
    audio.ensure();
    const result = sellHarvest(state);
    if (result === 'sold') audio.coin();
    else audio.error();
    touch(); // coins and basket changed
  });

  $('endDayBtn').addEventListener('click', onEndDay);

  $('muteBtn').addEventListener('click', () => {
    audio.ensure();
    audio.setMuted(!audio.muted);
    $('muteBtn').textContent = audio.muted ? '🔇 Sound off' : '🔊 Sound on';
  });

  $('helpBtn').addEventListener('click', () => {
    state.helpOpen = true;
    $('helpOverlay').classList.add('show');
  });
  $('helpClose').addEventListener('click', () => {
    state.helpOpen = false;
    $('helpOverlay').classList.remove('show');
  });

  $('startBtn').addEventListener('click', () => {
    audio.ensure();
    state.phase = 'play';
    $('titleOverlay').classList.remove('show');
    audio.chime();
    touch(); // season started
  });

  document.querySelectorAll('.restart-btn').forEach((btn) => {
    btn.addEventListener('click', () => window.location.reload());
  });

  // ---- Screenshot presets ----

  const shot = params.get('shot');
  if (shot) {
    applyShotPreset(state, shot);
    $('titleOverlay').classList.remove('show');
    state.mouseX = 500;
    state.mouseY = 300;
  } else {
    $('titleOverlay').classList.add('show');
  }

  // ---- Loop ----

  function frame(now) {
    // The title and end cards cover the canvas: no need to repaint the
    // garden behind them sixty times a second.
    const overlayUp = $('titleOverlay').classList.contains('show') || overlayShown;
    if (!overlayUp) renderGame(ctx, state, now / 1000);
    hudTimer += 1;
    if (hudTimer % 30 === 0) refreshHud();
    requestAnimationFrame(frame);
  }

  // A handle for automated play-testing: state, rules and helpers.
  window.__garden = {
    state,
    clickPlot: (i) => { onPlot(i); return state; },
    endDay: onEndDay,
    selectTool,
    buySeed: (id) => buySeed(state, id),
    sellHarvest: () => sellHarvest(state),
    CROPS,
  };

  refreshHud();
  requestAnimationFrame(frame);
}

document.addEventListener('DOMContentLoaded', startGame);
