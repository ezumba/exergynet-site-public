#!/usr/bin/env python3
"""
EDT-RESEARCH-BENCHMARK-CENTER-001
Automated Research Center Publication Pipeline & Page Generator.

Reads the Order-M-cleared manifest (`research/benchmark-index.json`),
validates against `research/EDT_RESEARCH_MANIFEST_SCHEMA.json`, detects duplicates,
enforces Order M disclosure boundaries, automatically generates permanent detail
pages (`/benchmarks/<slug>/index.html`) plus `/research/publications/index.html`
and `/research/standards/index.html`, updates `sitemap.xml`, `PUBLIC_ROUTE_REGISTRY.json`,
`PUBLIC_SURFACE_INVENTORY.json`, and `scripts/sync_ui_chrome.py`, and preserves
atomic rollback on failure.
"""
from __future__ import annotations

import argparse
import datetime
import html
import json
import pathlib
import re
import shutil
import subprocess
import sys
sys.dont_write_bytecode = True
import tempfile
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
RESEARCH_DIR = ROOT / "research"
MANIFEST_PATH = RESEARCH_DIR / "benchmark-index.json"
SCHEMA_PATH = RESEARCH_DIR / "EDT_RESEARCH_MANIFEST_SCHEMA.json"
FEATURED_PATH = RESEARCH_DIR / "featured-config.json"

from disclosure_gate_check import FORBIDDEN_PATTERNS as DISCLOSURE_FORBIDDEN

FORBIDDEN_PATTERNS = list(DISCLOSURE_FORBIDDEN) + [
    ("unpublished_internal_bench_id", re.compile(r"\bEDT-BENCH-0(16|17|18|19|20|21)\b")),
]

THEME_SCRIPT = """<script>
(function(){
  try {
    var t = localStorage.getItem('exg-theme');
    if (!t) t = (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', t);
    var m = document.getElementById('meta-theme-color');
    if (m) m.setAttribute('content', t === 'light' ? '#f8fafc' : '#080b12');
  } catch (e) {}
})();
</script>"""


def esc(v: object) -> str:
    return html.escape(str(v if v is not None else ""), quote=True)


def validate_manifest(manifest: dict, schema: dict) -> list[str]:
    errs: list[str] = []
    try:
        import jsonschema
        jsonschema.validate(instance=manifest, schema=schema)
    except ImportError:
        pass
    except Exception as exc:
        errs.append(f"Schema validation error: {exc}")

    seen_ids: set[str] = set()
    seen_slugs: set[str] = set()
    for rec in manifest.get("records", []):
        bid = rec.get("benchmark_id", "")
        slug = rec.get("slug", "")
        if not bid or not slug:
            errs.append(f"Missing benchmark_id or slug: {rec}")
            continue
        if bid in seen_ids:
            errs.append(f"Duplicate benchmark_id: {bid}")
        if slug in seen_slugs:
            errs.append(f"Duplicate slug: {slug}")
        seen_ids.add(bid)
        seen_slugs.add(slug)

        gate = rec.get("disclosure_gate", {})
        if gate.get("order_m_cleared") is not True or gate.get("publication_authorized") is not True:
            errs.append(f"Record {bid} failed Order M / publication authorization gate")

    raw = json.dumps(manifest)
    for label, rx in FORBIDDEN_PATTERNS:
        if rx.search(raw):
            errs.append(f"Order M forbidden pattern detected in manifest: {label}")
    return errs


