import type {
  BriggMode,
  ChartIntelligence,
  DiscoveryEvaluation,
  DiscoveryRankContribution,
  DiscoveryState,
  DiscoveryViewFilter,
  HolderIntelligence,
  LiquidityIntelligence,
  PreDumpAssessment,
  PullbackClassification,
  RiskEngineResult,
  ScannerTokenSummary,
  SlippageExecutionEstimate,
  SocialIntelligence,
  StrategyIntelligenceAssessment,
  TokenForensics,
  VolumeIntelligence,
} from '../../shared/types.ts';

function clamp(v: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(v)));
}

function getBucketForToken(params: {
  marketCapUsd: number;
  ageMinutes: number;
  priceChange1h: number;
  pullback: PullbackClassification;
}): string {
  const { marketCapUsd, ageMinutes, priceChange1h, pullback } = params;
  const capTier =
    marketCapUsd < 500_000
      ? 'MICRO <$500K'
      : marketCapUsd < 5_000_000
      ? 'SMALL $500K-$5M'
      : marketCapUsd < 50_000_000
      ? 'MID $5M-$50M'
      : 'LARGE >$50M';

  const ageTier =
    ageMinutes < 360 ? 'FRESH <6h' : ageMinutes <= 4_320 ? 'EARLY 6h-3d' : 'ESTABLISHED >3d';

  const regimeTag =
    pullback === 'HEALTHY_PULLBACK'
      ? 'PULLBACK'
      : priceChange1h >= 10
      ? 'BREAKOUT'
      : 'STEADY';

  return `${capTier} · ${ageTier} · ${regimeTag}`;
}

/**
 * STAGE A — PRIMARY TOKEN DISCOVERY & DUMP-FILTERING ENGINE
 * Evaluates quality gates, safety/scam risks, structural dump vs healthy pullback,
 * manipulation, and liquidity risk BEFORE Stage B trade decisioning.
 */
