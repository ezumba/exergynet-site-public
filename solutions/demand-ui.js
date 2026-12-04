(function () {
  'use strict';

  var E = window.ExergyNetDemandEngine;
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

  function initAuthorityAssessment(pageSlug, pageName) {
    var box = $('authority-assessment');
    if (!box) return;
    var lastReadiness = null;

    function refresh() {
      var selected = [];
      box.querySelectorAll('.auth-ctrl-chk:checked').forEach(function (chk) {
        selected.push(chk.getAttribute('data-ctrl'));
      });
      var res = E.evaluateAuthorityReadiness(selected);
      lastReadiness = res;
      setText('auth-demo-count', res.demonstratedCount + '/8');
      setText('auth-qual-count', String(res.controlsRequiringQualificationCount));

      var list = $('auth-objectives-list');
      if (list) {
        list.innerHTML = '';
        if (res.recommendedQualificationObjectives.length === 0) {
          var okDiv = document.createElement('div');
          okDiv.innerHTML = '<span class="check">&#10003;</span><span>All 8 baseline controls self-marked as demonstrated. Ready for independent paired verification under EDT-BENCH-006-AEQ.</span>';
          list.appendChild(okDiv);
        } else {
          res.recommendedQualificationObjectives.forEach(function (obj) {
            var d = document.createElement('div');
            d.innerHTML = '<span class="check">&#9675;</span><span><strong>' + obj.label + ':</strong> ' + obj.exergynetCapability + '</span>';
            list.appendChild(d);
          });
        }
      }
    }

    box.querySelectorAll('.auth-ctrl-chk').forEach(function (chk) {
      chk.addEventListener('change', refresh);
    });

    if ($('btn-auth-copy')) {
      $('btn-auth-copy').addEventListener('click', function () {
        if (!lastReadiness) return;
        var lines = [
          'EXERGYNET AGENT AUTHORITY & EVIDENCE READINESS ASSESSMENT (' + pageName + ')',
          'Demonstrated controls: ' + lastReadiness.demonstratedCount + '/8 | Requiring qualification: ' + lastReadiness.controlsRequiringQualificationCount,
          'Disclaimer: ' + lastReadiness.disclaimer,
          '',
          'Recommended Qualification Objectives:'
        ].concat(lastReadiness.recommendedQualificationObjectives.map(function (o) {
          return '- ' + o.label + ': ' + o.exergynetCapability;
        }));
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(lines.join('\n')).then(function () { showToast('Qualification requirements copied'); });
        }
      });
    }

    if ($('btn-auth-dl')) {
      $('btn-auth-dl').addEventListener('click', function () {
        if (!lastReadiness) return;
        downloadBlob(pageSlug + '-authority-readiness.json', JSON.stringify(lastReadiness, null, 2), 'application/json;charset=utf-8');
        showToast('Downloaded authority readiness brief (.json)');
      });
    }

    refresh();
  }

  function initAgentEconomicsSimulator(pageSlug, pageName) {
    var box = $('agent-econ-sim');
    if (!box) return;
    var lastRes = null;

    function getNum(id, fb) {
      var el = $(id);
      if (!el) return fb;
      var v = parseFloat(el.value);
      return Number.isFinite(v) ? v : fb;
    }

    function update() {
      var res = E.simulateAgentEconomics({
        numAgents: getNum('inp-agents', 1000),
        queriesPerAgentPerDay: getNum('inp-qpd', 20),
        baselinePromptTokens: getNum('inp-base-tok', 14372.5),
        xlmpPromptTokens: getNum('inp-xlmp-tok', 1716.2),
        eligibleWorkloadSharePct: getNum('inp-elig', 40),
        penetrationPct: getNum('inp-pen', 50),
        inputPricePer1MTokUsd: getNum('inp-in-price', 2.00),
        outputTokensPerQuery: getNum('inp-out-tok', 250),
        outputPricePer1MTokUsd: getNum('inp-out-price', 8.00),
        lifecycleMemoryOverheadUsdPerAgentYr: getNum('inp-mem-oh', 12.00),
        integrationCostUsdPerAgentYr: getNum('inp-integ-yr', 18.00),
        baselineAccuracyPct: getNum('inp-acc-base', 57.80),
        xlmpAccuracyPct: getNum('inp-acc-xlmp', 59.80),
        requiredMinAccuracyPct: getNum('inp-acc-min', 57.80)
      });
      lastRes = res;
      var o = res.outputs;
      setText('out-econ-base-spend', '$' + Math.round(o.baselineAnnualSpendUsd).toLocaleString('en-US'));
      setText('out-econ-proj-spend', '$' + Math.round(o.projectedTotalAnnualCostUsd).toLocaleString('en-US'));
      setText('out-econ-net-opp', '$' + Math.round(o.conditionalNetEconomicOpportunityUsd).toLocaleString('en-US') + '/yr');
      setText('out-econ-cost-correct', '$' + o.adoptedCostPerCorrectWithOverheadUsd.toFixed(4));
      setText('out-econ-base-correct', 'vs $' + o.baselineCostPerCorrectUsd.toFixed(4) + ' baseline');
      setText('out-econ-sla', o.meetsAccuracySla ? 'SLA PARITY MET' : 'BELOW SLA TARGET');

      var w = $('agent-econ-warnings');
      if (w) {
        w.innerHTML = '';
        res.warnings.forEach(function (msg) {
          var div = document.createElement('div');
          div.className = 'nc-warning-item';
          div.textContent = msg;
          w.appendChild(div);
        });
      }
    }

    ['inp-agents', 'inp-qpd', 'inp-base-tok', 'inp-xlmp-tok', 'inp-elig', 'inp-pen', 'inp-in-price', 'inp-out-tok', 'inp-out-price', 'inp-mem-oh', 'inp-integ-yr', 'inp-acc-base', 'inp-acc-xlmp', 'inp-acc-min'].forEach(function (id) {
      var el = $(id);
      if (el) el.addEventListener('input', update);
    });

    if ($('btn-econ-dl')) {
      $('btn-econ-dl').addEventListener('click', function () {
        if (!lastRes) return;
        downloadBlob(pageSlug + '-agent-economics.json', JSON.stringify({ target: pageName, simulation: lastRes }, null, 2), 'application/json;charset=utf-8');
        showToast('Downloaded agent economics simulation (.json)');
      });
    }

    update();
  }

  function initSovereignAudit() {
    var sel = $('sov-inf-mode');
    if (!sel) return;
    function update() {
      var audit = E.auditSovereignReadiness({ inferenceMode: sel.value, isolatedTestExecuted: sel.value === 'local_vllm' });
      setText('sov-cloud-dep', audit.runtimeCloudDependency ? 'YES (Outbound HTTPS to portal.exergynet.org)' : 'NO (Local vLLM/Ollama HTTP loopback)');
      setText('sov-airgap-status', audit.runtimeCloudDependency ? 'REQUIRES_LOCAL_INFERENCE_FOR_DISCONNECTED_EXECUTION' : 'EXERGYNET_DISCONNECTED_GENERATIVE_EXECUTION_QUALIFIED (Docker --network=none; Not Accredited)');
    }
    sel.addEventListener('change', update);
    update();
  }

  function initEvaluationForm(pageSlug, pageName) {
    var form = $('sol-eval-form');
    if (!form) return;
    function refresh() {
      var org = ($('sol-eval-org') ? $('sol-eval-org').value.trim() : '') || pageName;
      var contact = $('sol-eval-contact') ? $('sol-eval-contact').value.trim() : '';
      var track = $('sol-eval-track') ? $('sol-eval-track').value : 'Accountability & Evidence (EDT-BENCH-006-AEQ)';
      var env = $('sol-eval-env') ? $('sol-eval-env').value : 'Customer VPC / Controlled Sandbox';
      var nonconf = $('sol-eval-nonconf') ? $('sol-eval-nonconf').checked : true;

      var mail = $('sol-eval-mailto');
      if (mail) {
        var subject = 'ExergyNet Enterprise Evaluation Inquiry - ' + org + ' (' + track + ')';
        var body = [
          'Organization: ' + org,
          'Contact: ' + (contact || 'Not specified'),
          'Solutions Vertical / Target: ' + pageName + ' (/solutions/' + pageSlug + ')',
          'Qualification Track: ' + track,
          'Execution Environment: ' + env,
          'Non-Confidential Test Corpus Confirmed: ' + nonconf,
          'Governance Note: Qualification scope and schedule reflect feasibility and environment custody.'
        ].join('\n');
        mail.href = 'mailto:ai@exergynet.org?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      }

      var status = $('sol-eval-status');
      if (status) {
        var ready = Boolean(contact) && nonconf;
        status.className = 'nc-feasibility-box ' + (ready ? 'nc-feasibility-pass' : 'nc-feasibility-warn');
        status.textContent = ready
          ? 'Inquiry payload ready for EDT INC (ai@exergynet.org). Zero confidential workloads required.'
          : 'Enter Technical Contact and confirm synthetic/non-confidential test corpus to prepare your EDT INC inquiry.';
      }
    }

    ['sol-eval-org', 'sol-eval-contact', 'sol-eval-track', 'sol-eval-env', 'sol-eval-nonconf'].forEach(function (id) {
      var el = $(id);
      if (el) {
        el.addEventListener('input', refresh);
        el.addEventListener('change', refresh);
      }
    });
    refresh();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var root = $('solutions-app');
    if (!root) return;
    var slug = root.getAttribute('data-slug') || 'solutions';
    var name = root.getAttribute('data-name') || 'Enterprise';
    initAuthorityAssessment(slug, name);
    initAgentEconomicsSimulator(slug, name);
    initSovereignAudit();
    initEvaluationForm(slug, name);
  });
})();
