// Keyboard and mouse input manager mapped to 1280x720 logical coordinates.
import { LOGICAL_W, LOGICAL_H } from './teams-data.js';

export function createInputController(canvas, onFirstGesture) {
  const down = new Set(), pressed = new Set(), released = new Set();
  let px = LOGICAL_W * 0.5, py = LOGICAL_H * 0.5, pClick = null, gestured = false, boxes = [];

  const gesture = () => { if (!gestured) { gestured = true; onFirstGesture?.(); } };
  const toLogical = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    return r.width && r.height ? { x: ((cx - r.left) / r.width) * LOGICAL_W, y: ((cy - r.top) / r.height) * LOGICAL_H } : { x: LOGICAL_W * 0.5, y: LOGICAL_H * 0.5 };
  };

  if (typeof window !== 'undefined' && canvas) {
    window.addEventListener('keydown', (e) => {
      gesture();
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (!down.has(e.code)) pressed.add(e.code);
      down.add(e.code);
    }, { passive: false });
    window.addEventListener('keyup', (e) => { if (down.has(e.code)) released.add(e.code); down.delete(e.code); });
    window.addEventListener('blur', () => down.clear());
    canvas.addEventListener('pointermove', (e) => { const p = toLogical(e.clientX, e.clientY); px = p.x; py = p.y; });
    canvas.addEventListener('pointerdown', (e) => { gesture(); const p = toLogical(e.clientX, e.clientY); px = p.x; py = p.y; pClick = { x: p.x, y: p.y, button: e.button }; });
  }

  const isDown = (...cs) => cs.some((c) => down.has(c));
  const wasPressed = (...cs) => cs.some((c) => pressed.has(c));
  const wasReleased = (...cs) => cs.some((c) => released.has(c));

  function getMatchActions() {
    let dx = (isDown('KeyD', 'ArrowRight') ? 1 : 0) - (isDown('KeyA', 'ArrowLeft') ? 1 : 0);
    let dy = (isDown('KeyS', 'ArrowDown') ? 1 : 0) - (isDown('KeyW', 'ArrowUp') ? 1 : 0);
    if (dx && dy) { dx *= Math.SQRT1_2; dy *= Math.SQRT1_2; }
    return {
      dx, dy,
      sprint: isDown('ShiftLeft', 'ShiftRight'),
      passPressed: wasPressed('KeyJ', 'KeyZ'),
      throughPressed: wasPressed('KeyK', 'KeyX'),
      shootHeld: isDown('KeyL', 'KeyC'),
      shootPressed: wasPressed('KeyL', 'KeyC'),
      shootReleased: wasReleased('KeyL', 'KeyC'),
      switchPressed: wasPressed('Space', 'KeyQ'),
      pausePressed: wasPressed('KeyP', 'Escape'),
      speedUpPressed: wasPressed('Equal', 'NumpadAdd', 'KeyF'),
      speedDownPressed: wasPressed('Minus', 'NumpadSubtract'),
      mutePressed: wasPressed('KeyM'),
      skipPressed: wasPressed('Space', 'Enter', 'Escape'),
    };
  }

  function hitTestPoint(x, y) {
    for (let i = boxes.length - 1; i >= 0; i--) {
      const b = boxes[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return b;
    }
    return null;
  }

  return {
    getMatchActions,
    clearHitBoxes: () => { boxes = []; },
    registerHitBox: (id, x, y, w, h, payload = null) => boxes.push({ id, x, y, w, h, payload }),
    findHoveredHitBox: () => hitTestPoint(px, py),
    hitTestPoint,
    consumeClick: () => { const c = pClick; pClick = null; return c; },
    endFrame: () => { pressed.clear(); released.clear(); pClick = null; },
  };
}
