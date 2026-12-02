// Keyboard and pointer input. One-shot presses (throw, start, restart, pause) are
// queued as bit flags and taken once by the loop, so a press between two frames is
// never lost and never counted twice. Ramen selection is a number key (1-5) or a
// click/tap on the menu bowls at the bottom of the screen.

export const ACTION_THROW = 1;
export const ACTION_CONFIRM = 2;
export const ACTION_PAUSE = 4;
export const ACTION_RESTART = 8;

const THROW = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);
const RESTART = new Set(['KeyR']);
const RAMEN_KEYS = new Map([
  ['Digit1', 0],
  ['Digit2', 1],
  ['Digit3', 2],
  ['Digit4', 3],
  ['Digit5', 4],
  ['Numpad1', 0],
  ['Numpad2', 1],
  ['Numpad3', 2],
  ['Numpad4', 3],
  ['Numpad5', 4],
]);

export function createInput(target) {
  let actions = 0;
  let selected = 0;
  let selectionChanged = false;
  let pointer = null;

  window.addEventListener('keydown', (event) => {
    if (THROW.has(event.code)) {
      if (!event.repeat) actions |= ACTION_THROW | ACTION_CONFIRM;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else if (RESTART.has(event.code)) {
      if (!event.repeat) actions |= ACTION_RESTART;
    } else if (RAMEN_KEYS.has(event.code)) {
      const next = RAMEN_KEYS.get(event.code);
      if (next !== selected) {
        selected = next;
        selectionChanged = true;
      }
    } else return;
    event.preventDefault();
  });
  target.addEventListener('pointerdown', (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    actions |= ACTION_THROW | ACTION_CONFIRM;
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The last pointer press (canvas CSS pixels), consumed on read. */
    takePointer() {
      const p = pointer;
      pointer = null;
      return p;
    },
    /** The ramen index the player last picked (0-4). */
    selectedRamen() {
      return selected;
    },
    /** True once when the player picks a different ramen; resets on read. */
    takeSelectionChanged() {
      const changed = selectionChanged;
      selectionChanged = false;
      return changed;
    },
    /** Let shot staging and the autopilot pick a ramen directly. */
    setSelectedRamen(index) {
      selected = index;
    },
  };
}
