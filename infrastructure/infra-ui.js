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

  function initLiqidPage() {
    var root = $('infra-app');
    if (!root || root.getAttribute('data-mode') !== 'liqid') return;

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

    function updateFactorial() {
      var hasConv = $('chk-matched-conv') ? $('chk-matched-conv').checked : true;
      var prot = E.buildFactorialProtocol(hasConv);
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

    function bindPair(numId, rngId) {
      var n = $(numId), r = $(rngId);
      if (n && r) {
        r.addEventListener('input', function () { n.value = r.value; update(); });
        n.addEventListener('input', function () {
          var v = parseFloat(n.value);
          if (Number.isFinite(v)) r.value = Math.min(Math.max(v, parseFloat(r.min)), parseFloat(r.max));
          update();
        });
      } else if (n) {
        n.addEventListener('input', update);
      }
    }

    document.querySelectorAll('.nc-gpu-cfg-btn').forEach(function (b) {
      b.addEventListener('click', function () {
        selectGpuConfig(Number(b.getAttribute('data-gpus')) || 30);
      });
    });

    bindPair('inp-hw-mult', 'rng-hw-mult');
    bindPair('inp-task-energy-red', 'rng-task-energy-red');
    bindPair('inp-hw-tput', 'rng-hw-tput');
    bindPair('inp-demand-red', 'rng-demand-red');
    ['inp-base-tasks', 'inp-sys-kw', 'inp-elec-usd', 'inp-val-task', 'inp-util-pct', 'inp-cxl-tb'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', update);
    });

    if ($('chk-matched-conv')) {
      $('chk-matched-conv').addEventListener('change', updateFactorial);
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
        downloadBlob('liqid-exergynet-assessment-2026-12-03.txt', E.buildAssessmentText(lastResult), 'text/plain;charset=utf-8');
        showToast('Downloaded LIQID assessment (.txt)');
      });
    }
    if ($('btn-infra-json')) {
      $('btn-infra-json').addEventListener('click', function () {
        if (!lastResult) return;
        var payload = {
          partnerTarget: 'LIQID',
          generatedAtUtc: new Date().toISOString(),
          simulation: lastResult,
          factorialProtocol: E.buildFactorialProtocol($('chk-matched-conv') ? $('chk-matched-conv').checked : true)
        };
        downloadBlob('liqid-exergynet-simulation-2026-12-03.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        showToast('Downloaded LIQID simulation (.json)');
      });
    }

    updateFactorial();
    selectGpuConfig(30);
  }

  document.addEventListener('DOMContentLoaded', initLiqidPage);
})();
