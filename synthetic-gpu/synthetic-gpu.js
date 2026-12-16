'use strict';

(function () {
  const byId = (id) => document.getElementById(id);

  const fmt = (v, d = 2) =>
    v.toLocaleString('en-US', {
      minimumFractionDigits: d === 0 ? 0 : 0,
      maximumFractionDigits: d,
    });

  const money = (v) =>
    v.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    });

  function calc() {
    const nEl = byId('sge-n');
    const mEl = byId('sge-m');
    const vEl = byId('sge-v');
    const uEl = byId('sge-u');
    const cEl = byId('sge-c');
    if (!nEl || !mEl || !vEl || !uEl || !cEl) return;

    const rawN = Number(nEl.value);
    const n = Number.isFinite(rawN) ? Math.min(1e7, Math.max(1, Math.floor(rawN))) : 1;
    const rawM = Number(mEl.value);
    const m = Number.isFinite(rawM) ? Math.min(5, Math.max(1, rawM)) : 3.2691;
    const rawV = Number(vEl.value);
    const v = Number.isFinite(rawV) ? Math.max(0, rawV) : 0;
    const rawU = Number(uEl.value);
    const u = Number.isFinite(rawU) ? Math.min(100, Math.max(0, rawU)) / 100 : 0.75;
    const rawC = Number(cEl.value);
    const c = Number.isFinite(rawC) ? Math.max(0, rawC) : 0;

    const eff = n * m;
    const extra = n * (m - 1);
    const reductionPct = (1 - 1 / m) * 100;
    const annualHours = extra * 8760 * u;
    const annualValue = annualHours * v;
    const capitalValue = extra * c;

    byId('sge-ml').textContent = m.toFixed(4) + '×';
    byId('sge-ul').textContent = Math.round(u * 100) + '%';
    byId('sge-eff').textContent = fmt(eff, eff >= 100 ? 0 : 2);
    byId('sge-extra').textContent = fmt(extra, extra >= 100 ? 0 : 2);
    byId('sge-reduction').textContent = fmt(reductionPct, 2) + '%';
    byId('sge-hours').textContent = fmt(annualHours, 0);
    byId('sge-annual').textContent = money(annualValue);
    byId('sge-capital').textContent = money(capitalValue);

    const physEl = byId('sge-phys');
    const synEl = byId('sge-syn');
    const physPct = 100 / m;
    const synPct = 100 - physPct;
    if (physEl) physEl.style.width = physPct.toFixed(2) + '%';
    if (synEl) {
      synEl.style.width = synPct.toFixed(2) + '%';
      synEl.style.visibility = m <= 1.00005 ? 'hidden' : 'visible';
    }
  }

  function init() {
    const inputs = ['sge-n', 'sge-m', 'sge-v', 'sge-u', 'sge-c']
      .map(byId)
      .filter(Boolean);
    const presetBtns = Array.from(document.querySelectorAll('[data-sge-n]'));

    inputs.forEach((el) =>
      el.addEventListener('input', () => {
        presetBtns.forEach((b) => b.classList.remove('is-active'));
        calc();
      })
    );

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const n = btn.getAttribute('data-sge-n');
        const m = btn.getAttribute('data-sge-m');
        const u = btn.getAttribute('data-sge-u');
        const v = btn.getAttribute('data-sge-v');
        const c = btn.getAttribute('data-sge-c');
        if (n !== null) byId('sge-n').value = n;
        if (m !== null) byId('sge-m').value = m;
        if (u !== null) byId('sge-u').value = u;
        if (v !== null) byId('sge-v').value = v;
        if (c !== null) byId('sge-c').value = c;
        presetBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
        calc();
      });
    });

    calc();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
