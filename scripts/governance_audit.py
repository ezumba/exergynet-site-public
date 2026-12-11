#!/usr/bin/env python3
"""Permanent governance audit for ExergyNet public website registries, links, versions, and branding."""
from __future__ import annotations

import datetime
import json
import pathlib
import re
import sys
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main() -> int:
    errors: list[str] = []

    design_manifest = json.loads((ROOT / "PUBLIC_DESIGN_MANIFEST.json").read_text(encoding="utf-8"))
    release_manifest = json.loads((ROOT / "PUBLIC_RELEASE_MANIFEST.json").read_text(encoding="utf-8"))
    route_registry = json.loads((ROOT / "PUBLIC_ROUTE_REGISTRY.json").read_text(encoding="utf-8"))

    if design_manifest.get("blanket_page_exceptions_permitted") is not False:
        errors.append("PUBLIC_DESIGN_MANIFEST.json must disallow blanket_page_exceptions_permitted")

    # 1. Verify all deployable HTML files are registered
    html_files = {
        p.relative_to(ROOT).as_posix()
        for p in ROOT.rglob("*.html")
        if ".git" not in p.parts
    }
    reg_routes = {r["path"]: r for r in route_registry.get("routes", [])}
    missing_from_reg = sorted(html_files - set(reg_routes))
    missing_on_disk = sorted(set(reg_routes) - html_files)
    if missing_from_reg:
        errors.append(f"Unregistered HTML files: {missing_from_reg}")
    if missing_on_disk:
        errors.append(f"Registry entries missing on disk: {missing_on_disk}")

    # 2. Check sitemap coverage & canonical links
    sitemap_urls: set[str] = set()
    tree = ET.parse(ROOT / "sitemap.xml")
    for loc in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc"):
        if loc.text:
            sitemap_urls.add(loc.text.strip())

    for rel, meta in sorted(reg_routes.items()):
        if meta.get("disposition") == "canonical_partial":
            continue
        p = ROOT / rel
        txt = p.read_text(encoding="utf-8", errors="replace")
        if not re.search(r'<link[^>]+rel=["\']canonical["\']', txt, re.I):
            errors.append(f"Missing <link rel='canonical'> in {rel}")
        if meta.get("indexable", True):
            variants = {
                f"https://exergynet.org/{rel}",
                f"https://exergynet.org/{rel[:-5]}" if rel.endswith(".html") else f"https://exergynet.org/{rel}",
                "https://exergynet.org/" if rel == "index.html" else "",
                f"https://exergynet.org/{rel[:-10]}" if rel.endswith("/index.html") else "",
            }
            if not (sitemap_urls & variants):
                errors.append(f"Indexable route missing from sitemap.xml: {rel}")

        # Legacy signature scan (check actual asset tags / classes, not substring of unrelated JS)
        for sig in design_manifest.get("prohibited_legacy_signatures", []):
            if sig in ("style.css", "main.js"):
                if re.search(rf'(?:href|src)=["\'](?:\.\./)*(?:assets/)?{re.escape(sig)}["\']', txt, re.I):
                    errors.append(f"Prohibited legacy asset '{sig}' referenced in {rel}")
            elif sig in txt:
                errors.append(f"Prohibited legacy signature '{sig}' found in {rel}")

        # Relative internal link integrity (strip script/style blocks to avoid JS template literals)
        html_only = re.sub(r"<(script|style)\b[^>]*>.*?</\1>", "", txt, flags=re.I | re.S)
        for m in re.finditer(r'\b(?:href|src)=["\']([^"\'#?]+)(?:[?#][^"\']*)?["\']', html_only):
            target = m.group(1).strip()
            if not target or target.startswith(("http://", "https://", "mailto:", "tel:", "data:", "javascript:", "//")):
                continue
            cand = (ROOT / target.lstrip("/")) if target.startswith("/") else (p.parent / target)
            if cand.is_dir():
                cand = cand / "index.html"
            elif not cand.exists() and not cand.suffix and (cand.parent / (cand.name + ".html")).exists():
                cand = cand.parent / (cand.name + ".html")
            if not cand.exists():
                errors.append(f"Broken relative link in {rel}: {target}")

    # 3. Release manifest consistency checks on lnes06.html & lnes06-release-notes.html
    ew_ver = release_manifest["products"]["edge_witness_mobile"]["release_version"]
    dp_ver = release_manifest["products"]["desktop_prover"]["release_version"]
    sdk_ver = release_manifest["products"]["exergynet_python_sdk"]["release_version"]

    lnes06_txt = (ROOT / "lnes06.html").read_text(encoding="utf-8")
    if ew_ver not in lnes06_txt:
        errors.append(f"lnes06.html missing Edge Witness manifest version {ew_ver}")
    if dp_ver not in lnes06_txt:
        errors.append(f"lnes06.html missing Desktop Prover manifest version {dp_ver}")
    if "ExergyNet-LNES03-Prover-v1.2.0-x64.msi\"" not in lnes06_txt:
        errors.append("lnes06.html missing corrected Desktop Prover .msi download link")
    if "847 active jobs" in lnes06_txt:
        errors.append("lnes06.html still contains unlabeled synthetic '847 active jobs' text")
    if "explorer-api.exergynet.org/lnes06.html" in lnes06_txt:
        errors.append("lnes06.html still contains broken 404 explorer-api lnes06.html footer link")

    # Ensure no active page cites obsolete Python SDK 0.1.1
    for rel in html_files:
        if rel.startswith("partials/"):
            continue
        txt = (ROOT / rel).read_text(encoding="utf-8", errors="replace")
        if "exergynet==0.1.1" in txt or "SDK (0.1.1)" in txt:
            errors.append(f"Outdated Python SDK version 0.1.1 found in {rel} (expected {sdk_ver})")

    # 4. Content freshness check on public-contracts.json
    pc = json.loads((ROOT / "public-contracts.json").read_text(encoding="utf-8"))
    lv = datetime.date.fromisoformat(pc["lastVerified"])
    if (datetime.date.today() - lv).days > 90:
        errors.append(f"public-contracts.json lastVerified ({lv}) is older than 90 days")

    if errors:
        print("GOVERNANCE AUDIT FAILED:", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1

    print(f"GOVERNANCE AUDIT PASS: {len(reg_routes)} HTML routes verified, release manifest consistent, 0 broken internal links, 0 legacy branding signatures.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
