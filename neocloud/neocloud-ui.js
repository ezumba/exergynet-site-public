(function () {
  'use strict';

  var E = window.ExergyNetNeocloudEngine;
  if (!E) return;

  function $(id) { return document.getElementById(id); }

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

  function setText(id, val) {
    var el = $(id);
    if (el) el.textContent = val;
  }

  function readSimInputs(defaultOp) {
    var getNum = function (id, fallback) {
      var el = $(id);
      if (!el) return fallback;
      var v = parseFloat(el.value);
      return Number.isFinite(v) ? v : fallback;
    };
    var derive = $('inp-derive-eligible') ? $('inp-derive-eligible').checked : false;
    return {
      fleetGpus: getNum('inp-fleet-gpus', defaultOp.modeledGpus || 100000),
      eligibleSharePct: getNum('inp-eligible-pct', 30),
      penetrationPct: getNum('inp-penetration-pct', 50),
      gpuTimeReductionPct: getNum('inp-reduction-pct', 40),
      baselineUtilizationPct: getNum('inp-util-pct', 75),
      avoidablePowerKw: getNum('inp-power-kw', 1.5),
      electricityPriceUsdPerKwh: getNum('inp-elec-usd', 0.08),
      gpuHourRentalRateUsd: getNum('inp-rate-usd', defaultOp.defaultRateUsdPerHr || 2.50),
      deriveEligibleFromInference: derive,
      inferenceSharePct: getNum('inp-inf-share', 60),
      persistentOfInferencePct: getNum('inp-persist-share', 50),
      prefillSharePct: getNum('inp-prefill-share', 65),
      concurrencyEfficiencyFactor: getNum('inp-concurrency', 1.0),
      pueFactor: getNum('inp-pue', 1.0),
      integrationCostUsdPerReleasedHr: getNum('inp-integ-cost', 0.0),
      capexPerGpuUsd: getNum('inp-capex-gpu', 40000),
      archMix: {
        hopper: getNum('inp-arch-hopper', defaultOp.defaultArchMix ? defaultOp.defaultArchMix.hopper : 45),
        blackwell: getNum('inp-arch-blackwell', defaultOp.defaultArchMix ? defaultOp.defaultArchMix.blackwell : 45),
        rubin: getNum('inp-arch-rubin', defaultOp.defaultArchMix ? defaultOp.defaultArchMix.rubin : 10)
      }
    };
  }

  function bindPair(numId, rangeId, onUpdate) {
    var num = $(numId);
    var rng = $(rangeId);
    if (!num && !rng) return;
    if (num && rng) {
      rng.addEventListener('input', function () {
        num.value = rng.value;
        onUpdate();
      });
      num.addEventListener('input', function () {
        var v = parseFloat(num.value);
        if (Number.isFinite(v)) {
          var min = parseFloat(rng.min);
          var max = parseFloat(rng.max);
          rng.value = Math.min(Math.max(v, min), max);
        }
        onUpdate();
      });
    } else if (num) {
      num.addEventListener('input', onUpdate);
    } else if (rng) {
      rng.addEventListener('input', onUpdate);
    }
  }

  function renderOperatorSimulator(opSlug) {
    var op = E.getOperator(opSlug);
    if (!op) return;

    var activePreset = 'reference';
    var activeEvalGpus = 64;
    var lastResult = null;

    function applyPreset(presetId) {
      activePreset = presetId;
      var preset = E.SCENARIO_PRESETS[presetId];
      if (presetId === 'zero') {
        if ($('inp-penetration-pct')) $('inp-penetration-pct').value = '0';
        if ($('rng-penetration-pct')) $('rng-penetration-pct').value = '0';
      } else if (preset) {
        if ($('inp-derive-eligible')) $('inp-derive-eligible').checked = false;
        if ($('inp-eligible-pct')) $('inp-eligible-pct').value = String(preset.eligibleSharePct);
        if ($('rng-eligible-pct')) $('rng-eligible-pct').value = String(preset.eligibleSharePct);
        if ($('inp-penetration-pct')) $('inp-penetration-pct').value = String(preset.penetrationPct);
        if ($('rng-penetration-pct')) $('rng-penetration-pct').value = String(preset.penetrationPct);
        if ($('inp-reduction-pct')) $('inp-reduction-pct').value = String(preset.gpuTimeReductionPct);
        if ($('rng-reduction-pct')) $('rng-reduction-pct').value = String(preset.gpuTimeReductionPct);
        if ($('inp-concurrency')) $('inp-concurrency').value = String(preset.concurrencyEfficiencyFactor);
        if ($('rng-concurrency')) $('rng-concurrency').value = String(preset.concurrencyEfficiencyFactor);
        if ($('inp-integ-cost')) $('inp-integ-cost').value = String(preset.integrationCostUsdPerReleasedHr);
      }
      document.querySelectorAll('.nc-preset-btn').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-preset') === presetId);
      });
      update();
    }

    function updateEvalTier(gpus) {
      activeEvalGpus = gpus;
      var plan = E.buildEvaluationPlan(gpus);
      setText('eval-nodes-label', plan.gpus + ' GPUs (' + plan.nodes8x + ' x 8-GPU node' + (plan.nodes8x > 1 ? 's' : '') + ')');
      var cta = $('eval-portal-link');
      if (cta) {
        cta.href = 'https://eval.exergynet.org/evaluator?src=neocloud&operator=' + encodeURIComponent(op.slug) + '&gpus=' + plan.gpus;
      }
      document.querySelectorAll('.nc-tier-btn').forEach(function (b) {
        b.classList.toggle('active', Number(b.getAttribute('data-gpus')) === plan.gpus);
      });
    }

    function update() {
      var inputs = readSimInputs(op);
      var res = E.simulate(inputs);
      lastResult = res;
      var o = res.outputs;
      var inp = res.inputs;

      var eligEl = $('inp-eligible-pct');
      var eligRng = $('rng-eligible-pct');
      if (inp.deriveEligibleFromInference && eligEl && eligRng) {
        eligEl.value = inp.eligibleSharePct.toFixed(1);
        eligRng.value = String(inp.eligibleSharePct);
        eligEl.disabled = true;
        eligRng.disabled = true;
      } else if (eligEl && eligRng) {
        eligEl.disabled = false;
        eligRng.disabled = false;
      }

      // Main simulator dashboard readouts
      setText('out-fleet-gpus', E.formatInt(inp.fleetGpus));
      setText('out-fleet-released-pct', o.fleetTimeReleasedPct.toFixed(2) + '%');
      setText('out-gpu-equiv', E.formatInt(o.gpuEquivalentsReleased));
      setText('out-annual-hours', E.formatMillions(o.annualGpuHoursReleased));
      setText('out-throughput-mult', o.effectiveFleetThroughputMultiplier ? o.effectiveFleetThroughputMultiplier.toFixed(3) + 'x' : 'Max');
      setText('out-opt-a-gross', E.formatUsd(o.optionA.grossRentalValueUsd));
      setText('out-opt-a-net', E.formatUsd(o.optionA.netEconomicValueUsd) + ' net after integration cost');
      setText('out-opt-b-mwh', E.formatInt(o.optionB.annualEnergyAvoidedMwh) + ' MWh');
      setText('out-opt-b-usd', E.formatUsd(o.optionB.annualElectricitySavingsUsd));
      setText('out-opt-b-mw', o.optionB.avoidableContinuousPowerMw.toFixed(1) + ' MW continuous avg');
      setText('out-deferred-capex', E.formatCompactUsd(o.deferredCapexReference.potentialDeferredCapexUsd));

      // Capacity bar
      var retPct = Math.max(0, Math.min(100, o.retainedDemandPct));
      var relPct = Math.max(0, Math.min(100, o.fleetTimeReleasedPct));
      var barRet = $('bar-retained');
      var barRel = $('bar-released');
      if (barRet) barRet.style.width = retPct.toFixed(2) + '%';
      if (barRel) barRel.style.width = relPct.toFixed(2) + '%';
      setText('bar-retained-label', 'Retained workload demand: ' + retPct.toFixed(2) + '%');
      setText('bar-released-label', 'Released capacity: ' + relPct.toFixed(2) + '%');

      // Warnings
      var wBox = $('nc-warnings');
      if (wBox) {
        wBox.innerHTML = '';
        res.warnings.forEach(function (w) {
          var div = document.createElement('div');
          div.className = 'nc-warning-item';
          div.textContent = w;
          wBox.appendChild(div);
        });
      }

      // 3-scenario table
      var cmp = E.buildScenarioComparison(inputs);
      var tbody = $('scenario-table-body');
      if (tbody) {
        tbody.innerHTML = '';
        ['conservative', 'reference', 'high_adoption'].forEach(function (k) {
          var item = cmp[k];
          var s = item.simulation;
          var tr = document.createElement('tr');
          var cells = [
            item.preset.label,
            s.inputs.eligibleSharePct.toFixed(0) + '% / ' + s.inputs.penetrationPct.toFixed(0) + '% / ' + s.inputs.gpuTimeReductionPct.toFixed(0) + '%',
            s.outputs.fleetTimeReleasedPct.toFixed(2) + '%',
            E.formatInt(s.outputs.gpuEquivalentsReleased),
            E.formatMillions(s.outputs.annualGpuHoursReleased),
            E.formatCompactUsd(s.outputs.optionA.grossRentalValueUsd),
            E.formatInt(s.outputs.optionB.annualEnergyAvoidedMwh) + ' MWh'
          ];
          cells.forEach(function (txt) {
            var td = document.createElement('td');
            td.textContent = txt;
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
      }

      // Sensitivity Matrix
      var sens = E.buildSensitivityMatrix(inputs);
      var sensBody = $('sensitivity-table-body');
      if (sensBody) {
        sensBody.innerHTML = '';
        sens.forEach(function (row) {
          var tr = document.createElement('tr');
          var th = document.createElement('td');
          th.innerHTML = '<strong>' + row.penetrationPct + '% pen.</strong>';
          tr.appendChild(th);
          row.cells.forEach(function (c) {
            var td = document.createElement('td');
            td.textContent = E.formatInt(c.gpuEquivalentsReleased) + ' (' + E.formatCompactUsd(c.grossRentalValueUsd) + ')';
            tr.appendChild(td);
          });
          sensBody.appendChild(tr);
        });
      }
    }

    // Bind controls
    bindPair('inp-fleet-gpus', 'rng-fleet-gpus', update);
    bindPair('inp-eligible-pct', 'rng-eligible-pct', update);
    bindPair('inp-penetration-pct', 'rng-penetration-pct', update);
    bindPair('inp-reduction-pct', 'rng-reduction-pct', update);
    bindPair('inp-util-pct', 'rng-util-pct', update);
    bindPair('inp-power-kw', 'rng-power-kw', update);
    bindPair('inp-elec-usd', 'rng-elec-usd', update);
    bindPair('inp-rate-usd', 'rng-rate-usd', update);
    bindPair('inp-inf-share', 'rng-inf-share', update);
    bindPair('inp-persist-share', 'rng-persist-share', update);
    bindPair('inp-prefill-share', 'rng-prefill-share', update);
    bindPair('inp-concurrency', 'rng-concurrency', update);
    bindPair('inp-pue', 'rng-pue', update);

    ['inp-derive-eligible', 'inp-integ-cost', 'inp-capex-gpu', 'inp-arch-hopper', 'inp-arch-blackwell', 'inp-arch-rubin'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('change', update);
      if (el && el.type !== 'checkbox') el.addEventListener('input', update);
    });

    document.querySelectorAll('.nc-preset-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyPreset(btn.getAttribute('data-preset'));
      });
    });

    document.querySelectorAll('.nc-tier-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        updateEvalTier(Number(btn.getAttribute('data-gpus')));
      });
    });

    var copyBtn = $('btn-copy-assessment');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        if (!lastResult) return;
        var text = E.buildAssessmentText(op.name, lastResult);
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            showToast('Assessment copied to clipboard');
          }, function () {
            showToast('Clipboard blocked; use Download .txt');
          });
        } else {
          showToast('Use Download Assessment (.txt)');
        }
      });
    }

    var dlTxtBtn = $('btn-dl-txt');
    if (dlTxtBtn) {
      dlTxtBtn.addEventListener('click', function () {
        if (!lastResult) return;
        var text = E.buildAssessmentText(op.name, lastResult);
        downloadBlob(op.slug + '-exergynet-assessment-2026-12-03.txt', text, 'text/plain;charset=utf-8');
        showToast('Downloaded executive assessment (.txt)');
      });
    }

    var dlJsonBtn = $('btn-dl-json');
    if (dlJsonBtn) {
      dlJsonBtn.addEventListener('click', function () {
        if (!lastResult) return;
        var payload = {
          operator: op.name,
          slug: op.slug,
          generatedAtUtc: new Date().toISOString(),
          sourceClassification: 'SIMULATED — Operator-local browser computation',
          simulation: lastResult,
          benchmarkAnchors: E.BENCHMARK_ANCHORS,
          evaluationPlan: E.buildEvaluationPlan(activeEvalGpus)
        };
        downloadBlob(op.slug + '-exergynet-simulation-2026-12-03.json', JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
        showToast('Downloaded scenario JSON');
      });
    }

    var printBtn = $('btn-print-assessment');
    if (printBtn) {
      printBtn.addEventListener('click', function () { window.print(); });
    }

    updateEvalTier(64);
    applyPreset('reference');
  }

  function renderHub() {
    var targetSlugs = ['coreweave', 'crusoe', 'nebius', 'lambda', 'fluidstack'];
    var activePreset = 'reference';

    function renderComparative(presetKey) {
      activePreset = presetKey;
      var preset = E.SCENARIO_PRESETS[presetKey] || E.SCENARIO_PRESETS.reference;
      document.querySelectorAll('.nc-hub-preset').forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-preset') === presetKey);
      });

      var rows = [];
      var maxVal = 0;
      var totGpus = 0;
      var totHrs = 0;
      var totUsd = 0;

      targetSlugs.forEach(function (slug) {
        var op = E.getOperator(slug);
        var sim = E.simulate({
          fleetGpus: op.modeledGpus,
          eligibleSharePct: preset.eligibleSharePct,
          penetrationPct: preset.penetrationPct,
          gpuTimeReductionPct: preset.gpuTimeReductionPct,
          concurrencyEfficiencyFactor: preset.concurrencyEfficiencyFactor,
          baselineUtilizationPct: 75,
          gpuHourRentalRateUsd: op.defaultRateUsdPerHr,
          integrationCostUsdPerReleasedHr: preset.integrationCostUsdPerReleasedHr
        });
        rows.push({ op: op, sim: sim });
        if (sim.outputs.optionA.grossRentalValueUsd > maxVal) {
          maxVal = sim.outputs.optionA.grossRentalValueUsd;
        }
        totGpus += sim.outputs.gpuEquivalentsReleased;
        totHrs += sim.outputs.annualGpuHoursReleased;
        totUsd += sim.outputs.optionA.grossRentalValueUsd;
      });

      var tbody = $('hub-comp-body');
      if (tbody) {
        tbody.innerHTML = '';
        rows.forEach(function (r) {
          var tr = document.createElement('tr');
          tr.innerHTML =
            '<td><a href="' + r.op.slug + '" class="text-link"><strong>' + r.op.name + '</strong></a> <span class="prov-badge prov-estimated">ESTIMATED</span></td>' +
            '<td>' + E.formatInt(r.op.modeledGpus) + '</td>' +
            '<td>' + E.formatInt(r.sim.outputs.gpuEquivalentsReleased) + '</td>' +
            '<td>' + E.formatMillions(r.sim.outputs.annualGpuHoursReleased) + '</td>' +
            '<td><strong>' + E.formatCompactUsd(r.sim.outputs.optionA.grossRentalValueUsd) + '</strong></td>' +
            '<td>' + E.formatInt(r.sim.outputs.optionB.annualEnergyAvoidedMwh) + ' MWh</td>';
          tbody.appendChild(tr);
        });
        var trTot = document.createElement('tr');
        trTot.innerHTML =
          '<td><strong>Illustrative non-deduplicated sum</strong></td>' +
          '<td><strong>1,645,000</strong></td>' +
          '<td><strong>' + E.formatInt(totGpus) + '</strong></td>' +
          '<td><strong>' + E.formatMillions(totHrs) + '</strong></td>' +
          '<td><strong>' + E.formatCompactUsd(totUsd) + '</strong></td>' +
          '<td><strong>See note</strong></td>';
        tbody.appendChild(trTot);
      }

      var bars = $('hub-comp-bars');
      if (bars) {
        bars.innerHTML = '';
        rows.forEach(function (r) {
          var v = r.sim.outputs.optionA.grossRentalValueUsd;
          var w = maxVal > 0 ? Math.max(3, (v / maxVal) * 100) : 0;
          var div = document.createElement('div');
          div.className = 'nc-bar-row';
          div.innerHTML =
            '<div class="nc-bar-name"><a href="' + r.op.slug + '">' + r.op.name + '</a></div>' +
            '<div class="nc-bar-track"><div class="nc-bar-fill" style="width:' + w.toFixed(1) + '%"></div></div>' +
            '<div class="nc-bar-val">' + E.formatCompactUsd(v) + '</div>';
          bars.appendChild(div);
        });
      }
      setText('hub-scenario-note', preset.note + ' Combined totals are illustrative and non-additive without colocation deduplication.');
    }

    document.querySelectorAll('.nc-hub-preset').forEach(function (b) {
      b.addEventListener('click', function () {
        renderComparative(b.getAttribute('data-preset'));
      });
    });

    // Render full 16-operator register
    var regBody = $('register-table-body');
    if (regBody) {
      regBody.innerHTML = '';
      E.REGISTER_OPERATORS.forEach(function (op) {
        var tr = document.createElement('tr');
        var linkHtml = op.hasPersonalizedPage
          ? '<a href="' + op.slug + '" class="text-link"><strong>' + op.name + '</strong></a>'
          : '<strong>' + op.name + '</strong>';
        var srcHtml = op.primarySources.map(function (s) {
          return '<a href="' + s.url + '" target="_blank" rel="noopener" class="text-link">' + s.label + '</a> (' + s.date + ')';
        }).join('<br>');
        var gpuBadge = op.gpuBaselineStatus === 'ESTIMATED' ? 'prov-estimated' : 'prov-unknown';
        var pwrBadge = op.powerStatus === 'REPORTED' ? 'prov-reported' : 'prov-unknown';
        tr.innerHTML =
          '<td>' + linkHtml + '<div class="fine-note">' + op.commercialEntryPoint + '</div></td>' +
          '<td>' + (op.modeledGpus ? E.formatInt(op.modeledGpus) : 'Not modeled') + ' <span class="prov-badge ' + gpuBadge + '">' + op.gpuBaselineStatus + '</span></td>' +
          '<td>' + op.activePowerLabel + '<br><span class="fine-note">' + op.contractedPowerLabel + '</span> <span class="prov-badge ' + pwrBadge + '">' + op.powerStatus + '</span></td>' +
          '<td>' + op.accelerators + ' <span class="prov-badge prov-reported">' + op.acceleratorStatus + '</span></td>' +
          '<td>' + srcHtml + '<div class="fine-note">' + op.overlapRisk + '</div></td>';
        regBody.appendChild(tr);
      });
    }

    renderComparative(activePreset);
  }

  document.addEventListener('DOMContentLoaded', function () {
    var root = $('neocloud-app');
    if (!root) return;
    var opSlug = root.getAttribute('data-operator');
    var mode = root.getAttribute('data-mode');
    if (mode === 'hub') {
      renderHub();
    } else if (opSlug) {
      renderOperatorSimulator(opSlug);
    }
  });
})();
