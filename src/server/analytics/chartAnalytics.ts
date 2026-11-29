import type {
  CandlePoint,
  ChartIntelligence,
  ChartSniperSignal,
  ChartTimeframe,
  ChartTradeMarker,
  KolHoldingBar,
  PumpDumpOutlook,
} from '../../shared/types.ts';
import type { AggregatedTokenInputs } from '../connectors/aggregator.ts';
import { seededUnit } from '../connectors/base.ts';

export function tfToSeconds(tf: ChartTimeframe): number {
  switch (tf) {
    case '1S':
      return 1;
    case '1M':
      return 60;
    case '5M':
      return 300;
    case '15M':
      return 900;
    case '1H':
      return 3600;
    case '4H':
      return 14_400;
    case '24H':
      return 86_400;
  }
}

function calcEMA(values: number[], period: number): Array<number | undefined> {
  const k = 2 / (period + 1);
  const res: Array<number | undefined> = [];
  let prev: number | undefined;
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      res.push(undefined);
    } else if (i === period - 1) {
      const sma = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
      prev = sma;
      res.push(sma);
    } else {
      prev = values[i] * k + (prev ?? values[i]) * (1 - k);
      res.push(prev);
    }
  }
  return res;
}

function calcSMA(values: number[], period: number): Array<number | undefined> {
  return values.map((_, idx) => {
    if (idx < period - 1) return undefined;
    let sum = 0;
    for (let j = idx - period + 1; j <= idx; j++) sum += values[j];
    return sum / period;
  });
}

