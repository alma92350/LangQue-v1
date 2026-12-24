/*! Làng Quê. Copyright (c) 2026 Ly Thanh Phan. All rights reserved. See index.html and LICENSE. */
// The start check of the split build (ADR-009). tools/build.mjs stamps the two placeholders and loads this file before the others.
// The other script files only register themselves here. Nothing of the game runs until every one of them has, all from this same
// build (the style sheet is one of them); otherwise the message in index.html is shown and nothing (the save included) is touched.
(function () {
  'use strict';
  var ID = '0.0.0-bc7bf1687c';
  /** @type {string[]} */
  var EXPECTED = JSON.parse('["style","rules","words","art-base","art-shared","art-mekong","art-sapa","art-halong","art-hue","screen","app"]');
  /** @type {Record<string, { id: string, factory: (shared: object) => void }>} */
  var registry = Object.create(null);
  var state = 'wait';

  function show(reason) {
    var el = document.getElementById('bootfail');
    if (!el) return;
    el.style.animation = 'none';
    el.style.visibility = 'visible';
    el.setAttribute('data-reason', reason);
  }

  /** @param {boolean} last no more files are coming, so what is missing now stays missing */
  function start(last) {
    if (state !== 'wait') return;
    var names = Object.keys(registry);
    if (names.some(function (n) { return registry[n].id !== ID; })) { state = 'failed'; show('version'); return; }
    var missing = EXPECTED.filter(function (n) { return !(n in registry); });
    if (missing.length) { if (last) show('missing ' + missing.join(' ')); return; }
    state = 'started';
    var message = document.getElementById('bootfail');
    if (message) message.hidden = true;
    var shared = {};
    try {
      EXPECTED.forEach(function (n) { registry[n].factory(shared); });
    } catch (e) {
      if (message) message.hidden = false;
      show('error');
      throw e;
    }
    if (message) message.remove();
  }

  Object.defineProperty(window, 'LQ', {
    value: Object.freeze({
      chunk: function (name, id, factory) {
        registry[name] = { id: id, factory: factory };
        start(false);
      },
    }),
  });
  window.addEventListener('load', function () { start(true); });
})();
