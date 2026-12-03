(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ExergyNetInfraEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ENGINE_VERSION = 'EDT-INFRASTRUCTURE-001-v1.0.0';
  var HOURS_PER_YEAR = 8760;

  var INFRASTRUCTURE_REGISTER = [
    {
      slug: 'liqid',
      name: 'LIQID',
      category: 'Composable infrastructure',
      priority: 'Immediate',
      hasPersonalizedPage: true,
      url: '/infrastructure/liqid',
      deliveryModel: 'LIQID Matrix software + PCIe Gen5 / CXL 2.0 expansion chassis + LIQID as a Service (single-tenant managed)',
      hardwareArchitecture: 'UltraStack 30 (4-30x AMD Instinct MI350P w/ 4.32 TB HBM3E on Supermicro EPYC 9005), SmartStack, EX-5410C CXL 2.0 (up to 160 TB DRAM), NVIDIA H200 NVL / B200 / RTX PRO 6000',
      integrationPoint: 'Co-optimize physical GPU/CXL KV-cache pooling with ExergyNet logical context compression (open-source vLLM on ROCm / CUDA HTTP inference boundary)',
      engagementStatus: 'Active indirect dialogue (Charles Mbata; LIQID representative proposed EDT-BENCH-001 test)',
      primarySources: [
        { label: 'LIQID UltraStack AMD MI350P', date: '2026-12-03', url: 'https://www.liqid.com/products/ultrastack-amd-mi350p' },
        { label: 'LIQID & AMD at SC26', date: '2026-11-12', url: 'https://www.liqid.com/blog/liqid-amd-sc26' },
        { label: 'LIQID as a Service Release', date: '2026-11-18', url: 'https://www.liqid.com/press-releases/liqid-announces-liqid-as-a-service' }
      ]
    },
    {
      slug: 'amd',
      name: 'AMD',
      category: 'Accelerator manufacturer',
      priority: 'High',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'Data center Instinct accelerators, EPYC 9005 CPUs, ROCm open software & AMD Enterprise AI Reference Stack (OEM/CSP ecosystem)',
      hardwareArchitecture: 'Instinct MI350P (144 GB HBM3E PCIe, 4 TB/s), MI350X / MI355X OAM (288 GB HBM3E, 8 TB/s, MXFP4/MXFP6), ROCm + vLLM',
      integrationPoint: 'Cross-architecture ROCm validation & amdsmi telemetry integration beyond NVIDIA-only experimental environments',
      engagementStatus: 'Prospective ecosystem pathway (not an established partner)',
      primarySources: [
        { label: 'AMD Instinct MI350 Series', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'nvidia',
      name: 'NVIDIA',
      category: 'Accelerator manufacturer',
      priority: 'High',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'HGX / DGX / GB200 & GB300 NVL72 platforms, CUDA-X, TensorRT-LLM, NIM, Run:ai orchestration',
      hardwareArchitecture: 'Hopper (H100/H200 NVL), Blackwell (B200/B300/GB200/GB300 NVL72), Vera Rubin NVL72',
      integrationPoint: 'NIM / vLLM sidecar context optimization + NVML / DCGM physical energy qualification (BENCH-004 target)',
      engagementStatus: 'Prospective target (existing H200 / L4 empirical baselines only; no vendor endorsement)',
      primarySources: [
        { label: 'NVIDIA Blackwell Architecture', date: '2026-12-03', url: 'https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/' }
      ]
    },
    {
      slug: 'gigaio',
      name: 'GigaIO',
      category: 'Composable infrastructure',
      priority: 'Medium',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'FabreX PCIe/CXL composable fabric + Gryf ruggedized multi-sled edge AI supercomputer',
      hardwareArchitecture: 'AMD EPYC compute sleds + up to 5 datacenter GPUs (H100 NVL / L40S / RTX 6000) + up to 5 PB storage sleds',
      integrationPoint: 'Disaggregated GPU fabric + low-footprint edge persistent-state inference',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'GigaIO Gryf & Composable Platform', date: '2026-12-03', url: 'https://www.gigaio.com/' }
      ]
    },
    {
      slug: 'supermicro',
      name: 'Supermicro',
      category: 'Server manufacturer',
      priority: 'High',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'Modular Building Block GPU servers & rack-scale turnkey AI clusters (also underlying host for LIQID UltraStack MI350P)',
      hardwareArchitecture: 'Dual-socket AMD EPYC 9005 & Intel Xeon AI servers supporting NVIDIA HGX/MGX and AMD Instinct MI350P/MI355X',
      integrationPoint: 'Reference AI system stack bundling xLMP state engine with turnkey inference servers',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'AMD MI350P Partner Quote (Supermicro)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'dell',
      name: 'Dell Technologies',
      category: 'Enterprise infrastructure',
      priority: 'High',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'Dell AI Factory + PowerEdge XE/MX enterprise servers (also LIQID SmartStack MX & UltraStack L40S partner)',
      hardwareArchitecture: 'PowerEdge servers with NVIDIA Blackwell/Hopper and AMD Instinct MI350P PCIe accelerators',
      integrationPoint: 'On-premises private AI inference productivity & persistent enterprise agent memory',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'AMD MI350P Partner Quote (Dell PowerEdge)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'hpe',
      name: 'Hewlett Packard Enterprise',
      category: 'Enterprise infrastructure',
      priority: 'High',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'HPE Private Cloud AI & ProLiant Gen11/Gen12 compute + Cray supercomputing',
      hardwareArchitecture: 'HPE ProLiant servers supporting NVIDIA Enterprise AI & AMD Instinct MI350P',
      integrationPoint: 'Enterprise & sovereign air-gapped persistent intelligence deployments',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'AMD MI350P Partner Quote (HPE ProLiant)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'cisco',
      name: 'Cisco',
      category: 'Data center infrastructure',
      priority: 'Medium',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'Cisco UCS AI pods + Nexus HyperFabric / Silicon One data center networking + security',
      hardwareArchitecture: 'UCS accelerated compute nodes + high-radix Ethernet AI fabrics (also LIQID ecosystem partner)',
      integrationPoint: 'Network-efficient inference reducing prompt payload transmission across AI pods',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'AMD MI350P Partner Quote (Cisco Compute)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'lenovo',
      name: 'Lenovo',
      category: 'Enterprise computing',
      priority: 'Medium',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'Lenovo Hybrid AI Advantage & ThinkSystem Neptune liquid/air-cooled GPU servers',
      hardwareArchitecture: 'ThinkSystem AI servers supporting NVIDIA HGX/MGX and AMD Instinct MI350P',
      integrationPoint: 'Private enterprise AI inference throughput & thermal envelope optimization',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'AMD MI350P Partner Quote (Lenovo ISG)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'memverge',
      name: 'MemVerge',
      category: 'Memory infrastructure software',
      priority: 'Medium',
      hasPersonalizedPage: false,
      url: '/infrastructure/#register',
      deliveryModel: 'Memory Machine X (CXL memory tiering software) + MemMachine open-source agent memory + MemoryBox',
      hardwareArchitecture: 'Software-defined CXL DRAM / NVMe tiering over standard x86 & GPU hosts',
      integrationPoint: 'CXL memory-tiering interoperability with deterministic xLMP state shards',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'MemVerge Platform', date: '2026-12-03', url: 'https://www.memverge.com/' }
      ]
    }
  ];

  var LIQID_SYSTEM_PRESETS = {
    4: { gpus: 4, chassis: 1, hbm3eGb: 576, fp8Pf: 9.2, estPowerKw: 4.95, rackUnits: '6U', msrpUsd: 280950, cxlTb: 10 },
    8: { gpus: 8, chassis: 1, hbm3eGb: 1152, fp8Pf: 18.4, estPowerKw: 8.50, rackUnits: '10U', msrpUsd: null, cxlTb: 20 },
    10: { gpus: 10, chassis: 1, hbm3eGb: 1440, fp8Pf: 23.0, estPowerKw: 10.20, rackUnits: '10U', msrpUsd: null, cxlTb: 40 },
    20: { gpus: 20, chassis: 2, hbm3eGb: 2880, fp8Pf: 46.0, estPowerKw: 16.50, rackUnits: '14U', msrpUsd: null, cxlTb: 80 },
    30: { gpus: 30, chassis: 3, hbm3eGb: 4320, fp8Pf: 69.0, estPowerKw: 22.00, rackUnits: '14U-15U', msrpUsd: null, cxlTb: 160 }
  };

  function toFinite(val, fallback) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
    if (typeof val === 'string' && val.trim() !== '') {
      var n = Number(val);
      return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
  }

  function clamp(val, min, max, fallback, warnings, name) {
    var v = toFinite(val, NaN);
    if (!Number.isFinite(v)) {
      if (warnings && name) warnings.push(name + ' invalid; defaulted to ' + fallback + '.');
      return fallback;
    }
    if (v < min) {
      if (warnings && name) warnings.push(name + ' clamped to ' + min + '.');
      return min;
    }
    if (v > max) {
      if (warnings && name) warnings.push(name + ' clamped to ' + max + '.');
      return max;
    }
    return v;
  }

  function simulateCombined(rawInput) {
    var inp = rawInput || {};
    var warnings = [];

    var gpuCount = Math.round(clamp(inp.gpuCount, 1, 256, 30, warnings, 'gpuCount'));
    var hwEnergyMultiplier = clamp(inp.hwEnergyMultiplier, 1.0, 5.0, 1.80, warnings, 'hwEnergyMultiplier');
    var hwThroughputMultiplier = clamp(inp.hwThroughputMultiplier, 1.0, 10.0, 2.00, warnings, 'hwThroughputMultiplier');
    var exergynetTaskEnergyReductionPct = clamp(inp.exergynetTaskEnergyReductionPct, 0, 95, 25.0, warnings, 'exergynetTaskEnergyReductionPct');
    var exergynetDemandReductionPct = clamp(inp.exergynetDemandReductionPct, 0, 95, 50.0, warnings, 'exergynetDemandReductionPct');
    var baselineTasksPerGpuHr = clamp(inp.baselineTasksPerGpuHr, 0, 100000, 120, warnings, 'baselineTasksPerGpuHr');
    var baselineSystemKw = clamp(inp.baselineSystemKw, 0, 500, 22.0, warnings, 'baselineSystemKw');
    var electricityUsdPerKwh = clamp(inp.electricityUsdPerKwh, 0, 5.0, 0.10, warnings, 'electricityUsdPerKwh');
    var valuePerCorrectTaskUsd = clamp(inp.valuePerCorrectTaskUsd, 0, 10.0, 0.015, warnings, 'valuePerCorrectTaskUsd');
    var baselineUtilizationPct = clamp(inp.baselineUtilizationPct, 0, 100, 75, warnings, 'baselineUtilizationPct');
    var cxlPoolTb = clamp(inp.cxlPoolTb, 0, 500, (LIQID_SYSTEM_PRESETS[gpuCount] ? LIQID_SYSTEM_PRESETS[gpuCount].cxlTb : 40), warnings, 'cxlPoolTb');
    var architecture = String(inp.architecture || 'AMD Instinct MI350P (144 GB HBM3E)');

    // Sequential non-blended conditional energy productivity:
    // Stage 1 (Hardware layer): 1 / M_hw relative energy per task -> M_hw productivity
    // Stage 2 (ExergyNet logical layer): additional (1 - r_task) factor on remaining energy per task
    var rTask = exergynetTaskEnergyReductionPct / 100;
    var rDemand = exergynetDemandReductionPct / 100;

    var traditionalProd = 1.0;
    var liqidOnlyProd = hwEnergyMultiplier;
    var combinedProd = rTask < 1 ? hwEnergyMultiplier / (1 - rTask) : Infinity;
    var combinedEnergyReductionPct = Number.isFinite(combinedProd) && combinedProd > 0
      ? (1 - (1 / combinedProd)) * 100
      : 100;

    var liqidOnlyEnergyReductionPct = (1 - (1 / liqidOnlyProd)) * 100;

    // Effective correct-task throughput (bounded, non-multiplicative guard warning if > 4x)
    var exergynetThroughputGain = rDemand < 1 ? 1 / (1 - rDemand) : 1;
    var combinedThroughputMultiplier = hwThroughputMultiplier * exergynetThroughputGain;

    var u = baselineUtilizationPct / 100;
    var annualActiveHours = HOURS_PER_YEAR * u;
    var baselineAnnualTasks = gpuCount * baselineTasksPerGpuHr * annualActiveHours;
    var hwOnlyAnnualTasks = baselineAnnualTasks * hwThroughputMultiplier;
    var combinedAnnualTasks = baselineAnnualTasks * combinedThroughputMultiplier;

    var baselineAnnualKwh = baselineSystemKw * annualActiveHours;
    var combinedConstantWorkKwh = combinedProd > 0 ? baselineAnnualKwh / combinedProd : baselineAnnualKwh;
    var avoidedKwhConstantWork = baselineAnnualKwh - combinedConstantWorkKwh;
    var avoidedElectricityUsdConstantWork = avoidedKwhConstantWork * electricityUsdPerKwh;

    var incrementalTasksOverHwOnly = combinedAnnualTasks - hwOnlyAnnualTasks;
    var incrementalEconomicValueUsd = incrementalTasksOverHwOnly * valuePerCorrectTaskUsd;

    if (exergynetTaskEnergyReductionPct > 60) {
      warnings.push('Assumed additional ExergyNet correct-task energy reduction (' + exergynetTaskEnergyReductionPct.toFixed(0) + '%) is aggressive; physical joule telemetry on AMD MI350P is not yet measured.');
    }
    if (hwEnergyMultiplier > 1.8) {
      warnings.push('Hardware energy multiplier exceeds LIQID published 1.8x headline claim; verify against direct rack telemetry.');
    }
    warnings.push('CONDITIONAL SIMULATION ONLY: Joint LIQID + ExergyNet compatibility and combined correct-task metrics have not yet been benchmarked.');

    return {
      engineVersion: ENGINE_VERSION,
      classification: 'CONDITIONAL_SIMULATION_ONLY',
      inputs: {
        gpuCount: gpuCount,
        architecture: architecture,
        hbm3eTotalGb: gpuCount * 144,
        cxlPoolTb: cxlPoolTb,
        hwEnergyMultiplier: hwEnergyMultiplier,
        hwThroughputMultiplier: hwThroughputMultiplier,
        exergynetTaskEnergyReductionPct: exergynetTaskEnergyReductionPct,
        exergynetDemandReductionPct: exergynetDemandReductionPct,
        baselineTasksPerGpuHr: baselineTasksPerGpuHr,
        baselineSystemKw: baselineSystemKw,
        electricityUsdPerKwh: electricityUsdPerKwh,
        valuePerCorrectTaskUsd: valuePerCorrectTaskUsd,
        baselineUtilizationPct: baselineUtilizationPct
      },
      outputs: {
        traditionalProductivity: traditionalProd,
        liqidOnlyProductivity: liqidOnlyProd,
        liqidOnlyEnergyReductionPct: liqidOnlyEnergyReductionPct,
        combinedProductivity: combinedProd,
        combinedEnergyReductionPct: combinedEnergyReductionPct,
        combinedThroughputMultiplier: combinedThroughputMultiplier,
        baselineAnnualTasks: baselineAnnualTasks,
        hwOnlyAnnualTasks: hwOnlyAnnualTasks,
        combinedAnnualTasks: combinedAnnualTasks,
        incrementalTasksOverHwOnly: incrementalTasksOverHwOnly,
        avoidedKwhConstantWork: avoidedKwhConstantWork,
        avoidedElectricityUsdConstantWork: avoidedElectricityUsdConstantWork,
        incrementalEconomicValueUsd: incrementalEconomicValueUsd
      },
      warnings: warnings
    };
  }

  function buildFactorialProtocol(matchedBaselineAvailable) {
    var hasConv = Boolean(matchedBaselineAvailable);
    return {
      design: hasConv ? '2x2 Full Factorial (4 Arms: A, B, C, D)' : '2-Arm Fallback on LIQID UltraStack (Arms C & D only)',
      matchedBaselineAvailable: hasConv,
      arms: [
        { id: 'A', hardware: 'Conventional 8-GPU Server', software: 'Conventional Retrieval / Replay', active: hasConv },
        { id: 'B', hardware: 'Conventional 8-GPU Server', software: 'ExergyNet xLMP', active: hasConv },
        { id: 'C', hardware: 'LIQID UltraStack (MI350P)', software: 'Conventional Retrieval / Replay', active: true },
        { id: 'D', hardware: 'LIQID UltraStack (MI350P)', software: 'ExergyNet xLMP', active: true }
      ],
      invariants: [
        'Identical model weights (e.g., Llama-3.3-70B / Qwen2.5-14B / gpt-oss-120b) and numerical precision (BF16 / FP8)',
        'Identical inference serving runtime (vLLM OpenAI-compatible server on ROCm)',
        'Identical benchmark corpus (EDT-BENCH-001 / EDT-BENCH-003 LongMemEval-S n=500 + EPIES-001)',
        'Identical accuracy, TTFT, and P95 latency SLA constraints across active arms'
      ],
      requiredMetrics: [
        'Correct tasks per GPU-hour',
        'Correct tasks per Joule (amdsmi/rocm-smi board power + host IPMI/RAPL rack power)',
        'Prompt token demand and KV-cache occupancy',
        'TTFT and P50 / P95 / P99 end-to-end latency',
        'GPU & CXL memory utilization',
        'One-time ingestion & runtime integration overhead',
        'Lifecycle cost per correct task'
      ],
      decomposition: hasConv
        ? 'Quantifies Hardware effect (C vs A), ExergyNet effect (B vs A and D vs C), and Interaction effect ((D - C) - (B - A)).'
        : 'Claim scope strictly limited to ExergyNet differential on LIQID UltraStack (D vs C); hardware attribution against conventional servers is withheld without Arms A & B.'
    };
  }

  function buildAssessmentText(simResult) {
    var inp = simResult.inputs;
    var o = simResult.outputs;
    return [
      'EXERGYNET x LIQID | CONCEPTUAL INFRASTRUCTURE PRODUCTIVITY ASSESSMENT (' + ENGINE_VERSION + ')',
      'Classification: CONDITIONAL SIMULATION ONLY — Joint compatibility and performance have NOT yet been qualified.',
      '',
      '--- CONFIGURATION & ASSUMPTIONS ---',
      'Proposed Evaluation Scale: ' + inp.gpuCount + ' GPUs (' + inp.architecture + ', ' + inp.hbm3eTotalGb + ' GB HBM3E + ' + inp.cxlPoolTb + ' TB CXL pool)',
      'Assumed Hardware Energy-Efficiency Multiplier (LIQID): ' + inp.hwEnergyMultiplier.toFixed(2) + 'x',
      'Assumed Additional Energy Reduction per Correct Task (ExergyNet): ' + inp.exergynetTaskEnergyReductionPct.toFixed(1) + '%',
      'System Power Envelope: ' + inp.baselineSystemKw.toFixed(2) + ' kW @ ' + inp.baselineUtilizationPct.toFixed(0) + '% utilization ($' + inp.electricityUsdPerKwh.toFixed(3) + '/kWh)',
      '',
      '--- NORMALIZED CORRECT-TASK ENERGY PRODUCTIVITY (CONDITIONAL) ---',
      'Traditional Infrastructure: 1.00x',
      'LIQID Scenario: ' + o.liqidOnlyProductivity.toFixed(2) + 'x (-' + o.liqidOnlyEnergyReductionPct.toFixed(2) + '% energy/task)',
      'LIQID + ExergyNet Scenario: ' + o.combinedProductivity.toFixed(2) + 'x (-' + o.combinedEnergyReductionPct.toFixed(2) + '% modeled energy/task)',
      'Constant-Throughput Electricity Sensitivity: ' + Math.round(o.avoidedKwhConstantWork).toLocaleString('en-US') + ' kWh/yr ($' + Math.round(o.avoidedElectricityUsdConstantWork).toLocaleString('en-US') + '/yr)',
      '',
      '--- QUALIFICATION PROTOCOL ---',
      'Requires 4-arm factorial benchmark (Arms A/B/C/D) or 2-arm LIQID-only benchmark (Arms C/D) on ROCm vLLM with amdsmi/IPMI metering.',
      'No existing partnership, vendor endorsement, or AMD ROCm qualification is implied.',
      'Portal: https://exergynet.org/infrastructure/liqid | Evaluation: https://eval.exergynet.org/evaluator | Contact: ai@exergynet.org'
    ].join('\n');
  }

  return {
    ENGINE_VERSION: ENGINE_VERSION,
    HOURS_PER_YEAR: HOURS_PER_YEAR,
    INFRASTRUCTURE_REGISTER: INFRASTRUCTURE_REGISTER,
    LIQID_SYSTEM_PRESETS: LIQID_SYSTEM_PRESETS,
    simulateCombined: simulateCombined,
    buildFactorialProtocol: buildFactorialProtocol,
    buildAssessmentText: buildAssessmentText
  };
}));
