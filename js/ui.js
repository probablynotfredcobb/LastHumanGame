// UI Manager — HUD, game selection, level transitions, overlays
import { Engine, PALETTE } from './engine.js';
import { Renderer } from './renderer.js';
import { InputManager } from './input.js';
import { Scoring } from './scoring.js';
import { MazeNav } from './games/maze-nav.js';
import { PatternMatch } from './games/pattern-match.js';
import { ColorFill } from './games/color-fill.js';

class UI {
  constructor() {
    this.engine = new Engine();
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new Renderer(this.canvas);
    this.input = new InputManager(this.engine, this.renderer);
    this.scoring = new Scoring();

    // Available games
    this.games = [
      new MazeNav(),
      new PatternMatch(),
      new ColorFill(),
    ];

    // Set human baselines (approximate ideal action counts per level)
    this.scoring.setBaseline('maze-nav', [15, 25, 30, 35, 50, 55, 65, 90]);
    this.scoring.setBaseline('pattern-match', [9, 16, 20, 30, 36, 36, 49, 64]);
    this.scoring.setBaseline('color-fill', [10, 14, 16, 24, 20, 30, 24, 40]);

    this.currentGameIndex = -1;
    this.state = 'menu'; // menu, playing, level-complete, game-complete, all-complete

    // DOM elements
    this.hudActions = document.getElementById('hud-actions');
    this.hudLevel = document.getElementById('hud-level');
    this.hudScore = document.getElementById('hud-score');
    this.overlay = document.getElementById('overlay');
    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayBody = document.getElementById('overlay-body');
    this.menuEl = document.getElementById('menu');

    // Wire engine callbacks
    this.engine.onFrameUpdate = () => this.render();
    this.engine.onActionCounted = (total, level) => this.updateHUD(total, level);
    this.engine.onLevelComplete = (lvl, actions) => this.showLevelComplete(lvl, actions);
    this.engine.onGameComplete = (totalActions) => this.showGameComplete(totalActions);

    // Listen for advance from level-complete overlay
    this._advanceHandler = (e) => {
      if (this.state === 'level-complete') {
        e.preventDefault();
        this.state = 'playing';
        this.overlay.style.display = 'none';
        // Engine is in levelComplete state — calling advanceLevel directly
        this.engine.advanceLevel();
        this.updateHUD(this.engine.actionCount, this.engine.levelActionCount);
      }
    };
    document.addEventListener('keydown', this._advanceHandler);
    this.overlay.addEventListener('click', this._advanceHandler);

    this.buildMenu();
  }

  buildMenu() {
    this.menuEl.innerHTML = '';

    const title = document.createElement('h1');
    title.textContent = 'THE LAST HUMAN GAME';
    this.menuEl.appendChild(title);

    const sub = document.createElement('p');
    sub.className = 'subtitle';
    sub.textContent = 'No instructions. No rules. No stated goals. Explore. Discover. Solve.';
    this.menuEl.appendChild(sub);

    const tagline = document.createElement('p');
    tagline.className = 'tagline';
    tagline.textContent = 'Inspired by ARC-AGI-3 — the benchmark where humans score 100% and AI scores <1%';
    this.menuEl.appendChild(tagline);

    const gameList = document.createElement('div');
    gameList.className = 'game-list';

    this.games.forEach((game, idx) => {
      const btn = document.createElement('button');
      btn.className = 'game-btn';
      btn.textContent = `Game ${idx + 1}`;

      // Show score if already played
      const score = this.scoring.getGameScore(game.id);
      if (score > 0) {
        const scoreBadge = document.createElement('span');
        scoreBadge.className = 'score-badge';
        scoreBadge.textContent = this.scoring.formatScore(score);
        btn.appendChild(scoreBadge);
      }

      btn.addEventListener('click', () => this.startGame(idx));
      gameList.appendChild(btn);
    });

    this.menuEl.appendChild(gameList);

    // Overall score
    const overall = this.scoring.getOverallScore();
    if (overall > 0) {
      const scoreDiv = document.createElement('div');
      scoreDiv.className = 'overall-score';
      scoreDiv.textContent = `Overall RHAE: ${this.scoring.formatScore(overall)}`;
      this.menuEl.appendChild(scoreDiv);
    }

    // Controls hint (minimal — true to zero-instruction spirit)
    const hint = document.createElement('p');
    hint.className = 'hint';
    hint.textContent = 'Use arrow keys, WASD, space, or click.';
    this.menuEl.appendChild(hint);

    this.menuEl.style.display = 'flex';
    this.overlay.style.display = 'none';
    this.canvas.style.display = 'none';
    document.getElementById('hud').style.display = 'none';
  }

  startGame(index) {
    this.currentGameIndex = index;
    const game = this.games[index];
    this.scoring.results[game.id] = []; // reset scores for this game

    this.menuEl.style.display = 'none';
    this.canvas.style.display = 'block';
    document.getElementById('hud').style.display = 'flex';
    this.overlay.style.display = 'none';
    this.state = 'playing';

    this.renderer.resize();
    this.engine.loadGame(game);
    this.updateHUD(0, 0);
    this.input.enabled = true;
  }

  render() {
    this.renderer.render(this.engine.grid);
  }

  updateHUD(totalActions, levelActions) {
    const game = this.games[this.currentGameIndex];
    if (!game) return;
    this.hudActions.textContent = `Actions: ${levelActions}`;
    this.hudLevel.textContent = `Level ${this.engine.currentLevel + 1} / ${this.engine.totalLevels}`;

    const gameScore = this.scoring.getGameScore(game.id);
    this.hudScore.textContent = gameScore > 0 ? `RHAE: ${this.scoring.formatScore(gameScore)}` : '';
  }

  showLevelComplete(levelIndex, actions) {
    const game = this.games[this.currentGameIndex];
    const score = this.scoring.recordLevel(game.id, levelIndex, actions);

    this.state = 'level-complete';

    this.overlay.style.display = 'flex';
    this.overlayTitle.textContent = 'Level Complete';
    this.overlayBody.innerHTML = `
      <p>Actions used: <strong>${actions}</strong></p>
      <p>Efficiency: <strong>${this.scoring.formatScore(score)}</strong></p>
      <p class="overlay-hint">Press any key to continue</p>
    `;

    this.updateHUD(this.engine.actionCount, actions);
  }

  showGameComplete(totalActions) {
    const game = this.games[this.currentGameIndex];
    const gameScore = this.scoring.getGameScore(game.id);

    this.state = 'game-complete';
    this.input.enabled = false;

    this.overlay.style.display = 'flex';
    this.overlayTitle.textContent = 'Game Complete!';
    this.overlayBody.innerHTML = `
      <p>Total actions: <strong>${totalActions}</strong></p>
      <p>Game RHAE: <strong>${this.scoring.formatScore(gameScore)}</strong></p>
      <p>Overall RHAE: <strong>${this.scoring.formatScore(this.scoring.getOverallScore())}</strong></p>
      <button class="game-btn" id="btn-back-menu">Back to Menu</button>
    `;

    document.getElementById('btn-back-menu').addEventListener('click', () => {
      this.buildMenu();
    });
  }

  showOverlay(title, body) {
    this.overlay.style.display = 'flex';
    this.overlayTitle.textContent = title;
    this.overlayBody.innerHTML = body;
  }

  hideOverlay() {
    this.overlay.style.display = 'none';
  }
}

// Boot
window.addEventListener('DOMContentLoaded', () => {
  new UI();
});

export { UI };
