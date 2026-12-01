import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { estimateSlippageAndExecution, runAutomatedChecklist } from '../server/analytics/checklist.ts';
import { evaluateNoTradeEngine } from '../server/analytics/noTradeEngine.ts';
import { evaluateRiskEngine } from '../server/analytics/riskEngine.ts';
import {
  reconcileScannerSlots,
  validateScannerTokenLifecycle,
} from '../server/analytics/tokenLifecycle.ts';
import { resetDbForTests } from '../server/database/db.ts';
import { runHistoricalBacktest } from '../server/ml/backtest.ts';
import { classifyTokenKind } from '../server/ml/classifier.ts';
import { assertNoTemporalLeakage, buildEngineeredFeatures, CURRENT_FEATURE_VERSION } from '../server/ml/features.ts';
import {
  getMlLearningActivityAndSummary,
  listModelVersions,
  recordHumanOverride,
  rollbackToModelVersion,
  runDailyLearningCycle,
} from '../server/ml/learningPipeline.ts';
import { evaluateTokenDiscovery, rerankWithDiversity } from '../server/analytics/discoveryEngine.ts';
import { buildChartIntelligence, tfToSeconds } from '../server/analytics/chartAnalytics.ts';
import { analyzeHoldersAndWallets } from '../server/analytics/holders.ts';
import { analyzeVolume } from '../server/analytics/volume.ts';
import { buildBubbleMapPayload } from '../server/graph/bubbleMapBuilder.ts';
import { ensureInitialMlData } from '../server/ml/seedHistory.ts';
import { DEFAULT_PRODUCTION_WEIGHTS, runBriggEnsembleModels, trainCandidateWeights } from '../server/ml/models.ts';
import { buildFullTokenAnalysis } from '../server/routes/api.ts';
import { evaluateStrategyIntelligence } from '../shared/strategyIntelligence.ts';
import {
  isValidSolanaAddress,
  sanitizeTextInput,
  ScannerQuerySchema,
  TokenAnalysisQuerySchema,
} from '../server/security/validators.ts';
import {
  BUY_NOTIFICATION_TTL_MS,
  BUY_POPUP_TTL_MS,
  dismissPopupNotificationById,
  getActivePopupNotifications,
  pruneExpiredBuyNotifications,
  removeBuyNotificationById,
  type BuyNotificationItem,
} from '../components/BuyNotificationStack.tsx';
import {
  BRIGG_NOTIFICATION_CATEGORIES,
  BRIGG_SOUND_EVENTS,
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_CHIME_OPTIONS,
  NOTIFICATION_POSITION_OPTIONS,
  sanitizeNotificationPrefs,
} from '../shared/notificationConfig.ts';
import {
  DEFAULT_TUTORIAL_PREFS,
  DEFAULT_TUTORIAL_PROGRESS,
  loadTutorialPrefs,
  loadTutorialProgress,
  SUBTITLE_LANGUAGES,
  TUTORIAL_CHAPTER_CATALOG,
} from '../shared/tutorialCatalog.ts';
import { playBriggEventSound, playPadreNotificationSound } from '../shared/tutorialAudio.ts';
import {
  getAvailableTutorialVoices,
  pickDefaultVoiceURI,
  speakTutorialNarration,
} from '../shared/tutorialSpeech.ts';
import {
  computeMeasureMetrics,
  computeSupplyScale,
  formatChartValue,
} from '../shared/chartHelpers.ts';
import { LAYOUT_PRESETS, sanitizeLayoutState } from '../shared/layoutConfig.ts';
import {
  ACCENT_SWATCH_METAS,
  APP_THEME_PRESETS,
  DEFAULT_APPEARANCE_SETTINGS,
  DEFAULT_TERMINAL_COLORS,
  findMatchingThemePresetId,
  getChartPaletteForTheme,
  isDefaultThemeColors,
  resetDefaultThemeColors,
  sanitizeAppearanceSettings,
  sanitizeThemeColors,
  THEME_MODE_METAS,
} from '../shared/themeConfig.ts';
import {
  assessSlippageRisk,
  buildSimulatedExecutionFeedback,
  computeOrderTicketEstimate,
  DEFAULT_CHART_MARKER_SETTINGS,
  DEFAULT_EXECUTION_SETTINGS,
  extractSolanaCaFromInput,
  filterAndShiftTradeMarkers,
  sanitizeExecutionSettings,
} from '../shared/executionConfig.ts';
import {
  addCustomGlossaryTerm,
  BRIGG_TERMINOLOGY,
  extractGlossaryTermsFromContext,
  mergeGlossaryEntries,
  removeGlossaryTerm,
} from '../shared/terminology.ts';
import { evaluateLiveSignal } from '../shared/liveSignalEngine.ts';
import { evaluatePreDumpRisk } from '../shared/preDumpEngine.ts';
import {
  DEFAULT_LIVE_SIGNAL_SETTINGS,
  sanitizeChartAiOverlaySettings,
  sanitizeChartIndicatorStates,
  sanitizeLiveSignalSettings,
  sanitizeScannerEngineConfig,
  sanitizeSignalEngineThresholds,
} from '../shared/terminalSettings.ts';
import { fetchDexScreenerScannerUniverse } from '../server/connectors/dexscreener/adapter.ts';
import { MEMECOIN_MIN_AGE_MINUTES, SHITCOIN_MAX_AGE_MINUTES, type ScannerTokenSummary } from '../shared/types.ts';
import { INITIAL_FILTER_PRESETS } from '../server/config.ts';
import {
  evaluateWatchlistLossAlert,
  removeWatchlistItem,
  sanitizeWatchlist,
  upsertWatchlistItem,
} from '../shared/watchlistConfig.ts';

