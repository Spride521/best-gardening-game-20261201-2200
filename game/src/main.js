// Sunnypatch Garden — bootstrap and game loop.
// Wires the DOM around the canvas: the shop, the calendar, the tool belt,
// the overlays and the day-end ceremony. The rules live in garden.js, the
// painting in render.js; this file only connects them to the page.

import { CANVAS_H, CANVAS_W, renderGame } from './render.js';
import { attachInput } from './input.js';
import { GardenAudio } from './audio.js';
import { createGame, mulberry32, weatherToday, harvestValue } from './state.js';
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
  const seed = seedParam !== null ? Number(seedParam) || 20261203 : undefined;
  const state = createGame(seed);
  const audio = new GardenAudio();
  const canvas = $('garden');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');

  let overlayShown = false;
  let hudTimer = 0;
  let hudDirty = true;

  // ---- HUD ----

  function renderCalendar() {
    const cal = $('calendar');
    cal.innerHTML = '';
    for (let d = 1; d <= SEASON_DAYS; d++) {
      const cell = document.createElement('div');
      const w = WEATHER[state.forecast[d - 1]];
      cell.className = 'cal-day' + (d === state.day ? ' today' : '') + (d < state.day ? ' past' : '');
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

  function refreshHud() {
    $('coins').textContent = `${state.coins}🪙`;
    $('dayLabel').textContent = `Day ${state.day} / ${SEASON_DAYS}`;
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
    renderCalendar();
    if (hudDirty) {
      renderShop();
      renderBasket();
      hudDirty = false;
    }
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
      const rng = mulberry32((Date.now() % 2147483647) >>> 0);
      const summary = endDay(state, rng);
      const bits = [];
      if (summary.rained) bits.push('Rain soaked every bed');
      if (summary.grew > 0) bits.push(`${summary.grew} crop${summary.grew > 1 ? 's' : ''} ripened`);
      if (summary.withered > 0) bits.push(`${summary.withered} crop${summary.withered > 1 ? 's' : ''} withered from thirst`);
      if (summary.weeds > 0) bits.push(`${summary.weeds} new weed${summary.weeds > 1 ? 's' : ''} sprouted`);
      if (summary.pests > 0) bits.push('Aphids moved onto a crop!');
      state.message = bits.length > 0
        ? `Dawn, day ${state.day}: ${bits.join(' · ')}.`
        : `Dawn, day ${state.day}.`;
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

  $('helpBtn').addEventListener('click', () => $('helpOverlay').classList.add('show'));
  $('helpClose').addEventListener('click', () => $('helpOverlay').classList.remove('show'));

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
    renderGame(ctx, state, now / 1000);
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
