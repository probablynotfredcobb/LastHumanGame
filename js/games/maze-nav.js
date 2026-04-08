// Game 1: Maze Navigation — inspired by ls20
// Navigate through mazes with progressive mechanics:
//   L1: Simple maze, find the exit
//   L2: Maze with keys to collect before exit opens
//   L3: Maze with one-way teleporters
//   L4: Maze with moving pushers that shove you
//   L5: Maze with budget (limited actions) + pushers
//   L6: Dark maze — only nearby cells visible
//   L7: All mechanics combined
//   L8: Large complex finale

import { GameBase } from './game-base.js';
import { Actions, GRID_SIZE } from '../engine.js';

// Colors
const C = {
  BG:       0,
  WALL:     8,  // gray
  PLAYER:   1,  // blue
  EXIT:     3,  // green
  EXIT_SHUT:2,  // red (locked exit)
  KEY:      4,  // yellow
  TELEPORT: 5,  // purple
  TELE_DST: 13, // pale blue
  PUSHER:   6,  // coral
  PATH:     0,  // black
  TRAIL:    8,  // gray faint
  BUDGET:   10, // orange
  FOG:      0,  // fog = background
  VISITED:  8,
};

class MazeNav extends GameBase {
  constructor() {
    super();
    this.name = 'Maze Navigation';
    this.id = 'maze-nav';
    this.totalLevels = 8;

    this.px = 0;
    this.py = 0;
    this.exitX = 0;
    this.exitY = 0;
    this.exitOpen = true;
    this.keys = [];
    this.collectedKeys = 0;
    this.teleporters = [];
    this.pushers = [];
    this.budget = -1; // -1 = unlimited
    this.dark = false;
    this.maze = null;
    this.mazeW = 0;
    this.mazeH = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.cellW = 0;
    this.cellH = 0;
    this.won = false;
  }

  initLevel(levelIndex) {
    super.initLevel(levelIndex);
    this.level = levelIndex;
    this.keys = [];
    this.collectedKeys = 0;
    this.teleporters = [];
    this.pushers = [];
    this.budget = -1;
    this.dark = false;
    this.won = false;

    // Scale maze complexity with level
    const sizes = [9, 11, 13, 13, 15, 15, 17, 21];
    this.mazeW = sizes[levelIndex] || 15;
    this.mazeH = sizes[levelIndex] || 15;

    // Calculate cell size to fit in grid
    this.cellW = Math.floor(GRID_SIZE / this.mazeW);
    this.cellH = Math.floor(GRID_SIZE / this.mazeH);
    this.offsetX = Math.floor((GRID_SIZE - this.mazeW * this.cellW) / 2);
    this.offsetY = Math.floor((GRID_SIZE - this.mazeH * this.cellH) / 2);

    const rng = this.seededRandom(levelIndex * 7919 + 42);
    this.maze = this.generateMaze(this.mazeW, this.mazeH, rng);

    // Place player at top-left open cell
    this.px = 1;
    this.py = 1;

    // Place exit at bottom-right area
    this.exitX = this.mazeW - 2;
    this.exitY = this.mazeH - 2;
    // Make sure exit cell is open
    this.maze[this.exitY * this.mazeW + this.exitX] = 0;

    this.exitOpen = true;

    // Level-specific mechanics
    if (levelIndex >= 1) this.addKeys(rng, levelIndex >= 4 ? 3 : 2);
    if (levelIndex >= 2) this.addTeleporters(rng, levelIndex >= 6 ? 3 : 2);
    if (levelIndex >= 3) this.addPushers(rng, levelIndex >= 6 ? 3 : 2);
    if (levelIndex >= 4) this.budget = 80 + levelIndex * 30;
    if (levelIndex >= 5) this.dark = true;

    this.renderMaze();
  }

