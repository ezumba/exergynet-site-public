(function () {
  'use strict';

  var E = window.ExergyNetInfraEngine;
  if (!E) return;

  function $(id) { return document.getElementById(id); }
  function setText(id, val) { var el = $(id); if (el) el.textContent = val; }

  function showToast(msg) {
    var t = document.querySelector('.toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(function () { t.hidden = true; }, 2800);
  }

  function downloadBlob(filename, content, mime) {
    var blob = new Blob([content], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function bindPair(numId, rngId, onChange) {
    var n = $(numId), r = $(rngId);
    if (n && r) {
      r.addEventListener('input', function () { n.value = r.value; onChange(); });
      n.addEventListener('input', function () {
        var v = parseFloat(n.value);
        if (Number.isFinite(v)) r.value = Math.min(Math.max(v, parseFloat(r.min)), parseFloat(r.max));
        onChange();
      });
    } else if (n) {
      n.addEventListener('input', onChange);
    }
  }

  function initEvaluationDelivery(slug, name) {
    var form = $('infra-eval-form');
    if (!form) return;

    function buildPayload() {
      var getVal = function (id, fb) { return $(id) ? $(id).value : fb; };
      var getChk = function (id) { return $(id) ? $(id).checked : true; };
      var scale = parseInt(getVal('eval-scale', '8'), 10) || 8;
      return {
        targetCompany: name,
        companySlug: slug,
        organization: getVal('eval-org', '').trim() || name,
        technicalContact: getVal('eval-contact', '').trim() || 'Not specified',
        acceleratorArch: getVal('eval-arch', 'Target System Architecture'),
        proposedWorkload: getVal('eval-workload', 'Long-context persistent agent memory'),
        evaluationScaleGpus: scale,
        executionEnvironment: getVal('eval-env', 'Customer-Controlled On-Prem / VPC'),
        customerTelemetryConfirmed: getChk('eval-chk-telemetry'),
        matchedArmABaselineConfirmed: getChk('eval-chk-arma'),
        nonConfidentialPayloadConfirmed: getChk('eval-chk-nonconf'),
        timelineCommitmentNotice: 'Qualification scope and schedule reflect hardware availability, telemetry requirements, and operational feasibility.'
      };
    }

    function refreshEval() {
      var p = buildPayload();
      var ready = Boolean($('eval-org') && $('eval-org').value.trim()) &&
                  Boolean($('eval-contact') && $('eval-contact').value.trim()) &&
                  p.customerTelemetryConfirmed && p.matchedArmABaselineConfirmed && p.nonConfidentialPayloadConfirmed;
      var status = $('eval-delivery-status');
      if (status) {
        status.className = 'nc-feasibility-box ' + (ready ? 'nc-feasibility-pass' : 'nc-feasibility-warn');
        status.textContent = ready
          ? 'Qualification request ready for EDT INC (ai@exergynet.org). Qualification scope and schedule reflect hardware availability, telemetry requirements, and operational feasibility.'
          : 'Complete Organization and Technical Contact fields and confirm telemetry/baseline/non-confidential prerequisites. Qualification scope and schedule reflect hardware availability, telemetry requirements, and operational feasibility.';
      }
      var mail = $('eval-mailto-link');
      if (mail) {
        var subject = 'Joint Infrastructure Qualification Request - ' + p.organization + ' (' + p.targetCompany + ', ' + p.evaluationScaleGpus + ' GPUs)';
        var body = [
          'Target Infrastructure Profile: ' + p.targetCompany,
          'Requesting Organization: ' + p.organization,
          'Technical Contact: ' + p.technicalContact,
          'Accelerator Architecture: ' + p.acceleratorArch,
          'Proposed Workload: ' + p.proposedWorkload,
          'Evaluation Scale: ' + p.evaluationScaleGpus + ' GPUs',
          'Execution Environment: ' + p.executionEnvironment,
          'Customer-Controlled Telemetry Confirmed: ' + p.customerTelemetryConfirmed,
          'Matched Arm A Baseline Confirmed: ' + p.matchedArmABaselineConfirmed,
          'Non-Confidential Corpus Confirmed: ' + p.nonConfidentialPayloadConfirmed,
          'Note: ' + p.timelineCommitmentNotice
        ].join('\n');
        mail.href = 'mailto:ai@exergynet.org?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      }
      return p;
    }

    ['eval-org', 'eval-contact', 'eval-arch', 'eval-workload', 'eval-scale', 'eval-env', 'eval-chk-telemetry', 'eval-chk-arma', 'eval-chk-nonconf'].forEach(function (id) {
      var el = $(id);
      if (el) {
        el.addEventListener('input', refreshEval);
        el.addEventListener('change', refreshEval);
      }
    });

    var dlBtn = $('btn-infra-eval-json');
    if (dlBtn) {
      dlBtn.addEventListener('click', function () {
        var p = refreshEval();
        downloadBlob(slug + '-qualification-request.json', JSON.stringify(p, null, 2), 'application/json;charset=utf-8');
        showToast('Downloaded qualification specification (.json)');
      });
    }

    var copyReqBtn = $('btn-infra-eval-copy');
    if (copyReqBtn) {
      copyReqBtn.addEventListener('click', function () {
        var p = refreshEval();
        var text = JSON.stringify(p, null, 2);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { showToast('Qualification request copied'); }, function () { showToast('Use Download Spec'); });
        }
      });
    }

    refreshEval();
  }

  function initFactorialControl(targetLabel, telemetryNote) {
    function updateFactorial() {
      var hasConv = $('chk-matched-conv') ? $('chk-matched-conv').checked : true;
      var prot = E.buildFactorialProtocol(hasConv, targetLabel, telemetryNote);
      setText('factorial-mode-label', prot.design);
      setText('factorial-decomp-note', prot.decomposition);
      ['A', 'B', 'C', 'D'].forEach(function (armId) {
        var row = $('arm-row-' + armId);
        if (row) {
          var active = prot.arms.filter(function (a) { return a.id === armId; })[0].active;
          row.style.opacity = active ? '1' : '0.42';
          var st = $('arm-status-' + armId);
          if (st) st.textContent = active ? 'ACTIVE' : 'OMITTED (NO BASELINE)';
        }
      });
    }
    if ($('chk-matched-conv')) {
      $('chk-matched-conv').addEventListener('change', updateFactorial);
      updateFactorial();
    }
  }

  function initLiqidPage() {
    var selectedGpus = 30;
    var lastResult = null;

    function selectGpuConfig(gpus) {
      selectedGpus = gpus;
      var p = E.LIQID_SYSTEM_PRESETS[gpus];
      if (p) {
        if ($('inp-sys-kw')) $('inp-sys-kw').value = String(p.estPowerKw);
        if ($('inp-cxl-tb')) $('inp-cxl-tb').value = String(p.cxlTb);
      }
      document.querySelectorAll('.nc-gpu-cfg-btn').forEach(function (b) {
        b.classList.toggle('active', Number(b.getAttribute('data-gpus')) === gpus);
      });
      update();
    }

    function readInputs() {
      var getNum = function (id, fb) {
        var el = $(id);
        if (!el) return fb;
        var v = parseFloat(el.value);
        return Number.isFinite(v) ? v : fb;
      };
      return {
        gpuCount: selectedGpus,
        hwEnergyMultiplier: getNum('inp-hw-mult', 1.80),
        hwThroughputMultiplier: getNum('inp-hw-tput', 2.00),
        exergynetTaskEnergyReductionPct: getNum('inp-task-energy-red', 25),
        exergynetDemandReductionPct: getNum('inp-demand-red', 50),
        baselineTasksPerGpuHr: getNum('inp-base-tasks', 120),
        baselineSystemKw: getNum('inp-sys-kw', 22.0),
        electricityUsdPerKwh: getNum('inp-elec-usd', 0.10),
        valuePerCorrectTaskUsd: getNum('inp-val-task', 0.015),
        baselineUtilizationPct: getNum('inp-util-pct', 75),
        cxlPoolTb: getNum('inp-cxl-tb', 160)
      };
    }

    function update() {
      var res = E.simulateCombined(readInputs());
      lastResult = res;
      var inp = res.inputs;
      var o = res.outputs;

      setText('out-scale-label', inp.gpuCount + ' MI350P GPUs (' + (inp.hbm3eTotalGb / 1000).toFixed(2) + ' TB HBM3E + ' + inp.cxlPoolTb + ' TB CXL)');
      setText('out-prod-trad', o.traditionalProductivity.toFixed(2) + 'x');
      setText('out-prod-liqid', o.liqidOnlyProductivity.toFixed(2) + 'x');
      setText('out-prod-comb', o.combinedProductivity.toFixed(2) + 'x');
      setText('out-prod-comb-bar', o.combinedProductivity.toFixed(2) + 'x');
      setText('out-energy-red', o.combinedEnergyReductionPct.toFixed(2) + '%');
      setText('out-annual-tasks-comb', (o.combinedAnnualTasks / 1e6).toFixed(2) + 'M');
      setText('out-annual-tasks-base', (o.baselineAnnualTasks / 1e6).toFixed(2) + 'M baseline');
      setText('out-avoided-kwh', Math.round(o.avoidedKwhConstantWork).toLocaleString('en-US') + ' kWh/yr');
      setText('out-avoided-usd', '$' + Math.round(o.avoidedElectricityUsdConstantWork).toLocaleString('en-US') + '/yr');

      var maxP = Math.max(2.5, o.combinedProductivity);
      var b1 = $('bar-prod-trad'); if (b1) b1.style.width = ((1.0 / maxP) * 100).toFixed(1) + '%';
      var b2 = $('bar-prod-liqid'); if (b2) b2.style.width = ((o.liqidOnlyProductivity / maxP) * 100).toFixed(1) + '%';
      var b3 = $('bar-prod-comb'); if (b3) b3.style.width = Math.min(100, (o.combinedProductivity / maxP) * 100).toFixed(1) + '%';

      var wBox = $('infra-warnings');
      if (wBox) {
        wBox.innerHTML = '';
        res.warnings.forEach(function (w) {
          var div = document.createElement('div');
          div.className = 'nc-warning-item';
          div.textContent = w;
          wBox.appendChild(div);
        });
      }
    }

    document.querySelectorAll('.nc-gpu-cfg-btn').forEach(function (b) {
      b.addEventListener('click', function () { selectGpuConfig(Number(b.getAttribute('data-gpus')) || 30); });
    });

    bindPair('inp-hw-mult', 'rng-hw-mult', update);
    bindPair('inp-task-energy-red', 'rng-task-energy-red', update);
    bindPair('inp-hw-tput', 'rng-hw-tput', update);
    bindPair('inp-demand-red', 'rng-demand-red', update);
    ['inp-base-tasks', 'inp-sys-kw', 'inp-elec-usd', 'inp-val-task', 'inp-util-pct', 'inp-cxl-tb'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', update);
    });

    if ($('btn-infra-copy')) {
      $('btn-infra-copy').addEventListener('click', function () {
        if (!lastResult) return;
        var text = E.buildAssessmentText(lastResult);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { showToast('Assessment copied'); }, function () { showToast('Use Download .txt'); });
        }
      });
    }
    if ($('btn-infra-txt')) {
      $('btn-infra-txt').addEventListener('click', function () {
        if (!lastResult) return;
        downloadBlob('liqid-exergynet-assessment-2026-12-03.txt', E.buildAssessmentText(lastResult), 'text/plain;charset=utf-8');
        showToast('Downloaded LIQID assessment (.txt)');
      });
    }
    if ($('btn-infra-json')) {
      $('btn-infra-json').addEventListener('click', function () {
        if (!lastResult) return;
        downloadBlob('liqid-exergynet-simulation-2026-12-03.json', JSON.stringify({ partnerTarget: 'LIQID', simulation: lastResult }, null, 2), 'application/json;charset=utf-8');
        showToast('Downloaded LIQID simulation (.json)');
      });
    }

    initFactorialControl('LIQID UltraStack (MI350P)', 'amdsmi / rocm-smi + rack IPMI/RAPL');
    initEvaluationDelivery('liqid', 'LIQID');
    selectGpuConfig(30);
  }

  function initCompanyPage(slug) {
    var prof = E.getProfile(slug);
    var entry = E.getRegisterEntry(slug);
    var name = entry ? entry.name : slug.toUpperCase();
    var lastResult = null;

    function readInputs() {
      var getNum = function (id, fb) {
        var el = $(id);
        if (!el) return fb;
        var v = parseFloat(el.value);
        return Number.isFinite(v) ? v : fb;
      };
      return {
        gpuCount: getNum('inp-gpu-count', prof.gpuCount),
        eligibleWorkloadSharePct: getNum('inp-eligible-pct', prof.eligibleWorkloadSharePct),
        penetrationPct: getNum('inp-pen-pct', prof.penetrationPct),
        exergynetDemandReductionPct: getNum('inp-demand-red', prof.exergynetDemandReductionPct),
        exergynetTaskEnergyReductionPct: getNum('inp-task-energy-red', prof.exergynetTaskEnergyReductionPct),
        hwEnergyMultiplier: getNum('inp-hw-mult', prof.hwEnergyMultiplier),
        hwThroughputMultiplier: getNum('inp-hw-tput', prof.hwThroughputMultiplier),
        baselineTasksPerGpuHr: getNum('inp-base-tasks', prof.baselineTasksPerGpuHr),
        baselineUtilizationPct: getNum('inp-util-pct', prof.baselineUtilizationPct),
        baselineSystemKw: getNum('inp-sys-kw', prof.baselineSystemKw),
        electricityUsdPerKwh: getNum('inp-elec-usd', prof.electricityUsdPerKwh),
        acquisitionCostUsd: getNum('inp-acq-usd', prof.acquisitionCostUsd),
        annualOpsCostUsd: getNum('inp-ops-usd', prof.annualOpsCostUsd),
        integrationOverheadPct: getNum('inp-overhead-pct', prof.integrationOverheadPct),
        baselineCostPerCorrectTaskUsd: getNum('inp-base-cost-task', prof.baselineCostPerCorrectTaskUsd)
      };
    }

    function update() {
      var res = E.simulateCompany(slug, readInputs());
      lastResult = res;
      var o = res.outputs;
      var inp = res.inputs;

      setText('out-cap-released', o.computationalCapacityReleasedPct.toFixed(2) + '%');
      setText('out-gpu-equiv', o.gpuEquivalentsReleased.toFixed(1) + ' GPUs (' + Math.round(o.annualGpuHoursReleased).toLocaleString('en-US') + ' hrs/yr)');
      setText('out-tasks-hr', o.combinedTasksPerGpuHr.toFixed(1) + ' tasks/GPU-hr');
      setText('out-tasks-base', 'vs ' + o.baselineTasksPerGpuHr.toFixed(1) + ' baseline (' + o.effectiveInfraProductivityMultiplier.toFixed(3) + 'x eff.)');
      setText('out-prod-comb', o.combinedProductivity.toFixed(2) + 'x');
      setText('out-energy-red', '-' + o.combinedEnergyReductionPct.toFixed(2) + '% modeled energy/task');
      setText('out-joules-task', Math.round(o.combinedJoulesPerCorrectTask).toLocaleString('en-US') + ' J/task');
      setText('out-tasks-joule', o.correctTasksPerJouleCombined.toFixed(5) + ' tasks/J (modeled from ' + inp.baselineSystemKw.toFixed(1) + ' kW)');
      setText('out-capex-def', '$' + Math.round(o.potentialCapexDeferredUsd).toLocaleString('en-US'));
      setText('out-ops-red', '$' + Math.round(o.potentialOpsCostReductionUsd).toLocaleString('en-US') + '/yr');
      setText('out-cost-task', '$' + o.modeledCostPerCorrectOutcomeUsd.toFixed(4));
      setText('out-cost-base', 'vs $' + inp.baselineCostPerCorrectTaskUsd.toFixed(4) + ' baseline');

      var wBox = $('infra-warnings');
      if (wBox) {
        wBox.innerHTML = '';
        res.warnings.forEach(function (w) {
          var div = document.createElement('div');
          div.className = 'nc-warning-item';
          div.textContent = w;
          wBox.appendChild(div);
        });
      }
    }

    bindPair('inp-gpu-count', 'rng-gpu-count', update);
    bindPair('inp-eligible-pct', 'rng-eligible-pct', update);
    bindPair('inp-pen-pct', 'rng-pen-pct', update);
    bindPair('inp-demand-red', 'rng-demand-red', update);
    bindPair('inp-task-energy-red', 'rng-task-energy-red', update);
    bindPair('inp-util-pct', 'rng-util-pct', update);
    ['inp-hw-mult', 'inp-hw-tput', 'inp-base-tasks', 'inp-sys-kw', 'inp-elec-usd', 'inp-acq-usd', 'inp-ops-usd', 'inp-overhead-pct', 'inp-base-cost-task'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', update);
    });

    if ($('btn-infra-reset')) {
      $('btn-infra-reset').addEventListener('click', function () {
        if ($('inp-gpu-count')) $('inp-gpu-count').value = String(prof.gpuCount);
        if ($('rng-gpu-count')) $('rng-gpu-count').value = String(Math.min(128, prof.gpuCount));
        if ($('inp-eligible-pct')) $('inp-eligible-pct').value = String(prof.eligibleWorkloadSharePct);
        if ($('rng-eligible-pct')) $('rng-eligible-pct').value = String(prof.eligibleWorkloadSharePct);
        if ($('inp-pen-pct')) $('inp-pen-pct').value = String(prof.penetrationPct);
        if ($('rng-pen-pct')) $('rng-pen-pct').value = String(prof.penetrationPct);
        if ($('inp-demand-red')) $('inp-demand-red').value = String(prof.exergynetDemandReductionPct);
        if ($('rng-demand-red')) $('rng-demand-red').value = String(prof.exergynetDemandReductionPct);
        if ($('inp-task-energy-red')) $('inp-task-energy-red').value = String(prof.exergynetTaskEnergyReductionPct);
        if ($('rng-task-energy-red')) $('rng-task-energy-red').value = String(prof.exergynetTaskEnergyReductionPct);
        if ($('inp-hw-mult')) $('inp-hw-mult').value = String(prof.hwEnergyMultiplier);
        if ($('inp-hw-tput')) $('inp-hw-tput').value = String(prof.hwThroughputMultiplier);
        update();
      });
    }

    if ($('btn-infra-copy')) {
      $('btn-infra-copy').addEventListener('click', function () {
        if (!lastResult) return;
        var text = E.buildAssessmentText(lastResult);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { showToast('Assessment copied'); }, function () { showToast('Use Download .txt'); });
        }
      });
    }
    if ($('btn-infra-txt')) {
      $('btn-infra-txt').addEventListener('click', function () {
        if (!lastResult) return;
        downloadBlob(slug + '-exergynet-assessment-2026-12-03.txt', E.buildAssessmentText(lastResult), 'text/plain;charset=utf-8');
        showToast('Downloaded ' + name + ' assessment (.txt)');
      });
    }
    if ($('btn-infra-json')) {
      $('btn-infra-json').addEventListener('click', function () {
        if (!lastResult) return;
        downloadBlob(slug + '-exergynet-simulation-2026-12-03.json', JSON.stringify({ targetCompany: name, simulation: lastResult }, null, 2), 'application/json;charset=utf-8');
        showToast('Downloaded ' + name + ' simulation (.json)');
      });
    }

    initFactorialControl(prof.serverRackConfig, slug === 'amd' ? 'amdsmi / rocm-smi + rack IPMI' : 'NVML / DCGM + rack IPMI/RAPL');
    initEvaluationDelivery(slug, name);
    update();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var root = $('infra-app');
    if (!root) return;
    var mode = root.getAttribute('data-mode');
    if (mode === 'liqid') {
      initLiqidPage();
    } else if (mode === 'company') {
      initCompanyPage(root.getAttribute('data-company'));
    } else if (mode === 'hub') {
      initEvaluationDelivery('infrastructure-hub', 'Infrastructure Partner');
    }
  });
})();
