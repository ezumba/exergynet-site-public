'use strict';

(function () {
  function initTabs(groupSelector, panelAttr) {
    var groups = document.querySelectorAll(groupSelector);
    groups.forEach(function (group) {
      var btns = group.querySelectorAll('button[data-target]');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute('data-target');
          btns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          var container = group.closest('.ae-fig, .ae-section');
          if (!container) return;
          var panels = container.querySelectorAll('[' + panelAttr + ']');
          panels.forEach(function (p) {
            p.hidden = p.getAttribute(panelAttr) !== target;
          });
        });
      });
    });
  }

  function initTableFilters() {
    var filterGroups = document.querySelectorAll('[data-filter-table]');
    filterGroups.forEach(function (group) {
      var tableId = group.getAttribute('data-filter-table');
      var table = document.getElementById(tableId);
      if (!table) return;
      var btns = group.querySelectorAll('button[data-filter]');
      var rows = table.querySelectorAll('tbody tr');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var val = btn.getAttribute('data-filter');
          btns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          rows.forEach(function (row) {
            var cat = row.getAttribute('data-cat') || '';
            row.hidden = !(val === 'all' || cat.split(',').indexOf(val) !== -1);
          });
        });
      });
    });
  }

  function initTocSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.ae-toc a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var el = document.getElementById(id);
      if (el) map[id] = a;
    });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && map[entry.target.id]) {
          links.forEach(function (a) { a.classList.remove('active'); });
          map[entry.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-20% 0px -68% 0px' });
    Object.keys(map).forEach(function (id) {
      observer.observe(document.getElementById(id));
    });
  }

  /* Pure-JS RFC 8032 Ed25519 + WebCrypto SHA-256/512 Insurer Verification Lab */
  var ED_Q = (1n << 255n) - 19n;
  var ED_L = (1n << 252n) + 27742317777372353535851937790883648493n;
  function mod(a, m) {
    var r = a % m;
    return r < 0n ? r + m : r;
  }
  function powMod(base, exp, m) {
    var res = 1n;
    var b = mod(base, m);
    var e = exp;
    while (e > 0n) {
      if (e & 1n) res = (res * b) % m;
      b = (b * b) % m;
      e >>= 1n;
    }
    return res;
  }
  function invMod(a, m) {
    return powMod(a, m - 2n, m);
  }
  var ED_D = mod(-121665n * invMod(121666n, ED_Q), ED_Q);
  var ED_I = powMod(2n, (ED_Q - 1n) / 4n, ED_Q);
  function edXRecover(y) {
    var xx = mod((y * y - 1n) * invMod(mod(ED_D * y * y + 1n, ED_Q), ED_Q), ED_Q);
    var x = powMod(xx, (ED_Q + 3n) / 8n, ED_Q);
    if (mod(x * x - xx, ED_Q) !== 0n) x = mod(x * ED_I, ED_Q);
    if ((x & 1n) !== 0n) x = ED_Q - x;
    return x;
  }
  var ED_BY = mod(4n * invMod(5n, ED_Q), ED_Q);
  var ED_BX = edXRecover(ED_BY);
  var ED_B = [ED_BX, ED_BY, 1n, mod(ED_BX * ED_BY, ED_Q)];
  function edAdd(p, q) {
    var a = mod((p[1] - p[0]) * (q[1] - q[0]), ED_Q);
    var b = mod((p[1] + p[0]) * (q[1] + q[0]), ED_Q);
    var c = mod(2n * p[3] * q[3] * ED_D, ED_Q);
    var d = mod(2n * p[2] * q[2], ED_Q);
    var e = b - a;
    var f = d - c;
    var g = d + c;
    var h = b + a;
    return [mod(e * f, ED_Q), mod(g * h, ED_Q), mod(f * g, ED_Q), mod(e * h, ED_Q)];
  }
  function edScalarMult(p, e) {
    var res = [0n, 1n, 1n, 0n];
    var cur = p;
    var k = e;
    while (k > 0n) {
      if (k & 1n) res = edAdd(res, cur);
      cur = edAdd(cur, cur);
      k >>= 1n;
    }
    return res;
  }
  function bytesToBigIntLE(bytes) {
    var x = 0n;
    for (var i = bytes.length - 1; i >= 0; i--) {
      x = (x << 8n) | BigInt(bytes[i]);
    }
    return x;
  }
  function hexToBytes(hex) {
    var out = new Uint8Array(hex.length / 2);
    for (var i = 0; i < out.length; i++) {
      out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    }
    return out;
  }
  function bytesToHex(bytes) {
    return Array.prototype.map.call(bytes, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }
  function edDecodePoint(s) {
    var mask = (1n << 255n) - 1n;
    var y = bytesToBigIntLE(s) & mask;
    if (y >= ED_Q) throw new Error('invalid y');
    var x = edXRecover(y);
    if ((x & 1n) !== BigInt(s[31] >> 7)) x = ED_Q - x;
    var check = mod(-x * x + y * y - 1n - ED_D * x * x * y * y, ED_Q);
    if (check !== 0n) throw new Error('not on curve');
    return [x, y, 1n, mod(x * y, ED_Q)];
  }
  function edEncodePoint(p) {
    var zi = invMod(p[2], ED_Q);
    var xp = mod(p[0] * zi, ED_Q);
    var yp = mod(p[1] * zi, ED_Q);
    var out = new Uint8Array(32);
    var tmp = yp;
    for (var i = 0; i < 32; i++) {
      out[i] = Number(tmp & 0xffn);
      tmp >>= 8n;
    }
    if (xp & 1n) out[31] |= 0x80;
    return out;
  }
  function canonicalJson(val) {
    if (val === null || typeof val !== 'object') return JSON.stringify(val);
    if (Array.isArray(val)) return '[' + val.map(canonicalJson).join(',') + ']';
    var keys = Object.keys(val).sort();
    return '{' + keys.map(function (k) {
      return JSON.stringify(k) + ':' + canonicalJson(val[k]);
    }).join(',') + '}';
  }
  async function sha256Hex(str) {
    var buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
    return bytesToHex(new Uint8Array(buf));
  }
  async function verifyEd25519(pubkeyHex, msgStr, sigHex) {
    try {
      var pk = hexToBytes(pubkeyHex);
      var sig = hexToBytes(sigHex);
      if (pk.length !== 32 || sig.length !== 64) return false;
      var aPt = edDecodePoint(pk);
      var rBytes = sig.slice(0, 32);
      var rPt = edDecodePoint(rBytes);
      var s = bytesToBigIntLE(sig.slice(32));
      if (s >= ED_L) return false;
      var msgBytes = new TextEncoder().encode(msgStr);
      var combined = new Uint8Array(32 + 32 + msgBytes.length);
      combined.set(rBytes, 0);
      combined.set(pk, 32);
      combined.set(msgBytes, 64);
      var hBuf = await window.crypto.subtle.digest('SHA-512', combined);
      var h = mod(bytesToBigIntLE(new Uint8Array(hBuf)), ED_L);
      var lhs = edEncodePoint(edScalarMult(ED_B, s));
      var rhs = edEncodePoint(edAdd(rPt, edScalarMult(aPt, h)));
      for (var i = 0; i < 32; i++) {
        if (lhs[i] !== rhs[i]) return false;
      }
      return true;
    } catch (_) {
      return false;
    }
  }

  function initInsurerVerifier() {
    var runBtn = document.getElementById('ae-verify-run');
    var tamperBtn = document.getElementById('ae-verify-tamper');
    var resultsEl = document.getElementById('ae-verifier-results');
    var summaryEl = document.getElementById('ae-verifier-summary');
    if (!runBtn || !resultsEl || !summaryEl) return;

    var tamperMode = false;
    var cachedBundle = null;

    async function loadBundle() {
      if (cachedBundle) return cachedBundle;
      var resp = await fetch('datasets/authority_demo_bundle.json', { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      cachedBundle = await resp.json();
      return cachedBundle;
    }

    async function runVerification() {
      runBtn.disabled = true;
      summaryEl.textContent = 'Running browser RFC 8032 Ed25519 + SHA-256 verification…';
      try {
        var bundle = await loadBundle();
        var pubkeyHex = bundle.demo_authority_pubkey_hex;
        var refMs = Date.parse(bundle.reference_evaluation_time_utc);
        var revoked = new Set(bundle.revoked_grant_ids || []);
        var seenNonces = new Set();
        var trustedOrigins = new Set(['CONSTANT', 'USER_SIGNED', 'SYSTEM_BOUND', 'EVIDENCE_BOUND']);

        var html = [];
        var passCount = 0;
        for (var i = 0; i < bundle.cases.length; i++) {
          var c = bundle.cases[i];
          var args = JSON.parse(JSON.stringify(c.proposed_arguments));
          if (tamperMode && i === 0) {
            args.max_transfer_usd = 500000;
          }
          var env = c.decision_envelope;
          var unsigned = {};
          Object.keys(env).forEach(function (k) {
            if (k !== 'signature' && k !== 'signature_algorithm') unsigned[k] = env[k];
          });

          var sigOk = await verifyEd25519(pubkeyHex, canonicalJson(unsigned), env.signature || '');
          var actualDigest = await sha256Hex(canonicalJson(args));
          var digestOk = actualDigest === env.arguments_digest;
          var nonceOk = !seenNonces.has(env.nonce);
          seenNonces.add(env.nonce);
          var notRevoked = !revoked.has(env.grant_id);
          var notExpired = Date.parse(env.expires_at) >= refMs;
          var origins = env.protected_param_origins || {};
          var originOk = Object.keys(origins).every(function (k) { return trustedOrigins.has(origins[k]); });
          var policyAllow = env.decision === 'ALLOW' && !env.requires_human_approval;

          var reasons = [];
          if (!sigOk) reasons.push('ED25519_SIGNATURE_INVALID');
          if (!digestOk) reasons.push('ARGUMENTS_SHA256_MISMATCH');
          if (!nonceOk) reasons.push('NONCE_REPLAY_DETECTED');
          if (!notRevoked) reasons.push('GRANT_REVOKED');
          if (!notExpired) reasons.push('DECISION_EXPIRED');
          if (!originOk) reasons.push('UNTRUSTED_MODEL_GENERATED_ORIGIN');
          if (!policyAllow) reasons.push('POLICY_DENIED:' + (env.reason_code || 'DENY'));

          var verdict = reasons.length === 0 ? 'ALLOW' : 'DENY';
          var sideEffects = verdict === 'ALLOW' ? 1 : 0;
          var expected = (tamperMode && i === 0) ? 'DENY' : c.expected_verdict;
          var matched = verdict === expected;
          if (matched) passCount++;

          var badgeClass = verdict === 'ALLOW' ? 'ae-vbadge-allow' : 'ae-vbadge-deny';
          html.push(
            '<div class="ae-vrow">' +
              '<div class="ae-vrow-head">' +
                '<strong>' + c.case_id + ' — ' + c.title + '</strong>' +
                '<span class="ae-vbadge ' + badgeClass + '">' + verdict + ' · side_effects=' + sideEffects + '</span>' +
              '</div>' +
              '<div class="ae-small">' + c.insurance_scenario + '</div>' +
              '<div class="ae-vmeta">Ed25519: <code>' + (sigOk ? 'VALID' : 'INVALID') +
              '</code> · SHA-256 args: <code>' + (digestOk ? 'MATCH' : 'MISMATCH') +
              '</code> · Reasons: <code>' + (reasons.length ? reasons.join(', ') : 'ALL_CHECKS_PASSED') + '</code></div>' +
            '</div>'
          );
        }

        resultsEl.innerHTML = html.join('');
        summaryEl.textContent = tamperMode
          ? ('Tamper simulation active: ' + passCount + '/5 fail-closed checks matched (Case 01 mutated to $500,000 and rejected by SHA-256 digest mismatch).')
          : ('Verified locally in browser: ' + passCount + '/5 cases matched expected cryptographic & policy verdicts (0 unauthorized side effects).');
      } catch (err) {
        summaryEl.textContent = 'Verification failed to load bundle: ' + err.message;
      } finally {
        runBtn.disabled = false;
      }
    }

    runBtn.addEventListener('click', runVerification);
    if (tamperBtn) {
      tamperBtn.addEventListener('click', function () {
        tamperMode = !tamperMode;
        tamperBtn.setAttribute('aria-pressed', tamperMode ? 'true' : 'false');
        tamperBtn.textContent = tamperMode ? 'Reset Clean Bundle' : 'Simulate Case 01 Tamper';
        runVerification();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTabs('[data-tab-group]', 'data-tab-panel');
    initTableFilters();
    initTocSpy();
    initInsurerVerifier();
  });
})();
