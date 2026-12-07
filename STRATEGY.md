# Strategy — BTC Ledger: 100% ETH buy-and-hold

## The rule

Buy 100% of total holdings in ETH on ETH's first candle line, then hold
every candle of every asset to the end. No sells, no second trade, no price
math, no indicators. The closing sale at the end of the replay is the exit.

## What the words mean in this competition

- A **candle** is one closed 15-minute line: `{"asset":"ETH","t":<close ms>,
  "open":"…","high":"…","low":"…","close":"…","volume":"0"}`, prices in pBTC
  per whole unit, quoted in BTC. One line per asset per step, in the order
  ETH, SOL, RAY. BTC itself is never sent.
- **hold** means `{"action":"hold"}`: keep the current position, send no order.
- **buy** means `{"action":"buy","pct":N}`: spend N percent of total holdings
  on this asset. A buy decided on a candle fills at the open of that asset's
  next candle and pays a 0.3% fee. This bot's only buy uses `pct` 100 — the
  whole of total holdings, the most the rules allow in one order.
- **sell** means `{"action":"sell","pct":N}`: sell N percent of total holdings'
  worth of this asset, also filling at the next candle's open with a 0.3%
  fee. This bot never sends a sell.
- **pct** is always a whole number from 20 to 100, a percent of total
  holdings (BTC balance plus every position valued at its latest close).

## How the bot decides

The bot keeps one piece of state: the ETH buy's lifecycle.

1. On ETH's first candle line it answers `{"action":"buy","pct":100}` and
   records that line's close time `t` as the pending buy.
2. On ETH's next line, if that line closes at exactly `t + 900000` ms (the
   next 15-minute candle), the buy filled at that candle's open: the bot
   marks itself bought and answers hold on every line after that, forever.
3. If ETH's next line closes later than `t + 900000` ms, the buy was rejected
   (no candle at the next step), so the bot decides the buy again on the line
   in hand, to fill at the open of ETH's following candle.
4. Every other line — SOL, RAY, ETH after the buy filled, any line while a
   buy is pending, an empty line, or a line that is not a JSON object with a
   string asset and a safe-integer `t` — is answered `{"action":"hold"}`.

A buy decided on the last line never fills; that is fine, because the first
buy fills at step 2 in practice and the dataset has no gaps. The bot is
deterministic: no randomness, no clock, no environment reads, no stderr.

## Why this rule — the honest, measured justification

The practice window (kit dataset, 288 steps, 1–4 Dec) was flat for about
2.25 days, then rallied about +8% in the last 18 hours. Every timing rule
tested lost to the 0.3%-per-trade fee after honest walk-forward validation
(first half tune / second half test, and vice versa):

- dip-buy (z-score mean reversion on the candle close): 0.93–1.00
- trend / momentum: 0.96–1.00
- crash-filtered static: worse than plain static on the right tail
- house momentum baseline: 0.6209 on practice (grade-local verified)

Static long exposure is the only family that captures the window's drift:

- 33% each of ETH / SOL / RAY: score **1,054,375,555,056 pBTC** (final
  1,080,864,236,575 pBTC; worst drawdown 24,506 ppm; 3 trades).
- **100% ETH: score 1,068,867,639,025 pBTC (final 1,088,572,647,063 pBTC;
  worst drawdown 18,101 ppm; 1 trade)** — the best honest practice score
  of any candidate tested.

ETH/BTC is the least volatile pair (15-minute log-return σ 0.31%, vs SOL
0.37% and RAY 0.46%), so it carries the drift with the smallest drawdown
penalty. The score multiplies final BTC by (1 − drawdown), so drawdown is
as costly as lost return — and the least-volatile pair at full size wins
both terms at once.

Block-bootstrap stress test (200 synthetic 3-day windows, two seeds, drift
preserved AND drift-neutralised): 100% ETH has the highest mean score and
the highest P(score > 1.08) of all candidates tested (dip-buy, trend,
filtered static, diversified static, concentrated SOL/RAY). A crash-guard
variant was tested and never fired in 400 synthetic windows plus practice —
zero measured out-of-sample gain — so it was excluded. Only changes that
improve out-of-sample are kept.

Leaderboard context, stated honestly: the dev top scores (about
1,429,528,558,583) are fixed step-keyed DP schedules fitted to the known
practice candles. The final window (11–14 Dec) is recorded AFTER entries
close, so no schedule fitted to practice can transfer. This entry competes
on the final window with a rule, not a schedule.

## Risk, stated plainly

This is a directional bet that ETH outperforms BTC over 11–14 Dec. If ETH
falls against BTC, the entry loses. The bet is sized 100% because the
contest pays only the top 3 and the measured right tail is maximised by the
least-volatile pair at full size.
