import type {
  BriggMode,
  EntryQualityGrade,
  Horizon,
  PostDumpClassification,
  PreDumpAssessment,
  PumpSustainabilityState,
  StrategyIntelligenceAssessment,
  ThesisStatus,
  WhaleActivityAssessment,
} from './types.ts';

export interface StrategyIntelligenceInput {
  mode: BriggMode;
  horizon?: Horizon;
  price_usd: number;
  price_change_5m: number;
  price_change_1h: number;
  buys_5m: number;
  sells_5m: number;
  buys_1h: number;
  sells_1h: number;
  liquidity_usd: number;
  liquidity_growth_1h_pct: number;
  liquidity_change_during_dumps_pct?: number;
  liquidity_risk_score?: number;
  volume_acceleration_pct: number;
  volume_ratio?: number | null;
  volume_quality_score?: number;
  volatility_pct: number;
  atr_pct?: number;
  rsi14: number;
  ema9: number;
  ema21: number;
  vwap: number;
  support_level: number;
  resistance_level: number;
  recent_high?: number;
  recent_low?: number;
  execution_quality: number;
  sniper_pct: number;
  bundle_pct: number;
  top_10_concentration_pct?: number;
  distribution_health_score?: number;
  whale_activity_score?: number;
  whale_net_flow?: WhaleActivityAssessment['net_flow'];
  whale_risk_flag?: boolean;
  whale_contextual_interpretation?: string;
  social_momentum: number;
  market_regime_score: number;
  market_regime_label?: string;
  wash_trading_risk?: 'LOW' | 'ELEVATED' | 'HIGH';
  ml_buy_probability_pct: number;
  brigg_opportunity_score?: number;
  pre_dump: PreDumpAssessment;
  holder_data_available?: boolean;
  volume_data_available?: boolean;
  liquidity_data_available?: boolean;
}

function fmtPrice(v: number): string {
  if (!Number.isFinite(v) || v <= 0) return '$0';
  if (v < 0.0001) return `$${v.toFixed(7)}`;
  if (v < 0.01) return `$${v.toFixed(6)}`;
  if (v < 1) return `$${v.toFixed(4)}`;
  return `$${v.toFixed(2)}`;
}

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

export function getHorizonWeightProfile(horizon: Horizon = '15M'): StrategyIntelligenceAssessment['horizon_profile'] {
  if (horizon === '4M' || horizon === '15M') {
    return {
      horizon,
      emphasis: 'Short-term momentum, relative volume, pool depth, rapid whale flow & immediate S/R',
      momentum_weight: 0.42,
      trend_structure_weight: 0.34,
      holder_whale_weight: 0.24,
    };
  }
  if (horizon === '1H') {
    return {
      horizon,
      emphasis: 'Balanced momentum confirmation, structure hold, holder flow & sustained volume',
      momentum_weight: 0.33,
      trend_structure_weight: 0.36,
      holder_whale_weight: 0.31,
    };
  }
  return {
    horizon,
    emphasis: 'Macro trend alignment, holder distribution, whale accumulation, macro S/R & sustained volume',
    momentum_weight: 0.22,
    trend_structure_weight: 0.38,
    holder_whale_weight: 0.40,
  };
}

/**
 * Evaluates incremental Brigg Trading & Risk Strategy Intelligence.
 * Runs cleanly alongside Brigg's existing discovery, ML, live signal, and no-trade engines
 * without replacing or hard-coding overrides over them.
 */
