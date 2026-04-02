/* ═══════════════════════════════════════
   Aufnahmezustand.at – Die Fotobox
   Main JavaScript · v4.0
   ═══════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {

  /* ── Particles ── */
  const particlesEl = document.getElementById('particles');
  if (particlesEl) {
    const colors = ['#D4AF37','#8B5CF6','#EC4899','#38BDF8','#2DD4BF','#FB923C','#A3E635','#FB7185'];
    for (let i = 0; i < 25; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      const size = Math.random() * 5 + 2;
      p.style.cssText = `width:${size}px;height:${size}px;left:${Math.random()*100}%;background:${colors[i%colors.length]};animation-duration:${Math.random()*15+12}s;animation-delay:${Math.random()*15}s`;
      particlesEl.appendChild(p);
    }
  }
  /* Confetti removed – caused colored stripes on some devices */


  /* ── Nav scroll ── */
  const nav = document.getElementById('nav');
  if (nav) {
    window.addEventListener('scroll', () => nav.classList.toggle('scrolled', window.scrollY > 30), { passive: true });
  }

  /* ── Scroll reveal ── */
  const revealObs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
  }, { threshold: 0.05, rootMargin: '0px 0px -10px 0px' });
  document.querySelectorAll('.reveal').forEach(el => revealObs.observe(el));

  /* ── Counter animation ── */
  let countersAnimated = false;
  const counterTarget = document.getElementById('counters');
  if (counterTarget) {
    new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting && !countersAnimated) {
          countersAnimated = true;
          document.querySelectorAll('[data-target]').forEach(el => {
            const t = +el.dataset.target, s = el.dataset.suffix || '', st = performance.now();
            (function f(n) {
              const p = Math.min((n - st) / 1200, 1);
              el.textContent = Math.round(t * (1 - Math.pow(1 - p, 3))) + s;
              if (p < 1) requestAnimationFrame(f);
            })(st);
          });
        }
      });
    }, { threshold: 0.3 }).observe(counterTarget);
  }

  /* ── Mobile menu ── */
  window.toggleMobileMenu = function() {
    const menu = document.getElementById('mobile-menu');
    const burger = document.getElementById('hamburger');
    if (!menu || !burger) return;
    menu.classList.toggle('open');
    burger.classList.toggle('active');
    document.body.style.overflow = menu.classList.contains('open') ? 'hidden' : '';
  };

  /* ── Tech tabs ── */
  window.switchTab = function(index) {
    document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', i === index));
    document.querySelectorAll('.tab-panel').forEach((p, i) => p.classList.toggle('active', i === index));
  };

  /* ── FAQ accordion ── */
  document.querySelectorAll('.faq-question').forEach(q => {
    q.addEventListener('click', () => q.parentElement.classList.toggle('open'));
  });

  /* ── Modals ── */
  window.openModal = function(id) {
    closeAllModals();
    const m = document.getElementById('modal-' + id);
    if (m) { m.classList.add('open'); document.body.style.overflow = 'hidden'; }
  };
  window.closeAllModals = function() {
    document.querySelectorAll('.modal-bg').forEach(m => m.classList.remove('open'));
    document.body.style.overflow = '';
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAllModals(); });

  /* ── Contact form ── */
  const form = document.getElementById('contact-form');
  if (form) {
    form.addEventListener('submit', async function(e) {
      e.preventDefault();
      const btn = document.getElementById('submit-btn');
      const btnText = document.getElementById('submit-text');
      const msg = document.getElementById('form-message');
      this.querySelectorAll('.error').forEach(x => x.classList.remove('error'));
      const val = n => (this.elements[n]?.value || '').trim();
      let bad = false;
      if (val('vorname').length < 2) { this.elements.vorname.classList.add('error'); bad = true; }
      if (val('nachname').length < 2) { this.elements.nachname.classList.add('error'); bad = true; }
      if (!val('email').includes('@')) { this.elements.email.classList.add('error'); bad = true; }
      if (bad) {
        msg.style.display = 'block'; msg.style.background = 'rgba(236,72,153,.05)';
        msg.style.border = '1px solid rgba(236,72,153,.1)'; msg.style.color = 'var(--pink)';
        msg.textContent = 'Bitte alle Pflichtfelder (*) ausfüllen.'; return;
      }
      btn.disabled = true; btn.style.opacity = '.5'; btnText.textContent = 'Wird gesendet …'; msg.style.display = 'none';
      try {
        const r = await fetch('anfrage.php', { method: 'POST', body: new FormData(this) });
        const d = await r.json();
        if (d.ok) {
          msg.style.display = 'block'; msg.style.background = 'rgba(45,212,191,.05)';
          msg.style.border = '1px solid rgba(45,212,191,.1)'; msg.style.color = 'var(--teal)';
          msg.innerHTML = '✓ ' + d.message; this.reset(); btnText.textContent = 'Gesendet ✓';
          setTimeout(() => { btn.disabled = false; btn.style.opacity = '1'; btnText.textContent = 'Anfrage senden'; }, 4000);
        } else throw new Error(d.error || 'Fehler');
      } catch (err) {
        msg.style.display = 'block'; msg.style.background = 'rgba(236,72,153,.05)';
        msg.style.border = '1px solid rgba(236,72,153,.1)'; msg.style.color = 'var(--pink)';
        msg.textContent = err.message || 'Fehler – bitte direkt an daniel@aufnahmezustand.at schreiben.';
        btn.disabled = false; btn.style.opacity = '1'; btnText.textContent = 'Anfrage senden';
      }
    });
  }

  /* ══════════════════════════════════════
     RESERVIERUNGSKALENDER
     Liest verfuegbarkeit.json und rendert
     einen interaktiven Monatskalender.
     ══════════════════════════════════════ */
  const calEl = document.getElementById('calendar');
  if (calEl) {
    let calYear = new Date().getFullYear();
    let calMonth = new Date().getMonth();
    let bookings = [];
    const DAYS = ['Mo','Di','Mi','Do','Fr','Sa','So'];
    const MONTHS = ['Jänner','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];

    // Inline-Fallback: Österreichische Feiertage 2026
    // (werden verwendet, falls die JSON-Datei nicht geladen werden kann)
    var fallbackData = [
      {datum:'2026-01-01',status:'feiertag',label:'Neujahr'},
      {datum:'2026-01-06',status:'feiertag',label:'Hl. Drei Könige'},
      {datum:'2026-04-06',status:'feiertag',label:'Ostermontag'},
      {datum:'2026-05-01',status:'feiertag',label:'Staatsfeiertag'},
      {datum:'2026-05-14',status:'feiertag',label:'Christi Himmelfahrt'},
      {datum:'2026-05-25',status:'feiertag',label:'Pfingstmontag'},
      {datum:'2026-06-04',status:'feiertag',label:'Fronleichnam'},
      {datum:'2026-08-15',status:'feiertag',label:'Mariä Himmelfahrt'},
      {datum:'2026-10-26',status:'feiertag',label:'Nationalfeiertag'},
      {datum:'2026-11-01',status:'feiertag',label:'Allerheiligen'},
      {datum:'2026-12-08',status:'feiertag',label:'Mariä Empfängnis'},
      {datum:'2026-12-25',status:'feiertag',label:'Christtag'},
      {datum:'2026-12-26',status:'feiertag',label:'Stefanitag'}
    ];

    // Kalender sofort mit Fallback-Daten rendern
    bookings = fallbackData;
    drawCal();

    // Dann JSON nachladen (überschreibt Fallback mit echten Daten inkl. Reservierungen)
    try {
      fetch('assets/data/verfuegbarkeit.json')
        .then(function(r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function(data) {
          if (data && data.eintraege && data.eintraege.length > 0) {
            bookings = data.eintraege;
            drawCal();
          }
        })
        .catch(function(err) {
          // Fallback-Daten bleiben aktiv, Kalender funktioniert trotzdem
          console.log('verfuegbarkeit.json nicht geladen – Fallback-Feiertage aktiv.', err);
        });
    } catch(e) {
      // fetch nicht verfügbar (z.B. file://-Protokoll)
      console.log('fetch nicht verfügbar – Fallback-Feiertage aktiv.');
    }

    function findEntry(dateStr) {
      for (var i = 0; i < bookings.length; i++) {
        if (bookings[i].datum === dateStr) return bookings[i];
      }
      return null;
    }

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function drawCal() {
      var today = new Date();
      var todayStr = today.getFullYear() + '-' + pad(today.getMonth()+1) + '-' + pad(today.getDate());
      var first = new Date(calYear, calMonth, 1);
      var last = new Date(calYear, calMonth + 1, 0);
      var startDay = first.getDay() - 1; // Monday=0
      if (startDay < 0) startDay = 6;

      var h = '';
      h += '<div class="cal-nav">';
      h += '<button type="button" id="cal-prev" aria-label="Vorheriger Monat">&lsaquo;</button>';
      h += '<span class="cal-title">' + MONTHS[calMonth] + ' ' + calYear + '</span>';
      h += '<button type="button" id="cal-next" aria-label="Nächster Monat">&rsaquo;</button>';
      h += '</div>';

      h += '<div class="cal-grid">';
      for (var d = 0; d < 7; d++) {
        h += '<div class="cal-header">' + DAYS[d] + '</div>';
      }

      // Empty cells
      for (var e = 0; e < startDay; e++) {
        h += '<div class="cal-day cal-day--empty"></div>';
      }

      for (var day = 1; day <= last.getDate(); day++) {
        var dateObj = new Date(calYear, calMonth, day);
        var dateStr = calYear + '-' + pad(calMonth+1) + '-' + pad(day);
        var dow = dateObj.getDay();
        var isWE = (dow === 0 || dow === 6);
        var entry = findEntry(dateStr);
        var status = entry ? entry.status : null;
        var label = entry ? (entry.label || '') : '';
        var isToday = (dateStr === todayStr);

        var cls = 'cal-day';
        if (isToday) cls += ' cal-day--today';
        if (status === 'reserviert') cls += ' cal-day--reserviert';
        else if (status === 'angefragt') cls += ' cal-day--angefragt';
        else if (status === 'feiertag') cls += ' cal-day--feiertag';
        else if (isWE) cls += ' cal-day--weekend';
        else cls += ' cal-day--available';

        var titleText = label || (isWE ? 'Wochenende' : 'Verfügbar');
        var dataLabel = label ? ' data-label="' + label.replace(/"/g, '&quot;') + '"' : '';

        h += '<div class="' + cls + '" title="' + titleText + '"' + dataLabel + '>' + day + '</div>';
      }

      h += '</div>';

      h += '<p style="text-align:center;font-size:10px;color:var(--text-3);margin-top:12px">Tippe oder fahre über einen Tag für Details.</p>';
      h += '<div class="cal-legend">';
      h += '<div class="cal-legend-item"><div class="cal-legend-dot" style="background:rgba(45,212,191,.2);border:1px solid rgba(45,212,191,.4)"></div>Verfügbar</div>';
      h += '<div class="cal-legend-item"><div class="cal-legend-dot" style="background:rgba(139,92,246,.15);border:1px solid rgba(139,92,246,.3)"></div>Wochenende</div>';
      h += '<div class="cal-legend-item"><div class="cal-legend-dot" style="background:rgba(251,146,60,.2);border:1px solid rgba(251,146,60,.4)"></div>Feiertag</div>';
      h += '<div class="cal-legend-item"><div class="cal-legend-dot" style="background:rgba(236,72,153,.2);border:1px solid rgba(236,72,153,.4)"></div>Reserviert</div>';
      h += '<div class="cal-legend-item"><div class="cal-legend-dot" style="background:rgba(56,189,248,.2);border:1px solid rgba(56,189,248,.4)"></div>Angefragt</div>';
      h += '</div>';

      calEl.innerHTML = h;

      // Attach click handlers AFTER rendering
      document.getElementById('cal-prev').addEventListener('click', function() {
        calMonth--;
        if (calMonth < 0) { calMonth = 11; calYear--; }
        drawCal();
      });
      document.getElementById('cal-next').addEventListener('click', function() {
        calMonth++;
        if (calMonth > 11) { calMonth = 0; calYear++; }
        drawCal();
      });
    }
  }
});
