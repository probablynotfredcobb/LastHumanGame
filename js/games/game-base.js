// Base class for all ARC-AGI-3 style game environments
class GameBase {
  constructor() {
    this.engine = null;  // set by engine.loadGame()
    this.level = 0;
    this.totalLevels = 1;
    this.name = 'Unnamed';
    this.id = 'base';
  }

  // Initialize a level — override in subclasses
  initLevel(levelIndex) {
    this.level = levelIndex;
    this.engine.clearGrid();
    this.engine.levelActionCount = 0;
  }

  // Handle an action — override in subclasses
  // Return false if the action had no effect (won't count)
  handleAction(action, data) {
    return false;
  }

  // Check if current level is won — override in subclasses
  checkWin() {
    return false;
  }

  // Utility: fill a rectangular region
  fillRect(x, y, w, h, color) {
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.engine.setCell(x + dx, y + dy, color);
      }
    }
  }

  // Utility: draw a border
  drawBorder(x, y, w, h, color) {
    for (let i = 0; i < w; i++) {
      this.engine.setCell(x + i, y, color);
      this.engine.setCell(x + i, y + h - 1, color);
    }
    for (let i = 0; i < h; i++) {
      this.engine.setCell(x, y + i, color);
      this.engine.setCell(x + w - 1, y + i, color);
    }
  }

  // Utility: seeded random number generator for reproducible levels
  seededRandom(seed) {
    let s = seed;
    return () => {
      s = (s * 1664525 + 1013904223) & 0xffffffff;
      return (s >>> 0) / 0xffffffff;
    };
  }
}

export { GameBase };
