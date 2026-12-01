import {
  TUTORIAL_CHAPTER_CATALOG,
  type TutorialChapterScript,
} from './tutorialCatalog';

const TUTORIAL_SCRIPTS: TutorialChapterScript[] = [
  {
    ...TUTORIAL_CHAPTER_CATALOG[0], // Chapter 1 — Introduction
    steps: [
      {
        id: 'intro_1',
        atSec: 0,
        endSec: 6,
        heading: 'Welcome to Brigg.AI',
        targetId: 'top-bar-brand',
        annotation: 'Top Bar · Terminal & ML Center navigation',
        narration:
          'Welcome to Brigg. At the top left you have your main navigation between the live Terminal and the ML Center. Brigg is designed as a decision-support workspace that helps you screen Solana tokens and spot risks before acting.',
        subtitles: {
          es: 'Bienvenido a Brigg. Arriba a la izquierda navegas entre el Terminal en vivo y el Centro ML para analizar tokens.',
          fr: 'Bienvenue sur Brigg. En haut à gauche, naviguez entre le Terminal en direct et le Centre ML pour analyser les tokens.',
          de: 'Willkommen bei Brigg. Oben links wechselst du zwischen dem Live-Terminal und dem ML-Center für Token-Analysen.',
          pt: 'Bem-vindo ao Brigg. No topo esquerdo você alterna entre o Terminal ao vivo e o Centro ML para analisar tokens.',
        },
        uiActions: [{ type: 'CLOSE_DRAWERS' }, { type: 'SET_VIEW', view: 'TERMINAL' }],
      },
      {
        id: 'intro_2',
        atSec: 6,
        endSec: 12,
        heading: 'Scanner on the Left',
        targetId: 'scanner-panel',
        annotation: 'Trenches Scanner · Risk-screened token pairs',
        narration:
          'On the left is the Trenches Scanner. It filters through live Solana pairs so obvious dumps and weak liquidity setups are pushed aside before you spend time on them. Click any row here to load it.',
        subtitles: {
          es: 'A la izquierda está el Escáner Trenches. Filtra pares de Solana para apartar caídas evidentes y liquidez débil.',
          fr: 'À gauche se trouve le Scanner Trenches. Il filtre les paires Solana pour écarter les dumps et la faible liquidité.',
          de: 'Links befindet sich der Trenches-Scanner. Er filtert Solana-Paare und blendet schwache Liquidität oder Dumps aus.',
          pt: 'À esquerda está o Scanner Trenches. Ele filtra pares Solana para afastar quedas óbvias e liquidez fraca.',
        },
        uiActions: [{ type: 'SET_VIEW', view: 'TERMINAL' }],
      },
      {
        id: 'intro_3',
        atSec: 12,
        endSec: 19,
        heading: 'Chart & Analysis Tabs in the Center',
        targetId: 'chart-panel',
        annotation: 'Center Workspace · Live Chart & Modular Tabs',
        narration:
          'In the center you see the live price chart, token safety checks at the top, and modular tabs underneath for overview, holders, liquidity, and trades. Use this area to inspect price structure and wallet activity.',
        subtitles: {
          es: 'Al centro ves el gráfico en vivo, seguridad del contrato arriba y pestañas de resumen, holders y liquidez abajo.',
          fr: 'Au centre se trouvent le graphique en direct, la sécurité du contrat en haut et les onglets détaillés en bas.',
          de: 'In der Mitte siehst du den Live-Chart, Vertragsprüfungen oben und detaillierte Tabs für Halter und Liquidität.',
          pt: 'No centro ficam o gráfico ao vivo, checagem do contrato acima e abas de visão geral, holders e liquidez.',
        },
      },
      {
        id: 'intro_4',
        atSec: 19,
        endSec: 26,
        heading: 'Intelligence & Risk on the Right',
        targetId: 'score-panel',
        annotation: 'Right Panel · Action State, Opportunity, Risk & Signals',
        narration:
          'On the right is the Intelligence Panel. It brings together Action State, Opportunity Score, Risk Score, Confidence, and optional Live Signals. Read these numbers together before making any decision.',
        subtitles: {
          es: 'A la derecha está el Panel de Inteligencia con Action State, Oportunidad, Riesgo y Señales. Léelos en conjunto.',
          fr: 'À droite, le panneau d’intelligence réunit Action State, Opportunité, Risque et Signaux. Lisez-les ensemble.',
          de: 'Rechts fasst das Intelligenz-Panel Action State, Chance, Risiko und Signale zusammen. Betrachte alle Werte gemeinsam.',
          pt: 'À direita está o Painel de Inteligência com Action State, Oportunidade, Risco e Sinais. Leia tudo em conjunto.',
        },
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[1], // Chapter 2 — Token Discovery
    steps: [
      {
        id: 'disc_1',
        atSec: 0,
        endSec: 7,
        heading: 'Switch Shitcoin vs Memecoin Mode',
        targetId: 'top-bar-mode',
        cursorClick: true,
        annotation: 'Mode Selector · Newly launched (<=3d) vs Established (>1m)',
        narration:
          'Start at the mode selector in the top bar. Choose Shitcoin for newly launched tokens under three days old, or Memecoin for established tokens over one month old. Click either button to switch the scanner universe.',
        subtitles: {
          es: 'Empieza en el selector de modo: Shitcoin para tokens nuevos (<=3d) o Memecoin para proyectos consolidados (>1m).',
          fr: 'Commencez par le sélecteur de mode : Shitcoin (<=3 jours) ou Memecoin (>1 mois) pour filtrer le scanner.',
          de: 'Beginne mit dem Modus-Schalter: Shitcoin für neue Token (<=3T) oder Memecoin für etablierte Coins (>1M).',
          pt: 'Comece no seletor de modo: Shitcoin para tokens novos (<=3d) ou Memecoin para moedas consolidadas (>1m).',
        },
        uiActions: [
          { type: 'CLOSE_DRAWERS' },
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'SET_MODE', mode: 'SHITCOIN' },
        ],
      },
      {
        id: 'disc_2',
        atSec: 7,
        endSec: 14,
        heading: 'Read the Discovery Funnel',
        targetId: 'scanner-funnel',
        annotation: 'Discovery Funnel · Discovered -> Quality -> Shown',
        narration:
          'Right below the Trenches title, this line shows how many tokens Brigg discovered, how many passed quality screening, and how many weak or dumping tokens were filtered out before reaching your list.',
        subtitles: {
          es: 'Debajo del título Trenches ves cuántos tokens se descubrieron, pasaron calidad y fueron filtrados por caída.',
          fr: 'Sous le titre Trenches, voyez combien de tokens ont été découverts, qualifiés puis filtrés pour dump.',
          de: 'Unter dem Titel Trenches siehst du, wie viele Token erkannt, geprüft und wegen Dump-Risiko herausgefiltert wurden.',
          pt: 'Abaixo de Trenches você vê quantos tokens foram descobertos, aprovados na triagem e filtrados por queda.',
        },
      },
      {
        id: 'disc_3',
        atSec: 14,
        endSec: 21,
        heading: 'Filter by Stage & Preset',
        targetId: 'scanner-stages',
        cursorClick: true,
        annotation: 'Lifecycle Filters · All, New, Almost Bonded, Migrated & Presets',
        narration:
          'Use these stage tabs and quick preset buttons—like New, Almost Bonded, Migrated, or 15M Scalp—to narrow the list to the exact token stage you want to inspect.',
        subtitles: {
          es: 'Usa estas pestañas de etapa y filtros rápidos como New, Almost Bonded o 15M Scalp para enfocar la lista.',
          fr: 'Utilisez ces onglets d’étape et filtres rapides (New, Almost Bonded, 15M Scalp) pour cibler votre recherche.',
          de: 'Nutze diese Phasen-Tabs und Schnellfilter wie New, Almost Bonded oder 15M Scalp zum Eingrenzen.',
          pt: 'Use estas abas de estágio e filtros rápidos como New, Almost Bonded ou 15M Scalp para focar a lista.',
        },
      },
      {
        id: 'disc_4',
        atSec: 21,
        endSec: 28,
        heading: 'Compare Rows & Select a Token',
        targetId: 'scanner-list',
        cursorClick: true,
        annotation: 'Token Cards · Market Cap, Liquidity, Opp/Risk, R/R & Entry Grade',
        narration:
          'Each row displays Market Cap, Liquidity, Volume, Opportunity against Risk, Confidence, Risk-Reward, and Entry Grade. Click any token row to open its full chart and analysis.',
        subtitles: {
          es: 'Cada fila muestra MC, Liquidez, Oportunidad/Riesgo, R/R y grado de entrada. Haz clic para abrir el análisis.',
          fr: 'Chaque ligne affiche MC, Liquidité, Opportunité/Risque, R/R et note d’entrée. Cliquez pour ouvrir l’analyse.',
          de: 'Jede Zeile zeigt MC, Liquidität, Chance/Risiko, R/R und Entry-Note. Klicke zum Öffnen der Analyse.',
          pt: 'Cada linha mostra MC, Liquidez, Oportunidade/Risco, R/R e nota de entrada. Clique para abrir a análise.',
        },
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[2], // Chapter 3 — Token Analysis
    steps: [
      {
        id: 'ta_1',
        atSec: 0,
        endSec: 7,
        heading: 'Search or Paste Any Contract Address',
        targetId: 'top-bar-search',
        cursorClick: true,
        annotation: 'Search Box · Type symbol or paste Solana CA (shortcut /)',
        narration:
          'To analyze a specific coin, click the search bar at the top—or press the slash key—and type a symbol or paste a Solana contract address. Brigg detects valid addresses automatically and loads the token.',
        subtitles: {
          es: 'Para analizar una moneda, haz clic en la barra superior o pega un contrato de Solana; Brigg lo carga al instante.',
          fr: 'Pour analyser un token, tapez son nom ou collez une adresse Solana dans la barre de recherche en haut.',
          de: 'Gib oben einen Namen ein oder füge eine Solana-Adresse ein – Brigg erkennt und lädt den Token automatisch.',
          pt: 'Para analisar uma moeda, digite o símbolo ou cole o contrato Solana na barra superior para carregar.',
        },
        uiActions: [{ type: 'CLOSE_DRAWERS' }, { type: 'SET_VIEW', view: 'TERMINAL' }],
      },
      {
        id: 'ta_2',
        atSec: 7,
        endSec: 15,
        heading: 'Verify Contract Safety Flags First',
        targetId: 'token-header-strip',
        annotation: 'Token Header · Mint, Freeze, LP status, Top10, Bundle & Live Price',
        narration:
          'Before studying price candles, check this header strip. It shows whether Mint and Freeze authority are revoked, whether liquidity is burned or locked, Top 10 wallet share, bundle percentage, and live 1-hour price change.',
        subtitles: {
          es: 'Antes de ver velas, revisa aquí Mint, Freeze, estado del LP, Top 10 y porcentaje en bundles junto al precio.',
          fr: 'Avant les bougies, vérifiez ici Mint, Freeze, statut LP, Top 10 et bundles ainsi que le prix en direct.',
          de: 'Prüfe vor dem Chart zuerst Mint, Freeze, LP-Status, Top-10-Anteil, Bundle-Quote und den Live-Preis.',
          pt: 'Antes dos candles, confira aqui Mint, Freeze, status de LP, Top 10 e percentual de bundles.',
        },
      },
      {
        id: 'ta_3',
        atSec: 15,
        endSec: 23,
        heading: 'Switch Timeframes, Scale & Indicators',
        targetId: 'chart-toolbar',
        cursorClick: true,
        annotation: 'Chart Toolbar · 1S–24H, Price/MC axis, EMA/VWAP/RSI & Measure %',
        narration:
          'This toolbar lets you switch candle timeframes from 1 second to 24 hours, flip the vertical axis between Token Price and Market Cap, cycle indicators like EMA, VWAP, and RSI, or click Measure % to check price swings.',
        subtitles: {
          es: 'Esta barra cambia temporalidades (1S–24H), eje Precio o Market Cap, indicadores EMA/VWAP/RSI y regla Measure %.',
          fr: 'Cette barre règle l’unité de temps (1S–24H), l’axe Prix/MC, les indicateurs EMA/VWAP/RSI et l’outil Measure %.',
          de: 'Hier wechselst du Zeitrahmen (1S–24H), Preis/MC-Achse, Indikatoren wie EMA/VWAP/RSI und Measure %.',
          pt: 'Esta barra alterna tempos gráficos (1S–24H), eixo Preço/MC, indicadores EMA/VWAP/RSI e Measure %.',
        },
      },
      {
        id: 'ta_4',
        atSec: 23,
        endSec: 30,
        heading: 'Read the Live Chart Canvas',
        targetId: 'chart-canvas',
        annotation: 'Live Chart · Candles, AI markers, support/resistance & Expand view',
        narration:
          'The chart updates live as trades stream in, displaying support, resistance, and optional marker overlays. Use the Expand button on the right side of the toolbar whenever you need a full-screen chart view.',
        subtitles: {
          es: 'El gráfico se actualiza en vivo con soporte, resistencia y marcadores opcionales; usa Expand para pantalla completa.',
          fr: 'Le graphique se met à jour en direct avec supports, résistances et marqueurs ; utilisez Expand pour le plein écran.',
          de: 'Der Chart aktualisiert sich live mit Support, Widerstand und Markern; Expand öffnet die Vollbildansicht.',
          pt: 'O gráfico atualiza ao vivo com suporte, resistência e marcadores; clique em Expand para tela cheia.',
        },
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[3], // Chapter 4 — Overview
    steps: [
      {
        id: 'ov_1',
        atSec: 0,
        endSec: 6,
        heading: 'Open the Analysis Tab',
        targetId: 'workspace-tabs',
        cursorClick: true,
        annotation: 'Workspace Tabs · Switch between Analysis, Holders, Trades & more',
        narration:
          'Below the chart sits the modular workspace dock. Make sure the Analysis tab is selected to get a single clean summary of everything Brigg checked for this token.',
        subtitles: {
          es: 'Debajo del gráfico está la barra de pestañas. Selecciona Analysis para ver el resumen completo del token.',
          fr: 'Sous le graphique se trouvent les onglets. Ouvrez Analysis pour obtenir la synthèse complète du token.',
          de: 'Unter dem Chart liegen die Workspace-Tabs. Wähle Analysis für die kompakte Gesamtübersicht.',
          pt: 'Abaixo do gráfico ficam as abas. Selecione Analysis para ver o resumo completo do token.',
        },
        uiActions: [
          { type: 'CLOSE_DRAWERS' },
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'OPEN_TAB', tabId: 'ANALYSIS' },
        ],
      },
      {
        id: 'ov_2',
        atSec: 6,
        endSec: 13,
        heading: 'Read the Four Summary Cards',
        targetId: 'overview-cards',
        annotation: 'Overview Cards · Signal & Regime, Risk, Liquidity & Holders',
        narration:
          'These four cards summarize Model Signal and Regime, Risk and Contract status, Liquidity and Execution depth, and total Holders with Top 10 concentration. Compare liquidity against market cap to judge exit safety.',
        subtitles: {
          es: 'Estas cuatro tarjetas resumen Señal y Régimen, Riesgo y Contrato, Liquidez y Ejecución, y Holders/Top 10.',
          fr: 'Ces quatre cartes résument Signal et Régime, Risque et Contrat, Liquidité et Exécution, et Holders.',
          de: 'Diese vier Karten fassen Signal & Regime, Risiko, Liquidität & Ausführung sowie Halter & Top 10 zusammen.',
          pt: 'Estes quatro cards resumem Sinal e Regime, Risco e Contrato, Liquidez e Execução, e Holders.',
        },
      },
      {
        id: 'ov_3',
        atSec: 13,
        endSec: 19,
        heading: 'Inspect the Pre-Trade Gate Summary',
        targetId: 'overview-gates',
        annotation: 'Pre-Trade Gate · PASS, WARN & FAIL checks at a glance',
        narration:
          'Next is the Pre-Trade Gate Summary. Green PASS items confirm checks met threshold, amber WARN flags moderate caution, and red FAIL indicates a critical hazard. Always hover or open Forensics if you see failures.',
        subtitles: {
          es: 'El resumen Pre-Trade muestra comprobaciones PASS, WARN y FAIL. Revisa cualquier fallo antes de considerar operar.',
          fr: 'Le résumé Pre-Trade liste les contrôles PASS, WARN et FAIL. Vérifiez chaque alerte rouge avant toute décision.',
          de: 'Die Pre-Trade-Prüfung zeigt PASS, WARN und FAIL auf einen Blick. Rote Fehler warnen vor kritischen Risiken.',
          pt: 'O resumo Pre-Trade mostra itens PASS, WARN e FAIL. Sempre investigue falhas críticas antes de agir.',
        },
      },
      {
        id: 'ov_4',
        atSec: 19,
        endSec: 24,
        heading: 'Jump to Specialized Tabs',
        targetId: 'overview-modules',
        cursorClick: true,
        annotation: 'Deep-Dive Shortcuts · Holders, Social Tracker, Liquidity & Forensics',
        narration:
          'Use these four module shortcuts whenever you want to inspect bubble maps, live social posts, slippage simulation, or full provider forensics in detail.',
        subtitles: {
          es: 'Usa estos accesos directos para abrir Holders y Bubble Map, Social Tracker, Liquidez o Forensics.',
          fr: 'Utilisez ces raccourcis pour ouvrir Holders, Social Tracker, Liquidité ou Forensics en détail.',
          de: 'Über diese Kacheln springst du direkt zu Holders, Social Tracker, Liquidität oder Forensics.',
          pt: 'Use estes atalhos para abrir Holders, Social Tracker, Liquidez ou Forensics em detalhes.',
        },
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[4], // Chapter 5 — ML / Technical Analysis
    steps: [
      {
        id: 'ml_1',
        atSec: 0,
        endSec: 7,
        heading: 'Open the ML Center',
        targetId: 'top-bar-ml-btn',
        cursorClick: true,
        annotation: 'ML Center · Dedicated view for pipeline, versions & backtesting',
        narration:
          'Click ML Center in the top bar to see how Brigg’s model evaluates tokens. This screen shows real model status, pipeline stages, validation scores, and version history rather than hiding behind a black box.',
        subtitles: {
          es: 'Haz clic en ML Center arriba para ver el estado real del modelo, pipeline, validación e historial de versiones.',
          fr: 'Cliquez sur ML Center en haut pour consulter le pipeline réel, la validation et l’historique des versions.',
          de: 'Klicke oben auf ML Center, um den Modellstatus, die Pipeline, Validierung und Versionen einzusehen.',
          pt: 'Clique em ML Center no topo para inspecionar o status do modelo, pipeline, validação e versões.',
        },
        uiActions: [{ type: 'CLOSE_DRAWERS' }, { type: 'SET_VIEW', view: 'MODEL_CENTER' }],
      },
      {
        id: 'ml_2',
        atSec: 7,
        endSec: 14,
        heading: 'Inspect Pipeline & Validation',
        targetId: 'ml-pipeline-bar',
        annotation: 'ML Pipeline · Market Data -> Features -> Model -> Validation -> Learning',
        narration:
          'This pipeline strip tracks every stage from Market Data and time-safe Features through Validation and Outcome Learning. You can click any stage to see what inputs and checks run there.',
        subtitles: {
          es: 'Esta barra muestra cada etapa desde Datos de Mercado y Features hasta Validación y Aprendizaje por resultados.',
          fr: 'Cette barre suit chaque étape : Données marché, Features, Modèle, Validation et Apprentissage.',
          de: 'Diese Leiste zeigt jede Stufe von Marktdaten und Features über Validierung bis zum Outcome-Lernen.',
          pt: 'Esta barra mostra cada etapa, de Dados de Mercado e Features até Validação e Aprendizado.',
        },
      },
      {
        id: 'ml_3',
        atSec: 14,
        endSec: 21,
        heading: 'Check Versions, Guide & Side Panel',
        targetId: 'ml-side-panel',
        annotation: 'ML Side Panel · Overview, Explainable, Technical & Help Guide',
        narration:
          'On the right side of ML Center, switch between Overview, Explainable, Technical, and Help Guide to read plain-language or technical explanations of ROC-AUC, Brier calibration, and rollback safety.',
        subtitles: {
          es: 'En el panel lateral del ML Center alterna entre Overview, Explainable, Technical y Help para entender cada métrica.',
          fr: 'Dans le panneau latéral du ML Center, passez d’Overview à Explainable, Technical ou Guide pour tout comprendre.',
          de: 'Rechts im ML-Center wechselst du zwischen Overview, Explainable, Technical und Hilfe-Guide.',
          pt: 'No painel lateral do ML Center, alterne entre Overview, Explainable, Technical e Guia de Ajuda.',
        },
      },
      {
        id: 'ml_4',
        atSec: 21,
        endSec: 32,
        heading: 'Review Holder Tiers & Whale Context',
        targetId: 'holders-tab-panel',
        cursorClick: true,
        annotation: 'Holders Tab · Holder Tiers, Concentration & Contextual Whale Activity',
        narration:
          'Back on the Terminal, the Holders tab breaks wallets into Normal, Large, Whale, Very Large, and Coordinated groups. Remember: whale activity is interpreted alongside liquidity and concentration—a whale buy alone is never a trade command.',
        subtitles: {
          es: 'De vuelta al Terminal, Holders divide carteras por tamaño y muestra actividad de ballenas junto a liquidez y concentración.',
          fr: 'De retour sur le Terminal, l’onglet Holders classe les portefeuilles et contextualise l’activité des baleines.',
          de: 'Zurück im Terminal zeigt der Holders-Tab Wallet-Gruppen und kontextbezogene Wal-Aktivität.',
          pt: 'De volta ao Terminal, a aba Holders divide carteiras por porte e contextualiza a atividade de baleias.',
        },
        uiActions: [
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'OPEN_TAB', tabId: 'HOLDERS' },
        ],
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[5], // Chapter 6 — Risk & Opportunity
    steps: [
      {
        id: 'ro_1',
        atSec: 0,
        endSec: 7,
        heading: 'Read Action State Correctly',
        targetId: 'score-action-state',
        annotation: 'Action State · Setup quality vs structural safety gates',
        narration:
          'Look at the Action State box at the top of the right panel. Labels like High-Risk Opportunity, Watch, or No-Trade summarize the overall balance between setup strength and safety gates—they are not automatic orders.',
        subtitles: {
          es: 'El cuadro Action State resume el equilibrio entre calidad del setup y filtros de seguridad; no es una orden automática.',
          fr: 'La boîte Action State résume l’équilibre entre qualité du setup et sécurité — ce n’est pas un ordre automatique.',
          de: 'Das Action-State-Feld fasst Setup-Qualität und Sicherheits-Gates zusammen – es ist kein automatischer Kaufbefehl.',
          pt: 'O quadro Action State resume o equilíbrio entre qualidade do setup e travas de segurança, não é uma ordem.',
        },
        uiActions: [
          { type: 'CLOSE_DRAWERS' },
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'EXPAND_SCORE_ANALYSIS', expanded: false },
        ],
      },
      {
        id: 'ro_2',
        atSec: 7,
        endSec: 15,
        heading: 'Compare Opportunity, Risk & Confidence',
        targetId: 'score-metrics-grid',
        annotation: 'Quantitative Matrix · Opportunity, Risk Score, Confidence & Exec Quality',
        narration:
          'Read these four scores together. A high Opportunity score can still carry high Risk if top wallets or snipers dominate, while Confidence drops when feeds disagree and Execution Quality warns about slippage.',
        subtitles: {
          es: 'Lee estos cuatro valores juntos: alta Oportunidad puede coexistir con alto Riesgo, baja Confianza o alto slippage.',
          fr: 'Lisez ces quatre chiffres ensemble : une forte Opportunité peut cacher un Risque élevé ou une faible Confiance.',
          de: 'Lies diese vier Werte gemeinsam: Hohe Chance kann trotz hohem Risiko oder geringer Konfidenz auftreten.',
          pt: 'Leia estes quatro números juntos: alta Oportunidade pode vir acompanhada de Risco alto ou baixa Confiança.',
        },
      },
      {
        id: 'ro_3',
        atSec: 15,
        endSec: 22,
        heading: 'Check Why Opportunity Exists',
        targetId: 'score-why-opp',
        annotation: 'Explainability · Positive (+) drivers & Stage A ranking reasons',
        narration:
          'Below the probability section, Why Opportunity Exists lists the concrete volume, buy-flow, or liquidity drivers behind the score so you never have to trust a single headline number.',
        subtitles: {
          es: 'Debajo ves Por qué existe oportunidad: explica los factores exactos de volumen, flujo o liquidez detrás del puntaje.',
          fr: 'Juste en dessous, les raisons listent les facteurs concrets de volume, flux ou liquidité derrière le score.',
          de: 'Darunter stehen die konkreten Gründe aus Volumen, Orderflow und Liquidität hinter dem Score.',
          pt: 'Logo abaixo ficam os motivos reais de volume, fluxo e liquidez que explicam a pontuação.',
        },
      },
      {
        id: 'ro_4',
        atSec: 22,
        endSec: 30,
        heading: 'Expand Risk, Strategy Plan & Exit Levels',
        targetId: 'score-strategy-plan',
        cursorClick: true,
        annotation: 'Expanded Strategy Plan · Adaptive Stop, TP1/TP2, R/R & Provenance',
        narration:
          'Click Expand Risk, Sub-Models & Override to view elevated risks, invalidation rules, and Brigg’s adaptive Strategy Plan—showing support, resistance, adaptive stop distance, targets, and Rule versus ML provenance.',
        subtitles: {
          es: 'Al expandir ves riesgos elevados, condiciones de invalidación, stop adaptativo, objetivos TP1/TP2 y relación R/R.',
          fr: 'En développant, voyez risques, conditions d’invalidation, stop adaptatif, objectifs TP1/TP2 et ratio R/R.',
          de: 'Beim Aufklappen siehst du Risiken, Invalidierung, adaptiven Stop, TP1/TP2-Ziele und Regel- vs. ML-Herkunft.',
          pt: 'Ao expandir, veja riscos elevados, invalidação, stop adaptativo, alvos TP1/TP2 e origem Regra vs ML.',
        },
        uiActions: [{ type: 'EXPAND_SCORE_ANALYSIS', expanded: true }],
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[6], // Chapter 7 — Live Signals
    steps: [
      {
        id: 'sig_1',
        atSec: 0,
        endSec: 8,
        heading: 'Real-Time Live Decision Card',
        targetId: 'score-live-signal',
        annotation: 'Live Decision · BUY, HOLD, PARTIAL SELL, SELL or DUMP RISK',
        narration:
          'This Live Decision card evaluates real-time flow, momentum, market regime, and dump risk together. A signal only appears as decision-support context—it never guarantees where price will go next.',
        subtitles: {
          es: 'La tarjeta Live Decision evalúa flujo, momento, régimen y riesgo de caída. Es apoyo a la decisión, nunca garantía.',
          fr: 'La carte Live Decision évalue flux, momentum, régime et risque de dump. C’est une aide, jamais une garantie.',
          de: 'Die Live-Decision-Karte bewertet Flow, Momentum und Dump-Risiko als Entscheidungshilfe – nie als Garantie.',
          pt: 'O cartão Live Decision avalia fluxo, momento e risco de queda como apoio à decisão, nunca como garantia.',
        },
        uiActions: [
          { type: 'CLOSE_DRAWERS' },
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'EXPAND_SCORE_ANALYSIS', expanded: false },
          { type: 'PREVIEW_LIVE_SIGNAL', enabled: true },
        ],
      },
      {
        id: 'sig_2',
        atSec: 8,
        endSec: 15,
        heading: 'Entry Grade, R/R & Thesis Status',
        targetId: 'score-entry-rr',
        annotation: 'Entry Quality · GOOD / WEAK / BAD ENTRY · R/R · Thesis Status',
        narration:
          'Right inside the signal card, check the Entry Grade—Good, Weak, or Bad Entry—alongside Risk-Reward and Thesis Status. Even after an entry looks good, Thesis Status keeps checking whether conditions stay intact or weaken.',
        subtitles: {
          es: 'Aquí ves el grado de entrada (Good/Weak/Bad), relación R/R y estado de la tesis (Intact, Weakening o Invalidated).',
          fr: 'Vérifiez ici la note d’entrée (Good/Weak/Bad), le ratio R/R et le statut de la thèse (Intact ou Weakening).',
          de: 'Prüfe hier die Entry-Bewertung (Good/Weak/Bad), das Chance-Risiko-Verhältnis und den Thesis-Status.',
          pt: 'Aqui você confere a nota de entrada (Good/Weak/Bad), o R/R e se a tese segue intacta ou enfraquecendo.',
        },
        uiActions: [{ type: 'PREVIEW_LIVE_SIGNAL', enabled: true }],
      },
      {
        id: 'sig_3',
        atSec: 15,
        endSec: 22,
        heading: 'Entry, Stop & Target Guidance',
        targetId: 'score-stop-target',
        annotation: 'Adaptive Context · Entry zone, invalidation stop & profit targets',
        narration:
          'Read the Entry, Stop, and Target lines plus the Why bullets underneath. If Brigg blocks or downgrades a BUY due to exhaustion near resistance or dump pressure, it explains why right here.',
        subtitles: {
          es: 'Lee Entry, Stop, Target y los puntos Why. Si Brigg bloquea o degrada un BUY por riesgo o resistencia, lo explica aquí.',
          fr: 'Lisez Entry, Stop, Target et les raisons Why. Tout blocage ou dégradation d’un signal BUY est expliqué ici.',
          de: 'Lies Entry, Stop, Target und die Why-Punkte. Wenn ein BUY wegen Risiko blockiert wird, steht der Grund hier.',
          pt: 'Leia Entry, Stop, Target e os motivos Why. Se um BUY for bloqueado ou rebaixado, o motivo aparece aqui.',
        },
        uiActions: [{ type: 'PREVIEW_LIVE_SIGNAL', enabled: true }],
      },
      {
        id: 'sig_4',
        atSec: 22,
        endSec: 28,
        heading: 'Chart AI Overlay & Signal Control',
        targetId: 'chart-ai-overlay',
        cursorClick: true,
        annotation: 'AI Overlay Menu · Toggle chart zones & signal markers cleanly',
        narration:
          'You can toggle chart signal pins, support and resistance, or Pump and Dump zones anytime from the AI Overlay menu on the chart toolbar, or switch Live Signals off in Settings whenever you prefer.',
        subtitles: {
          es: 'Puedes activar o ocultar marcadores del gráfico desde AI Overlay en el gráfico o desactivar Live Signal en Settings.',
          fr: 'Affichez ou masquez les marqueurs via AI Overlay sur le graphique, ou désactivez Live Signal dans Settings.',
          de: 'Über AI Overlay im Chart kannst du Marker ein-/ausblenden oder Live Signals in Settings deaktivieren.',
          pt: 'Você pode alternar marcadores no menu AI Overlay do gráfico ou desligar Live Signal em Settings.',
        },
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[7], // Chapter 8 — Settings
    steps: [
      {
        id: 'set_1',
        atSec: 0,
        endSec: 6,
        heading: 'Open Brigg Settings from the Top Bar',
        targetId: 'top-bar-settings-btn',
        cursorClick: true,
        annotation: 'Settings · Display, Trading, AI & ML, Alerts, Discovery & Data',
        narration:
          'Click Settings in the top right corner to configure Display themes and density, Trading simulation, AI and ML signals, Alerts and sounds, Discovery filters, or Data feeds and guides.',
        subtitles: {
          es: 'Haz clic en Settings arriba a la derecha para ajustar Display, Trading, AI & ML, Alerts, Discovery y Data.',
          fr: 'Cliquez sur Settings en haut à droite pour configurer Display, Trading, AI & ML, Alerts, Discovery et Data.',
          de: 'Klicke oben rechts auf Settings, um Display, Trading, AI & ML, Alerts, Discovery und Data anzupassen.',
          pt: 'Clique em Settings no topo direito para ajustar Display, Trading, AI & ML, Alerts, Discovery e Data.',
        },
        uiActions: [
          { type: 'CLOSE_DRAWERS' },
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'OPEN_SETTINGS', tab: 'ALERTS' },
        ],
      },
      {
        id: 'set_2',
        atSec: 6,
        endSec: 13,
        heading: 'Alerts & Per-Event Sound Effects',
        targetId: 'settings-body',
        annotation: 'Alerts · 6 Toast Positions, Brigg Categories & Custom Sound Clips',
        narration:
          'Inside Alerts, control toast position across six screen anchors, visible toast limits, Brigg workflow categories like Scam Detection and Whale Activity, and custom sound effects per event.',
        subtitles: {
          es: 'En Alerts controlas 6 posiciones en pantalla, límite de avisos, categorías de Brigg y sonidos por evento.',
          fr: 'Dans Alerts, réglez les 6 positions, le maximum visible, les catégories Brigg et les sons par événement.',
          de: 'Unter Alerts steuerst du 6 Positionen, maximale Anzeigen, Brigg-Kategorien und Sounds je Ereignis.',
          pt: 'Em Alerts você controla 6 posições na tela, limite visível, categorias do Brigg e sons por evento.',
        },
        uiActions: [{ type: 'OPEN_SETTINGS', tab: 'ALERTS' }],
      },
      {
        id: 'set_3',
        atSec: 13,
        endSec: 19,
        heading: 'AI & ML Signals, Discovery & Trading',
        targetId: 'settings-nav',
        cursorClick: true,
        annotation: 'Brigg Navigation · AI & ML, Discovery Filters & Simulation Ticket',
        narration:
          'Use the left rail to adjust AI and ML signal thresholds and prediction horizons, Discovery liquidity floors, or Trading slippage warnings and Simulation Ticket visibility.',
        subtitles: {
          es: 'Usa la barra izquierda para ajustar umbrales AI & ML, filtros de Discovery o reglas de Trading demo.',
          fr: 'Utilisez le menu gauche pour ajuster seuils AI & ML, filtres Discovery ou règles Trading de simulation.',
          de: 'Über die linke Leiste steuerst du AI & ML-Schwellen, Discovery-Filter und Trading-Simulation.',
          pt: 'Use o menu esquerdo para ajustar limites de AI & ML, filtros de Discovery ou simulação em Trading.',
        },
        uiActions: [{ type: 'OPEN_SETTINGS', tab: 'AI_ML' }],
      },
      {
        id: 'set_4',
        atSec: 19,
        endSec: 26,
        heading: 'Display Themes, Density & Panel Layout',
        targetId: 'settings-body',
        cursorClick: true,
        annotation: 'Display · Light/Night/AMOLED themes, Compact/Comfortable density & Layout',
        narration:
          'Finally, open Display to switch Light, Night, AMOLED, or Telegram themes, toggle Compact versus Comfortable information density, reposition the Scanner rail, and tune chart overlays.',
        subtitles: {
          es: 'En Display cambia entre temas, alterna densidad Compact o Comfortable, mueve el escáner y ajusta indicadores.',
          fr: 'Dans Display, changez de thème, basculez entre densité Compact ou Comfortable et ajustez les panneaux.',
          de: 'Unter Display wechselst du Themes, schaltest zwischen Compact/Comfortable-Dichte und Panel-Positionen.',
          pt: 'Em Display alterne temas, mude a densidade Compact/Comfortable, reposicione o scanner e ajuste indicadores.',
        },
        uiActions: [{ type: 'OPEN_SETTINGS', tab: 'DISPLAY' }],
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[8], // Chapter 9 — Notification
    steps: [
      {
        id: 'not_1',
        atSec: 0,
        endSec: 6,
        heading: 'Real-Time Buy Notification & Chime',
        targetId: 'buy-popup-toast',
        annotation: 'Live Pop-Up · 2.5s screen toast synchronized with Padre chime',
        narration:
          'Watch the corner of your screen. When a qualifying buy alert fires, Brigg displays a crisp two-and-a-half-second pop-up and plays the short Padre-style terminal chime in sync so you notice without interrupting your chart.',
        subtitles: {
          es: 'Observa la esquina: al dispararse una alerta aparece un aviso de 2.5 segundos sincronizado con el sonido corto.',
          fr: 'Regardez le coin de l’écran : une notification de 2,5 secondes apparaît en synchronisation avec le carillon court.',
          de: 'Achte auf die Ecke: Bei einem Signal erscheint ein 2,5-Sekunden-Pop-up synchron zum kurzen Terminal-Ton.',
          pt: 'Observe o canto da tela: quando o alerta dispara, surge um pop-up de 2,5s sincronizado com o toque curto.',
        },
        uiActions: [
          { type: 'CLOSE_DRAWERS' },
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'TRIGGER_DEMO_NOTIFICATION', playSound: true },
        ],
      },
      {
        id: 'not_2',
        atSec: 6,
        endSec: 12,
        heading: 'Open the 2-Minute Notification Bar',
        targetId: 'top-bar-alerts-btn',
        cursorClick: true,
        annotation: 'Alerts Button · Opens Notification Bar & custom Alert Rules',
        narration:
          'After the short pop-up fades from the screen, the item remains accessible for two minutes inside the Alerts drawer. Click the Alerts button in the top bar to review recent events.',
        subtitles: {
          es: 'Tras desaparecer de pantalla, la alerta sigue disponible 2 minutos en Alerts. Haz clic arriba para abrirla.',
          fr: 'Une fois le pop-up disparu, l’alerte reste 2 minutes dans Alerts. Cliquez dessus pour la consulter.',
          de: 'Nach dem Ausblenden bleibt der Hinweis 2 Minuten im Alerts-Bereich gespeichert. Klicke oben auf Alerts.',
          pt: 'Depois que o pop-up some da tela, o alerta permanece por 2 minutos em Alerts. Clique acima para abrir.',
        },
        uiActions: [{ type: 'OPEN_ALERTS' }],
      },
      {
        id: 'not_3',
        atSec: 12,
        endSec: 18,
        heading: 'Configure Pop-Up Corner & Sound',
        targetId: 'alerts-sound-controls',
        cursorClick: true,
        annotation: 'Alert Controls · Show/Hide pop-ups, Padre chime & 4 corner positions',
        narration:
          'Inside the drawer you can mute or test the Padre notification chime, hide on-screen pop-ups while keeping the two-minute bar active, or move pop-ups to any of the four screen corners.',
        subtitles: {
          es: 'Dentro del panel puedes probar o silenciar el sonido, ocultar pop-ups o elegir en qué esquina aparecen.',
          fr: 'Dans le panneau, testez ou coupez le son, masquez les pop-ups ou choisissez le coin d’affichage.',
          de: 'Hier kannst du den Ton testen oder stummschalten, Pop-ups verbergen und die Bildschirmecke festlegen.',
          pt: 'Aqui você pode testar ou silenciar o som, ocultar pop-ups ou escolher em qual canto da tela aparecem.',
        },
        uiActions: [{ type: 'OPEN_ALERTS' }],
      },
      {
        id: 'not_4',
        atSec: 18,
        endSec: 24,
        heading: 'Review 2-Minute Feed & Custom Rules',
        targetId: 'alerts-drawer-panel',
        annotation: 'Notification Bar & Rules · Jump directly to any alerted token',
        narration:
          'Clicking any token inside the two-minute feed jumps straight to its chart and full analysis. Below that, you can add custom Opportunity, Risk, Liquidity, or Bundle alert rules.',
        subtitles: {
          es: 'Tocar cualquier token del historial te lleva directo a su gráfico; abajo puedes crear reglas de alerta propias.',
          fr: 'Cliquez sur un token de l’historique pour ouvrir son graphique, ou créez vos propres règles en dessous.',
          de: 'Ein Klick auf einen Token im Verlauf öffnet sofort den Chart; darunter erstellst du eigene Alarmregeln.',
          pt: 'Clicar em qualquer token no histórico abre o gráfico direto; abaixo você cria regras de alerta personalizadas.',
        },
      },
    ],
  },
  {
    ...TUTORIAL_CHAPTER_CATALOG[9], // Chapter 10 — Quick Start
    steps: [
      {
        id: 'qs_1',
        atSec: 0,
        endSec: 8,
        heading: 'Step 1: Discover Quality Candidates',
        targetId: 'scanner-panel',
        cursorClick: true,
        annotation: 'Step 1 · Screen candidates in Trenches Scanner',
        narration:
          'Here is the complete Brigg workflow in four quick steps. First, use the Trenches Scanner in Shitcoin or Memecoin mode to pick a candidate with solid liquidity and healthy risk-adjusted scores.',
        subtitles: {
          es: 'Flujo completo en 4 pasos: primero usa el Escáner Trenches para elegir un candidato con buena liquidez y riesgo controlado.',
          fr: 'Parcours complet en 4 étapes : d’abord le Scanner Trenches pour repérer un candidat avec une liquidité saine.',
          de: 'Der komplette Ablauf in 4 Schritten: Wähle zuerst im Trenches-Scanner einen Kandidaten mit stabiler Liquidität.',
          pt: 'Fluxo completo em 4 passos: primeiro use o Scanner Trenches para escolher um candidato com liquidez saudável.',
        },
        uiActions: [
          { type: 'CLOSE_DRAWERS' },
          { type: 'SET_VIEW', view: 'TERMINAL' },
          { type: 'OPEN_TAB', tabId: 'ANALYSIS' },
        ],
      },
      {
        id: 'qs_2',
        atSec: 8,
        endSec: 16,
        heading: 'Step 2: Check Contract, Chart & Overview',
        targetId: 'token-header-strip',
        annotation: 'Step 2 · Verify Mint/Freeze/LP, candles & Pre-Trade Gates',
        narration:
          'Second, verify Mint, Freeze, LP status, and bundle share in the token header, read the live chart, and check the Analysis tab below for any Pre-Trade Gate failures.',
        subtitles: {
          es: 'Segundo, verifica Mint, Freeze, LP y bundles arriba, lee el gráfico y revisa la pestaña Analysis.',
          fr: 'Deuxièmement, vérifiez Mint, Freeze, LP et bundles en haut, puis observez le graphique et l’onglet Analysis.',
          de: 'Zweitens: Prüfe Mint, Freeze, LP und Bundles oben, lies den Chart und kontrolliere die Pre-Trade-Gates.',
          pt: 'Segundo, confira Mint, Freeze, LP e bundles no topo, leia o gráfico e cheque os portões em Analysis.',
        },
      },
      {
        id: 'qs_3',
        atSec: 16,
        endSec: 24,
        heading: 'Step 3: Review Risk, R/R & Live Signal',
        targetId: 'score-panel',
        annotation: 'Step 3 · Read Action State, Entry Grade, R/R & Invalidations',
        narration:
          'Third, review the right panel: weigh Opportunity against Risk and Confidence, inspect Entry Grade, Risk-Reward, and Adaptive Stop levels, and treat Live Signals as real-time context rather than a promise.',
        subtitles: {
          es: 'Tercero, evalúa en el panel derecho Oportunidad vs Riesgo, grado de entrada, R/R, stop adaptativo y señales.',
          fr: 'Troisièmement, évaluez Opportunité vs Risque, note d’entrée, R/R, stop adaptatif et signaux à droite.',
          de: 'Drittens: Vergleiche Chance gegen Risiko, Entry-Note, R/R, adaptiven Stop und Signale im rechten Panel.',
          pt: 'Terceiro, avalie Oportunidade vs Risco, nota de entrada, R/R, stop adaptativo e sinais no painel direito.',
        },
      },
      {
        id: 'qs_4',
        atSec: 24,
        endSec: 32,
        heading: 'Step 4: Guard With Watchlist & Alerts',
        targetId: 'bottom-utility-bar',
        cursorClick: true,
        annotation: 'Step 4 · Pin coins to Watchlist at the bottom bar to guard losses',
        narration:
          'Finally, if you want to keep watching a token or guard against downside risk, pin it to the Watchlist at the bottom bar or set an alert rule. You are ready to explore Brigg at your own pace.',
        subtitles: {
          es: 'Por último, fija el token en Watchlist abajo o crea una alerta para monitorear caídas. Ya estás listo para usar Brigg.',
          fr: 'Enfin, épinglez le token dans la Watchlist en bas ou créez une alerte pour surveiller les baisses.',
          de: 'Zum Schluss kannst du den Token unten in der Watchlist anpinnen oder einen Alarm setzen.',
          pt: 'Por fim, fixe o token na Watchlist na barra inferior ou crie um alerta para vigiar quedas.',
        },
      },
    ],
  },
];

const cachedById = new Map<string, TutorialChapterScript>();

export async function loadTutorialChapterScript(
  chapterId: string
): Promise<TutorialChapterScript> {
  const existing = cachedById.get(chapterId);
  if (existing) return existing;

  const found =
    TUTORIAL_SCRIPTS.find((c) => c.id === chapterId) || TUTORIAL_SCRIPTS[0];
  cachedById.set(found.id, found);
  return found;
}
