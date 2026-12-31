// How often does the app report a tell for a player who has none?
// Every metric is random noise here, so each reported tell is a false alarm.
// Run: npm run false-positives
import { TellDetector } from '../src/analysis/TellDetector.js';
import { mulberry32 } from '../src/analysis/stats.js';

const SESSIONS = 200;
const rng = mulberry32(2026);
const metricNames = [...new Set(new TellDetector()._getTells().map(t => t.metric))];

for (const actions of [40, 100, 200]) {
  let effectSizeOnly = 0;
  let corrected = 0;
  for (let s = 0; s < SESSIONS; s++) {
    const detector = new TellDetector();
    for (let i = 0; i < actions; i++) {
      const action = ['bet', 'check', 'call', 'raise', 'fold'][Math.floor(rng() * 5)];
      const betRatio = action === 'bet' || action === 'raise' ? rng() * 1.5 : -1;
      detector.actionLog.push({
        action, t: i, handId: i, betRatio,
        outcome: rng() < 0.5 ? 'player' : 'bot',
        isLargeBet: betRatio >= 0.7,
        isSmallBet: betRatio >= 0 && betRatio < 0.35,
        metrics: Object.fromEntries(metricNames.map(m => [m, rng()])),
      });
    }
    const { tells } = detector.getReport();
    if (tells.some(t => t.hasData && ['strong', 'moderate'].includes(t.strength))) effectSizeOnly++;
    if (tells.some(t => t.confirmed)) corrected++;
  }
  const pct = n => `${((100 * n) / SESSIONS).toFixed(1)}%`;
  console.log(`${actions} actions: effect size only ${pct(effectSizeOnly)}, with correction ${pct(corrected)}`);
}
