/* Budapesti Békemag map page (/terkep/): pick a district or a venue, filter by rhythm.
   Every choice is in the address (#xiv, #inside), so a chosen district can be sent as a link. */
(function () {
  var svg = document.querySelector('.bpmap');
  if (!svg) { return; }
  var box = document.querySelector('.mapbox');
  var panel = document.querySelector('.mappanel');
  var names = JSON.parse(panel.getAttribute('data-names') || '{}');
  var intro = document.getElementById('mv-intro');
  var empty = document.getElementById('mv-empty');
  var back = panel.querySelector('.mv-back');
  var cards = Array.prototype.slice.call(panel.querySelectorAll('.mv-list .mv'));
  var tip = box.querySelector('.maptip');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip[data-filter]'));
  var filter = '';

  function all(sel) { return Array.prototype.slice.call(svg.querySelectorAll(sel)); }
  function venueById(id) { return cards.filter(function (c) { return c.getAttribute('data-venue') === id; })[0]; }

  function mark(districtId, venueId) {
    all('.dist').forEach(function (a) { a.classList.toggle('sel', !!districtId && a.getAttribute('data-d') === districtId); });
    // pins and the venue names on the map light up with their venue or district
    all('.pin, .vname').forEach(function (a) {
      var id = a.getAttribute('data-v') || a.getAttribute('data-for');
      var c = venueById(id);
      var hit = venueId ? id === venueId : (!!districtId && !!c && c.getAttribute('data-district') === districtId);
      a.classList.toggle('sel', hit);
    });
    svg.classList.toggle('has-sel', !!(districtId || venueId));
  }

  function show(list) {
    cards.forEach(function (c) { c.hidden = list.indexOf(c) < 0; });
  }

  function reset() {
    intro.hidden = false; empty.hidden = true; back.hidden = true;
    show(cards.filter(function (c) { return !filter || c.querySelector('.r-' + filter); }));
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
    show(list);
    mark(district, venue ? id : '');
    if (scroll && window.matchMedia('(max-width: 900px)').matches) {
      (list[0] || empty).scrollIntoView({behavior: 'smooth', block: 'start'});
    }
  }

  function setFilter(r) {
    filter = r;
    svg.setAttribute('data-filter', r);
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

  // "Link másolása": the page address with the venue chosen
  Array.prototype.forEach.call(document.querySelectorAll('[data-maplink]'), function (b) {
    b.addEventListener('click', function () {
      var url = location.origin + location.pathname + '#' + b.getAttribute('data-maplink');
      var done = function () { b.textContent = 'Link kimásolva'; setTimeout(function () { b.textContent = 'Link másolása'; }, 2500); };
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        navigator.share({title: document.title, url: url}).catch(function () {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(done);
      }
    });
  });

  // a small label under the mouse (computers only; on phones the tap opens the card)
  if (window.matchMedia('(hover: hover)').matches) {
    // the venue names stay hidden until the pointer is on their district or pin (Gergő, 2026-12-01)
    function hover(a) {
      var d = a && a.getAttribute('data-d'), v = a && a.getAttribute('data-v');
      all('.vname').forEach(function (t) {
        var id = t.getAttribute('data-for'), c = venueById(id);
        t.classList.toggle('hov', !!a && (v ? id === v : !!c && c.getAttribute('data-district') === d));
      });
    }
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

  fromHash(false);
})();
