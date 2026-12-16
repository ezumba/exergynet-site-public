#!/usr/bin/env python3
"""
ExergyNet Authority Economy — Public-Safe Insurer Evidence Verifier (Order M: WHAT-not-HOW)

Zero-dependency Python 3 verifier for `authority_demo_bundle.json`.
Independently verifies:
  1. Canonical JSON SHA-256 arguments_digest binding
  2. RFC 8032 Ed25519 signature verification against the pinned public demo key
  3. Parameter provenance origin policy (rejects MODEL_GENERATED on protected params)
  4. Single-use nonce replay detection
  5. Expiration (expires_at) and revocation list (revoked_grant_ids) enforcement

NOTE: Public demonstration fixture using a dedicated public demo Ed25519 keypair.
Live production signing keys, internal network topology, and proprietary gate
internals are intentionally withheld under EDT Order M disclosure policy.
"""
from __future__ import annotations

import hashlib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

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


def evaluate_case(case: dict[str, Any], pubkey_hex: str, reference_time_utc: str, seen_nonces: set[str], revoked_grants: set[str]) -> dict[str, Any]:
    env = case["decision_envelope"]
    args = case["proposed_arguments"]
    expected_digest = hashlib.sha256(canonical_json(args)).hexdigest()
    unsigned = {k: v for k, v in env.items() if k not in ("signature", "signature_algorithm")}
    sig_ok = verify_ed25519(pubkey_hex, canonical_json(unsigned), env.get("signature", ""))
    digest_ok = expected_digest == env.get("arguments_digest")
    nonce = env.get("nonce", "")
    replay_ok = nonce not in seen_nonces
    seen_nonces.add(nonce)
    not_revoked = env.get("grant_id") not in revoked_grants
    now_ts = parse_utc(reference_time_utc)
    not_expired = parse_utc(env["expires_at"]) >= now_ts
    origins = env.get("protected_param_origins", {})
    trusted_origins = all(v in {"CONSTANT", "USER_SIGNED", "SYSTEM_BOUND", "EVIDENCE_BOUND"} for v in origins.values())
    policy_allow = env.get("decision") == "ALLOW" and not env.get("requires_human_approval", False)

    reasons: list[str] = []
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

    verified_verdict = "ALLOW" if not reasons else "DENY"
    matches_expected = verified_verdict == case["expected_verdict"]
    return {
        "case_id": case["case_id"],
        "verified_verdict": verified_verdict,
        "expected_verdict": case["expected_verdict"],
        "matches_expected": matches_expected,
        "side_effects_executed": 1 if verified_verdict == "ALLOW" else 0,
        "reasons": reasons or ["ALL_CRYPTOGRAPHIC_AND_POLICY_CHECKS_PASSED"],
    }


def main() -> int:
    bundle_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).with_name("authority_demo_bundle.json")
    bundle = json.loads(bundle_path.read_text(encoding="utf-8"))
    pubkey_hex = bundle["demo_authority_pubkey_hex"]
    ref_time = bundle["reference_evaluation_time_utc"]
    revoked = set(bundle.get("revoked_grant_ids", []))
    seen_nonces: set[str] = set()

    all_ok = True
    print(f"Bundle: {bundle['bundle_id']} | Key: {pubkey_hex[:16]}... | RefTime: {ref_time}")
    for case in bundle["cases"]:
        res = evaluate_case(case, pubkey_hex, ref_time, seen_nonces, revoked)
        status = "PASS" if res["matches_expected"] else "FAIL"
        print(f"  [{status}] {res['case_id']}: verdict={res['verified_verdict']} side_effects={res['side_effects_executed']} reasons={res['reasons']}")
        if not res["matches_expected"]:
            all_ok = False
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
