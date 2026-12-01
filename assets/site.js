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
  // the newsletter form (Gergő, 2026-12-01): posts into the contact Google Form, so no page change and no Google screen.
  // The answer is sent with no-cors, so the browser cannot read Google's reply; a network failure offers the Google Form.
  each('[data-newsletter-form]', function (form) {
    var d = form.dataset;
    var err = form.querySelector('.nl-error');
    var other = form.querySelector('[name=heard_other_on]');
    var otherText = form.querySelector('[name=heard_other]');
    if (other && otherText) {
      other.addEventListener('change', function () { otherText.hidden = !other.checked; if (other.checked) { otherText.focus(); } });
    }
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
    // `Most nem szeretnék önkénteskedni` is ticked by default and excludes the teams (Gergő, 2026-12-01)
    var none = form.querySelector('[name=teams_none]');
    var teamBoxes = form.querySelectorAll('[name=teams]');
    if (none) {
      none.addEventListener('change', function () {
        if (none.checked) { Array.prototype.forEach.call(teamBoxes, function (b) { b.checked = false; }); }
      });
      Array.prototype.forEach.call(teamBoxes, function (b) {
        b.addEventListener('change', function () { none.checked = !form.querySelector('[name=teams]:checked'); });
      });
    }
    // the folded `Más kerület vagy település` part shows how many of its choices are taken
    var moreD = form.querySelector('.more-d'), moreN = moreD && moreD.querySelector('.more-n');
    function countMore() {
      var n = moreD.querySelectorAll('input:checked').length + (val('district_other') ? 1 : 0);
      moreN.textContent = n ? n + ' kiválasztva' : ''; moreN.hidden = !n;
    }
    if (moreD && moreN) { moreD.addEventListener('change', countMore); moreD.addEventListener('input', countMore); }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      // districts are chips since 2026-12-01; a town outside Budapest goes beside them, all in one answer
      var districts = checked('district'), outside = val('district_other');
      if (outside) { districts.push(outside); }
      var name = val('name'), email = val('email'), district = districts.join(', ');
      var heard = checked('heard'), follows = checked('follows');
      var heardOther = other && other.checked ? val('heard_other') : '';
      if (name.split(/\s+/).filter(Boolean).length < 2) { return fail('Kérjük, a teljes neved írd be (vezeték- és keresztnév).', form.querySelector('[name=name]')); }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { return fail('Kérjük, nézd meg az e-mail-címed: így nem érkezne meg a levél.', form.querySelector('[name=email]')); }
      if (!district) { return fail('Kérjük, jelöld be, melyik kerületben meditálnál (vagy írd be a településed).', form.querySelector('[data-need=district]')); }
      if (!heard.length && !heardOther) { return fail('Kérjük, jelöld be, honnan hallottál rólunk.', form.querySelector('[data-need=heard]')); }
      if (other && other.checked && !heardOther) { return fail('Kérjük, írd be, honnan hallottál rólunk.', otherText); }
      if (!follows.length) { return fail('Kérjük, jelöld be, hol követsz minket (vagy azt, hogy még sehol).', form.querySelector('[data-need=follows]')); }
      var progs = checked('prog'), wish = val('wish'), lines = [];
      if (progs.length) { lines.push('Szívesen jönnék: ' + progs.join(', ')); }
      if (wish) { lines.push(wish); }
      var p = new URLSearchParams();
      p.append(d.name, name);
      p.append(d.district, district);
      heard.forEach(function (v) { p.append(d.heard, v); });
      if (heardOther) { p.append(d.heard, '__other_option__'); p.append(d.heard + '.other_option_response', heardOther); }
      follows.forEach(function (v) { p.append(d.follows, v); });
      checked('teams').forEach(function (v) { p.append(d.teams, v); });
      if (lines.length) { p.append(d.programme, lines.join('\n')); }
      p.append(d.newsletter, d.no);
      p.append(d.email, email);
      p.append('pageHistory', '0,1');
      var btn = form.querySelector('[type=submit]');
      btn.disabled = true; btn.textContent = 'Küldöm…';
      fetch(d.action, {method: 'POST', mode: 'no-cors', body: p}).then(function () {
        form.hidden = true;
        var done = document.getElementById('koszonjuk');
        done.hidden = false; done.focus(); done.scrollIntoView({block: 'center', behavior: 'smooth'});
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Feliratkozom';
        err.innerHTML = 'Most nem sikerült elküldeni. Próbáld újra egy perc múlva, vagy <a href="' + d.fallback + '" rel="noopener">töltsd ki itt</a>.';
        err.hidden = false;
      });
    });
  });
})();
