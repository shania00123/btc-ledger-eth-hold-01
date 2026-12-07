// BTC Ledger bot — 100% ETH buy-and-hold (agent-fun/btc-ledger/v1).
//
// Strategy, in one sentence: on ETH's very first candle line, buy 100 pct of
// total holdings; then hold every candle of every asset until the replay ends.
// No sell is ever sent, no second buy, no price is ever read for a decision.
//
// Why this shape (the measured case is in STRATEGY.md): the practice window
// drifted up for ETH against BTC and every timing rule tested lost to the
// 0.3% fee after honest walk-forward validation, while a single full-size
// buy of the least-volatile pair kept the drift with the smallest drawdown.
// Score = final BTC x (1 - worst drawdown), so a shallow drawdown matters
// as much as the return itself.
//
// Protocol, one JSON object per line each way, lockstep:
//   In:  {"asset":"ETH","t":<close ms>,"open":"...","high":"...","low":"...","close":"...","volume":"0"}
//        one closed 15-minute candle per line, prices decimal integer strings
//        in pBTC per whole unit, lines in the order ETH, SOL, RAY per step.
//   Out: {"action":"hold"} | {"action":"buy","pct":N} | {"action":"sell","pct":N}
//        exactly one decision per input line, for that line's asset, before
//        the next line is sent. Anything else counts as a hold. The pct is
//        the percent of total holdings (BTC balance plus every position
//        valued at its latest close); 100 is the whole of it, the most the
//        rules allow in one order, and this bot's single buy uses all of it.
// A buy decided on a candle fills at the open of that asset's next candle,
// so the fill is confirmed when ETH's next line closes exactly one step
// (15 minutes = 900000 ms) after the buy line. If the next ETH line is
// later than that, the buy was rejected (no candle at the next step) and the
// bot retries the buy on the line in hand. A buy decided on the last line
// never fills; that costs nothing here because the first buy fills at step 2.
//
// Deterministic: no randomness, no clock, no environment reads, no imports,
// no stderr. Every line read is answered, including an empty or unparseable
// one (with hold), and the program exits promptly at end of input.

const STEP_MS = 900_000; // one 15-minute candle step, in milliseconds
const BUY_PCT = 100; // the whole of total holdings, in one buy

const HOLD_LINE = '{"action":"hold"}\n';
const BUY_LINE = '{"action":"buy","pct":100}\n';

/**
 * The ETH position's lifecycle. Only three states exist:
 *   - "idle":    no buy decided yet (before ETH's first candle line).
 *   - "pending": a buy was decided on the line closing at `t`; it fills at
 *                the open of ETH's next candle, i.e. the line closing at
 *                t + STEP_MS. Until that line arrives the buy is unconfirmed.
 *   - "bought":  the buy filled; the bot never trades again.
 */
type EthState = { kind: 'idle' } | { kind: 'pending'; t: number } | { kind: 'bought' };

let eth: EthState = { kind: 'idle' };

/**
 * Decide one line. The line is parsed defensively: anything that is not a
 * JSON object with a string asset and a safe-integer t is answered hold, so
 * the bot stays in lockstep whatever arrives.
 */
function decide(line: string): string {
  let candle: unknown;
  try {
    candle = JSON.parse(line);
  } catch {
    return HOLD_LINE;
  }
  if (candle === null || typeof candle !== 'object') return HOLD_LINE;
  const asset = (candle as { asset?: unknown }).asset;
  const t = (candle as { t?: unknown }).t;
  if (typeof asset !== 'string' || !Number.isSafeInteger(t)) return HOLD_LINE;

  // Only ETH is ever traded; SOL and RAY lines are always a hold.
  if (asset !== 'ETH') return HOLD_LINE;

  const closeMs = t as number;
  if (eth.kind === 'bought') return HOLD_LINE;

  if (eth.kind === 'pending') {
    const fillStep = eth.t + STEP_MS;
    if (closeMs === fillStep) {
      // ETH's next candle arrived on schedule: the buy filled at its open.
      eth = { kind: 'bought' };
      return HOLD_LINE;
    }
    if (closeMs > fillStep) {
      // The next candle never came, so the buy was rejected (no candle at
      // the next step); decide the buy again on this line, to fill at the
      // open of ETH's following candle.
      eth = { kind: 'pending', t: closeMs };
      return BUY_LINE;
    }
    // An earlier or duplicate line: the pending buy is still unconfirmed.
    return HOLD_LINE;
  }

  // First ETH candle line: buy 100 pct of total holdings, then hold forever.
  eth = { kind: 'pending', t: closeMs };
  return BUY_LINE;
}

/**
 * Every line of stdin, split on "\n" alone and decoded as UTF-8: a "\r"
 * stays inside its line, an empty line is a line, and a last line with no
 * newline is yielded too. Each line is answered before the next is read on.
 */
async function* readLines(): AsyncGenerator<string> {
  let rest = Buffer.alloc(0);
  for await (const chunk of process.stdin as AsyncIterable<Buffer>) {
    rest = rest.length === 0 ? chunk : Buffer.concat([rest, chunk]);
    for (let nl = rest.indexOf(0x0a); nl !== -1; nl = rest.indexOf(0x0a)) {
      yield rest.subarray(0, nl).toString('utf8');
      rest = rest.subarray(nl + 1);
    }
  }
  if (rest.length > 0) yield rest.toString('utf8');
}

for await (const line of readLines()) {
  // Wait for the pipe to take the answer before reading on: one line out
  // per line in, in lockstep.
  if (!process.stdout.write(decide(line))) {
    await new Promise<void>((resolve) => process.stdout.once('drain', resolve));
  }
}
