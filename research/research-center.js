'use strict';

(function () {
  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));

  const doiHref = (doi) =>
    /^10\.\d{4,9}\/[\w.\-]+$/.test(doi || '') ? 'https://doi.org/' + doi : '';

  const renderChartHTML = (chart) => {
    if (!chart || !Array.isArray(chart.series) || !chart.series.length) return '';
    const maxVal = Math.max(...chart.series.map((s) => Number(s.value) || 0), 1);
    const bars = chart.series
      .map((s) => {
        const val = Number(s.value) || 0;
        const pct = val <= 0 ? 2 : Math.max(4, Math.round((val / maxVal) * 100));
        const hl = s.highlight ? ' is-highlight' : '';
        return `
          <div class="rc-bar-row">
            <div class="rc-bar-head">
              <span class="rc-bar-name">${esc(s.label)}</span>
              <span class="rc-bar-val${hl}">${esc(s.display_value)}</span>
            </div>
            <div class="rc-bar-track" role="img" aria-label="${esc(s.label)}: ${esc(s.display_value)}">
              <div class="rc-bar-fill${hl}" style="width:${pct}%"></div>
            </div>
          </div>`;
      })
      .join('');

    const doiUrl = doiHref(chart.source_doi);
    const doiMarkup = doiUrl
      ? ` · Source: <a class="rc-link" href="${esc(doiUrl)}" target="_blank" rel="noopener">${esc(chart.source_doi)}</a>`
      : '';

    return `
      <article class="rc-chart-card">
        <h3 class="rc-chart-title">${esc(chart.title)}</h3>
        <p class="rc-chart-sub">${esc(chart.subtitle)}</p>
        <div class="rc-bar-list">${bars}</div>
        <div class="rc-chart-foot">
          <div><strong>Envelope:</strong> ${esc(chart.envelope)}</div>
          <div><strong>Units:</strong> ${esc(chart.units)} · <strong>Sample:</strong> ${esc(chart.sample_size)}${doiMarkup}</div>
        </div>
      </article>`;
  };

  const renderStaticCharts = () => {
    document.querySelectorAll('[data-rc-chart]').forEach((el) => {
      try {
        const payload = JSON.parse(el.getAttribute('data-rc-chart') || '{}');
        el.innerHTML = renderChartHTML(payload);
      } catch (_) {}
    });
  };

  const loadJSONWithFallback = async (fallbackId, relUrl, basePrefix) => {
    const el = document.getElementById(fallbackId);
    let data = null;
    if (el && el.textContent.trim()) {
      try {
        data = JSON.parse(el.textContent);
      } catch (_) {}
    }
    try {
      const resp = await fetch(`${basePrefix}${relUrl}`, { cache: 'no-cache' });
      if (resp.ok) data = await resp.json();
    } catch (_) {}
    return data;
  };

  const initModernResearchCenter = async (basePrefix) => {
    const resultsEl = document.getElementById('rc-ux-results');
    if (!resultsEl) return;

    const catalog = await loadJSONWithFallback('rc-publications-catalog', 'research/publications-catalog.json', basePrefix);
    if (!catalog || !Array.isArray(catalog.records)) return;

    const records = catalog.records;
    const stats = catalog.stats || {};
    const searchEl = document.getElementById('rc-ux-search');
    const sortEl = document.getElementById('rc-ux-sort');
    const nlmOnlyEl = document.getElementById('rc-ux-nlm-only');
    const canonicalOnlyEl = document.getElementById('rc-ux-canonical-only');
    const countEl = document.getElementById('rc-ux-count');
    const rangeEl = document.getElementById('rc-ux-range');
    const prevEl = document.getElementById('rc-ux-prev');
    const nextEl = document.getElementById('rc-ux-next');
    const resetEl = document.getElementById('rc-ux-reset');
    const gridBtn = document.getElementById('rc-ux-grid');
    const listBtn = document.getElementById('rc-ux-list');
    const exportBtn = document.getElementById('rc-ux-export');
    const tableEl = document.getElementById('rc-ux-table');
    const regCountEl = document.getElementById('rc-ux-registry-count');
    const trackBtns = Array.from(document.querySelectorAll('[data-ux-track]'));
    const trackRadios = Array.from(document.querySelectorAll('input[name="rc-ux-track"]'));

    const setStatText = (id, val) => {
      const n = document.getElementById(id);
      if (n && val !== undefined && val !== null) n.textContent = String(val);
    };
    setStatText('rc-ux-stat-pub', stats.zenodo_records ?? records.filter((r) => r.doi).length);
    setStatText('rc-ux-stat-series', stats.concept_series ?? 20);
    setStatText('rc-ux-stat-routes', stats.benchmark_routes ?? 24);
    setStatText('rc-ux-stat-nlm', stats.unique_nlm_records ?? 8);
    setStatText('rc-ux-stat-nlm-families', stats.unique_nlm_families ?? 6);
    if (regCountEl) regCountEl.textContent = `(${records.length} catalog entries)`;

    let page = 1;
    const perPage = 8;

    const getTrack = () => {
      const checked = trackRadios.find((r) => r.checked);
      return checked ? checked.value : 'All';
    };

    const getFiltered = () => {
      const q = (searchEl?.value || '').trim().toLowerCase();
      const track = getTrack();
      const nlmOnly = Boolean(nlmOnlyEl?.checked);
      const canonOnly = Boolean(canonicalOnlyEl?.checked);
      const sortMode = sortEl?.value || 'new';

      return records
        .filter((r) => {
          if (track !== 'All' && r.track !== track) return false;
          if (nlmOnly && !r.nlm_url) return false;
          if (canonOnly && !r.is_canonical) return false;
          if (q) {
            const hay = [
              r.benchmark_id,
              r.title,
              r.doi || '',
              r.concept_doi || '',
              r.track,
              r.version,
              r.version_status,
              r.nlm_id || '',
              ...(r.creators || []),
            ]
              .join(' ')
              .toLowerCase();
            if (!hay.includes(q)) return false;
          }
          return true;
        })
        .sort((a, b) => {
          if (sortMode === 'title') return a.title.localeCompare(b.title);
          if (sortMode === 'id') return a.benchmark_id.localeCompare(b.benchmark_id) || Number(b.zenodo_id || 0) - Number(a.zenodo_id || 0);
          const da = a.publication_date || '';
          const db = b.publication_date || '';
          if (db !== da) return db.localeCompare(da);
          return Number(b.zenodo_id || 0) - Number(a.zenodo_id || 0);
        });
    };

    const formatCitation = (r) =>
      r.preferred_citation ||
      `${(r.creators && r.creators[0]) || 'EDT INC'} (${(r.publication_date || '2026').slice(0, 4)}). ${r.title} (v${r.version}). ExergyNet Research / EDT INC.${r.doi ? ' https://doi.org/' + r.doi : ''}`;

    const renderLibrary = () => {
      const filtered = getFiltered();
      const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
      page = Math.max(1, Math.min(page, totalPages));
      const start = (page - 1) * perPage;
      const slice = filtered.slice(start, start + perPage);

      if (countEl) {
        countEl.textContent = `${filtered.length} matching records (${records.length} total catalog entries)`;
      }
      if (rangeEl) {
        rangeEl.textContent = filtered.length
          ? `${start + 1}–${Math.min(start + perPage, filtered.length)} of ${filtered.length}`
          : '0 results';
      }
      if (prevEl) prevEl.disabled = page <= 1;
      if (nextEl) nextEl.disabled = start + perPage >= filtered.length;

      const curTrack = getTrack();
      trackBtns.forEach((b) => b.classList.toggle('is-active', b.getAttribute('data-ux-track') === curTrack));

      if (!slice.length) {
        resultsEl.innerHTML =
          '<div class="rc-empty"><p style="margin:0 0 1rem;color:var(--rc-muted);">No matching publications or benchmarks. Try clearing filters.</p><button type="button" class="rc-btn" id="rc-ux-empty-reset">Reset filters</button></div>';
        const emptyReset = document.getElementById('rc-ux-empty-reset');
        emptyReset?.addEventListener('click', () => resetEl?.click());
        return;
      }

      resultsEl.innerHTML = slice
        .map((r) => {
          const destHref = basePrefix + (r.benchmark_route || 'benchmarks.html');
          const authorsLine = (r.creators || ['EDT INC']).join(' · ');
          const nlmBadge = r.nlm_url
            ? `<div><span class="rc-nlm-badge">Indexed in NIH/NLM Dataset Catalog (${esc(r.nlm_id)})</span></div>`
            : '';
          const zenLink = r.doi
            ? `<a class="rc-link" href="${esc(r.zenodo_url || 'https://doi.org/' + r.doi)}" target="_blank" rel="noopener">Zenodo ↗</a>`
            : '';
          const dcLink = r.doi
            ? `<a class="rc-link" href="https://commons.datacite.org/doi.org/${esc(r.doi)}" target="_blank" rel="noopener">DataCite ↗</a>`
            : '';
          const nlmLink = r.nlm_url
            ? `<a class="rc-nlm-link" href="${esc(r.nlm_url)}" target="_blank" rel="noopener">NIH/NLM ↗</a>`
            : '';
          const citeText = formatCitation(r);
          return `
            <article class="rc-ux-pub">
              <div class="rc-card-top">
                <span class="rc-id">${esc(r.benchmark_id)} · ${esc(r.track)}</span>
                <span class="rc-badge">${esc(r.version_status)}</span>
              </div>
              <h3><a style="color:inherit;text-decoration:none;" href="${esc(destHref)}">${esc(r.title)}</a></h3>
              <div class="rc-card-meta">${esc(authorsLine)} · ${esc(r.publication_date)} · v${esc(r.version)}</div>
              <p>${esc(r.summary)}</p>
              <div class="rc-ux-doi">${r.doi ? esc(r.doi) : 'Overview record (no standalone Zenodo DOI)'}</div>
              ${nlmBadge}
              <div class="rc-ux-pub-links">
                <a class="rc-link" href="${esc(destHref)}">Benchmark Page →</a>
                ${zenLink}
                ${dcLink}
                ${nlmLink}
                ${r.doi ? `<button type="button" class="rc-ux-copy-btn" data-copy-text="${esc(r.doi)}" data-copy-label="Copy DOI">Copy DOI</button>` : ''}
                <button type="button" class="rc-ux-copy-btn" data-copy-text="${esc(citeText)}" data-copy-label="Copy Citation">Copy Citation</button>
              </div>
            </article>`;
        })
        .join('');
    };

    if (tableEl) {
      tableEl.innerHTML = records
        .map((r) => {
          const destHref = basePrefix + (r.benchmark_route || 'benchmarks.html');
          const citeText = formatCitation(r);
          return `
            <tr>
              <td><a class="rc-link" href="${esc(destHref)}"><strong>${esc(r.benchmark_id)}</strong></a><br><span class="rc-card-meta">${esc(r.title)}</span><br><span class="rc-card-meta">${esc((r.creators || []).join(' · '))}</span></td>
              <td class="rc-ux-doi">${r.doi ? `<a class="rc-link" href="${esc(r.zenodo_url || 'https://doi.org/' + r.doi)}" target="_blank" rel="noopener">${esc(r.doi)} ↗</a>` : 'Overview'}</td>
              <td><code>v${esc(r.version)}</code><br><span class="rc-badge">${esc(r.version_status)}</span></td>
              <td>${r.nlm_url ? `<a class="rc-nlm-link" href="${esc(r.nlm_url)}" target="_blank" rel="noopener">NIH/NLM ${esc(r.nlm_id)} ↗</a>` : '—'}</td>
              <td><button type="button" class="rc-btn" style="padding:0.35rem 0.65rem;font-size:12px;" data-copy-text="${esc(citeText)}" data-copy-label="Copy Cite">Copy Cite</button></td>
            </tr>`;
        })
        .join('');
    }

    const resetAndRender = () => {
      page = 1;
      renderLibrary();
    };

    searchEl?.addEventListener('input', resetAndRender);
    sortEl?.addEventListener('change', resetAndRender);
    nlmOnlyEl?.addEventListener('change', resetAndRender);
    canonicalOnlyEl?.addEventListener('change', resetAndRender);
    trackRadios.forEach((rad) => rad.addEventListener('change', resetAndRender));

    trackBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = btn.getAttribute('data-ux-track') || 'All';
        const target = trackRadios.find((r) => r.value === t);
        if (target) target.checked = true;
        resetAndRender();
        document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
      });
    });

    resetEl?.addEventListener('click', () => {
      if (searchEl) searchEl.value = '';
      if (nlmOnlyEl) nlmOnlyEl.checked = false;
      if (canonicalOnlyEl) canonicalOnlyEl.checked = false;
      if (sortEl) sortEl.value = 'new';
      const allRad = trackRadios.find((r) => r.value === 'All');
      if (allRad) allRad.checked = true;
      resetAndRender();
    });

    prevEl?.addEventListener('click', () => {
      if (page > 1) {
        page--;
        renderLibrary();
      }
    });

    nextEl?.addEventListener('click', () => {
      page++;
      renderLibrary();
    });

    gridBtn?.addEventListener('click', () => {
      resultsEl.classList.remove('is-list');
      gridBtn.setAttribute('aria-pressed', 'true');
      listBtn?.setAttribute('aria-pressed', 'false');
    });

    listBtn?.addEventListener('click', () => {
      resultsEl.classList.add('is-list');
      gridBtn?.setAttribute('aria-pressed', 'false');
      listBtn.setAttribute('aria-pressed', 'true');
    });

    exportBtn?.addEventListener('click', () => {
      const filtered = getFiltered();
      const text = filtered.map(formatCitation).join('\n\n');
      const blob = new Blob([text + '\n'], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'exergynet-citations.txt';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    document.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-copy-text]');
      if (!btn) return;
      const val = btn.getAttribute('data-copy-text') || '';
      const orig = btn.getAttribute('data-copy-label') || btn.textContent;
      try {
        await navigator.clipboard.writeText(val);
        btn.textContent = 'Copied';
        setTimeout(() => {
          btn.textContent = orig;
        }, 1400);
      } catch (_) {
        window.prompt('Copy citation/DOI:', val);
      }
    });

    renderLibrary();
  };

  const initRegistry = async () => {
    renderStaticCharts();

    const basePrefix = document.body.getAttribute('data-rc-base') || '';
    await initModernResearchCenter(basePrefix);

    const cardsEl = document.getElementById('rc-cards');
    const pillsEl = document.getElementById('rc-domain-pills');
    const searchEl = document.getElementById('rc-search');
    const qualEl = document.getElementById('rc-qual');
    const envEl = document.getElementById('rc-env');
    const nlmOnlyEl = document.getElementById('rc-nlm-only');
    const nlmSummaryEl = document.getElementById('rc-nlm-summary');
    const sortEl = document.getElementById('rc-sort');
    const countEl = document.getElementById('rc-count');
    const emptyEl = document.getElementById('rc-empty');
    const resetEl = document.getElementById('rc-reset');
    const featuredChartsEl = document.getElementById('rc-featured-charts');
    const heroKpisEl = document.getElementById('rc-hero-kpis');
    const domainsGridEl = document.getElementById('rc-domains-grid');
    const doiTableBodyEl = document.getElementById('rc-doi-table-body');

    const manifest = await loadJSONWithFallback('research-manifest-fallback', 'research/benchmark-index.json', basePrefix);
    const featuredCfg = await loadJSONWithFallback('rc-featured-fallback', 'research/featured-config.json', basePrefix);
    const nlmReg = await loadJSONWithFallback('rc-nlm-fallback', 'research/nlm-indexing-registry.json', basePrefix);

    if (!manifest || !Array.isArray(manifest.records)) return;

    if (nlmSummaryEl && nlmReg && typeof nlmReg.unique_indexed_catalog_records === 'number') {
      nlmSummaryEl.textContent = `${nlmReg.unique_indexed_catalog_records} records / ${nlmReg.unique_indexed_benchmark_families} benchmarks`;
    }

    const records = manifest.records.filter(
      (r) => r.disclosure_gate && r.disclosure_gate.order_m_cleared === true && r.disclosure_gate.publication_authorized === true
    );

    if (heroKpisEl && featuredCfg && Array.isArray(featuredCfg.hero_kpis)) {
      heroKpisEl.innerHTML = featuredCfg.hero_kpis
        .map(
          (k) => `
          <a class="rc-kpi-cell" href="${esc(basePrefix + k.url)}">
            <div class="rc-kpi-num">${esc(k.value)}</div>
            <div class="rc-kpi-lbl">${esc(k.label)}</div>
            <div class="rc-kpi-ctx">${esc(k.context)}</div>
          </a>`
        )
        .join('');
    }

    if (featuredChartsEl) {
      const featuredWithCharts = records
        .filter((r) => r.featured && r.chart)
        .sort((a, b) => (a.featured_order || 99) - (b.featured_order || 99))
        .slice(0, 4);
      featuredChartsEl.innerHTML = featuredWithCharts.map((r) => renderChartHTML(r.chart)).join('');
    }

    if (domainsGridEl && Array.isArray(manifest.domains)) {
      domainsGridEl.innerHTML = manifest.domains
        .map(
          (d) => `
          <article class="rc-card">
            <div class="rc-card-top">
              <span class="rc-id">${esc(d.record_count)} ${d.record_count === 1 ? 'record' : 'records'}</span>
              <span class="rc-badge">Active Domain</span>
            </div>
            <h3 class="rc-card-title">${esc(d.name)}</h3>
            <p class="rc-card-summary">${esc(d.description)}</p>
            <div class="rc-card-foot">
              <button type="button" class="rc-link" style="background:none;border:0;padding:0;cursor:pointer;" data-select-domain="${esc(d.name)}">Filter domain →</button>
            </div>
          </article>`
        )
        .join('');

      domainsGridEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-select-domain]');
        if (!btn) return;
        const dom = btn.getAttribute('data-select-domain');
        if (pillsEl) {
          pillsEl.querySelectorAll('.rc-pill').forEach((p) => {
            p.classList.toggle('is-active', p.getAttribute('data-domain') === dom);
          });
        }
        activeDomain = dom;
        renderCards();
        document.getElementById('registry')?.scrollIntoView({ behavior: 'smooth' });
      });
    }

    if (doiTableBodyEl) {
      doiTableBodyEl.innerHTML = records
        .map((r) => {
          const z = (r.publications || []).find((p) => p.type === 'zenodo');
          const nlm = (r.publications || []).find((p) => p.type === 'nlm_catalog');
          const superseded = (r.version_history || []).filter((v) => v.status !== 'CANONICAL' && v.doi).map((v) => v.doi);
          return `
            <tr>
              <td><a class="rc-link" href="${esc(basePrefix + r.relative_url)}"><strong>${esc(r.benchmark_id)}</strong></a><br><span class="rc-card-meta">${esc(r.domain)}</span></td>
              <td>${esc(r.publication_date)}</td>
              <td>${z ? `<a class="rc-link" href="${esc(z.url)}" target="_blank" rel="noopener">${esc(z.doi)} ↗</a>` : 'Overview only'}</td>
              <td><code>${esc((z && z.concept_doi) || '—')}</code></td>
              <td>${nlm ? `<a class="rc-nlm-link" href="${esc(nlm.url)}" target="_blank" rel="noopener">${esc(nlm.nlm_dataset_id)} ↗</a>` : '—'}</td>
              <td><span class="rc-badge">${esc(r.qualification_badge)}</span>${superseded.length ? `<div class="rc-card-meta" style="margin-top:.3rem;">Consolidates: ${esc(superseded.join(', '))}</div>` : ''}</td>
            </tr>`;
        })
        .join('');
    }

    if (!cardsEl) return;

    let activeDomain = 'ALL';

    if (pillsEl) {
      const domains = Array.from(new Set(records.map((r) => r.domain)));
      pillsEl.innerHTML = ['ALL', ...domains]
        .map(
          (d) =>
            `<button type="button" class="rc-pill${d === 'ALL' ? ' is-active' : ''}" data-domain="${esc(d)}">${esc(
              d === 'ALL' ? `All (${records.length})` : d
            )}</button>`
        )
        .join('');
      pillsEl.addEventListener('click', (e) => {
        const b = e.target.closest('.rc-pill');
        if (!b) return;
        activeDomain = b.getAttribute('data-domain') || 'ALL';
        pillsEl.querySelectorAll('.rc-pill').forEach((p) => p.classList.toggle('is-active', p === b));
        renderCards();
      });
    }

    if (qualEl) {
      const quals = Array.from(new Set(records.map((r) => r.qualification_status))).sort();
      quals.forEach((q) => {
        const opt = document.createElement('option');
        opt.value = q;
        opt.textContent = q.replace(/_/g, ' ');
        qualEl.appendChild(opt);
      });
    }

    if (envEl) {
      const envs = Array.from(new Set(records.map((r) => r.environment))).sort();
      envs.forEach((env) => {
        const opt = document.createElement('option');
        opt.value = env;
        opt.textContent = env;
        envEl.appendChild(opt);
      });
    }

    const renderCards = () => {
      const q = (searchEl?.value || '').trim().toLowerCase();
      const qualFilter = qualEl?.value || '';
      const envFilter = envEl?.value || '';
      const nlmOnly = Boolean(nlmOnlyEl?.checked);
      const sortMode = sortEl?.value || 'featured';

      let filtered = records.filter((r) => {
        if (activeDomain !== 'ALL' && r.domain !== activeDomain) return false;
        if (qualFilter && r.qualification_status !== qualFilter) return false;
        if (envFilter && r.environment !== envFilter) return false;
        if (nlmOnly && !(r.publications || []).some((p) => p.type === 'nlm_catalog')) return false;
        if (q) {
          const hay = [
            r.benchmark_id,
            r.title,
            r.domain,
            r.public_summary,
            r.environment,
            r.qualification_badge,
            ...(r.evaluated_systems || []),
            ...(r.publications || []).map((p) => p.doi || p.nlm_dataset_id || ''),
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      filtered = filtered.slice().sort((a, b) => {
        if (sortMode === 'newest') {
          return b.publication_date.localeCompare(a.publication_date) || a.benchmark_id.localeCompare(b.benchmark_id);
        }
        if (sortMode === 'id_asc') {
          return a.benchmark_id.localeCompare(b.benchmark_id);
        }
        if (sortMode === 'id_desc') {
          return b.benchmark_id.localeCompare(a.benchmark_id);
        }
        const fa = a.featured ? a.featured_order || 99 : 999;
        const fb = b.featured ? b.featured_order || 99 : 999;
        if (fa !== fb) return fa - fb;
        return b.publication_date.localeCompare(a.publication_date);
      });

      if (countEl) {
        countEl.textContent = `${filtered.length} of ${records.length} verified public records`;
      }
      if (emptyEl) {
        emptyEl.hidden = filtered.length > 0;
      }

      cardsEl.innerHTML = filtered
        .map((r) => {
          const z = (r.publications || []).find((p) => p.type === 'zenodo');
          const nlm = (r.publications || []).find((p) => p.type === 'nlm_catalog');
          const verCount = (r.version_history || []).length;
          const isWarn =
            r.qualification_status === 'partial_qualification' ||
            r.qualification_status === 'analytical_readiness_only' ||
            r.publication_status === 'published_historical';
          return `
            <article class="rc-card">
              <div class="rc-card-top">
                <span class="rc-id">${esc(r.benchmark_id)}</span>
                <span class="rc-badge${isWarn ? ' rc-badge-warn' : ''}">${esc(r.qualification_badge)}</span>
              </div>
              <div class="rc-card-meta">${esc(r.domain)} · ${esc(r.publication_date)} · ${esc(r.environment)}</div>
              <h3 class="rc-card-title">${esc(r.title)}</h3>
              <p class="rc-card-summary">${esc(r.public_summary)}</p>
              ${nlm ? `<div><span class="rc-nlm-badge">Indexed in NIH/NLM Dataset Catalog</span></div>` : ''}
              <div class="rc-card-metric">
                <div class="rc-card-num">${esc(r.headline_metric.value)}</div>
                <div class="rc-card-mlabel">${esc(r.headline_metric.unit_label)}</div>
                <div class="rc-card-meta">${esc(r.headline_metric.context)}</div>
              </div>
              <div class="rc-card-foot">
                <span class="rc-card-meta">${
                  z
                    ? `<a class="rc-link" href="${esc(z.url)}" target="_blank" rel="noopener">DOI ↗</a>`
                    : 'Overview'
                }${nlm ? ` · <a class="rc-nlm-link" href="${esc(nlm.url)}" target="_blank" rel="noopener">NIH/NLM ↗</a>` : ''}${verCount > 1 ? ` · ${verCount} versions` : ''}</span>
                <a class="rc-link" href="${esc(basePrefix + r.relative_url)}">View research →</a>
              </div>
            </article>`;
        })
        .join('');
    };

    searchEl?.addEventListener('input', renderCards);
    qualEl?.addEventListener('change', renderCards);
    envEl?.addEventListener('change', renderCards);
    nlmOnlyEl?.addEventListener('change', renderCards);
    sortEl?.addEventListener('change', renderCards);
    resetEl?.addEventListener('click', () => {
      activeDomain = 'ALL';
      if (searchEl) searchEl.value = '';
      if (qualEl) qualEl.value = '';
      if (envEl) envEl.value = '';
      if (nlmOnlyEl) nlmOnlyEl.checked = false;
      if (sortEl) sortEl.value = 'featured';
      pillsEl?.querySelectorAll('.rc-pill').forEach((p) => {
        p.classList.toggle('is-active', p.getAttribute('data-domain') === 'ALL');
      });
      renderCards();
    });

    renderCards();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initRegistry);
  } else {
    initRegistry();
  }
})();
