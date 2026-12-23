#!/usr/bin/env python3
"""Deterministic shared-chrome synchronization & design-system guard for ExergyNet static pages."""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PARTIALS = ROOT / "partials"

# All 44 public informational, product, research, and documentation pages on GEN3 (exergynet-ui.css)
PAGES: dict[str, str] = {
    # Core 23 canonical pages
    "index.html": "index.html#platform",
    "synthetic-gpu/index.html": "synthetic-gpu/",
    "products.html": "products.html",
    "exergycode.html": "products.html",
    "exergydesk.html": "products.html",
    "exergysign.html": "products.html",
    "exergymail.html": "products.html",
    "omega-meet.html": "products.html",
    "exergydocs.html": "products.html",
    "launch-exergycode.html": "products.html",
    "studio.html": "products.html",
    "continuity.html": "products.html",
    "vanguard.html": "products.html",
    "vmn.html": "docs.html",
    "docs.html": "docs.html",
    "sdk.html": "docs.html",
    "api-integration.html": "docs.html",
    "legal.html": "intellectual-property.html",
    "intellectual-property.html": "intellectual-property.html",
    "enterprise.html": "enterprise.html",
    "assurance.html": "enterprise.html",
    "research-h200-computational-integrity-2026.html": "research.html",
    "whitepaper.html": "research.html",
    "research.html": "research.html",
    "benchmarks.html": "benchmarks.html",
    "epies.html": "epies.html",
    "rho.html": "research.html",
    "research-edt-bench-001.html": "research.html",
    "research-edt-bench-002.html": "research.html",
    "research-cdc.html": "research.html",
    "research-edt-bench-003.html": "research.html",
    "research-edt-bench-004.html": "research.html",
    "research-edt-bench-005-piq.html": "research.html",
    # Remaining 21 public informational pages migrated to GEN3
    "apps.html": "products.html",
    "settlement.html": "products.html",
    "architecture.html": "index.html#platform",
    "connect.html": "enterprise.html",
    "design-partner.html": "enterprise.html",
    "developers.html": "docs.html",
    "epies-001-onboarding.html": "epies.html",
    "faq.html": "docs.html",
    "glossary.html": "docs.html",
    "journals.html": "research.html",
    "lnes06-release-notes.html": "products.html",
    "lnes82c.html": "benchmarks.html",
    "machines.html": "index.html#platform",
    "mcp.html": "docs.html",
    "nodes.html": "docs.html",
    "omega-carrier.html": "docs.html",
    "proof.html": "benchmarks.html",
    "protocol.html": "index.html#platform",
    "roadmap.html": "index.html#platform",
    "security.html": "index.html#platform",
    "token.html": "research.html",
    "x402-security-brief.html": "docs.html",
    # Neocloud Compute Impact Simulator & personalized assessments (EDT-NEOCLOUD-001)
    "neocloud/index.html": "enterprise.html",
    "neocloud/coreweave.html": "enterprise.html",
    "neocloud/nebius.html": "enterprise.html",
    "neocloud/crusoe.html": "enterprise.html",
    "neocloud/lambda.html": "enterprise.html",
    "neocloud/fluidstack.html": "enterprise.html",
    # Infrastructure Partner Vertical (EDT-INFRASTRUCTURE-001 & 002)
    "infrastructure/index.html": "enterprise.html",
    "infrastructure/liqid.html": "enterprise.html",
    "infrastructure/amd.html": "enterprise.html",
    "infrastructure/nvidia.html": "enterprise.html",
    "infrastructure/gigaio.html": "enterprise.html",
    "infrastructure/supermicro.html": "enterprise.html",
    "infrastructure/dell.html": "enterprise.html",
    "infrastructure/hpe.html": "enterprise.html",
    "infrastructure/cisco.html": "enterprise.html",
    "infrastructure/lenovo.html": "enterprise.html",
    "infrastructure/memverge.html": "enterprise.html",
    # Demand-Side Solutions & EDT-BENCH-006-AEQ (EDT-DEMAND-001)
    "research-edt-bench-006-aeq.html": "benchmarks.html",
    "research-edt-bench-007-pcq.html": "benchmarks.html",
    "research-edt-bench-007-competitive.html": "benchmarks.html",
    "research-edt-bench-008-acq.html": "benchmarks.html",
    "research-edt-bench-009-ergo.html": "research.html",
    "research-edt-bench-010-nvdriver-t4.html": "research.html",
    "research-edt-bench-011-c2c.html": "research.html",
    "research-edt-bench-012-physai.html": "research.html",
    "research-edt-bench-013-natureswarm.html": "research.html",
    "research-edt-bench-015.html": "research.html",
    "research-edt-bench-022.html": "research.html",
    "research/state-of-ai/2027/index.html": "research.html",
    "research/authority-economy/index.html": "research.html",
    "research/bili/index.html": "research.html",
    "epies-track-f.html": "epies.html",
    "standards-exdf.html": "epies.html",
    "solutions/index.html": "enterprise.html",
    "solutions/regulated-enterprise.html": "enterprise.html",
    "solutions/financial-services.html": "enterprise.html",
    "solutions/insurance.html": "enterprise.html",
    "solutions/healthcare.html": "enterprise.html",
    "solutions/pharma.html": "enterprise.html",
    "solutions/agent-platforms.html": "enterprise.html",
    "solutions/sovereign-ai.html": "enterprise.html",
    "solutions/decentralized-compute.html": "enterprise.html",
    "solutions/robotics.html": "enterprise.html",
    "solutions/research.html": "enterprise.html",
    "solutions/medidata.html": "enterprise.html",
    "solutions/servicenow.html": "enterprise.html",
    "solutions/salesforce.html": "enterprise.html",
    "solutions/jpmorgan.html": "enterprise.html",
    "solutions/palantir.html": "enterprise.html",
    "explorer.html": "proof.html",
    "explorer-solana.html": "proof.html",
    "lnes06.html": "products.html",
    "space.html": "products.html",
    "space-listen.html": "products.html",
    "orderbook.html": "docs.html",
    "ghost-witness.html": "products.html",
    "voice.html": "products.html",
    "certificate_physical_presence.html": "docs.html",
    # AUTO-GENERATED RESEARCH CENTER ROUTES:START
    "benchmarks/cdc-2026/index.html": "benchmarks.html",
    "benchmarks/cica-h200-2026/index.html": "benchmarks.html",
    "benchmarks/edt-bench-001/index.html": "benchmarks.html",
    "benchmarks/edt-bench-002/index.html": "benchmarks.html",
    "benchmarks/edt-bench-003/index.html": "benchmarks.html",
    "benchmarks/edt-bench-004/index.html": "benchmarks.html",
    "benchmarks/edt-bench-005/index.html": "benchmarks.html",
    "benchmarks/edt-bench-006/index.html": "benchmarks.html",
    "benchmarks/edt-bench-007-competitive/index.html": "benchmarks.html",
    "benchmarks/edt-bench-007-pcq/index.html": "benchmarks.html",
    "benchmarks/edt-bench-008-sge/index.html": "benchmarks.html",
    "benchmarks/edt-bench-008/index.html": "benchmarks.html",
    "benchmarks/edt-bench-009/index.html": "benchmarks.html",
    "benchmarks/edt-bench-010/index.html": "benchmarks.html",
    "benchmarks/edt-bench-011/index.html": "benchmarks.html",
    "benchmarks/edt-bench-012/index.html": "benchmarks.html",
    "benchmarks/edt-bench-013/index.html": "benchmarks.html",
    "benchmarks/edt-bench-014/index.html": "benchmarks.html",
    "benchmarks/edt-bench-015/index.html": "benchmarks.html",
    "benchmarks/edt-bench-017/index.html": "benchmarks.html",
    "benchmarks/edt-bench-018/index.html": "benchmarks.html",
    "benchmarks/edt-bench-020/index.html": "benchmarks.html",
    "benchmarks/edt-bench-022/index.html": "benchmarks.html",
    "benchmarks/edt-bench-023/index.html": "benchmarks.html",
    "benchmarks/edt-bili-external-002/index.html": "benchmarks.html",
    "benchmarks/edt-state-of-ai-2027/index.html": "benchmarks.html",
    "benchmarks/epies-001-track-f/index.html": "benchmarks.html",
    "benchmarks/epies-001/index.html": "benchmarks.html",
    "benchmarks/exdf-v1-0-rc1/index.html": "benchmarks.html",
    "benchmarks/exergynet-v5/index.html": "benchmarks.html",
    "research-admin.html": "research.html",
    "research/publications/index.html": "research.html",
    "research/standards/index.html": "research.html",
    # AUTO-GENERATED RESEARCH CENTER ROUTES:END
}

