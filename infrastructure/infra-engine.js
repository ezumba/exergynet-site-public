(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ExergyNetInfraEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ENGINE_VERSION = 'EDT-INFRASTRUCTURE-002-v2.0.0';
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
      hardwareArchitecture: 'UltraStack 30 (4-30x AMD Instinct MI350P w/ 4.32 TB HBM3E on Supermicro EPYC 9005), EX-5410C CXL 2.0 (up to 160 TB DRAM), NVIDIA H200 NVL / B200 / RTX PRO 6000',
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
      hasPersonalizedPage: true,
      url: '/infrastructure/amd',
      deliveryModel: 'Data center Instinct accelerators, EPYC 9005/Venice CPUs, ROCm open software & AMD Enterprise AI Reference Stack',
      hardwareArchitecture: 'Instinct MI350P (144 GB HBM3E PCIe, 4 TB/s, 600W TDP), MI350X / MI355X OAM (288 GB HBM3E, 8 TB/s, MXFP4/MXFP6), ROCm + vLLM',
      integrationPoint: 'AMD-native persistent intelligence architecture over ROCm vLLM OpenAI boundary + amdsmi / IPMI energy qualification beyond NVIDIA-only runs',
      engagementStatus: 'Prospective target (not contacted; Q3 2026 Data Center +97% YoY reported)',
      primarySources: [
        { label: 'AMD Instinct MI350 Series', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' },
        { label: 'AMD Q3 2026 Form 8-K (EX-99.1)', date: '2026-11-03', url: 'https://www.sec.gov/Archives/edgar/data/2488/000000248826000210/q32026991.htm' }
      ]
    },
    {
      slug: 'nvidia',
      name: 'NVIDIA',
      category: 'Accelerator manufacturer',
      priority: 'High',
      hasPersonalizedPage: true,
      url: '/infrastructure/nvidia',
      deliveryModel: 'HGX / DGX / GB200 & Vera Rubin NVL72 platforms, CUDA-X, TensorRT-LLM, NVIDIA NIM microservices & NVIDIA AI Enterprise',
      hardwareArchitecture: 'Hopper (H100/H200 NVL), Blackwell (B200/B300/GB200/GB300 NVL72), Vera Rubin NVL72 (shipped Q3 FY27)',
      integrationPoint: 'Complementary context-demand layer ahead of NIM / TensorRT-LLM / vLLM containers; builds on authorized H200 EVD-001 (~11.3x throughput) while keeping Blackwell/Rubin unmeasured',
      engagementStatus: 'Prospective target (not contacted; $107.6B Q3 FY27 Data Center revenue reported)',
      primarySources: [
        { label: 'NVIDIA Q3 FY27 Form 8-K (EX-99.1)', date: '2026-11-17', url: 'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000088/q3fy27pr.htm' },
        { label: 'NVIDIA NIM Developer Platform', date: '2026-12-03', url: 'https://developer.nvidia.com/nim' },
        { label: 'NVIDIA Blackwell Architecture', date: '2026-12-03', url: 'https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/' }
      ]
    },
    {
      slug: 'gigaio',
      name: 'GigaIO',
      category: 'Composable infrastructure',
      priority: 'Medium',
      hasPersonalizedPage: true,
      url: '/infrastructure/gigaio',
      deliveryModel: 'FabreX PCIe/CXL composable fabric + Gryf ruggedized suitcase AI supercomputer & Manticore near-edge rack',
      hardwareArchitecture: 'Gryf (AMD EPYC compute sleds + up to 5 datacenter GPUs H100 NVL/L40S + up to 5 PB storage, dual 2,500W PSU; stackable 5x to 30 sleds); Manticore up to 16 GPUs',
      integrationPoint: 'Maximize persistent-state inference capacity under strict edge power (2.5 kW PSU) and air-gapped 5-GPU chassis limits',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'GigaIO Gryf Edge AI Supercomputer', date: '2026-12-03', url: 'https://www.gigaio.com/products/gryf' },
        { label: 'GigaIO Composable Platform', date: '2026-12-03', url: 'https://www.gigaio.com/' }
      ]
    },
    {
      slug: 'supermicro',
      name: 'Supermicro',
      category: 'Server manufacturer',
      priority: 'High',
      hasPersonalizedPage: true,
      url: '/infrastructure/supermicro',
      deliveryModel: 'Data Center Building Block Solutions (DCBBS) rack-scale turnkey AI clusters & modular AMD/NVIDIA GPU servers',
      hardwareArchitecture: 'Dual-socket AMD EPYC 9005 & Intel Xeon servers hosting NVIDIA HGX/MGX Blackwell/Hopper and AMD Instinct MI350P/MI355X ($19.9B Q1 FY27 sales)',
      integrationPoint: 'Pre-qualified ExergyNet reference software profile bundled on turnkey AMD & NVIDIA DCBBS inference racks',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'Supermicro Q1 FY27 Form 10-Q / 8-K', date: '2026-11-06', url: 'https://www.sec.gov/Archives/edgar/data/1375365/000137536526000027/smci-20260930.htm' },
        { label: 'AMD MI350P Partner Documentation', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'dell',
      name: 'Dell Technologies',
      category: 'Enterprise infrastructure',
      priority: 'High',
      hasPersonalizedPage: true,
      url: '/infrastructure/dell',
      deliveryModel: 'Dell AI Factory with NVIDIA + Dell AI Platform with AMD + PowerEdge XE/MX enterprise servers & Dell APEX',
      hardwareArchitecture: 'PowerEdge AI racks ($132.3B AI backlog, 7,500+ Dell AI Factory deployments reported in Q3 FY27 8-K)',
      integrationPoint: 'Sovereign on-premises persistent enterprise intelligence improving multi-year lifecycle inference economics without cloud API leakage',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'Dell Q3 FY27 Form 8-K (EX-99.1)', date: '2026-11-24', url: 'https://www.sec.gov/Archives/edgar/data/1571996/000157199626000050/exhibit991earnings8kq3fy27.htm' },
        { label: 'Dell AI Solutions', date: '2026-12-03', url: 'https://www.dell.com/en-us/shop/scc/sc/artificial-intelligence' }
      ]
    },
    {
      slug: 'hpe',
      name: 'Hewlett Packard Enterprise',
      category: 'Enterprise infrastructure',
      priority: 'High',
      hasPersonalizedPage: true,
      url: '/infrastructure/hpe',
      deliveryModel: 'HPE Private Cloud AI, ProLiant Gen11/Gen12 accelerated compute, HPE Cray HPC & Juniper AI networking',
      hardwareArchitecture: 'ProLiant & Cray liquid/air-cooled AI systems ($14.5B Q4 FY26 revenue, +50% YoY reported) supporting NVIDIA & AMD Instinct MI350P',
      integrationPoint: 'Governed, air-gapped sovereign persistent intelligence inside customer-controlled Private Cloud AI & HPC environments',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'HPE Q4 FY26 Form 8-K (EX-99.1)', date: '2026-11-23', url: 'https://www.sec.gov/Archives/edgar/data/1645590/000164559026000097/ex-991x11232026x8k.htm' },
        { label: 'AMD MI350P Partner Quote (HPE ProLiant)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'cisco',
      name: 'Cisco',
      category: 'Data center infrastructure',
      priority: 'Medium',
      hasPersonalizedPage: true,
      url: '/infrastructure/cisco',
      deliveryModel: 'Cisco UCS AI Pods, Nexus HyperFabric, Cisco Silicon One AI networking & zero-trust observability',
      hardwareArchitecture: 'UCS accelerated servers + Silicon One 800G/AI Ethernet fabrics (+43% Networking growth in Q1 FY27 Form 10-Q)',
      integrationPoint: 'Reduce redundant prompt payloads entering UCS inference pods; network bandwidth & latency savings measured separately, never inferred 1:1 from tokens',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'Cisco Q1 FY27 Form 10-Q', date: '2026-11-17', url: 'https://www.sec.gov/Archives/edgar/data/858877/000085887726000185/csco-20261024.htm' },
        { label: 'AMD MI350P Partner Quote (Cisco Compute)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'lenovo',
      name: 'Lenovo',
      category: 'Enterprise computing',
      priority: 'Medium',
      hasPersonalizedPage: true,
      url: '/infrastructure/lenovo',
      deliveryModel: 'Lenovo Hybrid AI Advantage, ThinkSystem V3/V4/V5 & Neptune liquid-cooled servers, ThinkEdge SE455 V3/SE450',
      hardwareArchitecture: 'ThinkSystem SR680a/SR685a/SC777 V4 & ThinkEdge AI platforms with XCC2/XCC3 management supporting NVIDIA & AMD MI350P',
      integrationPoint: 'Enterprise & edge persistent inference stack deployed across ThinkSystem data center and ThinkEdge remote nodes',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'Lenovo Press ThinkSystem V3/V4 Guide', date: '2024-11-22', url: 'https://lenovopress.lenovo.com/lp1991-thinksystem-v3-v4-server-firmware-and-drivers-best-practices-advanced-guide' },
        { label: 'AMD MI350P Partner Quote (Lenovo ISG)', date: '2026-12-03', url: 'https://www.amd.com/en/products/accelerators/instinct/mi350.html' }
      ]
    },
    {
      slug: 'memverge',
      name: 'MemVerge',
      category: 'Memory infrastructure software',
      priority: 'Medium',
      hasPersonalizedPage: true,
      url: '/infrastructure/memverge',
      deliveryModel: 'Memory Machine X (CXL memory tiering), Memory Machine AI (GPU fractionalization/checkpointing), open-source MemMachine & MemoryBox',
      hardwareArchitecture: 'Software-defined CXL DRAM / NVMe tiering + Kubernetes GPU MIG/timeslicing + graph/SQL agent memory layer',
      integrationPoint: 'Complementary physical CXL tiering (Memory Machine X) vs. competitive boundary in logical agent memory (MemMachine vs. deterministic SHA-256 xLMP)',
      engagementStatus: 'Prospective target (not contacted)',
      primarySources: [
        { label: 'MemVerge Platform & Memory Machine X', date: '2026-12-03', url: 'https://memverge.ai/product/memory-machine-cxl' },
        { label: 'MemVerge Memory Machine AI', date: '2026-12-03', url: 'https://memverge.ai/product/memory-machine-ai' },
        { label: 'MemMachine Agent Memory', date: '2026-12-03', url: 'https://memmachine.ai/' }
      ]
    }
  ];

  var LIQID_SYSTEM_PRESETS = {
    4: { gpus: 4, chassis: 1, hbm3eGb: 576, fp8Pf: 9.2, estPowerKw: 4.95, rackUnits: '6U', msrpUsd: 280950, cxlTb: 10 },
    8: { gpus: 8, chassis: 1, hbm3eGb: 1152, fp8Pf: 18.4, estPowerKw: 8.50, rackUnits: '10U', msrpUsd: 520000, cxlTb: 20 },
    10: { gpus: 10, chassis: 1, hbm3eGb: 1440, fp8Pf: 23.0, estPowerKw: 10.20, rackUnits: '10U', msrpUsd: 640000, cxlTb: 40 },
    20: { gpus: 20, chassis: 2, hbm3eGb: 2880, fp8Pf: 46.0, estPowerKw: 16.50, rackUnits: '14U', msrpUsd: 1200000, cxlTb: 80 },
    30: { gpus: 30, chassis: 3, hbm3eGb: 4320, fp8Pf: 69.0, estPowerKw: 22.00, rackUnits: '14U-15U', msrpUsd: 1750000, cxlTb: 160 }
  };

  // Company-specific conservative default profiles.
  // CRITICAL RULE (Order 4): Where a company-specific hardware multiplier is unavailable,
  // default strictly to neutral 1.00x hardware baseline rather than inventing a gain.
  var COMPANY_PROFILES = {
    liqid: {
      slug: 'liqid',
      gpuCount: 30,
      architecture: 'AMD Instinct MI350P (144 GB HBM3E)',
      serverRackConfig: 'LIQID UltraStack 30 on Supermicro EPYC 9005 (~22 kW air-cooled)',
      vramPerGpuGb: 144,
      cxlPoolTb: 160,
      hwEnergyMultiplier: 1.80,
      hwThroughputMultiplier: 2.00,
      hwMultiplierNote: 'Conditional LIQID manufacturer claim (up to 1.8x tok/W; not independently qualified with ExergyNet).',
      eligibleWorkloadSharePct: 50,
      penetrationPct: 60,
      exergynetDemandReductionPct: 50,
      exergynetTaskEnergyReductionPct: 25,
      baselineTasksPerGpuHr: 120,
      baselineSystemKw: 22.0,
      acquisitionCostUsd: 1750000,
      annualOpsCostUsd: 45000,
      integrationOverheadPct: 8,
      baselineCostPerCorrectTaskUsd: 0.050,
      baselineUtilizationPct: 75,
      electricityUsdPerKwh: 0.10
    },
    amd: {
      slug: 'amd',
      gpuCount: 8,
      architecture: 'AMD Instinct MI350X / MI350P (ROCm + vLLM)',
      serverRackConfig: '8x AMD Instinct Inference Node (EPYC 9005 Host)',
      vramPerGpuGb: 288,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x baseline (no ExergyNet AMD ROCm execution or joint multiplier assumed).',
      eligibleWorkloadSharePct: 35,
      penetrationPct: 50,
      exergynetDemandReductionPct: 35,
      exergynetTaskEnergyReductionPct: 20,
      baselineTasksPerGpuHr: 140,
      baselineSystemKw: 10.5,
      acquisitionCostUsd: 320000,
      annualOpsCostUsd: 18000,
      integrationOverheadPct: 10,
      baselineCostPerCorrectTaskUsd: 0.050,
      baselineUtilizationPct: 75,
      electricityUsdPerKwh: 0.10
    },
    nvidia: {
      slug: 'nvidia',
      gpuCount: 8,
      architecture: 'NVIDIA H200 SXM / HGX B200 (TensorRT-LLM / NIM / vLLM)',
      serverRackConfig: '8-GPU HGX H200 Inference Node (~10.2 kW rack envelope)',
      vramPerGpuGb: 141,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x hardware baseline. Only single-H200 throughput (~11.3x EVD-001) is measured; Blackwell/Rubin unmeasured.',
      eligibleWorkloadSharePct: 40,
      penetrationPct: 50,
      exergynetDemandReductionPct: 40,
      exergynetTaskEnergyReductionPct: 25,
      baselineTasksPerGpuHr: 160,
      baselineSystemKw: 10.2,
      acquisitionCostUsd: 360000,
      annualOpsCostUsd: 20000,
      integrationOverheadPct: 8,
      baselineCostPerCorrectTaskUsd: 0.050,
      baselineUtilizationPct: 75,
      electricityUsdPerKwh: 0.10
    },
    gigaio: {
      slug: 'gigaio',
      gpuCount: 5,
      architecture: 'GigaIO Gryf Edge Case (5x NVIDIA H100 NVL / L40S)',
      serverRackConfig: 'GigaIO Gryf Portable Case (2.5 kW dual PSU, EPYC sleds + FabreX)',
      vramPerGpuGb: 94,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x hardware baseline; edge power envelope fixed at 2.5 kW.',
      eligibleWorkloadSharePct: 45,
      penetrationPct: 60,
      exergynetDemandReductionPct: 35,
      exergynetTaskEnergyReductionPct: 20,
      baselineTasksPerGpuHr: 95,
      baselineSystemKw: 2.5,
      acquisitionCostUsd: 185000,
      annualOpsCostUsd: 8000,
      integrationOverheadPct: 8,
      baselineCostPerCorrectTaskUsd: 0.060,
      baselineUtilizationPct: 65,
      electricityUsdPerKwh: 0.15
    },
    supermicro: {
      slug: 'supermicro',
      gpuCount: 16,
      architecture: 'Supermicro DCBBS Dual-Node (16x NVIDIA / AMD PCIe or HGX)',
      serverRackConfig: 'Supermicro 2-Node Modular AI Rack Building Block (18 kW)',
      vramPerGpuGb: 144,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x baseline (no OEM hardware efficiency multiplier assumed).',
      eligibleWorkloadSharePct: 35,
      penetrationPct: 50,
      exergynetDemandReductionPct: 35,
      exergynetTaskEnergyReductionPct: 20,
      baselineTasksPerGpuHr: 135,
      baselineSystemKw: 18.0,
      acquisitionCostUsd: 620000,
      annualOpsCostUsd: 26000,
      integrationOverheadPct: 8,
      baselineCostPerCorrectTaskUsd: 0.050,
      baselineUtilizationPct: 75,
      electricityUsdPerKwh: 0.10
    },
    dell: {
      slug: 'dell',
      gpuCount: 16,
      architecture: 'Dell PowerEdge XE9680 / AI Factory (16x Enterprise GPUs)',
      serverRackConfig: 'Dell AI Factory 2-Node Private Enterprise Inference Pod (20 kW)',
      vramPerGpuGb: 141,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x baseline; models lifecycle on-premises enterprise inference efficiency.',
      eligibleWorkloadSharePct: 40,
      penetrationPct: 50,
      exergynetDemandReductionPct: 35,
      exergynetTaskEnergyReductionPct: 20,
      baselineTasksPerGpuHr: 130,
      baselineSystemKw: 20.0,
      acquisitionCostUsd: 680000,
      annualOpsCostUsd: 32000,
      integrationOverheadPct: 10,
      baselineCostPerCorrectTaskUsd: 0.055,
      baselineUtilizationPct: 70,
      electricityUsdPerKwh: 0.12
    },
    hpe: {
      slug: 'hpe',
      gpuCount: 16,
      architecture: 'HPE Private Cloud AI / ProLiant Gen11-12 (16x Accelerators)',
      serverRackConfig: 'HPE Private Cloud AI Sovereign Pod (19 kW)',
      vramPerGpuGb: 141,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x baseline; governed air-gapped sovereign deployment focus.',
      eligibleWorkloadSharePct: 40,
      penetrationPct: 50,
      exergynetDemandReductionPct: 35,
      exergynetTaskEnergyReductionPct: 20,
      baselineTasksPerGpuHr: 130,
      baselineSystemKw: 19.0,
      acquisitionCostUsd: 690000,
      annualOpsCostUsd: 34000,
      integrationOverheadPct: 10,
      baselineCostPerCorrectTaskUsd: 0.055,
      baselineUtilizationPct: 70,
      electricityUsdPerKwh: 0.12
    },
    cisco: {
      slug: 'cisco',
      gpuCount: 16,
      architecture: 'Cisco UCS AI Pod + Nexus Silicon One Fabric (16x GPUs)',
      serverRackConfig: 'Cisco UCS C885A / AI Pod Inference Cluster (19 kW + ToR fabric)',
      vramPerGpuGb: 141,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x baseline. Prompt payload reduction is NEVER extrapolated 1:1 to physical network bandwidth or latency reduction.',
      eligibleWorkloadSharePct: 35,
      penetrationPct: 50,
      exergynetDemandReductionPct: 30,
      exergynetTaskEnergyReductionPct: 18,
      baselineTasksPerGpuHr: 130,
      baselineSystemKw: 19.0,
      acquisitionCostUsd: 670000,
      annualOpsCostUsd: 30000,
      integrationOverheadPct: 10,
      baselineCostPerCorrectTaskUsd: 0.055,
      baselineUtilizationPct: 70,
      electricityUsdPerKwh: 0.11
    },
    lenovo: {
      slug: 'lenovo',
      gpuCount: 12,
      architecture: 'Lenovo ThinkSystem SR680a / ThinkEdge SE455 V3 (12x GPUs)',
      serverRackConfig: 'Lenovo Hybrid AI Pod (8x Data Center + 4x Edge Inference GPUs, 13.5 kW)',
      vramPerGpuGb: 96,
      cxlPoolTb: 0,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x baseline across ThinkSystem and ThinkEdge configurations.',
      eligibleWorkloadSharePct: 35,
      penetrationPct: 50,
      exergynetDemandReductionPct: 30,
      exergynetTaskEnergyReductionPct: 18,
      baselineTasksPerGpuHr: 115,
      baselineSystemKw: 13.5,
      acquisitionCostUsd: 450000,
      annualOpsCostUsd: 22000,
      integrationOverheadPct: 10,
      baselineCostPerCorrectTaskUsd: 0.055,
      baselineUtilizationPct: 70,
      electricityUsdPerKwh: 0.12
    },
    memverge: {
      slug: 'memverge',
      gpuCount: 8,
      architecture: 'CXL-Tiered AI Inference Host (8x GPUs + Memory Machine X CXL Pool)',
      serverRackConfig: '8-GPU Host + CXL 2.0 Memory Expansion (4 TB CXL Pool)',
      vramPerGpuGb: 141,
      cxlPoolTb: 4,
      hwEnergyMultiplier: 1.00,
      hwThroughputMultiplier: 1.00,
      hwMultiplierNote: 'Neutral 1.00x baseline. Physical CXL capacity/bandwidth and logical context compression are modeled separately without presuming software interoperability.',
      eligibleWorkloadSharePct: 40,
      penetrationPct: 45,
      exergynetDemandReductionPct: 30,
      exergynetTaskEnergyReductionPct: 18,
      baselineTasksPerGpuHr: 125,
      baselineSystemKw: 11.0,
      acquisitionCostUsd: 350000,
      annualOpsCostUsd: 20000,
      integrationOverheadPct: 10,
      baselineCostPerCorrectTaskUsd: 0.050,
      baselineUtilizationPct: 70,
      electricityUsdPerKwh: 0.11
    }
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
      if (warnings && name) warnings.push(name + ' invalid or missing; defaulted to ' + fallback + '.');
      return fallback;
    }
    if (v < min) {
      if (warnings && name) warnings.push(name + ' clamped to minimum ' + min + '.');
      return min;
    }
    if (v > max) {
      if (warnings && name) warnings.push(name + ' clamped to maximum ' + max + '.');
      return max;
    }
    return v;
  }

  function rejectInvalidMetricCombination(params) {
    var p = params || {};
    var errors = [];
    if (p.multiplyTokenCompressionByHardwareTokPerWatt === true) {
      errors.push('INVALID_METRIC_COMBINATION: Multiplying prompt-token compression directly by hardware tokens/watt is prohibited.');
    }
    if (p.substituteTokenCompressionForEnergy === true) {
      errors.push('INVALID_METRIC_COMBINATION: Substituting prompt-token compression for metered GPU Joules/kWh is prohibited.');
    }
    if (p.substituteTokenCompressionForNetwork === true) {
      errors.push('INVALID_METRIC_COMBINATION: Substituting prompt-token compression 1:1 for physical network bandwidth or latency reduction is prohibited.');
    }
    if (p.requiresMatchedAccuracy === false) {
      errors.push('INVALID_SLA_RELAXATION: Unmatched accuracy/SLA relaxations are rejected; experimental arms must preserve matched accuracy constraints.');
    }
    if (errors.length > 0) {
      throw new Error(errors.join(' '));
    }
    return { valid: true };
  }

  function getProfile(slug) {
    return COMPANY_PROFILES[slug] || COMPANY_PROFILES.liqid;
  }

  function getRegisterEntry(slug) {
    for (var i = 0; i < INFRASTRUCTURE_REGISTER.length; i++) {
      if (INFRASTRUCTURE_REGISTER[i].slug === slug) return INFRASTRUCTURE_REGISTER[i];
    }
    return null;
  }

  function simulateCompany(slug, rawInput) {
    var prof = getProfile(slug);
    var inp = Object.assign({}, prof, rawInput || {});
    rejectInvalidMetricCombination(inp);

    var warnings = [];
    var gpuCount = Math.round(clamp(inp.gpuCount, 0, 1000000, prof.gpuCount, warnings, 'gpuCount'));
    var vramPerGpuGb = clamp(inp.vramPerGpuGb, 0, 2048, prof.vramPerGpuGb, warnings, 'vramPerGpuGb');
    var cxlPoolTb = clamp(inp.cxlPoolTb, 0, 2000, prof.cxlPoolTb, warnings, 'cxlPoolTb');
    var hwEnergyMultiplier = clamp(inp.hwEnergyMultiplier, 1.0, 5.0, prof.hwEnergyMultiplier, warnings, 'hwEnergyMultiplier');
    var hwThroughputMultiplier = clamp(inp.hwThroughputMultiplier, 1.0, 10.0, prof.hwThroughputMultiplier, warnings, 'hwThroughputMultiplier');
    var eligibleWorkloadSharePct = clamp(inp.eligibleWorkloadSharePct, 0, 100, prof.eligibleWorkloadSharePct, warnings, 'eligibleWorkloadSharePct');
    var penetrationPct = clamp(inp.penetrationPct, 0, 100, prof.penetrationPct, warnings, 'penetrationPct');
    var exergynetDemandReductionPct = clamp(inp.exergynetDemandReductionPct, 0, 88.06, prof.exergynetDemandReductionPct, warnings, 'exergynetDemandReductionPct');
    var exergynetTaskEnergyReductionPct = clamp(inp.exergynetTaskEnergyReductionPct, 0, 88.06, prof.exergynetTaskEnergyReductionPct, warnings, 'exergynetTaskEnergyReductionPct');
    var baselineTasksPerGpuHr = clamp(inp.baselineTasksPerGpuHr, 0, 100000, prof.baselineTasksPerGpuHr, warnings, 'baselineTasksPerGpuHr');
    var baselineSystemKw = clamp(inp.baselineSystemKw, 0, 10000, prof.baselineSystemKw, warnings, 'baselineSystemKw');
    var electricityUsdPerKwh = clamp(inp.electricityUsdPerKwh, 0, 5.0, prof.electricityUsdPerKwh, warnings, 'electricityUsdPerKwh');
    var acquisitionCostUsd = clamp(inp.acquisitionCostUsd, 0, 100000000, prof.acquisitionCostUsd, warnings, 'acquisitionCostUsd');
    var annualOpsCostUsd = clamp(inp.annualOpsCostUsd, 0, 50000000, prof.annualOpsCostUsd, warnings, 'annualOpsCostUsd');
    var integrationOverheadPct = clamp(inp.integrationOverheadPct, 0, 80, prof.integrationOverheadPct, warnings, 'integrationOverheadPct');
    var baselineCostPerCorrectTaskUsd = clamp(inp.baselineCostPerCorrectTaskUsd, 0, 100, prof.baselineCostPerCorrectTaskUsd, warnings, 'baselineCostPerCorrectTaskUsd');
    var baselineUtilizationPct = clamp(inp.baselineUtilizationPct, 0, 100, prof.baselineUtilizationPct, warnings, 'baselineUtilizationPct');
    var valuePerCorrectTaskUsd = clamp(inp.valuePerCorrectTaskUsd, 0, 10, 0.015);

    var e = eligibleWorkloadSharePct / 100;
    var p = penetrationPct / 100;
    var rDemand = exergynetDemandReductionPct / 100;
    var rTask = exergynetTaskEnergyReductionPct / 100;
    var overhead = integrationOverheadPct / 100;
    var u = baselineUtilizationPct / 100;

    // Effective deployed fraction across the target workload pool
    var adoptedFraction = e * p;
    // Fleet computational capacity released (conservative adoptedFraction * demandReduction * (1 - overhead))
    var effectiveNetDemandReduction = rDemand * (1 - overhead);
    var computationalCapacityReleasedFraction = adoptedFraction * effectiveNetDemandReduction;
    var computationalCapacityReleasedPct = computationalCapacityReleasedFraction * 100;

    var annualActiveHours = HOURS_PER_YEAR * u;
    var gpuEquivalentsReleased = gpuCount * computationalCapacityReleasedFraction;
    var annualGpuHoursReleased = gpuCount * annualActiveHours * computationalCapacityReleasedFraction;

    // Sequential Conditional Energy Productivity (never multiplying incompatible raw metrics)
    // On deployed eligible workloads: M_hw / (1 - r_task * (1 - overhead)); weighted across entire system
    var effectiveTaskEnergyReduction = rTask * (1 - overhead);
    var combinedWorkloadEnergyMultiplier = effectiveTaskEnergyReduction < 1
      ? hwEnergyMultiplier / (1 - effectiveTaskEnergyReduction)
      : hwEnergyMultiplier;
    // System-wide conditional multiplier blending adopted vs non-adopted fraction cleanly (harmonic weighted energy)
    var baselineEnergyPerTaskRel = 1.0;
    var hwOnlyEnergyPerTaskRel = 1.0 / hwEnergyMultiplier;
    var combinedEnergyPerTaskRel = (1 - adoptedFraction) * hwOnlyEnergyPerTaskRel + adoptedFraction * (1.0 / combinedWorkloadEnergyMultiplier);
    // When full-system LIQID prototype mode is active (adopted == 1 or explicit raw comparison), report exact workload & system figures
    var fullWorkloadCombinedMultiplier = combinedWorkloadEnergyMultiplier;
    var systemCombinedProductivity = combinedEnergyPerTaskRel > 0 ? 1.0 / combinedEnergyPerTaskRel : 1.0;
    var systemCombinedEnergyReductionPct = (1 - combinedEnergyPerTaskRel) * 100;

    // Throughput calculations (tasks per GPU-hour)
    var hwOnlyTasksPerGpuHr = baselineTasksPerGpuHr * hwThroughputMultiplier;
    var effectiveInfraProductivityMultiplier = (1 - computationalCapacityReleasedFraction) > 0
      ? hwThroughputMultiplier / (1 - computationalCapacityReleasedFraction)
      : hwThroughputMultiplier;
    var combinedTasksPerGpuHr = baselineTasksPerGpuHr * effectiveInfraProductivityMultiplier;

    var baselineAnnualTasks = gpuCount * baselineTasksPerGpuHr * annualActiveHours;
    var hwOnlyAnnualTasks = gpuCount * hwOnlyTasksPerGpuHr * annualActiveHours;
    var combinedAnnualTasks = gpuCount * combinedTasksPerGpuHr * annualActiveHours;
    var incrementalTasksOverHwOnly = combinedAnnualTasks - hwOnlyAnnualTasks;
    var incrementalEconomicValueUsd = incrementalTasksOverHwOnly * valuePerCorrectTaskUsd;

    // Modeled Joules & Correct Tasks per Joule (conditional from system kW, NOT metered hardware logs)
    var systemWatts = baselineSystemKw * 1000;
    var baselineTasksPerSecTotal = (gpuCount * baselineTasksPerGpuHr) / 3600;
    var combinedTasksPerSecTotal = (gpuCount * combinedTasksPerGpuHr) / 3600;
    var baselineJoulesPerCorrectTask = (baselineTasksPerSecTotal > 0 && systemWatts > 0) ? systemWatts / baselineTasksPerSecTotal : 0;
    var combinedJoulesPerCorrectTask = (combinedTasksPerSecTotal > 0 && systemWatts > 0)
      ? (systemWatts * (combinedEnergyPerTaskRel / hwOnlyEnergyPerTaskRel)) / combinedTasksPerSecTotal
      : 0;
    var correctTasksPerJouleBaseline = baselineJoulesPerCorrectTask > 0 ? 1 / baselineJoulesPerCorrectTask : 0;
    var correctTasksPerJouleCombined = combinedJoulesPerCorrectTask > 0 ? 1 / combinedJoulesPerCorrectTask : 0;

    // CapEx & Operational Cost Lens (non-additive)
    var potentialCapexDeferredUsd = acquisitionCostUsd * computationalCapacityReleasedFraction;
    var baselineAnnualEnergyKwh = baselineSystemKw * annualActiveHours;
    var baselineAnnualEnergyCostUsd = baselineAnnualEnergyKwh * electricityUsdPerKwh;
    var avoidedKwhConstantWork = baselineAnnualEnergyKwh * (systemCombinedEnergyReductionPct / 100);
    var avoidedElectricityUsdConstantWork = avoidedKwhConstantWork * electricityUsdPerKwh;
    var potentialOpsCostReductionUsd = (annualOpsCostUsd * computationalCapacityReleasedFraction) + avoidedElectricityUsdConstantWork;

    // Modeled Cost per Correct Outcome (bounded by demand reduction and overhead)
    var netOutcomeCostFactor = 1 - computationalCapacityReleasedFraction;
    var modeledCostPerCorrectOutcomeUsd = baselineCostPerCorrectTaskUsd * netOutcomeCostFactor;

    if (prof.slug !== 'liqid' && hwEnergyMultiplier > 1.0) {
      warnings.push('Hardware energy multiplier overridden above neutral 1.00x baseline; ensure primary vendor telemetry supports this value.');
    }
    if (exergynetDemandReductionPct > 60) {
      warnings.push('Assumed computational demand reduction (' + exergynetDemandReductionPct.toFixed(0) + '%) approaches high-adoption bounds; decode overheads still apply.');
    }
    warnings.push('CONDITIONAL SIMULATION ONLY: Joint ' + (getRegisterEntry(prof.slug) ? getRegisterEntry(prof.slug).name : prof.slug) + ' + ExergyNet performance is unqualified until measured in paired testing.');

    return {
      engineVersion: ENGINE_VERSION,
      companySlug: prof.slug,
      classification: 'CONDITIONAL_SIMULATION_ONLY',
      inputs: {
        gpuCount: gpuCount,
        architecture: inp.architecture,
        serverRackConfig: inp.serverRackConfig,
        vramTotalGb: gpuCount * vramPerGpuGb,
        hbm3eTotalGb: gpuCount * vramPerGpuGb,
        cxlPoolTb: cxlPoolTb,
        hwEnergyMultiplier: hwEnergyMultiplier,
        hwThroughputMultiplier: hwThroughputMultiplier,
        eligibleWorkloadSharePct: eligibleWorkloadSharePct,
        penetrationPct: penetrationPct,
        exergynetDemandReductionPct: exergynetDemandReductionPct,
        exergynetTaskEnergyReductionPct: exergynetTaskEnergyReductionPct,
        baselineTasksPerGpuHr: baselineTasksPerGpuHr,
        baselineSystemKw: baselineSystemKw,
        electricityUsdPerKwh: electricityUsdPerKwh,
        acquisitionCostUsd: acquisitionCostUsd,
        annualOpsCostUsd: annualOpsCostUsd,
        integrationOverheadPct: integrationOverheadPct,
        baselineCostPerCorrectTaskUsd: baselineCostPerCorrectTaskUsd,
        baselineUtilizationPct: baselineUtilizationPct,
        valuePerCorrectTaskUsd: valuePerCorrectTaskUsd
      },
      outputs: {
        traditionalProductivity: 1.00,
        liqidOnlyProductivity: hwEnergyMultiplier,
        liqidOnlyEnergyReductionPct: (1 - (1 / hwEnergyMultiplier)) * 100,
        combinedProductivity: systemCombinedProductivity,
        combinedEnergyReductionPct: systemCombinedEnergyReductionPct,
        fullWorkloadCombinedMultiplier: fullWorkloadCombinedMultiplier,
        computationalCapacityReleasedFraction: computationalCapacityReleasedFraction,
        computationalCapacityReleasedPct: computationalCapacityReleasedPct,
        gpuEquivalentsReleased: gpuEquivalentsReleased,
        annualGpuHoursReleased: annualGpuHoursReleased,
        effectiveInfraProductivityMultiplier: effectiveInfraProductivityMultiplier,
        baselineTasksPerGpuHr: baselineTasksPerGpuHr,
        hwOnlyTasksPerGpuHr: hwOnlyTasksPerGpuHr,
        combinedTasksPerGpuHr: combinedTasksPerGpuHr,
        baselineJoulesPerCorrectTask: baselineJoulesPerCorrectTask,
        combinedJoulesPerCorrectTask: combinedJoulesPerCorrectTask,
        correctTasksPerJouleBaseline: correctTasksPerJouleBaseline,
        correctTasksPerJouleCombined: correctTasksPerJouleCombined,
        potentialCapexDeferredUsd: potentialCapexDeferredUsd,
        avoidedKwhConstantWork: avoidedKwhConstantWork,
        avoidedElectricityUsdConstantWork: avoidedElectricityUsdConstantWork,
        potentialOpsCostReductionUsd: potentialOpsCostReductionUsd,
        baselineAnnualEnergyCostUsd: baselineAnnualEnergyCostUsd,
        modeledCostPerCorrectOutcomeUsd: modeledCostPerCorrectOutcomeUsd,
        baselineAnnualTasks: baselineAnnualTasks,
        hwOnlyAnnualTasks: hwOnlyAnnualTasks,
        combinedAnnualTasks: combinedAnnualTasks,
        incrementalTasksOverHwOnly: incrementalTasksOverHwOnly,
        incrementalEconomicValueUsd: incrementalEconomicValueUsd,
        combinedThroughputMultiplier: effectiveInfraProductivityMultiplier
      },
      warnings: warnings
    };
  }

  // Backward-compatible wrapper preserving EDT-INFRASTRUCTURE-001 LIQID standalone 1.8x + 25% -> 2.40x / 58.33% test contract
  function simulateCombined(rawInput) {
    var inp = Object.assign({
      eligibleWorkloadSharePct: 100,
      penetrationPct: 100,
      integrationOverheadPct: 0
    }, rawInput || {});
    return simulateCompany('liqid', inp);
  }

  function buildFactorialProtocol(matchedBaselineAvailable, targetLabel, extraTelemetryNote) {
    var hasConv = Boolean(matchedBaselineAvailable);
    var label = targetLabel || 'LIQID UltraStack (MI350P)';
    return {
      design: hasConv ? '2x2 Full Factorial (4 Arms: A, B, C, D)' : '2-Arm Target-Only Fallback (Arms C & D only)',
      matchedBaselineAvailable: hasConv,
      arms: [
        { id: 'A', hardware: 'Conventional Reference Server', software: 'Conventional Retrieval / Replay', active: hasConv },
        { id: 'B', hardware: 'Conventional Reference Server', software: 'ExergyNet xLMP', active: hasConv },
        { id: 'C', hardware: label, software: 'Conventional Retrieval / Replay', active: true },
        { id: 'D', hardware: label, software: 'ExergyNet xLMP', active: true }
      ],
      invariants: [
        'Identical model weights and numerical precision (BF16 / FP8 / FP16)',
        'Identical inference serving runtime (vLLM / TensorRT-LLM / NIM OpenAI-compatible HTTP endpoint)',
        'Identical public benchmark corpus (LongMemEval-S n=500 + EPIES-001)',
        'Identical accuracy, TTFT, and P95 latency SLA constraints across active arms'
      ],
      requiredMetrics: [
        'Correct-task throughput (tasks / GPU-hour)',
        'GPU-seconds per correct task',
        'Joules per correct task (' + (extraTelemetryNote || 'NVML/DCGM or amdsmi + IPMI rack power') + ')',
        'Prompt and output token consumption',
        'TTFT and P50 / P95 / P99 end-to-end latency',
        'Task accuracy and SLA completion parity',
        'GPU and host/CXL memory utilization',
        'One-time ingestion & runtime integration overhead',
        'Lifecycle economic productivity'
      ],
      decomposition: hasConv
        ? 'Isolates Hardware effect (C vs A), ExergyNet logical effect (B vs A and D vs C), and Interaction effect ((D - C) - (B - A)).'
        : 'Claim scope restricted strictly to ExergyNet differential on ' + label + ' (D vs C); comparative hardware attribution withheld without Arms A & B.'
    };
  }

  function buildAssessmentText(simResult) {
    var inp = simResult.inputs;
    var o = simResult.outputs;
    var entry = getRegisterEntry(simResult.companySlug);
    var name = entry ? entry.name : simResult.companySlug.toUpperCase();
    return [
      'EXERGYNET x ' + name + ' | INFRASTRUCTURE PRODUCTIVITY ASSESSMENT (' + ENGINE_VERSION + ')',
      'Classification: CONDITIONAL SIMULATION ONLY — Not an existing partnership or qualified joint benchmark.',
      '',
      '--- SYSTEM & WORKLOAD ASSUMPTIONS ---',
      'Configuration: ' + inp.gpuCount + ' GPUs (' + inp.architecture + ', ' + inp.serverRackConfig + ')',
      'VRAM / CXL Memory Pool: ' + inp.vramTotalGb + ' GB GPU memory' + (inp.cxlPoolTb > 0 ? ' + ' + inp.cxlPoolTb + ' TB CXL DRAM' : ''),
      'Hardware Energy Multiplier: ' + inp.hwEnergyMultiplier.toFixed(2) + 'x | Hardware Throughput Multiplier: ' + inp.hwThroughputMultiplier.toFixed(2) + 'x',
      'Eligible Share / Penetration / Demand Reduction: ' + inp.eligibleWorkloadSharePct + '% / ' + inp.penetrationPct + '% / ' + inp.exergynetDemandReductionPct + '% (Overhead: ' + inp.integrationOverheadPct + '%)',
      'System Envelope: ' + inp.baselineSystemKw.toFixed(2) + ' kW @ ' + inp.baselineUtilizationPct + '% utilization ($' + inp.electricityUsdPerKwh.toFixed(3) + '/kWh)',
      '',
      '--- CONDITIONAL SIMULATION OUTPUTS ---',
      'Computational Capacity Released: ' + o.computationalCapacityReleasedPct.toFixed(2) + '% (' + o.gpuEquivalentsReleased.toFixed(2) + ' GPU-equiv; ' + Math.round(o.annualGpuHoursReleased).toLocaleString('en-US') + ' GPU-hrs/yr)',
      'Effective Infrastructure Productivity: ' + o.effectiveInfraProductivityMultiplier.toFixed(3) + 'x (' + o.baselineTasksPerGpuHr.toFixed(1) + ' -> ' + o.combinedTasksPerGpuHr.toFixed(1) + ' tasks/GPU-hr)',
      'Conditional Combined Energy Productivity: ' + o.combinedProductivity.toFixed(2) + 'x (-' + o.combinedEnergyReductionPct.toFixed(2) + '% modeled energy/task)',
      'Modeled Joules / Correct Task (from system kW): ' + Math.round(o.baselineJoulesPerCorrectTask).toLocaleString('en-US') + ' J -> ' + Math.round(o.combinedJoulesPerCorrectTask).toLocaleString('en-US') + ' J',
      'Potential Deferred CapEx Lens (Non-Additive): $' + Math.round(o.potentialCapexDeferredUsd).toLocaleString('en-US'),
      'Potential Annual Ops & Energy Reduction: $' + Math.round(o.potentialOpsCostReductionUsd).toLocaleString('en-US') + '/yr (' + Math.round(o.avoidedKwhConstantWork).toLocaleString('en-US') + ' kWh/yr)',
      'Modeled Cost / Correct Outcome: $' + inp.baselineCostPerCorrectTaskUsd.toFixed(4) + ' -> $' + o.modeledCostPerCorrectOutcomeUsd.toFixed(4),
      '',
      '--- QUALIFICATION REQUIREMENT ---',
      'Joint compatibility and hardware telemetry require paired 4-arm (or 2-arm fallback) qualification. EDT-BENCH-004 physical energy runs remain pending.',
      'Portal: https://exergynet.org/infrastructure/' + simResult.companySlug + ' | Contact: ai@exergynet.org'
    ].join('\n');
  }

  return {
    ENGINE_VERSION: ENGINE_VERSION,
    HOURS_PER_YEAR: HOURS_PER_YEAR,
    INFRASTRUCTURE_REGISTER: INFRASTRUCTURE_REGISTER,
    LIQID_SYSTEM_PRESETS: LIQID_SYSTEM_PRESETS,
    COMPANY_PROFILES: COMPANY_PROFILES,
    getProfile: getProfile,
    getRegisterEntry: getRegisterEntry,
    rejectInvalidMetricCombination: rejectInvalidMetricCombination,
    simulateCompany: simulateCompany,
    simulateCombined: simulateCombined,
    buildFactorialProtocol: buildFactorialProtocol,
    buildAssessmentText: buildAssessmentText
  };
}));
