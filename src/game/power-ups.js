const DURATIONS = {
  magnet: 6,
  overdrive: 4,
};

export class PowerUps {
  constructor() {
    this.reset();
  }

  activate(type) {
    if (type === "shield") {
      this.shield = true;
      return;
    }
    if (Object.hasOwn(DURATIONS, type)) this.remaining[type] = DURATIONS[type];
  }

  update(delta) {
    for (const type of Object.keys(DURATIONS)) {
      this.remaining[type] = Math.max(0, this.remaining[type] - delta);
    }
  }

  has(type) {
    return type === "shield" ? this.shield : (this.remaining[type] ?? 0) > 0;
  }

  consumeShield() {
    if (!this.shield) return false;
    this.shield = false;
    return true;
  }

  progress(type) {
    if (type === "shield") return this.shield ? 1 : 0;
    return (this.remaining[type] ?? 0) / (DURATIONS[type] ?? 1);
  }

  secondsRemaining(type) {
    return this.remaining[type] ?? 0;
  }

  reset() {
    this.shield = false;
    this.remaining = { magnet: 0, overdrive: 0 };
  }
}