# EXDF public routes, generated from the EXDF route registry
PAGES.update({
    "convert/index.html": "products.html",
    "convert/pdf-to-exdf/index.html": "products.html",
    "convert/exdf-to-pdf/index.html": "products.html",
    "convert/docx-to-exdf/index.html": "products.html",
    "convert/exdf-to-docx/index.html": "products.html",
    "convert/markdown-to-exdf/index.html": "products.html",
    "convert/exdf-to-markdown/index.html": "products.html",
    "exdf/viewer/index.html": "products.html",
    "exdf/validator/index.html": "products.html",
    "exdf/developers/index.html": "docs.html",
    "exdf/standard/index.html": "docs.html",
    "exdf/enterprise/index.html": "docs.html"
})

# Zero blanket page exemptions permitted under EDT-EXERGYNET-WEB-UNIFICATION-003
STANDALONE_EXCEPTIONS: set[str] = set()

PARTIAL_FILES: set[str] = {
    "partials/ui-header.html",
    "partials/ui-footer.html",
    "partials/ui-search-dialog.html",
}

BLOCKS = [
    ("HEADER", "ui-header.html"),
    ("FOOTER", "ui-footer.html"),
    ("SEARCH", "ui-search-dialog.html"),
]

LEGACY_PATTERNS = [
    re.compile(r"""href=["'](?:\.\./)*(?:assets/)?style\.css["']""", re.I),
    re.compile(r"""href=["'](?:\.\./)*exgn-web006\.css["']""", re.I),
    re.compile(r"""src=["'](?:\.\./)*(?:assets/)?main\.js["']""", re.I),
    re.compile(r"""class=["'][^"']*\bnav-logo-mark\b""", re.I),
    re.compile(r"""class=["'][^"']*\bfooter-pulse\b""", re.I),
    re.compile(r"""fetch\(['"]header\.html['"]""", re.I),
    re.compile(r"""fetch\(['"]footer\.html['"]""", re.I),
    re.compile(r"""team@exergynet\.org""", re.I),
    re.compile(r"""fill="#0a3d0a" """, re.I),
]


