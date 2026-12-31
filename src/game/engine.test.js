import { describe, expect, it } from 'vitest';
import { mulberry32 } from '../analysis/stats.js';
import { estimateEquity, PokerGame } from './engine.js';

const total = g => g.playerStack + g.botStack;

/** Random player against the bot. Throws if a hand never ends. */
function playHand(g, rng) {
  g.startHand();
  for (let step = 0; !g.winner; step++) {
    if (step > 200) throw new Error(`Hand ${g.handNumber} never ended`);
    if (g.toAct === 'bot') { g.botAction(); continue; }
    const actions = g.getAvailableActions('player');
    const ok = g.playerAction(actions[Math.floor(rng() * actions.length)], 1 + Math.floor(rng() * 400));
    if (!ok) throw new Error('A listed action was refused');
    if (g.playerStack < 0 || g.botStack < 0) throw new Error('Negative stack');
  }
}

describe('PokerGame', () => {
  it('always finishes and never creates or loses a chip (5,000 random hands)', () => {
    const rng = mulberry32(42);
    let hands = 0;
    while (hands < 5000) {
      // Uneven, odd-sized stacks reach the awkward all-in and split cases.
      const stacks = { player: 5 + Math.floor(rng() * 400), bot: 5 + Math.floor(rng() * 400) };
      const g = new PokerGame({ startingStacks: stacks, rng, simulations: 4 });
      const chips = total(g);
      while (g.playerStack > 0 && g.botStack > 0 && hands < 5000) {
        playHand(g, rng);
        hands++;
        expect(total(g)).toBe(chips);
        expect(Math.min(g.playerStack, g.botStack)).toBeGreaterThanOrEqual(0);
      }
    }
  }, 60_000);

  it('returns the uncalled part of a bet when a short stack calls all-in', () => {
    const g = new PokerGame({ startingStacks: { player: 1000, bot: 50 }, simulations: 1 });
    g.startHand();
    g.toAct = 'player';
    g.playerAction('raise', 500);
    g._takeAction('bot', 'call', 0);
    expect(g.street).toBe('showdown');
    expect(g.community).toHaveLength(5);
    expect(g.pot).toBe(100);
    expect(total(g)).toBe(1050);
  });

  it('lets a player post a blind they cannot fully cover', () => {
    const g = new PokerGame({ startingStacks: { player: 1000, bot: 7 }, simulations: 1 });
    g.startHand();
    expect(g.botStack).toBeGreaterThanOrEqual(0);
    while (!g.winner) g.toAct === 'bot' ? g.botAction() : g.playerAction('call');
    expect(total(g)).toBe(1007);
  });

  it('refuses illegal actions and amounts', () => {
    const g = new PokerGame({ simulations: 1 });
    g.startHand();
    g.toAct = 'player';
    for (const bad of [NaN, -50, 0, 0.5, Infinity]) expect(g.playerAction('raise', bad)).toBe(false);
    expect(g.playerAction('bet', 50)).toBe(false);
    expect(total(g) + g.pot).toBe(2000);
  });
});

describe('estimateEquity', () => {
  it('puts pocket aces near 85% and 7-2 offsuit near 35% preflop', () => {
    const rng = mulberry32(3);
    expect(estimateEquity(['Ah', 'As'], [], 3000, rng)).toBeCloseTo(0.852, 1);
    expect(estimateEquity(['7h', '2s'], [], 3000, rng)).toBeCloseTo(0.346, 1);
  });
  it('is certain with a royal flush', () => {
    expect(estimateEquity(['Ah', 'Kh'], ['Qh', 'Jh', 'Th'], 100)).toBe(1);
  });
});
