// RHAE-style action efficiency scoring
// Score = humanBaseline / playerActions, capped at 100%

class Scoring {
  constructor() {
    // Per-game, per-level human baselines (action counts)
    this.baselines = {};
    this.results = {};  // gameId -> [{level, actions, score}]
  }

  setBaseline(gameId, levelBaselines) {
    // levelBaselines: array of action counts, one per level
    this.baselines[gameId] = levelBaselines;
  }

  recordLevel(gameId, levelIndex, actionsTaken) {
    if (!this.results[gameId]) this.results[gameId] = [];
    const baseline = this.baselines[gameId]?.[levelIndex] || actionsTaken;
    const score = Math.min(1, baseline / Math.max(1, actionsTaken));

    this.results[gameId].push({
      level: levelIndex,
      actions: actionsTaken,
      baseline,
      score,
    });

    return score;
  }

  getGameScore(gameId) {
    const levels = this.results[gameId];
    if (!levels || levels.length === 0) return 0;
    const avg = levels.reduce((sum, l) => sum + l.score, 0) / levels.length;
    return avg;
  }

  getOverallScore() {
    const gameIds = Object.keys(this.results);
    if (gameIds.length === 0) return 0;
    const avg = gameIds.reduce((sum, id) => sum + this.getGameScore(id), 0) / gameIds.length;
    return avg;
  }

  formatScore(score) {
    return (score * 100).toFixed(1) + '%';
  }

  getTotalActions(gameId) {
    const levels = this.results[gameId];
    if (!levels) return 0;
    return levels.reduce((sum, l) => sum + l.actions, 0);
  }
}

export { Scoring };
