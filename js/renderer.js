// Canvas-based renderer for 64x64 grid with 16 colors
import { GRID_SIZE, PALETTE } from './engine.js';

class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cellSize = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.resize();
    this._resizeHandler = () => this.resize();
    window.addEventListener('resize', this._resizeHandler);
  }

  resize() {
    const container = this.canvas.parentElement;
    const maxW = container.clientWidth;
    const maxH = container.clientHeight;
    const size = Math.min(maxW, maxH);

    this.canvas.width = size;
    this.canvas.height = size;
    this.cellSize = size / GRID_SIZE;
    this.offsetX = 0;
    this.offsetY = 0;

    // Disable image smoothing for crisp pixels
    this.ctx.imageSmoothingEnabled = false;
  }

  render(grid) {
    const ctx = this.ctx;
    const cs = this.cellSize;

    // Clear
    ctx.fillStyle = PALETTE[0];
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw cells
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const color = grid[y * GRID_SIZE + x];
        if (color === 0) continue; // skip background
        ctx.fillStyle = PALETTE[color];
        ctx.fillRect(
          this.offsetX + x * cs,
          this.offsetY + y * cs,
          Math.ceil(cs),
          Math.ceil(cs)
        );
      }
    }
  }

  // Convert canvas pixel coords to grid coords
  canvasToGrid(canvasX, canvasY) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const px = (canvasX - rect.left) * scaleX - this.offsetX;
    const py = (canvasY - rect.top) * scaleY - this.offsetY;
    const gx = Math.floor(px / this.cellSize);
    const gy = Math.floor(py / this.cellSize);
    if (gx < 0 || gx >= GRID_SIZE || gy < 0 || gy >= GRID_SIZE) return null;
    return { x: gx, y: gy };
  }

  destroy() {
    window.removeEventListener('resize', this._resizeHandler);
  }
}

export { Renderer };