  generateMaze(w, h, rng) {
    // Iterative DFS maze generation — 1 = wall, 0 = path
    const maze = new Uint8Array(w * h).fill(1);
    const stack = [[1, 1]];
    maze[1 * w + 1] = 0;

    while (stack.length > 0) {
      const [x, y] = stack[stack.length - 1];
      const dirs = [[0,-2],[0,2],[-2,0],[2,0]];
      // Shuffle directions
      for (let i = dirs.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [dirs[i], dirs[j]] = [dirs[j], dirs[i]];
      }
      let carved = false;
      for (const [dx, dy] of dirs) {
        const nx = x + dx, ny = y + dy;
        if (nx > 0 && nx < w - 1 && ny > 0 && ny < h - 1 && maze[ny * w + nx] === 1) {
          maze[(y + dy / 2) * w + (x + dx / 2)] = 0;
          maze[ny * w + nx] = 0;
          stack.push([nx, ny]);
          carved = true;
          break;
        }
      }
      if (!carved) stack.pop();
    }

    return maze;
  }

  addKeys(rng, count) {
    this.exitOpen = false;
    let placed = 0;
    while (placed < count) {
      const x = 1 + Math.floor(rng() * (this.mazeW - 2));
      const y = 1 + Math.floor(rng() * (this.mazeH - 2));
      if (this.maze[y * this.mazeW + x] === 0 &&
          !(x === this.px && y === this.py) &&
          !(x === this.exitX && y === this.exitY) &&
          !this.keys.some(k => k.x === x && k.y === y)) {
        this.keys.push({ x, y, collected: false });
        placed++;
      }
    }
  }

  addTeleporters(rng, count) {
    let placed = 0;
    while (placed < count) {
      const sx = 1 + Math.floor(rng() * (this.mazeW - 2));
      const sy = 1 + Math.floor(rng() * (this.mazeH - 2));
      const dx = 1 + Math.floor(rng() * (this.mazeW - 2));
      const dy = 1 + Math.floor(rng() * (this.mazeH - 2));
      if (this.maze[sy * this.mazeW + sx] === 0 &&
          this.maze[dy * this.mazeW + dx] === 0 &&
          !(sx === dx && sy === dy) &&
          !(sx === this.px && sy === this.py) &&
          !(dx === this.exitX && dy === this.exitY)) {
        this.teleporters.push({ sx, sy, dx, dy });
        placed++;
      }
    }
  }

  addPushers(rng, count) {
    let placed = 0;
    while (placed < count) {
      const x = 1 + Math.floor(rng() * (this.mazeW - 2));
      const y = 1 + Math.floor(rng() * (this.mazeH - 2));
      if (this.maze[y * this.mazeW + x] === 0 &&
          !(x === this.px && y === this.py) &&
          !(x === this.exitX && y === this.exitY)) {
        const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
        const dir = dirs[Math.floor(rng() * 4)];
        this.pushers.push({ x, y, dx: dir[0], dy: dir[1] });
        placed++;
      }
    }
  }

  renderMaze() {
    this.engine.clearGrid();
    const cw = this.cellW, ch = this.cellH;
    const ox = this.offsetX, oy = this.offsetY;

    for (let my = 0; my < this.mazeH; my++) {
      for (let mx = 0; mx < this.mazeW; mx++) {
        const isWall = this.maze[my * this.mazeW + mx] === 1;
        const color = isWall ? C.WALL : C.BG;
        if (isWall) {
          this.fillRect(ox + mx * cw, oy + my * ch, cw, ch, color);
        }
      }
    }

    // Draw keys
    for (const k of this.keys) {
      if (!k.collected) {
        this.fillRect(ox + k.x * cw + 1, oy + k.y * ch + 1, cw - 2, ch - 2, C.KEY);
      }
    }

    // Draw teleporters
    for (const t of this.teleporters) {
      this.fillRect(ox + t.sx * cw, oy + t.sy * ch, cw, ch, C.TELEPORT);
      this.fillRect(ox + t.dx * cw, oy + t.dy * ch, cw, ch, C.TELE_DST);
    }

    // Draw pushers
    for (const p of this.pushers) {
      this.fillRect(ox + p.x * cw, oy + p.y * ch, cw, ch, C.PUSHER);
    }

    // Draw exit
    const exitColor = this.exitOpen ? C.EXIT : C.EXIT_SHUT;
    this.fillRect(ox + this.exitX * cw, oy + this.exitY * ch, cw, ch, exitColor);

    // Draw player
    this.fillRect(ox + this.px * cw + 1, oy + this.py * ch + 1, cw - 2, ch - 2, C.PLAYER);

    // Budget indicator — bar at top
    if (this.budget > 0) {
      const remaining = this.budget - this.engine.levelActionCount;
      const pct = Math.max(0, remaining / this.budget);
      const barW = Math.floor(GRID_SIZE * pct);
      for (let x = 0; x < barW; x++) {
        this.engine.setCell(x, 0, C.BUDGET);
      }
    }

    // Dark mode — fog of war
    if (this.dark) {
      this.applyFog();
    }
  }

