// Game 2: Pattern Match — inspired by ft09
// Match a target pattern by toggling/cycling cells.
// No instructions — player must discover:
//   - Clicking a cell cycles its color
//   - The goal is to match the target pattern shown on the right
//   - Progressively: cells affect neighbors, patterns get more complex
//
// Levels:
//   L1: 3x3 target, click to set color (2 colors)
//   L2: 4x4 target, 3 colors
//   L3: 5x5 target, clicking also toggles adjacent cells (cross)
//   L4: 5x5 target, 4 colors, cross-toggle
//   L5: 6x6 target, diagonal-toggle pattern
//   L6: 6x6, clicking cycles a whole row or column
//   L7: 7x7, mixed mechanics
//   L8: 8x8 grand finale

import { GameBase } from './game-base.js';
import { Actions, GRID_SIZE } from '../engine.js';

const COLORS_USED = [0, 1, 2, 3, 4, 5]; // background + 5 colors

class PatternMatch extends GameBase {
  constructor() {
    super();
    this.name = 'Pattern Match';
    this.id = 'pattern-match';
    this.totalLevels = 8;

    this.gridSize = 3;
    this.numColors = 2;
    this.playerGrid = null;
    this.targetGrid = null;
    this.mechanic = 'single'; // single, cross, diagonal, row-col
    this.cellPx = 0;
    this.playerOX = 0;
    this.playerOY = 0;
    this.targetOX = 0;
    this.targetOY = 0;
    this.cursorX = 0;
    this.cursorY = 0;
  }

  initLevel(levelIndex) {
    super.initLevel(levelIndex);

    const configs = [
      { size: 3, colors: 2, mech: 'single' },
      { size: 4, colors: 3, mech: 'single' },
      { size: 5, colors: 2, mech: 'cross' },
      { size: 5, colors: 3, mech: 'cross' },
      { size: 6, colors: 3, mech: 'diagonal' },
      { size: 6, colors: 3, mech: 'row-col' },
      { size: 7, colors: 4, mech: 'cross' },
      { size: 8, colors: 4, mech: 'cross' },
    ];

    const cfg = configs[levelIndex] || configs[configs.length - 1];
    this.gridSize = cfg.size;
    this.numColors = cfg.colors;
    this.mechanic = cfg.mech;

    // Calculate pixel sizes
    this.cellPx = Math.floor(GRID_SIZE / (this.gridSize * 2 + 3));
    this.cellPx = Math.max(2, Math.min(this.cellPx, Math.floor(GRID_SIZE / (this.gridSize + 1))));

    // Make cells at least visible
    const totalW = this.gridSize * this.cellPx;
    const gap = Math.max(4, this.cellPx);

    // Player grid on left, target on right
    this.playerOX = Math.floor(GRID_SIZE / 2 - totalW - gap / 2);
    this.targetOX = Math.floor(GRID_SIZE / 2 + gap / 2);
    this.playerOY = Math.floor((GRID_SIZE - totalW) / 2);
    this.targetOY = this.playerOY;

    // Generate target from a solvable random state
    const rng = this.seededRandom(levelIndex * 3571 + 137);
    this.targetGrid = new Uint8Array(this.gridSize * this.gridSize);
    for (let i = 0; i < this.targetGrid.length; i++) {
      this.targetGrid[i] = Math.floor(rng() * this.numColors);
    }

    // Player starts all zeros
    this.playerGrid = new Uint8Array(this.gridSize * this.gridSize);

    this.cursorX = 0;
    this.cursorY = 0;

    this.renderBoard();
  }

