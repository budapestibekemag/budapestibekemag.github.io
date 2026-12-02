/* Budapesti Békemag public site: small live touches on a page that is rebuilt once a day.
   Today is always the Budapest day, so a missed rebuild never shows yesterday as upcoming. */
(function () {
  var tz = 'Europe/Budapest';
  var today = new Intl.DateTimeFormat('sv-SE', {timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
  function daysBetween(a, b) { return Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / 864e5); }
  function each(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }

  // upcoming items whose day has passed disappear; an emptied group goes with them
  each('[data-upcoming][data-date]', function (el) { if (el.getAttribute('data-date') < today) { el.hidden = true; } });
  each('[data-group]', function (g) { if (!g.querySelector('[data-date]:not([hidden])')) { g.hidden = true; } });
  each('[data-when-empty]', function (el) {
    var scope = document.querySelector(el.getAttribute('data-when-empty'));
    if (scope && !scope.querySelector('[data-date]:not([hidden])')) { el.hidden = false; }
  });

  // "Ma este", "Holnap", "3 nap múlva"
  each('[data-rel]', function (el) {
    var n = daysBetween(today, el.getAttribute('data-rel'));
    var t = n === 0 ? 'Ma este' : n === 1 ? 'Holnap' : (n > 1 && n < 7) ? n + ' nap múlva' : '';
    if (t) { el.textContent = t; el.hidden = false; }
  });

  // calendar: today and the past days
  each('.cal td[data-day]', function (td) {
    var d = td.getAttribute('data-day');
    if (d === today) { td.classList.add('today'); } else if (d < today) { td.classList.add('past'); }
  });

  // the daily 20:22 live meditation on YouTube
  var hm = new Intl.DateTimeFormat('en-GB', {timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false}).format(new Date());
  var mins = parseInt(hm.slice(0, 2), 10) * 60 + parseInt(hm.slice(3, 5), 10);
  var on = mins >= 20 * 60 && mins < 21 * 60;
  var text = on ? 'Most élőben: közös meditáció a YouTube-on' : mins < 20 * 60 ? 'Ma 20:22-kor élőben a YouTube-on' : 'Holnap 20:22-kor élőben a YouTube-on';
  each('[data-live-text]', function (el) { el.textContent = text; });
  each('[data-live]', function (el) { el.classList.toggle('on', on); });

  // share an evening's page
  each('[data-share]', function (b) {
    b.addEventListener('click', function () {
      var url = b.getAttribute('data-share');
      if (navigator.share) { navigator.share({title: document.title, url: url}).catch(function () {}); return; }
      if (navigator.clipboard) { navigator.clipboard.writeText(url).then(function () { b.textContent = 'Link kimásolva'; }); }
    });
  });
  each('[data-print]', function (b) { b.addEventListener('click', function () { window.print(); }); });
  // district chips scroll sideways on phones (2026-12-02): the right edge stops fading once the end is reached
  each('.chips.districts', function (c) {
    function edge() { c.classList.toggle('scrolled-end', c.scrollLeft + c.clientWidth >= c.scrollWidth - 2); }
    c.addEventListener('scroll', edge, {passive: true});
    window.addEventListener('resize', edge);
    edge();
  });
  // the phone menu (2026-12-02): a details element opens without JavaScript; here it reports its state and closes
  // on a tap outside, on Escape and after a page is chosen
  each('[data-more]', function (d) {
    var s = d.querySelector('summary');
    function sync() { s.setAttribute('aria-expanded', d.open ? 'true' : 'false'); }
    sync();
    d.addEventListener('toggle', sync);
    d.addEventListener('click', function (ev) { if (ev.target.closest && ev.target.closest('.more-panel a')) { d.open = false; } });
    document.addEventListener('click', function (ev) { if (d.open && !d.contains(ev.target)) { d.open = false; } });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && d.open) { d.open = false; s.focus(); }
    });
  });
  // the newsletter form (Gergő, 2026-12-01): posts into the contact Google Form, so no page change and no Google screen.
  // The answer is sent with no-cors, so the browser cannot read Google's reply; a network failure offers the Google Form.
  // Since 2026-12-02 evening whoever ticks a team is also signed up on the volunteer Google Form (a second post, the
  // way the volunteer page's own form posts). With `.nl-steps` the form has a second page that slides in sideways, and
  // only for whoever ticks `Szeretnél nálunk önkénteskedni?` on the first (Gergő, 2026-12-02 evening).
  each('[data-newsletter-form]', function (form) {
    var d = form.dataset;
    var err = form.querySelector('.nl-error');
    function checked(name) {
      return Array.prototype.map.call(form.querySelectorAll('[name=' + name + ']:checked'), function (i) { return i.value; });
    }
    function val(name) { var el = form.querySelector('[name=' + name + ']'); return el ? el.value.trim() : ''; }
    function fail(msg, el) {
      err.textContent = msg; err.hidden = false;
      if (el) { el.classList.add('bad'); el.focus ? el.focus() : null; el.scrollIntoView({block: 'center', behavior: 'smooth'}); }
    }
    form.addEventListener('input', function (ev) { ev.target.classList && ev.target.classList.remove('bad'); err.hidden = true; });
    form.addEventListener('change', function (ev) {
      var fs = ev.target.closest && ev.target.closest('fieldset'); if (fs) { fs.classList.remove('bad'); } err.hidden = true;
    });
    var teamBoxes = form.querySelectorAll('[name=teams]');
    // two pages (Gergő, 2026-12-02: „mintha lapoznék egyet”): the track slides, the window takes the page's height
    var stepsOn = form.classList.contains('nl-steps');
    var panels = Array.prototype.slice.call(form.querySelectorAll('.nl-step'));
    var view = form.querySelector('.nl-view');
    var at = 1;
    function fit() { if (stepsOn) { view.style.height = panels[at - 1].offsetHeight + 'px'; } }
    function go(n, quiet) {
      at = n;
      form.classList.toggle('at2', n === 2);
      panels.forEach(function (p, i) { p.inert = i + 1 !== n; });
      Array.prototype.forEach.call(form.querySelectorAll('[data-prog]'), function (s) {
        var k = +s.getAttribute('data-prog'); s.classList.toggle('on', k === n); s.classList.toggle('done', k < n);
      });
      fit();
      if (quiet) { return; }
      var top = form.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.35) { form.scrollIntoView({block: 'start', behavior: 'smooth'}); }
      panels[n - 1].focus({preventScroll: true});
    }
    if (stepsOn) {
      form.classList.add('stepping');
      panels.forEach(function (p) { p.tabIndex = -1; });
      go(1, true);
      if (window.ResizeObserver) { var ro = new ResizeObserver(fit); panels.forEach(function (p) { ro.observe(p); }); }
      else { window.addEventListener('resize', fit); }
      form.querySelector('[data-next]').addEventListener('click', function () { if (firstStep()) { go(2); } });
      form.querySelector('[data-prev]').addEventListener('click', function () { go(1); });
    }
    // the volunteer tick: `Tovább` instead of `Feliratkozom`, and the two-step bar on top
    var vol = form.querySelector('[name=volunteer]');
    function volSync() {
      var on = !!(vol && vol.checked);
      form.classList.toggle('vol', on);
      Array.prototype.forEach.call(form.querySelectorAll('.nl-step[data-step="1"] [data-next]'), function (x) { x.hidden = !on; });
      Array.prototype.forEach.call(form.querySelectorAll('.nl-step[data-step="1"] [data-send]'), function (x) { x.hidden = on; });
      fit();
    }
    if (vol && stepsOn) { vol.addEventListener('change', volSync); volSync(); }
    var volunteering = function () { return !!(vol && vol.checked); };
    // every required answer is on the first page
    function firstStep() {
      var name = val('name'), email = val('email');
      var bad = null;
      if (name.split(/\s+/).filter(Boolean).length < 2) { bad = ['Kérjük, a teljes neved írd be (vezeték- és keresztnév).', form.querySelector('[name=name]')]; }
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { bad = ['Kérjük, nézd meg az e-mail-címed: így nem érkezne meg a levél.', form.querySelector('[name=email]')]; }
      else if (!checked('district').length) { bad = ['Kérjük, jelöld be, melyik kerületben meditálnál.', form.querySelector('[data-need=district]')]; }
      else if (!checked('heard').length && !val('heard_other')) { bad = ['Kérjük, jelöld be vagy írd be, honnan hallottál rólunk.', form.querySelector('[data-need=heard]')]; }
      else if (!checked('follows').length) { bad = ['Kérjük, jelöld be, hol követsz minket (vagy azt, hogy még sehol).', form.querySelector('[data-need=follows]')]; }
      if (!bad) { return true; }
      if (stepsOn && at !== 1) { go(1, true); }
      fail(bad[0], bad[1]);
      return false;
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!firstStep()) { return; }
      if (stepsOn && at === 1 && volunteering()) { go(2); return; }  // Enter on the first page turns the page
      if (volunteering() && !form.querySelector('[name=teams]:checked')) {
        if (stepsOn && at !== 2) { go(2, true); }
        return fail('Kérjük, jelöld be, melyik csapatunkban segítenél (vagy lépj vissza, és vedd ki a pipát).', form.querySelector('[data-need=teams]'));
      }
      // every district and Szigetszentmiklós are chips (2026-12-01), all ticked ones go in one answer
      var districts = checked('district');
      var name = val('name'), email = val('email'), district = districts.join(', ');
      var heard = checked('heard'), follows = checked('follows');
      var heardOther = val('heard_other');  // the always visible `Egyéb:` field (2026-12-01)
      var progs = checked('prog'), wish = val('wish'), lines = [];
      if (progs.length) { lines.push('Szívesen jönnék: ' + progs.join(', ')); }
      if (wish) { lines.push(wish); }
      var p = new URLSearchParams();
      p.append(d.name, name);
      p.append(d.district, district);
      heard.forEach(function (v) { p.append(d.heard, v); });
      if (heardOther) { p.append(d.heard, '__other_option__'); p.append(d.heard + '.other_option_response', heardOther); }
      follows.forEach(function (v) { p.append(d.follows, v); });
      var picked = volunteering() ? Array.prototype.filter.call(teamBoxes, function (b) { return b.checked; }) : [];
      picked.forEach(function (b) { p.append(d.teams, b.value); });
      if (lines.length) { p.append(d.programme, lines.join('\n')); }
      p.append(d.newsletter, d.no);
      p.append(d.email, email);
      p.append('pageHistory', '0,1');
      var posts = [fetch(d.action, {method: 'POST', mode: 'no-cors', body: p})];
      // a ticked team is a volunteer signup too: the volunteer Google Form gets the name, the address, the districts as
      // the places, the teams and a note on where it came from; the phone is not asked here (Gergő: „Nem baj”)
      if (picked.length && d.vfAction) {
        var v = new URLSearchParams();
        v.append(d.vfName, name);
        v.append(d.vfEmail, email);
        districts.forEach(function (x) { v.append(d.vfPlaces, x); });
        picked.forEach(function (b) { v.append(d.vfTeams, b.getAttribute('data-vf')); });
        v.append(d.vfNote, d.vfText);
        v.append(d.vfNewsletter, d.vfNl);
        posts.push(fetch(d.vfAction, {method: 'POST', mode: 'no-cors', body: v}));
      }
      var btn = panels.length ? panels[at - 1].querySelector('[type=submit]') : form.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = 'Küldöm…';
      Promise.all(posts).then(function () {
        form.hidden = true;
        var done = document.getElementById('koszonjuk');
        var vt = done.querySelector('[data-vol-thanks]');
        if (vt) { vt.hidden = !picked.length; }
        done.hidden = false; done.focus(); done.scrollIntoView({block: 'center', behavior: 'smooth'});
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Feliratkozom';
        err.innerHTML = 'Most nem sikerült elküldeni. Próbáld újra egy perc múlva, vagy <a href="' + d.fallback + '" rel="noopener">töltsd ki itt</a>.';
        err.hidden = false;
      });
    });
  });
  // the volunteer form (Gergő, 2026-12-02): posts into the volunteer Google Form the same way. `Csak online tudok
  // segíteni` excludes the places; `Még nem` on the newsletter question opens the subscribe question (the form's
  // second page, so pageHistory 0,1)
  each('[data-volunteer-form]', function (form) {
    var d = form.dataset;
    var err = form.querySelector('.nl-error');
    function all(sel) { return Array.prototype.slice.call(form.querySelectorAll(sel)); }
    function checked(name) { return all('[name=' + name + ']:checked').map(function (i) { return i.value; }); }
    function val(name) { var el = form.querySelector('[name=' + name + ']'); return el ? el.value.trim() : ''; }
    function fail(msg, el) {
      err.textContent = msg; err.hidden = false;
      if (el) { el.classList.add('bad'); if (el.focus) { el.focus(); } el.scrollIntoView({block: 'center', behavior: 'smooth'}); }
    }
    form.addEventListener('input', function (ev) { if (ev.target.classList) { ev.target.classList.remove('bad'); } err.hidden = true; });
    form.addEventListener('change', function (ev) {
      var fs = ev.target.closest && ev.target.closest('fieldset'); if (fs) { fs.classList.remove('bad'); } err.hidden = true;
    });
    var online = form.querySelector('[name=places_online]');
    online.addEventListener('change', function () {
      if (online.checked) { all('[name=places]').forEach(function (b) { b.checked = false; }); }
    });
    all('[name=places]').forEach(function (b) {
      b.addEventListener('change', function () { if (b.checked) { online.checked = false; } });
    });
    var ask = form.querySelector('.vf-ask');
    all('[name=nl]').forEach(function (r) {
      r.addEventListener('change', function () { ask.hidden = checked('nl')[0] !== d.nlNo; });
    });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = val('name'), email = val('email'), phone = val('phone');
      var places = checked('places').concat(checked('places_online')), teams = checked('teams');
      if (name.split(/\s+/).filter(Boolean).length < 2) { return fail('Kérjük, a teljes neved írd be (vezeték- és keresztnév).', form.querySelector('[name=name]')); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { return fail('Kérjük, nézd meg az e-mail-címed: így nem érkezne meg a levél.', form.querySelector('[name=email]')); }
      if (!/^\+?[0-9][0-9 ()\/.-]{6,20}$/.test(phone)) { return fail('Kérjük, a telefonszámod számjegyekkel írd be, például +36 30 123 4567.', form.querySelector('[name=phone]')); }
      if (!places.length) { return fail('Kérjük, jelöld be, hol tudnál személyesen segíteni (vagy azt, hogy online segítenél).', form.querySelector('[data-need=places]')); }
      if (!teams.length) { return fail('Kérjük, jelöld be, melyik csapatban segítenél szívesen.', form.querySelector('[data-need=teams]')); }
      var p = new URLSearchParams();
      p.append(d.name, name);
      p.append(d.email, email);
      p.append(d.phone, phone);
      if (val('facebook')) { p.append(d.facebook, val('facebook')); }
      places.forEach(function (v) { p.append(d.places, v); });
      teams.forEach(function (v) { p.append(d.teams, v); });
      if (val('note')) { p.append(d.note, val('note')); }
      var nl = checked('nl')[0];
      if (nl) { p.append(d.newsletter, nl); }
      if (nl === d.nlNo) {
        if (checked('ask')[0]) { p.append(d.ask, checked('ask')[0]); }
        p.append('pageHistory', '0,1');
      }
      var btn = form.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = 'Küldöm…';
      fetch(d.action, {method: 'POST', mode: 'no-cors', body: p}).then(function () {
        form.hidden = true;
        var done = document.getElementById('koszonjuk');
        done.hidden = false; done.focus(); done.scrollIntoView({block: 'center', behavior: 'smooth'});
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Jelentkezem';
        err.innerHTML = 'Most nem sikerült elküldeni. Próbáld újra egy perc múlva, vagy <a href="' + d.fallback + '" rel="noopener">töltsd ki itt</a>.';
        err.hidden = false;
      });
    });
  });
})();

