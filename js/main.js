/* ============================================================
   SWEET CAROLINE CAFÉ & BISTRO — main.js
   ============================================================ */

// Gesperrte Tage: Mo, Di (Ruhetag) + Betriebsferien
function isBlockedDate(date) {
  if (!(date instanceof Date) || isNaN(date)) return false;
  const day = date.getDay(); // 0=So, 1=Mo, 2=Di
  if (day === 1 || day === 2) return true;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  if (m === 6 && d >= 5 && d <= 7)  return true; // 05.–07. Juni
  if (m === 8 && d === 31)           return true; // 31.08.
  if (m === 9 && d >= 1 && d <= 11) return true; // 01.–11.09.
  return false;
}

document.addEventListener('DOMContentLoaded', () => {

  // 1. AOS Scroll Animations
  if (typeof AOS !== 'undefined') {
    AOS.init({
      duration: 800,
      once: true,
      offset: 80,
      easing: 'ease-out-cubic'
    });
  }

  // 2. Navbar: transparent → solid beim Scrollen
  const navbar = document.getElementById('navbar');
  if (navbar) {
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // 3. Mobile Menu
  const hamburger = document.querySelector('.hamburger');
  const mobileMenu = document.querySelector('.mobile-menu');

  const closeMobileMenu = () => {
    if (!hamburger || !mobileMenu) return;
    hamburger.classList.remove('active');
    mobileMenu.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  if (hamburger && mobileMenu) {
    hamburger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = hamburger.classList.toggle('active');
      mobileMenu.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    });

    mobileMenu.querySelectorAll('a').forEach(link =>
      link.addEventListener('click', closeMobileMenu)
    );

    document.addEventListener('click', (e) => {
      if (!navbar.contains(e.target) && !mobileMenu.contains(e.target)) {
        closeMobileMenu();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileMenu();
    });
  }

  // 4. Tab System (Speisekarte)
  const tabBtns   = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;

      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach(p => p.classList.remove('active'));

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      const panel = document.getElementById(`tab-${target}`);
      if (panel) panel.classList.add('active');
    });
  });

  // 5. Active Nav Link via Intersection Observer
  const sections  = document.querySelectorAll('section[id]');
  const navLinks  = document.querySelectorAll('.nav-links a');

  if (sections.length && navLinks.length) {
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute('id');
          navLinks.forEach(link => {
            const matches = link.getAttribute('href') === `#${id}`;
            link.classList.toggle('active', matches);
          });
        }
      });
    }, { rootMargin: '-40% 0px -40% 0px' });

    sections.forEach(sec => sectionObserver.observe(sec));
  }

  // 6. Reservierungsformular
  const form       = document.getElementById('reservierungsformular');
  const successMsg = document.getElementById('form-success');

  if (form && successMsg) {
    const showSuccess = () => {
      successMsg.style.display = 'block';
      form.reset();
      successMsg.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      setTimeout(() => { successMsg.style.display = 'none'; }, 6000);
    };

    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // Pflichtfeld-Prüfung mit nativer Browser-Validierung
      if (!form.reportValidity()) return;

      // Datum auf gesperrte Tage prüfen
      const datumInput = document.getElementById('datum');
      if (datumInput && datumInput.value) {
        const parts = datumInput.value.split('.');
        if (parts.length === 3) {
          const d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
          if (isBlockedDate(d)) {
            datumInput.setCustomValidity('Dieses Datum ist ein Ruhetag oder Betriebsferien. Bitte wählt ein anderes Datum.');
            form.reportValidity();
            datumInput.setCustomValidity('');
            return;
          }
        }
      }

      const action = form.getAttribute('action') || '';

      // Echter Formspree-Submit
      try {
        const res = await fetch(action, {
          method: 'POST',
          body: new FormData(form),
          headers: { 'Accept': 'application/json' }
        });
        if (res.ok) {
          showSuccess();
        } else {
          alert('Es gab ein Problem beim Senden. Bitte ruf uns direkt an: +49 (0)2159-5322090');
        }
      } catch {
        alert('Verbindungsfehler. Bitte ruf uns direkt an: +49 (0)2159-5322090');
      }
    });
  }

  // 7. Torten Galerie — rAF-basiert, flüssig + swipebar
  const initGalerie = () => {
    const track   = document.querySelector('.galerie-track');
    const wrapper = document.querySelector('.galerie-track-wrapper');
    const slides  = [...document.querySelectorAll('.galerie-slide')];
    const dotsEl  = document.querySelector('.galerie-dots');

    if (!track || !slides.length) return;

    // Slides doppeln für nahtlose Endlosschleife
    slides.forEach(s => track.appendChild(s.cloneNode(true)));
    if (dotsEl) dotsEl.style.display = 'none';

    const SPEED = 2.2;        // px pro Frame (Geschwindigkeit)
    let x         = 0;
    let halfWidth = 0;
    let isHovered = false;
    let isDragging = false;
    let dragStartX = 0;
    let dragBaseX  = 0;

    const getHalfWidth = () => track.scrollWidth / 2;

    const wrap = () => {
      halfWidth = getHalfWidth();
      if (halfWidth > 0 && x >= halfWidth) x -= halfWidth;
      if (x < 0) x += halfWidth;
    };

    // rAF-Schleife
    const tick = () => {
      if (!isHovered && !isDragging) {
        x += SPEED;
        wrap();
      }
      track.style.transform = `translateX(${-x}px)`;
      requestAnimationFrame(tick);
    };

    requestAnimationFrame(() => {
      halfWidth = getHalfWidth();
      tick();
    });

    // Hover pausiert
    wrapper?.addEventListener('mouseenter', () => { isHovered = true; });
    wrapper?.addEventListener('mouseleave', () => { isHovered = false; isDragging = false; });

    // Touch Swipe
    wrapper?.addEventListener('touchstart', e => {
      isDragging = true;
      dragStartX = e.touches[0].clientX;
      dragBaseX  = x;
    }, { passive: true });

    wrapper?.addEventListener('touchmove', e => {
      if (!isDragging) return;
      const delta = dragStartX - e.touches[0].clientX;
      x = dragBaseX + delta;
      wrap();
    }, { passive: true });

    wrapper?.addEventListener('touchend', () => { isDragging = false; });

    // Maus-Drag
    wrapper?.addEventListener('mousedown', e => {
      isDragging = true;
      dragStartX = e.clientX;
      dragBaseX  = x;
      track.classList.add('is-dragging');
      e.preventDefault();
    });

    window.addEventListener('mousemove', e => {
      if (!isDragging) return;
      const delta = dragStartX - e.clientX;
      x = dragBaseX + delta;
      wrap();
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
      track.classList.remove('is-dragging');
    });
  };

  initGalerie();

  // 8. Custom Datepicker
  (function initDatePicker() {
    const input  = document.getElementById('datum');
    const popup  = document.getElementById('datepicker-popup');
    const btn    = document.querySelector('.datepicker-btn');
    if (!input || !popup || !btn) return;

    const MONTHS  = ['Januar','Februar','März','April','Mai','Juni',
                     'Juli','August','September','Oktober','November','Dezember'];
    const WDAYS   = ['Mo','Di','Mi','Do','Fr','Sa','So'];

    let viewYear  = new Date().getFullYear();
    let viewMonth = new Date().getMonth();
    let selDate   = null;

    /* ── Auto-advance mask ── */
    function formatRaw(raw) {
      if (raw.length === 0) return '';
      const d = raw.slice(0, 2);
      if (raw.length <= 2) return d + (raw.length === 2 ? '.' : '');
      const m = raw.slice(2, 4);
      if (raw.length <= 4) return d + '.' + m + (raw.length === 4 ? '.' : '');
      return d + '.' + m + '.' + raw.slice(4, 8);
    }

    input.addEventListener('keydown', function(e) {
      if (['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return;

      if (e.key === 'Backspace') {
        e.preventDefault();
        const raw = this.value.replace(/\./g, '');
        this.value = formatRaw(raw.slice(0, -1));
        return;
      }

      if (!/^\d$/.test(e.key)) { e.preventDefault(); return; }
      e.preventDefault();

      const raw  = this.value.replace(/\./g, '');
      if (raw.length >= 8) return;
      const next = raw + e.key;

      const dd = next.slice(0, 2);
      const mm = next.slice(2, 4);
      if (next.length === 2 && (parseInt(dd) > 31 || parseInt(dd) === 0)) return;
      if (next.length === 4 && (parseInt(mm) > 12 || parseInt(mm) === 0)) return;

      this.value = formatRaw(next);

      if (next.length === 8) {
        const d = new Date(parseInt(next.slice(4)), parseInt(mm) - 1, parseInt(dd));
        if (!isNaN(d) && d >= new Date().setHours(0,0,0,0) && !isBlockedDate(d)) {
          selDate   = d;
          viewYear  = d.getFullYear();
          viewMonth = d.getMonth();
        }
      }
    });

    /* ── Calendar render ── */
    function render() {
      const today    = new Date(); today.setHours(0,0,0,0);
      const first    = new Date(viewYear, viewMonth, 1);
      const last     = new Date(viewYear, viewMonth + 1, 0);
      let   startWd  = (first.getDay() + 6) % 7; // Mon = 0

      let html = `
        <div class="dp-header">
          <button type="button" class="dp-nav" id="dp-prev">&#8249;</button>
          <span class="dp-title">${MONTHS[viewMonth]} ${viewYear}</span>
          <button type="button" class="dp-nav" id="dp-next">&#8250;</button>
        </div>
        <div class="dp-weekdays">${WDAYS.map(d=>`<div class="dp-weekday">${d}</div>`).join('')}</div>
        <div class="dp-days">`;

      for (let i = 0; i < startWd; i++) {
        const pd = new Date(viewYear, viewMonth, -startWd + 1 + i);
        html += `<button type="button" class="dp-day dp-other" disabled>${pd.getDate()}</button>`;
      }

      for (let d = 1; d <= last.getDate(); d++) {
        const date    = new Date(viewYear, viewMonth, d);
        const isPast  = date < today;
        const blocked = isBlockedDate(date);
        const isSel   = selDate && date.toDateString() === selDate.toDateString();
        const isTod   = date.toDateString() === today.toDateString();
        let cls = 'dp-day' + (isSel?' dp-selected':'') + (isTod?' dp-today':'') + (blocked?' dp-closed':'');
        const title = blocked ? 'Ruhetag oder Betriebsferien' : '';
        html += `<button type="button" class="${cls}" data-ts="${date.getTime()}" ${(isPast||blocked)?'disabled':''} ${title?`title="${title}"`:''}>${d}</button>`;
      }

      const total = Math.ceil((startWd + last.getDate()) / 7) * 7;
      for (let i = 1; i <= total - startWd - last.getDate(); i++) {
        html += `<button type="button" class="dp-day dp-other" disabled>${i}</button>`;
      }

      html += '</div>';
      popup.innerHTML = html;

      popup.querySelector('#dp-prev').addEventListener('click', () => {
        viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } render();
      });
      popup.querySelector('#dp-next').addEventListener('click', () => {
        viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } render();
      });

      popup.querySelectorAll('.dp-day[data-ts]').forEach(b => {
        b.addEventListener('click', () => {
          selDate = new Date(parseInt(b.dataset.ts));
          const dd = String(selDate.getDate()).padStart(2,'0');
          const mm = String(selDate.getMonth()+1).padStart(2,'0');
          input.value = `${dd}.${mm}.${selDate.getFullYear()}`;
          close();
        });
      });
    }

    // Overlay für Mobile
    const overlay = document.createElement('div');
    overlay.className = 'dp-overlay';
    document.body.appendChild(overlay);

    function open() {
      viewYear  = selDate ? selDate.getFullYear()  : new Date().getFullYear();
      viewMonth = selDate ? selDate.getMonth()      : new Date().getMonth();
      render();
      popup.classList.add('open');
      popup.setAttribute('aria-hidden','false');
      if (window.innerWidth <= 768) overlay.classList.add('active');
    }

    function close() {
      popup.classList.remove('open');
      popup.setAttribute('aria-hidden','true');
      overlay.classList.remove('active');
    }

    overlay.addEventListener('click', close);
    btn.addEventListener('click', e => { e.stopPropagation(); popup.classList.contains('open') ? close() : open(); });
    document.addEventListener('click', e => {
      if (!popup.contains(e.target) && e.target !== btn && e.target !== input) close();
    });
  })();

  // 9. Smooth Scroll für alle Anker-Links
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (target) {
        e.preventDefault();
        const navHeight = navbar ? navbar.offsetHeight : 80;
        const top = target.getBoundingClientRect().top + window.scrollY - navHeight - 16;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });

});
