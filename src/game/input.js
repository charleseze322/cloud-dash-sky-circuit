const LANE_KEYS = new Map([
  ["a", -1], ["arrowleft", -1],
  ["d", 1], ["arrowright", 1],
]);
const JUMP_KEYS = new Set([" ", "arrowup"]);

export class Input {
  constructor({ onLaneChange, onJump }) {
    this.onLaneChange = onLaneChange;
    this.onJump = onJump;
    this.handleKeyDown = this.handleKeyDown.bind(this);
    window.addEventListener("keydown", this.handleKeyDown);
  }

  changeLane(direction) {
    this.onLaneChange(direction);
  }

  jump(source = "touch") {
    this.onJump(source);
  }

  handleKeyDown(event) {
    const key = event.key.toLowerCase();
    if (!LANE_KEYS.has(key) && !JUMP_KEYS.has(key)) return;
    if (event.target instanceof Element && event.target.closest("button, a, input, select, textarea, [contenteditable='true']")) return;
    event.preventDefault();
    if (event.repeat) return;

    const direction = LANE_KEYS.get(key);
    if (direction !== undefined) this.changeLane(direction);
    else this.jump(event.code === "Space" ? "space" : "arrowup");
  }

  dispose() {
    window.removeEventListener("keydown", this.handleKeyDown);
  }
}