export function evaluateTokenDiscovery(params: {
  mode: BriggMode;
  forensics: TokenForensics;
  liquidity: LiquidityIntelligence;
  volume: VolumeIntelligence;
  holders: HolderIntelligence;
  chart: ChartIntelligence;
  risk: RiskEngineResult;
  slippage: SlippageExecutionEstimate;
  social: SocialIntelligence;
  baseOpportunityScore: number;
  confidencePct: number;
  preDump: PreDumpAssessment;
  strategyIntelligence?: StrategyIntelligenceAssessment;
  freshnessSeconds: number;
  presetMinLiquidityUsd?: number;
}): DiscoveryEvaluation {
  const {
    mode,
    forensics,
    liquidity,
    volume,
    holders,
    chart,
    risk,
    slippage,
    social,
    baseOpportunityScore,
    confidencePct,
    preDump,
    strategyIntelligence,
    freshnessSeconds,
    presetMinLiquidityUsd,
  } = params;

  const w5m = volume.windows.find((w) => w.timeframe === '5M') || volume.windows[0];
  const w1h = volume.windows.find((w) => w.timeframe === '1H') || volume.windows[0];
  const buys5m = w5m?.buy_count ?? 10;
  const sells5m = w5m?.sell_count ?? 10;
  const buys1h = w1h?.buy_count ?? 50;
  const sells1h = w1h?.sell_count ?? 50;
  const txns1h = buys1h + sells1h;
  const buyShare5m = buys5m + sells5m > 0 ? buys5m / (buys5m + sells5m) : 0.5;
  const buyShare1h = txns1h > 0 ? buys1h / txns1h : 0.5;

  // 1. Minimum Quality Gates (Stage A Screening)
  const qualityFailures: string[] = [];
  const minLiqFloor =
    mode === 'MEMECOIN'
      ? Math.max(8_000, Math.min(presetMinLiquidityUsd ?? 15_000, 35_000))
      : Math.max(3_500, Math.min(presetMinLiquidityUsd ?? 6_000, 15_000));

  if (!Number.isFinite(forensics.price_usd) || forensics.price_usd <= 0) {
    qualityFailures.push('Invalid token price quote');
  }
  if (liquidity.current_liquidity_usd < minLiqFloor) {
    qualityFailures.push(
      `Liquidity $${Math.round(liquidity.current_liquidity_usd).toLocaleString()} below $${minLiqFloor.toLocaleString()} quality floor`
    );
  }
  if (volume.reported_volume_24h_usd < 10_000) {
    qualityFailures.push(`24H volume $${Math.round(volume.reported_volume_24h_usd).toLocaleString()} below $10K minimum`);
  }
  if (txns1h < 18) {
    qualityFailures.push(`Insufficient 1H transaction depth (${txns1h} txns < 18)`);
  }
  if (slippage.price_impact_pct > 8.5) {
    qualityFailures.push(`Excessive execution price impact (${slippage.price_impact_pct.toFixed(1)}% > 8.5%)`);
  }
  if (freshnessSeconds > 180) {
    qualityFailures.push(`Stale telemetry (${freshnessSeconds}s > 180s)`);
  }

  const qualityGatePassed = qualityFailures.length === 0;

  // 2. Scam / Safety Penalty
  let scamSafetyPenalty = 0;
  if (forensics.contract_attributes.mint_authority_revoked === false) scamSafetyPenalty += 18;
  if (forensics.contract_attributes.freeze_authority_revoked === false) scamSafetyPenalty += 18;
  if (forensics.contract_attributes.sell_restriction_detected) scamSafetyPenalty += 38;
  if ((forensics.contract_attributes.transfer_fee_bps || 0) > 300) scamSafetyPenalty += 16;
  if (liquidity.lp_status === 'UNLOCKED') scamSafetyPenalty += 14;
  if (holders.bundle_analysis.combined_supply_pct >= 32) scamSafetyPenalty += 10;
  if (holders.top_10_concentration_pct >= 55) scamSafetyPenalty += 10;
  scamSafetyPenalty = Math.min(55, scamSafetyPenalty);

  // 3. Structural Weakness & Dump Detection (multi-factor, separating healthy pullback vs structural dump)
  const candles = chart.candles || [];
  const recentCandles = candles.slice(-6);
  let consecutiveRed = 0;
  for (let i = candles.length - 1; i >= Math.max(0, candles.length - 6); i--) {
    if (candles[i].close < candles[i].open) consecutiveRed++;
    else break;
  }
  const lastCandle = candles[candles.length - 1];
  const localHigh = recentCandles.reduce((mx, c) => Math.max(mx, c.high), forensics.price_usd);
  const drawdownFromLocalHighPct =
    localHigh > 0 ? ((forensics.price_usd - localHigh) / localHigh) * 100 : 0;
  const belowVwap =
    lastCandle && typeof lastCandle.vwap === 'number'
      ? forensics.price_usd < lastCandle.vwap * 0.988
      : false;
  const bearishEma =
    lastCandle && typeof lastCandle.ema9 === 'number' && typeof lastCandle.ema21 === 'number'
      ? lastCandle.ema9 < lastCandle.ema21
      : false;
  const belowSupport =
    chart.support_levels.length > 0 && forensics.price_usd < chart.support_levels[0] * 0.995;

  let structuralWeakness = 0;
  if (forensics.price_change_1h <= -18) structuralWeakness += 24;
  else if (forensics.price_change_1h <= -10) structuralWeakness += 15;
  else if (forensics.price_change_1h <= -5) structuralWeakness += 7;

  if (forensics.price_change_5m <= -5) structuralWeakness += 16;
  else if (forensics.price_change_5m <= -2.5) structuralWeakness += 8;

  if (buyShare1h < 0.36) structuralWeakness += 20;
  else if (buyShare1h < 0.43) structuralWeakness += 12;
  if (buyShare5m < 0.38) structuralWeakness += 10;

  if (
    volume.price_volume_relationship === 'Price DOWN + Volume UP (Selling Pressure)' ||
    (forensics.price_change_1h < -4 && volume.volume_acceleration_pct > 25)
  ) {
    structuralWeakness += 14;
  }

  if (liquidity.liquidity_growth_1h_pct <= -14) structuralWeakness += 16;
  else if (liquidity.liquidity_growth_1h_pct <= -6) structuralWeakness += 8;
  if (liquidity.liquidity_change_during_dumps_pct <= -18) structuralWeakness += 8;

  if (consecutiveRed >= 3) structuralWeakness += 9;
  if (drawdownFromLocalHighPct <= -14) structuralWeakness += 10;
  if (belowVwap && bearishEma) structuralWeakness += 8;
  if (belowSupport) structuralWeakness += 8;
  if (holders.insider_analysis.exposure_score >= 60 && buyShare1h < 0.48) structuralWeakness += 8;
  if (preDump.risk_pct >= 65) structuralWeakness += 14;
  else if (preDump.risk_pct >= 45) structuralWeakness += 6;

  structuralWeakness = clamp(structuralWeakness);

  // Healthy pullback vs structural dump distinction
  const isPullbackDip =
    forensics.price_change_5m < 0 || forensics.price_change_1h < 0 || drawdownFromLocalHighPct <= -2.5;
  const healthyStructureIntact =
    forensics.price_change_1h > -9 &&
    forensics.price_change_5m > -4.2 &&
    liquidity.liquidity_growth_1h_pct >= -5 &&
    buyShare1h >= 0.44 &&
    !belowSupport &&
    preDump.level !== 'CONFIRMED DUMP' &&
    preDump.level !== 'HIGH DUMP RISK' &&
    structuralWeakness < 45;

  let pullbackClassification: PullbackClassification = 'NONE';
  if (
    preDump.level === 'CONFIRMED DUMP' ||
    preDump.level === 'HIGH DUMP RISK' ||
    structuralWeakness >= 48 ||
    (forensics.price_change_1h <= -10 && buyShare1h < 0.44)
  ) {
    pullbackClassification = 'STRUCTURAL_DUMP';
  } else if (isPullbackDip && healthyStructureIntact) {
    pullbackClassification = 'HEALTHY_PULLBACK';
  }

  let dumpPenalty = 0;
  if (pullbackClassification === 'STRUCTURAL_DUMP') {
    dumpPenalty = Math.min(52, Math.max(18, Math.round(structuralWeakness * 0.62)));
  } else if (pullbackClassification === 'HEALTHY_PULLBACK') {
    dumpPenalty = Math.min(6, Math.round(structuralWeakness * 0.14));
  } else {
    dumpPenalty = Math.min(16, Math.round(Math.max(0, structuralWeakness - 18) * 0.32));
  }

  // 4. Manipulation / Wash / Bot Penalty
  let manipulationPenalty = 0;
  if (volume.anomalies.wash_trading_risk === 'HIGH') manipulationPenalty += 12;
  else if (volume.anomalies.wash_trading_risk === 'ELEVATED') manipulationPenalty += 5;
  if (volume.anomalies.bot_activity_score >= 70) manipulationPenalty += 7;
  if (volume.anomalies.repeated_trade_sizes_pct >= 38) manipulationPenalty += 5;
  if (volume.volume_to_liquidity_ratio > 18) manipulationPenalty += 6;
  manipulationPenalty = Math.min(28, manipulationPenalty);

  // 5. Liquidity Risk Penalty
  let liquidityRiskPenalty = 0;
  if (liquidity.liquidity_risk_score >= 70) liquidityRiskPenalty += 14;
  else if (liquidity.liquidity_risk_score >= 52) liquidityRiskPenalty += 7;
  if (slippage.price_impact_pct > 5) liquidityRiskPenalty += 8;
  else if (slippage.price_impact_pct > 3) liquidityRiskPenalty += 4;
  if (liquidity.lp_status === 'PARTIAL') liquidityRiskPenalty += 4;
  liquidityRiskPenalty = Math.min(24, liquidityRiskPenalty);

  // 5b. Unsustainable Pump Exhaustion & Poor R/R Penalty (prevents unsafe pumps from dominating ranking)
  let pumpExhaustionPenalty = 0;
  if (strategyIntelligence) {
    if (strategyIntelligence.momentum_regime.pump_sustainability === 'EXHAUSTION_PUMP') {
      pumpExhaustionPenalty += 12;
    } else if (strategyIntelligence.momentum_regime.pump_sustainability === 'EXTENDED_CAUTION') {
      pumpExhaustionPenalty += 5;
    }
    if (strategyIntelligence.risk_reward.risk_reward_ratio < 1.1) {
      pumpExhaustionPenalty += 6;
    }
    if (strategyIntelligence.entry_quality.resistance_warning) {
      pumpExhaustionPenalty += 4;
    }
    if (holders.whale_activity?.net_flow === 'DISTRIBUTING') {
      pumpExhaustionPenalty += 5;
    }
  }
  pumpExhaustionPenalty = Math.min(22, pumpExhaustionPenalty);

  const rrBonus =
    strategyIntelligence && strategyIntelligence.risk_reward.risk_reward_ratio >= 2.1
      ? 4
      : strategyIntelligence && strategyIntelligence.entry_quality.grade === 'GOOD ENTRY'
      ? 3
      : 0;

  // 6. Final Risk-Adjusted Opportunity Score
  const finalOpportunityScore = clamp(
    baseOpportunityScore +
      rrBonus -
      dumpPenalty -
      manipulationPenalty -
      liquidityRiskPenalty -
      scamSafetyPenalty -
      pumpExhaustionPenalty,
    2,
    97
  );

  // 7. Explicit Discovery State Classification
  let discoveryState: DiscoveryState = 'WATCH';
  if (scamSafetyPenalty >= 22) {
    discoveryState = 'SCAM / SAFETY CONCERN';
  } else if (!qualityGatePassed) {
    discoveryState = 'EXCLUDED';
  } else if (pullbackClassification === 'STRUCTURAL_DUMP' || dumpPenalty >= 18) {
    discoveryState = 'DUMP / STRUCTURAL WEAKNESS';
  } else if (risk.overall_risk >= 74 || manipulationPenalty >= 18) {
    discoveryState = 'HIGH RISK';
  } else if (finalOpportunityScore >= 68 && risk.overall_risk <= 58 && confidencePct >= 56) {
    discoveryState = 'TOP OPPORTUNITY';
  } else if (finalOpportunityScore >= 50 && risk.overall_risk <= 68) {
    discoveryState = 'OPPORTUNITY';
  } else {
    discoveryState = 'WATCH';
  }

  // 8. Ranking Explainability Factor Breakdown
  const liqDelta = Math.round((liquidity.execution_quality_score - 50) * 0.42);
  const flowDelta = Math.round((buyShare1h - 0.48) * 58);
  const momDelta =
    pullbackClassification === 'HEALTHY_PULLBACK'
      ? 6
      : clamp(Math.round(forensics.price_change_1h * 0.65), -18, 18);
  const volDelta = Math.round((volume.volume_quality_score - 50) * 0.34);
  const holderDelta = Math.round((holders.distribution_health_score - 50) * 0.28);
  const socialDelta = Math.round((social.social_momentum_score - 45) * 0.16);
  const riskDelta = -Math.max(0, Math.round((risk.overall_risk - 25) * 0.25));

  const rankBreakdown: DiscoveryRankContribution[] = [
    {
      label: 'Liquidity Quality',
      delta: liqDelta,
      detail: `Depth $${Math.round(liquidity.current_liquidity_usd).toLocaleString()} (${liquidity.lp_status})`,
    },
    {
      label: 'Buy Pressure',
      delta: flowDelta,
      detail: `1H buy share ${Math.round(buyShare1h * 100)}% (${buys1h}B / ${sells1h}S)`,
    },
    {
      label: pullbackClassification === 'HEALTHY_PULLBACK' ? 'Healthy Pullback' : 'Momentum Structure',
      delta: momDelta,
      detail:
        pullbackClassification === 'HEALTHY_PULLBACK'
          ? 'Controlled dip with intact LP & balanced flow'
          : `1H ${forensics.price_change_1h >= 0 ? '+' : ''}${forensics.price_change_1h.toFixed(1)}% · 5M ${forensics.price_change_5m >= 0 ? '+' : ''}${forensics.price_change_5m.toFixed(1)}%`,
    },
    {
      label: 'Volume Quality',
      delta: volDelta,
      detail: `Vol quality ${volume.volume_quality_score}/100 (${volume.estimated_organic_pct}% est. organic)`,
    },
    {
      label: 'Holder Structure',
      delta: holderDelta,
      detail: `Top10 ${holders.top_10_concentration_pct.toFixed(1)}% · Dist health ${holders.distribution_health_score}/100`,
    },
    {
      label: 'Social Pulse',
      delta: socialDelta,
      detail: `Momentum ${social.social_momentum_score}/100`,
    },
    {
      label: 'Risk Deduction',
      delta: riskDelta,
      detail: `Overall risk ${risk.overall_risk}/100`,
    },
  ];

  if (dumpPenalty > 0) {
    rankBreakdown.push({
      label: 'Dump Penalty',
      delta: -dumpPenalty,
      detail:
        pullbackClassification === 'STRUCTURAL_DUMP'
          ? `Structural weakness ${structuralWeakness}/100 (${preDump.level})`
          : `Minor pullback caution (${structuralWeakness}/100 weakness)`,
    });
  }
  if (manipulationPenalty > 0) {
    rankBreakdown.push({
      label: 'Manipulation',
      delta: -manipulationPenalty,
      detail: `Wash ${volume.anomalies.wash_trading_risk} · Bot ${volume.anomalies.bot_activity_score}/100`,
    });
  }
  if (scamSafetyPenalty > 0) {
    rankBreakdown.push({
      label: 'Safety Penalty',
      delta: -scamSafetyPenalty,
      detail: risk.honeypot_flags[0] || `Contract/LP safety concern (${liquidity.lp_status})`,
    });
  }

  if (pumpExhaustionPenalty > 0) {
    rankBreakdown.push({
      label: 'Pump / R-R Guard',
      delta: -pumpExhaustionPenalty,
      detail:
        strategyIntelligence?.momentum_regime.summary ||
        `Exhaustion / R-R penalty (-${pumpExhaustionPenalty})`,
    });
  } else if (rrBonus > 0 && strategyIntelligence) {
    rankBreakdown.push({
      label: 'Entry & R/R Edge',
      delta: rrBonus,
      detail: `${strategyIntelligence.entry_quality.grade} · ${strategyIntelligence.risk_reward.summary}`,
    });
  }

  const diversityBucket = getBucketForToken({
    marketCapUsd: forensics.market_cap_usd,
    ageMinutes: forensics.age_minutes,
    priceChange1h: forensics.price_change_1h,
    pullback: pullbackClassification,
  });

  const summaryReason =
    discoveryState === 'SCAM / SAFETY CONCERN'
      ? `Filtered: ${risk.honeypot_flags[0] || 'Contract/LP safety hazard'}`
      : discoveryState === 'EXCLUDED'
      ? `Excluded: ${qualityFailures[0] || 'Failed Stage A quality gate'}`
      : discoveryState === 'DUMP / STRUCTURAL WEAKNESS'
      ? `Deprioritized: ${pullbackClassification} (Dump -${dumpPenalty}, Weakness ${structuralWeakness}/100)`
      : pullbackClassification === 'HEALTHY_PULLBACK'
      ? `Constructive pullback on stable LP ($${Math.round(liquidity.current_liquidity_usd).toLocaleString()})`
      : `Risk-adjusted Opp ${finalOpportunityScore}/100 · Buy ${Math.round(buyShare1h * 100)}% · Risk ${risk.overall_risk}/100`;

  const riskQualityScore = clamp(100 - risk.overall_risk);
  const entryQualityScore = strategyIntelligence?.entry_quality.score ?? clamp((finalOpportunityScore + riskQualityScore) / 2);
  const entryGrade =
    strategyIntelligence?.entry_quality.grade ??
    (entryQualityScore >= 66 ? 'GOOD ENTRY' : entryQualityScore >= 46 ? 'WEAK ENTRY' : 'BAD ENTRY');

  return {
    discovery_state: discoveryState,
    base_opportunity_score: baseOpportunityScore,
    dump_penalty: dumpPenalty,
    manipulation_penalty: manipulationPenalty,
    liquidity_risk_penalty: liquidityRiskPenalty,
    scam_safety_penalty: scamSafetyPenalty,
    final_opportunity_score: finalOpportunityScore,
    structural_weakness_score: structuralWeakness,
    pullback_classification: pullbackClassification,
    quality_gate_passed: qualityGatePassed,
    quality_gate_failures: qualityFailures,
    rank_breakdown: rankBreakdown,
    diversity_bucket: diversityBucket,
    summary_reason: summaryReason,
    opportunity_quality_score: finalOpportunityScore,
    risk_quality_score: riskQualityScore,
    entry_quality_score: entryQualityScore,
    entry_grade: entryGrade,
    risk_reward_ratio: strategyIntelligence?.risk_reward.risk_reward_ratio,
    pump_exhaustion_penalty: pumpExhaustionPenalty,
  };
}