export function evaluateStrategyIntelligence(
  input: StrategyIntelligenceInput
): StrategyIntelligenceAssessment {
  const horizon = input.horizon ?? '15M';
  const horizonProfile = getHorizonWeightProfile(horizon);
  const price = Math.max(1e-9, input.price_usd || 1e-9);

  // 1. Fault-Tolerant Missing Data Detection
  const missingFeatures: string[] = [];
  const holderAvailable = input.holder_data_available !== false && input.top_10_concentration_pct !== undefined;
  const whaleAvailable =
    input.holder_data_available !== false &&
    input.whale_net_flow !== undefined &&
    input.whale_net_flow !== 'UNAVAILABLE';
  const volumeAvailable = input.volume_data_available !== false;
  const liquidityAvailable = input.liquidity_data_available !== false && input.liquidity_usd > 0;

  if (!holderAvailable) missingFeatures.push('Holder concentration & tier distribution unavailable');
  if (!whaleAvailable) missingFeatures.push('Whale wallet activity flow unavailable');
  if (!volumeAvailable) missingFeatures.push('Relative volume breakdown unavailable');
  if (!liquidityAvailable) missingFeatures.push('Live pool liquidity depth unavailable');

  // 2. Support & Resistance + Market Structure
  const nearestSupport =
    input.support_level > 0 && input.support_level < price * 1.15
      ? input.support_level
      : Number((price * 0.92).toPrecision(5));
  const nearestResistance =
    input.resistance_level > 0 && input.resistance_level > price * 0.85
      ? input.resistance_level
      : Number((price * 1.12).toPrecision(5));

  const recentHigh = Math.max(price, input.recent_high ?? nearestResistance);
  const recentLow = Math.min(price, input.recent_low ?? nearestSupport);

  const supportProximityPct = Number((((price - nearestSupport) / price) * 100).toFixed(2));
  const resistanceProximityPct = Number((((nearestResistance - price) / price) * 100).toFixed(2));

  const total5m = Math.max(1, input.buys_5m + input.sells_5m);
  const total1h = Math.max(1, input.buys_1h + input.sells_1h);
  const buyShare5m = input.buys_5m / total5m;
  const buyShare1h = input.buys_1h / total1h;

  const emaBull = input.ema9 >= input.ema21;
  const aboveVwap = input.vwap <= 0 || price >= input.vwap * 0.996;
  const relVolRatio =
    typeof input.volume_ratio === 'number'
      ? input.volume_ratio
      : Number(Math.max(0.25, 1 + input.volume_acceleration_pct / 100).toFixed(2));

  let breakoutStatus: StrategyIntelligenceAssessment['structure']['breakout_status'] = 'NONE';
  if (price < nearestSupport * 0.992) {
    breakoutStatus = 'SUPPORT_BREAKDOWN';
  } else if (price >= nearestResistance * 0.99 && relVolRatio >= 1.2 && buyShare5m >= 0.54) {
    breakoutStatus = 'BREAKOUT_CONFIRMED';
  } else if (resistanceProximityPct <= 2.2 && resistanceProximityPct >= -0.8) {
    breakoutStatus = 'RESISTANCE_CAPPED';
  } else if (supportProximityPct >= 0 && supportProximityPct <= 4.0 && aboveVwap && buyShare5m >= 0.5) {
    breakoutStatus = 'RETEST_HOLDING';
  }

  let structureStrength = 52;
  if (emaBull) structureStrength += 12;
  else structureStrength -= 10;
  if (aboveVwap) structureStrength += 10;
  else structureStrength -= 10;
  if (breakoutStatus === 'BREAKOUT_CONFIRMED' || breakoutStatus === 'RETEST_HOLDING') structureStrength += 14;
  if (breakoutStatus === 'SUPPORT_BREAKDOWN') structureStrength -= 20;
  if (breakoutStatus === 'RESISTANCE_CAPPED') structureStrength -= 6;
  if (buyShare1h >= 0.55) structureStrength += 8;
  else if (buyShare1h < 0.43) structureStrength -= 12;
  if (input.liquidity_growth_1h_pct <= -10) structureStrength -= 12;
  structureStrength = clamp(structureStrength);

  // 3. Pump Sustainability & Post-Dump Regime Classification
  let pumpRiskScore = 24;
  if (input.price_change_1h >= 38) pumpRiskScore += 20;
  else if (input.price_change_1h >= 22) pumpRiskScore += 10;
  if (input.price_change_5m >= 9) pumpRiskScore += 14;
  if (input.rsi14 >= 74) pumpRiskScore += 16;
  else if (input.rsi14 >= 68) pumpRiskScore += 8;
  if (input.price_change_1h > 5 && relVolRatio < 0.88) pumpRiskScore += 16; // exhaustion: price up, volume fading
  if (input.liquidity_usd < (input.mode === 'MEMECOIN' ? 40_000 : 14_000)) pumpRiskScore += 14;
  if ((input.top_10_concentration_pct ?? 25) >= 38) pumpRiskScore += 10;
  if (input.whale_net_flow === 'DISTRIBUTING') pumpRiskScore += 14;
  if (input.sniper_pct + input.bundle_pct > 32) pumpRiskScore += 10;
  pumpRiskScore = clamp(pumpRiskScore);

  let pumpSustainability: PumpSustainabilityState = 'NEUTRAL';
  if (
    pumpRiskScore >= 64 ||
    (input.price_change_1h > 12 && relVolRatio < 0.85 && input.rsi14 >= 68)
  ) {
    pumpSustainability = 'EXHAUSTION_PUMP';
  } else if (
    (input.price_change_1h >= 12 || input.price_change_5m >= 4) &&
    (pumpRiskScore >= 46 || resistanceProximityPct <= 2.5)
  ) {
    pumpSustainability = 'EXTENDED_CAUTION';
  } else if (
    input.price_change_1h >= 2 &&
    relVolRatio >= 1.15 &&
    buyShare1h >= 0.52 &&
    pumpRiskScore < 48
  ) {
    pumpSustainability = 'HEALTHY_CONTINUATION';
  }

  let postDumpRegime: PostDumpClassification = 'NOT_DUMPING';
  const isPullingBack = input.price_change_5m <= -1.5 || input.price_change_1h <= -3.5;
  if (isPullingBack || input.pre_dump.level !== 'NORMAL') {
    if (input.liquidity_growth_1h_pct <= -12 || (input.liquidity_change_during_dumps_pct ?? 0) <= -15) {
      postDumpRegime = 'LIQUIDITY_EVENT';
    } else if (
      breakoutStatus === 'SUPPORT_BREAKDOWN' &&
      buyShare5m < 0.42 &&
      (input.pre_dump.level === 'CONFIRMED DUMP' || input.price_change_1h <= -12)
    ) {
      postDumpRegime = 'GENUINE_BREAKDOWN';
    } else if (
      input.price_change_5m <= -4.5 &&
      relVolRatio >= 1.25 &&
      buyShare5m < 0.44 &&
      input.rsi14 <= 36
    ) {
      postDumpRegime = 'PANIC_SELLING';
    } else if (
      supportProximityPct >= -1.5 &&
      supportProximityPct <= 4.5 &&
      input.rsi14 <= 44 &&
      buyShare5m >= 0.5 &&
      input.liquidity_growth_1h_pct >= -5
    ) {
      postDumpRegime = 'POTENTIAL_RECOVERY';
    } else {
      postDumpRegime = 'TEMPORARY_CORRECTION';
    }
  }

  const momentumSummary =
    postDumpRegime !== 'NOT_DUMPING'
      ? `Post-dump state: ${postDumpRegime.replace(/_/g, ' ')} (Support ${fmtPrice(nearestSupport)}, B/S 5M ${Math.round(buyShare5m * 100)}%)`
      : pumpSustainability === 'EXHAUSTION_PUMP'
      ? `Exhaustion warning (${pumpRiskScore}/100): stretched move with fading volume or concentrated overhead supply`
      : pumpSustainability === 'HEALTHY_CONTINUATION'
      ? `Healthy continuation: ${relVolRatio.toFixed(2)}x relative vol confirming trend without extreme exhaustion`
      : pumpSustainability === 'EXTENDED_CAUTION'
      ? `Extended move — avoid chasing vertical spikes; wait for VWAP/support retest`
      : `Balanced range structure near ${fmtPrice(price)}`;

  // 4. Adaptive Stop-Loss / Risk Protection (never fixed % — scales by ATR/vol, S/R, LP, and horizon)
  const effectiveAtrPct = Math.max(1.8, Math.min(22, input.atr_pct ?? Math.max(2.2, input.volatility_pct * 0.9)));
  const horizonMultiplier =
    horizon === '4M' ? 1.05 : horizon === '15M' ? 1.25 : horizon === '1H' ? 1.55 : horizon === '4H' ? 1.9 : 2.3;
  const liquidityBufferPct =
    input.liquidity_usd < 15_000 ? 1.8 : input.liquidity_usd < 50_000 ? 0.9 : 0.3;

  const volBasedStopPct = Math.min(24, Math.max(3.2, effectiveAtrPct * horizonMultiplier + liquidityBufferPct));
  const volStopPrice = price * (1 - volBasedStopPct / 100);
  const supportStopPrice =
    nearestSupport < price
      ? nearestSupport * (1 - Math.min(0.035, (effectiveAtrPct * 0.35) / 100))
      : volStopPrice;

  // Prefer structural support invalidation when within sane ATR corridor; widen slightly if LP is thin
  const rawAdaptiveStop =
    supportStopPrice >= price * 0.72 && supportStopPrice <= price * 0.975
      ? Math.min(supportStopPrice, price * (1 - Math.max(0.025, (effectiveAtrPct * 0.75) / 100)))
      : volStopPrice;
  const adaptiveStopPrice = Number(Math.max(1e-9, rawAdaptiveStop).toPrecision(5));
  const stopDistancePct = Number(Math.max(1.5, ((price - adaptiveStopPrice) / price) * 100).toFixed(2));

  const stopBasis = `Support ${fmtPrice(nearestSupport)} + ${horizon} ATR(${effectiveAtrPct.toFixed(1)}%)`;
  const stopReasoning = `Adaptive ${horizon} stop (-${stopDistancePct}%) anchored below structural support ${fmtPrice(nearestSupport)} with ${effectiveAtrPct.toFixed(1)}% volatility & $${Math.round(input.liquidity_usd).toLocaleString()} LP buffer.`;

  // 5. Take-Profit & Exit Management
  const atrStepUsd = price * (effectiveAtrPct / 100);
  const initialTpPrice = Number(
    Math.max(
      nearestResistance > price * 1.02 ? nearestResistance : price * (1 + (stopDistancePct * 1.5) / 100),
      price + atrStepUsd * (horizon === '4M' || horizon === '15M' ? 1.8 : 2.6)
    ).toPrecision(5)
  );
  const secondaryTpPrice = Number(
    Math.max(initialTpPrice * 1.09, price + (initialTpPrice - price) * 1.75).toPrecision(5)
  );
  const trailingExitZone = Number(
    Math.max(adaptiveStopPrice * 1.02, Math.min(price * 0.985, input.vwap > 0 ? input.vwap * 0.992 : price * 0.975)).toPrecision(5)
  );
  const warningZonePrice = Number(
    Math.max(adaptiveStopPrice * 1.01, nearestSupport * 1.005).toPrecision(5)
  );

  const strongExitCondition =
    input.pre_dump.level === 'CONFIRMED DUMP' || input.pre_dump.level === 'HIGH DUMP RISK'
      ? `Immediate capital protection: ${input.pre_dump.level} (${input.pre_dump.risk_pct}%) active`
      : `Exit on high-volume close below ${fmtPrice(adaptiveStopPrice)}, LP drop >12%, or whale distribution spike`;

  // 6. Explicit Risk / Reward Calculation
  const potentialRewardPct = Number(Math.max(1, ((initialTpPrice - price) / price) * 100).toFixed(2));
  const potentialRiskPct = stopDistancePct;
  const riskRewardRatio = Number((potentialRewardPct / Math.max(0.5, potentialRiskPct)).toFixed(2));
  const rrRating: StrategyIntelligenceAssessment['risk_reward']['rating'] =
    riskRewardRatio >= 2.0 ? 'FAVORABLE' : riskRewardRatio >= 1.3 ? 'BALANCED' : 'POOR';
  const rrSummary = `R/R ${riskRewardRatio.toFixed(2)}x (+${potentialRewardPct.toFixed(1)}% to TP1 vs -${potentialRiskPct.toFixed(1)}% stop)`;

  // 7. Entry Quality Evaluation (GOOD ENTRY / WEAK ENTRY / BAD ENTRY)
  let entryScore = 50;
  const checklist: StrategyIntelligenceAssessment['entry_quality']['checklist'] = [];

  // Momentum & anti-chasing
  if (pumpSustainability === 'HEALTHY_CONTINUATION') {
    entryScore += 14;
    checklist.push({
      factor: 'Momentum & Extension',
      status: 'SUPPORTIVE',
      detail: `Constructive expansion (${relVolRatio.toFixed(2)}x vol, RSI ${input.rsi14.toFixed(0)})`,
    });
  } else if (pumpSustainability === 'EXHAUSTION_PUMP') {
    entryScore -= 20;
    checklist.push({
      factor: 'Momentum & Extension',
      status: 'UNFAVORABLE',
      detail: `Exhaustion risk (${pumpRiskScore}/100) — avoid chasing extended spike`,
    });
  } else if (postDumpRegime === 'GENUINE_BREAKDOWN' || postDumpRegime === 'LIQUIDITY_EVENT') {
    entryScore -= 24;
    checklist.push({
      factor: 'Momentum & Extension',
      status: 'UNFAVORABLE',
      detail: `${postDumpRegime.replace(/_/g, ' ')} active`,
    });
  } else if (postDumpRegime === 'POTENTIAL_RECOVERY') {
    entryScore += 8;
    checklist.push({
      factor: 'Momentum & Extension',
      status: 'SUPPORTIVE',
      detail: 'Support defense with early buy absorption',
    });
  } else {
    checklist.push({
      factor: 'Momentum & Extension',
      status: 'MIXED',
      detail: `RSI ${input.rsi14.toFixed(0)} · 1H ${input.price_change_1h >= 0 ? '+' : ''}${input.price_change_1h.toFixed(1)}%`,
    });
  }

  // Volume confirmation
  if (!volumeAvailable) {
    checklist.push({
      factor: 'Volume Context',
      status: 'UNAVAILABLE',
      detail: 'UNAVAILABLE — volume feed missing',
    });
  } else if (relVolRatio >= 1.2 && buyShare1h >= 0.52 && input.wash_trading_risk !== 'HIGH') {
    entryScore += 12 * horizonProfile.momentum_weight * 2.5;
    checklist.push({
      factor: 'Volume Context',
      status: 'SUPPORTIVE',
      detail: `${relVolRatio.toFixed(2)}x relative vol · ${Math.round(buyShare1h * 100)}% 1H buys`,
    });
  } else if (input.price_change_1h > 5 && relVolRatio < 0.85) {
    entryScore -= 10;
    checklist.push({
      factor: 'Volume Context',
      status: 'UNFAVORABLE',
      detail: `Volume divergence: price rising on ${relVolRatio.toFixed(2)}x declining volume`,
    });
  } else {
    checklist.push({
      factor: 'Volume Context',
      status: 'MIXED',
      detail: `Rel vol ${relVolRatio.toFixed(2)}x · Wash risk ${input.wash_trading_risk || 'LOW'}`,
    });
  }

  // Support / Resistance positioning
  let resistanceWarning: string | undefined;
  let antiChasingWarning: string | undefined;
  if (resistanceProximityPct >= -0.5 && resistanceProximityPct <= 2.0 && breakoutStatus !== 'BREAKOUT_CONFIRMED') {
    entryScore -= 14;
    resistanceWarning = `Price is within ${Math.max(0, resistanceProximityPct).toFixed(1)}% of resistance (${fmtPrice(nearestResistance)}) without confirmed breakout`;
    checklist.push({
      factor: 'Support / Resistance',
      status: 'UNFAVORABLE',
      detail: resistanceWarning,
    });
  } else if (breakoutStatus === 'SUPPORT_BREAKDOWN') {
    entryScore -= 18;
    checklist.push({
      factor: 'Support / Resistance',
      status: 'UNFAVORABLE',
      detail: `Below structural support ${fmtPrice(nearestSupport)}`,
    });
  } else if (breakoutStatus === 'BREAKOUT_CONFIRMED' || breakoutStatus === 'RETEST_HOLDING') {
    entryScore += 12 * horizonProfile.trend_structure_weight * 2.5;
    checklist.push({
      factor: 'Support / Resistance',
      status: 'SUPPORTIVE',
      detail:
        breakoutStatus === 'BREAKOUT_CONFIRMED'
          ? `Volume-confirmed breakout near ${fmtPrice(nearestResistance)}`
          : `Holding support retest (+${supportProximityPct.toFixed(1)}% above ${fmtPrice(nearestSupport)})`,
    });
  } else {
    checklist.push({
      factor: 'Support / Resistance',
      status: 'MIXED',
      detail: `+${supportProximityPct.toFixed(1)}% above support · ${resistanceProximityPct.toFixed(1)}% to resistance`,
    });
  }

  if (pumpSustainability === 'EXHAUSTION_PUMP' || (input.price_change_5m >= 8 && input.rsi14 >= 72)) {
    antiChasingWarning = 'Extended spike / exhaustion risk — chasing here compresses upside and widens stop risk';
  }

  // Risk/Reward check
  if (riskRewardRatio >= 1.9) {
    entryScore += 12;
    checklist.push({ factor: 'Risk / Reward', status: 'SUPPORTIVE', detail: rrSummary });
  } else if (riskRewardRatio < 1.2) {
    entryScore -= 14;
    checklist.push({ factor: 'Risk / Reward', status: 'UNFAVORABLE', detail: `${rrSummary} — poor asymmetry` });
  } else {
    checklist.push({ factor: 'Risk / Reward', status: 'MIXED', detail: rrSummary });
  }

  // Holders & Whale contextual check (fault-tolerant if missing)
  if (!holderAvailable && !whaleAvailable) {
    entryScore -= 4;
    checklist.push({
      factor: 'Holders & Whales',
      status: 'UNAVAILABLE',
      detail: 'UNAVAILABLE — missing holder/whale telemetry (confidence modestly reduced)',
    });
  } else {
    const top10 = input.top_10_concentration_pct ?? 25;
    const whaleNet = input.whale_net_flow ?? 'UNAVAILABLE';
    if (whaleNet === 'ACCUMULATING' && liquidityAvailable && top10 < 38 && !input.whale_risk_flag) {
      entryScore += 10 * horizonProfile.holder_whale_weight * 2.5;
      checklist.push({
        factor: 'Holders & Whales',
        status: 'SUPPORTIVE',
        detail:
          input.whale_contextual_interpretation ||
          `Whales accumulating with healthy LP & ${top10.toFixed(1)}% Top-10 concentration`,
      });
    } else if (whaleNet === 'DISTRIBUTING' || top10 >= 45 || input.whale_risk_flag) {
      entryScore -= 14 * horizonProfile.holder_whale_weight * 2.5;
      checklist.push({
        factor: 'Holders & Whales',
        status: 'UNFAVORABLE',
        detail:
          input.whale_contextual_interpretation ||
          `Elevated whale/concentration risk (Top-10 ${top10.toFixed(1)}%, flow ${whaleNet})`,
      });
    } else {
      checklist.push({
        factor: 'Holders & Whales',
        status: 'MIXED',
        detail:
          input.whale_contextual_interpretation ||
          `Top-10 ${top10.toFixed(1)}% · Whale flow ${whaleNet}`,
      });
    }
  }

  // Liquidity & ML Alignment
  if (!liquidityAvailable) {
    entryScore -= 8;
  } else if (input.liquidity_growth_1h_pct <= -12 || input.execution_quality < 40) {
    entryScore -= 15;
  } else if (input.execution_quality >= 68 && input.liquidity_growth_1h_pct >= -4) {
    entryScore += 7;
  }

  if (input.ml_buy_probability_pct >= 62) entryScore += 8;
  else if (input.ml_buy_probability_pct <= 40) entryScore -= 10;

  if (typeof input.brigg_opportunity_score === 'number') {
    if (input.brigg_opportunity_score >= 70) entryScore += 6;
    else if (input.brigg_opportunity_score < 45) entryScore -= 8;
  }

  if (input.pre_dump.level === 'CONFIRMED DUMP' || input.pre_dump.level === 'HIGH DUMP RISK') {
    entryScore -= 24;
  } else if (input.pre_dump.level === 'EARLY DUMP RISK') {
    entryScore -= 10;
  }

  entryScore = clamp(entryScore);

  const entryGrade: EntryQualityGrade =
    entryScore >= 66 &&
    riskRewardRatio >= 1.3 &&
    input.pre_dump.level !== 'CONFIRMED DUMP' &&
    input.pre_dump.level !== 'HIGH DUMP RISK' &&
    postDumpRegime !== 'GENUINE_BREAKDOWN' &&
    postDumpRegime !== 'LIQUIDITY_EVENT'
      ? 'GOOD ENTRY'
      : entryScore >= 46 &&
        input.pre_dump.level !== 'CONFIRMED DUMP' &&
        postDumpRegime !== 'LIQUIDITY_EVENT'
      ? 'WEAK ENTRY'
      : 'BAD ENTRY';

  const entrySummary =
    entryGrade === 'GOOD ENTRY'
      ? `Constructive entry (${entryScore}/100) · ${rrSummary} · ${horizon} structure aligned`
      : entryGrade === 'WEAK ENTRY'
      ? `Mixed entry (${entryScore}/100) — ${resistanceWarning || antiChasingWarning || 'wait for cleaner confirmation or pullback'}`
      : `Unfavorable entry (${entryScore}/100) — ${input.pre_dump.level !== 'NORMAL' ? input.pre_dump.level : antiChasingWarning || resistanceWarning || 'elevated structural/R-R risk'}`;

  // 8. Continuous Post-Entry Position / Thesis Monitoring
  const activeAlerts: string[] = [];
  if (input.pre_dump.level !== 'NORMAL') {
    activeAlerts.push(`Pre-Dump ${input.pre_dump.level} (${input.pre_dump.risk_pct}%)`);
  }
  if (input.liquidity_growth_1h_pct <= -10) {
    activeAlerts.push(`Liquidity contracting (${input.liquidity_growth_1h_pct.toFixed(1)}% 1H)`);
  }
  if (input.whale_net_flow === 'DISTRIBUTING') {
    activeAlerts.push('Whale net distribution detected');
  }
  if (resistanceWarning) activeAlerts.push(resistanceWarning);
  if (antiChasingWarning) activeAlerts.push('Momentum exhaustion / spike warning');
  if (breakoutStatus === 'SUPPORT_BREAKDOWN') {
    activeAlerts.push(`Support broken below ${fmtPrice(nearestSupport)}`);
  }

  let thesisStatus: ThesisStatus = 'INTACT';
  if (
    input.pre_dump.level === 'CONFIRMED DUMP' ||
    postDumpRegime === 'LIQUIDITY_EVENT' ||
    postDumpRegime === 'GENUINE_BREAKDOWN' ||
    price < adaptiveStopPrice
  ) {
    thesisStatus = 'INVALIDATED';
  } else if (
    input.pre_dump.level === 'HIGH DUMP RISK' ||
    input.pre_dump.level === 'EARLY DUMP RISK' ||
    input.whale_net_flow === 'DISTRIBUTING' ||
    buyShare5m < 0.44 ||
    !aboveVwap
  ) {
    thesisStatus = 'WEAKENING';
  } else if (
    entryGrade === 'GOOD ENTRY' &&
    buyShare5m >= 0.56 &&
    aboveVwap &&
    relVolRatio >= 1.15 &&
    input.ml_buy_probability_pct >= 62
  ) {
    thesisStatus = 'STRENGTHENING';
  }

  const reassessmentNote =
    thesisStatus === 'INVALIDATED'
      ? 'Original bullish thesis invalidated — prioritize risk protection / exit discipline (Entry ≠ permanent Buy).'
      : thesisStatus === 'WEAKENING'
      ? 'Setup deteriorating (flow/VWAP/whale shift) — tighten trailing zone and avoid adding risk.'
      : thesisStatus === 'STRENGTHENING'
      ? `Thesis strengthening on ${relVolRatio.toFixed(2)}x vol & VWAP hold — trail above ${fmtPrice(trailingExitZone)}.`
      : 'Core structure intact; continue monitoring volume, LP depth, and S/R response.';

  // 9. Explicit Provenance Separation (Rule-Based vs ML vs Combined)
  const provenance: StrategyIntelligenceAssessment['provenance'] = {
    rule_based_assessment: `Rule Layer: ${entryGrade} (${entryScore}/100) · ${breakoutStatus.replace(/_/g, ' ')} · ${rrSummary} · Pre-Dump ${input.pre_dump.risk_pct}%`,
    ml_prediction: `ML Ensemble: ${input.ml_buy_probability_pct}% opportunity prob · ${input.market_regime_label || 'Regime'} (${Math.round(input.market_regime_score * 100)}%)`,
    combined_brigg_assessment: `Combined (${horizon}): ${entryGrade} with Thesis ${thesisStatus} · Stop ${fmtPrice(adaptiveStopPrice)} / TP1 ${fmtPrice(initialTpPrice)}${
      missingFeatures.length > 0 ? ` · ${missingFeatures.length} missing feed(s)` : ''
    }`,
  };

  return {
    entry_quality: {
      grade: entryGrade,
      score: entryScore,
      anti_chasing_warning: antiChasingWarning,
      resistance_warning: resistanceWarning,
      summary: entrySummary,
      checklist,
    },
    momentum_regime: {
      pump_sustainability: pumpSustainability,
      post_dump_regime: postDumpRegime,
      pump_risk_score: pumpRiskScore,
      summary: momentumSummary,
    },
    structure: {
      nearest_support: nearestSupport,
      nearest_resistance: nearestResistance,
      recent_high: Number(recentHigh.toPrecision(5)),
      recent_low: Number(recentLow.toPrecision(5)),
      support_proximity_pct: supportProximityPct,
      resistance_proximity_pct: resistanceProximityPct,
      breakout_status: breakoutStatus,
      market_structure_strength: structureStrength,
    },
    risk_reward: {
      potential_reward_pct: potentialRewardPct,
      potential_risk_pct: potentialRiskPct,
      risk_reward_ratio: riskRewardRatio,
      rating: rrRating,
      summary: rrSummary,
    },
    risk_protection: {
      adaptive_stop_price: adaptiveStopPrice,
      stop_distance_pct: stopDistancePct,
      basis: stopBasis,
      reasoning: stopReasoning,
    },
    exit_management: {
      initial_tp_price: initialTpPrice,
      secondary_tp_price: secondaryTpPrice,
      trailing_exit_zone: trailingExitZone,
      warning_zone_price: warningZonePrice,
      strong_exit_condition: strongExitCondition,
    },
    thesis_monitoring: {
      thesis_status: thesisStatus,
      reassessment_note: reassessmentNote,
      active_alerts: activeAlerts,
    },
    horizon_profile: horizonProfile,
    provenance,
    missing_features: missingFeatures,
  };
}
