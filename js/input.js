// Input handling — keyboard (arrows + space) and mouse clicks
import { Actions } from './engine.js';

class InputManager {
  constructor(engine, renderer) {
    this.engine = engine;
    this.renderer = renderer;
    this.enabled = true;

    this._keyHandler = (e) => this.handleKey(e);
    this._clickHandler = (e) => this.handleClick(e);

    document.addEventListener('keydown', this._keyHandler);
    renderer.canvas.addEventListener('click', this._clickHandler);
  }

  handleKey(e) {
    if (!this.enabled || this.engine.levelComplete) return;

    let action = null;
    switch (e.key) {
      case 'ArrowUp':    case 'w': case 'W': action = Actions.UP; break;
      case 'ArrowDown':  case 's': case 'S': action = Actions.DOWN; break;
      case 'ArrowLeft':  case 'a': case 'A': action = Actions.LEFT; break;
      case 'ArrowRight': case 'd': case 'D': action = Actions.RIGHT; break;
      case ' ': case 'Enter': case 'e': case 'E': action = Actions.ACTIVATE; break;
      default: return;
    }

    e.preventDefault();
    this.engine.submitAction(action);
  }

  handleClick(e) {
    if (!this.enabled || this.engine.levelComplete) return;
    const pos = this.renderer.canvasToGrid(e.clientX, e.clientY);
    if (pos) {
      this.engine.submitAction(Actions.CLICK, pos);
    }
  }

  destroy() {
    document.removeEventListener('keydown', this._keyHandler);
    this.renderer.canvas.removeEventListener('click', this._clickHandler);
  }
}

export { InputManager };
