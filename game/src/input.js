// Sunnypatch Garden — mouse and keyboard input.
// Pointer math lives here so the canvas never has to know about the DOM:
// a click becomes a bed index or the pond, a key becomes a tool.

import { CANVAS_H, CANVAS_W, plotRect, pointInPond, pointToPlot } from './render.js';
import { COLS, ROWS } from './config.js';

export const TOOL_KEYS = {
  Digit1: 'sunberry',
  Digit2: 'starcarrot',
  Digit3: 'moonmelon',
  Digit4: 'cloudpumpkin',
  Digit5: 'can',
  KeyW: 'can',
  Digit6: 'harvest',
  KeyH: 'harvest',
  Digit7: 'shovel',
  KeyX: 'shovel',
};

function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

// Attach the garden's pointer and keyboard handling. `hooks` is the set of
// callbacks the game wires up: onPlot(index), onPond(), onTool(tool),
// onEndDay(), onHover(index).
export function attachInput(canvas, state, hooks) {
  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(canvas, event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    state.hoverPlot = pointToPlot(p.x, p.y);
    hooks.onHover(state.hoverPlot);
  });

  canvas.addEventListener('pointerleave', () => {
    state.hoverPlot = -1;
    hooks.onHover(-1);
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(canvas, event);
    state.mouseX = p.x;
    state.mouseY = p.y;
    if (pointInPond(p.x, p.y)) {
      hooks.onPond();
      return;
    }
    const index = pointToPlot(p.x, p.y);
    if (index >= 0) hooks.onPlot(index);
  });

  window.addEventListener('keydown', (event) => {
    if (state.phase !== 'play') return;
    if (event.code === 'KeyM') {
      hooks.onMute();
      return;
    }
    // The help overlay covers the garden: no game key reaches the beds
    // while it is open, so Space can never end a day from behind the
    // help card.
    if (state.helpOpen) return;
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault();
      hooks.onEndDay();
      return;
    }
    const tool = TOOL_KEYS[event.code];
    if (tool) hooks.onTool(tool);
  });

  return { plotRect, COLS, ROWS };
}
