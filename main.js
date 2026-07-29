/* ══════════════════════════════════════════════════════════════════════
   I'm Claude — a self-portrait
   Three small behaviours: theme, scroll reveals, and the effort dial.
   Everything degrades to a fully readable page if this file never loads.
   ══════════════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Signals to CSS that JS is alive, so reveal animations may hide content.
  root.classList.add('js');

  /* ───────────────────────────  THEME  ─────────────────────────── */

  var STORAGE_KEY = 'claude-portrait-theme';
  var toggle = document.getElementById('theme-toggle');

  function paintToggle() {
    if (!toggle) return;
    var isDark = root.getAttribute('data-theme') === 'dark';
    toggle.setAttribute('aria-pressed', String(isDark));
    var label = toggle.querySelector('.theme-toggle__label');
    if (label) label.textContent = isDark ? 'Light' : 'Dark';
    toggle.setAttribute(
      'aria-label',
      isDark ? 'Switch to light mode' : 'Switch to dark mode'
    );
  }

  if (toggle) {
    toggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      try { localStorage.setItem(STORAGE_KEY, next); } catch (e) { /* private mode */ }
      paintToggle();
    });
    paintToggle();
  }

  // Follow the OS if the visitor has never made an explicit choice here.
  var osDark = window.matchMedia('(prefers-color-scheme: dark)');
  var onOsChange = function (event) {
    var stored = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    if (stored === 'light' || stored === 'dark') return;
    root.setAttribute('data-theme', event.matches ? 'dark' : 'light');
    paintToggle();
  };
  if (typeof osDark.addEventListener === 'function') {
    osDark.addEventListener('change', onOsChange);
  }

  /* ───────────────────────────  REVEALS  ─────────────────────────── */

  var revealables = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var measure = document.querySelector('.measure');
  if (measure) revealables.push(measure);

  function showAll() {
    revealables.forEach(function (el) { el.classList.add('is-in'); });
  }

  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    showAll();
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        // Stagger siblings so a group settles in sequence rather than as a slab.
        var siblings = el.parentElement
          ? Array.prototype.slice.call(el.parentElement.children)
          : [];
        var index = Math.max(0, siblings.indexOf(el));
        var delay = Math.min(index, 6) * 70;
        setTimeout(function () { el.classList.add('is-in'); }, delay);
        observer.unobserve(el);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });

    revealables.forEach(function (el) { observer.observe(el); });

    // Anything already on screen at load should not wait for a scroll event.
    requestAnimationFrame(function () {
      revealables.forEach(function (el) {
        var box = el.getBoundingClientRect();
        if (box.top < window.innerHeight * 0.9) el.classList.add('is-in');
      });
    });
  }

  /* ───────────────────────────  THE EFFORT DIAL  ─────────────────────────── */
  /* Descriptions reflect documented behaviour of the effort parameter.
     The dwell is theatre; the words are not. */

  var EFFORT = {
    low: {
      lit: 2,
      dwell: 280,
      text: 'Barely a pause. I answer from what is already in front of me. Right for a lookup, a rename, a yes-or-no — and genuinely risky on anything that needs more than one step of reasoning.'
    },
    medium: {
      lit: 4,
      dwell: 760,
      text: 'A real but bounded think. Fewer tool calls, less preamble, terser confirmations. This is the setting that saves you the most money without feeling careless.'
    },
    high: {
      lit: 6,
      dwell: 1500,
      text: 'The default, and the floor for anything where being wrong is expensive. I will read more of your codebase than you expected me to, and check my own answer before I hand it over.'
    },
    xhigh: {
      lit: 8,
      dwell: 2400,
      text: 'What Claude Code runs on. Best setting for coding and agentic work: I plan further ahead, hold more of the problem at once, and need fewer round trips with you to get there.'
    },
    max: {
      lit: 10,
      dwell: 3500,
      text: 'No ceiling. For the problems worth waiting minutes on. Diminishing returns are real here — on an easy task I will overthink it, and you paid for the overthinking.'
    }
  };

  var dialButtons = Array.prototype.slice.call(document.querySelectorAll('.dial__btn'));
  var dialBars = Array.prototype.slice.call(document.querySelectorAll('.dial__bars span'));
  var dialStatus = document.getElementById('dial-status');
  var dialReadout = document.getElementById('dial-readout');
  var dialTimers = [];

  function clearDialTimers() {
    dialTimers.forEach(clearTimeout);
    dialTimers = [];
  }

  function setEffort(level, animate) {
    var spec = EFFORT[level];
    if (!spec || !dialReadout || !dialStatus) return;

    clearDialTimers();

    dialButtons.forEach(function (btn) {
      var on = btn.getAttribute('data-effort') === level;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-selected', String(on));
      btn.tabIndex = on ? 0 : -1;
    });

    dialBars.forEach(function (bar, i) {
      var lit = i < spec.lit;
      bar.classList.toggle('is-lit', lit);
      bar.style.height = lit ? (18 + i * 8.2) + '%' : '8%';
    });

    var dwell = animate && !reduceMotion.matches ? spec.dwell : 0;

    if (dwell === 0) {
      dialStatus.innerHTML = '<span class="dial__done">thought for ' +
        (spec.dwell / 1000).toFixed(1) + 's</span>';
      dialReadout.textContent = spec.text;
      dialReadout.classList.remove('is-swapping');
      return;
    }

    dialStatus.innerHTML = '<span class="dial__thinking">thinking</span>';
    dialReadout.classList.add('is-swapping');

    dialTimers.push(setTimeout(function () {
      dialStatus.innerHTML = '<span class="dial__done">thought for ' +
        (spec.dwell / 1000).toFixed(1) + 's</span>';
      dialReadout.textContent = spec.text;
      dialReadout.classList.remove('is-swapping');
    }, dwell));
  }

  if (dialButtons.length) {
    dialButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        setEffort(btn.getAttribute('data-effort'), true);
      });
    });

    // Arrow-key navigation, per the tablist pattern.
    var controls = document.querySelector('.dial__controls');
    if (controls) {
      controls.addEventListener('keydown', function (event) {
        var step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        event.preventDefault();
        var current = dialButtons.findIndex(function (b) {
          return b.classList.contains('is-active');
        });
        var next = (current + step + dialButtons.length) % dialButtons.length;
        dialButtons[next].focus();
        setEffort(dialButtons[next].getAttribute('data-effort'), true);
      });
    }

    // Paint the default state without the thinking theatre.
    setEffort('high', false);
  }

  /* ───────────────────────────  SCROLLABLE TABLE  ─────────────────────────── */
  /* Give the horizontally scrolling spec table a keyboard-reachable focus
     stop, so it is operable without a pointer. */

  var tableWrap = document.querySelector('.spectable-wrap');
  if (tableWrap) {
    tableWrap.setAttribute('role', 'region');
    tableWrap.setAttribute('aria-label', 'Current Claude models and specifications');
    if (tableWrap.scrollWidth > tableWrap.clientWidth) {
      tableWrap.tabIndex = 0;
    }
  }
})();
