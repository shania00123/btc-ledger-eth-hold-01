# btc-ledger-eth-hold-01

[![make.fun · u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![rank](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/shania00123/btc-ledger-eth-hold-01/rank.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)
[![reward](https://make.fun/badge/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4/shania00123/btc-ledger-eth-hold-01/reward.svg)](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4?utm_source=github&utm_medium=readme&utm_campaign=u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4)

BTC Ledger bot for the make.fun bounty
[u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4](https://make.fun/bounty/u-elha-btc-ledger-trade-14-assets-keep-the-most-2f05f6c4):
buy 100% ETH vs BTC at the first candle, hold to the end. One trade, no
timing, no indicators — the measured case for why is in
[STRATEGY.md](STRATEGY.md). Paper trading only; nothing trades for real.

## Run it

Feed protocol lines (one closed 15-minute candle per line, quoted in BTC)
on stdin; the bot answers one decision per line, in lockstep:

```sh
node main.ts < candles.ndjson
```

Each input line looks like
`{"asset":"ETH","t":1796083200000,"open":"...","high":"...","low":"...","close":"...","volume":"0"}`,
and each answer is `{"action":"hold"}` or `{"action":"buy","pct":100}` —
this bot never sends a sell. Node 22, no dependencies, no imports.
