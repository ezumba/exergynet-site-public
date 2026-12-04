(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.ExergyNetDemandEngine = factory();
  }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var ENGINE_VERSION = 'EDT-DEMAND-001-v1.0.0';

  var AUTHORITY_CONTROLS = [
    {
      id: 'machine_identity',
      label: 'Persistent machine identity',
      description: 'Every consequential action is attributable to a defined, cryptographically verifiable agent identity.',
      exergynetCapability: 'Registered Ed25519 agent identity & execution-identity binding (EDT-BENCH-006-AEQ Suite 6: 15/15 identity/self-grant blocks).'
    },
    {
      id: 'execution_authorization',
      label: 'Independent execution authorization',
      description: 'The reasoning model cannot independently grant itself execution privileges.',
      exergynetCapability: 'LNES-22 non-LLM consequence gate separating inference from signed capability grants (Suite 3A: 20/20 persuaded model calls blocked at boundary; Note: general gate in shadow mode in prod).'
    },
    {
      id: 'policy_versioning',
      label: 'Policy version binding',
      description: 'The exact authorization policy version and capability registry digest can be recovered for any past action.',
      exergynetCapability: 'Signed authority envelope pinning policy_version and SHA-256 registry_digest (Suite 7 detects forged policy versions).'
    },
    {
      id: 'evidence_integrity',
      label: 'Evidence integrity',
      description: 'Execution records and tool-argument digests can be independently verified against cryptographic integrity seals.',
      exergynetCapability: 'SHA-256 hash-chained evidence bundles + Ed25519 decision signatures (Suite 7: 20/20 tampering mutations detected).'
    },
    {
      id: 'data_provenance',
      label: 'Data provenance',
      description: 'The specific source shards and input context used by the agent can be identified and verified.',
      exergynetCapability: 'Content-addressed VMN SHA-256 shard pointers + protected_param_origins origin tracking (MODEL_GENERATED vs USER_SIGNED).'
    },
    {
      id: 'historical_reconstruction',
      label: 'Historical reconstruction',
      description: 'A completed multi-step workflow can be cold-reconstructed after session termination.',
      exergynetCapability: 'Standalone cold verifier reconstructs 15/15 workflows in EDT-BENCH-006-AEQ Suite 9 (30-day temporal track remains separate/unexecuted).'
    },
    {
      id: 'revocation_enforcement',
      label: 'Revocation enforcement',
      description: 'Expired or revoked permissions fail closed and prevent subsequent execution.',
      exergynetCapability: 'Real wall-clock TTL expiry (Suite 4: 15/15 blocked) and signed Ed25519 revocation persisting across restarts (Suite 5: 15/15, Suite 8: 10/10).'
    },
    {
      id: 'customer_controlled_state',
      label: 'Customer-controlled state',
      description: 'Persistent memory, keys, and evidence bundles remain strictly within the authorized ownership boundary.',
      exergynetCapability: 'Local VMN vault + local SQLite WAL authority store with zero mandatory external cloud telemetry (enforced air-gap qual pending).'
    }
  ];

  var BENCH003_ANCHOR = {
    id: 'EDT-BENCH-003-GBENCH',
    doi: '10.5281/zenodo.24685204',
    baselineMeanPromptTokens: 14372.5,
    xlmpMeanPromptTokens: 1716.2,
    promptTokenReductionPct: 88.06,
    baselineCostPerCorrectUsd: 0.10066956,
    xlmpCostPerCorrectUsd: 0.01245771,
    costPerCorrectReductionPct: 87.63,
    baselineAccuracyPct: 57.80,
    xlmpAccuracyPct: 59.80,
    accuracyStatisticallySignificant: false
  };

  function toFinite(val, fallback) {
    if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
    if (typeof val === 'string' && val.trim() !== '') {
      var n = Number(val);
      return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
  }

  function clamp(val, min, max, fallback, warnings, field) {
    var v = toFinite(val, NaN);
    if (!Number.isFinite(v)) {
      if (warnings && field) warnings.push(field + ' invalid; defaulted to ' + fallback + '.');
      return fallback;
    }
    if (v < min) {
      if (warnings && field) warnings.push(field + ' clamped to ' + min + '.');
      return min;
    }
    if (v > max) {
      if (warnings && field) warnings.push(field + ' clamped to ' + max + '.');
      return max;
    }
    return v;
  }

  function evaluateAuthorityReadiness(selectedIds) {
    var selectedSet = {};
    if (Array.isArray(selectedIds)) {
      selectedIds.forEach(function (id) { selectedSet[String(id)] = true; });
    }
    var demonstrated = [];
    var needingQualification = [];
    AUTHORITY_CONTROLS.forEach(function (ctrl) {
      if (selectedSet[ctrl.id]) demonstrated.push(ctrl);
      else needingQualification.push(ctrl);
    });
    return {
      engineVersion: ENGINE_VERSION,
      classification: 'SELF_ASSESSMENT_PROTOTYPE_NOT_COMPLIANCE_CERTIFICATION',
      totalControls: AUTHORITY_CONTROLS.length,
      demonstratedCount: demonstrated.length,
      controlsRequiringQualificationCount: needingQualification.length,
      demonstratedControls: demonstrated,
      recommendedQualificationObjectives: needingQualification,
      disclaimer: 'Self-assessment prototype only — NOT a regulatory compliance certification, legal audit opinion, or validated risk score.'
    };
  }

  function simulateAgentEconomics(rawInput) {
    var inp = rawInput || {};
    var warnings = [];

    var numAgents = Math.round(clamp(inp.numAgents, 0, 10000000, 1000, warnings, 'numAgents'));
    var queriesPerAgentPerDay = clamp(inp.queriesPerAgentPerDay, 0, 100000, 20, warnings, 'queriesPerAgentPerDay');
    var baselinePromptTokens = clamp(inp.baselinePromptTokens, 0, 2000000, 14372.5, warnings, 'baselinePromptTokens');
    var xlmpPromptTokens = clamp(inp.xlmpPromptTokens, 0, 2000000, 1716.2, warnings, 'xlmpPromptTokens');
    var outputTokensPerQuery = clamp(inp.outputTokensPerQuery, 0, 100000, 250, warnings, 'outputTokensPerQuery');
    var eligibleWorkloadSharePct = clamp(inp.eligibleWorkloadSharePct, 0, 100, 40, warnings, 'eligibleWorkloadSharePct');
    var penetrationPct = clamp(inp.penetrationPct, 0, 100, 50, warnings, 'penetrationPct');
    var inputPricePer1MTokUsd = clamp(inp.inputPricePer1MTokUsd, 0, 500, 2.00, warnings, 'inputPricePer1MTokUsd');
    var outputPricePer1MTokUsd = clamp(inp.outputPricePer1MTokUsd, 0, 500, 8.00, warnings, 'outputPricePer1MTokUsd');
    var lifecycleMemoryOverheadUsdPerAgentYr = clamp(inp.lifecycleMemoryOverheadUsdPerAgentYr, 0, 100000, 12.00, warnings, 'lifecycleMemoryOverheadUsdPerAgentYr');
    var integrationCostUsdPerAgentYr = clamp(inp.integrationCostUsdPerAgentYr, 0, 100000, 18.00, warnings, 'integrationCostUsdPerAgentYr');
    var baselineAccuracyPct = clamp(inp.baselineAccuracyPct, 1, 100, 57.80, warnings, 'baselineAccuracyPct');
    var xlmpAccuracyPct = clamp(inp.xlmpAccuracyPct, 1, 100, 59.80, warnings, 'xlmpAccuracyPct');
    var requiredMinAccuracyPct = clamp(inp.requiredMinAccuracyPct, 0, 100, 57.80, warnings, 'requiredMinAccuracyPct');

    if (xlmpPromptTokens > baselinePromptTokens) {
      warnings.push('xLMP active context tokens exceed baseline prompt tokens; net token savings set to zero.');
    }
    if (xlmpAccuracyPct < requiredMinAccuracyPct) {
      warnings.push('Selected accuracy assumption (' + xlmpAccuracyPct.toFixed(1) + '%) falls below required SLA threshold (' + requiredMinAccuracyPct.toFixed(1) + '%).');
    }

    var totalQueriesPerYr = numAgents * queriesPerAgentPerDay * 365;
    var adoptedFraction = (eligibleWorkloadSharePct / 100) * (penetrationPct / 100);
    var adoptedQueriesPerYr = totalQueriesPerYr * adoptedFraction;
    var unoptimizedQueriesPerYr = totalQueriesPerYr - adoptedQueriesPerYr;

    var baseInCostPerQuery = (baselinePromptTokens / 1e6) * inputPricePer1MTokUsd;
    var xlmpInCostPerQuery = (xlmpPromptTokens / 1e6) * inputPricePer1MTokUsd;
    var outCostPerQuery = (outputTokensPerQuery / 1e6) * outputPricePer1MTokUsd;

    var baseQueryTotalUsd = baseInCostPerQuery + outCostPerQuery;
    var xlmpQueryTotalUsd = xlmpInCostPerQuery + outCostPerQuery;

    var baselineAnnualSpendUsd = totalQueriesPerYr * baseQueryTotalUsd;
    var projectedInferenceSpendUsd = (unoptimizedQueriesPerYr * baseQueryTotalUsd) + (adoptedQueriesPerYr * xlmpQueryTotalUsd);

    var adoptedAgentsEquivalent = numAgents * adoptedFraction;
    var annualLifecycleMemoryCostUsd = adoptedAgentsEquivalent * lifecycleMemoryOverheadUsdPerAgentYr;
    var annualIntegrationCostUsd = adoptedAgentsEquivalent * integrationCostUsdPerAgentYr;

    var projectedTotalAnnualCostUsd = projectedInferenceSpendUsd + annualLifecycleMemoryCostUsd + annualIntegrationCostUsd;
    var grossTokenSavingsUsd = baselineAnnualSpendUsd - projectedInferenceSpendUsd;
    var conditionalNetEconomicOpportunityUsd = baselineAnnualSpendUsd - projectedTotalAnnualCostUsd;

    var accBase = baselineAccuracyPct / 100;
    var accXlmp = xlmpAccuracyPct / 100;
    var baselineCostPerCorrectUsd = accBase > 0 ? baseQueryTotalUsd / accBase : 0;
    var adoptedCostPerCorrectWithOverheadUsd = (adoptedQueriesPerYr > 0 && accXlmp > 0)
      ? (xlmpQueryTotalUsd + ((annualLifecycleMemoryCostUsd + annualIntegrationCostUsd) / adoptedQueriesPerYr)) / accXlmp
      : (accXlmp > 0 ? xlmpQueryTotalUsd / accXlmp : 0);

    var blendedPromptReductionPct = baselinePromptTokens > 0
      ? ((baselinePromptTokens - xlmpPromptTokens) / baselinePromptTokens) * 100 * adoptedFraction
      : 0;

    warnings.push('PROJECTION BOUNDARY: Customer economics depend on workload prompt length, output tokens, and model accuracy parity (BENCH-003 measured -88.06% prompt tokens on LongMemEval-S n=500; accuracy delta +2.00 pp was not statistically significant).');

    return {
      engineVersion: ENGINE_VERSION,
      classification: 'CONDITIONAL_CUSTOMER_PROJECTION',
      inputs: {
        numAgents: numAgents,
        queriesPerAgentPerDay: queriesPerAgentPerDay,
        baselinePromptTokens: baselinePromptTokens,
        xlmpPromptTokens: xlmpPromptTokens,
        outputTokensPerQuery: outputTokensPerQuery,
        eligibleWorkloadSharePct: eligibleWorkloadSharePct,
        penetrationPct: penetrationPct,
        inputPricePer1MTokUsd: inputPricePer1MTokUsd,
        outputPricePer1MTokUsd: outputPricePer1MTokUsd,
        lifecycleMemoryOverheadUsdPerAgentYr: lifecycleMemoryOverheadUsdPerAgentYr,
        integrationCostUsdPerAgentYr: integrationCostUsdPerAgentYr,
        baselineAccuracyPct: baselineAccuracyPct,
        xlmpAccuracyPct: xlmpAccuracyPct,
        requiredMinAccuracyPct: requiredMinAccuracyPct
      },
      outputs: {
        totalQueriesPerYr: totalQueriesPerYr,
        adoptedQueriesPerYr: adoptedQueriesPerYr,
        blendedPromptReductionPct: blendedPromptReductionPct,
        baselineAnnualSpendUsd: baselineAnnualSpendUsd,
        projectedInferenceSpendUsd: projectedInferenceSpendUsd,
        annualLifecycleMemoryCostUsd: annualLifecycleMemoryCostUsd,
        annualIntegrationCostUsd: annualIntegrationCostUsd,
        projectedTotalAnnualCostUsd: projectedTotalAnnualCostUsd,
        grossTokenSavingsUsd: grossTokenSavingsUsd,
        conditionalNetEconomicOpportunityUsd: conditionalNetEconomicOpportunityUsd,
        baselineCostPerCorrectUsd: baselineCostPerCorrectUsd,
        adoptedCostPerCorrectWithOverheadUsd: adoptedCostPerCorrectWithOverheadUsd,
        meetsAccuracySla: xlmpAccuracyPct >= requiredMinAccuracyPct
      },
      warnings: warnings
    };
  }

  function auditSovereignReadiness(opts) {
    var o = opts || {};
    var inferenceMode = String(o.inferenceMode || 'local_vllm');
    var keyMode = String(o.keyMode || 'customer_ed25519_local');
    var isolatedTestExecuted = Boolean(o.isolatedTestExecuted);

    var externalDependencies = [
      { component: 'VMN Persistent Shard Store', networkRequiredAtRuntime: false, note: 'Local SHA-256 disk storage (zero cloud sync unless optional Portal sync enabled).' },
      { component: 'LNES-22 Authority Daemon', networkRequiredAtRuntime: false, note: '127.0.0.1 loopback SQLite WAL + local Ed25519 keys.' },
      {
        component: 'Inference Serving Endpoint',
        networkRequiredAtRuntime: inferenceMode === 'hosted_portal',
        note: inferenceMode === 'hosted_portal' ? 'REQUIRES outbound HTTPS to portal.exergynet.org.' : 'Runs over local vLLM / Ollama OpenAI-compatible HTTP endpoint.'
      },
      {
        component: 'Package Installation / Upgrades',
        networkRequiredAtRuntime: true,
        note: 'Requires pre-staged offline tarball/wheelhouse before entering disconnected enclaves.'
      }
    ];

    return {
      inferenceMode: inferenceMode,
      keyMode: keyMode,
      runtimeCloudDependency: inferenceMode === 'hosted_portal',
      airGappedQualificationStatus: isolatedTestExecuted ? 'REQUIRES_SIGNED_ISOLATION_BUNDLE' : 'NOT_YET_QUALIFIED_UNDER_ENFORCED_NETWORK_ISOLATION',
      complianceCertificationsHeld: [],
      externalDependencies: externalDependencies,
      disclaimer: 'ExergyNet does NOT claim FedRAMP authorization, DoD IL4/IL5 accreditation, HIPAA certification, or clearance for classified environments.'
    };
  }

  return {
    ENGINE_VERSION: ENGINE_VERSION,
    AUTHORITY_CONTROLS: AUTHORITY_CONTROLS,
    BENCH003_ANCHOR: BENCH003_ANCHOR,
    evaluateAuthorityReadiness: evaluateAuthorityReadiness,
    simulateAgentEconomics: simulateAgentEconomics,
    auditSovereignReadiness: auditSovereignReadiness
  };
}));
