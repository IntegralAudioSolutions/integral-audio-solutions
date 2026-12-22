/* =====================================================
   Languages (same rules as asapsfx.com)
   English stays written in the HTML. Every other language
   is one file, lang/<code>.json, using the same numbers as
   lang/en.json.

   How a language is chosen, first match wins:
     1. ?lang=fr in the address
     2. the visitor's own choice, remembered on this device
     3. the languages their browser asks for, in order
        (an English one stops the search)
     4. English

   To add a language: add lang/<code>.json, then one line
   in LANGS below. If you change English wording in a page,
   change it in lang/en.json too, or that line stays English.
   ===================================================== */
(function () {
  'use strict';
  var LANGS = { en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', 'pt-BR': 'Português (Brasil)', nl: 'Nederlands', sv: 'Svenska', fi: 'Suomi', pl: 'Polski', tr: 'Türkçe', uk: 'Українська' };
  var root = new URL('..', document.currentScript.src).href;   /* works from / and /pages/ */

  function match(tag) {
    var base = String(tag || '').toLowerCase().split('-')[0];
    if (base === 'pt') base = 'pt-BR';
    return LANGS[base] ? base : null;
  }
  function saved() { try { return localStorage.getItem('iasLang'); } catch (e) { return null; } }
  function save(v) { try { localStorage.setItem('iasLang', v); } catch (e) { /* storage blocked */ } }
  function detect() {
    var q = match(new URLSearchParams(location.search).get('lang'));
    if (q) { save(q); return q; }
    var s = saved();
    if (LANGS[s]) return s;
    var prefs = navigator.languages || [navigator.language];
    for (var i = 0; i < prefs.length; i++) { var m = match(prefs[i]); if (m) return m; }
    return 'en';
  }

  var lang = detect();
  var html = document.documentElement;

  /* The discreet capsule, bottom right */
  function capsule() {
    var box = document.createElement('label');
    box.className = 'lang-capsule';
    box.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>' +
      '<span>' + lang.split('-')[0].toUpperCase() + '</span><select aria-label="Language"></select>';
    var sel = box.querySelector('select');
    Object.keys(LANGS).forEach(function (code) {
      sel.add(new Option(LANGS[code], code, false, code === lang));
    });
    sel.addEventListener('change', function () {
      save(sel.value);
      var u = new URL(location.href);
      u.searchParams.delete('lang');
      location.replace(u.href);
      if (u.href === location.href) location.reload();
    });
    document.body.appendChild(box);
  }

  /* Walk the page the same way lang/en.json was made */
  var INLINE = /^(STRONG|EM|B|I|BR|SPAN|SUP|SUB)$/;
  var SKIP = /^(SCRIPT|STYLE|SVG|CANVAS|NOSCRIPT|SELECT)$/i;
  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
  function key(s) { return norm(s).replace(/(class="footer-year">)\d{4}/, '$12026'); }
  function inlineOnly(el) {
    return Array.prototype.every.call(el.children, function (c) { return INLINE.test(c.tagName) && inlineOnly(c); });
  }
  function walk(el, map) {
    if (SKIP.test(el.tagName)) return;
    var ownText = Array.prototype.some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    if (ownText && inlineOnly(el)) {
      var v = map[key(el.innerHTML)];
      if (v) el.innerHTML = v.replace('>2026<', '>' + new Date().getFullYear() + '<');
      return;
    }
    Array.prototype.slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 1) walk(n, map);
      else if (n.nodeType === 3 && map[norm(n.textContent)]) n.textContent = ' ' + map[norm(n.textContent)] + ' ';
    });
  }

  function show() { html.classList.remove('i18n-wait'); }
  function get(code) {
    return fetch(root + 'lang/' + code + '.json', { cache: 'no-cache' }).then(function (r) { return r.json(); });
  }
  var ready = new Promise(function (done) {
    if (document.readyState !== 'loading') done();
    else document.addEventListener('DOMContentLoaded', done);
  });

  ready.then(capsule);
  if (lang === 'en') return;

  html.classList.add('i18n-wait');          /* hide briefly so English doesn't flash */
  setTimeout(show, 1500);
  Promise.all([get('en'), get(lang), ready]).then(function (all) {
    var map = {};
    Object.keys(all[0]).forEach(function (id) { if (all[1][id]) map[all[0][id]] = all[1][id]; });
    html.lang = lang;
    walk(document.body, map);
    document.querySelectorAll('[placeholder], [aria-label]').forEach(function (el) {
      ['placeholder', 'aria-label'].forEach(function (a) {
        var v = map[el.getAttribute(a)];
        if (v) el.setAttribute(a, v);
      });
    });
    show();
  }).catch(show);
})();
