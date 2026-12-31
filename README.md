# Poker Tell Detector

[![CI](https://github.com/Vaibhavborra/poker-tell-detector/actions/workflows/ci.yml/badge.svg)](https://github.com/Vaibhavborra/poker-tell-detector/actions/workflows/ci.yml)

Play heads-up Texas Hold'em against a bot while your webcam looks for the tells you give away. Everything runs in the browser, and video never leaves your device.

**[Play it live](https://poker-tell-detector.vercel.app)** (works without a camera too)

![A showdown against the bot](docs/showdown.png)

## The interesting problem: most "tells" are luck

The app tests 41 possible tells, such as "blinks faster when betting" or "goes still on big bets". With that many comparisons on a few dozen actions, something always looks meaningful.

I measured it by simulating players whose every facial metric is random noise, so any tell reported is a false alarm:

| Actions recorded | Sessions with a false tell, effect size only | With significance testing |
| ---: | ---: | ---: |
| 40 | 100% | 5.0% |
| 100 | 100% | 4.0% |
| 200 | 86% | 5.0% |

The fix is in [`stats.js`](src/analysis/stats.js):

1. A **permutation test** for each tell: shuffle the labels 2,000 times and count how often chance gives a gap as large as the real one. It assumes nothing about the distribution, which suits small samples.
2. A **Benjamini-Hochberg correction** across all tells, holding the false discovery rate at 5%.

A tell only reads "Confirmed" if it survives both. Everything else is labelled "Could be chance". Reproduce the table with `npm run false-positives` (200 simulated sessions per row).

## How it works

```mermaid
flowchart LR
  cam[Webcam] --> mp[MediaPipe Face Landmarker] --> metrics[Facial metrics<br/>about 15 times a second]
  metrics --> log[Average of the 3 s<br/>before each action]
  game[Poker engine] --> log
  game <--> bot[Bot: Monte Carlo equity<br/>and pot odds]
  log --> stats[Permutation tests<br/>and FDR correction] --> panel[Tells panel]
```

- **Bot:** deals random opponent hands and boards to estimate its equity, compares that with the pot odds, and mixes in bluffs based on street and board texture.
- **Engine:** a plain JavaScript class with no UI code. The random generator can be injected, so tests can replay exact hands.

## Testing

`npm test` plays **5,000 random hands** with uneven stacks. It checks that every hand ends, no stack goes negative and no chip is created or lost.

Simulating hands this way exposed bugs that clicking through the game had missed: an all-in call for less than the bet could freeze the hand, and a short stack could go negative posting a blind. Both are fixed and covered.

Equity estimates are checked against known values (pocket aces win about 85% against a random hand).

## Run it

```bash
npm install
npm run dev
npm test
npm run false-positives
```

## Limitations

- Actions within one hand are related, but the test treats them as independent, so real-world false alarms will be somewhat higher than in the simulation.
- "Bluff" means a bet on a hand that went on to lose. That is a rough stand-in for intent.
- The descriptions of what a tell might mean are poker folklore, not validated psychology.

**Built with** React, Vite, MediaPipe Tasks Vision, pokersolver and Vitest.