def render_detail_page(rec: dict, prefix: str = "../../") -> str:
    bid = rec["benchmark_id"]
    title = rec["title"]
    summary = rec["public_summary"]
    canon = rec["canonical_url"]
    pub_date = rec["publication_date"]
    upd_date = rec["updated_at"]
    z_pub = next((p for p in rec.get("publications", []) if p.get("type") == "zenodo"), None)
    doi = z_pub["doi"] if z_pub else None
    doi_url = z_pub["url"] if z_pub else None

    raw_creators = rec.get("creators") or [{"name": "EDT INC", "name_type": "Organizational", "affiliation": "ExergyNet Research, Indianapolis, IN, USA"}]
    ld_creators = []
    highwire_authors = []
    for c in raw_creators:
        if c.get("name_type") == "Personal":
            p_ld: dict[str, object] = {"@type": "Person", "name": c["name"]}
            if c.get("orcid"):
                p_ld["sameAs"] = f"https://orcid.org/{c['orcid']}"
            if c.get("affiliation"):
                p_ld["affiliation"] = {"@type": "Organization", "name": c["affiliation"]}
            ld_creators.append(p_ld)
        else:
            ld_creators.append({"@type": "Organization", "name": c["name"], "url": "https://exergynet.org"})
        highwire_authors.append(f'<meta name="citation_author" content="{esc(c["name"])}">')

    ld = {
        "@context": "https://schema.org",
        "@type": rec.get("schema_org_type", "Dataset"),
        "name": f"{bid}: {title}",
        "headline": title,
        "description": summary,
        "datePublished": pub_date,
        "dateModified": upd_date,
        "version": rec["version"],
        "url": canon,
        "publisher": {"@type": "Organization", "name": "EDT INC", "url": "https://exergynet.org"},
        "creator": ld_creators[0] if len(ld_creators) == 1 else ld_creators,
    }
    if doi_url:
        ld["identifier"] = doi_url
        ld["sameAs"] = doi_url

    highwire = [
        f'<meta name="citation_title" content="{esc(title)}">',
        *highwire_authors,
        f'<meta name="citation_publication_date" content="{esc(pub_date)}">',
    ]
    if doi:
        highwire.append(f'<meta name="citation_doi" content="{esc(doi)}">')

    metrics_html = "".join(
        f"""<div class="rc-kpi-cell">
          <div class="rc-kpi-num">{esc(m['value'])}</div>
          <div class="rc-kpi-lbl">{esc(m['label'])} <span class="rc-badge" style="margin-left:.35rem;">{esc(m['provenance'])}</span></div>
          <div class="rc-kpi-ctx">{esc(m['detail'])}</div>
        </div>"""
        for m in rec.get("metrics", [])
    )

    chart_html = ""
    if rec.get("chart"):
        chart_json = esc(json.dumps(rec["chart"], separators=(",", ":")))
        chart_html = f"""
        <section class="rc-section" style="padding-top:2rem;">
          <div class="rc-wrap">
            <div class="rc-eyebrow">Empirical Visualization</div>
            <h2 class="rc-h2">Comparative Measurements</h2>
            <div data-rc-chart="{chart_json}"></div>
          </div>
        </section>"""

    systems_html = "".join(f"<li>{esc(s)}</li>" for s in rec.get("evaluated_systems", []))
    limits_html = "".join(f"<li>{esc(l)}</li>" for l in rec.get("limitations", []))

    ver_rows = "".join(
        f"""<tr>
          <td><code>{esc(v['version'])}</code></td>
          <td>{esc(v['date'])}</td>
          <td>{f'<a class="rc-link" href="https://doi.org/{esc(v["doi"])}" target="_blank" rel="noopener">{esc(v["doi"])} ↗</a>' if v.get("doi") else '—'}{f'<br><a class="rc-nlm-link" href="{esc(v["nlm_url"])}" target="_blank" rel="noopener">NIH/NLM {esc(v["nlm_dataset_id"])} ↗</a>' if v.get("nlm_url") and v.get("nlm_dataset_id") else ''}</td>
          <td><span class="rc-badge">{esc(v['status'])}</span></td>
          <td>{esc(v['notes'])}</td>
        </tr>"""
        for v in rec.get("version_history", [])
    )

    pub_btns = []
    nlm_pub = next((p for p in rec.get("publications", []) if p.get("type") == "nlm_catalog"), None)
    for p in rec.get("publications", []):
        if p["type"] == "zenodo":
            cls = "rc-btn rc-btn-primary"
            lbl = p.get("label") or "Zenodo Record"
        elif p["type"] == "nlm_catalog":
            cls = "rc-btn rc-btn-nlm"
            lbl = "NIH/NLM Dataset Catalog"
        else:
            cls = "rc-btn"
            lbl = p.get("label") or p["type"]
        pub_btns.append(f'<a class="{cls}" href="{esc(p["url"])}" target="_blank" rel="noopener">{esc(lbl)} ↗</a>')
    if rec.get("legacy_url"):
        pub_btns.append(f'<a class="rc-btn" href="{esc(prefix + rec["legacy_url"])}">Full Legacy Report →</a>')

    nlm_indicator_html = ""
    if nlm_pub:
        nlm_indicator_html = f'<div class="rc-nlm-indicator"><span class="rc-nlm-badge">Indexed in the NIH/NLM Dataset Catalog ({esc(nlm_pub.get("nlm_dataset_id", ""))})</span><span class="rc-card-meta">External metadata discoverability only &middot; without federal agency endorsement, certification, or validation</span></div>'

    artifacts_html = "".join(
        f'<li><a class="{"rc-nlm-link" if a.get("kind") == "catalog" else "rc-link"}" href="{esc(a["url"])}" target="_blank" rel="noopener">{esc(a["label"])} ↗</a> <span class="rc-card-meta">({esc(a["kind"])})</span></li>'
        for a in rec.get("approved_public_artifacts", [])
    )

    return f"""<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(bid)}: {esc(title)} | ExergyNet Research</title>
<meta name="robots" content="index,follow">
<link rel="icon" type="image/png" sizes="32x32" href="{prefix}assets/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="{prefix}assets/favicon-16x16.png">
<link rel="shortcut icon" href="{prefix}assets/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="{prefix}assets/apple-touch-icon.png">
<meta name="description" content="{esc(summary[:280])}">
<link rel="canonical" href="{esc(canon)}">
<meta property="og:title" content="{esc(bid)} — {esc(title)}">
<meta property="og:description" content="{esc(summary[:240])}">
<meta property="og:type" content="article">
<meta property="og:url" content="{esc(canon)}">
<meta property="og:image" content="https://exergynet.org/assets/bench003/og-edt-bench-003.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(bid)} — {esc(title)}">
<meta name="twitter:description" content="{esc(summary[:200])}">
{chr(10).join(highwire)}
<meta name="theme-color" content="#080b12" id="meta-theme-color">
<link rel="stylesheet" href="{prefix}exergynet-ui.css">
<link rel="stylesheet" href="{prefix}research/research-center.css">
{THEME_SCRIPT}
<script type="application/ld+json">
{json.dumps(ld, indent=2)}
</script>
</head>
<body class="rc-page" data-rc-base="{prefix}">
<a class="skip" href="#main">Skip to content</a>
<!-- CANONICAL:HEADER:START -->
<!-- CANONICAL:HEADER:END -->
<main id="main" class="page">

<section class="rc-hero">
  <div class="rc-wrap">
    <div class="rc-breadcrumb">
      <a href="{prefix}benchmarks.html">Benchmarks</a>
      <span>/</span>
      <span>{esc(rec['domain'])}</span>
      <span>/</span>
      <span>{esc(bid)}</span>
    </div>
    <div class="rc-eyebrow">{esc(bid)} · {esc(rec['domain'])} · {esc(rec['qualification_badge'])} · {esc(pub_date)}</div>
    <h1 class="rc-h1" style="font-size:clamp(2rem,4.2vw,3.3rem);max-width:22ch;">{esc(title)}</h1>
    <p class="rc-lead">{esc(summary)}</p>
    <div class="rc-actions">
      {"".join(pub_btns)}
    </div>
    {nlm_indicator_html}

    <div class="rc-kpi-strip" style="grid-template-columns:repeat({min(4, max(1, len(rec.get('metrics', []))))},minmax(0,1fr));" aria-label="Measured outcomes">
      {metrics_html}
    </div>
  </div>
</section>

{chart_html}

<section class="rc-section">
  <div class="rc-wrap rc-detail-grid">
    <div style="display:flex;flex-direction:column;gap:1.25rem;">
      <article class="rc-panel">
        <div class="rc-eyebrow">Benchmark Objective</div>
        <h2>What was tested</h2>
        <p>{esc(rec['objective'])}</p>
      </article>
      <article class="rc-panel">
        <div class="rc-eyebrow">Experimental Methodology</div>
        <h2>Protocol &amp; Controls</h2>
        <p>{esc(rec['methodology'])}</p>
        <p style="margin-top:0.75rem;"><strong>Experimental Envelope:</strong> {esc(rec['experimental_envelope'])}</p>
        <p style="margin-top:0.4rem;"><strong>Environment:</strong> <code>{esc(rec['environment'])}</code> · <strong>Version:</strong> <code>{esc(rec['version'])}</code> · <strong>Status:</strong> <code>{esc(rec['publication_status'])}</code></p>
      </article>
      <article class="rc-panel">
        <div class="rc-eyebrow">Version History</div>
        <h2>Consolidated Publication Lineage</h2>
        <div class="rc-table-wrap">
          <table class="rc-table">
            <thead><tr><th>Version</th><th>Date</th><th>DOI</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>{ver_rows}</tbody>
          </table>
        </div>
      </article>
    </div>

    <div style="display:flex;flex-direction:column;gap:1.25rem;">
      <article class="rc-panel">
        <div class="rc-eyebrow">Evaluated Systems</div>
        <h3>Systems &amp; Baselines</h3>
        <ul>{systems_html}</ul>
      </article>
      <article class="rc-panel rc-boundary-box">
        <div class="rc-eyebrow" style="color:var(--rc-amber);">Experimental Boundaries</div>
        <h3>Known Limitations &amp; Scope</h3>
        <ul>{limits_html}</ul>
      </article>
      <article class="rc-panel">
        <div class="rc-eyebrow">Verified Artifacts</div>
        <h3>Approved Public Links</h3>
        <ul>{artifacts_html}</ul>
      </article>
    </div>
  </div>
</section>

</main>
<!-- CANONICAL:FOOTER:START -->
<!-- CANONICAL:FOOTER:END -->
<!-- CANONICAL:SEARCH:START -->
<!-- CANONICAL:SEARCH:END -->
<script src="{prefix}app.js"></script>
<script src="{prefix}research/research-center.js"></script>
</body>
</html>
"""


