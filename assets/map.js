/* Budapesti Békemag map page (/terkep/): pick a district or a venue, filter by rhythm.
   Every choice is in the address (#xiv, #inside), so a chosen district can be sent as a link.
   The venues stand in a grid under the map (Gergő, 2026-12-02: „3 hasábban vagy valami hasonló”);
   the side panel beside the map shows the intro, or a copy of the chosen venue's card. */
(function () {
  var svg = document.querySelector('.bpmap');
  if (!svg) { return; }
  var box = document.querySelector('.mapbox');
  var panel = document.querySelector('.mappanel');
  var names = JSON.parse(panel.getAttribute('data-names') || '{}');
  var intro = document.getElementById('mv-intro');
  var empty = document.getElementById('mv-empty');
  var back = panel.querySelector('.mv-back');
  var chosen = panel.querySelector('.mv-chosen');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.mvgrid .mv'));
  var tip = box.querySelector('.maptip');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-filter]'));
  var filter = '';

  function all(sel) { return Array.prototype.slice.call(svg.querySelectorAll(sel)); }
  function venueById(id) { return cards.filter(function (c) { return c.getAttribute('data-venue') === id; })[0]; }
  function phone() { return window.matchMedia('(max-width: 900px)').matches; }

  function mark(districtId, venueId) {
    all('.dist, .labels [data-d]').forEach(function (a) { a.classList.toggle('sel', !!districtId && a.getAttribute('data-d') === districtId); });
    // the chosen district's outline, over every neighbour
    var shape = districtId && svg.querySelector('.dist.sel .area');
    svg.querySelector('.selring').setAttribute('d', shape ? shape.getAttribute('d') : '');
    // pins and the venue names on the map light up with their venue or district
    all('.pin, .vname').forEach(function (a) {
      var id = a.getAttribute('data-v') || a.getAttribute('data-for');
      var c = venueById(id);
      var hit = venueId ? id === venueId : (!!districtId && !!c && c.getAttribute('data-district') === districtId);
      a.classList.toggle('sel', hit);
    });
    // everything else steps back; without a choice, whatever the rhythm filter leaves out
    all('.dist.on, .labels .on, .pin').forEach(function (a) {
      var back = districtId || venueId ? !a.classList.contains('sel') : !!filter && !a.classList.contains('r-' + filter);
      a.classList.toggle('dim', back);
    });
  }

  // the grid: the rhythm filter hides cards, the chosen venues are highlighted
  function grid(picked) {
    cards.forEach(function (c) {
      c.hidden = !!filter && !c.querySelector('.r-' + filter);
      var on = picked.indexOf(c) >= 0;
      c.classList.toggle('sel', on);
      if (on) { c.setAttribute('aria-current', 'true'); } else { c.removeAttribute('aria-current'); }
    });
  }

  // a copy of each chosen card in the side panel, without ids so the page keeps unique ones
  function copy(list) {
    chosen.innerHTML = '';
    list.forEach(function (c) {
      var cl = c.cloneNode(true);
      cl.removeAttribute('id'); cl.removeAttribute('aria-current'); cl.classList.remove('sel');
      Array.prototype.forEach.call(cl.querySelectorAll('[id]'), function (el) { el.removeAttribute('id'); });
      Array.prototype.forEach.call(cl.querySelectorAll('[data-when-empty]'), function (el) { el.removeAttribute('data-when-empty'); });
      chosen.appendChild(cl);
    });
  }

  function reset() {
    intro.hidden = false; empty.hidden = true; back.hidden = true;
    copy([]);
    grid([]);
    mark('', '');
  }

  function select(id, scroll) {
    if (!id) { reset(); return; }
    var venue = venueById(id);
    var district = venue ? venue.getAttribute('data-district') : id;
    var list = venue ? [venue] : cards.filter(function (c) { return c.getAttribute('data-district') === id; });
    if (!venue && !names[id]) { reset(); return; }
    setFilter('');
    intro.hidden = true; back.hidden = false;
    empty.hidden = list.length > 0;
    if (!list.length) { empty.querySelector('[data-empty-name]').textContent = names[id]; }
    copy(list);
    grid(list);
    mark(district, venue ? id : '');
    if (scroll && phone()) {
      (chosen.firstElementChild || empty).scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }

  function setFilter(r) {
    filter = r;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-filter') === r)); });
  }

  function fromHash(scroll) { select(decodeURIComponent(location.hash.slice(1)), scroll); }

  // clicks on districts and pins change the address; the address drives the page
  svg.addEventListener('click', function (ev) {
    var a = ev.target.closest('a');
    if (!a) { return; }
    ev.preventDefault();
    var id = a.getAttribute('href').slice(1);
    if (location.hash === '#' + id) { history.replaceState(null, '', location.pathname); reset(); return; }
    history.replaceState(null, '', '#' + id);
    select(id, true);
  });
  window.addEventListener('hashchange', function () { fromHash(true); });

  chips.forEach(function (c) {
    c.addEventListener('click', function () {
      var r = c.getAttribute('data-filter');
      history.replaceState(null, '', location.pathname);
      setFilter(filter === r ? '' : r);
      reset();
    });
  });
  panel.querySelector('[data-mapreset]').addEventListener('click', function () {
    history.replaceState(null, '', location.pathname);
    reset();
    box.scrollIntoView({behavior: 'smooth', block: 'start'});
  });

  // "Megosztom": the page address with the venue chosen (on phones the share sheet); one
  // listener for the grid and for the copies in the side panel
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('[data-maplink]');
    if (!b) { return; }
    var url = location.origin + location.pathname + '#' + b.getAttribute('data-maplink');
    var done = function () { b.textContent = 'Link kimásolva'; setTimeout(function () { b.textContent = 'Megosztom'; }, 2500); };
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
      navigator.share({title: document.title, url: url}).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(done);
    }
  });

  // the date tag under a pin: the first day that has not passed (Budapest time), also when the site was not rebuilt
  var today = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  all('.pin').forEach(function (pin) {
    var shown = false;
    Array.prototype.forEach.call(pin.querySelectorAll('.nextdate'), function (t) {
      var on = !shown && t.getAttribute('data-date') >= today;
      t.classList.toggle('show', on);
      shown = shown || on;
    });
  });

  // a small label under the mouse (computers only; on phones the tap opens the card)
  if (window.matchMedia('(hover: hover)').matches) {
    // the venue names stay hidden until the pointer is on their district or pin (Gergő, 2026-12-01)
    var hover = function (a) {
      var d = a && a.getAttribute('data-d'), v = a && a.getAttribute('data-v');
      all('.vname').forEach(function (t) {
        var id = t.getAttribute('data-for'), c = venueById(id);
        t.classList.toggle('hov', !!a && (v ? id === v : !!c && c.getAttribute('data-district') === d));
      });
    };
    svg.addEventListener('mousemove', function (ev) {
      var a = ev.target.closest('a');
      hover(a);
      if (!a) { tip.hidden = true; return; }
      var label = a.getAttribute('aria-label').split(': ');
      tip.innerHTML = '';
      var b = document.createElement('b'); b.textContent = label[0]; tip.appendChild(b);
      if (label[1]) { var s = document.createElement('span'); s.textContent = label.slice(1).join(': '); tip.appendChild(s); }
      var r = box.getBoundingClientRect();
      tip.style.left = (ev.clientX - r.left + 14) + 'px';
      tip.style.top = (ev.clientY - r.top + 14) + 'px';
      tip.hidden = false;
    });
    svg.addEventListener('mouseleave', function () { tip.hidden = true; hover(null); });
  }

  // the first choice waits for site.js (it runs after this file), which hides past evenings,
  // so the copy in the side panel never shows one
  if (document.readyState === 'complete') { fromHash(false); }
  else { document.addEventListener('DOMContentLoaded', function () { fromHash(false); }); }
})();
