// Game 3: Color Fill — inspired by vc33 (volume/height adjustment)
// Adjust column heights to match a target silhouette.
// No instructions — player must discover:
//   - Columns can be raised or lowered
//   - The goal is to match the target heights shown as an outline
//   - Progressive mechanics: gravity, linked columns, color constraints
//
// Levels:
//   L1: 5 columns, raise/lower to match target (simple)
//   L2: 7 columns, taller targets
//   L3: 8 columns, clicking raises — arrows to select column
//   L4: 8 columns, raising one column lowers its neighbor
//   L5: 10 columns, gravity — columns fall to lowest available
//   L6: 10 columns, two-color columns (must match color AND height)
//   L7: 12 columns, linked pairs move together
//   L8: 14 columns, all mechanics combined

import { GameBase } from './game-base.js';
import { Actions, GRID_SIZE } from '../engine.js';

const C = {
  BG:        0,
  COLUMN:    1,  // blue - player column fill
  COLUMN2:   5,  // purple - second color for dual-color levels
  TARGET:    2,  // red outline
  SELECTED:  4,  // yellow - selected column highlight
  MATCHED:   3,  // green - column matches target
  GROUND:    8,  // gray
  LINK:      10, // orange - linked columns
};

class ColorFill extends GameBase {
  constructor() {
    super();
    this.name = 'Color Fill';
    this.id = 'color-fill';
    this.totalLevels = 8;

    this.numCols = 5;
    this.maxHeight = 10;
    this.heights = [];
    this.targetHeights = [];
    this.colors = [];       // per-column color (for dual-color mode)
    this.targetColors = [];
    this.links = [];        // pairs of linked column indices
    this.selectedCol = 0;
    this.neighborEffect = false;
    this.dualColor = false;
    this.colWidth = 0;
    this.areaOX = 0;
    this.areaOY = 0;
    this.areaH = 0;
  }

  initLevel(levelIndex) {
    super.initLevel(levelIndex);

    const configs = [
      { cols: 5,  maxH: 8,  neighbor: false, dual: false, linked: false },
      { cols: 7,  maxH: 10, neighbor: false, dual: false, linked: false },
      { cols: 8,  maxH: 12, neighbor: false, dual: false, linked: false },
      { cols: 8,  maxH: 12, neighbor: true,  dual: false, linked: false },
      { cols: 10, maxH: 14, neighbor: false, dual: false, linked: false },
      { cols: 10, maxH: 14, neighbor: false, dual: true,  linked: false },
      { cols: 12, maxH: 16, neighbor: false, dual: false, linked: true },
      { cols: 14, maxH: 18, neighbor: true,  dual: false, linked: true },
    ];

    const cfg = configs[levelIndex] || configs[configs.length - 1];
    this.numCols = cfg.cols;
    this.maxHeight = cfg.maxH;
    this.neighborEffect = cfg.neighbor;
    this.dualColor = cfg.dual;
    this.links = [];

    // Layout
    this.colWidth = Math.max(2, Math.floor((GRID_SIZE - 4) / this.numCols));
    this.areaOX = Math.floor((GRID_SIZE - this.numCols * this.colWidth) / 2);
    this.areaH = Math.min(GRID_SIZE - 8, this.maxHeight * 2 + 4);
    this.areaOY = GRID_SIZE - this.areaH - 2;

    const rng = this.seededRandom(levelIndex * 2749 + 331);

    // Generate target heights
    this.targetHeights = [];
    for (let i = 0; i < this.numCols; i++) {
      this.targetHeights.push(1 + Math.floor(rng() * (this.maxHeight - 1)));
    }

    // Start all at 0
    this.heights = new Array(this.numCols).fill(0);

    // Colors
    this.colors = new Array(this.numCols).fill(0);      // 0 = primary
    this.targetColors = new Array(this.numCols).fill(0);
    if (this.dualColor) {
      for (let i = 0; i < this.numCols; i++) {
        this.targetColors[i] = rng() > 0.5 ? 1 : 0;
      }
    }

    // Links
    if (cfg.linked) {
      for (let i = 0; i < this.numCols - 1; i += 3) {
        if (i + 1 < this.numCols) {
          this.links.push([i, i + 1]);
        }
      }
    }

    this.selectedCol = 0;
    this.renderBoard();
  }

