(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ExergyNetNeocloudEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ENGINE_VERSION = 'EDT-NEOCLOUD-001A-v1.1.0';
  var HOURS_PER_YEAR = 8760;
  var DEFAULT_SCENARIO_ID = 'conservative';

  var BENCHMARK_ANCHORS = {
    'EDT-BENCH-003-GBENCH': {
      id: 'EDT-BENCH-003-GBENCH',
      doi: '10.5281/zenodo.24685204',
      date: '2026-11-29',
      dataset: 'LongMemEval-S (n=500 paired questions)',
      model: 'Qwen/Qwen2.5-14B-Instruct-AWQ (vanguard-pro)',
      judge: 'Qwen/Qwen2.5-32B-Instruct-AWQ (vanguard-ultra, blinded)',
      baselineName: 'Conventional BM25 Top-5',
      baselineMeanPromptTokens: 14372.5,
      xlmpMeanPromptTokens: 1716.2,
      promptTokenReductionPct: 88.06,
      promptCompressionMultiplier: 8.37,
      baselineMedianLatencyMs: 16854.2,
      xlmpMedianLatencyMs: 4673.0,
      medianLatencyReductionPct: 72.27,
      baselineP95LatencyMs: 29536.2,
      xlmpP95LatencyMs: 16773.9,
      baselineCostPerCorrectUsd: 0.10066956,
      xlmpCostPerCorrectUsd: 0.01245771,
      costPerCorrectReductionPct: 87.63,
      xlmpAccuracyPct: 59.80,
      xlmpCorrectCount: 299,
      baselineAccuracyPct: 57.80,
      baselineCorrectCount: 289,
      mcnemarPValue: 0.377584,
      accuracyStatisticallySignificant: false,
      oneTimeLocalIngestionMs: 36468.3,
      energyMeasured: false,
      classification: 'MEASURED'
    },
    'EDT-BENCH-005-PIQ': {
      id: 'EDT-BENCH-005-PIQ',
      doi: '10.5281/zenodo.24763046',
      date: '2026-12-01',
      standard: 'EPIES-001-v1.1-RC1',
      dataset: 'LongMemEval-S (n=500)',
      models: {
        'gemini-3.8-flash': {
          xlmpAccuracyPct: 78.80,
          baselineAccuracyPct: 80.60,
          promptTokenReductionPct: 81.92,
          costPerCorrectReductionPct: 80.18,
          throughputPerDollarMultiplier: 5.05
        },
        'gemini-3.5-flash-lite': {
          xlmpAccuracyPct: 67.80,
          evermemosAccuracyPct: 61.20,
          hindsightAccuracyPct: 54.80,
          lifecycleCostPerCorrectUsd: 0.001466,
          costReductionVsEvermemosPct: 99.0
        }
      },
      energyMeasured: false,
      classification: 'MEASURED'
    },
    'H200-EVD-001': {
      id: 'H200-EVD-001',
      hardware: '1x NVIDIA H200',
      model: 'Nemotron',
      corpusRangeTokens: '8K-285K',
      activeContextTokensK: '659-822',
      correctTaskThroughputMultiplier: 11.3,
      xlmpTasksPerMin: 1081,
      baselineTasksPerMin: 96,
      energyMeasured: false,
      hbmBytesReducedClaimed: false,
      classification: 'REFERENCE_ONLY'
    },
    'LNES-82C-10M': {
      id: 'LNES-82C.10M',
      corpusTokens: 10116589,
      meanActiveContextK: 895.96,
      stateToContextRatio: 11291,
      holdoutAccuracyPct: 39.5,
      classification: 'MEASURED'
    },
    'EDT-BENCH-004': {
      id: 'EDT-BENCH-004',
      status: 'PHYSICAL_HARDWARE_NOT_EXECUTED',
      energyMeasured: false,
      accountingSimulationStatus: 'NEGATIVE_LOAD_SIMULATION_QUALIFIED (004D SIMULATED ONLY)',
      classification: 'SIMULATED_BOUNDARY_ONLY'
    },
    'EDT-BENCH-001': {
      id: 'EDT-BENCH-001',
      doi: '10.5281/zenodo.24544305',
      date: '2026-11-25',
      dataset: 'LongMemEval-S (n=500)',
      xlmpAccuracyPct: 76.20,
      xlmpCorrectCount: 381,
      baselineBm25AccuracyPct: 56.40,
      promptTokenReductionPct: 91.60,
      xlmpMeanTokens: 2456,
      bm25MeanTokens: 29382,
      classification: 'MEASURED'
    },
    'EDT-BENCH-002': {
      id: 'EDT-BENCH-002',
      date: '2026-12-03',
      categoriesPassed: '8/8',
      consequenceVectorsVerified: '17/17 (0 unauthorized side effects)',
      accountingImbalance: 0,
      spuriousDormantCalls: 0,
      singleHostLnes22rGates: '20/22 (2 multi-node/external gates open)',
      classification: 'MEASURED'
    },
    'EPIES-001': {
      id: 'EPIES-001-v1.1-RC1',
      doi: '10.5281/zenodo.24763046',
      package: 'exergynet-gbench==0.2.1',
      validatorSuite: '20/20 PASS',
      externalE4Submissions: 0,
      evaluatorPortal: 'https://eval.exergynet.org/evaluator',
      classification: 'STANDARD'
    }
  };

  var REGISTER_OPERATORS = [
    {
      slug: 'coreweave',
      name: 'CoreWeave',
      priority: 1,
      hasPersonalizedPage: true,
      url: '/neocloud/coreweave',
      commercialEntryPoint: 'Existing infrastructure productivity at scale',
      modeledGpus: 1000000,
      gpuBaselineStatus: 'ESTIMATED',
      fleetConfidence: 'Medium',
      activePowerLabel: '>1.7 GW active (>1.85 GW YE26 target)',
      contractedPowerLabel: '>4.6 GW contracted',
      powerStatus: 'REPORTED',
      accelerators: 'NVIDIA GB300 / GB200 / B200 / H200 / H100',
      acceleratorStatus: 'REPORTED',
      defaultArchMix: { hopper: 45, blackwell: 50, rubin: 5 },
      defaultRateUsdPerHr: 2.50,
      rateStatus: 'ASSUMED',
      publishedPricingNote: 'Public pricing lists dedicated & Kubernetes GPU clusters; $2.50/GPU-hr is an operator-adjustable realizable fleet blended assumption.',
      overlapRisk: 'Leases third-party colocation capacity (including Core Scientific and regional partners); non-additive with host colocator totals without deduplication.',
      primarySources: [
        {
          label: 'CoreWeave Q3 2026 Form 8-K (EX-99.1)',
          date: '2026-11-10',
          url: 'https://www.sec.gov/Archives/edgar/data/1769628/000176962826000461/coreweave3q26earningspress.htm',
          note: 'Confirms >1.7 GW active power, >4.6 GW contracted power, ~$132.5B revenue backlog, $37B-$38B FY26 CapEx.'
        },
        {
          label: 'CoreWeave Pricing',
          date: '2026-12-03',
          url: 'https://www.coreweave.com/pricing',
          note: 'Official product & cluster pricing schedule.'
        }
      ],
      headlineSummary: 'Q3 2026 SEC disclosure confirms >1.7 GW active power and >4.6 GW contracted power across US and international campuses. GPU fleet count is an analyst modeling baseline, not a company-disclosed inventory figure.'
    },
    {
      slug: 'nebius',
      name: 'Nebius',
      priority: 2,
      hasPersonalizedPage: true,
      url: '/neocloud/nebius',
      commercialEntryPoint: 'Capacity constraints and managed inference economics',
      modeledGpus: 160000,
      gpuBaselineStatus: 'ESTIMATED',
      fleetConfidence: 'Low',
      activePowerLabel: 'Active tranches ramping; NJ remaining shifted to 2Q27',
      contractedPowerLabel: '>4 GW contracted (5 GW YE26 target)',
      powerStatus: 'REPORTED',
      accelerators: 'NVIDIA GB300 NVL72 / B300 / B200 / H200 / H100',
      acceleratorStatus: 'REPORTED',
      defaultArchMix: { hopper: 40, blackwell: 55, rubin: 5 },
      defaultRateUsdPerHr: 2.50,
      rateStatus: 'ASSUMED',
      publishedPricingNote: 'Nebius publishes AI Cloud GPU instance rates plus Token Factory serverless/managed inference pricing; $2.50/GPU-hr is an adjustable blended fleet realization assumption.',
      overlapRisk: 'Utilizes both owned greenfield AI factories (Finland, Missouri, Alabama) and third-party colocation/asset-light partner sites; exclude partner-owned capacity in aggregate rollups.',
      primarySources: [
        {
          label: 'Nebius Q3 2026 Form 6-K (EX-99.2 Shareholder Letter)',
          date: '2026-11-12',
          url: 'https://www.sec.gov/Archives/edgar/data/1513845/000110465926126008/tm2629571d1_ex99-2.htm',
          note: 'Confirms >4 GW contracted power, 5 GW YE26 target, third-party colocation schedule shifts into 1H27, $981M Q3 revenue, $6.4B Sept ARR.'
        },
        {
          label: 'Nebius AI Cloud Pricing',
          date: '2026-12-03',
          url: 'https://nebius.com/prices',
          note: 'Official compute & Token Factory inference pricing.'
        }
      ],
      headlineSummary: 'Q3 2026 SEC filing confirms >4 GW contracted power with third-party colocation schedule shifts pushing select capacity tranches into 1H 2027—making recovered utilization on deployed GPUs immediately valuable.'
    },
    {
      slug: 'crusoe',
      name: 'Crusoe',
      priority: 3,
      hasPersonalizedPage: true,
      url: '/neocloud/crusoe',
      commercialEntryPoint: 'Energy-to-computation productivity',
      modeledGpus: 400000,
      gpuBaselineStatus: 'ESTIMATED',
      fleetConfidence: 'Low',
      activePowerLabel: '1 GW gross operational capacity',
      contractedPowerLabel: '6 GW+ gross contracted capacity',
      powerStatus: 'REPORTED',
      accelerators: 'NVIDIA GB300 / B300 / B200 / H200 / H100 & AMD MI355X / MI300X',
      acceleratorStatus: 'REPORTED',
      defaultArchMix: { hopper: 45, blackwell: 50, rubin: 5 },
      defaultRateUsdPerHr: 2.50,
      rateStatus: 'ASSUMED',
      publishedPricingNote: 'Crusoe Cloud publishes GPU instance and Managed Inference pricing (>$100M inference ARR); $2.50/GPU-hr is an adjustable blended fleet realization assumption.',
      overlapRisk: 'Abilene and hyperscale AI factory campuses host customer-dedicated infrastructure (e.g., OpenAI/Microsoft allocations); gross operational MW does not equal Crusoe-owned cloud GPUs.',
      primarySources: [
        {
          label: 'Crusoe $3.9B Series F Corporate Announcement',
          date: '2026-09-17',
          url: 'https://www.crusoe.ai/resources/newsroom/crusoe-announces-series-f-funding',
          note: 'Confirms 1 GW gross operational, 6 GW+ gross contracted capacity, $140B+ TCV, >$100M Managed Inference ARR.'
        },
        {
          label: 'Crusoe Cloud Pricing',
          date: '2026-12-03',
          url: 'https://www.crusoe.ai/cloud/pricing',
          note: 'Official Crusoe Cloud GPU and serverless pricing.'
        }
      ],
      headlineSummary: 'September 17, 2026 disclosure confirms 1 GW gross operational and 6 GW+ contracted capacity across vertically integrated AI factories and Crusoe Cloud. Power capacity includes tenant-dedicated campuses and does not establish GPU ownership.'
    },
    {
      slug: 'lambda',
      name: 'Lambda',
      priority: 4,
      hasPersonalizedPage: true,
      url: '/neocloud/lambda',
      commercialEntryPoint: 'Differentiated GPU cloud and inference services',
      modeledGpus: 50000,
      gpuBaselineStatus: 'ESTIMATED',
      fleetConfidence: 'Low',
      activePowerLabel: 'Total active power not disclosed',
      contractedPowerLabel: 'Not disclosed',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA GB300 NVL72 / HGX B200 / H100 SXM & PCIe / GH200 / A100',
      acceleratorStatus: 'REPORTED',
      defaultArchMix: { hopper: 60, blackwell: 40, rubin: 0 },
      defaultRateUsdPerHr: 2.50,
      rateStatus: 'ASSUMED',
      publishedPricingNote: 'Published on-demand rates (2026-12-03): HGX B200 $7.69/GPU-hr, HGX H100 $4.59/GPU-hr, H100 SXM $4.69-$4.89/hr, GH200 $2.59/hr, A100 80GB $3.19/hr. Simulator defaults to conservative $2.50/GPU-hr blended realization.',
      overlapRisk: 'Relies on mixed owned and colocated facilities across US regions; avoid double-counting against colocation hosts.',
      primarySources: [
        {
          label: 'Lambda AI Infrastructure',
          date: '2026-12-03',
          url: 'https://lambda.com/ai-infrastructure',
          note: 'Confirms tens of thousands of NVIDIA GPU deployments including GB300 NVL72 systems; total installed fleet not disclosed.'
        },
        {
          label: 'Lambda Cloud GPU Pricing',
          date: '2026-12-03',
          url: 'https://lambda.com/pricing',
          note: 'Published per-GPU-hour on-demand pricing across B200, H100, GH200, A100.'
        }
      ],
      headlineSummary: 'Public product documentation confirms multi-generational NVIDIA deployments including GB300 NVL72 and HGX B200/H100 clusters with transparent per-hour pricing, while total fleet GPU count and active megawatts remain undisclosed.'
    },
    {
      slug: 'fluidstack',
      name: 'Fluidstack',
      priority: 5,
      hasPersonalizedPage: true,
      url: '/neocloud/fluidstack',
      commercialEntryPoint: 'Infrastructure utilization and customer economics',
      modeledGpus: 35000,
      gpuBaselineStatus: 'ESTIMATED',
      fleetConfidence: 'Low',
      activePowerLabel: 'Total active power not verified',
      contractedPowerLabel: 'Not verified',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA B200 / H200 / H100 / A100 clusters',
      acceleratorStatus: 'REPORTED',
      defaultArchMix: { hopper: 65, blackwell: 35, rubin: 0 },
      defaultRateUsdPerHr: 2.50,
      rateStatus: 'ASSUMED',
      publishedPricingNote: 'Custom enterprise cluster quotes; retained preliminary modeling assumption of $2.50/GPU-hr pending primary-source reconciliation.',
      overlapRisk: 'High overlap risk: Fluidstack operates bare-metal and partner-sourced clusters across European and North American data center partners.',
      primarySources: [
        {
          label: 'Fluidstack Corporate Platform',
          date: '2026-12-03',
          url: 'https://www.fluidstack.io/',
          note: 'Confirms dedicated NVIDIA GPU clusters and managed infrastructure; total fleet and MW not publicly verified in SEC filings.'
        }
      ],
      headlineSummary: 'Preliminary 35,000 GPU modeling baseline retained pending primary-source verification. Fluidstack emphasizes dedicated multi-node clusters where ExergyNet can directly improve tenant inference throughput.'
    },
    {
      slug: 'iren',
      name: 'IREN (IREN Ltd)',
      priority: 6,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'Secured power-to-AI-cloud conversion',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Disclosed in MW/ARR',
      activePowerLabel: '0.3 GW IT program ramping (Jan/Feb 2027 ARR target)',
      contractedPowerLabel: '>5 GW secured power (>35 GW dev pipeline)',
      powerStatus: 'REPORTED',
      accelerators: 'NVIDIA GB300 NVL72 (Exemplar) / HGX B300 / B200 / H200 / H100',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Vertically integrated owner-operator across Childress, Sweetwater (TX), Mackenzie & Prince George (BC), and Badajoz (Spain).',
      primarySources: [
        {
          label: 'IREN Q1 FY27 Form 8-K (2026-11-05)',
          date: '2026-11-05',
          url: 'https://www.sec.gov/Archives/edgar/data/1878848/000187884826000065/irenreportsq1-fy27result.htm',
          note: '>5 GW secured power, $4B+ contracted ARR program, GB300 NVL72 Exemplar Cloud status at Horizon 1.'
        }
      ]
    },
    {
      slug: 'nscale',
      name: 'Nscale',
      priority: 7,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'Sovereign European & UK GPU cloud density',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Pending filing',
      activePowerLabel: 'Not disclosed in audited filings',
      contractedPowerLabel: 'Not independently verified',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA GPU infrastructure (regional sovereign cloud)',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Evaluate partner-hosted sites vs owned campuses during qualification.',
      primarySources: [
        {
          label: 'Nscale Corporate Platform',
          date: '2026-12-03',
          url: 'https://www.nscale.com/',
          note: 'Hyperscale & sovereign AI cloud positioning verified.'
        }
      ]
    },
    {
      slug: 'together-ai',
      name: 'Together AI',
      priority: 8,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'Managed inference optimization',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Token/serverless focus',
      activePowerLabel: 'Multi-cloud / partner capacity',
      contractedPowerLabel: 'Not disclosed',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA H100 / H200 / B200 dedicated & serverless inference',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'High overlap risk: leases infrastructure across upstream neoclouds and colocators; exclude from raw fleet sums.',
      primarySources: [
        {
          label: 'Together AI Pricing',
          date: '2026-12-03',
          url: 'https://www.together.ai/pricing',
          note: 'Published serverless token inference and dedicated GPU cluster pricing.'
        }
      ]
    },
    {
      slug: 'tensorwave',
      name: 'TensorWave',
      priority: 9,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'AMD Instinct memory-bandwidth inference efficiency',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Power contract disclosed',
      activePowerLabel: 'Operational clusters (total MW undisclosed)',
      contractedPowerLabel: '457 MW OpenAI AMD infrastructure agreement',
      powerStatus: 'REPORTED',
      accelerators: 'AMD Instinct MI300X / MI325X / MI355X / MI455X',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Requires explicit AMD ROCm benchmark qualification prior to enterprise GPU-time projections.',
      primarySources: [
        {
          label: 'TensorWave 457 MW OpenAI Partnership Announcement',
          date: '2026-11-16',
          url: 'https://tensorwave.com/blog/tensorwave-to-provide-openai-with-457-megawatts-of-amd-powered-ai-infrastructure',
          note: 'Confirms multi-year 457 MW AMD-powered AI infrastructure partnership.'
        }
      ]
    },
    {
      slug: 'gmi-cloud',
      name: 'GMI Cloud',
      priority: 10,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'Dedicated NVIDIA inference & cluster pricing efficiency',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Pricing disclosed',
      activePowerLabel: 'Not disclosed',
      contractedPowerLabel: 'Not disclosed',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA GB200 ($8.00/hr+) / B200 ($5.00/hr+) / H200 ($3.20/hr+) / H100 ($2.60/hr+)',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Operates dedicated clusters across partner data centers.',
      primarySources: [
        {
          label: 'GMI Cloud Pricing',
          date: '2026-12-03',
          url: 'https://www.gmicloud.ai/en/pricing',
          note: 'Published hourly rates across H100, H200, B200, GB200.'
        }
      ]
    },
    {
      slug: 'firmus',
      name: 'Firmus',
      priority: 11,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'Immersion-cooled sustainable AI factories',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Pending primary verification',
      activePowerLabel: 'Not verified in SEC filings',
      contractedPowerLabel: 'Not verified',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA liquid/immersion-cooled GPU factories',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Verify site-level MW ownership vs tenant reservations.',
      primarySources: [
        {
          label: 'Firmus Corporate Platform',
          date: '2026-12-03',
          url: 'https://www.firmus.co/',
          note: 'AI factory / immersion cooling platform verified.'
        }
      ]
    },
    {
      slug: 'vultr',
      name: 'Vultr',
      priority: 12,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: '34-region distributed cloud inference',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Multi-region cloud',
      activePowerLabel: '34 cloud regions (total MW undisclosed)',
      contractedPowerLabel: 'Not disclosed',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA Vera Rubin / GB300 / B300 / B200 / H100 / A100 & AMD MI355X / MI300X',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Global colocation footprint across 34 regions.',
      primarySources: [
        {
          label: 'Vultr Cloud GPU',
          date: '2026-12-03',
          url: 'https://www.vultr.com/products/cloud-gpu/',
          note: 'Confirms 34 cloud regions and NVIDIA/AMD GPU offerings.'
        }
      ]
    },
    {
      slug: 'runpod',
      name: 'RunPod',
      priority: 13,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'Developer adoption and rapid serverless integration',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Marketplace + Secure Cloud',
      activePowerLabel: 'Distributed host/cloud mix (not disclosed)',
      contractedPowerLabel: 'Not disclosed',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA H100 / H200 / B200 / A100 / L40S / RTX clusters',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Community/partner host capacity overlaps upstream providers; exclude from aggregate fleet sums.',
      primarySources: [
        {
          label: 'RunPod Pricing',
          date: '2026-12-03',
          url: 'https://www.runpod.io/pricing',
          note: 'Serverless and on-demand pod pricing verified.'
        }
      ]
    },
    {
      slug: 'hyperstack',
      name: 'Hyperstack',
      priority: 14,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'European/UK high-margin GPU cloud',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Pricing disclosed',
      activePowerLabel: 'Not disclosed',
      contractedPowerLabel: 'Not disclosed',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA B300 ($10.00/hr) / B200 ($7.00/hr) / H200 SXM ($5.00/hr) / H100 SXM ($3.84/hr)',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'NexGen Cloud / European partner colocation footprint.',
      primarySources: [
        {
          label: 'Hyperstack GPU Pricing',
          date: '2026-12-03',
          url: 'https://www.hyperstack.cloud/gpu-pricing',
          note: 'On-demand and reserved rates verified 2026-12-03.'
        }
      ]
    },
    {
      slug: 'verda',
      name: 'Verda (formerly DataCrunch)',
      priority: 15,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'European sovereign AI & long-context token API',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'Pricing disclosed',
      activePowerLabel: 'Not disclosed',
      contractedPowerLabel: 'Not disclosed',
      powerStatus: 'UNKNOWN',
      accelerators: 'NVIDIA GB300 NVL72 ($15.46/hr) / B300 ($13.44/hr) / B200 ($10.29/hr) / H200 ($7.256/hr) / H100 ($5.563/hr)',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'European colocation & renewable grid footprint.',
      primarySources: [
        {
          label: 'Verda Pricing',
          date: '2026-12-03',
          url: 'https://verda.com/pricing',
          note: 'On-demand, spot, reserved, and serverless inference API pricing verified.'
        }
      ]
    },
    {
      slug: 'whitefiber',
      name: 'WhiteFiber (WYFI)',
      priority: 16,
      hasPersonalizedPage: false,
      url: '/neocloud/#register',
      commercialEntryPoint: 'Turnkey private AI & colocation capacity efficiency',
      modeledGpus: null,
      gpuBaselineStatus: 'UNKNOWN',
      fleetConfidence: 'SEC power disclosed',
      activePowerLabel: 'NC-1 campus operational; NC-2/NC-3 closed Nov 2026',
      contractedPowerLabel: '60 MW initial NC-2/NC-3 (up to ~200 MW expansion)',
      powerStatus: 'REPORTED',
      accelerators: 'NVIDIA GB300 / Blackwell reserved clusters (min 256 GPUs, 12-mo)',
      acceleratorStatus: 'REPORTED',
      overlapRisk: 'Bit Digital subsidiary; exclude from overlapping tenant cloud counts.',
      primarySources: [
        {
          label: 'WhiteFiber Form 8-K (EX-99.1, 2026-11-03)',
          date: '2026-11-03',
          url: 'https://www.sec.gov/Archives/edgar/data/2042022/000121390026115575/ea031063901ex99-1.htm',
          note: 'Confirms NC-2 and NC-3 acquisition (60 MW initial gross utility capacity, scaling to ~200 MW).'
        },
        {
          label: 'WhiteFiber Pricing',
          date: '2026-12-03',
          url: 'https://www.whitefiber.com/gpu-pricing',
          note: 'Confirms minimum 32-node / 256-GPU reservations.'
        }
      ]
    }
  ];

  var SCENARIO_PRESETS = {
    conservative: {
      id: 'conservative',
      label: 'Conservative (Default)',
      eligibleSharePct: 15,
      penetrationPct: 30,
      gpuTimeReductionPct: 30,
      concurrencyEfficiencyFactor: 0.90,
      integrationCostUsdPerReleasedHr: 0.20,
      note: 'Conservative baseline: 15% eligible share x 30% rollout x 30% time reduction x 0.90 concurrency derate = 1.22% fleet release.'
    },
    reference: {
      id: 'reference',
      label: 'Reference (6%)',
      eligibleSharePct: 30,
      penetrationPct: 50,
      gpuTimeReductionPct: 40,
      concurrencyEfficiencyFactor: 1.00,
      integrationCostUsdPerReleasedHr: 0.00,
      note: 'Reference sensitivity case: 30% eligible share x 50% penetration x 40% realized GPU-time reduction = 6.00% fleet release.'
    },
    high_adoption: {
      id: 'high_adoption',
      label: 'High Adoption (16.03%)',
      eligibleSharePct: 45,
      penetrationPct: 75,
      gpuTimeReductionPct: 50,
      concurrencyEfficiencyFactor: 0.95,
      integrationCostUsdPerReleasedHr: 0.15,
      note: 'High-adoption sensitivity case: 45% eligible inference share x 75% rollout x 50% time reduction x 0.95 concurrency = 16.03% fleet release.'
    }
  };

  function toFiniteNumber(val, fallback) {
    if (typeof val === 'number') {
      return Number.isFinite(val) ? val : fallback;
    }
    if (typeof val === 'string' && val.trim() !== '') {
      var parsed = Number(val);
      return Number.isFinite(parsed) ? parsed : fallback;
    }
    return fallback;
  }

  function clamp(val, min, max, fallback, warnings, fieldName) {
    var raw = toFiniteNumber(val, NaN);
    if (!Number.isFinite(raw)) {
      if (warnings && fieldName) {
        warnings.push(fieldName + ' was invalid or missing; defaulted to ' + fallback + '.');
      }
      return fallback;
    }
    if (raw < min) {
      if (warnings && fieldName) {
        warnings.push(fieldName + ' clamped from ' + raw + ' to minimum ' + min + '.');
      }
      return min;
    }
    if (raw > max) {
      if (warnings && fieldName) {
        warnings.push(fieldName + ' clamped from ' + raw + ' to maximum ' + max + '.');
      }
      return max;
    }
    return raw;
  }

  function normalizeArchMix(archMix) {
    var m = archMix || {};
    var h = clamp(m.hopper, 0, 100, 45);
    var b = clamp(m.blackwell, 0, 100, 45);
    var r = clamp(m.rubin, 0, 100, 10);
    var total = h + b + r;
    if (total <= 0) {
      return { hopperPct: 45, blackwellPct: 45, rubinPct: 10, normalized: true };
    }
    return {
      hopperPct: (h / total) * 100,
      blackwellPct: (b / total) * 100,
      rubinPct: (r / total) * 100,
      normalized: Math.abs(total - 100) > 0.01
    };
  }

  function simulate(rawInput) {
    var input = rawInput || {};
    var warnings = [];

    var fleetGpus = Math.round(clamp(input.fleetGpus, 0, 100000000, 1000000, warnings, 'fleetGpus'));
    var inferenceSharePct = clamp(input.inferenceSharePct, 0, 100, 60, warnings, 'inferenceSharePct');
    var persistentOfInferencePct = clamp(input.persistentOfInferencePct, 0, 100, 50, warnings, 'persistentOfInferencePct');
    var deriveEligibleFromInference = Boolean(input.deriveEligibleFromInference);

    var eligibleSharePct = deriveEligibleFromInference
      ? (inferenceSharePct * persistentOfInferencePct) / 100
      : clamp(input.eligibleSharePct, 0, 100, 30, warnings, 'eligibleSharePct');

    var penetrationPct = clamp(input.penetrationPct, 0, 100, 50, warnings, 'penetrationPct');
    var gpuTimeReductionPct = clamp(input.gpuTimeReductionPct, 0, 100, 40, warnings, 'gpuTimeReductionPct');
    var concurrencyEfficiencyFactor = clamp(input.concurrencyEfficiencyFactor, 0.25, 1.0, 1.0, warnings, 'concurrencyEfficiencyFactor');
    var baselineUtilizationPct = clamp(input.baselineUtilizationPct, 0, 100, 75, warnings, 'baselineUtilizationPct');
    var prefillSharePct = clamp(input.prefillSharePct, 0, 100, 65, warnings, 'prefillSharePct');

    var avoidablePowerKw = clamp(input.avoidablePowerKw, 0, 20, 1.5, warnings, 'avoidablePowerKw');
    var pueFactor = clamp(input.pueFactor, 1.0, 2.5, 1.0, warnings, 'pueFactor');
    var electricityPriceUsdPerKwh = clamp(input.electricityPriceUsdPerKwh, 0, 5, 0.08, warnings, 'electricityPriceUsdPerKwh');
    var gpuHourRentalRateUsd = clamp(input.gpuHourRentalRateUsd, 0, 200, 2.50, warnings, 'gpuHourRentalRateUsd');
    var integrationCostUsdPerReleasedHr = clamp(input.integrationCostUsdPerReleasedHr, 0, 200, 0.00, warnings, 'integrationCostUsdPerReleasedHr');
    var capexPerGpuUsd = clamp(input.capexPerGpuUsd, 0, 500000, 40000, warnings, 'capexPerGpuUsd');

    var arch = normalizeArchMix(input.archMix);

    var e = eligibleSharePct / 100;
    var p = penetrationPct / 100;
    var rRaw = gpuTimeReductionPct / 100;
    var rEffective = rRaw * concurrencyEfficiencyFactor;
    var u = baselineUtilizationPct / 100;

    var fleetTimeReleasedFraction = e * p * rEffective;
    var fleetTimeReleasedPct = fleetTimeReleasedFraction * 100;
    var retainedDemandPct = 100 - fleetTimeReleasedPct;

    var annualBusyGpuHoursBaseline = fleetGpus * u * HOURS_PER_YEAR;
    var annualGpuHoursReleased = annualBusyGpuHoursBaseline * fleetTimeReleasedFraction;
    var gpuEquivalentsReleased = u > 0 ? annualGpuHoursReleased / (u * HOURS_PER_YEAR) : 0;

    var effectiveFleetThroughputMultiplier = fleetTimeReleasedFraction < 1
      ? 1 / (1 - fleetTimeReleasedFraction)
      : null;
    var targetedWorkloadThroughputMultiplier = rEffective < 1
      ? 1 / (1 - rEffective)
      : null;

    var grossRentalValueUsd = annualGpuHoursReleased * gpuHourRentalRateUsd;
    var annualIntegrationCostUsd = annualGpuHoursReleased * integrationCostUsdPerReleasedHr;
    var netEconomicValueOptionAUsd = grossRentalValueUsd - annualIntegrationCostUsd;

    var annualEnergyAvoidedKwh = annualGpuHoursReleased * avoidablePowerKw * pueFactor;
    var annualEnergyAvoidedMwh = annualEnergyAvoidedKwh / 1000;
    var annualElectricitySavingsUsd = annualEnergyAvoidedKwh * electricityPriceUsdPerKwh;
    var avoidableContinuousPowerMw = annualEnergyAvoidedKwh / (HOURS_PER_YEAR * 1000);

    var potentialDeferredCapexUsd = gpuEquivalentsReleased * capexPerGpuUsd;

    var theoreticalPrefillCeilingPct = (prefillSharePct / 100) * BENCHMARK_ANCHORS['EDT-BENCH-003-GBENCH'].promptTokenReductionPct;
    var exceedsPrefillCeiling = gpuTimeReductionPct > theoreticalPrefillCeilingPct;
    if (exceedsPrefillCeiling) {
      warnings.push(
        'Realized GPU-time reduction (' + gpuTimeReductionPct.toFixed(1) + '%) exceeds indicative prefill-only ceiling (' +
        theoreticalPrefillCeilingPct.toFixed(1) + '% from 88.06% prompt compression x ' + prefillSharePct.toFixed(0) +
        '% prefill share). Verify decode/concurrency assumptions independently.'
      );
    }
    if (arch.rubinPct > 0) {
      warnings.push('Architecture mix includes NVIDIA Rubin (' + arch.rubinPct.toFixed(1) + '%); ExergyNet holds no measured Rubin telemetry—treated as assumed capacity profile.');
    }

    return {
      engineVersion: ENGINE_VERSION,
      classification: 'SIMULATED',
      inputs: {
        fleetGpus: fleetGpus,
        inferenceSharePct: inferenceSharePct,
        trainingSharePct: 100 - inferenceSharePct,
        persistentOfInferencePct: persistentOfInferencePct,
        deriveEligibleFromInference: deriveEligibleFromInference,
        eligibleSharePct: eligibleSharePct,
        penetrationPct: penetrationPct,
        gpuTimeReductionPct: gpuTimeReductionPct,
        concurrencyEfficiencyFactor: concurrencyEfficiencyFactor,
        effectiveTimeReductionPct: rEffective * 100,
        baselineUtilizationPct: baselineUtilizationPct,
        prefillSharePct: prefillSharePct,
        avoidablePowerKw: avoidablePowerKw,
        pueFactor: pueFactor,
        electricityPriceUsdPerKwh: electricityPriceUsdPerKwh,
        gpuHourRentalRateUsd: gpuHourRentalRateUsd,
        integrationCostUsdPerReleasedHr: integrationCostUsdPerReleasedHr,
        capexPerGpuUsd: capexPerGpuUsd,
        archMix: arch
      },
      outputs: {
        fleetTimeReleasedFraction: fleetTimeReleasedFraction,
        fleetTimeReleasedPct: fleetTimeReleasedPct,
        retainedDemandPct: retainedDemandPct,
        annualBusyGpuHoursBaseline: annualBusyGpuHoursBaseline,
        annualGpuHoursReleased: annualGpuHoursReleased,
        gpuEquivalentsReleased: gpuEquivalentsReleased,
        effectiveFleetThroughputMultiplier: effectiveFleetThroughputMultiplier,
        targetedWorkloadThroughputMultiplier: targetedWorkloadThroughputMultiplier,
        theoreticalPrefillCeilingPct: theoreticalPrefillCeilingPct,
        exceedsPrefillCeiling: exceedsPrefillCeiling,
        optionA: {
          grossRentalValueUsd: grossRentalValueUsd,
          annualIntegrationCostUsd: annualIntegrationCostUsd,
          netEconomicValueUsd: netEconomicValueOptionAUsd,
          mutuallyExclusiveWithOptionB: true
        },
        optionB: {
          annualEnergyAvoidedKwh: annualEnergyAvoidedKwh,
          annualEnergyAvoidedMwh: annualEnergyAvoidedMwh,
          annualElectricitySavingsUsd: annualElectricitySavingsUsd,
          avoidableContinuousPowerMw: avoidableContinuousPowerMw,
          mutuallyExclusiveWithOptionA: true
        },
        deferredCapexReference: {
          potentialDeferredCapexUsd: potentialDeferredCapexUsd,
          notAdditiveWithOptionA: true
        }
      },
      warnings: warnings
    };
  }

  function buildScenarioComparison(baseInput) {
    var out = {};
    Object.keys(SCENARIO_PRESETS).forEach(function (key) {
      var preset = SCENARIO_PRESETS[key];
      var merged = Object.assign({}, baseInput, {
        deriveEligibleFromInference: false,
        eligibleSharePct: preset.eligibleSharePct,
        penetrationPct: preset.penetrationPct,
        gpuTimeReductionPct: preset.gpuTimeReductionPct,
        concurrencyEfficiencyFactor: preset.concurrencyEfficiencyFactor,
        integrationCostUsdPerReleasedHr: preset.integrationCostUsdPerReleasedHr
      });
      out[key] = {
        preset: preset,
        simulation: simulate(merged)
      };
    });
    return out;
  }

  function buildSensitivityMatrix(baseInput) {
    var reductions = [20, 30, 40, 50, 60];
    var penetrations = [25, 50, 75, 100];
    return penetrations.map(function (pen) {
      return {
        penetrationPct: pen,
        cells: reductions.map(function (red) {
          var res = simulate(Object.assign({}, baseInput, {
            deriveEligibleFromInference: false,
            penetrationPct: pen,
            gpuTimeReductionPct: red
          }));
          return {
            gpuTimeReductionPct: red,
            fleetTimeReleasedPct: res.outputs.fleetTimeReleasedPct,
            gpuEquivalentsReleased: res.outputs.gpuEquivalentsReleased,
            grossRentalValueUsd: res.outputs.optionA.grossRentalValueUsd,
            annualEnergyAvoidedMwh: res.outputs.optionB.annualEnergyAvoidedMwh
          };
        })
      };
    });
  }

  function buildEvaluationPlan(gpuCount) {
    var allowed = [8, 64, 256];
    var gpus = allowed.indexOf(Number(gpuCount)) >= 0 ? Number(gpuCount) : 64;
    var nodes = gpus / 8;
    return {
      gpus: gpus,
      nodes8x: nodes,
      arms: ['Control Arm A (Baseline Retrieval / Replay)', 'Experimental Arm B (ExergyNet xLMP)'],
      requiredMetrics: [
        'GPU-seconds per correct response (NVML / DCGM + vLLM wall clock)',
        'Joules per correct response (direct board/rack power metering)',
        'Requests per GPU-hour under matched concurrency',
        'TTFT and end-to-end latency (P50, P95, P99)',
        'Accuracy and task completion under matched SLA constraints',
        'HBM / KV-cache memory utilization & batch concurrency ceiling',
        'One-time ingestion and runtime integration overhead',
        'Net economic productivity after integration cost'
      ],
      qualificationRule: 'Equivalent service-level and accuracy constraints required across arms before issuing enterprise-wide projections.'
    };
  }

  function getOperator(slug) {
    for (var i = 0; i < REGISTER_OPERATORS.length; i++) {
      if (REGISTER_OPERATORS[i].slug === slug) {
        return REGISTER_OPERATORS[i];
      }
    }
    return null;
  }

  function formatInt(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  function formatUsd(n) {
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  function formatCompactUsd(n) {
    var abs = Math.abs(n);
    if (abs >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M';
    if (abs >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n.toFixed(0);
  }

  function formatMillions(n) {
    return (n / 1e6).toFixed(2) + 'M';
  }

  function buildAssessmentText(operatorName, simResult) {
    var inp = simResult.inputs;
    var out = simResult.outputs;
    var lines = [
      'EXERGYNET | NEOCLOUD INFRASTRUCTURE PRODUCTIVITY ASSESSMENT (' + ENGINE_VERSION + ')',
      'Operator: ' + operatorName + ' (Not affiliated with or endorsed by ' + operatorName + ')',
      'Classification: SIMULATED SCENARIO ONLY — Not measured operator performance or revenue guarantee',
      '',
      '--- INPUT ASSUMPTIONS (LOCAL BROWSER EXECUTION) ---',
      'Modeled GPU Inventory: ' + formatInt(inp.fleetGpus) + ' GPUs',
      'Eligible Workload Share: ' + inp.eligibleSharePct.toFixed(2) + '% (Inference share ' + inp.inferenceSharePct.toFixed(0) + '%, Training xLMP eligibility 0%)',
      'ExergyNet Deployment Penetration: ' + inp.penetrationPct.toFixed(1) + '%',
      'Realized GPU-Time Reduction (Eligible): ' + inp.gpuTimeReductionPct.toFixed(1) + '% (Concurrency factor ' + inp.concurrencyEfficiencyFactor.toFixed(2) + 'x -> ' + inp.effectiveTimeReductionPct.toFixed(2) + '% effective)',
      'Baseline GPU Utilization: ' + inp.baselineUtilizationPct.toFixed(1) + '%',
      'Avoidable Power per Busy GPU: ' + inp.avoidablePowerKw.toFixed(2) + ' kW (PUE ' + inp.pueFactor.toFixed(2) + 'x) @ $' + inp.electricityPriceUsdPerKwh.toFixed(3) + '/kWh',
      'Realizable GPU-Hour Rental Rate: $' + inp.gpuHourRentalRateUsd.toFixed(2) + '/GPU-hr (Integration cost $' + inp.integrationCostUsdPerReleasedHr.toFixed(2) + '/released GPU-hr)',
      '',
      '--- SIMULATED OUTPUTS ---',
      'Fleet Computational Time Released: ' + out.fleetTimeReleasedPct.toFixed(2) + '% (Retained demand: ' + out.retainedDemandPct.toFixed(2) + '%)',
      'GPU-Equivalent Capacity Released (at baseline util): ' + formatInt(out.gpuEquivalentsReleased) + ' GPUs',
      'Annual GPU-Hours Released: ' + formatMillions(out.annualGpuHoursReleased) + ' hrs/yr',
      'Option A | Redeploy Released Capacity (Gross): ' + formatUsd(out.optionA.grossRentalValueUsd) + '/yr (Net after integration cost: ' + formatUsd(out.optionA.netEconomicValueUsd) + '/yr)',
      'Option B | Reduce Power Consumption (Alternative): ' + formatInt(out.optionB.annualEnergyAvoidedMwh) + ' MWh/yr (' + formatUsd(out.optionB.annualElectricitySavingsUsd) + '/yr electricity savings)',
      'Deferred CapEx Lens (Non-additive): ' + formatUsd(out.deferredCapexReference.potentialDeferredCapexUsd) + ' at $' + formatInt(inp.capexPerGpuUsd) + '/GPU',
      'NOTICE: Options A and B are mutually exclusive uses of the same released capacity and MUST NOT be added together.',
      '',
      '--- PUBLISHED EXPERIMENTAL ANCHOR (EDT-BENCH-003-GBENCH) ---',
      'Prompt token reduction: -88.06% (14,372.5 -> 1,716.2 tokens, 8.37x; LongMemEval-S n=500, Qwen2.5-14B-Instruct-AWQ)',
      'Median latency reduction: -72.27% (16.85s -> 4.67s); Cost/correct reduction: -87.63% ($0.10067 -> $0.01246)',
      'Accuracy: 59.80% vs 57.80% baseline (p=0.3776, not statistically significant). Direct GPU energy not measured (EDT-BENCH-004 physical pending).',
      'DOI: https://doi.org/10.5281/zenodo.24685204 | Evaluation: https://eval.exergynet.org | Contact: ai@exergynet.org'
    ];
    return lines.join('\n');
  }

  function validateEvaluationRequest(req) {
    var r = req || {};
    var org = String(r.organization || '').trim();
    var contact = String(r.contact || '').trim();
    var gpuArch = String(r.gpuArch || 'NVIDIA H100 / H200 SXM');
    var workload = String(r.workload || 'Long-context persistent agent memory');
    var scale = [8, 64, 256].indexOf(Number(r.scaleGpus)) >= 0 ? Number(r.scaleGpus) : 64;
    var execEnv = String(r.executionEnv || 'Operator VPC / Cluster (Customer-Controlled Telemetry)');
    var hasTelemetry = Boolean(r.hasTelemetry);
    var hasMatchedArmA = Boolean(r.hasMatchedArmA);
    var nonConfidentialOk = Boolean(r.nonConfidentialOk);

    var blockers = [];
    if (!org) blockers.push('Organization name is required.');
    if (!contact) blockers.push('Technical contact email or role is required.');
    if (!hasTelemetry) blockers.push('Customer-controlled NVML/DCGM telemetry or wall-clock instrumentation must be confirmed.');
    if (!hasMatchedArmA) blockers.push('Matched baseline Arm A endpoint/SLA target must be available for side-by-side comparison.');
    if (!nonConfidentialOk) blockers.push('Confirm evaluation uses synthetic/authorized test workloads (no confidential customer data submitted publicly).');

    var isExperimentalArch = /AMD|MI300|MI355|Rubin/i.test(gpuArch);
    if (isExperimentalArch) {
      blockers.push('Selected accelerator (' + gpuArch + ') requires architecture pre-qualification beyond NVIDIA Hopper/Blackwell baseline.');
    }

    var eligibleFor48HourTarget = (blockers.length === 0) && (scale <= 64) && !isExperimentalArch;
    var timelineStatement = eligibleFor48HourTarget
      ? 'Eligibility & operational feasibility checks PASS: the 48-hour workload assessment window begins once workload access and feasibility are confirmed (' + scale + ' GPUs on ' + gpuArch + ').'
      : 'Pre-assessment scoping required (' + (blockers.length > 0 ? blockers.length + ' readiness gate(s) open' : '256-GPU multi-node scheduling') + '): the 48-hour workload assessment window begins only after eligibility, workload access, and feasibility confirmation.';

    return {
      organization: org || 'Unspecified Operator',
      contact: contact || 'Unspecified Technical Contact',
      gpuArch: gpuArch,
      workload: workload,
      scaleGpus: scale,
      executionEnv: execEnv,
      hasTelemetry: hasTelemetry,
      hasMatchedArmA: hasMatchedArmA,
      nonConfidentialOk: nonConfidentialOk,
      eligibleFor48HourTarget: eligibleFor48HourTarget,
      blockers: blockers,
      timelineStatement: timelineStatement,
      plan: buildEvaluationPlan(scale)
    };
  }

  return {
    ENGINE_VERSION: ENGINE_VERSION,
    HOURS_PER_YEAR: HOURS_PER_YEAR,
    DEFAULT_SCENARIO_ID: DEFAULT_SCENARIO_ID,
    BENCHMARK_ANCHORS: BENCHMARK_ANCHORS,
    REGISTER_OPERATORS: REGISTER_OPERATORS,
    SCENARIO_PRESETS: SCENARIO_PRESETS,
    simulate: simulate,
    buildScenarioComparison: buildScenarioComparison,
    buildSensitivityMatrix: buildSensitivityMatrix,
    buildEvaluationPlan: buildEvaluationPlan,
    validateEvaluationRequest: validateEvaluationRequest,
    getOperator: getOperator,
    buildAssessmentText: buildAssessmentText,
    formatInt: formatInt,
    formatUsd: formatUsd,
    formatCompactUsd: formatCompactUsd,
    formatMillions: formatMillions
  };
}));
