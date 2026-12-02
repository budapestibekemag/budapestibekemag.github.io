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
  // the site's two forms (Gergő, 2026-12-01 and 12-02) post into Google Forms with no-cors, so no page change and no
  // Google screen; the browser cannot read Google's reply, and a network failure offers the Google Form instead.
  // Both have a second page that slides in sideways (`.nl-steps`, Gergő: „mintha lapoznék egyet”), and only when the
  // first page asks for it: the newsletter form after `Szeretnél nálunk önkénteskedni?` (the team cards), the volunteer
  // form after `Még nem` + `Szívesen feliratkozom` (the newsletter questions). Either way both Google Forms get the same
  // data (Gergő, 2026-12-02 late evening: „így konzisztens lesz az egész”).
  function formKit(form) {
    var err = form.querySelector('.nl-error');
    var k = {};
    k.all = function (sel) { return Array.prototype.slice.call(form.querySelectorAll(sel)); };
    k.checked = function (name) { return k.all('[name=' + name + ']:checked').map(function (i) { return i.value; }); };
    k.val = function (name) { var el = form.querySelector('[name=' + name + ']'); return el ? el.value.trim() : ''; };
    k.fail = function (msg, el) {
      err.textContent = msg; err.hidden = false;
      if (el) { el.classList.add('bad'); if (el.focus) { el.focus(); } el.scrollIntoView({block: 'center', behavior: 'smooth'}); }
      return false;
    };
    form.addEventListener('input', function (ev) { if (ev.target.classList) { ev.target.classList.remove('bad'); } err.hidden = true; });
    form.addEventListener('change', function (ev) {
      var fs = ev.target.closest && ev.target.closest('fieldset'); if (fs) { fs.classList.remove('bad'); } err.hidden = true;
    });
    // the pages: `cond()` says whether the first page leads on; `first()` checks the first page before turning
    var panels = k.all('.nl-step'), view = form.querySelector('.nl-view');
    k.at = 1;
    k.steps = panels.length === 2;
    function fit() { if (k.steps) { view.style.height = panels[k.at - 1].offsetHeight + 'px'; } }
    k.go = function (n, quiet) {
      k.at = n;
      form.classList.toggle('at2', n === 2);
      panels.forEach(function (p, i) { p.inert = i + 1 !== n; });
      k.all('[data-prog]').forEach(function (s) {
        var m = +s.getAttribute('data-prog'); s.classList.toggle('on', m === n); s.classList.toggle('done', m < n);
      });
      fit();
      if (quiet) { return; }
      var top = form.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * 0.35) { form.scrollIntoView({block: 'start', behavior: 'smooth'}); }
      panels[n - 1].focus({preventScroll: true});
    };
    k.pages = function (cond, first, onNext) {
      if (!k.steps) { return; }
      form.classList.add('stepping');
      panels.forEach(function (p) { p.tabIndex = -1; });
      k.cond = cond;
      k.sync = function () {
        var on = cond();
        k.all('.nl-step[data-step="1"] [data-next]').forEach(function (x) { x.hidden = !on; });
        k.all('.nl-step[data-step="1"] [data-send]').forEach(function (x) { x.hidden = on; });
        fit();
      };
      k.go(1, true);
      k.sync();
      form.addEventListener('change', k.sync);
      if (window.ResizeObserver) { var ro = new ResizeObserver(fit); panels.forEach(function (p) { ro.observe(p); }); }
      else { window.addEventListener('resize', fit); }
      k.next = function () { if (first()) { if (onNext) { onNext(); } k.go(2); } };
      form.querySelector('[data-next]').addEventListener('click', k.next);
      form.querySelector('[data-prev]').addEventListener('click', function () { k.go(1); });
    };
    // a page's check failed while the other page shows: turn back to it first
    k.on = function (page) { if (k.steps && k.at !== page) { k.go(page, true); } };
    k.send = function (posts, label, after) {
      var btn = (panels.length ? panels[k.at - 1] : form).querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = 'Küldöm…';
      Promise.all(posts).then(function () {
        form.hidden = true;
        var done = document.getElementById('koszonjuk');
        if (after) { after(done); }
        done.hidden = false; done.focus(); done.scrollIntoView({block: 'center', behavior: 'smooth'});
      }).catch(function () {
        btn.disabled = false; btn.textContent = label;
        err.innerHTML = 'Most nem sikerült elküldeni. Próbáld újra egy perc múlva, vagy <a href="' + form.dataset.fallback + '" rel="noopener">töltsd ki itt</a>.';
        err.hidden = false;
      });
    };
    return k;
  }
  function post(action, body) { return fetch(action, {method: 'POST', mode: 'no-cors', body: body}); }
  var NAME_BAD = 'Kérjük, a teljes neved írd be (vezeték- és keresztnév).';
  var EMAIL_BAD = 'Kérjük, nézd meg az e-mail-címed: így nem érkezne meg a levél.';
  function fullName(v) { return v.split(/\s+/).filter(Boolean).length >= 2; }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v); }
  // the newsletter questions both forms ask; false after showing what is missing
  function newsletterOk(form, k, page) {
    if (!k.checked('district').length) { k.on(page); return k.fail('Kérjük, jelöld be, melyik kerületben meditálnál.', form.querySelector('[data-need=district]')); }
    if (!k.checked('heard').length && !k.val('heard_other')) { k.on(page); return k.fail('Kérjük, jelöld be vagy írd be, honnan hallottál rólunk.', form.querySelector('[data-need=heard]')); }
    if (!k.checked('follows').length) { k.on(page); return k.fail('Kérjük, jelöld be, hol követsz minket (vagy azt, hogy még sehol).', form.querySelector('[data-need=follows]')); }
    return true;
  }
  // the contact Google Form's answer from those questions; `d` holds its entry ids under the prefix `p`
  function contactAnswer(k, d, p, name, email, teams) {
    function id(key) { return d[p ? p + key.charAt(0).toUpperCase() + key.slice(1) : key]; }
    var progs = k.checked('prog'), wish = k.val('wish'), lines = [];
    if (progs.length) { lines.push('Szívesen jönnék: ' + progs.join(', ')); }
    if (wish) { lines.push(wish); }
    var q = new URLSearchParams();
    q.append(id('name'), name);
    q.append(id('district'), k.checked('district').join(', '));
    k.checked('heard').forEach(function (v) { q.append(id('heard'), v); });
    var other = k.val('heard_other');  // the always visible `Egyéb:` field (2026-12-01)
    if (other) { q.append(id('heard'), '__other_option__'); q.append(id('heard') + '.other_option_response', other); }
    k.checked('follows').forEach(function (v) { q.append(id('follows'), v); });
    teams.forEach(function (v) { q.append(id('teams'), v); });
    if (lines.length) { q.append(id('programme'), lines.join('\n')); }
    q.append(id('newsletter'), id('no'));
    q.append(id('email'), email);
    q.append('pageHistory', '0,1');
    return q;
  }

  each('[data-newsletter-form]', function (form) {
    var d = form.dataset, k = formKit(form);
    var vol = form.querySelector('[name=volunteer]');
    var teamBoxes = k.all('[name=teams]');
    function volunteering() { return !!(vol && vol.checked); }
    function first() {
      if (!fullName(k.val('name'))) { k.on(1); return k.fail(NAME_BAD, form.querySelector('[name=name]')); }
      if (!emailOk(k.val('email'))) { k.on(1); return k.fail(EMAIL_BAD, form.querySelector('[name=email]')); }
      return newsletterOk(form, k, 1);
    }
    k.pages(volunteering, first);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!first()) { return; }
      if (k.steps && k.at === 1 && volunteering()) { k.next(); return; }  // Enter on the first page turns the page
      var picked = volunteering() ? teamBoxes.filter(function (b) { return b.checked; }) : [];
      if (volunteering() && !picked.length) {
        k.on(2);
        return k.fail('Kérjük, jelöld be, melyik csapatunkban segítenél (vagy lépj vissza, és vedd ki a pipát).', form.querySelector('[data-need=teams]'));
      }
      var name = k.val('name'), email = k.val('email');
      var posts = [post(d.action, contactAnswer(k, d, '', name, email, picked.map(function (b) { return b.value; })))];
      // a ticked team is a volunteer signup too: the volunteer Google Form gets the name, the address, the districts as
      // the places, the teams and a note on where it came from; the phone is not asked here (Gergő: „Nem baj”)
      if (picked.length && d.vfAction) {
        var v = new URLSearchParams();
        v.append(d.vfName, name);
        v.append(d.vfEmail, email);
        k.checked('district').forEach(function (x) { v.append(d.vfPlaces, x); });
        picked.forEach(function (b) { v.append(d.vfTeams, b.getAttribute('data-vf')); });
        v.append(d.vfNote, d.vfText);
        v.append(d.vfNewsletter, d.vfNl);
        posts.push(post(d.vfAction, v));
      }
      k.send(posts, 'Feliratkozom', function (done) {
        var vt = done.querySelector('[data-vol-thanks]'); if (vt) { vt.hidden = !picked.length; }
      });
    });
  });

  // the volunteer form: `Online szeretnék segíteni` excludes the places; `Még nem` on the newsletter question opens the
  // subscribe question, and `Szívesen feliratkozom` leads on to the newsletter page, whose answer also goes into the
  // contact Google Form like a newsletter signup of /hirlevel/
  each('[data-volunteer-form]', function (form) {
    var d = form.dataset, k = formKit(form);
    var online = form.querySelector('[name=places_online]');
    online.addEventListener('change', function () {
      if (online.checked) { k.all('[name=places]').forEach(function (b) { b.checked = false; }); }
    });
    k.all('[name=places]').forEach(function (b) {
      b.addEventListener('change', function () { if (b.checked) { online.checked = false; } });
    });
    var ask = form.querySelector('.vf-ask');
    k.all('[name=nl]').forEach(function (r) {
      r.addEventListener('change', function () { ask.hidden = k.checked('nl')[0] !== d.nlNo; });
    });
    function subscribing() { return k.checked('nl')[0] === d.nlNo && k.checked('ask')[0] === d.askYes; }
    function first() {
      if (!fullName(k.val('name'))) { k.on(1); return k.fail(NAME_BAD, form.querySelector('[name=name]')); }
      if (!emailOk(k.val('email'))) { k.on(1); return k.fail(EMAIL_BAD, form.querySelector('[name=email]')); }
      if (!/^\+?[0-9][0-9 ()\/.-]{6,20}$/.test(k.val('phone'))) { k.on(1); return k.fail('Kérjük, a telefonszámod számjegyekkel írd be, például +36 30 123 4567.', form.querySelector('[name=phone]')); }
      if (!k.checked('places').concat(k.checked('places_online')).length) { k.on(1); return k.fail('Kérjük, jelöld be, hol tudnál személyesen segíteni (vagy azt, hogy online segítenél).', form.querySelector('[data-need=places]')); }
      if (!k.checked('teams').length) { k.on(1); return k.fail('Kérjük, jelöld be, melyik csapatban segítenél szívesen.', form.querySelector('[data-need=teams]')); }
      return true;
    }
    // the places someone helps at are a good first guess for where they would meditate
    function prefill() {
      if (k.checked('district').length) { return; }
      var chosen = k.checked('places');
      k.all('[name=district]').forEach(function (b) { if (chosen.indexOf(b.value) >= 0) { b.checked = true; } });
    }
    k.pages(subscribing, first, prefill);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!first()) { return; }
      if (k.steps && k.at === 1 && subscribing()) { k.next(); return; }
      if (subscribing() && !newsletterOk(form, k, 2)) { return; }
      var name = k.val('name'), email = k.val('email');
      var p = new URLSearchParams();
      p.append(d.name, name);
      p.append(d.email, email);
      p.append(d.phone, k.val('phone'));
      if (k.val('facebook')) { p.append(d.facebook, k.val('facebook')); }
      k.checked('places').concat(k.checked('places_online')).forEach(function (v) { p.append(d.places, v); });
      k.checked('teams').forEach(function (v) { p.append(d.teams, v); });
      if (k.val('note')) { p.append(d.note, k.val('note')); }
      var nl = k.checked('nl')[0];
      if (nl) { p.append(d.newsletter, nl); }
      if (nl === d.nlNo) {
        if (k.checked('ask')[0]) { p.append(d.ask, k.checked('ask')[0]); }
        p.append('pageHistory', '0,1');
      }
      var posts = [post(d.action, p)];
      if (subscribing() && d.cfAction) {
        var teams = k.all('[name=teams]:checked').map(function (b) { return b.getAttribute('data-cf'); });
        posts.push(post(d.cfAction, contactAnswer(k, d, 'cf', name, email, teams)));
      }
      k.send(posts, 'Jelentkezem');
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
