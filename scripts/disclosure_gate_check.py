#!/usr/bin/env python3
"""EDT Permanent Prepublication Disclosure Gate (Order M) - Fail-Closed Scanner."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
FORBIDDEN_PATTERNS = [
    ("withdrawn_zenodo_24728558", re.compile(r"\b24728558\b")),
    ("withdrawn_zenodo_24728557", re.compile(r"\b24728557\b")),
    ("withdrawn_research_cdcp", re.compile(r"research-cdcp\.html|CDCP_PUBLIC_PAPER_FINAL", re.I)),
    ("prohibited_landauer", re.compile(r"\blandauer\b", re.I)),
    ("prohibited_charles_bennett", re.compile(r"\bcharles\s+(?:h\.\s*)?bennett\b|\bbennett\s*\(2003\)", re.I)),
    ("restricted_cdcp_formalism", re.compile(r"\\Sigma_J|J_\\mathrm\{select\}|J_\\mathrm\{verify\}|\\mathcal\{K\}_q|U_\\mathrm\{net\}")),
    ("opsec_unqualified_6826_sge", re.compile(r"68\.26%\s+(?:production|fleet|synthetic\s+gpu)", re.I)),
    ("opsec_unqualified_universal_o1", re.compile(r"(?<!not a proof of )\buniversal\s+O\(1\)|(?<!not )proves\s+O\(1\)", re.I)),
    ("opsec_prohibited_nlm_validation", re.compile(r"(?:NIH|NLM)\s+(?:validat|endorse|certif|peer[- ]review|preferential\s+training)", re.I)),
    ("opsec_hash_substitutes_verification", re.compile(r"(?:sha-?256|hash)\s+(?:alone\s+)?proves\s+(?:correctness|scientific\s+validity)", re.I)),
]
TEXT_EXTS = {".md", ".html", ".htm", ".txt", ".json", ".cff", ".bib", ".xml", ".js", ".py", ".yml", ".yaml", ".svg", ".csv"}

violations = []
for p in sorted(ROOT.rglob("*")):
    if ".git" in p.parts or not p.is_file():
        continue
    if p.name == "disclosure_gate_check.py":
        continue
    if p.suffix.lower() not in TEXT_EXTS:
        if "CDCP_PUBLIC_PAPER_FINAL" in p.name:
            violations.append((str(p.relative_to(ROOT)), "withdrawn_binary_asset", p.name))
        continue
    txt = p.read_text(errors="ignore")
    for label, rx in FORBIDDEN_PATTERNS:
        if rx.search(txt):
            violations.append((str(p.relative_to(ROOT)), label, rx.pattern))

if violations:
    print("DISCLOSURE GATE FAILED (Order M):", file=sys.stderr)
    for f, lbl, pat in violations:
        print(f"  - {f}: {lbl}", file=sys.stderr)
    sys.exit(1)
print("DISCLOSURE GATE PASS: 0 prohibited disclosure patterns found.")