def render_header(template: str, active_href: str) -> str:
    def _add_current(match: re.Match[str]) -> str:
        attrs, href, label = match.group(1), match.group(2), match.group(3)
        if href == active_href:
            return f'<a{attrs} href="{href}" aria-current="page">{label}</a>'
        return f'<a{attrs} href="{href}">{label}</a>'

    nav_pattern = re.compile(
        r'(<nav class="navlinks" id="navlinks"[^>]*>)(.*?)(</nav>)',
        re.DOTALL,
    )

    def _replace_nav(nav_match: re.Match[str]) -> str:
        prefix, body, suffix = nav_match.groups()
        body = re.sub(
            r'<a([^>]*) href="([^"]+)"(?: aria-current="page")?>(.*?)</a>',
            _add_current,
            body,
        )
        return f"{prefix}{body}{suffix}"

    return nav_pattern.sub(_replace_nav, template, count=1)


def prefix_relative_urls(partial_text: str, prefix: str) -> str:
    if not prefix:
        return partial_text

    def _rewrite(match: re.Match[str]) -> str:
        attr, quote, val = match.group(1), match.group(2), match.group(3)
        if val.startswith(("http://", "https://", "mailto:", "tel:", "#", "/", "data:", "javascript:")):
            return match.group(0)
        return f"{attr}={quote}{prefix}{val}{quote}"

    return re.sub(r'\b(href|src)=(["\'])([^"\']+)\2', _rewrite, partial_text)


