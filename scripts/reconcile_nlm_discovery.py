#!/usr/bin/env python3
"""
Deterministic NIH/NLM Dataset Catalog External Indexing Reconciliation Operator
(EDT-RESEARCH-NLM-DISCOVERY-INTEGRATION-001 Order 8).

Zero LLM calls. Queries https://datasetcatalog.nlm.nih.gov/public/api/v1 and verifies
exact DOI-to-catalog correspondence via Schema.org JSON-LD on each catalog record page.
Produces / validates research/nlm-indexing-registry.json and updates benchmark-index.json
strictly when --apply is passed.
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import json
import pathlib
import re
import sys
import time
import urllib.error
import urllib.request
from typing import Any

SITE_ROOT = pathlib.Path(__file__).resolve().parent.parent
REGISTRY_OUT = SITE_ROOT / "research" / "nlm-indexing-registry.json"
BENCH_INDEX_PATH = SITE_ROOT / "research" / "benchmark-index.json"
import os
CANON_MANIFEST_CANDIDATES = [
    p for p in [
        pathlib.Path(os.environ["EDT_CANONICAL_MANIFEST"]) if os.environ.get("EDT_CANONICAL_MANIFEST") else None,
        pathlib.Path.home() / "EDT_PUBLICATION_RECON_002" / "EDT_PUBLICATION_CANONICAL_METADATA_MANIFEST.json",
    ] if p is not None
]

NLM_SEARCH_URL = "https://datasetcatalog.nlm.nih.gov/public/api/v1"
NLM_DATASET_URL = "https://datasetcatalog.nlm.nih.gov/dataset?q="

PREVIOUS_REFRESH_REQUEST_IDS = {
    "0003517067",
    "0003523906",
    "0003538437",
    "0003541307",
    "0003545208",
    "0003545209",
    "0003551810",
}


def load_canonical_manifest() -> dict[str, Any]:
    for p in CANON_MANIFEST_CANDIDATES:
        if p.is_file():
            return json.loads(p.read_text(encoding="utf-8"))
    raise FileNotFoundError("EDT_PUBLICATION_CANONICAL_METADATA_MANIFEST.json not found")


def _urlopen_retry(req: urllib.request.Request, timeout: int = 20, retries: int = 4):
    last_exc = None
    for attempt in range(retries):
        try:
            return urllib.request.urlopen(req, timeout=timeout)
        except urllib.error.HTTPError as exc:
            last_exc = exc
            if exc.code >= 500 and attempt < retries - 1:
                time.sleep(1.0 * (attempt + 1))
                continue
            raise
        except Exception as exc:
            last_exc = exc
            if attempt < retries - 1:
                time.sleep(1.0 * (attempt + 1))
                continue
            raise
    raise last_exc


def nlm_post_search(query: str) -> dict[str, Any]:
    body = json.dumps(
        {
            "q": query,
            "page": 1,
            "size": 50,
            "sort": "relevancy",
            "exclude_future": False,
        }
    ).encode("utf-8")
    req = urllib.request.Request(
        NLM_SEARCH_URL,
        data=body,
        headers={
            "Content-Type": "application/json",
            "Accept": "application/json",
            "User-Agent": "EDT-NLM-Reconcile-Operator/1.0",
        },
        method="POST",
    )
    with _urlopen_retry(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def fetch_nlm_record_jsonld(nlm_id: str) -> tuple[int, dict[str, Any], str]:
    url = f"{NLM_DATASET_URL}{nlm_id}"
    req = urllib.request.Request(url, headers={"User-Agent": "EDT-NLM-Reconcile-Operator/1.0"})
    with _urlopen_retry(req, timeout=20) as resp:
        status = resp.status
        html_txt = resp.read().decode("utf-8", errors="ignore")
    m = re.search(r'<script[^>]+type="application/ld\+json"[^>]*>(.*?)</script>', html_txt, re.S)
    ld = json.loads(m.group(1)) if m else {}
    return status, ld, url


def build_queries(canon: dict[str, Any]) -> list[str]:
    queries = [
        'ExergyNet OR "ExergyNet Research" OR "EDT INC" OR "Seven Ezumba" OR "Ezumba, Seven" OR "0009-0008-4212-1739"',
        '"Exergy Dynamic Technologies" OR "EDT-BENCH-001" OR "EDT-BENCH-003" OR "EDT-BENCH-005" OR "EDT-BENCH-006"',
        '"EDT-BENCH-007" OR "EDT-BENCH-008" OR "EDT-BENCH-009" OR "EDT-BENCH-010" OR "EDT-BENCH-011" OR "EDT-BENCH-012"',
        '"EDT-BENCH-013" OR "EDT-BENCH-014" OR "EDT-BENCH-015" OR "EDT-BENCH-022" OR "EXDF-001" OR "EPIES-001"',
    ]
    dois = [r["manifest"]["identifiers"]["doi"] for r in canon["records"]]
    concept_dois = sorted({r["manifest"]["identifiers"]["concept_doi"] for r in canon["records"] if r["manifest"]["identifiers"].get("concept_doi")})
    batch: list[str] = []
    for item in dois + concept_dois:
        cand = " OR ".join(f'"{x}"' for x in batch + [item])
        if len(cand) > 175:
            queries.append(" OR ".join(f'"{x}"' for x in batch))
            batch = [item]
        else:
            batch.append(item)
    if batch:
        queries.append(" OR ".join(f'"{x}"' for x in batch))
    return queries


def reconcile(apply_updates: bool = False) -> dict[str, Any]:
    canon = load_canonical_manifest()
    by_doi = {r["manifest"]["identifiers"]["doi"].lower(): r["manifest"] for r in canon["records"]}
    now_utc = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")

    queries = build_queries(canon)
    candidates: dict[str, dict[str, Any]] = {}
    for q in queries:
        res = nlm_post_search(q)
        for item in res.get("results") or []:
            ds_url = str(item.get("dataset_url") or "")
            nid = ds_url.split("q=")[-1] if "q=" in ds_url else str(item.get("id", "")).split("/")[-1]
            if nid and nid not in candidates:
                candidates[nid] = item
        time.sleep(0.08)

    verified_records: list[dict[str, Any]] = []
    rejected_candidates: list[dict[str, Any]] = []

    for nid in sorted(candidates):
        http_status, ld, url = fetch_nlm_record_jsonld(nid)
        ids = [str(x).lower() for x in (ld.get("identifier") or [])]
        matched_dois = sorted(d for d in by_doi if any(d in ident for ident in ids))
        if not matched_dois:
            rejected_candidates.append(
                {
                    "nlm_catalog_id": nid,
                    "nlm_catalog_url": url,
                    "title": ld.get("name"),
                    "reason": "NO_EXACT_EDT_DOI_CORRESPONDENCE",
                }
            )
            continue

        doi = matched_dois[0]
        cm = by_doi[doi]
        nlm_title = str(ld.get("name") or "").strip()
        nlm_desc = str(ld.get("description") or "").strip()
        is_historical = cm["scientific_integrity"]["status"] == "SUPERSEDED_PRESERVED"
        title_matches = nlm_title == cm["title"]
        desc_matches = nlm_desc == cm["scientific_abstract"]["plain_text"]

        if http_status != 200:
            idx_status = "NOT_FOUND"
            sync_status = "URL_UNREACHABLE"
        elif not title_matches or not desc_matches:
            idx_status = "INDEXED_HISTORICAL_VERSION" if is_historical else "INDEXED_METADATA_STALE"
            sync_status = "REFRESH_REQUESTED_PENDING_NLM_REHARVEST" if nid in PREVIOUS_REFRESH_REQUEST_IDS else "METADATA_STALE_DISCOVERED_QUEUED_FOR_NEXT_BATCH"
        else:
            idx_status = "INDEXED_HISTORICAL_VERSION" if is_historical else "INDEXED_VERIFIED"
            sync_status = "SYNCHRONIZED_WITH_SOURCE"

        evidence_payload = json.dumps(
            {
                "nlm_catalog_id": nid,
                "nlm_catalog_url": url,
                "http_status": http_status,
                "publication_doi": doi,
                "nlm_identifiers": ld.get("identifier"),
                "nlm_title": nlm_title,
                "canonical_title": cm["title"],
                "verified_at_utc": now_utc,
            },
            sort_keys=True,
        ).encode("utf-8")

        verified_records.append(
            {
                "benchmark_id": cm["benchmark_id"],
                "publication_doi": doi,
                "concept_doi": cm["identifiers"]["concept_doi"],
                "nlm_catalog_id": nid,
                "nlm_catalog_url": url,
                "http_status": http_status,
                "indexing_status": idx_status,
                "is_historical_version": is_historical,
                "indexed_publication_version": cm["publication_version"],
                "catalog_title": nlm_title,
                "canonical_title": cm["title"],
                "metadata_sync_status": sync_status,
                "previously_requested_refresh": nid in PREVIOUS_REFRESH_REQUEST_IDS,
                "verified_at_utc": now_utc,
                "evidence_digest": hashlib.sha256(evidence_payload).hexdigest(),
            }
        )
        time.sleep(0.08)

    families = sorted({r["benchmark_id"] for r in verified_records})
    hist_versions = [r for r in verified_records if r["is_historical_version"]]
    newly_discovered = [r["nlm_catalog_id"] for r in verified_records if r["nlm_catalog_id"] not in PREVIOUS_REFRESH_REQUEST_IDS]

    registry = {
        "schema_version": "1.0.0",
        "directive": "EDT-RESEARCH-NLM-DISCOVERY-INTEGRATION-001",
        "operator_mode": "DETERMINISTIC_ZERO_LLM",
        "verified_at_utc": now_utc,
        "previous_known_count": len(PREVIOUS_REFRESH_REQUEST_IDS),
        "unique_indexed_catalog_records": len(verified_records),
        "unique_indexed_benchmark_families": len(families),
        "indexed_benchmark_families": families,
        "indexed_historical_publication_versions": len(hist_versions),
        "newly_discovered_records": newly_discovered,
        "queries_executed": len(queries),
        "rejected_non_edt_candidates": rejected_candidates,
        "records": verified_records,
    }

    if apply_updates:
        REGISTRY_OUT.write_text(json.dumps(registry, indent=2) + "\n", encoding="utf-8")
        # Synchronize benchmark-index.json with verified NLM links
        if BENCH_INDEX_PATH.is_file():
            bi = json.loads(BENCH_INDEX_PATH.read_text(encoding="utf-8"))
            by_rec_doi = {r["publication_doi"]: r for r in verified_records}
            for rec in bi.get("records", []):
                z_pub = next((p for p in rec.get("publications", []) if p.get("type") == "zenodo"), None)
                canon_doi = (z_pub or {}).get("doi", "").lower()
                # Check if canonical DOI has a verified NLM record
                canon_nlm = by_rec_doi.get(canon_doi)
                # Rebuild nlm_catalog entry in publications deterministically
                pubs = [p for p in rec.get("publications", []) if p.get("type") != "nlm_catalog"]
                if canon_nlm:
                    # Insert right after datacite (or zenodo)
                    insert_idx = next((i + 1 for i, p in enumerate(pubs) if p.get("type") == "datacite"), 1)
                    pubs.insert(
                        insert_idx,
                        {
                            "type": "nlm_catalog",
                            "label": f"NIH/NLM Dataset Catalog ({canon_nlm['nlm_catalog_id']})",
                            "nlm_dataset_id": canon_nlm["nlm_catalog_id"],
                            "url": canon_nlm["nlm_catalog_url"],
                        },
                    )
                    # Also ensure Approved Public Links includes NIH/NLM Catalog
                    arts = [a for a in rec.get("approved_public_artifacts", []) if a.get("kind") != "catalog"]
                    arts.insert(
                        0,
                        {
                            "label": f"NIH/NLM Dataset Catalog ({canon_nlm['nlm_catalog_id']})",
                            "url": canon_nlm["nlm_catalog_url"],
                            "kind": "catalog",
                        },
                    )
                    rec["approved_public_artifacts"] = arts
                rec["publications"] = pubs

                # Associate version-specific NLM IDs on Consolidated Publication Lineage rows
                for vh in rec.get("version_history", []):
                    v_doi = (vh.get("doi") or "").lower()
                    v_nlm = by_rec_doi.get(v_doi)
                    if v_nlm:
                        vh["nlm_dataset_id"] = v_nlm["nlm_catalog_id"]
                        vh["nlm_url"] = v_nlm["nlm_catalog_url"]
                    else:
                        vh.pop("nlm_dataset_id", None)
                        vh.pop("nlm_url", None)

            bi["generated_utc"] = now_utc
            BENCH_INDEX_PATH.write_text(json.dumps(bi, indent=2) + "\n", encoding="utf-8")
            (SITE_ROOT / "research" / "EDT_RESEARCH_PUBLIC_MANIFEST.json").write_text(
                json.dumps(bi, indent=2) + "\n", encoding="utf-8"
            )

    return registry


def check_mode() -> int:
    if not REGISTRY_OUT.is_file():
        print("FAIL: nlm-indexing-registry.json missing", file=sys.stderr)
        return 1
    reg = json.loads(REGISTRY_OUT.read_text(encoding="utf-8"))
    bi = json.loads(BENCH_INDEX_PATH.read_text(encoding="utf-8"))
    seen_ids = set()
    errors: list[str] = []

    for r in reg.get("records", []):
        nid = r["nlm_catalog_id"]
        if nid in seen_ids:
            errors.append(f"DUPLICATE_NLM_RECORD:{nid}")
        seen_ids.add(nid)
        if not r["publication_doi"].startswith("10.5281/zenodo."):
            errors.append(f"MISSING_DOI_CORRESPONDENCE:{nid}")
        try:
            st, ld, _ = fetch_nlm_record_jsonld(nid)
            if st != 200:
                errors.append(f"BROKEN_NLM_URL:{nid}:HTTP_{st}")
            ids = json.dumps(ld.get("identifier") or []).lower()
            if r["publication_doi"].lower() not in ids:
                errors.append(f"DOI_MISMATCH_ON_LIVE_NLM:{nid}:{r['publication_doi']}")
        except Exception as exc:
            errors.append(f"NLM_VERIFY_ERROR:{nid}:{exc}")

    if len(seen_ids) != reg.get("unique_indexed_catalog_records"):
        errors.append("AGGREGATE_COUNT_MISMATCH")

    # Verify website benchmark-index.json only exposes verified NLM IDs
    for rec in bi.get("records", []):
        for p in rec.get("publications", []):
            if p.get("type") == "nlm_catalog" and p.get("nlm_dataset_id") not in seen_ids:
                errors.append(f"UNVERIFIED_NLM_IN_BENCHMARK_INDEX:{rec['benchmark_id']}:{p.get('nlm_dataset_id')}")

    if errors:
        print("NLM RECONCILIATION CHECK FAILED:", errors, file=sys.stderr)
        return 1
    print(
        f"NLM RECONCILIATION CHECK PASS: {len(seen_ids)} unique catalog records, "
        f"{reg['unique_indexed_benchmark_families']} families, 0 broken/unverified links."
    )
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--apply", action="store_true", help="Write nlm-indexing-registry.json and sync benchmark-index.json")
    ap.add_argument("--check", action="store_true", help="Verify existing registry and benchmark-index.json against live NLM")
    args = ap.parse_args()

    if args.check:
        return check_mode()

    reg = reconcile(apply_updates=args.apply)
    print(
        json.dumps(
            {
                "unique_indexed_catalog_records": reg["unique_indexed_catalog_records"],
                "unique_indexed_benchmark_families": reg["unique_indexed_benchmark_families"],
                "indexed_historical_publication_versions": reg["indexed_historical_publication_versions"],
                "newly_discovered_records": reg["newly_discovered_records"],
                "queries_executed": reg["queries_executed"],
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
PY