/* the host signup form on /hazigazdaknak/ (Gergő, 2026-12-02): posts into the host Google Form the way the volunteer
   form does (no-cors, so a network failure offers the Google Form). `Egyéb:` beside the places and the kind of place
   goes as the form's „Other”; `Még nem` on the newsletter question opens the subscribe question (pageHistory 0,1). */
(function () {
  Array.prototype.forEach.call(document.querySelectorAll('[data-host-form]'), function (form) {
    var d = form.dataset;
    var err = form.querySelector('.nl-error');
    function all(sel) { return Array.prototype.slice.call(form.querySelectorAll(sel)); }
    function checked(name) { return all('[name=' + name + ']:checked').map(function (i) { return i.value; }); }
    function val(name) { var el = form.querySelector('[name=' + name + ']'); return el ? el.value.trim() : ''; }
    function fail(msg, el) {
      err.textContent = msg; err.hidden = false;
      if (el) { el.classList.add('bad'); if (el.focus) { el.focus(); } el.scrollIntoView({block: 'center', behavior: 'smooth'}); }
    }
    form.addEventListener('input', function (ev) { if (ev.target.classList) { ev.target.classList.remove('bad'); } err.hidden = true; });
    form.addEventListener('change', function (ev) {
      var fs = ev.target.closest && ev.target.closest('fieldset, .hf-read'); if (fs) { fs.classList.remove('bad'); } err.hidden = true;
    });
    var ask = form.querySelector('.vf-ask');
    all('[name=nl]').forEach(function (r) {
      r.addEventListener('change', function () { ask.hidden = checked('nl')[0] !== d.nlNo; });
    });
    function withOther(p, key, values, other) {
      values.forEach(function (v) { p.append(key, v); });
      if (other) { p.append(key, '__other_option__'); p.append(key + '.other_option_response', other); }
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = val('name'), email = val('email'), phone = val('phone');
      var places = checked('places'), placesOther = val('places_other');
      var kind = checked('kind'), kindOther = val('kind_other'), seats = checked('seats')[0];
      if (name.split(/\s+/).filter(Boolean).length < 2) { return fail('Kérjük, a teljes neved írd be (vezeték- és keresztnév).', form.querySelector('[name=name]')); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { return fail('Kérjük, nézd meg az e-mail-címed: így nem érkezne meg a levél.', form.querySelector('[name=email]')); }
      if (!/^\+?[0-9][0-9 ()\/.-]{6,20}$/.test(phone)) { return fail('Kérjük, a telefonszámod számjegyekkel írd be, például +36 30 123 4567.', form.querySelector('[name=phone]')); }
      if (!places.length && !placesOther) { return fail('Kérjük, jelöld be, melyik kerületben van a hely (vagy írd be a települést).', form.querySelector('[data-need=places]')); }
      if (!kind.length && !kindOther) { return fail('Kérjük, jelöld be vagy írd be, milyen hely.', form.querySelector('[data-need=kind]')); }
      if (!seats) { return fail('Kérjük, jelöld be, nagyjából hány ember fér el ülve.', form.querySelector('[data-need=seats]')); }
      if (!checked('read').length) { return fail('Kérjük, olvasd el a házigazda-vállalást, és jelöld be, hogy elolvastad.', form.querySelector('[data-need=read]')); }
      var p = new URLSearchParams();
      p.append(d.name, name);
      p.append(d.email, email);
      p.append(d.phone, phone);
      withOther(p, d.places, places, placesOther);
      withOther(p, d.kind, kind, kindOther);
      p.append(d.seats, seats);
      checked('days').forEach(function (v) { p.append(d.days, v); });
      if (checked('rhythm')[0]) { p.append(d.rhythm, checked('rhythm')[0]); }
      if (val('note')) { p.append(d.note, val('note')); }
      checked('read').forEach(function (v) { p.append(d.read, v); });
      var nl = checked('nl')[0];
      if (nl) { p.append(d.newsletter, nl); }
      if (nl === d.nlNo) {
        if (checked('ask')[0]) { p.append(d.ask, checked('ask')[0]); }
        p.append('pageHistory', '0,1');
      }
      var btn = form.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = 'Küldöm…';
      fetch(d.action, {method: 'POST', mode: 'no-cors', body: p}).then(function () {
        form.hidden = true;
        var done = document.getElementById('koszonjuk');
        done.hidden = false; done.focus(); done.scrollIntoView({block: 'center', behavior: 'smooth'});
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Jelentkezem házigazdának';
        err.innerHTML = 'Most nem sikerült elküldeni. Próbáld újra egy perc múlva, vagy <a href="' + d.fallback + '" rel="noopener">töltsd ki itt</a>.';
        err.hidden = false;
      });
    });
  });
})();