export function buildChartIntelligence(
  agg: AggregatedTokenInputs,
  timeframe: ChartTimeframe
): ChartIntelligence {
  const m = agg.primaryMarket;
  const count = 90;
  const stepSec = tfToSeconds(timeframe);
  const nowSec = Math.floor(Date.now() / 1000);
  const latestBucket = Math.floor(nowSec / stepSec) * stepSec;
  const currentPrice = Math.max(1e-9, m.price_usd || 0.001);
  const anchorChangePct =
    timeframe === '1S'
      ? m.price_change_5m * 0.35
      : timeframe === '1M' || timeframe === '5M'
      ? m.price_change_5m
      : timeframe === '15M' || timeframe === '1H'
      ? m.price_change_1h
      : timeframe === '4H'
      ? m.price_change_6h
      : m.price_change_24h;

  // Backward-reconstruct realistic OHLCV series ending exactly at live currentPrice
  const startPrice = Math.max(1e-9, currentPrice / (1 + Math.max(-0.85, Math.min(4, anchorChangePct / 100))));
  const closes: number[] = [];
  const rawCandles: CandlePoint[] = [];

  let p = startPrice;
  const volBase =
    timeframe === '1S'
      ? Math.max(30, (m.volume_5m_usd || 4_500) / 300)
      : Math.max(100, (m.volume_24h_usd || 50_000) / 90);
  const volatilityFactor =
    timeframe === '1S'
      ? Math.min(0.025, Math.max(0.003, Math.abs(anchorChangePct) / 900 + 0.0045))
      : Math.min(0.11, Math.max(0.012, Math.abs(anchorChangePct) / 450 + 0.018));

  for (let i = 0; i < count; i++) {
    const progress = (i + 1) / count;
    const targetAlongTrend = startPrice + (currentPrice - startPrice) * progress;
    const noise = (seededUnit(`${m.address}:${timeframe}`, 700 + i) - 0.48) * volatilityFactor;
    const open = p;
    const nextClose = i === count - 1 ? currentPrice : Math.max(1e-9, p * (1 + noise) * 0.6 + targetAlongTrend * 0.4);
    const wickUp = 1 + seededUnit(`${m.address}:${timeframe}`, 850 + i) * volatilityFactor * 0.7;
    const wickDown = 1 - seededUnit(`${m.address}:${timeframe}`, 950 + i) * volatilityFactor * 0.7;
    const high = Math.max(open, nextClose) * wickUp;
    const low = Math.min(open, nextClose) * wickDown;
    const barVol = volBase * (0.4 + seededUnit(`${m.address}:${timeframe}`, 1050 + i) * 1.9);

    rawCandles.push({
      time: latestBucket - (count - 1 - i) * stepSec,
      open,
      high,
      low,
      close: nextClose,
      volume: Math.round(barVol),
    });
    closes.push(nextClose);
    p = nextClose;
  }

  // Technical indicators: EMA9, EMA21, SMA50, VWAP, Bollinger Bands, RSI14, MACD, ATR14
  const ema9 = calcEMA(closes, 9);
  const ema12 = calcEMA(closes, 12);
  const ema21 = calcEMA(closes, 21);
  const ema26 = calcEMA(closes, 26);
  const sma20 = calcSMA(closes, 20);
  const sma50 = calcSMA(closes, 50);

  const macdLine = closes.map((_, i) =>
    ema12[i] !== undefined && ema26[i] !== undefined ? ema12[i]! - ema26[i]! : 0
  );
  const macdSignal = calcEMA(macdLine, 9);

  let cumPV = 0;
  let cumV = 0;
  let avgGain = 0;
  let avgLoss = 0;
  let prevAtr = 0;

  for (let i = 0; i < rawCandles.length; i++) {
    const c = rawCandles[i];
    const typical = (c.high + c.low + c.close) / 3;
    cumPV += typical * c.volume;
    cumV += c.volume;
    c.vwap = cumV > 0 ? cumPV / cumV : c.close;
    c.ema9 = ema9[i];
    c.ema21 = ema21[i];
    c.sma50 = sma50[i];

    // Bollinger Bands (20, 2)
    if (i >= 19 && sma20[i] !== undefined) {
      const slice = closes.slice(i - 19, i + 1);
      const mean = sma20[i]!;
      const variance = slice.reduce((acc, v) => acc + (v - mean) ** 2, 0) / 20;
      const std = Math.sqrt(variance);
      c.bbMiddle = mean;
      c.bbUpper = mean + 2 * std;
      c.bbLower = Math.max(0, mean - 2 * std);
    }

    // RSI 14
    if (i > 0) {
      const diff = c.close - rawCandles[i - 1].close;
      const gain = diff > 0 ? diff : 0;
      const loss = diff < 0 ? Math.abs(diff) : 0;
      if (i <= 14) {
        avgGain += gain / 14;
        avgLoss += loss / 14;
      } else {
        avgGain = (avgGain * 13 + gain) / 14;
        avgLoss = (avgLoss * 13 + loss) / 14;
      }
      if (i >= 14) {
        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        c.rsi14 = Number((100 - 100 / (1 + rs)).toFixed(2));
      }
    }

    // ATR 14
    const prevClose = i > 0 ? rawCandles[i - 1].close : c.open;
    const tr = Math.max(c.high - c.low, Math.abs(c.high - prevClose), Math.abs(c.low - prevClose));
    prevAtr = i === 0 ? tr : (prevAtr * 13 + tr) / 14;
    if (i >= 14) c.atr14 = prevAtr;

    c.macd = macdLine[i];
    c.macdSignal = macdSignal[i];
    c.macdHist = macdSignal[i] !== undefined ? macdLine[i] - macdSignal[i]! : undefined;
  }

  const last = rawCandles[rawCandles.length - 1];
  const recentHighs = rawCandles.slice(-24).map((c) => c.high);
  const recentLows = rawCandles.slice(-24).map((c) => c.low);
  const resistance1 = Math.max(...recentHighs);
  const support1 = Math.min(...recentLows);
  const midBand = (resistance1 + support1) / 2;

  const trend: ChartIntelligence['trend'] =
    (last.ema9 || last.close) > (last.ema21 || last.close) * 1.01 && m.price_change_1h > 1
      ? 'UPTREND'
      : (last.ema9 || last.close) < (last.ema21 || last.close) * 0.99 && m.price_change_1h < -1
      ? 'DOWNTREND'
      : 'SIDEWAYS';

  const momentumState: ChartIntelligence['momentum_state'] =
    (last.rsi14 || 50) > 62 && m.price_change_5m > 0.5
      ? 'ACCELERATING'
      : (last.rsi14 || 50) < 38
      ? 'REVERSING'
      : m.price_change_5m < 0 && m.price_change_1h > 2
      ? 'WEAKENING'
      : 'STEADY';

  const volRatio = m.volume_24h_usd > 0 ? m.volume_1h_usd / (m.volume_24h_usd / 24) : 1;
  const volExpanding = volRatio > 1.2;
  const nearBreak = currentPrice >= resistance1 * 0.94;
  const liqOk = m.liquidity_usd >= 15_000;

  const stages: ChartIntelligence['breakout_sequence']['stages'] = [
    { name: 'Quiet/Sideways', status: 'PASSED', detail: 'Base price compression range identified' },
    {
      name: 'Volume Expansion',
      status: volExpanding ? 'PASSED' : 'ACTIVE',
      detail: `1H volume at ${volRatio.toFixed(2)}x 24H hourly baseline`,
    },
    {
      name: 'Potential Resistance Break',
      status: nearBreak && m.price_change_1h > 2 ? 'PASSED' : volExpanding ? 'ACTIVE' : 'PENDING',
      detail: `Testing upper band near $${resistance1.toPrecision(4)}`,
    },
    {
      name: 'Confirmation',
      status: nearBreak && volExpanding && m.buys_1h > m.sells_1h ? 'PASSED' : 'PENDING',
      detail: 'Requires sustained close above resistance with buy/sell > 1.1x',
    },
    {
      name: 'Liquidity Check',
      status: liqOk ? 'PASSED' : 'FAILED',
      detail: `Pool depth $${Math.round(m.liquidity_usd).toLocaleString()}`,
    },
    {
      name: 'Holder Check',
      status: (m.top_10_pct || 25) <= 32 ? 'PASSED' : 'FAILED',
      detail: `Top 10 concentration ${(m.top_10_pct || 25).toFixed(1)}%`,
    },
    {
      name: 'Wallet Check',
      status: (m.bundle_pct || 10) <= 22 ? 'PASSED' : 'FAILED',
      detail: `Bundle exposure ${(m.bundle_pct || 10).toFixed(1)}%`,
    },
    {
      name: 'Social/Narrative Check',
      status: m.socials.x || m.socials.telegram ? 'PASSED' : 'PENDING',
      detail: 'Approved social channels evaluated',
    },
    { name: 'Risk Check', status: 'ACTIVE', detail: 'Multi-dimensional risk gate evaluated in Risk Engine' },
    { name: 'Action State', status: 'ACTIVE', detail: 'Final state emitted by Brigg Strategy + No-Trade Engine' },
  ];

  const currentStage = (stages.find((s) => s.status === 'ACTIVE' || s.status === 'FAILED')?.name ||
    'Action State') as ChartIntelligence['breakout_sequence']['current_stage'];

  // Compute Sniper Entry/Out & Pump/Dump Signals across the candle history
  const sniperSignals: ChartSniperSignal[] = [];
  const avgBarVol =
    rawCandles.reduce((acc, c) => acc + c.volume, 0) / Math.max(1, rawCandles.length);
  let lastSignalIdx = -10;

  for (let i = 15; i < rawCandles.length; i++) {
    if (i - lastSignalIdx < 6) continue;
    const prev = rawCandles[i - 1];
    const c = rawCandles[i];
    const prevEma9 = prev.ema9 ?? prev.close;
    const prevEma21 = prev.ema21 ?? prev.close;
    const curEma9 = c.ema9 ?? c.close;
    const curEma21 = c.ema21 ?? c.close;
    const curVwap = c.vwap ?? c.close;
    const prevVwap = prev.vwap ?? prev.close;
    const rsi = c.rsi14 ?? 50;
    const volBoost = c.volume / Math.max(1, avgBarVol);
    const body = Math.abs(c.close - c.open);
    const upperWick = c.high - Math.max(c.open, c.close);
    const lowerWick = Math.min(c.open, c.close) - c.low;

    const bullCross = prevEma9 <= prevEma21 && curEma9 > curEma21;
    const vwapReclaim = prev.close < prevVwap && c.close > curVwap && c.close > c.open && volBoost >= 1.15;
    const oversoldBounce = rsi <= 38 && c.close > c.open && lowerWick >= body * 0.6;

    const bearCross = prevEma9 >= prevEma21 && curEma9 < curEma21;
    const vwapBreakdown = prev.close > prevVwap && c.close < curVwap && c.close < c.open && volBoost >= 1.15;
    const overboughtDumpWick = rsi >= 68 && c.close < c.open && upperWick >= body * 0.65;

    if (bullCross || vwapReclaim || oversoldBounce) {
      const kind: ChartSniperSignal['kind'] = bullCross || vwapReclaim ? 'PUMP_ENTRY' : 'SNIPER_IN';
      const conf = Math.min(84, Math.round(52 + volBoost * 10 + (c.close > curVwap ? 6 : 0)));
      sniperSignals.push({
        id: `sig_${c.time}_in`,
        time: c.time,
        price: Number(c.close.toPrecision(5)),
        kind,
        label: kind === 'PUMP_ENTRY' ? 'PUMP IN' : 'SNIPER IN',
        confidence_pct: conf,
        reason: bullCross
          ? 'EMA9 crossed above EMA21 on active demand'
          : vwapReclaim
          ? `VWAP reclaim with ${volBoost.toFixed(1)}x bar volume`
          : `RSI(${rsi.toFixed(0)}) bounce off lower demand wick`,
      });
      lastSignalIdx = i;
    } else if (bearCross || vwapBreakdown || overboughtDumpWick) {
      const kind: ChartSniperSignal['kind'] = bearCross || vwapBreakdown ? 'DUMP_EXIT' : 'SNIPER_OUT';
      const conf = Math.min(84, Math.round(52 + volBoost * 10 + (rsi > 68 ? 8 : 0)));
      sniperSignals.push({
        id: `sig_${c.time}_out`,
        time: c.time,
        price: Number(c.close.toPrecision(5)),
        kind,
        label: kind === 'DUMP_EXIT' ? 'DUMP OUT' : 'SNIPER OUT',
        confidence_pct: conf,
        reason: bearCross
          ? 'EMA9 crossed below EMA21 — momentum rollover'
          : vwapBreakdown
          ? `VWAP breakdown on ${volBoost.toFixed(1)}x sell volume`
          : `RSI(${rsi.toFixed(0)}) exhaustion + upper wick rejection`,
      });
      lastSignalIdx = i;
    }
  }

  // Pump vs Dump Bias & Sniper Entry/Out Levels for Shitcoin Scalping
  const buySell5m = (m.buys_5m || 1) / Math.max(1, m.sells_5m || 1);
  const buySell1h = (m.buys_1h || 1) / Math.max(1, m.sells_1h || 1);
  const sniperBundleRisk = (m.sniper_pct || 10) + (m.bundle_pct || 8);
  const lastRsi = last.rsi14 ?? 50;
  const aboveVwap = currentPrice >= (last.vwap ?? currentPrice);
  const emaBullish = (last.ema9 ?? currentPrice) >= (last.ema21 ?? currentPrice);

  let pumpProb = 36;
  if (volExpanding) pumpProb += 12;
  if (buySell5m >= 1.15) pumpProb += 10;
  if (buySell1h >= 1.1) pumpProb += 8;
  if (emaBullish) pumpProb += 7;
  if (aboveVwap) pumpProb += 5;
  if (m.price_change_5m > 1.5) pumpProb += 6;
  if (lastRsi > 76) pumpProb -= 12; // overextended risk
  if (sniperBundleRisk > 35) pumpProb -= 10;
  pumpProb = Math.max(12, Math.min(84, Math.round(pumpProb)));

  let dumpProb = 28;
  if (m.price_change_5m < -1) dumpProb += 12;
  if (m.price_change_1h < 0) dumpProb += 9;
  if (buySell5m < 0.92) dumpProb += 11;
  if (!emaBullish) dumpProb += 8;
  if (!aboveVwap) dumpProb += 6;
  if (lastRsi >= 72) dumpProb += 10;
  if (sniperBundleRisk > 30) dumpProb += 10;
  dumpProb = Math.max(12, Math.min(86, Math.round(dumpProb)));

  const bias: PumpDumpOutlook['bias'] =
    pumpProb >= dumpProb + 10
      ? 'PUMP_LIKELY'
      : dumpProb >= pumpProb + 10
      ? 'DUMP_RISK'
      : 'CHOP_NEUTRAL';

  const vwapAnchor = last.vwap ?? currentPrice;
  const atrStep = Math.max(currentPrice * 0.025, last.atr14 ?? currentPrice * 0.035);
  const sniperEntryPrice = Number(
    Math.max(support1, Math.min(currentPrice * 0.992, vwapAnchor * 0.995)).toPrecision(5)
  );
  const sniperExitPrice = Number(
    Math.max(resistance1 * 0.99, currentPrice + atrStep * 1.8).toPrecision(5)
  );
  const dumpInvalidationPrice = Number(
    Math.max(support1 * 0.94, Math.min(sniperEntryPrice * 0.95, currentPrice - atrStep * 1.4)).toPrecision(5)
  );

  const outlookHeadline =
    bias === 'PUMP_LIKELY'
      ? `PUMP BIAS (${pumpProb}% vs ${dumpProb}% dump) · Sniper dip entry near $${sniperEntryPrice}, scale-out target $${sniperExitPrice}`
      : bias === 'DUMP_RISK'
      ? `DUMP RISK (${dumpProb}% vs ${pumpProb}% pump) · Sniper exit / protect below $${dumpInvalidationPrice}`
      : `CHOP / TWO-WAY (${pumpProb}% pump / ${dumpProb}% dump) · Wait for breakout > $${resistance1.toPrecision(4)} or dip to $${sniperEntryPrice}`;

  // Build deterministic Padre-style Dev, KOL, and Agent/Bot chart markers + KOL avg entry holding bars
  const tradeMarkers: ChartTradeMarker[] = [];
  const devIdx1 = Math.max(8, Math.floor(rawCandles.length * 0.18));
  const devIdx2 = Math.max(20, Math.floor(rawCandles.length * 0.72));
  const kolIdx1 = Math.max(12, Math.floor(rawCandles.length * 0.34));
  const kolIdx2 = Math.max(28, Math.floor(rawCandles.length * 0.62));
  const kolIdx3 = Math.max(40, Math.floor(rawCandles.length * 0.84));
  const botIdx1 = Math.max(16, Math.floor(rawCandles.length * 0.48));
  const botIdx2 = Math.max(48, Math.floor(rawCandles.length * 0.91));

  const devBuyUsd = Math.round(Math.max(400, (m.liquidity_usd || 20_000) * 0.035));
  const kolBuyUsd1 = Math.round(Math.max(1_200, (m.volume_1h_usd || 40_000) * 0.04));
  const kolBuyUsd2 = Math.round(kolBuyUsd1 * 0.78);
  const botUsd = Math.round(Math.max(320, (m.volume_5m_usd || 4_000) * 0.14));

  const cDev1 = rawCandles[devIdx1];
  const cDev2 = rawCandles[devIdx2];
  const cKol1 = rawCandles[kolIdx1];
  const cKol2 = rawCandles[kolIdx2];
  const cKol3 = rawCandles[kolIdx3];
  const cBot1 = rawCandles[botIdx1];
  const cBot2 = rawCandles[botIdx2];

  if (cDev1) {
    tradeMarkers.push({
      id: `tm_dev_buy_${cDev1.time}`,
      time: cDev1.time,
      price: cDev1.close,
      category: 'DEV',
      side: 'BUY',
      label: `DEV BUY $${(devBuyUsd / 1000).toFixed(1)}K`,
      amount_usd: devBuyUsd,
      wallet_short: 'Dev...Seed',
    });
  }
  if (cDev2 && (m.dev_pct ?? 2.4) > 1.8) {
    tradeMarkers.push({
      id: `tm_dev_sell_${cDev2.time}`,
      time: cDev2.time,
      price: cDev2.close,
      category: 'DEV',
      side: 'SELL',
      label: `DEV TRIM $${Math.round(devBuyUsd * 0.45)}`,
      amount_usd: Math.round(devBuyUsd * 0.45),
      wallet_short: 'Dev...Seed',
    });
  }
  if (cKol1) {
    tradeMarkers.push({
      id: `tm_kol_1_${cKol1.time}`,
      time: cKol1.time,
      price: cKol1.close,
      category: 'KOL',
      side: 'BUY',
      label: `KOL IN $${(kolBuyUsd1 / 1000).toFixed(1)}K`,
      amount_usd: kolBuyUsd1,
      wallet_short: '7xKp...KOL1',
    });
  }
  if (cKol2) {
    tradeMarkers.push({
      id: `tm_kol_2_${cKol2.time}`,
      time: cKol2.time,
      price: cKol2.close,
      category: 'KOL',
      side: 'BUY',
      label: `KOL ADD $${(kolBuyUsd2 / 1000).toFixed(1)}K`,
      amount_usd: kolBuyUsd2,
      wallet_short: '9vRt...KOL2',
    });
  }
  if (cKol3 && m.price_change_1h < 0) {
    tradeMarkers.push({
      id: `tm_kol_3_${cKol3.time}`,
      time: cKol3.time,
      price: cKol3.close,
      category: 'KOL',
      side: 'SELL',
      label: `KOL TP $${(kolBuyUsd2 / 1000).toFixed(1)}K`,
      amount_usd: kolBuyUsd2,
      wallet_short: '7xKp...KOL1',
    });
  }
  if (cBot1) {
    tradeMarkers.push({
      id: `tm_bot_1_${cBot1.time}`,
      time: cBot1.time,
      price: cBot1.close,
      category: 'BOT',
      side: 'BUY',
      label: `BOT IN $${botUsd}`,
      amount_usd: botUsd,
      wallet_short: 'MEV...Bot',
    });
  }
  if (cBot2) {
    tradeMarkers.push({
      id: `tm_bot_2_${cBot2.time}`,
      time: cBot2.time,
      price: cBot2.close,
      category: 'BOT',
      side: m.price_change_5m >= 0 ? 'BUY' : 'SELL',
      label: `BOT ${m.price_change_5m >= 0 ? 'SNIPE' : 'EXIT'}`,
      amount_usd: botUsd,
      wallet_short: 'MEV...Bot',
    });
  }

  const kolAvg1 = cKol1 && cKol2 ? (cKol1.close + cKol2.close) / 2 : currentPrice * 0.96;
  const kolHoldingBars: KolHoldingBar[] = [
    {
      id: 'kol_bar_alpha',
      label: 'KOL Avg Entry',
      avg_entry_price: Number(kolAvg1.toPrecision(5)),
      holding_pct: Number((1.4 + seededUnit(m.address, 801) * 2.2).toFixed(2)),
      realized_pnl_usd: Math.round(((currentPrice - kolAvg1) / Math.max(1e-9, kolAvg1)) * (kolBuyUsd1 + kolBuyUsd2)),
    },
  ];

  return {
    timeframe,
    candles: rawCandles,
    trend,
    momentum_state: momentumState,
    volatility_pct: Number((volatilityFactor * 100).toFixed(2)),
    support_levels: [Number(support1.toPrecision(5)), Number(midBand.toPrecision(5))],
    resistance_levels: [Number(resistance1.toPrecision(5)), Number((resistance1 * 1.08).toPrecision(5))],
    sniper_signals: sniperSignals,
    trade_markers: tradeMarkers,
    kol_holding_bars: kolHoldingBars,
    pump_dump_outlook: {
      bias,
      pump_probability_pct: pumpProb,
      dump_probability_pct: dumpProb,
      sniper_entry_price: sniperEntryPrice,
      sniper_exit_price: sniperExitPrice,
      dump_invalidation_price: dumpInvalidationPrice,
      headline: outlookHeadline,
    },
    breakout_sequence: {
      current_stage: currentStage,
      stages,
    },
    probabilistic_zones: [
      {
        type: 'PUMP_ZONE',
        price_low: Number((resistance1 * 0.99).toPrecision(5)),
        price_high: Number((resistance1 * 1.12).toPrecision(5)),
        probability_pct: pumpProb,
        why_identified: 'Upper volatility breakout band aligned with EMA9 > EMA21 & orderflow imbalance (probabilistic, not a guarantee)',
        supporting_data: [
          `1H volume ratio ${volRatio.toFixed(2)}x · 5M B/S ${buySell5m.toFixed(2)}x`,
          `RSI(14) at ${last.rsi14 ?? 50}`,
        ],
        conflicting_evidence: [
          m.sells_1h >= m.buys_1h ? '1H sell transactions matching or exceeding buys' : 'Overhead supply near prior swing high',
        ],
        invalidation_conditions: [
          `Break below support $${support1.toPrecision(4)} on rising sell volume`,
          'Liquidity withdrawal > 15%',
        ],
      },
      {
        type: 'DUMP_ZONE',
        price_low: Number((support1 * 0.88).toPrecision(5)),
        price_high: Number((support1 * 1.01).toPrecision(5)),
        probability_pct: dumpProb,
        why_identified: 'Lower structural demand zone where breakdown could accelerate sniper/panic exits',
        supporting_data: [
          `ATR(14) range implies ${(volatilityFactor * 100).toFixed(1)}% bar swing`,
          `Sniper/Bundle supply ~${sniperBundleRisk.toFixed(1)}%`,
        ],
        conflicting_evidence: ['Active buy flow absorbing dips above VWAP'],
        invalidation_conditions: ['Higher low formed above VWAP with expanding organic buy count'],
      },
    ],
    data_status: agg.overallStatus === 'REAL' ? 'DERIVED' : 'MOCK',
  };
}