  renderBoard() {
    this.engine.clearGrid();
    const gs = this.gridSize;
    const cp = this.cellPx;

    // Draw divider line
    const midX = Math.floor(GRID_SIZE / 2);
    for (let y = this.playerOY - 1; y < this.playerOY + gs * cp + 1; y++) {
      this.engine.setCell(midX, y, 8);
    }

    // Draw player grid (left)
    for (let gy = 0; gy < gs; gy++) {
      for (let gx = 0; gx < gs; gx++) {
        const val = this.playerGrid[gy * gs + gx];
        const color = COLORS_USED[val + 1]; // offset so 0 = color 1
        this.fillRect(
          this.playerOX + gx * cp,
          this.playerOY + gy * cp,
          cp, cp, color
        );
      }
    }

    // Draw target grid (right)
    for (let gy = 0; gy < gs; gy++) {
      for (let gx = 0; gx < gs; gx++) {
        const val = this.targetGrid[gy * gs + gx];
        const color = COLORS_USED[val + 1];
        this.fillRect(
          this.targetOX + gx * cp,
          this.targetOY + gy * cp,
          cp, cp, color
        );
      }
    }

    // Draw cursor on player grid
    const cx = this.playerOX + this.cursorX * cp;
    const cy = this.playerOY + this.cursorY * cp;
    // Cursor border in white
    this.drawBorder(cx, cy, cp, cp, 9);

    // Draw matching indicator — green dots for cells that match
    for (let gy = 0; gy < gs; gy++) {
      for (let gx = 0; gx < gs; gx++) {
        if (this.playerGrid[gy * gs + gx] === this.targetGrid[gy * gs + gx]) {
          // Small green dot below
          const dotX = this.playerOX + gx * cp + Math.floor(cp / 2);
          const dotY = this.playerOY + gs * cp + 2;
          if (dotY < GRID_SIZE) this.engine.setCell(dotX, dotY, 3);
        }
      }
    }
  }

  cycleCell(gx, gy) {
    if (gx < 0 || gx >= this.gridSize || gy < 0 || gy >= this.gridSize) return;
    const idx = gy * this.gridSize + gx;
    this.playerGrid[idx] = (this.playerGrid[idx] + 1) % this.numColors;
  }

  applyMechanic(gx, gy) {
    this.cycleCell(gx, gy);

    switch (this.mechanic) {
      case 'cross':
        this.cycleCell(gx - 1, gy);
        this.cycleCell(gx + 1, gy);
        this.cycleCell(gx, gy - 1);
        this.cycleCell(gx, gy + 1);
        break;
      case 'diagonal':
        this.cycleCell(gx - 1, gy - 1);
        this.cycleCell(gx + 1, gy - 1);
        this.cycleCell(gx - 1, gy + 1);
        this.cycleCell(gx + 1, gy + 1);
        break;
      case 'row-col':
        for (let i = 0; i < this.gridSize; i++) {
          if (i !== gx) this.cycleCell(i, gy);
          if (i !== gy) this.cycleCell(gx, i);
        }
        break;
      case 'single':
      default:
        // Just the cell itself (already done)
        break;
    }
  }

  handleAction(action, data) {
    switch (action) {
      case Actions.UP:
        if (this.cursorY > 0) { this.cursorY--; this.renderBoard(); return true; }
        return false;
      case Actions.DOWN:
        if (this.cursorY < this.gridSize - 1) { this.cursorY++; this.renderBoard(); return true; }
        return false;
      case Actions.LEFT:
        if (this.cursorX > 0) { this.cursorX--; this.renderBoard(); return true; }
        return false;
      case Actions.RIGHT:
        if (this.cursorX < this.gridSize - 1) { this.cursorX++; this.renderBoard(); return true; }
        return false;
      case Actions.ACTIVATE:
        this.applyMechanic(this.cursorX, this.cursorY);
        this.renderBoard();
        return true;
      case Actions.CLICK:
        if (data) {
          // Check if click is in player grid area
          const gx = Math.floor((data.x - this.playerOX) / this.cellPx);
          const gy = Math.floor((data.y - this.playerOY) / this.cellPx);
          if (gx >= 0 && gx < this.gridSize && gy >= 0 && gy < this.gridSize) {
            this.cursorX = gx;
            this.cursorY = gy;
            this.applyMechanic(gx, gy);
            this.renderBoard();
            return true;
          }
        }
        return false;
      default:
        return false;
    }
  }

  checkWin() {
    for (let i = 0; i < this.playerGrid.length; i++) {
      if (this.playerGrid[i] !== this.targetGrid[i]) return false;
    }
    return true;
  }
}

export { PatternMatch };