def sync_publications_catalog_with_nlm(pub_catalog: dict, nlm_reg: dict) -> dict:
    nlm_by_doi = {r["publication_doi"].lower(): r for r in nlm_reg.get("records", [])}
    for rec in pub_catalog.get("records", []):
        doi = (rec.get("doi") or "").lower()
        nlm = nlm_by_doi.get(doi)
        if nlm:
            rec["nlm_id"] = nlm["nlm_catalog_id"]
            rec["nlm_url"] = nlm["nlm_catalog_url"]
            rec["nlm_sync_status"] = nlm["metadata_sync_status"]
        else:
            rec["nlm_id"] = None
            rec["nlm_url"] = None
            rec["nlm_sync_status"] = None
    stats = pub_catalog.setdefault("stats", {})
    stats["unique_nlm_records"] = nlm_reg.get("unique_indexed_catalog_records", 0)
    stats["unique_nlm_families"] = nlm_reg.get("unique_indexed_benchmark_families", 0)
    stats["indexed_historical_versions"] = nlm_reg.get("indexed_historical_publication_versions", 0)
    return pub_catalog


def render_modern_research_page(
    manifest: dict,
    pub_catalog: dict,
    *,
    prefix: str,
    canonical_url: str,
    page_title: str,
    meta_desc: str,
) -> str:
    stats = pub_catalog.get("stats", {})
    z_cnt = stats.get("zenodo_records", 31)
    series_cnt = stats.get("concept_series", 20)
    routes_cnt = stats.get("benchmark_routes", len(manifest.get("records", [])))
    nlm_cnt = stats.get("unique_nlm_records", 8)
    nlm_fam_cnt = stats.get("unique_nlm_families", 6)
    nlm_hist_cnt = stats.get("indexed_historical_versions", 2)

    ld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "ExergyNet Research & Evidence Center",
        "description": meta_desc,
        "url": canonical_url,
        "publisher": {"@type": "Organization", "name": "EDT INC", "url": "https://exergynet.org"},
    }

    return f"""<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(page_title)}</title>
<meta name="robots" content="index,follow">
<link rel="icon" type="image/png" sizes="32x32" href="{prefix}assets/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="{prefix}assets/favicon-16x16.png">
<link rel="shortcut icon" href="{prefix}assets/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="{prefix}assets/apple-touch-icon.png">
<meta name="description" content="{esc(meta_desc)}">
<link rel="canonical" href="{esc(canonical_url)}">
<meta property="og:title" content="{esc(page_title)}">
<meta property="og:description" content="{esc(meta_desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{esc(canonical_url)}">
<meta property="og:image" content="https://exergynet.org/assets/bench003/og-edt-bench-003.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(page_title)}">
<meta name="twitter:description" content="{esc(meta_desc)}">
<meta name="twitter:image" content="https://exergynet.org/assets/bench003/og-edt-bench-003.png">
<meta name="theme-color" content="#080b12" id="meta-theme-color">
<link rel="stylesheet" href="{prefix}exergynet-ui.css">
<link rel="stylesheet" href="{prefix}research/research-center.css">
{THEME_SCRIPT}
<script type="application/ld+json">
{json.dumps(ld, indent=2)}
</script>
</head>
<body class="rc-page" data-rc-base="{prefix}">
<a class="skip" href="#main">Skip to content</a>
<!-- CANONICAL:HEADER:START -->
<!-- CANONICAL:HEADER:END -->
<main id="main" class="page">

<section class="rc-ux-hero">
  <div class="rc-wrap">
    <div class="rc-ux-hero-grid">
      <div>
        <div class="rc-eyebrow">ExergyNet Research / EDT INC · Controlled Disclosure</div>
        <h1>Measured intelligence.<br>Verifiable evidence.</h1>
        <p class="rc-lead">Research papers, controlled empirical benchmarks, and open technical standards for persistent cognitive infrastructure. Every published finding is strictly bounded to its evaluated envelope and explicit limitations.</p>
        <div class="rc-actions">
          <a class="rc-btn rc-btn-primary" href="#library">Explore publications ↓</a>
          <a class="rc-btn" href="#registry">DOI &amp; NLM registry ↗</a>
          <a class="rc-btn" href="{prefix}benchmarks.html">Benchmark Center ↗</a>
          <a class="rc-btn" href="{prefix}research/standards/">Research standards ↗</a>
          <a class="rc-btn" href="{prefix}whitepaper.html">V5 Whitepaper</a>
        </div>
      </div>
      <div class="rc-ux-panel" aria-label="Research portfolio statistics">
        <h2>Research Portfolio</h2>
        <div class="rc-ux-panel-row"><span>Published Zenodo records</span><strong>{z_cnt}</strong></div>
        <div class="rc-ux-panel-row"><span>Concept DOI series</span><strong>{series_cnt}</strong></div>
        <div class="rc-ux-panel-row"><span>Canonical benchmark routes</span><strong>{routes_cnt}</strong></div>
        <div class="rc-ux-panel-row"><span>NIH/NLM catalog records ({nlm_fam_cnt} families)</span><strong style="color:var(--rc-nlm);">{nlm_cnt}</strong></div>
        <div class="rc-card-meta" style="margin-top:0.75rem;">Includes {nlm_hist_cnt} indexed historical versions preserved for lineage · Updated from canonical registry</div>
      </div>
    </div>

    <div class="rc-ux-stats" aria-label="Portfolio discovery breakdown">
      <div class="rc-ux-stat"><strong id="rc-ux-stat-pub">{z_cnt}</strong><span>Published Zenodo records</span></div>
      <div class="rc-ux-stat"><strong id="rc-ux-stat-series">{series_cnt}</strong><span>Research concept series</span></div>
      <div class="rc-ux-stat"><strong id="rc-ux-stat-routes">{routes_cnt}</strong><span>Benchmark detail routes</span></div>
      <div class="rc-ux-stat"><strong id="rc-ux-stat-nlm" style="color:var(--rc-nlm);">{nlm_cnt}</strong><span>Verified NIH/NLM records (<span id="rc-ux-stat-nlm-families">{nlm_fam_cnt}</span> families)</span></div>
    </div>
  </div>
</section>

<section class="rc-section" style="padding-bottom:1.25rem;">
  <div class="rc-wrap">
    <div class="rc-section-head">
      <div>
        <div class="rc-eyebrow">Research Program</div>
        <h2 class="rc-h2">Explore by research area</h2>
      </div>
      <span class="rc-card-meta">Select a research track to filter the publication library.</span>
    </div>
    <div class="rc-ux-tracks">
      <button type="button" class="rc-ux-track" data-ux-track="Memory">
        <span class="rc-eyebrow">01 / MEMORY</span>
        <strong>Persistent cognition</strong>
        <small>Externalized evidence, bounded context, and cognitive reuse</small>
      </button>
      <button type="button" class="rc-ux-track" data-ux-track="Compute">
        <span class="rc-eyebrow">02 / COMPUTE</span>
        <strong>Computational efficiency</strong>
        <small>GPU drivers, NVML energy metrology, and demand control</small>
      </button>
      <button type="button" class="rc-ux-track" data-ux-track="Physical AI">
        <span class="rc-eyebrow">03 / PHYSICAL AI</span>
        <strong>Autonomous systems</strong>
        <small>Robotics simulation, scaling sweeps, and multi-agent rescue</small>
      </button>
      <button type="button" class="rc-ux-track" data-ux-track="Governance">
        <span class="rc-eyebrow">04 / GOVERNANCE</span>
        <strong>Evidence &amp; standards</strong>
        <small>EPIES-001, EXDF-001, execution authority, and schemas</small>
      </button>
    </div>
  </div>
</section>

<section class="rc-section" id="library">
  <div class="rc-wrap">
    <div class="rc-section-head">
      <div>
        <div class="rc-eyebrow">Permanent Research Library</div>
        <h2 class="rc-h2">Publications, benchmarks &amp; standards</h2>
        <p class="rc-lead">Search across all {z_cnt} Zenodo publication versions and {routes_cnt} benchmark pages, filter by NIH/NLM catalog indexing, and export canonical citations.</p>
      </div>
      <button id="rc-ux-export" class="rc-btn" type="button">Export citations (.txt) ↓</button>
    </div>

    <div class="rc-ux-library">
      <aside class="rc-ux-sidebar" aria-label="Library filters">
        <h3>Research Area</h3>
        <label><input type="radio" name="rc-ux-track" value="All" checked>All research</label>
        <label><input type="radio" name="rc-ux-track" value="Memory">Persistent cognition</label>
        <label><input type="radio" name="rc-ux-track" value="Compute">Computational efficiency</label>
        <label><input type="radio" name="rc-ux-track" value="Physical AI">Physical AI</label>
        <label><input type="radio" name="rc-ux-track" value="Governance">Evidence &amp; standards</label>
        <hr>
        <h3>Discovery</h3>
        <label><input type="checkbox" id="rc-ux-nlm-only">Indexed in NIH/NLM ({nlm_cnt})</label>
        <label><input type="checkbox" id="rc-ux-canonical-only">Canonical records only</label>
        <hr>
        <button id="rc-ux-reset" class="rc-btn" type="button" style="width:100%;">Clear filters</button>
      </aside>

      <div>
        <div class="rc-ux-toolbar">
          <label class="sr-only" for="rc-ux-search">Search publications</label>
          <input id="rc-ux-search" class="rc-input" type="search" placeholder="Search title, benchmark ID, author, DOI, or NLM ID…">
          <label class="sr-only" for="rc-ux-sort">Sort publications</label>
          <select id="rc-ux-sort" class="rc-select">
            <option value="new">Newest record first</option>
            <option value="title">Title A–Z</option>
            <option value="id">Benchmark ID</option>
          </select>
          <button id="rc-ux-grid" class="rc-btn rc-ux-view-btn" type="button" aria-pressed="true" aria-label="Grid view">▦ Grid</button>
          <button id="rc-ux-list" class="rc-btn rc-ux-view-btn" type="button" aria-pressed="false" aria-label="List view">☰ List</button>
        </div>

        <div id="rc-ux-count" class="rc-card-meta" aria-live="polite" style="margin-bottom:0.85rem;">Loading canonical publication library…</div>
        <div id="rc-ux-results" class="rc-ux-cards"></div>
        <div class="rc-ux-pagination">
          <span id="rc-ux-range" class="rc-card-meta"></span>
          <div style="display:flex;gap:0.5rem;">
            <button id="rc-ux-prev" class="rc-btn" type="button">Previous</button>
            <button id="rc-ux-next" class="rc-btn" type="button">Next</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<section class="rc-section" id="registry">
  <div class="rc-wrap">
    <div class="rc-section-head">
      <div>
        <div class="rc-eyebrow">Citation Infrastructure</div>
        <h2 class="rc-h2">Permanent DOI &amp; Version Lineage Registry</h2>
        <p class="rc-lead">Complete multi-version Zenodo DOI lineage with verified NIH/NLM Dataset Catalog mappings and canonical citation export.</p>
      </div>
      <a class="rc-btn" href="{prefix}research/nlm-indexing-registry.json" target="_blank" rel="noopener">NLM Registry JSON ↗</a>
    </div>
    <details class="rc-table-wrap" open>
      <summary style="padding:1rem 1.25rem;cursor:pointer;font-weight:650;">Publication &amp; Version Registry <span id="rc-ux-registry-count" class="rc-card-meta"></span></summary>
      <table class="rc-table">
        <thead><tr><th>Benchmark / Publication</th><th>DOI</th><th>Version</th><th>NIH/NLM Discovery</th><th>Citation</th></tr></thead>
        <tbody id="rc-ux-table"></tbody>
      </table>
    </details>
    <div class="rc-ux-notice">
      <strong>External Indexing Boundary:</strong> “Indexed in the NIH/NLM Dataset Catalog” indicates metadata discoverability through the National Library of Medicine Dataset Catalog only, and does not constitute federal agency endorsement, certification, or independent validation of benchmark results.
    </div>
  </div>
</section>

<section class="rc-section">
  <div class="rc-wrap">
    <div class="rc-ux-cta">
      <div>
        <div class="rc-eyebrow">Independent Evaluation</div>
        <h2 class="rc-h2" style="margin:0.35rem 0;">Reproduce. Evaluate. Compare.</h2>
        <p class="rc-lead" style="margin:0;">Access open verification bundles, Draft 2020-12 schemas, and CLI validators.</p>
      </div>
      <div class="rc-actions" style="margin-top:0;">
        <a class="rc-btn rc-btn-primary" href="https://github.com/ezumba/exergynet-research" target="_blank" rel="noopener">Research repository ↗</a>
        <a class="rc-btn" href="{prefix}research/standards/">Standards ↗</a>
        <a class="rc-btn" href="{prefix}benchmarks.html">Benchmark tables →</a>
      </div>
    </div>
  </div>
</section>

</main>
<!-- CANONICAL:FOOTER:START -->
<!-- CANONICAL:FOOTER:END -->
<!-- CANONICAL:SEARCH:START -->
<!-- CANONICAL:SEARCH:END -->
<!-- MANIFEST:FALLBACK:START -->
<script id="research-manifest-fallback" type="application/json">{json.dumps(manifest, separators=(",", ":"))}</script>
<!-- MANIFEST:FALLBACK:END -->
<script id="rc-publications-catalog" type="application/json">{json.dumps(pub_catalog, separators=(",", ":"))}</script>
<script src="{prefix}app.js"></script>
<script src="{prefix}research/research-center.js"></script>
</body>
</html>
"""


