'use strict';

(function () {
  function initTabs(groupSelector, panelAttr) {
    var groups = document.querySelectorAll(groupSelector);
    groups.forEach(function (group) {
      var btns = group.querySelectorAll('button[data-target]');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var target = btn.getAttribute('data-target');
          btns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          var container = group.closest('.ae-fig, .ae-section');
          if (!container) return;
          var panels = container.querySelectorAll('[' + panelAttr + ']');
          panels.forEach(function (p) {
            p.hidden = p.getAttribute(panelAttr) !== target;
          });
        });
      });
    });
  }

  function initTableFilters() {
    var filterGroups = document.querySelectorAll('[data-filter-table]');
    filterGroups.forEach(function (group) {
      var tableId = group.getAttribute('data-filter-table');
      var table = document.getElementById(tableId);
      if (!table) return;
      var btns = group.querySelectorAll('button[data-filter]');
      var rows = table.querySelectorAll('tbody tr');
      btns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var val = btn.getAttribute('data-filter');
          btns.forEach(function (b) {
            var active = b === btn;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          rows.forEach(function (row) {
            var cat = row.getAttribute('data-cat') || '';
            row.hidden = !(val === 'all' || cat.split(',').indexOf(val) !== -1);
          });
        });
      });
    });
  }

  function initTocSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('.ae-toc a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function (a) {
      var id = a.getAttribute('href').slice(1);
      var el = document.getElementById(id);
      if (el) map[id] = a;
    });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting && map[entry.target.id]) {
          links.forEach(function (a) { a.classList.remove('active'); });
          map[entry.target.id].classList.add('active');
        }
      });
    }, { rootMargin: '-20% 0px -68% 0px' });
    Object.keys(map).forEach(function (id) {
      observer.observe(document.getElementById(id));
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initTabs('[data-tab-group]', 'data-tab-panel');
    initTableFilters();
    initTocSpy();
  });
})();
