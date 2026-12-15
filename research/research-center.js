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

  const loadManifest = async () => {
    const fallbackEl = document.getElementById('research-manifest-fallback');
    let manifest = null;
    if (fallbackEl && fallbackEl.textContent.trim()) {
      try {
        manifest = JSON.parse(fallbackEl.textContent);
      } catch (_) {}
    }

    const basePrefix = document.body.getAttribute('data-rc-base') || '';
    try {
      const resp = await fetch(`${basePrefix}research/benchmark-index.json`, { cache: 'no-cache' });
      if (resp.ok) {
        manifest = await resp.json();
      }
    } catch (_) {}

    let featuredCfg = null;
    try {
      const fresp = await fetch(`${basePrefix}research/featured-config.json`, { cache: 'no-cache' });
      if (fresp.ok) {
        featuredCfg = await fresp.json();
      }
    } catch (_) {}

    return { manifest, featuredCfg, basePrefix };
  };

  const initRegistry = async () => {
    renderStaticCharts();

    const cardsEl = document.getElementById('rc-cards');
    const pillsEl = document.getElementById('rc-domain-pills');
    const searchEl = document.getElementById('rc-search');
    const qualEl = document.getElementById('rc-qual');
    const envEl = document.getElementById('rc-env');
    const sortEl = document.getElementById('rc-sort');
    const countEl = document.getElementById('rc-count');
    const emptyEl = document.getElementById('rc-empty');
    const resetEl = document.getElementById('rc-reset');
    const featuredChartsEl = document.getElementById('rc-featured-charts');
    const heroKpisEl = document.getElementById('rc-hero-kpis');
    const domainsGridEl = document.getElementById('rc-domains-grid');
    const doiTableBodyEl = document.getElementById('rc-doi-table-body');

    const { manifest, featuredCfg, basePrefix } = await loadManifest();
    if (!manifest || !Array.isArray(manifest.records)) return;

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
              <td>${nlm ? `<a class="rc-link" href="${esc(nlm.url)}" target="_blank" rel="noopener">${esc(nlm.nlm_dataset_id)} ↗</a>` : '—'}</td>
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
      const sortMode = sortEl?.value || 'featured';

      let filtered = records.filter((r) => {
        if (activeDomain !== 'ALL' && r.domain !== activeDomain) return false;
        if (qualFilter && r.qualification_status !== qualFilter) return false;
        if (envFilter && r.environment !== envFilter) return false;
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
        // featured first, then newest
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
                }${verCount > 1 ? ` · ${verCount} versions` : ''}</span>
                <a class="rc-link" href="${esc(basePrefix + r.relative_url)}">View research →</a>
              </div>
            </article>`;
        })
        .join('');
    };

    searchEl?.addEventListener('input', renderCards);
    qualEl?.addEventListener('change', renderCards);
    envEl?.addEventListener('change', renderCards);
    sortEl?.addEventListener('change', renderCards);
    resetEl?.addEventListener('click', () => {
      activeDomain = 'ALL';
      if (searchEl) searchEl.value = '';
      if (qualEl) qualEl.value = '';
      if (envEl) envEl.value = '';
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
