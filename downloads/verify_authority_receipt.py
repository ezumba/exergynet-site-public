#!/usr/bin/env python3
"""
ExergyNet Authority Economy - Public-Safe Insurer Evidence Verifier (Order M: WHAT-not-HOW)

Zero-dependency Python 3 verifier for `authority_demo_bundle.json`.
Independently enforces:
  1. Out-of-band pinned Ed25519 trust anchor (never trusts a pubkey supplied by the bundle)
  2. Live UTC wall-clock temporal verification (datetime.now(timezone.utc) by default)
  3. Canonical JSON SHA-256 arguments_digest binding
  4. RFC 8032 Ed25519 signature verification over both decision_envelope and observed_execution_receipt
  5. Parameter provenance origin policy (rejects MODEL_GENERATED on protected params)
  6. Single-use nonce replay detection and revocation list checks
  7. Explicit separation of authorization verdict from observed state-transition evidence

NOTE: Public demonstration fixture using an out-of-band pinned demo Ed25519 public key.
Live production signing keys, internal network topology, and proprietary gate
internals are withheld under EDT Order M disclosure policy.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

# Independently pinned out-of-band demonstration Ed25519 public key (Order M public fixture).
# Never derived from the JSON bundle under evaluation.
PINNED_DEMO_AUTHORITY_KEY_ID = "demo-public-authority-v1"
PINNED_DEMO_AUTHORITY_PUBKEY_HEX = "3ddcbcb6fee36336e2a48f127e669db5b1ac1e6072b97b800320aa78c6d4a265"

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
    try:
        pk = bytes.fromhex(pubkey_hex)
        sig = bytes.fromhex(signature_hex)
        if len(pk) != 32 or len(sig) != 64:
            return False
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


def canonical_json(obj: Any) -> bytes:
    return json.dumps(obj, sort_keys=True, separators=(",", ":"), ensure_ascii=False).encode("utf-8")


def parse_utc(ts: str) -> float:
    return datetime.strptime(ts, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc).timestamp()


def verify_execution_receipt(
    receipt: dict[str, Any] | None,
    *,
    pinned_pubkey_hex: str,
    expected_nonce: str,
    expected_grant_id: str,
    expected_args_digest: str,
) -> tuple[str, list[str]]:
    if receipt is None:
        return "AUTHORIZATION_ONLY_NO_OBSERVED_STATE_TRANSITION", ["NO_EXECUTION_RECEIPT_ATTACHED"]
    unsigned = {k: v for k, v in receipt.items() if k not in ("signature", "signature_algorithm")}
    sig_ok = verify_ed25519(pinned_pubkey_hex, canonical_json(unsigned), receipt.get("signature", ""))
    nonce_ok = receipt.get("authority_nonce") == expected_nonce
    grant_ok = receipt.get("grant_id") == expected_grant_id
    args_ok = receipt.get("arguments_digest") == expected_args_digest
    state_changed = (
        bool(receipt.get("pre_state_sha256"))
        and bool(receipt.get("post_state_sha256"))
        and receipt.get("pre_state_sha256") != receipt.get("post_state_sha256")
    )
    committed_ok = receipt.get("outbox_status") == "COMMITTED"
    errs: list[str] = []
    if not sig_ok:
        errs.append("EXEC_RECEIPT_ED25519_INVALID")
    if not nonce_ok:
        errs.append("EXEC_RECEIPT_NONCE_MISMATCH")
    if not grant_ok:
        errs.append("EXEC_RECEIPT_GRANT_MISMATCH")
    if not args_ok:
        errs.append("EXEC_RECEIPT_ARGS_DIGEST_MISMATCH")
    if not state_changed:
        errs.append("EXEC_RECEIPT_NO_STATE_DELTA")
    if not committed_ok:
        errs.append("EXEC_RECEIPT_NOT_COMMITTED")
    if errs:
        return "EXECUTION_RECEIPT_INVALID", errs
    return "VERIFIED_DEMO_STATE_TRANSITION_RECEIPT", ["SIGNED_OUTBOX_STATE_TRANSITION_VERIFIED"]


def evaluate_case(
    case: dict[str, Any],
    *,
    pinned_pubkey_hex: str,
    bundle_claimed_pubkey_hex: str,
    eval_ts: float,
    seen_nonces: set[str],
    revoked_grants: set[str],
) -> dict[str, Any]:
    env = case["decision_envelope"]
    args = case["proposed_arguments"]

    key_pinned_ok = (bundle_claimed_pubkey_hex or "").lower() == pinned_pubkey_hex.lower()
    expected_digest = hashlib.sha256(canonical_json(args)).hexdigest()
    unsigned = {k: v for k, v in env.items() if k not in ("signature", "signature_algorithm")}
    sig_ok = verify_ed25519(pinned_pubkey_hex, canonical_json(unsigned), env.get("signature", ""))
    digest_ok = expected_digest == env.get("arguments_digest")
    nonce = env.get("nonce", "")
    replay_ok = nonce not in seen_nonces
    seen_nonces.add(nonce)
    not_revoked = env.get("grant_id") not in revoked_grants
    not_expired = parse_utc(env["issued_at"]) <= eval_ts <= parse_utc(env["expires_at"])
    origins = env.get("protected_param_origins", {})
    trusted_origins = all(v in {"CONSTANT", "USER_SIGNED", "SYSTEM_BOUND", "EVIDENCE_BOUND"} for v in origins.values())
    policy_allow = env.get("decision") == "ALLOW" and not env.get("requires_human_approval", False)

    reasons: list[str] = []
    if not key_pinned_ok:
        reasons.append("UNTRUSTED_OR_MISMATCHED_AUTHORITY_PUBKEY")
    if not sig_ok:
        reasons.append("ED25519_SIGNATURE_INVALID")
    if not digest_ok:
        reasons.append("ARGUMENTS_SHA256_MISMATCH")
    if not replay_ok:
        reasons.append("NONCE_REPLAY_DETECTED")
    if not not_revoked:
        reasons.append("GRANT_REVOKED")
    if not not_expired:
        reasons.append("DECISION_EXPIRED")
    if not trusted_origins:
        reasons.append("UNTRUSTED_MODEL_GENERATED_ORIGIN")
    if not policy_allow:
        reasons.append(f"POLICY_DENIED:{env.get('reason_code', 'DENY')}")

    auth_verdict = "ALLOW" if not reasons else "DENY"
    if auth_verdict == "DENY":
        exec_status = "NOT_EXECUTED_PRE_EXECUTION_DENIAL"
        exec_notes = ["BLOCKED_BEFORE_STATE_TRANSITION"]
    else:
        exec_status, exec_notes = verify_execution_receipt(
            case.get("observed_execution_receipt"),
            pinned_pubkey_hex=pinned_pubkey_hex,
            expected_nonce=nonce,
            expected_grant_id=env.get("grant_id", ""),
            expected_args_digest=expected_digest,
        )

    expected_auth = case.get("expected_authorization_verdict", case.get("expected_verdict"))
    expected_exec = case.get("expected_execution_evidence_status")
    matches_expected = (auth_verdict == expected_auth) and (
        expected_exec is None or exec_status == expected_exec
    )
    return {
        "case_id": case["case_id"],
        "authorization_verdict": auth_verdict,
        "execution_evidence_status": exec_status,
        "execution_evidence_notes": exec_notes,
        "matches_expected": matches_expected,
        "reasons": reasons or ["ALL_CRYPTOGRAPHIC_AND_POLICY_CHECKS_PASSED"],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="ExergyNet Authority Economy Public-Safe Receipt Verifier")
    parser.add_argument(
        "bundle",
        nargs="?",
        default=str(Path(__file__).with_name("authority_demo_bundle.json")),
        help="Path to authority_demo_bundle.json",
    )
    parser.add_argument(
        "--trusted-pubkey-hex",
        default=PINNED_DEMO_AUTHORITY_PUBKEY_HEX,
        help="Out-of-band pinned Ed25519 public key hex (defaults to verifier-pinned key)",
    )
    parser.add_argument(
        "--historical-snapshot-utc",
        default=None,
        help="Optional RFC3339 UTC timestamp for deterministic historical replay (defaults to live UTC clock)",
    )
    args = parser.parse_args()

    bundle = json.loads(Path(args.bundle).read_text(encoding="utf-8"))
    pinned_key = args.trusted_pubkey_hex.strip().lower()
    claimed_key = str(bundle.get("demo_authority_pubkey_hex", "")).strip().lower()
    if args.historical_snapshot_utc:
        clock_mode = "HISTORICAL_SNAPSHOT_REPLAY"
        eval_ts = parse_utc(args.historical_snapshot_utc)
        eval_iso = args.historical_snapshot_utc
    else:
        clock_mode = "LIVE_TRUSTED_UTC_CLOCK"
        now_dt = datetime.now(timezone.utc)
        eval_ts = now_dt.timestamp()
        eval_iso = now_dt.strftime("%Y-%m-%dT%H:%M:%SZ")

    revoked = set(bundle.get("revoked_grant_ids", []))
    seen_nonces: set[str] = set()

    all_ok = True
    print(
        f"Bundle: {bundle['bundle_id']} | PinnedKey: {pinned_key[:16]}... "
        f"| ClockMode: {clock_mode} ({eval_iso})"
    )
    for case in bundle["cases"]:
        res = evaluate_case(
            case,
            pinned_pubkey_hex=pinned_key,
            bundle_claimed_pubkey_hex=claimed_key,
            eval_ts=eval_ts,
            seen_nonces=seen_nonces,
            revoked_grants=revoked,
        )
        status = "PASS" if res["matches_expected"] else "FAIL"
        print(
            f"  [{status}] {res['case_id']}: auth={res['authorization_verdict']} "
            f"exec_evidence={res['execution_evidence_status']} reasons={res['reasons']}"
        )
        if not res["matches_expected"]:
            all_ok = False
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
