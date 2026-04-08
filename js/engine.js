// Core Game Engine — 64x64 grid, 16-color palette, turn-based action loop
const GRID_SIZE = 64;
const NUM_COLORS = 16;

// ARC-AGI-3 inspired 16-color palette
const PALETTE = [
  '#0d1117', // 0  black / background
  '#58a6ff', // 1  blue
  '#f85149', // 2  red
  '#3fb950', // 3  green
  '#d29922', // 4  yellow
  '#bc8cff', // 5  purple
  '#ff7b72', // 6  coral / orange
  '#79c0ff', // 7  light blue
  '#8b949e', // 8  gray
  '#f0f6fc', // 9  white
  '#ffa657', // 10 orange
  '#7ee787', // 11 light green
  '#ff9bce', // 12 pink
  '#a5d6ff', // 13 pale blue
  '#ffd8b5', // 14 peach
  '#56d364', // 15 bright green
];

// Action types matching ARC-AGI-3
const Actions = Object.freeze({
  UP:    'ACTION1',
  DOWN:  'ACTION2',
  LEFT:  'ACTION3',
  RIGHT: 'ACTION4',
  ACTIVATE: 'ACTION5',
  CLICK: 'ACTION6',  // requires {x, y} data
});

class Engine {
  constructor() {
    this.grid = this.createEmptyGrid();
    this.currentGame = null;
    this.actionCount = 0;
    this.levelActionCount = 0;
    this.currentLevel = 0;
    this.totalLevels = 0;
    this.won = false;
    this.levelComplete = false;
    this.paused = false;
    this.onFrameUpdate = null;   // callback after each action
    this.onLevelComplete = null; // callback when level won
    this.onGameComplete = null;  // callback when all levels done
    this.onActionCounted = null; // callback to update action display
  }

  createEmptyGrid() {
    const grid = new Uint8Array(GRID_SIZE * GRID_SIZE);
    return grid;
  }

  getCell(x, y) {
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return -1;
    return this.grid[y * GRID_SIZE + x];
  }

  setCell(x, y, color) {
    if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;
    this.grid[y * GRID_SIZE + x] = color % NUM_COLORS;
  }

  clearGrid(color = 0) {
    this.grid.fill(color);
  }

  loadGame(game) {
    this.currentGame = game;
    this.actionCount = 0;
    this.currentLevel = 0;
    this.totalLevels = game.totalLevels;
    this.won = false;
    this.levelComplete = false;
    game.engine = this;
    game.initLevel(0);
    if (this.onFrameUpdate) this.onFrameUpdate();
  }

  submitAction(action, data = null) {
    if (!this.currentGame || this.paused) return;

    if (this.levelComplete) {
      // Any action advances to next level
      this.advanceLevel();
      return;
    }

    const result = this.currentGame.handleAction(action, data);

    if (result !== false) {
      // Action was valid and changed state
      this.actionCount++;
      this.levelActionCount++;
      if (this.onActionCounted) this.onActionCounted(this.actionCount, this.levelActionCount);
    }

    if (this.onFrameUpdate) this.onFrameUpdate();

    // Check win condition
    if (this.currentGame.checkWin()) {
      this.levelComplete = true;
      if (this.onLevelComplete) {
        this.onLevelComplete(this.currentLevel, this.levelActionCount);
      }
    }
  }

  advanceLevel() {
    this.currentLevel++;
    this.levelActionCount = 0;
    this.levelComplete = false;

    if (this.currentLevel >= this.totalLevels) {
      this.won = true;
      if (this.onGameComplete) this.onGameComplete(this.actionCount);
    } else {
      this.currentGame.initLevel(this.currentLevel);
      if (this.onFrameUpdate) this.onFrameUpdate();
    }
  }

  // Get a copy of the current frame
  getFrame() {
    return new Uint8Array(this.grid);
  }
}

export { Engine, GRID_SIZE, NUM_COLORS, PALETTE, Actions };