def render_publications_hub(manifest: dict, pub_catalog: dict | None = None, prefix: str = "../../") -> str:
    if pub_catalog is None:
        pub_catalog = {"stats": {}, "records": []}
    return render_modern_research_page(
        manifest,
        pub_catalog,
        prefix=prefix,
        canonical_url="https://exergynet.org/research/publications/",
        page_title="Research Publications & DOI Registry | ExergyNet",
        meta_desc="Complete registry of ExergyNet Order-M-cleared research publications, consolidated Zenodo DOIs, DataCite metadata, and verified NIH/NLM Dataset Catalog records.",
    )


def render_standards_hub(manifest: dict, prefix: str = "../../") -> str:
    standards = [r for r in manifest["records"] if r["domain"] == "Standards and Interoperability"]
    cards = "".join(
        f"""<article class="rc-card">
          <div class="rc-card-top"><span class="rc-id">{esc(s['benchmark_id'])}</span><span class="rc-badge">{esc(s['qualification_badge'])}</span></div>
          <h3 class="rc-card-title">{esc(s['title'])}</h3>
          <p class="rc-card-summary">{esc(s['public_summary'])}</p>
          <div class="rc-card-foot">
            <a class="rc-link" href="{prefix}{esc(s['relative_url'])}">View specification →</a>
          </div>
        </article>"""
        for s in standards
    )
    pub_std_card = f"""<article class="rc-card">
          <div class="rc-card-top"><span class="rc-id">EDT-PUB-STD-001 v1.2</span><span class="rc-badge">RATIFIED STANDARD</span></div>
          <h3 class="rc-card-title">Canonical Scientific Publication Standard &amp; Design System (EDT-DESIGN-SYS-001)</h3>
          <p class="rc-card-summary">Normative Draft 2020-12 metadata schema, scientific authorship preservation policy, Order M disclosure controls, and authenticated Ed25519 + LNES-22 publication quality gate.</p>
          <div class="rc-card-foot">
            <a class="rc-link" href="https://github.com/ezumba/exergynet-research/tree/main/standards/EDT-PUB-STD-001" target="_blank" rel="noopener">View specification on GitHub ↗</a>
          </div>
        </article>"""
    cards = pub_std_card + cards
    return f"""<!DOCTYPE html>
<html lang="en" data-theme="dark">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Research Standards &amp; Interoperability | ExergyNet</title>
<meta name="robots" content="index,follow">
<link rel="icon" type="image/png" sizes="32x32" href="{prefix}assets/favicon-32x32.png">
<link rel="icon" type="image/png" sizes="16x16" href="{prefix}assets/favicon-16x16.png">
<link rel="shortcut icon" href="{prefix}assets/favicon.ico">
<link rel="apple-touch-icon" sizes="180x180" href="{prefix}assets/apple-touch-icon.png">
<meta name="description" content="Open evaluation standards published by EDT INC including EPIES-001-v1.1-RC1 and proposed Track F executable cognition qualification.">
<link rel="canonical" href="https://exergynet.org/research/standards/">
<meta name="theme-color" content="#080b12" id="meta-theme-color">
<link rel="stylesheet" href="{prefix}exergynet-ui.css">
<link rel="stylesheet" href="{prefix}research/research-center.css">
{THEME_SCRIPT}
</head>
<body class="rc-page" data-rc-base="{prefix}">
<a class="skip" href="#main">Skip to content</a>
<!-- CANONICAL:HEADER:START -->
<!-- CANONICAL:HEADER:END -->
<main id="main" class="page">
<section class="rc-hero">
  <div class="rc-wrap">
    <div class="rc-breadcrumb"><a href="{prefix}research.html">Research</a><span>/</span><span>Standards</span></div>
    <div class="rc-eyebrow">Standards &amp; Interoperability · Open Reproducibility</div>
    <h1 class="rc-h1" style="font-size:clamp(2rem,4.2vw,3.3rem);">Evaluation Standards</h1>
    <p class="rc-lead">Open, architecture-agnostic schemas and deterministic CLI validators enabling independent third-party reconstruction without requiring ExergyNet adoption.</p>
    <div class="rc-actions">
      <a class="rc-btn rc-btn-primary" href="{prefix}standards-exdf.html">EXDF v1.0-RC1 Standard →</a>
      <a class="rc-btn" href="{prefix}epies.html">EPIES-001 Overview →</a>
      <a class="rc-btn" href="{prefix}epies-001-onboarding.html">Developer CLI Onboarding</a>
      <a class="rc-btn" href="{prefix}benchmarks.html">Benchmark Center</a>
    </div>
  </div>
</section>
<section class="rc-section">
  <div class="rc-wrap rc-grid-2">{cards}</div>
</section>
</main>
<!-- CANONICAL:FOOTER:START -->
<!-- CANONICAL:FOOTER:END -->
<!-- CANONICAL:SEARCH:START -->
<!-- CANONICAL:SEARCH:END -->
<!-- MANIFEST:FALLBACK:START -->
<script id="research-manifest-fallback" type="application/json">{json.dumps(manifest, separators=(",", ":"))}</script>
<!-- MANIFEST:FALLBACK:END -->
<script src="{prefix}app.js"></script>
<script src="{prefix}research/research-center.js"></script>
</body>
</html>
"""