  applyFog() {
    const cw = this.cellW, ch = this.cellH;
    const ox = this.offsetX, oy = this.offsetY;
    const viewRange = 3; // cells visible in each direction

    for (let my = 0; my < this.mazeH; my++) {
      for (let mx = 0; mx < this.mazeW; mx++) {
        const dist = Math.abs(mx - this.px) + Math.abs(my - this.py);
        if (dist > viewRange) {
          // Fog it out
          this.fillRect(ox + mx * cw, oy + my * ch, cw, ch, C.FOG);
        }
      }
    }
  }

  handleAction(action, data) {
    if (this.won) return false;

    // Budget check
    if (this.budget > 0 && this.engine.levelActionCount >= this.budget) {
      // Out of budget — reset level
      this.initLevel(this.level);
      return false;
    }

    let dx = 0, dy = 0;
    switch (action) {
      case Actions.UP:    dy = -1; break;
      case Actions.DOWN:  dy = 1; break;
      case Actions.LEFT:  dx = -1; break;
      case Actions.RIGHT: dx = 1; break;
      case Actions.ACTIVATE:
        // Activate does nothing special in maze (reserved for future)
        return false;
      case Actions.CLICK:
        // Click on a cell — move toward it if adjacent
        if (data) {
          const mx = Math.floor((data.x - this.offsetX) / this.cellW);
          const my = Math.floor((data.y - this.offsetY) / this.cellH);
          dx = Math.sign(mx - this.px);
          dy = Math.sign(my - this.py);
          // Only allow cardinal movement
          if (dx !== 0 && dy !== 0) {
            dy = 0; // prefer horizontal
          }
        }
        break;
      default: return false;
    }

    if (dx === 0 && dy === 0) return false;

    const nx = this.px + dx;
    const ny = this.py + dy;

    // Wall check
    if (nx < 0 || nx >= this.mazeW || ny < 0 || ny >= this.mazeH) return false;
    if (this.maze[ny * this.mazeW + nx] === 1) return false;

    // Pusher collision
    for (const p of this.pushers) {
      if (nx === p.x && ny === p.y) return false; // can't walk into pushers
    }

    this.px = nx;
    this.py = ny;

    // Check key pickup
    for (const k of this.keys) {
      if (!k.collected && k.x === this.px && k.y === this.py) {
        k.collected = true;
        this.collectedKeys++;
        if (this.collectedKeys >= this.keys.length) {
          this.exitOpen = true;
        }
      }
    }

    // Check teleporter
    for (const t of this.teleporters) {
      if (t.sx === this.px && t.sy === this.py) {
        this.px = t.dx;
        this.py = t.dy;
        break;
      }
    }

    // Move pushers
    this.movePushers();

    // Check if pusher pushed player
    this.checkPusherCollision();

    this.renderMaze();
    return true;
  }

  movePushers() {
    for (const p of this.pushers) {
      const nx = p.x + p.dx;
      const ny = p.y + p.dy;
      if (nx <= 0 || nx >= this.mazeW - 1 || ny <= 0 || ny >= this.mazeH - 1 ||
          this.maze[ny * this.mazeW + nx] === 1) {
        // Reverse direction
        p.dx = -p.dx;
        p.dy = -p.dy;
      } else {
        p.x = nx;
        p.y = ny;
      }
    }
  }

  checkPusherCollision() {
    for (const p of this.pushers) {
      if (p.x === this.px && p.y === this.py) {
        // Push player in pusher's direction
        const nx = this.px + p.dx;
        const ny = this.py + p.dy;
        if (nx >= 0 && nx < this.mazeW && ny >= 0 && ny < this.mazeH &&
            this.maze[ny * this.mazeW + nx] !== 1) {
          this.px = nx;
          this.py = ny;
        }
      }
    }
  }

  checkWin() {
    return this.exitOpen && this.px === this.exitX && this.py === this.exitY;
  }
}

export { MazeNav };
