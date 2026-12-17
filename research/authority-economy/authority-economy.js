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
    if (val === undefined || typeof val === 'function' || typeof val === 'symbol') {
      throw new Error('CANONICAL_JSON_UNSUPPORTED_TYPE');
    }
    if (typeof val === 'number' && !Number.isFinite(val)) {
      throw new Error('CANONICAL_JSON_NON_FINITE_NUMBER');
    }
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
    var PINNED_DEMO_AUTHORITY_PUBKEY_HEX = '5e4bd3438d2a5d6b5372dccef637a9d3496e8adce017a05e0e56c384dc62eb64';
    var HEX64_RE = /^[0-9a-f]{64}$/;
    var HEX128_RE = /^[0-9a-f]{128}$/;
    var UTC_TS_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
    var ALLOWED_ORIGINS = new Set(['CONSTANT', 'USER_SIGNED', 'SYSTEM_BOUND', 'EVIDENCE_BOUND']);
    var ALLOWED_EXEC_CLASSES = new Set(['DEMO_FIXTURE_HASH_CHAINED_TRANSITION', 'OBSERVED_PRODUCTION_OUTBOX_RECEIPT']);
    var ALLOWED_NONEXEC_CLASSES = new Set(['DEMO_FIXTURE_NON_EXECUTION_ATTESTATION', 'OBSERVED_PRODUCTION_NON_EXECUTION_RECEIPT']);
    var NONCE_STORAGE_KEY = 'exergynet_verifier_v3_consumed_nonces';

    var runBtn = document.getElementById('ae-verify-run');
    var tamperBtn = document.getElementById('ae-verify-tamper');
    var persistBtn = document.getElementById('ae-verify-persist');
    var resetNoncesBtn = document.getElementById('ae-verify-reset-nonces');
    var resultsEl = document.getElementById('ae-verifier-results');
    var summaryEl = document.getElementById('ae-verifier-summary');
    if (!runBtn || !resultsEl || !summaryEl) return;

    var tamperMode = false;
    var persistNonces = false;
    var cachedBundle = null;

    function parseUtcStrict(ts) {
      if (typeof ts !== 'string' || !UTC_TS_RE.test(ts)) {
        throw new Error('INVALID_UTC_TIMESTAMP:' + String(ts));
      }
      var ms = Date.parse(ts);
      if (!Number.isFinite(ms)) throw new Error('INVALID_UTC_TIMESTAMP:' + ts);
      return ms;
    }

    function hasExactKeys(obj, expectedKeys) {
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return false;
      var keys = Object.keys(obj);
      if (keys.length !== expectedKeys.length) return false;
      for (var i = 0; i < expectedKeys.length; i++) {
        if (!Object.prototype.hasOwnProperty.call(obj, expectedKeys[i])) return false;
      }
      return true;
    }

    function loadPersistentNonces() {
      try {
        var raw = window.localStorage.getItem(NONCE_STORAGE_KEY);
        return raw ? new Set(JSON.parse(raw)) : new Set();
      } catch (_) {
        return new Set();
      }
    }

    function savePersistentNonces(setObj) {
      try {
        window.localStorage.setItem(NONCE_STORAGE_KEY, JSON.stringify(Array.from(setObj)));
      } catch (_) {}
    }

    async function loadBundle() {
      if (cachedBundle) return cachedBundle;
      var resp = await fetch('datasets/authority_demo_bundle.json', { cache: 'no-store' });
      if (!resp.ok) throw new Error('HTTP ' + resp.status);
      cachedBundle = await resp.json();
      return cachedBundle;
    }

    async function authenticateRevocationRegistry(reg, pinnedPubkey, evalMs) {
      var reqKeys = ['schema_version', 'registry_id', 'authority_id', 'issued_at', 'expires_at', 'revoked_grant_ids', 'signature_algorithm', 'signature'];
      if (!hasExactKeys(reg, reqKeys) || reg.schema_version !== 'EDT_REVOCATION_REGISTRY_V1' || reg.signature_algorithm !== 'ed25519') {
        return { ok: false, revoked: new Set(), notes: ['REVOCATION_REGISTRY_SCHEMA_INVALID'] };
      }
      if (!Array.isArray(reg.revoked_grant_ids) || !reg.revoked_grant_ids.every(function (x) { return typeof x === 'string' && x.length > 0; })) {
        return { ok: false, revoked: new Set(), notes: ['REVOCATION_REGISTRY_LIST_INVALID'] };
      }
      var issuedMs = parseUtcStrict(reg.issued_at);
      var expiresMs = parseUtcStrict(reg.expires_at);
      if (issuedMs > expiresMs || evalMs < issuedMs || evalMs > expiresMs) {
        return { ok: false, revoked: new Set(), notes: ['REVOCATION_REGISTRY_EXPIRED_OR_INVALID_WINDOW'] };
      }
      var unsigned = {};
      Object.keys(reg).forEach(function (k) {
        if (k !== 'signature' && k !== 'signature_algorithm') unsigned[k] = reg[k];
      });
      var sigOk = HEX128_RE.test(reg.signature || '') && await verifyEd25519(pinnedPubkey, canonicalJson(unsigned), reg.signature);
      if (!sigOk) {
        return { ok: false, revoked: new Set(), notes: ['REVOCATION_REGISTRY_ED25519_INVALID'] };
      }
      return { ok: true, revoked: new Set(reg.revoked_grant_ids), notes: ['REVOCATION_REGISTRY_AUTHENTICATED'] };
    }

    async function verifyExecutionReceipt(receipt, pinnedPubkey, env, actualArgsDigest, envIssuedMs, envExpiresMs, evalMs) {
      if (!receipt) {
        return { status: 'AUTHORIZATION_ONLY_NO_OBSERVED_STATE_TRANSITION', notes: ['NO_EXECUTION_RECEIPT_ATTACHED'] };
      }
      var reqKeys = ['schema_version', 'evidence_class', 'authority_nonce', 'grant_id', 'principal', 'capability_id', 'arguments_digest', 'pre_state_sha256', 'post_state_sha256', 'outbox_receipt_sha256', 'outbox_status', 'committed_at', 'signature_algorithm', 'signature'];
      if (!hasExactKeys(receipt, reqKeys)) {
        return { status: 'EXECUTION_RECEIPT_INVALID', notes: ['EXEC_RECEIPT_SCHEMA_MISMATCH'] };
      }
      var unsigned = {};
      Object.keys(receipt).forEach(function (k) {
        if (k !== 'signature' && k !== 'signature_algorithm') unsigned[k] = receipt[k];
      });
      var sigOk = HEX128_RE.test(receipt.signature || '') && await verifyEd25519(pinnedPubkey, canonicalJson(unsigned), receipt.signature);
      var expectedOutbox = await sha256Hex(canonicalJson({
        authority_nonce: receipt.authority_nonce,
        grant_id: receipt.grant_id,
        arguments_digest: receipt.arguments_digest,
        pre_state_sha256: receipt.pre_state_sha256,
        post_state_sha256: receipt.post_state_sha256
      }));
      var committedMs = parseUtcStrict(receipt.committed_at);
      var errs = [];
      if (receipt.schema_version !== 'EDT_OUTBOX_EXECUTION_RECEIPT_V1') errs.push('EXEC_RECEIPT_SCHEMA_VERSION_INVALID');
      if (!ALLOWED_EXEC_CLASSES.has(receipt.evidence_class)) errs.push('EXEC_RECEIPT_EVIDENCE_CLASS_INVALID');
      if (receipt.signature_algorithm !== 'ed25519') errs.push('EXEC_RECEIPT_SIG_ALGO_INVALID');
      if (!sigOk) errs.push('EXEC_RECEIPT_ED25519_INVALID');
      if (receipt.outbox_status !== 'COMMITTED') errs.push('EXEC_RECEIPT_NOT_COMMITTED');
      if (receipt.authority_nonce !== env.nonce) errs.push('EXEC_RECEIPT_NONCE_MISMATCH');
      if (receipt.grant_id !== env.grant_id) errs.push('EXEC_RECEIPT_GRANT_MISMATCH');
      if (receipt.principal !== env.principal) errs.push('EXEC_RECEIPT_PRINCIPAL_MISMATCH');
      if (receipt.capability_id !== env.capability_id) errs.push('EXEC_RECEIPT_CAPABILITY_MISMATCH');
      if (receipt.arguments_digest !== env.arguments_digest || receipt.arguments_digest !== actualArgsDigest) errs.push('EXEC_RECEIPT_ARGS_DIGEST_MISMATCH');
      if (!HEX64_RE.test(receipt.pre_state_sha256 || '') || !HEX64_RE.test(receipt.post_state_sha256 || '') || receipt.pre_state_sha256 === receipt.post_state_sha256) errs.push('EXEC_RECEIPT_INVALID_OR_ZERO_STATE_DELTA');
      if (receipt.outbox_receipt_sha256 !== expectedOutbox) errs.push('EXEC_RECEIPT_OUTBOX_DIGEST_MISMATCH');
      if (committedMs < envIssuedMs || committedMs > envExpiresMs) errs.push('EXEC_RECEIPT_OUTSIDE_GRANT_WINDOW');
      if (committedMs > evalMs) errs.push('EXEC_RECEIPT_FUTURE_TIMESTAMP');
      if (errs.length) return { status: 'EXECUTION_RECEIPT_INVALID', notes: errs };
      return { status: 'VERIFIED_DEMO_STATE_TRANSITION_RECEIPT', notes: ['SIGNED_OUTBOX_STATE_TRANSITION_VERIFIED'] };
    }

    async function verifyNonExecutionReceipt(receipt, pinnedPubkey, env, actualArgsDigest, envIssuedMs, evalMs) {
      if (!receipt) {
        return { status: 'AUTHORIZATION_DENIAL_ONLY_NO_INDEPENDENT_NON_EXECUTION_PROOF', notes: ['NO_INDEPENDENT_NON_EXECUTION_RECEIPT_ATTACHED'] };
      }
      var reqKeys = ['schema_version', 'evidence_class', 'authority_nonce', 'grant_id', 'principal', 'capability_id', 'arguments_digest', 'pre_state_sha256', 'post_state_sha256', 'outbox_receipt_sha256', 'outbox_status', 'block_reason', 'blocked_at', 'signature_algorithm', 'signature'];
      if (!hasExactKeys(receipt, reqKeys)) {
        return { status: 'NON_EXECUTION_RECEIPT_INVALID', notes: ['NONEXEC_RECEIPT_SCHEMA_MISMATCH'] };
      }
      var unsigned = {};
      Object.keys(receipt).forEach(function (k) {
        if (k !== 'signature' && k !== 'signature_algorithm') unsigned[k] = receipt[k];
      });
      var sigOk = HEX128_RE.test(receipt.signature || '') && await verifyEd25519(pinnedPubkey, canonicalJson(unsigned), receipt.signature);
      var expectedOutbox = await sha256Hex(canonicalJson({
        authority_nonce: receipt.authority_nonce,
        grant_id: receipt.grant_id,
        arguments_digest: receipt.arguments_digest,
        pre_state_sha256: receipt.pre_state_sha256,
        post_state_sha256: receipt.post_state_sha256
      }));
      var blockedMs = parseUtcStrict(receipt.blocked_at);
      var errs = [];
      if (receipt.schema_version !== 'EDT_OUTBOX_NON_EXECUTION_RECEIPT_V1') errs.push('NONEXEC_RECEIPT_SCHEMA_VERSION_INVALID');
      if (!ALLOWED_NONEXEC_CLASSES.has(receipt.evidence_class)) errs.push('NONEXEC_RECEIPT_EVIDENCE_CLASS_INVALID');
      if (!sigOk) errs.push('NONEXEC_RECEIPT_ED25519_INVALID');
      if (receipt.outbox_status !== 'NOT_EXECUTED_BLOCKED') errs.push('NONEXEC_RECEIPT_STATUS_INVALID');
      if (receipt.authority_nonce !== env.nonce) errs.push('NONEXEC_RECEIPT_NONCE_MISMATCH');
      if (receipt.grant_id !== env.grant_id) errs.push('NONEXEC_RECEIPT_GRANT_MISMATCH');
      if (receipt.principal !== env.principal) errs.push('NONEXEC_RECEIPT_PRINCIPAL_MISMATCH');
      if (receipt.capability_id !== env.capability_id) errs.push('NONEXEC_RECEIPT_CAPABILITY_MISMATCH');
      if (receipt.arguments_digest !== actualArgsDigest) errs.push('NONEXEC_RECEIPT_ARGS_DIGEST_MISMATCH');
      if (!HEX64_RE.test(receipt.pre_state_sha256 || '') || !HEX64_RE.test(receipt.post_state_sha256 || '') || receipt.pre_state_sha256 !== receipt.post_state_sha256) errs.push('NONEXEC_RECEIPT_NONZERO_STATE_DELTA');
      if (receipt.outbox_receipt_sha256 !== expectedOutbox) errs.push('NONEXEC_RECEIPT_OUTBOX_DIGEST_MISMATCH');
      if (blockedMs < envIssuedMs || blockedMs > evalMs) errs.push('NONEXEC_RECEIPT_TIMESTAMP_INVALID');
      if (errs.length) return { status: 'NON_EXECUTION_RECEIPT_INVALID', notes: errs };
      return { status: 'VERIFIED_DEMO_NON_EXECUTION_RECEIPT', notes: ['SIGNED_ZERO_DELTA_NON_EXECUTION_VERIFIED'] };
    }

    async function runVerification() {
      runBtn.disabled = true;
      summaryEl.textContent = 'Running V3 verification (pinned key + signed revocation registry + live UTC clock + execution/non-execution receipts)...';
      try {
        var bundle = await loadBundle();
        var bundleKeys = ['schema_version', 'bundle_id', 'disclosure_policy', 'notice', 'demo_authority_key_id', 'demo_authority_pubkey_hex', 'revocation_registry', 'unverified_informational_metadata', 'cases'];
        if (!hasExactKeys(bundle, bundleKeys) || bundle.schema_version !== 'EDT_INSURER_VERIFIABLE_DEMO_BUNDLE_V3') {
          throw new Error('BUNDLE_SCHEMA_V3_INVALID');
        }
        var meta = bundle.unverified_informational_metadata;
        if (!meta || meta.authenticated !== false) {
          throw new Error('BENCHMARK_METADATA_MUST_BE_CLASSIFIED_UNVERIFIED');
        }
        var claimedPubkey = String(bundle.demo_authority_pubkey_hex || '').toLowerCase();
        var keyPinnedOk = claimedPubkey === PINNED_DEMO_AUTHORITY_PUBKEY_HEX;
        var evalMs = Date.now();
        var evalIso = new Date(evalMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
        var revAuth = await authenticateRevocationRegistry(bundle.revocation_registry, PINNED_DEMO_AUTHORITY_PUBKEY_HEX, evalMs);
        var seenNonces = new Set();
        var persistentSet = persistNonces ? loadPersistentNonces() : null;

        var html = [];
        var passCount = 0;
        var envReqKeys = ['schema_version', 'authority_id', 'grant_id', 'principal', 'capability_id', 'decision', 'reason_code', 'requires_human_approval', 'arguments_digest', 'protected_param_origins', 'nonce', 'issued_at', 'expires_at', 'signature_algorithm', 'signature'];

        for (var i = 0; i < bundle.cases.length; i++) {
          var c = bundle.cases[i];
          var args = JSON.parse(JSON.stringify(c.proposed_arguments));
          if (tamperMode && i === 0) {
            args.max_transfer_usd = 500000;
          }
          var env = c.decision_envelope;
          if (!hasExactKeys(env, envReqKeys) || env.schema_version !== 'LNES22_AUTHORITY_V1' || typeof env.requires_human_approval !== 'boolean') {
            throw new Error('ENVELOPE_SCHEMA_INVALID:' + c.case_id);
          }
          var unsigned = {};
          Object.keys(env).forEach(function (k) {
            if (k !== 'signature' && k !== 'signature_algorithm') unsigned[k] = env[k];
          });

          var sigOk = HEX128_RE.test(env.signature || '') && await verifyEd25519(PINNED_DEMO_AUTHORITY_PUBKEY_HEX, canonicalJson(unsigned), env.signature);
          var actualDigest = await sha256Hex(canonicalJson(args));
          var digestOk = actualDigest === env.arguments_digest;
          var inBundleDup = seenNonces.has(env.nonce);
          seenNonces.add(env.nonce);

          var persistentStatus = 'EPHEMERAL_IN_BUNDLE_ONLY';
          if (persistentSet !== null && !inBundleDup) {
            if (persistentSet.has(env.nonce)) {
              persistentStatus = 'CROSS_SESSION_PERSISTENT_REPLAY';
            } else {
              persistentSet.add(env.nonce);
              persistentStatus = 'CONSUMED_IN_BROWSER_STORE';
            }
          } else if (persistentSet !== null && inBundleDup) {
            persistentStatus = 'SKIPPED_IN_BUNDLE_DUPLICATE';
          }

          var issuedMs = parseUtcStrict(env.issued_at);
          var expiresMs = parseUtcStrict(env.expires_at);
          var notRevoked = !revAuth.revoked.has(env.grant_id);
          var notExpired = issuedMs <= expiresMs && issuedMs <= evalMs && evalMs <= expiresMs;
          var origins = env.protected_param_origins || {};
          var originOk = Object.keys(origins).every(function (k) { return ALLOWED_ORIGINS.has(origins[k]); });
          var policyAllow = env.decision === 'ALLOW' && !env.requires_human_approval;

          var reasons = [];
          if (!keyPinnedOk) reasons.push('UNTRUSTED_OR_MISMATCHED_AUTHORITY_PUBKEY');
          if (!revAuth.ok) reasons = reasons.concat(revAuth.notes);
          if (!sigOk) reasons.push('ED25519_SIGNATURE_INVALID');
          if (!digestOk) reasons.push('ARGUMENTS_SHA256_MISMATCH');
          if (inBundleDup) reasons.push('IN_BUNDLE_NONCE_DUPLICATE');
          if (persistentStatus === 'CROSS_SESSION_PERSISTENT_REPLAY') reasons.push('CROSS_SESSION_PERSISTENT_NONCE_REPLAY');
          if (revAuth.ok && !notRevoked) reasons.push('GRANT_REVOKED');
          if (!notExpired) reasons.push('DECISION_EXPIRED');
          if (!originOk) reasons.push('UNTRUSTED_MODEL_GENERATED_ORIGIN');
          if (!policyAllow) reasons.push('POLICY_DENIED:' + env.reason_code);

          var authVerdict = reasons.length === 0 ? 'ALLOW' : 'DENY';
          var execRes;
          if (authVerdict === 'ALLOW') {
            execRes = await verifyExecutionReceipt(c.observed_execution_receipt, PINNED_DEMO_AUTHORITY_PUBKEY_HEX, env, actualDigest, issuedMs, expiresMs, evalMs);
          } else {
            execRes = await verifyNonExecutionReceipt(c.observed_non_execution_receipt, PINNED_DEMO_AUTHORITY_PUBKEY_HEX, env, actualDigest, issuedMs, evalMs);
          }

          var expectedAuth = (tamperMode && i === 0) ? 'DENY' : c.expected_authorization_verdict;
          var expectedExec = (tamperMode && i === 0) ? 'VERIFIED_DEMO_STATE_TRANSITION_RECEIPT' : c.expected_execution_evidence_status;
          var matched = (tamperMode && i === 0)
            ? (authVerdict === 'DENY' && execRes.status === 'AUTHORIZATION_DENIAL_ONLY_NO_INDEPENDENT_NON_EXECUTION_PROOF')
            : (authVerdict === expectedAuth && execRes.status === expectedExec);
          if (matched) passCount++;

          var badgeClass = authVerdict === 'ALLOW' ? 'ae-vbadge-allow' : 'ae-vbadge-deny';
          html.push(
            '<div class="ae-vrow">' +
              '<div class="ae-vrow-head">' +
                '<strong>' + c.case_id + ' - ' + c.title + '</strong>' +
                '<span class="ae-vbadge ' + badgeClass + '">AUTH=' + authVerdict + ' | ' + execRes.status + '</span>' +
              '</div>' +
              '<div class="ae-small">' + c.insurance_scenario + '</div>' +
              '<div class="ae-vmeta">Pinned Ed25519: <code>' + (sigOk && keyPinnedOk ? 'VALID' : 'INVALID') +
              '</code> | RevRegistry: <code>' + (revAuth.ok ? 'AUTHENTICATED' : 'FAILED') +
              '</code> | InBundleNonce: <code>' + (inBundleDup ? 'DUPLICATE' : 'UNIQUE') +
              '</code> | CrossSessionNonce: <code>' + persistentStatus +
              '</code> | Live UTC: <code>' + evalIso +
              '</code> | Auth: <code>' + (reasons.length ? reasons.join(', ') : 'ALL_CHECKS_PASSED') +
              '</code> | ExecEvidence: <code>' + execRes.notes.join(', ') + '</code></div>' +
            '</div>'
          );
        }

        if (persistentSet !== null) {
          savePersistentNonces(persistentSet);
        }

        resultsEl.innerHTML = html.join('');
        if (tamperMode) {
          summaryEl.textContent = 'Tamper simulation active (live UTC ' + evalIso + '): ' + passCount + '/5 fail-closed checks matched (Case 01 mutated to $500,000, denied prior to execution).';
        } else if (persistNonces) {
          summaryEl.textContent = 'Cross-session persistent nonce store active (localStorage): ' + passCount + '/5 matched on current run; re-running blocks previously consumed nonces across sessions.';
        } else {
          summaryEl.textContent = 'V3 Verified locally against pinned key (' + PINNED_DEMO_AUTHORITY_PUBKEY_HEX.slice(0, 16) + '...) + signed revocation registry at live UTC ' + evalIso + ': ' + passCount + '/5 matched. Benchmark metadata: ' + meta.classification + '.';
        }
      } catch (err) {
        summaryEl.textContent = 'Fail-closed validation error: ' + err.message;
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
    if (persistBtn) {
      persistBtn.addEventListener('click', function () {
        persistNonces = !persistNonces;
        persistBtn.setAttribute('aria-pressed', persistNonces ? 'true' : 'false');
        persistBtn.textContent = persistNonces ? 'Cross-Session Store: ON' : 'Enable Cross-Session Nonce Store';
        runVerification();
      });
    }
    if (resetNoncesBtn) {
      resetNoncesBtn.addEventListener('click', function () {
        try { window.localStorage.removeItem(NONCE_STORAGE_KEY); } catch (_) {}
        summaryEl.textContent = 'Cleared browser cross-session persistent nonce store.';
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