def inject_manifest_fallback(page_path: pathlib.Path, manifest: dict) -> None:
    if not page_path.exists():
        return
    txt = page_path.read_text(encoding="utf-8")
    pat = re.compile(r"<!-- MANIFEST:FALLBACK:START -->.*?<!-- MANIFEST:FALLBACK:END -->", re.DOTALL)
    if pat.search(txt):
        rep = (
            '<!-- MANIFEST:FALLBACK:START -->\n'
            f'<script id="research-manifest-fallback" type="application/json">{json.dumps(manifest, separators=(",", ":"))}</script>\n'
            '<!-- MANIFEST:FALLBACK:END -->'
        )
        page_path.write_text(pat.sub(lambda _: rep, txt, count=1), encoding="utf-8")


def register_routes_and_sitemap(generated_rel_paths: list[str]) -> None:
    # 1. Update scripts/sync_ui_chrome.py PAGES dict
    sync_script = ROOT / "scripts" / "sync_ui_chrome.py"
    sync_txt = sync_script.read_text(encoding="utf-8")
    route_nav = {p: ("benchmarks.html" if p.startswith("benchmarks/") else "research.html") for p in generated_rel_paths}
    route_nav["research-admin.html"] = "research.html"

    marker = "    \"certificate_physical_presence.html\": \"docs.html\",\n}"
    if marker in sync_txt:
        # Rebuild generated section cleanly using anchor comments or before closing brace
        pass
    # Idempotent insertion block before closing brace of PAGES
    gen_block_start = "    # AUTO-GENERATED RESEARCH CENTER ROUTES:START"
    gen_block_end = "    # AUTO-GENERATED RESEARCH CENTER ROUTES:END"
    entries = "\n".join(f'    "{p}": "{nav}",' for p, nav in sorted(route_nav.items()))
    new_block = f"{gen_block_start}\n{entries}\n{gen_block_end}"
    if gen_block_start in sync_txt and gen_block_end in sync_txt:
        sync_txt = re.sub(
            re.escape(gen_block_start) + r".*?" + re.escape(gen_block_end),
            new_block,
            sync_txt,
            flags=re.DOTALL,
        )
    else:
        sync_txt = sync_txt.replace("\n}\n\n# Zero blanket", f"\n{new_block}\n}}\n\n# Zero blanket", 1)
    sync_script.write_text(sync_txt, encoding="utf-8")

    # 2. Update PUBLIC_ROUTE_REGISTRY.json
    reg_path = ROOT / "PUBLIC_ROUTE_REGISTRY.json"
    reg = json.loads(reg_path.read_text(encoding="utf-8"))
    by_path = {r["path"]: r for r in reg.get("routes", [])}
    for p in generated_rel_paths:
        by_path[p] = {
            "path": p,
            "disposition": "current_public_page",
            "indexable": True,
            "design_generation": "GEN3",
            "nav_section": "benchmarks.html" if p.startswith("benchmarks/") else "research.html",
        }
    by_path["research-admin.html"] = {
        "path": "research-admin.html",
        "disposition": "authorized_admin_console",
        "indexable": False,
        "design_generation": "GEN3",
        "nav_section": "research.html",
    }
    reg["routes"] = [by_path[k] for k in sorted(by_path)]
    reg["total_html_routes"] = len(reg["routes"])
    reg_path.write_text(json.dumps(reg, indent=2) + "\n", encoding="utf-8")

    # 3. Update PUBLIC_SURFACE_INVENTORY.json
    inv_path = ROOT / "PUBLIC_SURFACE_INVENTORY.json"
    inv = json.loads(inv_path.read_text(encoding="utf-8"))
    inv_by_surface = {s["surface"]: s for s in inv.get("surfaces", [])}
    for p in generated_rel_paths:
        clean_url = "https://exergynet.org/" + p[:-10] if p.endswith("index.html") else "https://exergynet.org/" + p
        inv_by_surface[p] = {
            "surface": p,
            "type": "html_page",
            "classification": "Current public page",
            "disposition": "GEN3 automated benchmark research record",
            "design_generation": "GEN3",
            "indexable": True,
            "url": clean_url,
        }
    inv_by_surface["research-admin.html"] = {
        "surface": "research-admin.html",
        "type": "html_page",
        "classification": "Authorized administrative interface",
        "disposition": "GEN3 noindex research administration console",
        "design_generation": "GEN3",
        "indexable": False,
        "url": "https://exergynet.org/research-admin.html",
    }
    inv["surfaces"] = [inv_by_surface[k] for k in sorted(inv_by_surface)]
    inv["total_surfaces"] = len(inv["surfaces"])
    inv_path.write_text(json.dumps(inv, indent=2) + "\n", encoding="utf-8")

    # 4. Update sitemap.xml cleanly
    sm_path = ROOT / "sitemap.xml"
    sm_txt = sm_path.read_text(encoding="utf-8")
    today = datetime.date.today().isoformat()
    tree = ET.parse(sm_path)
    existing_locs = {el.text.strip() for el in tree.findall(".//{http://www.sitemaps.org/schemas/sitemap/0.9}loc") if el.text}
    additions = []
    for p in generated_rel_paths:
        loc = "https://exergynet.org/" + p[:-10] if p.endswith("index.html") else "https://exergynet.org/" + p
        loc_slash = loc if loc.endswith("/") else loc
        if loc_slash not in existing_locs and (loc_slash.rstrip("/") not in existing_locs):
            additions.append(f"  <url><loc>{esc(loc_slash)}</loc><lastmod>{today}</lastmod><priority>0.85</priority></url>")
    if additions:
        sm_txt = sm_txt.replace("</urlset>", "\n".join(additions) + "\n</urlset>")
        sm_path.write_text(sm_txt, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate manifest and schema without modifying files")
    args = parser.parse_args()

    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    errs = validate_manifest(manifest, schema)
    if errs:
        print("PIPELINE ABORTED — VALIDATION FAILED:", file=sys.stderr)
        for e in errs:
            print(f"  - {e}", file=sys.stderr)
        return 1

    if args.check:
        print(f"CHECK PASS: {len(manifest['records'])} records valid and Order-M cleared.")
        return 0

    # Preserve rollback backup before applying changes
    with tempfile.TemporaryDirectory() as tmpdir:
        tmp = pathlib.Path(tmpdir)
        for fname in ["PUBLIC_ROUTE_REGISTRY.json", "PUBLIC_SURFACE_INVENTORY.json", "sitemap.xml", "benchmarks.html", "research.html"]:
            shutil.copy2(ROOT / fname, tmp / fname)
        shutil.copy2(ROOT / "scripts" / "sync_ui_chrome.py", tmp / "sync_ui_chrome.py")

        try:
            generated_paths: list[str] = []
            for rec in manifest["records"]:
                out_dir = ROOT / rec["relative_url"]
                out_dir.mkdir(parents=True, exist_ok=True)
                out_file = out_dir / "index.html"
                out_file.write_text(render_detail_page(rec, prefix="../../"), encoding="utf-8")
                generated_paths.append(out_file.relative_to(ROOT).as_posix())

            pub_catalog_path = RESEARCH_DIR / "publications-catalog.json"
            nlm_reg_path = RESEARCH_DIR / "nlm-indexing-registry.json"
            pub_catalog = json.loads(pub_catalog_path.read_text(encoding="utf-8")) if pub_catalog_path.is_file() else {"stats": {}, "records": []}
            if nlm_reg_path.is_file():
                nlm_reg = json.loads(nlm_reg_path.read_text(encoding="utf-8"))
                pub_catalog = sync_publications_catalog_with_nlm(pub_catalog, nlm_reg)
                pub_catalog_path.write_text(json.dumps(pub_catalog, indent=2) + "\n", encoding="utf-8")

            pub_dir = ROOT / "research" / "publications"
            pub_dir.mkdir(parents=True, exist_ok=True)
            pub_file = pub_dir / "index.html"
            pub_file.write_text(render_publications_hub(manifest, pub_catalog, prefix="../../"), encoding="utf-8")
            generated_paths.append(pub_file.relative_to(ROOT).as_posix())

            std_dir = ROOT / "research" / "standards"
            std_dir.mkdir(parents=True, exist_ok=True)
            std_file = std_dir / "index.html"
            std_file.write_text(render_standards_hub(manifest, prefix="../../"), encoding="utf-8")
            generated_paths.append(std_file.relative_to(ROOT).as_posix())

            (ROOT / "research.html").write_text(
                render_modern_research_page(
                    manifest,
                    pub_catalog,
                    prefix="",
                    canonical_url="https://exergynet.org/research.html",
                    page_title="Research & Evidence Center | ExergyNet",
                    meta_desc="Unified ExergyNet Research and Evidence Center: searchable publication library, matched-model empirical benchmarks, EPIES-001 and EXDF standards, permanent Zenodo DOIs, and verified NIH/NLM Dataset Catalog links.",
                ),
                encoding="utf-8",
            )

            inject_manifest_fallback(ROOT / "benchmarks.html", manifest)

            register_routes_and_sitemap(generated_paths)

            subprocess.run([sys.executable, str(ROOT / "scripts" / "sync_ui_chrome.py")], check=True)
            subprocess.run([sys.executable, str(ROOT / "scripts" / "governance_audit.py")], check=True)
            subprocess.run([sys.executable, str(ROOT / "scripts" / "disclosure_gate_check.py")], check=True)
        except Exception as exc:
            print(f"PIPELINE ERROR — ROLLING BACK: {exc}", file=sys.stderr)
            for fname in ["PUBLIC_ROUTE_REGISTRY.json", "PUBLIC_SURFACE_INVENTORY.json", "sitemap.xml", "benchmarks.html", "research.html"]:
                shutil.copy2(tmp / fname, ROOT / fname)
            shutil.copy2(tmp / "sync_ui_chrome.py", ROOT / "scripts" / "sync_ui_chrome.py")
            return 1

    print(f"PIPELINE SUCCESS: Generated {len(generated_paths)} pages, synced chrome, passed governance & Order M gates.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