describe('Brigg.AI V1 Core Verification Suite', () => {
  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    resetDbForTests();
    ensureInitialMlData();
  });

  it('validates Solana Base58 addresses and rejects injection/invalid strings', () => {
    expect(isValidSolanaAddress('DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263')).toBe(true);
    expect(isValidSolanaAddress('EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm')).toBe(true);
    expect(isValidSolanaAddress('0x1234567890abcdef')).toBe(false);
    expect(isValidSolanaAddress("'; DROP TABLE tokens;--")).toBe(false);
    expect(sanitizeTextInput('<script>alert(1)</script>Hello')).toBe('scriptalert(1)/scriptHello');
  });

  it('enforces strict Temporal Leakage Prevention at prediction time T', () => {
    const T = '2026-11-27T10:00:00.000Z';
    const validFeatures = {
      computed_at_timestamp: '2026-11-27T09:59:58.000Z',
      price_return_1h: 4.5,
      liquidity_to_mc: 0.08,
    };
    expect(assertNoTemporalLeakage(T, validFeatures, ['2026-11-27T09:58:00.000Z']).valid).toBe(true);

    // Reject forbidden future outcome fields
    const leakedByKey = { ...validFeatures, return_pct: 12.4 };
    expect(assertNoTemporalLeakage(T, leakedByKey).valid).toBe(false);

    // Reject future observation timestamp > T
    const leakedByTime = assertNoTemporalLeakage(T, validFeatures, ['2026-11-27T10:05:00.000Z']);
    expect(leakedByTime.valid).toBe(false);
  });

  it('computes Slippage using (Expected Price - Executed Price) / Expected Price', () => {
    const slip = estimateSlippageAndExecution({
      priceUsd: 1.0,
      liquidityUsd: 20_000,
      positionSizeUsd: 2_000,
      executionQualityBase: 75,
    });
    expect(slip.estimated_executed_price_usd).toBeGreaterThan(slip.expected_price_usd);
    expect(slip.slippage_pct).toBeLessThan(0); // Buy executed above expected spot
    expect(slip.price_impact_pct).toBeGreaterThan(10);
    expect(slip.warning).toBeDefined();
  });

  it('triggers No-Trade Engine on insufficient liquidity, stale data, or honeypot flags', () => {
    const res = evaluateNoTradeEngine({
      mode: 'SHITCOIN',
      liquidity: {
        current_liquidity_usd: 4200,
        historical_liquidity_1h_ago_usd: 6000,
        liquidity_growth_1h_pct: -30,
        liquidity_change_during_pumps_pct: 5,
        liquidity_change_during_dumps_pct: -20,
        liquidity_to_mc_ratio: 0.01,
        liquidity_to_volume_ratio: 0.1,
        lp_status: 'UNLOCKED',
        lp_concentration_pct: 90,
        estimated_exit_capacity_usd: 200,
        liquidity_risk_score: 88,
        execution_quality_score: 18,
        data_quality_score: 35,
        reasons: [],
        data_status: 'MOCK',
      },
      volume: {
        windows: [],
        reported_volume_24h_usd: 50000,
        estimated_organic_pct: 22,
        possible_automated_pct: 78,
        volume_acceleration_pct: 0,
        volume_decay_pct: 0,
        volume_to_mc_ratio: 1,
        volume_to_liquidity_ratio: 12,
        volume_per_holder_usd: 100,
        price_volume_relationship: 'Range / Neutral',
        anomalies: {
          wash_trading_risk: 'HIGH',
          bot_activity_score: 82,
          abnormal_trade_frequency: true,
          repeated_trade_sizes_pct: 45,
          unique_wallet_volume_divergence: 12,
          evidence_note: 'test',
        },
        volume_quality_score: 24,
        confidence: 0.4,
        reasons: [],
        data_status: 'MOCK',
      },
      holders: {
        holder_count: 100,
        holder_growth_1h_pct: -5,
        holder_growth_24h_pct: 0,
        top_10_concentration_pct: 62,
        top_20_concentration_pct: 75,
        top_50_concentration_pct: 90,
        largest_wallet_pct: 25,
        sniper_analysis: {
          suspected_snipers: 10,
          supply_pct: 32,
          exposure_band: 'HIGH (>25%)',
          avg_entry_delay_sec: 2,
          exited_pct: 10,
          behavior: 'Holding',
          heuristic_note: '',
        },
        insider_analysis: {
          exposure_score: 75,
          suspected_wallets: 3,
          supply_pct: 18,
          behavior: 'Distributing',
          evidence: [],
        },
        bundle_analysis: { cluster_count: 2, combined_supply_pct: 28, clusters: [] },
        red_flags: [],
        wallets: [],
        edges: [],
        distribution_health_score: 15,
        data_status: 'MOCK',
      },
      risk: {
        liquidity_risk: 88,
        holder_risk: 85,
        dev_risk: 70,
        contract_risk: 65,
        bot_volume_risk: 82,
        social_risk: 60,
        overall_risk: 89,
        honeypot_flags: ['Mint authority active'],
        rug_indicators: ['Liquidity Rug Risk'],
        reasons: [],
        safety_disclaimer: 'Never 100% safe',
      },
      slippage: {
        position_size_usd: 1500,
        expected_price_usd: 0.01,
        estimated_executed_price_usd: 0.014,
        price_impact_pct: 28,
        slippage_pct: -40,
        sign_convention_note: '',
        priority_fee_sol: 0.002,
        exit_liquidity_usd: 200,
        execution_quality_score: 15,
      },
      regime: {
        regime: 'Low Liquidity',
        confidence: 0.6,
        sol_24h_change_pct: -2,
        sol_volatility_pct: 8,
        meme_sector_momentum: 30,
        market_breadth_pct: 30,
        risk_appetite_score: 30,
        explanation: '',
        data_status: 'MOCK',
      },
      conflicts: [],
      freshnessSeconds: 240,
      confidencePct: 30,
      modelDisagreement: 40,
    });

    expect(res.triggered).toBe(true);
    expect(res.headline).toContain('NO-TRADE');
    expect(res.triggers.length).toBeGreaterThanOrEqual(5);
  });

  it('never declares a token 100% safe in Risk Engine', () => {
    const risk = evaluateRiskEngine({
      forensics: {
        address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
        symbol: 'BONK',
        name: 'Bonk',
        chain: 'solana',
        creator_deployer: 'abc',
        creation_timestamp: new Date().toISOString(),
        age_minutes: 5000,
        token_type: 'SPL',
        launch_platform: 'Raydium',
        deployment_platform: 'Raydium',
        initial_liquidity_usd: 100000,
        current_liquidity_usd: 10000000,
        liquidity_source: 'Raydium',
        market_cap_usd: 1000000000,
        fdv_usd: 1000000000,
        price_usd: 0.00002,
        price_change_5m: 1,
        price_change_1h: 2,
        price_change_6h: 3,
        price_change_24h: 4,
        volume_24h_usd: 5000000,
        trading_pairs: [],
        primary_dex: 'raydium',
        migration_status: 'MIGRATED',
        migration_history: [],
        current_trading_venue: 'raydium',
        social_links: {},
        contract_attributes: {
          mint_authority_revoked: true,
          freeze_authority_revoked: true,
          mutable_metadata: false,
          sell_restriction_detected: false,
          transfer_fee_bps: 0,
          data_status: 'REAL',
        },
        lifecycle_timeline: [],
        data_status: 'REAL',
      },
      liquidity: {
        current_liquidity_usd: 10000000,
        historical_liquidity_1h_ago_usd: 9900000,
        liquidity_growth_1h_pct: 1,
        liquidity_change_during_pumps_pct: 2,
        liquidity_change_during_dumps_pct: -1,
        liquidity_to_mc_ratio: 0.01,
        liquidity_to_volume_ratio: 2,
        lp_status: 'BURNED',
        lp_concentration_pct: 0,
        estimated_exit_capacity_usd: 400000,
        liquidity_risk_score: 10,
        execution_quality_score: 95,
        data_quality_score: 95,
        reasons: [],
        data_status: 'REAL',
      },
      volume: {
        windows: [],
        reported_volume_24h_usd: 5000000,
        estimated_organic_pct: 80,
        possible_automated_pct: 20,
        volume_acceleration_pct: 15,
        volume_decay_pct: 0,
        volume_to_mc_ratio: 0.005,
        volume_to_liquidity_ratio: 0.5,
        volume_per_holder_usd: 100,
        price_volume_relationship: 'Price UP + Volume UP (Momentum Confirmation)',
        anomalies: {
          wash_trading_risk: 'LOW',
          bot_activity_score: 15,
          abnormal_trade_frequency: false,
          repeated_trade_sizes_pct: 8,
          unique_wallet_volume_divergence: 0,
          evidence_note: '',
        },
        volume_quality_score: 88,
        confidence: 0.9,
        reasons: [],
        data_status: 'REAL',
      },
      holders: {
        holder_count: 50000,
        holder_growth_1h_pct: 2,
        holder_growth_24h_pct: 5,
        top_10_concentration_pct: 12,
        top_20_concentration_pct: 18,
        top_50_concentration_pct: 25,
        largest_wallet_pct: 3,
        sniper_analysis: {
          suspected_snipers: 2,
          supply_pct: 3,
          exposure_band: 'LOWER (<15%)',
          avg_entry_delay_sec: 3,
          exited_pct: 90,
          behavior: 'Mixed',
          heuristic_note: '',
        },
        insider_analysis: {
          exposure_score: 10,
          suspected_wallets: 0,
          supply_pct: 1,
          behavior: 'Holding',
          evidence: [],
        },
        bundle_analysis: { cluster_count: 0, combined_supply_pct: 2, clusters: [] },
        red_flags: [],
        wallets: [],
        edges: [],
        distribution_health_score: 90,
        data_status: 'REAL',
      },
      social: {
        platforms: [],
        social_momentum_score: 75,
        narrative_strength_score: 70,
        social_organicity_estimate_pct: 82,
        community_activity_score: 80,
        social_risk_score: 18,
        narrative: {
          primary_theme: 'Animal',
          stage: 'Mature',
          virality_score: 70,
          controversy_score: 20,
          novelty_score: 40,
          social_acceleration_pct: 10,
          price_extension_note: '',
        },
        paid_vs_organic: {
          classification: 'ORGANIC_DOMINANT',
          paid_boost_detected: false,
          organic_discovery_pct: 82,
          note: '',
        },
        reasons: [],
        data_status: 'MOCK',
      },
    });
    expect(risk.overall_risk).toBeGreaterThan(0);
    expect(risk.safety_disclaimer.toLowerCase()).toContain('never');
  });

  it('runs Backtesting simulation with slippage/fees and explicit BACKTEST label', () => {
    const bt = runHistoricalBacktest({
      mode: 'SHITCOIN',
      horizon: '15M',
      position_size_usd: 1500,
      min_opportunity_score: 60,
      max_risk_score: 80,
      slippage_bps: 100,
      priority_fee_usd: 1.0,
      min_liquidity_usd: 10000,
    });
    expect(bt.label).toBe('BACKTEST');
    expect(bt.trades_count).toBeGreaterThan(0);
    expect(bt.equity_curve.length).toBe(bt.trades_count);
  });

  it('auto-rejects degraded candidate models and supports Rollback in Learning Pipeline', () => {
    const rejectedRun = runDailyLearningCycle(true);
    expect(rejectedRun.promoted).toBe(false);
    expect(rejectedRun.candidate.decision).toBe('REJECTED');

    const promotedRun = runDailyLearningCycle(false);
    expect(promotedRun.promoted).toBe(true);
    expect(promotedRun.candidate.decision).toBe('PROMOTED');

    const rolled = rollbackToModelVersion('v1.3');
    expect(rolled.is_production).toBe(true);
    const all = listModelVersions();
    expect(all.find((v) => v.version === 'v1.3')?.is_production).toBe(true);
  });

  it('records Human Overrides separately and excludes them from automatic training labels', () => {
    const ovr = recordHumanOverride({
      token_address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      symbol: 'BONK',
      model_state: 'WATCH',
      user_decision: 'MANUAL_SKIP',
      reason: 'Waiting for pullback to VWAP',
    });
    expect(ovr.excluded_from_auto_labels).toBe(true);
  });

  it('builds finite 2D/3D Holder Bubble Map geometry, proportional radii, and valid edges', () => {
    const holders = analyzeHoldersAndWallets({
      primaryMarket: {
        provider: 'dexscreener',
        address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
        symbol: 'BONK',
        name: 'Bonk',
        price_usd: 0.00002,
        price_change_5m: 0.5,
        price_change_1h: 2.1,
        price_change_6h: 4.5,
        price_change_24h: 8.2,
        liquidity_usd: 4_500_000,
        market_cap_usd: 1_200_000_000,
        fdv_usd: 1_200_000_000,
        volume_5m_usd: 45_000,
        volume_1h_usd: 520_000,
        volume_6h_usd: 2_100_000,
        volume_24h_usd: 12_000_000,
        buys_5m: 35,
        sells_5m: 20,
        buys_1h: 320,
        sells_1h: 210,
        buys_24h: 4200,
        sells_24h: 3500,
        holder_count: 15000,
        top_10_pct: 22.5,
        sniper_pct: 9.4,
        insider_pct: 4.2,
        bundle_pct: 8.6,
        dev_pct: 1.5,
        dex: 'raydium',
        pair_address: 'pair_123',
        quote_symbol: 'SOL',
        pair_created_at_ms: Date.now() - 86_400_000 * 30,
        pairs: [],
        socials: {},
        paid_boost_active: false,
        boost_amount: 0,
        meta: {
          source: 'dexscreener',
          source_timestamp: new Date().toISOString(),
          ingestion_timestamp: new Date().toISOString(),
          freshness_seconds: 2,
          confidence: 0.9,
          data_status: 'REAL',
        },
      },
      marketFeeds: [],
      socialFeeds: [],
      conflicts: [],
      allMeta: [],
      overallStatus: 'REAL',
      avgFreshnessSeconds: 2,
      ingestionDelayMs: 40,
    });

    const graph = buildBubbleMapPayload(holders);
    expect(graph.nodes.length).toBeGreaterThanOrEqual(12);
    expect(graph.edges.length).toBeGreaterThanOrEqual(5);
    expect(graph.clusters.length).toBeGreaterThanOrEqual(2);

    const nodeIds = new Set(graph.nodes.map((n) => n.id));
    for (const n of graph.nodes) {
      expect(Number.isFinite(n.x2d)).toBe(true);
      expect(Number.isFinite(n.y2d)).toBe(true);
      expect(Number.isFinite(n.x3d)).toBe(true);
      expect(Number.isFinite(n.y3d)).toBe(true);
      expect(Number.isFinite(n.z3d)).toBe(true);
      expect(n.radius).toBeGreaterThan(0);
      expect(n.radius_usd).toBeGreaterThan(0);
    }
    for (const e of graph.edges) {
      expect(nodeIds.has(e.source)).toBe(true);
      expect(nodeIds.has(e.target)).toBe(true);
    }
  });

  it('clamps workspace panel sizes and sanitizes persisted layout tabs', () => {
    const sanitized = sanitizeLayoutState({
      presetId: 'CUSTOM',
      leftWidth: 9999,
      rightWidth: 20,
      chartHeight: -50,
      showScanner: false,
      openTabs: ['GRAPH', 'ANALYSIS', 'INVALID_TAB_ID'],
      activeTab: 'INVALID_TAB_ID',
    });

    expect(sanitized.leftWidth).toBe(460);
    expect(sanitized.rightWidth).toBe(250);
    expect(sanitized.chartHeight).toBe(200);
    expect(sanitized.showScanner).toBe(false);
    expect(sanitized.density).toBe('COMPACT');
    expect(sanitized.scannerSide).toBe('LEFT');
    expect(sanitized.openTabs).toEqual(['GRAPH', 'ANALYSIS']);
    expect(sanitized.activeTab).toBe('GRAPH');

    const customizedLayout = sanitizeLayoutState({
      density: 'COMFORTABLE',
      scannerSide: 'RIGHT',
    });
    expect(customizedLayout.density).toBe('COMFORTABLE');
    expect(customizedLayout.scannerSide).toBe('RIGHT');

    expect(LAYOUT_PRESETS.CHART_FOCUS.chartHeight).toBeGreaterThan(LAYOUT_PRESETS.DEFAULT.chartHeight);
    expect(LAYOUT_PRESETS.ANALYSIS_FOCUS.openTabs).toContain('ANALYSIS');
    expect(LAYOUT_PRESETS.DEFAULT.openTabs).toContain('HOLDERS');
    expect(LAYOUT_PRESETS.DEFAULT.openTabs).toContain('SOCIAL_TRACKER');

    const withSocial = sanitizeLayoutState({
      openTabs: ['SOCIAL_TRACKER', 'HOLDERS', 'GRAPH'],
      activeTab: 'SOCIAL_TRACKER',
    });
    expect(withSocial.openTabs).toEqual(['SOCIAL_TRACKER', 'HOLDERS', 'GRAPH']);
    expect(withSocial.activeTab).toBe('SOCIAL_TRACKER');
  });

  it('supports 1S candlestick timeframe and scanner refresh validation', () => {
    expect(tfToSeconds('1S')).toBe(1);
    const tq = TokenAnalysisQuerySchema.safeParse({ timeframe: '1S' });
    expect(tq.success).toBe(true);
    const sq = ScannerQuerySchema.safeParse({ refresh: 'true' });
    expect(sq.success).toBe(true);

    const chart = buildChartIntelligence(
      {
        primaryMarket: {
          provider: 'dexscreener',
          address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
          symbol: 'BONK',
          name: 'Bonk',
          price_usd: 0.000024,
          price_change_5m: 1.5,
          price_change_1h: 4.2,
          price_change_6h: 8.1,
          price_change_24h: 12.0,
          liquidity_usd: 5_000_000,
          market_cap_usd: 1_500_000_000,
          fdv_usd: 1_500_000_000,
          volume_5m_usd: 120_000,
          volume_1h_usd: 900_000,
          volume_6h_usd: 4_200_000,
          volume_24h_usd: 22_000_000,
          buys_5m: 60,
          sells_5m: 42,
          buys_1h: 520,
          sells_1h: 410,
          buys_24h: 8200,
          sells_24h: 7100,
          dex: 'raydium',
          pair_address: 'pair_1s',
          quote_symbol: 'SOL',
          pair_created_at_ms: Date.now() - 86_400_000,
          pairs: [],
          socials: {},
          paid_boost_active: false,
          boost_amount: 0,
          meta: {
            source: 'dexscreener',
            source_timestamp: new Date().toISOString(),
            ingestion_timestamp: new Date().toISOString(),
            freshness_seconds: 1,
            confidence: 0.9,
            data_status: 'REAL',
          },
        },
        marketFeeds: [],
        socialFeeds: [],
        conflicts: [],
        allMeta: [],
        overallStatus: 'REAL',
        avgFreshnessSeconds: 1,
        ingestionDelayMs: 25,
      },
      '1S'
    );

    expect(chart.timeframe).toBe('1S');
    expect(chart.candles.length).toBe(90);
    expect(chart.candles[1].time - chart.candles[0].time).toBe(1);
    expect(chart.pump_dump_outlook.pump_probability_pct).toBeGreaterThanOrEqual(12);
    expect(chart.pump_dump_outlook.dump_probability_pct).toBeGreaterThanOrEqual(12);
    expect(chart.pump_dump_outlook.sniper_entry_price).toBeGreaterThan(0);
    expect(chart.pump_dump_outlook.sniper_exit_price).toBeGreaterThan(0);
    expect(chart.pump_dump_outlook.dump_invalidation_price).toBeGreaterThan(0);
    expect(Array.isArray(chart.sniper_signals)).toBe(true);
  });

  it('shows pop-ups on screen for 2.5s, retains them in notification bar for 2m, and supports position prefs & deletion', () => {
    expect(BUY_POPUP_TTL_MS).toBe(2_500);
    expect(BUY_NOTIFICATION_TTL_MS).toBe(120_000);

    const start = 1_700_000_000_000;
    const itemA: BuyNotificationItem = {
      id: 'buy_1',
      address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      symbol: 'BONK',
      price_usd: 0.000024,
      amount_usd: 1200,
      maker_short: '7xKp...3mQa',
      source: 'LIVE_DEXSCREENER',
      created_at_ms: start,
      popup_expires_at_ms: start + BUY_POPUP_TTL_MS,
      expires_at_ms: start + BUY_NOTIFICATION_TTL_MS,
    };
    const itemB: BuyNotificationItem = {
      ...itemA,
      id: 'buy_2',
      created_at_ms: start + 30_000,
      popup_expires_at_ms: start + 30_000 + BUY_POPUP_TTL_MS,
      expires_at_ms: start + 30_000 + BUY_NOTIFICATION_TTL_MS,
    };

    // Screen pop-up is visible at +2.0s and hides at +2.5s while staying in the 2m bar
    expect(getActivePopupNotifications([itemA], start + 2_000)).toHaveLength(1);
    expect(getActivePopupNotifications([itemA], start + 2_500)).toHaveLength(0);
    expect(pruneExpiredBuyNotifications([itemA], start + 2_500)).toHaveLength(1);

    // Dismissing pop-up hides it from screen early without deleting from 2m bar
    const dismissed = dismissPopupNotificationById([itemA], 'buy_1');
    expect(getActivePopupNotifications(dismissed, start + 1_000)).toHaveLength(0);
    expect(pruneExpiredBuyNotifications(dismissed, start + 60_000)).toHaveLength(1);

    // Notification bar keeps items for 2 minutes (120s)
    expect(pruneExpiredBuyNotifications([itemA, itemB], start + 119_000)).toHaveLength(2);
    expect(pruneExpiredBuyNotifications([itemA, itemB], start + 120_000).map((x) => x.id)).toEqual(['buy_2']);

    // Manual deletion removes target from both pop-up and 2m bar immediately
    expect(removeBuyNotificationById([itemA, itemB], 'buy_2').map((x) => x.id)).toEqual(['buy_1']);

    // Validates 6 screen positions, maxVisible/duration/autoDismissRelated, 9 Brigg categories, 8 event sounds & 9 chimes
    expect(NOTIFICATION_POSITION_OPTIONS.map((p) => p.id)).toEqual([
      'TOP_LEFT',
      'TOP_CENTER',
      'TOP_RIGHT',
      'BOTTOM_LEFT',
      'BOTTOM_CENTER',
      'BOTTOM_RIGHT',
    ]);
    expect(BRIGG_NOTIFICATION_CATEGORIES).toHaveLength(9);
    expect(BRIGG_SOUND_EVENTS).toHaveLength(8);
    expect(NOTIFICATION_CHIME_OPTIONS).toHaveLength(9);
    expect(NOTIFICATION_CHIME_OPTIONS.map((c) => c.id)).toEqual([
      'PADRE_DOUBLE',
      'TRENCH_PING',
      'SNIPER_CHORD',
      'COIN_DROP',
      'ALPHA_CHIME',
      'STEALTH_TICK',
      'DRAGON',
      'WIND',
      'GUNSHOT',
    ]);
    expect(sanitizeNotificationPrefs({ position: 'TOP_CENTER', popupsEnabled: false })).toEqual({
      ...DEFAULT_NOTIFICATION_PREFS,
      position: 'TOP_CENTER',
      popupsEnabled: false,
    });
    expect(sanitizeNotificationPrefs({ position: 'BOTTOM_CENTER' }).position).toBe('BOTTOM_CENTER');
    expect(
      sanitizeNotificationPrefs({
        position: 'INVALID_POS',
        maxVisible: 99,
        displayDurationMs: 25_000,
        autoDismissRelated: false,
        soundEnabled: false,
        soundVolume: 4,
        chimeId: 'DRAGON',
        categories: { SCAM_RUG_DETECTION: false } as never,
        eventSounds: {
          BUY_SIGNAL: { mode: 'CUSTOM', chimeId: 'DRAGON', customAudioUrl: 'javascript:alert(1)' },
          RISK_WARNING: { mode: 'NONE', chimeId: 'WIND' },
        } as never,
      })
    ).toMatchObject({
      position: 'BOTTOM_RIGHT',
      popupsEnabled: true,
      maxVisible: 5,
      displayDurationMs: 10_000,
      autoDismissRelated: false,
      soundEnabled: false,
      soundVolume: 1,
      chimeId: 'DRAGON',
      categories: {
        ...DEFAULT_NOTIFICATION_PREFS.categories,
        SCAM_RUG_DETECTION: false,
      },
      eventSounds: {
        BUY_SIGNAL: { mode: 'BRIGG_DEFAULT', chimeId: 'DRAGON' },
        RISK_WARNING: { mode: 'NONE', chimeId: 'WIND' },
      },
    });
    expect(sanitizeNotificationPrefs({ chimeId: 'WIND' }).chimeId).toBe('WIND');
    expect(sanitizeNotificationPrefs({ chimeId: 'GUNSHOT' }).chimeId).toBe('GUNSHOT');
    expect(
      sanitizeNotificationPrefs({ chimeId: 'UNKNOWN_CHIME' as never }).chimeId
    ).toBe('PADRE_DOUBLE');

    // Auto-dismiss related notifications for same token or category
    const relatedOther: BuyNotificationItem = {
      ...itemA,
      id: 'buy_related',
      category: 'TRADING_EVENTS',
    };
    const unrelated: BuyNotificationItem = {
      ...itemA,
      id: 'disc_other',
      address: 'So11111111111111111111111111111111111111112',
      symbol: 'SOL',
      category: 'TOKEN_DISCOVERY',
    };
    const clearedRelated = dismissPopupNotificationById(
      [itemA, relatedOther, unrelated],
      'buy_1',
      true
    );
    expect(getActivePopupNotifications(clearedRelated, start + 1_000).map((x) => x.id)).toEqual([
      'disc_other',
    ]);

    for (const chime of NOTIFICATION_CHIME_OPTIONS) {
      expect(() =>
        playPadreNotificationSound({ chimeId: chime.id, volume: 0.7, bypassThrottle: true })
      ).not.toThrow();
    }
    expect(
      playBriggEventSound({
        prefs: sanitizeNotificationPrefs({ eventSounds: { RISK_WARNING: { mode: 'NONE', chimeId: 'WIND' } } as never }),
        eventKey: 'RISK_WARNING',
        bypassThrottle: true,
      })
    ).toBe(false);

    const notifUiSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/NotificationSettingsControls.tsx'),
      'utf-8'
    );
    expect(notifUiSrc).toContain('Notification Ringtone');
    expect(notifUiSrc).toContain('Popup Position');
    expect(notifUiSrc).toContain('setRingtoneOpen(false)');
    expect(notifUiSrc).toContain('setPositionOpen(false)');
    expect(notifUiSrc).toContain('BRIGG_NOTIFICATION_CATEGORIES');
    expect(notifUiSrc).toContain('BRIGG_SOUND_EVENTS');

    const settingsModalSrc = fs.readFileSync(
      path.resolve(process.cwd(), 'src/components/SettingsObservabilityModal.tsx'),
      'utf-8'
    );
    for (const tabId of ['DISPLAY', 'TRADING', 'AI_ML', 'ALERTS', 'DISCOVERY', 'DATA']) {
      expect(settingsModalSrc).toContain(`'${tabId}'`);
    }
  });

  it('scales Y-axis between Token Price and Market Cap and computes Measure Rule percentage move', () => {
    const supply = computeSupplyScale(0.002, 2_000_000);
    expect(supply).toBe(1_000_000_000);
    expect(formatChartValue(0.002 * supply, 'MC')).toBe('$2.00M');
    expect(formatChartValue(0.002, 'PRICE')).toBe('$0.002000');

    const measure = computeMeasureMetrics(
      { time: 1_700_000_000, price: 0.002 },
      { time: 1_700_000_900, price: 0.0025 },
      60,
      supply
    );
    expect(measure.pctChange).toBeCloseTo(25, 5);
    expect(measure.valueDelta).toBeCloseTo(500_000, 3);
    expect(measure.barsCount).toBe(15);
    expect(measure.durationLabel).toBe('15m');
  });

  it('validates default terminal color scheme and resets custom colors to defaults', () => {
    expect(DEFAULT_TERMINAL_COLORS).toEqual({
      bgCanvas: '#07080C',
      bgSurface: '#0C0E14',
      borderColor: '#1E2330',
      accentColor: '#7C5CFF',
      bullColor: '#00E599',
      bearColor: '#FF4D6A',
    });
    expect(isDefaultThemeColors(DEFAULT_TERMINAL_COLORS)).toBe(true);

    const custom = sanitizeThemeColors({
      bgCanvas: '#111827',
      accentColor: 'not-a-hex',
      bullColor: '#22c55e',
    });
    expect(custom.bgCanvas).toBe('#111827');
    expect(custom.accentColor).toBe(DEFAULT_TERMINAL_COLORS.accentColor);
    expect(custom.bullColor).toBe('#22C55E');
    expect(isDefaultThemeColors(custom)).toBe(false);

    const reset = resetDefaultThemeColors();
    expect(reset).toEqual(DEFAULT_TERMINAL_COLORS);
    expect(isDefaultThemeColors(reset)).toBe(true);
    expect(APP_THEME_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(findMatchingThemePresetId(APP_THEME_PRESETS[1].colors)).toBe(APP_THEME_PRESETS[1].id);
  });

  it('auto-updates Glossary with newly encountered terms and supports adding custom words', () => {
    const detected = extractGlossaryTermsFromContext({
      analysis: null,
      socialEvents: [
        {
          id: 'ev_1',
          platform: 'x',
          author: '@desk',
          channel: 'Solana CT',
          text: '$BONK holding above VWAP after CTO and high MCap breakout!',
          sentiment: 'BULLISH',
          engagement: 50,
          organicity: 'ORGANIC',
          timestamp_ms: Date.now(),
          data_status: 'MOCK',
        },
      ],
    });
    expect(detected.length).toBeGreaterThanOrEqual(3);
    const merged = mergeGlossaryEntries(BRIGG_TERMINOLOGY, detected);
    expect(merged.addedCount).toBeGreaterThanOrEqual(3);
    expect(merged.entries.some((e) => e.term.includes('VWAP') && e.source === 'AUTO_DETECTED')).toBe(true);

    const withCustom = addCustomGlossaryTerm(merged.entries, {
      term: 'Liquidity Sweep',
      definition: 'Sharp wick below support stops before rapid reversal.',
    });
    expect(withCustom[0].term).toBe('Liquidity Sweep');
    expect(withCustom[0].source).toBe('CUSTOM');

    const afterRemove = removeGlossaryTerm(withCustom, 'Liquidity Sweep');
    expect(afterRemove.some((e) => e.term === 'Liquidity Sweep')).toBe(false);
  });

  it('classifies Shitcoins (<=3d) vs Memecoins (>1 month) and resolves 3d-30d transition via ML', () => {
    const youngShitcoin = classifyTokenKind({
      age_minutes: 180,
      market_cap_usd: 145_000,
      liquidity_usd: 28_000,
      holder_count: 620,
      sniper_pct: 22,
      bundle_pct: 14,
      migration_status: 'NOT_MIGRATED',
      volume_24h_usd: 420_000,
      active_mode: 'SHITCOIN',
    });
    expect(youngShitcoin.initial_rule_class).toBe('SHITCOIN');
    expect(youngShitcoin.classified_mode).toBe('SHITCOIN');
    expect(youngShitcoin.matches_active_mode).toBe(true);
    expect(youngShitcoin.ml_shitcoin_prob_pct).toBeGreaterThanOrEqual(66);

    const threeDayEdge = classifyTokenKind({
      age_minutes: SHITCOIN_MAX_AGE_MINUTES,
      market_cap_usd: 400_000,
      liquidity_usd: 45_000,
      holder_count: 1100,
      sniper_pct: 15,
      bundle_pct: 10,
      migration_status: 'MIGRATED',
      volume_24h_usd: 600_000,
      active_mode: 'MEMECOIN',
    });
    expect(threeDayEdge.classified_mode).toBe('SHITCOIN');
    expect(threeDayEdge.matches_active_mode).toBe(false);

    const monthPlusMeme = classifyTokenKind({
      age_minutes: MEMECOIN_MIN_AGE_MINUTES + 1440,
      market_cap_usd: 95_000_000,
      liquidity_usd: 3_200_000,
      holder_count: 42_000,
      sniper_pct: 4,
      bundle_pct: 3,
      migration_status: 'MIGRATED',
      volume_24h_usd: 14_000_000,
      active_mode: 'MEMECOIN',
    });
    expect(monthPlusMeme.initial_rule_class).toBe('MEMECOIN');
    expect(monthPlusMeme.classified_mode).toBe('MEMECOIN');
    expect(monthPlusMeme.matches_active_mode).toBe(true);
    expect(monthPlusMeme.ml_memecoin_prob_pct).toBeGreaterThanOrEqual(68);

    // 14-day transition token with weak LP & high snipers vs mature LP & holders
    const transitionWeak = classifyTokenKind({
      age_minutes: 10 * 1440,
      market_cap_usd: 180_000,
      liquidity_usd: 18_000,
      holder_count: 500,
      sniper_pct: 28,
      bundle_pct: 20,
      migration_status: 'NOT_MIGRATED',
      volume_24h_usd: 500_000,
      active_mode: 'SHITCOIN',
    });
    expect(transitionWeak.initial_rule_class).toBe('TRANSITION');
    expect(transitionWeak.classified_mode).toBe('SHITCOIN');

    const transitionMature = classifyTokenKind({
      age_minutes: 22 * 1440,
      market_cap_usd: 45_000_000,
      liquidity_usd: 1_800_000,
      holder_count: 19_000,
      sniper_pct: 5,
      bundle_pct: 4,
      migration_status: 'MIGRATED',
      volume_24h_usd: 4_500_000,
      active_mode: 'MEMECOIN',
    });
    expect(transitionMature.initial_rule_class).toBe('TRANSITION');
    expect(transitionMature.classified_mode).toBe('MEMECOIN');
  });

  it('evaluates Live Signal (BUY / SELL / PARTIAL SELL / DUMP RISK / WAIT) strictly from market features and defaults ON', () => {
    expect(DEFAULT_LIVE_SIGNAL_SETTINGS.enabled).toBe(true);
    expect(sanitizeLiveSignalSettings({}).enabled).toBe(true);
    expect(sanitizeLiveSignalSettings({ enabled: false }).enabled).toBe(false);
    expect(sanitizeChartAiOverlaySettings({ pumpDumpLabels: false }).pumpDumpLabels).toBe(false);
    expect(sanitizeChartAiOverlaySettings({}).liveSignal).toBe(true);

    const buySig = evaluateLiveSignal({
      mode: 'SHITCOIN',
      price_usd: 0.0042,
      price_change_5m: 6.4,
      price_change_1h: 18.2,
      buys_5m: 82,
      sells_5m: 26,
      buys_1h: 410,
      sells_1h: 190,
      liquidity_usd: 65_000,
      liquidity_growth_1h_pct: 8.5,
      volume_acceleration_pct: 42,
      volatility_pct: 4.1,
      rsi14: 61,
      ema9: 0.0041,
      ema21: 0.0038,
      vwap: 0.0039,
      support_level: 0.0037,
      resistance_level: 0.0048,
      execution_quality: 78,
      sniper_pct: 11,
      bundle_pct: 7,
      social_momentum: 74,
      market_regime_score: 0.72,
      trigger_source: 'LIVE_MARKET_TICK',
    });
    expect(buySig.signal).toBe('BUY');
    expect(buySig.confidence_pct).toBeGreaterThanOrEqual(50);
    expect(buySig.reasons.length).toBeGreaterThanOrEqual(2);
    expect(buySig.trigger_source).toBe('LIVE_MARKET_TICK');

    const sellSig = evaluateLiveSignal({
      mode: 'SHITCOIN',
      price_usd: 0.0018,
      price_change_5m: -8.5,
      price_change_1h: -24.0,
      buys_5m: 14,
      sells_5m: 68,
      buys_1h: 110,
      sells_1h: 340,
      liquidity_usd: 6_500,
      liquidity_growth_1h_pct: -22,
      volume_acceleration_pct: -15,
      volatility_pct: 11.4,
      rsi14: 38,
      ema9: 0.0019,
      ema21: 0.0022,
      vwap: 0.0021,
      support_level: 0.0019,
      resistance_level: 0.0024,
      execution_quality: 28,
      sniper_pct: 28,
      bundle_pct: 22,
      social_momentum: 30,
      market_regime_score: 0.2,
      trigger_source: 'LIVE_MARKET_TICK',
    });
    expect(sellSig.signal).toBe('SELL');
    expect(sellSig.reasons.some((r) => r.direction === '-')).toBe(true);

    const partialSig = evaluateLiveSignal({
      mode: 'MEMECOIN',
      price_usd: 1.01,
      price_change_5m: 0.4,
      price_change_1h: 12.0,
      buys_5m: 26,
      sells_5m: 31,
      buys_1h: 220,
      sells_1h: 240,
      liquidity_usd: 220_000,
      liquidity_growth_1h_pct: 0,
      volume_acceleration_pct: 5,
      volatility_pct: 4.5,
      rsi14: 76,
      ema9: 1.0,
      ema21: 0.99,
      vwap: 1.0,
      support_level: 0.9,
      resistance_level: 1.015,
      execution_quality: 74,
      sniper_pct: 8,
      bundle_pct: 6,
      social_momentum: 55,
      market_regime_score: 0.55,
      trigger_source: 'INITIAL_ANALYSIS',
    });
    expect(partialSig.signal).toBe('PARTIAL SELL');
  });

  it('validates scanner token lifecycle and replaces invalid or stale slots cleanly', () => {
    const preset = INITIAL_FILTER_PRESETS.find((p) => p.id === 'GENERAL')!;
    const makeSummary = (overrides: Partial<ScannerTokenSummary>): ScannerTokenSummary => ({
      address: 'So11111111111111111111111111111111111111112',
      symbol: 'TEST',
      name: 'Test Token',
      chain: 'solana',
      age_minutes: 120,
      price_usd: 0.01,
      price_change_5m: 2,
      price_change_1h: 8,
      market_cap_usd: 120_000,
      liquidity_usd: 25_000,
      volume_24h_usd: 95_000,
      holder_count: 450,
      top_10_pct: 18,
      sniper_pct: 12,
      insider_exposure: 15,
      bundle_pct: 8,
      migration_status: 'NOT_MIGRATED',
      social_momentum: 60,
      holder_growth_1h_pct: 4,
      opportunity_score: 68,
      risk_score: 42,
      confidence_pct: 71,
      execution_quality: 74,
      action_state: 'WATCH',
      classification: classifyTokenKind({
        age_minutes: 120,
        market_cap_usd: 120_000,
        liquidity_usd: 25_000,
        holder_count: 450,
        sniper_pct: 12,
        bundle_pct: 8,
        migration_status: 'NOT_MIGRATED',
        volume_24h_usd: 95_000,
        active_mode: 'SHITCOIN',
      }),
      ranking_explanation: 'test',
      has_source_conflict: false,
      data_status: 'REAL',
      freshness_seconds: 5,
      active_providers: ['dexscreener'],
      ...overrides,
    });

    const validQuiet = makeSummary({ symbol: 'QUIET', price_change_5m: 0, volume_24h_usd: 20_000 });
    const staleTok = makeSummary({
      address: 'StaleAddr1111111111111111111111111111111111',
      symbol: 'STALE',
      freshness_seconds: 260,
    });
    const zeroPriceTok = makeSummary({
      address: 'ZeroAddr11111111111111111111111111111111111',
      symbol: 'DEAD',
      price_usd: 0,
    });
    const replacementTok = makeSummary({
      address: 'ReplAddr11111111111111111111111111111111111',
      symbol: 'FRESH',
    });

    expect(
      validateScannerTokenLifecycle({ token: validQuiet, preset, mode: 'SHITCOIN' }).valid
    ).toBe(true);
    expect(
      validateScannerTokenLifecycle({ token: staleTok, preset, mode: 'SHITCOIN' }).valid
    ).toBe(false);

    const reconciled = reconcileScannerSlots({
      candidates: [validQuiet, staleTok, zeroPriceTok, replacementTok],
      preset,
      mode: 'SHITCOIN',
      previousActiveAddresses: new Set([validQuiet.address, staleTok.address, zeroPriceTok.address]),
    });

    expect(reconciled.active.map((t) => t.symbol)).toEqual(['QUIET', 'FRESH']);
    expect(reconciled.removed.map((r) => r.symbol)).toEqual(['STALE', 'DEAD']);
    expect(reconciled.removed[0].replaced_by_symbol).toBe('FRESH');
  });

  it('enforces Shitcoin <=3d and Memecoin >30d token age check in automated checklist', () => {
    const baseChart = buildChartIntelligence(
      {
        primaryMarket: {
          provider: 'dexscreener',
          address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
          symbol: 'CHK',
          name: 'Check',
          price_usd: 0.01,
          price_change_5m: 2,
          price_change_1h: 5,
          price_change_6h: 8,
          price_change_24h: 12,
          liquidity_usd: 80_000,
          market_cap_usd: 900_000,
          fdv_usd: 900_000,
          volume_5m_usd: 15_000,
          volume_1h_usd: 90_000,
          volume_6h_usd: 250_000,
          volume_24h_usd: 600_000,
          buys_5m: 30,
          sells_5m: 18,
          buys_1h: 210,
          sells_1h: 150,
          buys_24h: 1200,
          sells_24h: 950,
          dex: 'raydium',
          pair_address: 'p_chk',
          quote_symbol: 'SOL',
          pair_created_at_ms: Date.now() - 86_400_000,
          pairs: [],
          socials: {},
          paid_boost_active: false,
          boost_amount: 0,
          meta: {
            source: 'dexscreener',
            source_timestamp: new Date().toISOString(),
            ingestion_timestamp: new Date().toISOString(),
            freshness_seconds: 2,
            confidence: 0.9,
            data_status: 'REAL',
          },
        },
        marketFeeds: [],
        socialFeeds: [],
        conflicts: [],
        allMeta: [],
        overallStatus: 'REAL',
        avgFreshnessSeconds: 2,
        ingestionDelayMs: 20,
      },
      '15M'
    );

    const commonArgs = {
      liquidity: {
        current_liquidity_usd: 80_000,
        historical_liquidity_1h_ago_usd: 75_000,
        liquidity_growth_1h_pct: 6,
        liquidity_change_during_pumps_pct: 3,
        liquidity_change_during_dumps_pct: -2,
        liquidity_to_mc_ratio: 0.08,
        liquidity_to_volume_ratio: 0.2,
        lp_status: 'BURNED' as const,
        lp_concentration_pct: 0,
        estimated_exit_capacity_usd: 25_000,
        liquidity_risk_score: 25,
        execution_quality_score: 78,
        data_quality_score: 85,
        reasons: [],
        data_status: 'REAL' as const,
      },
      volume: {
        windows: [
          {
            timeframe: '1H' as const,
            total_volume_usd: 90_000,
            buy_volume_usd: 55_000,
            sell_volume_usd: 35_000,
            buy_count: 140,
            sell_count: 95,
            buy_sell_ratio: 1.47,
            unique_traders: 110,
          },
        ],
        reported_volume_24h_usd: 600_000,
        estimated_organic_pct: 72,
        possible_automated_pct: 28,
        volume_acceleration_pct: 18,
        volume_decay_pct: 0,
        volume_to_mc_ratio: 0.6,
        volume_to_liquidity_ratio: 5,
        volume_per_holder_usd: 150,
        price_volume_relationship: 'Price UP + Volume UP (Momentum Confirmation)' as const,
        anomalies: {
          wash_trading_risk: 'LOW' as const,
          bot_activity_score: 20,
          abnormal_trade_frequency: false,
          repeated_trade_sizes_pct: 10,
          unique_wallet_volume_divergence: 0,
          evidence_note: '',
        },
        volume_quality_score: 75,
        confidence: 0.85,
        reasons: [],
        data_status: 'REAL' as const,
      },
      holders: {
        holder_count: 1200,
        holder_growth_1h_pct: 4,
        holder_growth_24h_pct: 12,
        top_10_concentration_pct: 18,
        top_20_concentration_pct: 26,
        top_50_concentration_pct: 38,
        largest_wallet_pct: 4,
        sniper_analysis: {
          suspected_snipers: 4,
          supply_pct: 10,
          exposure_band: 'LOWER (<15%)' as const,
          avg_entry_delay_sec: 4,
          exited_pct: 60,
          behavior: 'Mixed' as const,
          heuristic_note: '',
        },
        insider_analysis: {
          exposure_score: 18,
          suspected_wallets: 1,
          supply_pct: 3,
          behavior: 'Holding' as const,
          evidence: [],
        },
        bundle_analysis: { cluster_count: 0, combined_supply_pct: 4, clusters: [] },
        red_flags: [],
        wallets: [],
        edges: [],
        distribution_health_score: 78,
        data_status: 'REAL' as const,
      },
      chart: baseChart,
      social: {
        platforms: [],
        social_momentum_score: 68,
        narrative_strength_score: 64,
        social_organicity_estimate_pct: 75,
        community_activity_score: 70,
        social_risk_score: 24,
        narrative: {
          primary_theme: 'Meme',
          stage: 'Growing' as const,
          virality_score: 65,
          controversy_score: 15,
          novelty_score: 70,
          social_acceleration_pct: 12,
          price_extension_note: '',
        },
        paid_vs_organic: {
          classification: 'ORGANIC_DOMINANT' as const,
          paid_boost_detected: false,
          organic_discovery_pct: 75,
          note: '',
        },
        reasons: [],
        data_status: 'REAL' as const,
      },
    };

    const makeForensics = (ageMinutes: number) => ({
      address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      symbol: 'CHK',
      name: 'Check',
      chain: 'solana' as const,
      creator_deployer: 'abc',
      creation_timestamp: new Date().toISOString(),
      age_minutes: ageMinutes,
      token_type: 'SPL',
      launch_platform: 'Raydium',
      deployment_platform: 'Raydium',
      initial_liquidity_usd: 25_000,
      current_liquidity_usd: 80_000,
      liquidity_source: 'Raydium',
      market_cap_usd: 900_000,
      fdv_usd: 900_000,
      price_usd: 0.01,
      price_change_5m: 2,
      price_change_1h: 5,
      price_change_6h: 8,
      price_change_24h: 12,
      volume_24h_usd: 600_000,
      trading_pairs: [],
      primary_dex: 'raydium',
      migration_status: 'MIGRATED' as const,
      migration_history: [],
      current_trading_venue: 'raydium',
      social_links: {},
      contract_attributes: {
        mint_authority_revoked: true,
        freeze_authority_revoked: true,
        mutable_metadata: false,
        sell_restriction_detected: false,
        transfer_fee_bps: 0,
        data_status: 'REAL' as const,
      },
      lifecycle_timeline: [],
      data_status: 'REAL' as const,
    });

    const shitcoinOk = runAutomatedChecklist({
      mode: 'SHITCOIN',
      forensics: makeForensics(720),
      ...commonArgs,
    });
    expect(shitcoinOk.items.find((i) => i.id === 'token_age')?.passed).toBe(true);

    const shitcoinTooOld = runAutomatedChecklist({
      mode: 'SHITCOIN',
      forensics: makeForensics(60_000),
      ...commonArgs,
    });
    expect(shitcoinTooOld.items.find((i) => i.id === 'token_age')?.passed).toBe(false);

    const memeOk = runAutomatedChecklist({
      mode: 'MEMECOIN',
      forensics: makeForensics(60_000),
      ...commonArgs,
    });
    expect(memeOk.items.find((i) => i.id === 'token_age')?.passed).toBe(true);

    const memeTooYoung = runAutomatedChecklist({
      mode: 'MEMECOIN',
      forensics: makeForensics(720),
      ...commonArgs,
    });
    expect(memeTooYoung.items.find((i) => i.id === 'token_age')?.passed).toBe(false);
  });

  it('returns real SQLite-backed ML Learning Activity and Today Learning Summary without fabricated events', () => {
    runDailyLearningCycle(false);
    const { learning_activity, daily_learning_summary } = getMlLearningActivityAndSummary();

    expect(learning_activity.length).toBeGreaterThan(0);
    expect(
      learning_activity.every(
        (ev) => Boolean(ev.technical_title && ev.simple_title && ev.timestamp)
      )
    ).toBe(true);
    expect(daily_learning_summary.candidate_models).toBeGreaterThanOrEqual(4);
    expect(daily_learning_summary.promoted_model).toMatch(/^v1\./);
    expect(daily_learning_summary.main_learning.length).toBeGreaterThan(0);
  });

  it('blocks contradictory ML BUY (69%) during active dump conditions and resolves coherent non-contradictory explanations', () => {
    const blockedBuy = evaluateLiveSignal({
      mode: 'SHITCOIN',
      price_usd: 0.0014,
      price_change_5m: -7.2,
      price_change_1h: 14.0,
      buys_5m: 18,
      sells_5m: 85,
      buys_1h: 320,
      sells_1h: 210,
      liquidity_usd: 11_000,
      liquidity_growth_1h_pct: -18,
      volume_acceleration_pct: 45,
      volatility_pct: 14.5,
      rsi14: 34,
      ema9: 0.00145,
      ema21: 0.00168,
      vwap: 0.00172,
      support_level: 0.0015,
      resistance_level: 0.0021,
      execution_quality: 35,
      sniper_pct: 26,
      bundle_pct: 19,
      social_momentum: 62,
      market_regime_score: 0.24,
      market_regime_label: 'Defensive Risk-Off',
      ml_buy_probability_override: 69,
      trigger_source: 'LIVE_MARKET_TICK',
    });

    expect(blockedBuy.decision_flow.ml_prediction.buy_probability_pct).toBe(69);
    expect(blockedBuy.decision_flow.decision_status).toBe('BUY BLOCKED');
    expect(blockedBuy.signal).not.toBe('BUY');
    expect(['DUMP RISK', 'SELL']).toContain(blockedBuy.signal);
    expect(blockedBuy.pre_dump.risk_pct).toBeGreaterThanOrEqual(64);
    expect(['HIGH DUMP RISK', 'CONFIRMED DUMP']).toContain(blockedBuy.pre_dump.level);
    expect(blockedBuy.decision_flow.blocked_or_changed_reason).toBeTruthy();
    // Non-contradictory explanation check: reasons must reflect risk/bearish drivers, not positive BUY promotion
    expect(blockedBuy.reasons.every((r) => r.direction === '-')).toBe(true);
  });

  it('separates Pre-Dump Risk state from automatic SELL unless sell confirmation conditions pass, and avoids single-indicator alerts', () => {
    // Single isolated negative indicator must not trigger elevated pre-dump level
    const singleSignal = evaluatePreDumpRisk({
      mode: 'SHITCOIN',
      price_usd: 0.012,
      price_change_5m: 0.5,
      price_change_1h: 6.0,
      buys_5m: 38,
      sells_5m: 32,
      buys_1h: 240,
      sells_1h: 200,
      liquidity_usd: 45_000,
      liquidity_growth_1h_pct: 2,
      volume_acceleration_pct: 10,
      volatility_pct: 10.5, // Only volatility elevated
      rsi14: 54,
      ema9: 0.012,
      ema21: 0.0115,
      vwap: 0.0118,
      support_level: 0.011,
      resistance_level: 0.014,
      execution_quality: 75,
      sniper_pct: 10,
      bundle_pct: 6,
    });
    expect(singleSignal.level).toBe('NORMAL');
    expect(singleSignal.risk_pct).toBeLessThanOrEqual(32);

    // Multi-factor dump risk WITHOUT VWAP loss / support breakdown stays DUMP RISK instead of premature SELL
    const dumpRiskPendingConfirm = evaluateLiveSignal({
      mode: 'SHITCOIN',
      price_usd: 0.0052,
      price_change_5m: -2.4,
      price_change_1h: 16.0,
      buys_5m: 20,
      sells_5m: 58,
      buys_1h: 210,
      sells_1h: 230,
      liquidity_usd: 14_000,
      liquidity_growth_1h_pct: -6,
      volume_acceleration_pct: 28,
      volatility_pct: 6.5,
      rsi14: 41,
      ema9: 0.0051,
      ema21: 0.0054,
      vwap: 0.0050, // still holding VWAP
      support_level: 0.0048, // above support
      resistance_level: 0.0062,
      execution_quality: 46,
      sniper_pct: 12,
      bundle_pct: 8,
      social_momentum: 48,
      market_regime_score: 0.42,
      trigger_source: 'LIVE_MARKET_TICK',
    });
    expect(dumpRiskPendingConfirm.pre_dump.level).toBe('HIGH DUMP RISK');
    expect(dumpRiskPendingConfirm.signal).toBe('DUMP RISK');
  });

  it('sanitizes 3-state compact indicator configs, signal engine thresholds, and scanner funnel bounds', () => {
    const ind = sanitizeChartIndicatorStates({ ema: 'EXPANDED', rsi: 'INVALID', pd: 'OFF' });
    expect(ind.ema).toBe('EXPANDED');
    expect(ind.rsi).toBe('COMPACT');
    expect(ind.bb).toBe('OFF');
    expect(ind.pd).toBe('OFF');

    const sigTh = sanitizeSignalEngineThresholds({ mlBuyMinProbPct: 200, maxDumpRiskForBuyPct: 10 });
    expect(sigTh.mlBuyMinProbPct).toBe(90);
    expect(sigTh.maxDumpRiskForBuyPct).toBe(25);

    const scanCfg = sanitizeScannerEngineConfig({
      discoveredPoolLimit: 9999,
      qualityCandidatesLimit: 2,
      topOpportunitiesLimit: 18,
    });
    expect(scanCfg.discoveredPoolLimit).toBe(500);
    expect(scanCfg.qualityCandidatesLimit).toBe(10);
    expect(scanCfg.topOpportunitiesLimit).toBe(18);
  });

  it('discovers a broad multi-token universe (>=12 Solana pairs across <=3d Shitcoin and >30d Memecoin cohorts)', async () => {
    const universe = await fetchDexScreenerScannerUniverse(false, 120);
    expect(universe.length).toBeGreaterThanOrEqual(12);

    const now = Date.now();
    const hasShitcoin = universe.some(
      (t) => (now - t.pair_created_at_ms) / 60_000 <= SHITCOIN_MAX_AGE_MINUTES
    );
    const hasMemecoin = universe.some(
      (t) => (now - t.pair_created_at_ms) / 60_000 > MEMECOIN_MIN_AGE_MINUTES
    );
    expect(hasShitcoin).toBe(true);
    expect(hasMemecoin).toBe(true);
  });

  it('Stage A discovery filters structural dump tokens while preserving healthy pullbacks and enforcing safety gates', async () => {
    // Baseline real/fallback analysis for structural shape
    const baseAnalysis = await buildFullTokenAnalysis(
      '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
      'SHITCOIN',
      '15M',
      '15M',
      1500
    );

    // 1. Severe Structural Dump case (must receive STRUCTURAL_DUMP + heavy dump_penalty + DUMP / STRUCTURAL WEAKNESS)
    const dumpDisc = evaluateTokenDiscovery({
      mode: 'SHITCOIN',
      forensics: {
        ...baseAnalysis.forensics,
        symbol: 'RUGWATCH',
        price_change_5m: -8.6,
        price_change_1h: -26.4,
        contract_attributes: {
          ...baseAnalysis.forensics.contract_attributes,
          mint_authority_revoked: true,
          freeze_authority_revoked: true,
          sell_restriction_detected: false,
          transfer_fee_bps: 0,
        },
      },
      liquidity: {
        ...baseAnalysis.liquidity,
        current_liquidity_usd: 18_500,
        liquidity_growth_1h_pct: -24,
        liquidity_change_during_dumps_pct: -22,
        lp_status: 'LOCKED',
        liquidity_risk_score: 54,
        execution_quality_score: 48,
      },
      volume: {
        ...baseAnalysis.volume,
        reported_volume_24h_usd: 780_000,
        volume_acceleration_pct: 48,
        volume_quality_score: 36,
        volume_to_liquidity_ratio: 14,
        price_volume_relationship: 'Price DOWN + Volume UP (Selling Pressure)',
        windows: baseAnalysis.volume.windows.map((w) => ({
          ...w,
          buy_count: 45,
          sell_count: 195,
        })),
      },
      holders: {
        ...baseAnalysis.holders,
        insider_analysis: { ...baseAnalysis.holders.insider_analysis, exposure_score: 68 },
      },
      chart: {
        ...baseAnalysis.chart,
        support_levels: [baseAnalysis.forensics.price_usd * 1.05],
      },
      risk: { ...baseAnalysis.risk, overall_risk: 72 },
      slippage: { ...baseAnalysis.slippage, price_impact_pct: 3.8 },
      social: baseAnalysis.social,
      baseOpportunityScore: 76,
      confidencePct: 70,
      preDump: {
        risk_pct: 82,
        level: 'CONFIRMED DUMP',
        sequence_count: 4,
        active_conditions: ['Sell dominance', 'LP contraction'],
        disclaimer: '',
      },
      freshnessSeconds: 5,
    });
    expect(dumpDisc.pullback_classification).toBe('STRUCTURAL_DUMP');
    expect(dumpDisc.dump_penalty).toBeGreaterThanOrEqual(18);
    expect(dumpDisc.discovery_state).toBe('DUMP / STRUCTURAL WEAKNESS');
    expect(dumpDisc.final_opportunity_score).toBeLessThan(dumpDisc.base_opportunity_score);

    // 2. Healthy Pullback case (moderate dip on stable LP & constructive flow stays discoverable!)
    const healthyPullback = evaluateTokenDiscovery({
      mode: 'MEMECOIN',
      forensics: {
        ...baseAnalysis.forensics,
        price_change_5m: -1.4,
        price_change_1h: -3.8,
        contract_attributes: {
          mint_authority_revoked: true,
          freeze_authority_revoked: true,
          mutable_metadata: false,
          sell_restriction_detected: false,
          transfer_fee_bps: 0,
          data_status: 'REAL',
        },
      },
      liquidity: {
        ...baseAnalysis.liquidity,
        current_liquidity_usd: 420_000,
        liquidity_growth_1h_pct: 1.5,
        liquidity_change_during_dumps_pct: -4,
        lp_status: 'BURNED',
        liquidity_risk_score: 22,
        execution_quality_score: 82,
      },
      volume: {
        ...baseAnalysis.volume,
        reported_volume_24h_usd: 1_200_000,
        volume_quality_score: 76,
        volume_to_liquidity_ratio: 2.8,
        anomalies: {
          ...baseAnalysis.volume.anomalies,
          wash_trading_risk: 'LOW',
          bot_activity_score: 18,
          repeated_trade_sizes_pct: 12,
        },
        windows: baseAnalysis.volume.windows.map((w) => ({
          ...w,
          buy_count: 140,
          sell_count: 135,
        })),
      },
      holders: baseAnalysis.holders,
      chart: {
        ...baseAnalysis.chart,
        support_levels: [baseAnalysis.forensics.price_usd * 0.92],
      },
      risk: { ...baseAnalysis.risk, overall_risk: 34 },
      slippage: { ...baseAnalysis.slippage, price_impact_pct: 0.6 },
      social: baseAnalysis.social,
      baseOpportunityScore: 74,
      confidencePct: 80,
      preDump: { risk_pct: 18, level: 'NORMAL', sequence_count: 0, active_conditions: [], disclaimer: '' },
      freshnessSeconds: 4,
    });
    expect(healthyPullback.pullback_classification).toBe('HEALTHY_PULLBACK');
    expect(healthyPullback.dump_penalty).toBeLessThanOrEqual(6);
    expect(['TOP OPPORTUNITY', 'OPPORTUNITY']).toContain(healthyPullback.discovery_state);
    expect(healthyPullback.final_opportunity_score).toBeGreaterThan(dumpDisc.final_opportunity_score);
    expect(healthyPullback.rank_breakdown.length).toBeGreaterThanOrEqual(5);

    // 3. Scam / Safety Concern gate
    const scamToken = evaluateTokenDiscovery({
      mode: 'SHITCOIN',
      forensics: {
        ...baseAnalysis.forensics,
        contract_attributes: {
          mint_authority_revoked: false,
          freeze_authority_revoked: false,
          mutable_metadata: true,
          sell_restriction_detected: true,
          transfer_fee_bps: 500,
          data_status: 'REAL',
        },
      },
      liquidity: { ...baseAnalysis.liquidity, lp_status: 'UNLOCKED' },
      volume: baseAnalysis.volume,
      holders: baseAnalysis.holders,
      chart: baseAnalysis.chart,
      risk: { ...baseAnalysis.risk, overall_risk: 92 },
      slippage: baseAnalysis.slippage,
      social: baseAnalysis.social,
      baseOpportunityScore: 80,
      confidencePct: 70,
      preDump: { risk_pct: 30, level: 'NORMAL', sequence_count: 0, active_conditions: [], disclaimer: '' },
      freshnessSeconds: 5,
    });
    expect(scamToken.discovery_state).toBe('SCAM / SAFETY CONCERN');
    expect(scamToken.scam_safety_penalty).toBeGreaterThanOrEqual(22);
  });

  it('rerankWithDiversity isolates primary opportunities from dump tokens and avoids single-bucket crowding', () => {
    const mkTok = (overrides: Partial<ScannerTokenSummary>): ScannerTokenSummary => ({
      address: `Addr${Math.random().toString(36).slice(2)}11111111111111111111111`,
      symbol: 'TOK',
      name: 'Token',
      chain: 'solana',
      age_minutes: 180,
      price_usd: 0.01,
      price_change_5m: 1.5,
      price_change_1h: 8,
      market_cap_usd: 200_000,
      liquidity_usd: 35_000,
      volume_24h_usd: 150_000,
      holder_count: 420,
      top_10_pct: 18,
      sniper_pct: 8,
      insider_exposure: 15,
      bundle_pct: 6,
      migration_status: 'MIGRATED',
      social_momentum: 60,
      holder_growth_1h_pct: 5,
      opportunity_score: 75,
      risk_score: 40,
      confidence_pct: 74,
      execution_quality: 78,
      action_state: 'HIGH-RISK OPPORTUNITY',
      classification: classifyTokenKind({
        age_minutes: 180,
        market_cap_usd: 200_000,
        liquidity_usd: 35_000,
        holder_count: 420,
        sniper_pct: 8,
        bundle_pct: 6,
        migration_status: 'MIGRATED',
        volume_24h_usd: 150_000,
        active_mode: 'SHITCOIN',
      }),
      discovery_state: 'OPPORTUNITY',
      diversity_bucket: 'MICRO <$500K · FRESH <6h · BREAKOUT',
      ranking_explanation: 'test',
      has_source_conflict: false,
      data_status: 'REAL',
      freshness_seconds: 5,
      active_providers: ['dexscreener'],
      ...overrides,
    });

    const candidates: ScannerTokenSummary[] = [
      mkTok({ symbol: 'DUMP1', discovery_state: 'DUMP / STRUCTURAL WEAKNESS', opportunity_score: 88, live_signal: 'SELL' }),
      mkTok({ symbol: 'SCAM1', discovery_state: 'SCAM / SAFETY CONCERN', opportunity_score: 85 }),
      mkTok({ symbol: 'MIC1', discovery_state: 'TOP OPPORTUNITY', opportunity_score: 81, diversity_bucket: 'MICRO <$500K · FRESH <6h · BREAKOUT' }),
      mkTok({ symbol: 'MIC2', discovery_state: 'OPPORTUNITY', opportunity_score: 80, diversity_bucket: 'MICRO <$500K · FRESH <6h · BREAKOUT' }),
      mkTok({ symbol: 'MIC3', discovery_state: 'OPPORTUNITY', opportunity_score: 79, diversity_bucket: 'MICRO <$500K · FRESH <6h · BREAKOUT' }),
      mkTok({ symbol: 'SML1', discovery_state: 'TOP OPPORTUNITY', opportunity_score: 78, diversity_bucket: 'SMALL $500K-$5M · EARLY 6h-3d · STEADY' }),
      mkTok({ symbol: 'MID1', discovery_state: 'OPPORTUNITY', opportunity_score: 74, diversity_bucket: 'MID $5M-$50M · EARLY 6h-3d · PULLBACK' }),
    ];

    const primaryRes = rerankWithDiversity({
      candidates,
      topLimit: 3,
      discoveryView: 'PRIMARY',
      sortBy: 'opportunity',
    });

    // DUMP1 and SCAM1 must NEVER enter primary view
    expect(primaryRes.selected.some((t) => t.symbol === 'DUMP1' || t.symbol === 'SCAM1')).toBe(false);
    expect(primaryRes.excludedOrDumpCount).toBe(2);
    // Bucket diversity prevents 3 identical MICRO clones from taking all 3 slots
    expect(primaryRes.uniqueBuckets).toBeGreaterThanOrEqual(2);
    expect(primaryRes.selected.some((t) => t.symbol === 'SML1')).toBe(true);

    // Secondary HIGH_RISK_DUMP audit view exposes DUMP1 & SCAM1
    const auditRes = rerankWithDiversity({
      candidates,
      topLimit: 5,
      discoveryView: 'HIGH_RISK_DUMP',
      sortBy: 'opportunity',
    });
    expect(auditRes.selected.map((t) => t.symbol)).toEqual(['DUMP1', 'SCAM1']);
  });

  it('trains ML candidate weights on risk-adjusted outcomes factoring drawdown and LP stability', () => {
    const baseFeatures = {
      feature_version: 'f_v2.1',
      prediction_timestamp: '2026-01-01T00:00:00Z',
      computed_at_timestamp: '2026-01-01T00:00:00Z',
      token_age_minutes: 180,
      liquidity_change_1h: 8,
      liquidity_to_mc: 0.12,
      volume_acceleration: 25,
      volume_to_liquidity: 3.5,
      buy_sell_imbalance: 0.25,
      price_return_5m: 2.1,
      price_return_1h: 11.5,
      volatility_1h: 3.2,
      top_10_concentration: 14,
      sniper_pct: 6,
      insider_exposure: 12,
      bundle_concentration: 5,
      wallet_cluster_score: 24,
      holder_growth_1h: 6,
      social_velocity: 62,
      narrative_acceleration: 18,
      market_regime_encoded: 0.72,
      execution_quality: 84,
      data_freshness_score: 96,
      paid_promotion_flag: 0,
      leakage_verified: true,
    };

    const trained = trainCandidateWeights(
      [
        { features: baseFeatures, returnPct: 14, opportunityScore: 82, maxAdverseExcursionPct: -3, actualOutcome: 'POSITIVE' },
        { features: { ...baseFeatures, price_return_1h: 15 }, returnPct: 11, opportunityScore: 78, maxAdverseExcursionPct: -4, actualOutcome: 'POSITIVE' },
        { features: { ...baseFeatures, price_return_1h: 9 }, returnPct: 8, opportunityScore: 75, maxAdverseExcursionPct: -5, actualOutcome: 'POSITIVE' },
        // Volatile flash spike with severe -28% drawdown & LP drain must be treated as negative risk-adjusted target
        { features: { ...baseFeatures, liquidity_change_1h: -26, volatility_1h: 18 }, returnPct: 4.2, opportunityScore: 71, maxAdverseExcursionPct: -28, actualOutcome: 'STOPPED_OUT' },
        { features: { ...baseFeatures, liquidity_change_1h: -19, volatility_1h: 15 }, returnPct: -14, opportunityScore: 48, maxAdverseExcursionPct: -22, actualOutcome: 'NEGATIVE' },
      ],
      DEFAULT_PRODUCTION_WEIGHTS,
      'v1.99-test'
    );

    expect(trained.version).toBe('v1.99-test');
    const weightSum = Object.values(trained.weights).reduce((a, b) => a + b, 0);
    expect(weightSum).toBeCloseTo(1, 2);
    expect(trained.calibration_validated).toBe(true);
  });

  it('sanitizes bottom-layer Watchlist entries and triggers Loss-Guard alerts on floor breach, dump risk, or SELL signal', () => {
    const clean = sanitizeWatchlist([
      {
        address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
        symbol: 'BONK',
        added_price_usd: 0.000025,
        floor_price_usd: 0.000023,
        max_dump_risk_pct: 60,
        intent: 'AVOID_LOSS',
      },
      { address: '', symbol: 'INVALID' }, // rejected
    ]);
    expect(clean.length).toBe(1);
    expect(clean[0].symbol).toBe('BONK');

    const updated = upsertWatchlistItem(clean, {
      address: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU',
      symbol: 'PEPEX',
      added_at_ms: Date.now(),
      added_price_usd: 0.0005,
      floor_price_usd: 0.00046,
      max_dump_risk_pct: 55,
      intent: 'AVOID_LOSS',
    });
    expect(updated.length).toBe(2);

    const healthyAlert = evaluateWatchlistLossAlert(updated[0], {
      price_usd: 0.00052,
      pre_dump_risk_pct: 22,
      pre_dump_level: 'NORMAL',
      live_signal: 'HOLD',
    });
    expect(healthyAlert.triggered).toBe(false);
    expect(healthyAlert.severity).toBe('OK');

    const breachAlert = evaluateWatchlistLossAlert(updated[0], {
      price_usd: 0.00044,
      pre_dump_risk_pct: 72,
      pre_dump_level: 'HIGH DUMP RISK',
      live_signal: 'SELL',
    });
    expect(breachAlert.triggered).toBe(true);
    expect(breachAlert.severity).toBe('LOSS_ALERT');
    expect(breachAlert.reasons.length).toBeGreaterThanOrEqual(3);

    const afterRemove = removeWatchlistItem(updated, '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU');
    expect(afterRemove.map((i) => i.symbol)).toEqual(['BONK']);
  });

  it('sanitizes Telegram-style Appearance themes, accents, font scale, and pattern opacity cap (<= 0.06)', () => {
    expect(THEME_MODE_METAS.map((m) => m.id)).toEqual(['light', 'tg-day', 'tg-night', 'dark', 'amoled']);
    expect(ACCENT_SWATCH_METAS.map((a) => a.id)).toEqual(['violet', 'emerald', 'ocean']);

    const sanitized = sanitizeAppearanceSettings({
      theme: 'amoled',
      accent: 'ocean',
      fontScale: 2.5,
      patternEnabled: true,
      patternOpacity: 0.42,
    });
    expect(sanitized.theme).toBe('amoled');
    expect(sanitized.accent).toBe('ocean');
    expect(sanitized.fontScale).toBe(1.2);
    expect(sanitized.patternEnabled).toBe(true);
    expect(sanitized.patternOpacity).toBe(0.06);

    const lowSanitized = sanitizeAppearanceSettings({
      theme: 'unknown',
      accent: 'unknown',
      fontScale: 0.2,
      patternOpacity: -1,
    });
    expect(lowSanitized.theme).toBe(DEFAULT_APPEARANCE_SETTINGS.theme);
    expect(lowSanitized.accent).toBe(DEFAULT_APPEARANCE_SETTINGS.accent);
    expect(lowSanitized.fontScale).toBe(0.85);
    expect(lowSanitized.patternOpacity).toBe(0);

    const lightPalette = getChartPaletteForTheme({ ...DEFAULT_APPEARANCE_SETTINGS, theme: 'light', accent: 'emerald' });
    expect(lightPalette.isDark).toBe(false);
    expect(lightPalette.background).toBe('#FFFFFF');

    const amoledPalette = getChartPaletteForTheme({ ...DEFAULT_APPEARANCE_SETTINGS, theme: 'amoled' });
    expect(amoledPalette.isDark).toBe(true);
    expect(amoledPalette.background).toBe('#000000');
  });

  it('auto-detects Solana Contract Addresses from clipboard text and DEX URLs', () => {
    const bonk = 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';
    expect(extractSolanaCaFromInput(bonk)).toBe(bonk);
    expect(extractSolanaCaFromInput(`https://dexscreener.com/solana/${bonk}`)).toBe(bonk);
    expect(extractSolanaCaFromInput(`https://pump.fun/coin/${bonk}?ref=brigg`)).toBe(bonk);
    expect(extractSolanaCaFromInput('BONK')).toBeNull();
    expect(extractSolanaCaFromInput('')).toBeNull();
  });

  it('evaluates Fast Execution slippage warnings and Order Ticket estimates across Market, Limit, Dip, and DCA', () => {
    expect(assessSlippageRisk(100).level).toBe('NORMAL');
    expect(assessSlippageRisk(500).level).toBe('HIGH');
    expect(assessSlippageRisk(500).warning).toBeDefined();
    expect(assessSlippageRisk(2000).level).toBe('EXTREME');

    const clamped = sanitizeExecutionSettings({
      slippageBps: 99999,
      dcaSlices: 1,
      positionSizeUsd: 1_000_000,
    });
    expect(clamped.slippageBps).toBe(5000);
    expect(clamped.dcaSlices).toBe(2);
    expect(clamped.positionSizeUsd).toBe(250_000);

    const dipEst = computeOrderTicketEstimate({
      settings: { ...DEFAULT_EXECUTION_SETTINGS, activeOrderType: 'BUY_THE_DIP', dipTriggerPct: 10, infernoMode: true },
      side: 'BUY',
      spotPriceUsd: 1.0,
      liquidityUsd: 100_000,
    });
    expect(dipEst.triggerPriceUsd).toBeCloseTo(0.9, 4);
    expect(dipEst.priorityFeeSol).toBeGreaterThan(0.005);

    const dcaEst = computeOrderTicketEstimate({
      settings: { ...DEFAULT_EXECUTION_SETTINGS, activeOrderType: 'DCA_TWAP', positionSizeUsd: 2000, dcaSlices: 4 },
      side: 'BUY',
      spotPriceUsd: 1.0,
      liquidityUsd: 100_000,
    });
    expect(dcaEst.perSliceUsd).toBe(500);
  });

  it('filters and shifts Trade & KOL chart markers cleanly without mutating timestamps out of range', () => {
    const markers = [
      { id: '1', time: 1_700_000_600, price: 1, category: 'DEV' as const, side: 'BUY' as const, label: 'DEV', amount_usd: 500, wallet_short: 'Dev' },
      { id: '2', time: 1_700_001_200, price: 1.1, category: 'KOL' as const, side: 'BUY' as const, label: 'KOL', amount_usd: 1500, wallet_short: 'Kol' },
      { id: '3', time: 1_700_001_800, price: 1.2, category: 'PERSONAL' as const, side: 'SELL' as const, label: 'YOU', amount_usd: 800, wallet_short: 'You' },
      { id: '4', time: 1_700_002_400, price: 1.3, category: 'BOT' as const, side: 'BUY' as const, label: 'BOT', amount_usd: 300, wallet_short: 'Bot' },
    ];

    const filtered = filterAndShiftTradeMarkers({
      markers,
      settings: {
        ...DEFAULT_CHART_MARKER_SETTINGS,
        showDev: false,
        showBot: false,
        size: 'LG',
        xShiftBars: 2,
      },
      stepSec: 300,
      minTime: 1_700_000_000,
      maxTime: 1_700_002_400,
    });

    expect(filtered.map((m) => m.category)).toEqual(['KOL', 'PERSONAL']);
    expect(filtered[0].markerSize).toBe(3);
    expect(filtered[0].shiftedTime).toBe(1_700_001_800);
    expect(filtered[1].shiftedTime).toBe(1_700_002_400);
  });

  it('defaults Execution Ticket to visible Demo/Simulation mode, locks executionMode to SIMULATION, and produces local simulation feedback', () => {
    expect(DEFAULT_EXECUTION_SETTINGS.showExecutionTicket).toBe(true);
    expect(DEFAULT_EXECUTION_SETTINGS.executionMode).toBe('SIMULATION');

    const hiddenButLocked = sanitizeExecutionSettings({
      showExecutionTicket: false,
      executionMode: 'LIVE',
    });
    expect(hiddenButLocked.showExecutionTicket).toBe(false);
    expect(hiddenButLocked.executionMode).toBe('SIMULATION');

    const simReceipt = buildSimulatedExecutionFeedback({
      address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      symbol: 'BONK',
      side: 'BUY',
      settings: { ...DEFAULT_EXECUTION_SETTINGS, positionSizeUsd: 1000 },
      spotPriceUsd: 0.02,
      liquidityUsd: 100_000,
    });
    expect(simReceipt.side).toBe('BUY');
    expect(simReceipt.estimatedFillPriceUsd).toBeGreaterThan(0.02);
    expect(simReceipt.estimatedTokenQty).toBeGreaterThan(0);
    expect(simReceipt.note).toContain('Local simulation only');
  });

  it('configures valid standalone Web App Manifest, PNG icons, service worker, and viewport-fit=cover', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
    const swPath = path.resolve(process.cwd(), 'public/sw.js');
    const htmlPath = path.resolve(process.cwd(), 'index.html');

    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(swPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    expect(manifest.name).toBe('Brigg.AI');
    expect(manifest.short_name).toBe('Brigg.AI');
    expect(manifest.display).toBe('standalone');
    expect(manifest.start_url).toBe('/');
    expect(manifest.scope).toBe('/');
    expect(manifest.theme_color).toBeTruthy();
    expect(manifest.background_color).toBeTruthy();

    const iconSizes = (manifest.icons || []).map((i: { sizes: string }) => i.sizes);
    expect(iconSizes).toContain('192x192');
    expect(iconSizes).toContain('512x512');
    for (const icon of manifest.icons) {
      const iconFile = path.resolve(process.cwd(), 'public', String(icon.src).replace(/^\//, ''));
      expect(fs.existsSync(iconFile)).toBe(true);
    }
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/apple-touch-icon.png'))).toBe(true);

    const html = fs.readFileSync(htmlPath, 'utf-8');
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('viewport-fit=cover');
    expect(html).toContain('apple-touch-icon.png');
  });

  it('evaluates Strategy Intelligence: Entry Grades, S/R warnings, Adaptive Stop/TP, Horizon weighting, Thesis monitoring, and Fault Tolerance', () => {
    const healthyStrategy = evaluateStrategyIntelligence({
      mode: 'SHITCOIN',
      horizon: '15M',
      price_usd: 0.0102,
      price_change_5m: 2.8,
      price_change_1h: 9.5,
      buys_5m: 62,
      sells_5m: 24,
      buys_1h: 310,
      sells_1h: 150,
      liquidity_usd: 95_000,
      liquidity_growth_1h_pct: 6.5,
      volume_acceleration_pct: 42,
      volume_ratio: 1.48,
      volatility_pct: 3.4,
      atr_pct: 3.1,
      rsi14: 58,
      ema9: 0.0101,
      ema21: 0.0097,
      vwap: 0.0098,
      support_level: 0.0096,
      resistance_level: 0.0124,
      execution_quality: 82,
      sniper_pct: 8,
      bundle_pct: 6,
      top_10_concentration_pct: 19,
      distribution_health_score: 78,
      whale_activity_score: 68,
      whale_net_flow: 'ACCUMULATING',
      whale_risk_flag: false,
      social_momentum: 72,
      market_regime_score: 0.72,
      market_regime_label: 'Risk-On',
      wash_trading_risk: 'LOW',
      ml_buy_probability_pct: 74,
      brigg_opportunity_score: 76,
      pre_dump: { risk_pct: 14, level: 'NORMAL', sequence_count: 0, active_conditions: [], disclaimer: '' },
      holder_data_available: true,
      volume_data_available: true,
      liquidity_data_available: true,
    });

    expect(healthyStrategy.entry_quality.grade).toBe('GOOD ENTRY');
    expect(healthyStrategy.momentum_regime.pump_sustainability).toBe('HEALTHY_CONTINUATION');
    expect(healthyStrategy.risk_reward.risk_reward_ratio).toBeGreaterThanOrEqual(1.5);
    expect(healthyStrategy.risk_protection.adaptive_stop_price).toBeLessThan(0.0102);
    expect(healthyStrategy.exit_management.initial_tp_price).toBeGreaterThan(0.0102);
    expect(healthyStrategy.exit_management.secondary_tp_price).toBeGreaterThan(
      healthyStrategy.exit_management.initial_tp_price
    );
    expect(healthyStrategy.thesis_monitoring.thesis_status).toBe('STRENGTHENING');
    expect(healthyStrategy.provenance.rule_based_assessment).toContain('Rule Layer');
    expect(healthyStrategy.provenance.ml_prediction).toContain('ML Ensemble');

    // Resistance-capped exhaustion pump must be flagged as BAD/WEAK and warn against chasing
    const exhaustionStrategy = evaluateStrategyIntelligence({
      mode: 'SHITCOIN',
      horizon: '4M',
      price_usd: 0.0248,
      price_change_5m: 11.2,
      price_change_1h: 52.0,
      buys_5m: 28,
      sells_5m: 31,
      buys_1h: 190,
      sells_1h: 185,
      liquidity_usd: 11_000,
      liquidity_growth_1h_pct: -4,
      volume_acceleration_pct: -24,
      volume_ratio: 0.76,
      volatility_pct: 12.5,
      rsi14: 79,
      ema9: 0.024,
      ema21: 0.021,
      vwap: 0.022,
      support_level: 0.018,
      resistance_level: 0.025,
      execution_quality: 42,
      sniper_pct: 24,
      bundle_pct: 18,
      top_10_concentration_pct: 44,
      whale_net_flow: 'DISTRIBUTING',
      whale_risk_flag: true,
      social_momentum: 60,
      market_regime_score: 0.5,
      ml_buy_probability_pct: 66,
      pre_dump: { risk_pct: 58, level: 'HIGH DUMP RISK', sequence_count: 3, active_conditions: ['Sell surge'], disclaimer: '' },
      holder_data_available: true,
      volume_data_available: true,
      liquidity_data_available: true,
    });

    expect(exhaustionStrategy.momentum_regime.pump_sustainability).toBe('EXHAUSTION_PUMP');
    expect(exhaustionStrategy.entry_quality.grade).toBe('BAD ENTRY');
    expect(exhaustionStrategy.entry_quality.resistance_warning).toBeDefined();
    expect(exhaustionStrategy.entry_quality.anti_chasing_warning).toBeDefined();

    // Horizon weighting adapts cleanly between 4M and 24H
    const shortHorizon = evaluateStrategyIntelligence({
      mode: 'MEMECOIN',
      horizon: '4M',
      price_usd: 1.0,
      price_change_5m: 1.2,
      price_change_1h: 3.4,
      buys_5m: 30,
      sells_5m: 20,
      buys_1h: 220,
      sells_1h: 180,
      liquidity_usd: 450_000,
      liquidity_growth_1h_pct: 2,
      volume_acceleration_pct: 20,
      volatility_pct: 3.5,
      rsi14: 55,
      ema9: 1.0,
      ema21: 0.99,
      vwap: 0.995,
      support_level: 0.92,
      resistance_level: 1.15,
      execution_quality: 84,
      sniper_pct: 5,
      bundle_pct: 4,
      top_10_concentration_pct: 18,
      whale_net_flow: 'MIXED',
      social_momentum: 64,
      market_regime_score: 0.65,
      ml_buy_probability_pct: 65,
      pre_dump: { risk_pct: 12, level: 'NORMAL', sequence_count: 0, active_conditions: [], disclaimer: '' },
    });
    const longHorizon = evaluateStrategyIntelligence({
      mode: 'MEMECOIN',
      horizon: '24H',
      price_usd: 1.0,
      price_change_5m: 1.2,
      price_change_1h: 3.4,
      buys_5m: 30,
      sells_5m: 20,
      buys_1h: 220,
      sells_1h: 180,
      liquidity_usd: 450_000,
      liquidity_growth_1h_pct: 2,
      volume_acceleration_pct: 20,
      volatility_pct: 3.5,
      rsi14: 55,
      ema9: 1.0,
      ema21: 0.99,
      vwap: 0.995,
      support_level: 0.92,
      resistance_level: 1.15,
      execution_quality: 84,
      sniper_pct: 5,
      bundle_pct: 4,
      top_10_concentration_pct: 18,
      whale_net_flow: 'MIXED',
      social_momentum: 64,
      market_regime_score: 0.65,
      ml_buy_probability_pct: 65,
      pre_dump: { risk_pct: 12, level: 'NORMAL', sequence_count: 0, active_conditions: [], disclaimer: '' },
    });
    expect(shortHorizon.horizon_profile.momentum_weight).toBeGreaterThan(
      longHorizon.horizon_profile.momentum_weight
    );
    expect(longHorizon.horizon_profile.holder_whale_weight).toBeGreaterThan(
      shortHorizon.horizon_profile.holder_whale_weight
    );
    expect(longHorizon.risk_protection.stop_distance_pct).toBeGreaterThanOrEqual(
      shortHorizon.risk_protection.stop_distance_pct
    );

    // Fault-tolerant fallback when holder/whale/volume inputs are missing
    const missingDataSig = evaluateLiveSignal({
      mode: 'SHITCOIN',
      horizon: '15M',
      price_usd: 0.01,
      price_change_5m: 1.5,
      price_change_1h: 4.0,
      buys_5m: 40,
      sells_5m: 20,
      buys_1h: 180,
      sells_1h: 100,
      liquidity_usd: 45_000,
      liquidity_growth_1h_pct: 2,
      volume_acceleration_pct: 22,
      volatility_pct: 4.0,
      rsi14: 58,
      ema9: 0.01,
      ema21: 0.0098,
      vwap: 0.0099,
      support_level: 0.0093,
      resistance_level: 0.0112,
      execution_quality: 72,
      sniper_pct: 10,
      bundle_pct: 8,
      social_momentum: 60,
      market_regime_score: 0.65,
      holder_data_available: false,
      volume_data_available: false,
      trigger_source: 'INITIAL_ANALYSIS',
    });
    expect(missingDataSig.strategy_intelligence?.missing_features.length).toBeGreaterThanOrEqual(2);
    expect(
      missingDataSig.strategy_intelligence?.entry_quality.checklist.some((c) => c.status === 'UNAVAILABLE')
    ).toBe(true);
  });

  it('builds Holder Tiers, Contextual Whale Activity, Volume Signals, and T-safe Strategy ML Features', async () => {
    const agg = {
      primaryMarket: {
        provider: 'dexscreener' as const,
        address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
        symbol: 'BONK',
        name: 'Bonk',
        price_usd: 0.000024,
        price_change_5m: 2.1,
        price_change_1h: 8.5,
        price_change_6h: 12.0,
        price_change_24h: 18.0,
        liquidity_usd: 4_500_000,
        market_cap_usd: 1_200_000_000,
        fdv_usd: 1_200_000_000,
        volume_5m_usd: 85_000,
        volume_1h_usd: 950_000,
        volume_6h_usd: 3_400_000,
        volume_24h_usd: 12_000_000,
        buys_5m: 58,
        sells_5m: 28,
        buys_1h: 480,
        sells_1h: 260,
        buys_24h: 5200,
        sells_24h: 3900,
        holder_count: 15000,
        top_10_pct: 21.0,
        sniper_pct: 8.0,
        insider_pct: 3.5,
        bundle_pct: 6.2,
        dev_pct: 1.2,
        dex: 'raydium',
        pair_address: 'pair_bonk',
        quote_symbol: 'SOL',
        pair_created_at_ms: Date.now() - 86_400_000 * 40,
        pairs: [],
        socials: {},
        paid_boost_active: false,
        boost_amount: 0,
        meta: {
          source: 'dexscreener' as const,
          source_timestamp: new Date().toISOString(),
          ingestion_timestamp: new Date().toISOString(),
          freshness_seconds: 2,
          confidence: 0.9,
          data_status: 'REAL' as const,
        },
      },
      marketFeeds: [],
      socialFeeds: [],
      conflicts: [],
      allMeta: [],
      overallStatus: 'REAL' as const,
      avgFreshnessSeconds: 2,
      ingestionDelayMs: 30,
    };

    const holders = analyzeHoldersAndWallets(agg);
    expect(holders.holder_tiers?.data_available).toBe(true);
    expect(holders.holder_tiers?.distribution_narrative).toContain('Broader distribution');
    expect(holders.whale_activity?.data_available).toBe(true);
    expect(holders.whale_activity?.contextual_interpretation.length).toBeGreaterThan(15);

    const volume = analyzeVolume(agg);
    expect(volume.volume_signals?.data_available).toBe(true);
    expect(volume.volume_signals?.relative_volume_ratio).toBeGreaterThan(1.2);
    expect(volume.volume_signals?.breakout_volume_confirmed).toBe(true);

    const full = await buildFullTokenAnalysis(
      'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      'MEMECOIN',
      '1H',
      '15M',
      1500
    );
    expect(full.features.feature_version).toBe(CURRENT_FEATURE_VERSION);
    expect(full.features.leakage_verified).toBe(true);
    expect(typeof full.features.whale_activity_score).toBe('number');
    expect(typeof full.features.risk_reward_ratio).toBe('number');
    expect(full.score_panel.strategy_intelligence).toBeDefined();
    expect(full.score_panel.discovery?.entry_grade).toBeDefined();
    expect(
      assertNoTemporalLeakage(
        full.features.computed_at_timestamp,
        full.features as unknown as Record<string, unknown>
      ).valid
    ).toBe(true);

    const preds = runBriggEnsembleModels(full.features, 'MEMECOIN', DEFAULT_PRODUCTION_WEIGHTS);
    expect(preds.raw_opportunity).toBeGreaterThan(0);
  });

  it('provides 10 lazy-loaded Real-UI Tutorial chapters whose DOM targets match real Brigg components and whose audio/speech guards safely handle headless runtimes', async () => {
    expect(TUTORIAL_CHAPTER_CATALOG).toHaveLength(10);
    expect(TUTORIAL_CHAPTER_CATALOG.map((c) => c.chapterNumber)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(SUBTITLE_LANGUAGES.map((l) => l.code)).toEqual(['en', 'es', 'fr', 'de', 'pt']);
    expect(loadTutorialPrefs()).toEqual(DEFAULT_TUTORIAL_PREFS);
    expect(loadTutorialProgress()).toEqual(DEFAULT_TUTORIAL_PROGRESS);

    // Collect every data-tutorial-target declared in real Brigg React components + App.tsx
    const srcRoot = path.resolve(process.cwd(), 'src');
    const componentFiles = [
      path.join(srcRoot, 'App.tsx'),
      ...fs
        .readdirSync(path.join(srcRoot, 'components'))
        .filter((f) => f.endsWith('.tsx'))
        .map((f) => path.join(srcRoot, 'components', f)),
    ];
    const declaredTargets = new Set<string>();
    const targetRegex = /data-tutorial-target="([^"]+)"/g;
    for (const file of componentFiles) {
      const code = fs.readFileSync(file, 'utf-8');
      let m: RegExpExecArray | null;
      while ((m = targetRegex.exec(code)) !== null) {
        declaredTargets.add(m[1]);
      }
    }

    const { loadTutorialChapterScript } = await import('../shared/tutorialScripts.ts');

    let ch9HasDemoSound = false;
    for (const meta of TUTORIAL_CHAPTER_CATALOG) {
      const script = await loadTutorialChapterScript(meta.id);
      expect(script.id).toBe(meta.id);
      expect(script.steps.length).toBeGreaterThanOrEqual(4);
      expect(script.durationSec).toBeGreaterThanOrEqual(20);

      let prevAt = -1;
      for (const step of script.steps) {
        expect(step.atSec).toBeGreaterThan(prevAt);
        expect(step.endSec).toBeGreaterThan(step.atSec);
        expect(step.endSec).toBeLessThanOrEqual(script.durationSec);
        prevAt = step.atSec;

        // Verify every tutorial step targets a real Brigg UI DOM attribute
        expect(declaredTargets.has(step.targetId)).toBe(true);

        // Plain-language honesty: never promise guaranteed profits or unrealistic accuracy
        const lower = step.narration.toLowerCase();
        expect(lower).not.toContain('guaranteed profit');
        expect(lower).not.toContain('100% accurate');

        // Multilingual subtitle coverage for non-English captions
        expect(step.subtitles?.es).toBeTruthy();
        expect(step.subtitles?.fr).toBeTruthy();
        expect(step.subtitles?.de).toBeTruthy();
        expect(step.subtitles?.pt).toBeTruthy();

        if (meta.id === 'ch_notifications') {
          for (const act of step.uiActions ?? []) {
            if (act.type === 'TRIGGER_DEMO_NOTIFICATION' && act.playSound) {
              ch9HasDemoSound = true;
            }
          }
        }
      }
    }
    expect(ch9HasDemoSound).toBe(true);

    // Safe headless execution of Web Audio chime & Web Speech helpers
    expect(playPadreNotificationSound({ muted: true })).toBe(false);
    expect(playPadreNotificationSound({ volume: 0 })).toBe(false);
    expect(playPadreNotificationSound({ volume: 0.7 })).toBe(false); // no window.AudioContext in Node
    expect(getAvailableTutorialVoices()).toEqual([]);
    expect(
      pickDefaultVoiceURI(
        [
          { voiceURI: 'v_es', name: 'Spanish', lang: 'es-ES', localService: true },
          { voiceURI: 'v_en', name: 'English', lang: 'en-US', localService: true },
        ],
        'es'
      )
    ).toBe('v_es');
    let ended = false;
    expect(() =>
      speakTutorialNarration({
        text: 'Welcome to Brigg.',
        voiceURI: '',
        rate: 1,
        volume: 0.85,
        muted: false,
        onEnd: () => {
          ended = true;
        },
      })
    ).not.toThrow();
    expect(ended).toBe(true);

    // Verify TopBar no longer exposes a Tutorials button and Settings TerminalGuidePanel replaces legacy static videos
    const topBarSrc = fs.readFileSync(path.join(srcRoot, 'components', 'TopBar.tsx'), 'utf-8');
    expect(topBarSrc).not.toContain('onOpenTutorials');
    expect(topBarSrc).not.toContain('>Tutorials<');

    const guidePanelSrc = fs.readFileSync(path.join(srcRoot, 'components', 'TerminalGuidePanel.tsx'), 'utf-8');
    expect(guidePanelSrc).not.toContain('TERMINAL_VIDEO_TUTORIALS');
    expect(guidePanelSrc).toContain('TUTORIAL_CHAPTER_CATALOG');
  });
});
