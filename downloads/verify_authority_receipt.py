#!/usr/bin/env python3
"""
ExergyNet Authority Economy - Public Verifier V3 (Order M: WHAT-not-HOW)

Zero-dependency, pure-ASCII Python 3 verifier for `authority_demo_bundle.json`
operating offline with zero ExergyNet API calls.

V3 Security & Verification Guarantees:
  1. Out-of-band pinned Ed25519 trust anchor (never trusts bundle-supplied pubkeys)
  2. Ed25519-signed & TTL-checked revocation_registry authentication (fail-closed)
  3. Live UTC wall-clock temporal verification (datetime.now(timezone.utc) default)
  4. Strict distinction between in-bundle duplicate nonce detection and persistent
     cross-session SQLite nonce consumption (--nonce-store <path>)
  5. Strict schema, duplicate-JSON-key rejection, hex/timestamp validation, and
     deterministic canonical JSON serialization
  6. Full validation of EDT_OUTBOX_EXECUTION_RECEIPT_V1 (schema, evidence class,
     timestamp ordering issued_at <= committed_at <= expires_at & <= now_utc,
     outbox_receipt_sha256, and authorization binding)
  7. Explicit separation of authorization denial from independently observed
     non-execution receipts (EDT_OUTBOX_NON_EXECUTION_RECEIPT_V1 vs denial-only)
  8. Explicit classification of benchmark reference metadata as unverified
     informational metadata (authenticated=False)
  9. Fail-closed handling of malformed JSON, missing/extra keys, and invalid types

TRUST ASSUMPTIONS:
  Pinning PINNED_DEMO_AUTHORITY_PUBKEY_HEX protects against bundle-level key
  substitution ONLY if the verifier script itself is obtained from an authentic,
  checksum-verified distribution source (and web visitors rely on HTTPS/GitHub
  Pages transport integrity for the browser verifier). This public demo keypair
  is strictly segregated from live ExergyNet production signing keys.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

PINNED_DEMO_AUTHORITY_KEY_ID = "demo-public-authority-v1"
PINNED_DEMO_AUTHORITY_PUBKEY_HEX = "5e4bd3438d2a5d6b5372dccef637a9d3496e8adce017a05e0e56c384dc62eb64"

_HEX64_RE = re.compile(r"^[0-9a-f]{64}$")
_HEX128_RE = re.compile(r"^[0-9a-f]{128}$")
_UTC_TS_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$")

_ALLOWED_ORIGINS = {"CONSTANT", "USER_SIGNED", "SYSTEM_BOUND", "EVIDENCE_BOUND"}
_ALLOWED_EXEC_EVIDENCE_CLASSES = {
    "DEMO_FIXTURE_HASH_CHAINED_TRANSITION",
    "OBSERVED_PRODUCTION_OUTBOX_RECEIPT",
}
_ALLOWED_NONEXEC_EVIDENCE_CLASSES = {
    "DEMO_FIXTURE_NON_EXECUTION_ATTESTATION",
    "OBSERVED_PRODUCTION_NON_EXECUTION_RECEIPT",
}

_BUNDLE_REQUIRED_KEYS = {
    "schema_version",
    "bundle_id",
    "disclosure_policy",
    "notice",
    "demo_authority_key_id",
    "demo_authority_pubkey_hex",
    "revocation_registry",
    "unverified_informational_metadata",
    "cases",
}
_REVOCATION_KEYS = {
    "schema_version",
    "registry_id",
    "authority_id",
    "issued_at",
    "expires_at",
    "revoked_grant_ids",
    "signature_algorithm",
    "signature",
}
_ENVELOPE_KEYS = {
    "schema_version",
    "authority_id",
    "grant_id",
    "principal",
    "capability_id",
    "decision",
    "reason_code",
    "requires_human_approval",
    "arguments_digest",
    "protected_param_origins",
    "nonce",
    "issued_at",
    "expires_at",
    "signature_algorithm",
    "signature",
}
_EXEC_RECEIPT_KEYS = {
    "schema_version",
    "evidence_class",
    "authority_nonce",
    "grant_id",
    "principal",
    "capability_id",
    "arguments_digest",
    "pre_state_sha256",
    "post_state_sha256",
    "outbox_receipt_sha256",
    "outbox_status",
    "committed_at",
    "signature_algorithm",
    "signature",
}
_NONEXEC_RECEIPT_KEYS = {
    "schema_version",
    "evidence_class",
    "authority_nonce",
    "grant_id",
    "principal",
    "capability_id",
    "arguments_digest",
    "pre_state_sha256",
    "post_state_sha256",
    "outbox_receipt_sha256",
    "outbox_status",
    "block_reason",
    "blocked_at",
    "signature_algorithm",
    "signature",
}
_CASE_KEYS = {
    "case_id",
    "title",
    "insurance_scenario",
    "expected_authorization_verdict",
    "expected_execution_evidence_status",
    "proposed_arguments",
    "decision_envelope",
    "observed_execution_receipt",
    "observed_non_execution_receipt",
}

# Pure-Python RFC 8032 Ed25519 verification (zero third-party dependencies)
_Q = 2**255 - 19
_L = 2**252 + 27742317777372353535851937790883648493
_D = (-121665 * pow(121666, _Q - 2, _Q)) % _Q
_I = pow(2, (_Q - 1) // 4, _Q)


def _ed_xrecover(y: int) -> int:
    xx = (y * y - 1) * pow(_D * y * y + 1, _Q - 2, _Q)
    x = pow(xx, (_Q + 3) // 8, _Q)
    if (x * x - xx) % _Q != 0:
        x = (x * _I) % _Q
    if x % 2 != 0:
        x = _Q - x
    return x


_BY = (4 * pow(5, _Q - 2, _Q)) % _Q
_BX = _ed_xrecover(_BY)
_B = (_BX % _Q, _BY % _Q, 1, (_BX * _BY) % _Q)


def _ed_add(p: tuple[int, int, int, int], q: tuple[int, int, int, int]) -> tuple[int, int, int, int]:
    x1, y1, z1, t1 = p
    x2, y2, z2, t2 = q
    a = ((y1 - x1) * (y2 - x2)) % _Q
    b = ((y1 + x1) * (y2 + x2)) % _Q
    c = (2 * t1 * t2 * _D) % _Q
    d = (2 * z1 * z2) % _Q
    e = b - a
    f = d - c
    g = d + c
    h = b + a
    return ((e * f) % _Q, (g * h) % _Q, (f * g) % _Q, (e * h) % _Q)


def _ed_scalarmult(p: tuple[int, int, int, int], e: int) -> tuple[int, int, int, int]:
    res = (0, 1, 1, 0)
    cur = p
    while e > 0:
        if e & 1:
            res = _ed_add(res, cur)
        cur = _ed_add(cur, cur)
        e >>= 1
    return res


def _ed_decodepoint(s: bytes) -> tuple[int, int, int, int]:
    y = int.from_bytes(s, "little") & ((1 << 255) - 1)
    if y >= _Q:
        raise ValueError("invalid y coordinate")
    x = _ed_xrecover(y)
    if (x & 1) != (s[31] >> 7):
        x = _Q - x
    p = (x, y, 1, (x * y) % _Q)
    if ((-x * x + y * y - 1 - _D * x * x * y * y) % _Q) != 0:
        raise ValueError("point not on curve")
    return p


def _ed_encodepoint(p: tuple[int, int, int, int]) -> bytes:
    x, y, z, _ = p
    zi = pow(z, _Q - 2, _Q)
    xp = (x * zi) % _Q
    yp = (y * zi) % _Q
    b = bytearray(yp.to_bytes(32, "little"))
    if xp & 1:
        b[31] |= 0x80
    return bytes(b)


def verify_ed25519(pubkey_hex: str, message: bytes, signature_hex: str) -> bool:
    if not isinstance(pubkey_hex, str) or not isinstance(signature_hex, str):
        return False
    if not _HEX64_RE.match(pubkey_hex) or not _HEX128_RE.match(signature_hex):
        return False
    try:
        pk = bytes.fromhex(pubkey_hex)
        sig = bytes.fromhex(signature_hex)
        a_pt = _ed_decodepoint(pk)
        r_bytes = sig[:32]
        r_pt = _ed_decodepoint(r_bytes)
        s = int.from_bytes(sig[32:], "little")
        if s >= _L:
            return False
        h = int.from_bytes(hashlib.sha512(r_bytes + pk + message).digest(), "little") % _L
        lhs = _ed_scalarmult(_B, s)
        rhs = _ed_add(r_pt, _ed_scalarmult(a_pt, h))
        return _ed_encodepoint(lhs) == _ed_encodepoint(rhs)
    except Exception:
        return False


class ValidationError(ValueError):
    pass


def _reject_duplicate_keys(pairs: list[tuple[str, Any]]) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for k, v in pairs:
        if k in out:
            raise ValidationError(f"DUPLICATE_JSON_KEY:{k}")
        out[k] = v
    return out


def strict_loads(raw_text: str) -> Any:
    try:
        return json.loads(
            raw_text,
            object_pairs_hook=_reject_duplicate_keys,
            parse_constant=lambda c: (_ for _ in ()).throw(ValidationError(f"INVALID_JSON_CONSTANT:{c}")),
        )
    except ValidationError:
        raise
    except Exception as exc:
        raise ValidationError(f"MALFORMED_JSON:{exc}") from exc


def canonical_json(obj: Any) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False, allow_nan=False).encode("utf-8")


def sha256_obj(obj: Any) -> str:
    return hashlib.sha256(canonical_json(obj)).hexdigest()


def parse_utc_strict(ts: Any) -> float:
    if not isinstance(ts, str) or not _UTC_TS_RE.match(ts):
        raise ValidationError(f"INVALID_UTC_TIMESTAMP:{ts!r}")
    try:
        return datetime.strptime(ts, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc).timestamp()
    except ValueError as exc:
        raise ValidationError(f"INVALID_UTC_TIMESTAMP:{ts!r}") from exc


def _require_exact_keys(obj: Any, expected_keys: set[str], label: str) -> dict[str, Any]:
    if not isinstance(obj, dict):
        raise ValidationError(f"SCHEMA_TYPE_ERROR:{label}:expected_object")
    actual = set(obj.keys())
    if actual != expected_keys:
        missing = sorted(expected_keys - actual)
        extra = sorted(actual - expected_keys)
        raise ValidationError(f"SCHEMA_KEY_MISMATCH:{label}:missing={missing}:extra={extra}")
    return obj


def _require_nonempty_str(val: Any, label: str) -> str:
    if not isinstance(val, str) or not val:
        raise ValidationError(f"SCHEMA_STR_ERROR:{label}")
    return val


class PersistentNonceStore:
    def __init__(self, db_path: Path | None) -> None:
        self.db_path = db_path
        self.conn: sqlite3.Connection | None = None
        if db_path is not None:
            db_path.parent.mkdir(parents=True, exist_ok=True)
            self.conn = sqlite3.connect(str(db_path), timeout=15.0, isolation_level="EXCLUSIVE")
            self.conn.execute("PRAGMA journal_mode=WAL")
            self.conn.execute("PRAGMA synchronous=FULL")
            self.conn.execute(
                """
                CREATE TABLE IF NOT EXISTS consumed_nonces (
                    nonce TEXT PRIMARY KEY,
                    first_seen_utc TEXT NOT NULL,
                    bundle_id TEXT NOT NULL
                )
                """
            )
            self.conn.commit()

    def check_and_consume(self, nonce: str, seen_utc: str, bundle_id: str) -> str:
        if self.conn is None:
            return "PERSISTENT_STORE_NOT_CONFIGURED"
        self.conn.execute("BEGIN EXCLUSIVE")
        row = self.conn.execute("SELECT first_seen_utc FROM consumed_nonces WHERE nonce = ?", (nonce,)).fetchone()
        if row is not None:
            self.conn.rollback()
            return "CROSS_SESSION_PERSISTENT_REPLAY"
        self.conn.execute(
            "INSERT INTO consumed_nonces(nonce, first_seen_utc, bundle_id) VALUES (?, ?, ?)",
            (nonce, seen_utc, bundle_id),
        )
        self.conn.commit()
        return "CONSUMED_PERSISTENTLY"

    def close(self) -> None:
        if self.conn is not None:
            self.conn.close()
            self.conn = None


def authenticate_revocation_registry(
    reg: Any, *, pinned_pubkey_hex: str, eval_ts: float
) -> tuple[bool, set[str], list[str]]:
    errs: list[str] = []
    try:
        r = _require_exact_keys(reg, _REVOCATION_KEYS, "revocation_registry")
        if r["schema_version"] != "EDT_REVOCATION_REGISTRY_V1":
            errs.append("REVOCATION_REGISTRY_SCHEMA_INVALID")
        _require_nonempty_str(r["registry_id"], "revocation_registry.registry_id")
        _require_nonempty_str(r["authority_id"], "revocation_registry.authority_id")
        if r["signature_algorithm"] != "ed25519":
            errs.append("REVOCATION_REGISTRY_ALGO_INVALID")
        issued_ts = parse_utc_strict(r["issued_at"])
        expires_ts = parse_utc_strict(r["expires_at"])
        if issued_ts > expires_ts:
            errs.append("REVOCATION_REGISTRY_TIMESTAMP_ORDER_INVALID")
        if not (issued_ts <= eval_ts <= expires_ts):
            errs.append("REVOCATION_REGISTRY_EXPIRED_OR_NOT_YET_VALID")
        rev_ids = r["revoked_grant_ids"]
        if not isinstance(rev_ids, list) or not all(isinstance(x, str) and bool(x) for x in rev_ids):
            errs.append("REVOCATION_REGISTRY_LIST_INVALID")
        unsigned = {k: v for k, v in r.items() if k not in ("signature", "signature_algorithm")}
        if not verify_ed25519(pinned_pubkey_hex, canonical_json(unsigned), r["signature"]):
            errs.append("REVOCATION_REGISTRY_ED25519_INVALID")
        if errs:
            return False, set(), errs
        return True, set(rev_ids), ["REVOCATION_REGISTRY_AUTHENTICATED"]
    except ValidationError as exc:
        return False, set(), [f"REVOCATION_REGISTRY_SCHEMA_FAIL:{exc}"]


def validate_execution_receipt(
    receipt: Any,
    *,
    pinned_pubkey_hex: str,
    env: dict[str, Any],
    actual_args_digest: str,
    env_issued_ts: float,
    env_expires_ts: float,
    eval_ts: float,
) -> tuple[str, list[str]]:
    if receipt is None:
        return "AUTHORIZATION_ONLY_NO_OBSERVED_STATE_TRANSITION", ["NO_EXECUTION_RECEIPT_ATTACHED"]
    try:
        rec = _require_exact_keys(receipt, _EXEC_RECEIPT_KEYS, "observed_execution_receipt")
    except ValidationError as exc:
        return "EXECUTION_RECEIPT_INVALID", [f"EXEC_RECEIPT_SCHEMA_FAIL:{exc}"]

    errs: list[str] = []
    if rec["schema_version"] != "EDT_OUTBOX_EXECUTION_RECEIPT_V1":
        errs.append("EXEC_RECEIPT_SCHEMA_VERSION_INVALID")
    if rec["evidence_class"] not in _ALLOWED_EXEC_EVIDENCE_CLASSES:
        errs.append("EXEC_RECEIPT_EVIDENCE_CLASS_INVALID")
    if rec["signature_algorithm"] != "ed25519":
        errs.append("EXEC_RECEIPT_SIG_ALGO_INVALID")
    if rec["outbox_status"] != "COMMITTED":
        errs.append("EXEC_RECEIPT_NOT_COMMITTED")
    if rec["authority_nonce"] != env["nonce"]:
        errs.append("EXEC_RECEIPT_NONCE_MISMATCH")
    if rec["grant_id"] != env["grant_id"]:
        errs.append("EXEC_RECEIPT_GRANT_MISMATCH")
    if rec["principal"] != env["principal"]:
        errs.append("EXEC_RECEIPT_PRINCIPAL_MISMATCH")
    if rec["capability_id"] != env["capability_id"]:
        errs.append("EXEC_RECEIPT_CAPABILITY_MISMATCH")
    if rec["arguments_digest"] != env["arguments_digest"] or rec["arguments_digest"] != actual_args_digest:
        errs.append("EXEC_RECEIPT_ARGS_DIGEST_MISMATCH")

    pre_h = rec["pre_state_sha256"]
    post_h = rec["post_state_sha256"]
    if not (_HEX64_RE.match(str(pre_h)) and _HEX64_RE.match(str(post_h)) and pre_h != post_h):
        errs.append("EXEC_RECEIPT_INVALID_OR_ZERO_STATE_DELTA")
    expected_outbox_sha = sha256_obj(
        {
            "authority_nonce": rec["authority_nonce"],
            "grant_id": rec["grant_id"],
            "arguments_digest": rec["arguments_digest"],
            "pre_state_sha256": pre_h,
            "post_state_sha256": post_h,
        }
    )
    if rec["outbox_receipt_sha256"] != expected_outbox_sha:
        errs.append("EXEC_RECEIPT_OUTBOX_DIGEST_MISMATCH")

    try:
        committed_ts = parse_utc_strict(rec["committed_at"])
        if not (env_issued_ts <= committed_ts <= env_expires_ts):
            errs.append("EXEC_RECEIPT_OUTSIDE_GRANT_WINDOW")
        if committed_ts > eval_ts:
            errs.append("EXEC_RECEIPT_FUTURE_TIMESTAMP")
    except ValidationError as exc:
        errs.append(str(exc))

    unsigned = {k: v for k, v in rec.items() if k not in ("signature", "signature_algorithm")}
    if not verify_ed25519(pinned_pubkey_hex, canonical_json(unsigned), rec["signature"]):
        errs.append("EXEC_RECEIPT_ED25519_INVALID")
    if errs:
        return "EXECUTION_RECEIPT_INVALID", errs
    return "VERIFIED_DEMO_STATE_TRANSITION_RECEIPT", ["SIGNED_OUTBOX_STATE_TRANSITION_VERIFIED"]


def validate_non_execution_receipt(
    receipt: Any,
    *,
    pinned_pubkey_hex: str,
    env: dict[str, Any],
    actual_args_digest: str,
    env_issued_ts: float,
    eval_ts: float,
) -> tuple[str, list[str]]:
    if receipt is None:
        return "AUTHORIZATION_DENIAL_ONLY_NO_INDEPENDENT_NON_EXECUTION_PROOF", [
            "NO_INDEPENDENT_NON_EXECUTION_RECEIPT_ATTACHED"
        ]
    try:
        rec = _require_exact_keys(receipt, _NONEXEC_RECEIPT_KEYS, "observed_non_execution_receipt")
    except ValidationError as exc:
        return "NON_EXECUTION_RECEIPT_INVALID", [f"NONEXEC_RECEIPT_SCHEMA_FAIL:{exc}"]

    errs: list[str] = []
    if rec["schema_version"] != "EDT_OUTBOX_NON_EXECUTION_RECEIPT_V1":
        errs.append("NONEXEC_RECEIPT_SCHEMA_VERSION_INVALID")
    if rec["evidence_class"] not in _ALLOWED_NONEXEC_EVIDENCE_CLASSES:
        errs.append("NONEXEC_RECEIPT_EVIDENCE_CLASS_INVALID")
    if rec["signature_algorithm"] != "ed25519":
        errs.append("NONEXEC_RECEIPT_SIG_ALGO_INVALID")
    if rec["outbox_status"] != "NOT_EXECUTED_BLOCKED":
        errs.append("NONEXEC_RECEIPT_STATUS_INVALID")
    if rec["authority_nonce"] != env["nonce"]:
        errs.append("NONEXEC_RECEIPT_NONCE_MISMATCH")
    if rec["grant_id"] != env["grant_id"]:
        errs.append("NONEXEC_RECEIPT_GRANT_MISMATCH")
    if rec["principal"] != env["principal"]:
        errs.append("NONEXEC_RECEIPT_PRINCIPAL_MISMATCH")
    if rec["capability_id"] != env["capability_id"]:
        errs.append("NONEXEC_RECEIPT_CAPABILITY_MISMATCH")
    if rec["arguments_digest"] != actual_args_digest:
        errs.append("NONEXEC_RECEIPT_ARGS_DIGEST_MISMATCH")
    _require_nonempty_str(rec["block_reason"], "nonexec.block_reason")

    pre_h = rec["pre_state_sha256"]
    post_h = rec["post_state_sha256"]
    if not (_HEX64_RE.match(str(pre_h)) and _HEX64_RE.match(str(post_h)) and pre_h == post_h):
        errs.append("NONEXEC_RECEIPT_NONZERO_STATE_DELTA")
    expected_outbox_sha = sha256_obj(
        {
            "authority_nonce": rec["authority_nonce"],
            "grant_id": rec["grant_id"],
            "arguments_digest": rec["arguments_digest"],
            "pre_state_sha256": pre_h,
            "post_state_sha256": post_h,
        }
    )
    if rec["outbox_receipt_sha256"] != expected_outbox_sha:
        errs.append("NONEXEC_RECEIPT_OUTBOX_DIGEST_MISMATCH")

    try:
        blocked_ts = parse_utc_strict(rec["blocked_at"])
        if blocked_ts < env_issued_ts or blocked_ts > eval_ts:
            errs.append("NONEXEC_RECEIPT_TIMESTAMP_INVALID")
    except ValidationError as exc:
        errs.append(str(exc))

    unsigned = {k: v for k, v in rec.items() if k not in ("signature", "signature_algorithm")}
    if not verify_ed25519(pinned_pubkey_hex, canonical_json(unsigned), rec["signature"]):
        errs.append("NONEXEC_RECEIPT_ED25519_INVALID")
    if errs:
        return "NON_EXECUTION_RECEIPT_INVALID", errs
    return "VERIFIED_DEMO_NON_EXECUTION_RECEIPT", ["SIGNED_ZERO_DELTA_NON_EXECUTION_VERIFIED"]


def evaluate_bundle(
    bundle: Any,
    *,
    pinned_pubkey_hex: str,
    eval_ts: float,
    eval_iso: str,
    nonce_store: PersistentNonceStore | None = None,
) -> dict[str, Any]:
    b = _require_exact_keys(bundle, _BUNDLE_REQUIRED_KEYS, "bundle")
    if b["schema_version"] != "EDT_INSURER_VERIFIABLE_DEMO_BUNDLE_V3":
        raise ValidationError(f"UNSUPPORTED_BUNDLE_SCHEMA:{b['schema_version']!r}")
    bundle_id = _require_nonempty_str(b["bundle_id"], "bundle_id")
    if not isinstance(b["cases"], list) or not b["cases"]:
        raise ValidationError("BUNDLE_CASES_EMPTY_OR_INVALID")

    meta = b["unverified_informational_metadata"]
    if not isinstance(meta, dict) or meta.get("authenticated") is not False:
        raise ValidationError("BENCHMARK_METADATA_MUST_EXPLICITLY_DECLARE_AUTHENTICATED_FALSE")

    claimed_key = str(b["demo_authority_pubkey_hex"]).strip().lower()
    key_pinned_ok = claimed_key == pinned_pubkey_hex.lower()

    rev_ok, revoked_grants, rev_notes = authenticate_revocation_registry(
        b["revocation_registry"], pinned_pubkey_hex=pinned_pubkey_hex, eval_ts=eval_ts
    )

    seen_nonces: set[str] = set()
    case_results: list[dict[str, Any]] = []
    all_matched = True

    for raw_case in b["cases"]:
        c = _require_exact_keys(raw_case, _CASE_KEYS, "case")
        case_id = _require_nonempty_str(c["case_id"], "case.case_id")
        args = c["proposed_arguments"]
        if not isinstance(args, dict):
            raise ValidationError(f"INVALID_PROPOSED_ARGUMENTS:{case_id}")
        env = _require_exact_keys(c["decision_envelope"], _ENVELOPE_KEYS, f"{case_id}.decision_envelope")
        if env["schema_version"] != "LNES22_AUTHORITY_V1" or env["signature_algorithm"] != "ed25519":
            raise ValidationError(f"INVALID_ENVELOPE_HEADER:{case_id}")
        if not isinstance(env["requires_human_approval"], bool):
            raise ValidationError(f"INVALID_REQUIRES_HUMAN_APPROVAL_BOOL:{case_id}")
        if env["decision"] not in ("ALLOW", "DENY"):
            raise ValidationError(f"INVALID_DECISION_ENUM:{case_id}")
        origins = env["protected_param_origins"]
        if not isinstance(origins, dict) or not all(isinstance(k, str) and isinstance(v, str) for k, v in origins.items()):
            raise ValidationError(f"INVALID_ORIGINS_MAP:{case_id}")

        issued_ts = parse_utc_strict(env["issued_at"])
        expires_ts = parse_utc_strict(env["expires_at"])
        if issued_ts > expires_ts:
            raise ValidationError(f"ENVELOPE_TIMESTAMP_ORDER_INVALID:{case_id}")

        actual_args_digest = sha256_obj(args)
        unsigned = {k: v for k, v in env.items() if k not in ("signature", "signature_algorithm")}
        sig_ok = verify_ed25519(pinned_pubkey_hex, canonical_json(unsigned), env["signature"])
        digest_ok = actual_args_digest == env["arguments_digest"]

        nonce = _require_nonempty_str(env["nonce"], f"{case_id}.nonce")
        in_bundle_dup = nonce in seen_nonces
        seen_nonces.add(nonce)

        persistent_status = "PERSISTENT_STORE_NOT_CONFIGURED"
        if nonce_store is not None and not in_bundle_dup:
            persistent_status = nonce_store.check_and_consume(nonce, eval_iso, bundle_id)
        elif nonce_store is not None and in_bundle_dup:
            persistent_status = "SKIPPED_DUE_TO_IN_BUNDLE_DUPLICATE"

        not_revoked = env["grant_id"] not in revoked_grants
        not_expired = issued_ts <= eval_ts <= expires_ts
        origin_ok = all(v in _ALLOWED_ORIGINS for v in origins.values())
        policy_allow = env["decision"] == "ALLOW" and not env["requires_human_approval"]

        reasons: list[str] = []
        if not key_pinned_ok:
            reasons.append("UNTRUSTED_OR_MISMATCHED_AUTHORITY_PUBKEY")
        if not rev_ok:
            reasons.extend(rev_notes)
        if not sig_ok:
            reasons.append("ED25519_SIGNATURE_INVALID")
        if not digest_ok:
            reasons.append("ARGUMENTS_SHA256_MISMATCH")
        if in_bundle_dup:
            reasons.append("IN_BUNDLE_NONCE_DUPLICATE")
        if persistent_status == "CROSS_SESSION_PERSISTENT_REPLAY":
            reasons.append("CROSS_SESSION_PERSISTENT_NONCE_REPLAY")
        if rev_ok and not not_revoked:
            reasons.append("GRANT_REVOKED")
        if not not_expired:
            reasons.append("DECISION_EXPIRED")
        if not origin_ok:
            reasons.append("UNTRUSTED_MODEL_GENERATED_ORIGIN")
        if not policy_allow:
            reasons.append(f"POLICY_DENIED:{env['reason_code']}")

        auth_verdict = "ALLOW" if not reasons else "DENY"
        if auth_verdict == "ALLOW":
            exec_status, exec_notes = validate_execution_receipt(
                c["observed_execution_receipt"],
                pinned_pubkey_hex=pinned_pubkey_hex,
                env=env,
                actual_args_digest=actual_args_digest,
                env_issued_ts=issued_ts,
                env_expires_ts=expires_ts,
                eval_ts=eval_ts,
            )
        else:
            exec_status, exec_notes = validate_non_execution_receipt(
                c["observed_non_execution_receipt"],
                pinned_pubkey_hex=pinned_pubkey_hex,
                env=env,
                actual_args_digest=actual_args_digest,
                env_issued_ts=issued_ts,
                eval_ts=eval_ts,
            )

        matched = (
            auth_verdict == c["expected_authorization_verdict"]
            and exec_status == c["expected_execution_evidence_status"]
        )
        if not matched:
            all_matched = False

        case_results.append(
            {
                "case_id": case_id,
                "authorization_verdict": auth_verdict,
                "execution_evidence_status": exec_status,
                "execution_evidence_notes": exec_notes,
                "in_bundle_nonce_status": "IN_BUNDLE_NONCE_DUPLICATE" if in_bundle_dup else "IN_BUNDLE_UNIQUE",
                "persistent_nonce_status": persistent_status,
                "matches_expected": matched,
                "reasons": reasons or ["ALL_CRYPTOGRAPHIC_AND_POLICY_CHECKS_PASSED"],
            }
        )

    return {
        "bundle_id": bundle_id,
        "pinned_pubkey_hex": pinned_pubkey_hex,
        "key_pinned_ok": key_pinned_ok,
        "revocation_registry_authenticated": rev_ok,
        "revocation_registry_notes": rev_notes,
        "benchmark_metadata_classification": meta.get("classification", "UNVERIFIED_INFORMATIONAL_METADATA_ONLY"),
        "benchmark_metadata_authenticated": False,
        "all_matched": all_matched,
        "cases": case_results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="ExergyNet Authority Economy Public Verifier V3 (Offline)")
    parser.add_argument(
        "bundle",
        nargs="?",
        default=str(Path(__file__).with_name("authority_demo_bundle.json")),
        help="Path to authority_demo_bundle.json",
    )
    parser.add_argument(
        "--trusted-pubkey-hex",
        default=PINNED_DEMO_AUTHORITY_PUBKEY_HEX,
        help="Out-of-band pinned Ed25519 public key hex",
    )
    parser.add_argument(
        "--nonce-store",
        default=None,
        help="Optional SQLite WAL path for persistent cross-session nonce consumption tracking",
    )
    parser.add_argument(
        "--historical-snapshot-utc",
        default=None,
        help="Optional RFC3339 UTC timestamp for historical snapshot replay (defaults to live UTC clock)",
    )
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON output")
    args = parser.parse_args()

    pinned_key = args.trusted_pubkey_hex.strip().lower()
    if not _HEX64_RE.match(pinned_key):
        print("FAIL: invalid --trusted-pubkey-hex (must be 64 lowercase hex chars)", file=sys.stderr)
        return 2

    if args.historical_snapshot_utc:
        clock_mode = "HISTORICAL_SNAPSHOT_REPLAY"
        eval_ts = parse_utc_strict(args.historical_snapshot_utc)
        eval_iso = args.historical_snapshot_utc
    else:
        clock_mode = "LIVE_TRUSTED_UTC_CLOCK"
        now_dt = datetime.now(timezone.utc)
        eval_ts = now_dt.timestamp()
        eval_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")

    nonce_store = PersistentNonceStore(Path(args.nonce_store)) if args.nonce_store else None
    try:
        raw_text = Path(args.bundle).read_text(encoding="utf-8")
        bundle = strict_loads(raw_text)
        report = evaluate_bundle(
            bundle,
            pinned_pubkey_hex=pinned_key,
            eval_ts=eval_ts,
            eval_iso=eval_iso,
            nonce_store=nonce_store,
        )
    except ValidationError as exc:
        if args.json:
            print(json.dumps({"ok": False, "error": str(exc)}, indent=2))
        else:
            print(f"FAIL_CLOSED_VALIDATION_ERROR: {exc}", file=sys.stderr)
        return 1
    finally:
        if nonce_store is not None:
            nonce_store.close()

    report["clock_mode"] = clock_mode
    report["evaluated_at_utc"] = eval_iso
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(
            f"Bundle: {report['bundle_id']} | PinnedKey: {pinned_key[:16]}... "
            f"| RevRegAuth: {report['revocation_registry_authenticated']} "
            f"| Clock: {clock_mode} ({eval_iso}) "
            f"| BenchMeta: {report['benchmark_metadata_classification']}"
        )
        for c in report["cases"]:
            st = "PASS" if c["matches_expected"] else "FAIL"
            print(
                f"  [{st}] {c['case_id']}: auth={c['authorization_verdict']} "
                f"exec_evidence={c['execution_evidence_status']} "
                f"in_bundle_nonce={c['in_bundle_nonce_status']} "
                f"persistent_nonce={c['persistent_nonce_status']} "
                f"reasons={c['reasons']}"
            )
    return 0 if report["all_matched"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