def check_design_system(page_name: str, content: str) -> list[str]:
    depth = len(Path(page_name).parts) - 1
    prefix = "../" * depth
    errs: list[str] = []
    if f'href="{prefix}exergynet-ui.css"' not in content:
        errs.append(f"missing {prefix}exergynet-ui.css link")
    if f'src="{prefix}app.js"' not in content:
        errs.append(f"missing {prefix}app.js script")
    if "exg-theme" not in content:
        errs.append("missing exg-theme persistence script")
    for pat in LEGACY_PATTERNS:
        if pat.search(content):
            errs.append(f"forbidden legacy asset reference ({pat.pattern})")
    return errs


def sync_file(page_name: str, active_href: str, check_only: bool) -> bool:
    page_path = ROOT / page_name
    if not page_path.exists():
        print(f"MISSING: {page_name}", file=sys.stderr)
        return False
    raw = page_path.read_text(encoding="utf-8")
    content = raw.replace("\r\n", "\n")

    depth = len(Path(page_name).parts) - 1
    prefix = "../" * depth

    updated = content
    for tag, partial_name in BLOCKS:
        partial_text = (PARTIALS / partial_name).read_text(encoding="utf-8").replace("\r\n", "\n").strip("\n")
        if tag == "HEADER":
            partial_text = render_header(partial_text, active_href)
        partial_text = prefix_relative_urls(partial_text, prefix)

        start_marker = f"<!-- CANONICAL:{tag}:START -->"
        end_marker = f"<!-- CANONICAL:{tag}:END -->"
        pattern = re.compile(
            re.escape(start_marker) + r".*?" + re.escape(end_marker),
            re.DOTALL,
        )
        replacement = f"{start_marker}\n{partial_text}\n{end_marker}"
        if not pattern.search(updated):
            print(f"ERROR: Missing markers {start_marker}..{end_marker} in {page_name}", file=sys.stderr)
            return False
        updated = pattern.sub(replacement, updated, count=1)

    ds_errors = check_design_system(page_name, updated)
    if ds_errors:
        print(f"DESIGN_DIVERGENCE ({page_name}): {'; '.join(ds_errors)}", file=sys.stderr)
        return False

    if updated != raw:
        if check_only:
            print(f"DRIFT: {page_name} is out of sync with canonical partials", file=sys.stderr)
            return False
        page_path.write_bytes(updated.encode("utf-8"))
        print(f"SYNCED: {page_name}")
    else:
        print(f"OK: {page_name}")
    return True


def check_unclassified_html() -> bool:
    all_html = {
        p.relative_to(ROOT).as_posix()
        for p in ROOT.rglob("*.html")
        if not p.relative_to(ROOT).as_posix().startswith(".git/")
        and not p.relative_to(ROOT).as_posix().startswith("WEB_UNIFICATION_")
    }
    known = set(PAGES) | STANDALONE_EXCEPTIONS | PARTIAL_FILES
    unknown = sorted(all_html - known)
    if unknown:
        print(f"UNCLASSIFIED HTML FILES DETECTED: {unknown}", file=sys.stderr)
        return False
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify sync and design-system guard without modifying files")
    args = parser.parse_args()

    all_ok = check_unclassified_html()
    for page_name, active_href in PAGES.items():
        if not sync_file(page_name, active_href, args.check):
            all_ok = False
    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