/**
 * Filters Stage A candidates according to requested DiscoveryViewFilter and
 * applies bucket diversity weighting so identical micro-cap volatile tokens
 * cannot crowd out diversified opportunities.
 */
export function rerankWithDiversity(params: {
  candidates: ScannerTokenSummary[];
  topLimit: number;
  discoveryView: DiscoveryViewFilter;
  sortBy: string;
}): {
  selected: ScannerTokenSummary[];
  primaryCount: number;
  excludedOrDumpCount: number;
  uniqueBuckets: number;
} {
  const { candidates, topLimit, discoveryView, sortBy } = params;

  const isDumpOrExcluded = (t: ScannerTokenSummary) =>
    t.discovery_state === 'DUMP / STRUCTURAL WEAKNESS' ||
    t.discovery_state === 'SCAM / SAFETY CONCERN' ||
    t.discovery_state === 'EXCLUDED' ||
    t.discovery_state === 'HIGH RISK';

  const primarySet = candidates.filter(
    (t) => t.discovery_state === 'TOP OPPORTUNITY' || t.discovery_state === 'OPPORTUNITY'
  );
  const watchSet = candidates.filter((t) => t.discovery_state === 'WATCH');
  const dumpOrRiskSet = candidates.filter((t) => isDumpOrExcluded(t));

  let pool: ScannerTokenSummary[] = [];
  if (discoveryView === 'HIGH_RISK_DUMP') {
    pool = [...dumpOrRiskSet];
  } else if (discoveryView === 'WATCH') {
    pool = watchSet.length >= 3 ? watchSet : [...watchSet, ...primarySet];
  } else {
    // PRIMARY view: strictly TOP OPPORTUNITY + OPPORTUNITY; backfill with non-dump WATCH only if scarce
    pool =
      primarySet.length >= Math.min(3, candidates.length)
        ? primarySet
        : [...primarySet, ...watchSet];
  }

  // If primary/watch pool is still empty (e.g. narrow custom search), preserve non-scam fallback only
  if (pool.length === 0 && discoveryView !== 'HIGH_RISK_DUMP') {
    pool = candidates.filter((t) => t.discovery_state !== 'SCAM / SAFETY CONCERN');
  }

  // When sorting by default opportunity score, diversify across market cap/age/regime buckets
  if (sortBy === 'opportunity' && discoveryView !== 'HIGH_RISK_DUMP') {
    const remaining = [...pool];
    const picked: ScannerTokenSummary[] = [];
    const bucketCounts = new Map<string, number>();

    while (remaining.length > 0 && picked.length < topLimit) {
      let bestIdx = 0;
      let bestAdjusted = -Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const tok = remaining[i];
        const bucket = tok.diversity_bucket || 'DEFAULT';
        const seenInBucket = bucketCounts.get(bucket) || 0;
        const tierBonus = tok.discovery_state === 'TOP OPPORTUNITY' ? 6 : 0;
        const diversityPenalty = seenInBucket * 7;
        const adjusted = tok.opportunity_score + tierBonus - diversityPenalty;
        if (adjusted > bestAdjusted) {
          bestAdjusted = adjusted;
          bestIdx = i;
        }
      }

      const [chosen] = remaining.splice(bestIdx, 1);
      picked.push(chosen);
      const b = chosen.diversity_bucket || 'DEFAULT';
      bucketCounts.set(b, (bucketCounts.get(b) || 0) + 1);
    }

    return {
      selected: picked,
      primaryCount: primarySet.length,
      excludedOrDumpCount: dumpOrRiskSet.length,
      uniqueBuckets: new Set(picked.map((t) => t.diversity_bucket || 'DEFAULT')).size,
    };
  }

  const sliced = pool.slice(0, topLimit);
  return {
    selected: sliced,
    primaryCount: primarySet.length,
    excludedOrDumpCount: dumpOrRiskSet.length,
    uniqueBuckets: new Set(sliced.map((t) => t.diversity_bucket || 'DEFAULT')).size,
  };
}