  renderBoard() {
    this.engine.clearGrid();

    const cw = this.colWidth;
    const ox = this.areaOX;
    const baseY = GRID_SIZE - 3; // ground line

    // Draw ground
    for (let x = 0; x < GRID_SIZE; x++) {
      this.engine.setCell(x, baseY, C.GROUND);
    }

    // Draw each column
    for (let i = 0; i < this.numCols; i++) {
      const cx = ox + i * cw;
      const h = this.heights[i];
      const th = this.targetHeights[i];
      const isSelected = i === this.selectedCol;
      const isMatched = h === th && (!this.dualColor || this.colors[i] === this.targetColors[i]);

      // Target outline
      const targetTop = baseY - th * 2;
      for (let x = cx; x < cx + cw; x++) {
        this.engine.setCell(x, targetTop, C.TARGET);
        this.engine.setCell(x, baseY, C.GROUND);
      }
      for (let y = targetTop; y <= baseY; y++) {
        this.engine.setCell(cx, y, C.TARGET);
        this.engine.setCell(cx + cw - 1, y, C.TARGET);
      }

      // Fill column to current height
      let fillColor;
      if (isMatched) {
        fillColor = C.MATCHED;
      } else if (this.dualColor && this.colors[i] === 1) {
        fillColor = C.COLUMN2;
      } else {
        fillColor = C.COLUMN;
      }

      const colTop = baseY - h * 2;
      for (let y = colTop + 1; y < baseY; y++) {
        for (let x = cx + 1; x < cx + cw - 1; x++) {
          this.engine.setCell(x, y, fillColor);
        }
      }

      // Selection indicator
      if (isSelected) {
        for (let x = cx; x < cx + cw; x++) {
          this.engine.setCell(x, baseY + 1, C.SELECTED);
        }
      }
    }

    // Draw link indicators
    for (const [a, b] of this.links) {
      const ax = ox + a * cw + Math.floor(cw / 2);
      const bx = ox + b * cw + Math.floor(cw / 2);
      const y = baseY + 2;
      for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) {
        if (y < GRID_SIZE) this.engine.setCell(x, y, C.LINK);
      }
    }
  }

  adjustHeight(colIndex, delta) {
    if (colIndex < 0 || colIndex >= this.numCols) return;
    this.heights[colIndex] = Math.max(0, Math.min(this.maxHeight, this.heights[colIndex] + delta));
  }

  handleAction(action, data) {
    switch (action) {
      case Actions.LEFT:
        if (this.selectedCol > 0) {
          this.selectedCol--;
          this.renderBoard();
          return true;
        }
        return false;

      case Actions.RIGHT:
        if (this.selectedCol < this.numCols - 1) {
          this.selectedCol++;
          this.renderBoard();
          return true;
        }
        return false;

      case Actions.UP: {
        this.adjustHeight(this.selectedCol, 1);
        if (this.neighborEffect) {
          // Raising one lowers neighbors
          if (this.selectedCol > 0) this.adjustHeight(this.selectedCol - 1, -1);
          if (this.selectedCol < this.numCols - 1) this.adjustHeight(this.selectedCol + 1, -1);
        }
        // Linked columns move together
        for (const [a, b] of this.links) {
          if (a === this.selectedCol) this.adjustHeight(b, 1);
          if (b === this.selectedCol) this.adjustHeight(a, 1);
        }
        this.renderBoard();
        return true;
      }

      case Actions.DOWN: {
        this.adjustHeight(this.selectedCol, -1);
        if (this.neighborEffect) {
          if (this.selectedCol > 0) this.adjustHeight(this.selectedCol - 1, 1);
          if (this.selectedCol < this.numCols - 1) this.adjustHeight(this.selectedCol + 1, 1);
        }
        for (const [a, b] of this.links) {
          if (a === this.selectedCol) this.adjustHeight(b, -1);
          if (b === this.selectedCol) this.adjustHeight(a, -1);
        }
        this.renderBoard();
        return true;
      }

      case Actions.ACTIVATE:
        // Toggle color in dual-color mode
        if (this.dualColor) {
          this.colors[this.selectedCol] = 1 - this.colors[this.selectedCol];
          this.renderBoard();
          return true;
        }
        return false;

      case Actions.CLICK:
        if (data) {
          // Determine which column was clicked
          const col = Math.floor((data.x - this.areaOX) / this.colWidth);
          if (col >= 0 && col < this.numCols) {
            this.selectedCol = col;
            // Click above midpoint = raise, below = lower
            const baseY = GRID_SIZE - 3;
            const mid = baseY - this.maxHeight;
            if (data.y < mid) {
              this.adjustHeight(col, 1);
            } else {
              this.adjustHeight(col, 1); // clicking always raises for discoverability
            }
            if (this.neighborEffect) {
              if (col > 0) this.adjustHeight(col - 1, -1);
              if (col < this.numCols - 1) this.adjustHeight(col + 1, -1);
            }
            for (const [a, b] of this.links) {
              if (a === col) this.adjustHeight(b, 1);
              if (b === col) this.adjustHeight(a, 1);
            }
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
    for (let i = 0; i < this.numCols; i++) {
      if (this.heights[i] !== this.targetHeights[i]) return false;
      if (this.dualColor && this.colors[i] !== this.targetColors[i]) return false;
    }
    return true;
  }
}

export { ColorFill };
