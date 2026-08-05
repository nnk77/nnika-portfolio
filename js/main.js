/* ============================================================
   *nnika Portfolio — main.js
============================================================ */


/* ------------------------------------------------------------
   Video Fallback
   Falls das Hintergrund-Video nicht geladen werden kann
   (z.B. kein Autoplay erlaubt), bleibt der graphite
   Fallback-Hintergrund sichtbar. Kein JS nötig dafür —
   das regelt CSS. Hier trotzdem ein Hinweis:

   Wenn du später weitere Logik brauchst (z.B. Video-Pause
   bei Tab-Wechsel, oder Video-Preload-Steuerung),
   dann hier ergänzen.
------------------------------------------------------------ */


/* ------------------------------------------------------------
   LOGO-POP-TRANSITION (Test)
   Ziel: Wenn man auf einer Unterseite (z.B. Portfolio) auf das
   *k Logo klickt und zurück zur Home navigiert, soll der
   Übergang flüssiger wirken — Logo "poppt" auf der Unterseite
   raus, und auf der Home-Seite poppt .home__logo wieder rein.

   Funktioniert seitenübergreifend via sessionStorage-Flag,
   weil es (noch) keine echte SPA-Navigation gibt — jede Seite
   lädt neu.

   Läuft nur, wenn die passenden Elemente vorhanden sind:
   - .home__logo  → nur auf der Home-Seite vorhanden
   - .breadcrumb__home → nur auf Unterseiten vorhanden (Logo-Link im Header)
------------------------------------------------------------ */
(function () {
  const TRANSITION_KEY = 'nnikaLogoTransition';

  const homeLogo = document.querySelector('.home__logo');
  const breadcrumbHomeLink = document.querySelector('.breadcrumb__home');

  // --- Fall A: Wir sind auf der Home-Seite ---
  // Prüfen, ob wir gerade per Logo-Klick von einer Unterseite kamen.
  if (homeLogo && sessionStorage.getItem(TRANSITION_KEY) === '1') {
    sessionStorage.removeItem(TRANSITION_KEY);

    homeLogo.classList.add('logo-pop-in');
    homeLogo.addEventListener(
      'animationend',
      () => homeLogo.classList.remove('logo-pop-in'),
      { once: true }
    );
  }

  // --- Fall B: Wir sind auf einer Unterseite ---
  // Klick auf das Logo im Header abfangen, kurze Pop-Out-Animation
  // spielen, dann erst zur Home navigieren.
  if (breadcrumbHomeLink) {
    breadcrumbHomeLink.addEventListener('click', (e) => {
      const targetUrl = breadcrumbHomeLink.getAttribute('href');
      if (!targetUrl) return;

      e.preventDefault();
      sessionStorage.setItem(TRANSITION_KEY, '1');

      const logoEl = breadcrumbHomeLink.querySelector('.breadcrumb__logo');

      if (logoEl) {
        logoEl.classList.add('logo-pop-out');
        logoEl.addEventListener(
          'animationend',
          () => { window.location.href = targetUrl; },
          { once: true }
        );
      } else {
        // Fallback, falls das Logo-Element mal anders aufgebaut ist
        window.location.href = targetUrl;
      }
    });
  }
})();


/* ------------------------------------------------------------
   Später hier ergänzen:
   - Smooth Page Transitions zwischen Seiten (optional)
   - Burger Menu Logik (Mobile, kommt am Schluss)
   - Eventlistener für Portfolio-Objekte (pages/portfolio.html)
   - Notion API Fetch (pages/postcards.html)
------------------------------------------------------------ */


/* ------------------------------------------------------------
   PHOTO FILTER — Photography Seite
   Läuft nur wenn Filter-Buttons auf der Seite vorhanden sind.
   Auf allen anderen Seiten passiert nichts.
------------------------------------------------------------ */
const filterButtons = document.querySelectorAll('.photo-filter-btn');
const photoItems = document.querySelectorAll('.photo-item');

if (filterButtons.length > 0) {
  filterButtons.forEach(button => {
    button.addEventListener('click', () => {
      const selectedCamera = button.dataset.filter;

      filterButtons.forEach(btn => btn.classList.remove('active'));
      button.classList.add('active');

      photoItems.forEach(item => {
        if (!item.classList.contains('hidden')) {
          item.classList.add('fading');
        }
      });

      setTimeout(() => {
        photoItems.forEach(item => {
          if (item.dataset.camera === selectedCamera) {
            item.classList.remove('hidden');
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                item.classList.remove('fading');
              });
            });
          } else {
            item.classList.add('hidden');
            item.classList.remove('fading');
          }
        });
      }, 280);
    });
  });
}


/* ------------------------------------------------------------
   POLAROID LIGHTBOX + LOAD MORE — Polaroids Seite
   Läuft nur wenn Polaroid-Elemente auf der Seite vorhanden sind.
   Auf allen anderen Seiten passiert nichts.
------------------------------------------------------------ */
const lightbox      = document.getElementById('polaroidLightbox');

if (lightbox) {
  const lightboxImg   = document.getElementById('lightboxImg');
  const lightboxDate  = document.getElementById('lightboxDate');
  const lightboxCam   = document.getElementById('lightboxCamera');
  const lightboxLoc   = document.getElementById('lightboxLocation');
  const lightboxDl    = document.getElementById('lightboxDownload');
  const lightboxClose = document.getElementById('lightboxClose');
  const lightboxBg    = document.getElementById('lightboxBackdrop');
  const loadMoreBtn   = document.getElementById('loadMoreBtn');

  function openLightbox(item) {
    const src      = item.dataset.src;
    const date     = item.dataset.date;
    const camera   = item.dataset.camera;
    const location = item.dataset.location;

    lightboxImg.src              = src;
    lightboxImg.alt              = `Polaroid — ${location}, ${date}`;
    lightboxDate.textContent     = date;
    lightboxCam.textContent      = camera;
    lightboxLoc.textContent      = location;
    lightboxDl.href              = src;
    lightboxDl.download          = `nnika-polaroid-${date.replace(/\s/g, '-').toLowerCase()}.png`;

    lightbox.classList.add('active');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    lightbox.classList.remove('active');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  // Klick auf Polaroid-Items
  document.querySelectorAll('.polaroid-item').forEach(item => {
    item.addEventListener('click', () => openLightbox(item));
  });

  lightboxClose.addEventListener('click', closeLightbox);
  lightboxBg.addEventListener('click', closeLightbox);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeLightbox();
  });

  // Load More
  if (loadMoreBtn) {
    const hiddenPolaroids = () => document.querySelectorAll('.polaroid-item.hidden');

    loadMoreBtn.addEventListener('click', () => {
      hiddenPolaroids().forEach(item => item.classList.remove('hidden'));
      if (hiddenPolaroids().length === 0) {
        loadMoreBtn.classList.add('hidden');
      }
    });
  }
}


/* ------------------------------------------------------------
   PORTFOLIO: Tisch ↔ einfache Liste umschalten
   Läuft nur, wenn die Elemente vorhanden sind (nur portfolio.html).
   Auf allen anderen Seiten passiert nichts.
------------------------------------------------------------ */
const portfolioToggle    = document.getElementById('portfolioViewToggle');
const portfolioTableView = document.getElementById('portfolioTableView');
const portfolioSimpleList = document.getElementById('portfolioSimpleList');

if (portfolioToggle && portfolioTableView && portfolioSimpleList) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function switchPortfolioView(hideEl, showEl, newButtonText, newAriaPressed) {
    portfolioToggle.textContent = newButtonText;
    portfolioToggle.setAttribute('aria-pressed', newAriaPressed);

    if (prefersReducedMotion) {
      // kein Übergang — direkt umschalten
      hideEl.hidden = true;
      showEl.hidden = false;
      return;
    }

    hideEl.classList.add('portfolio__view-leaving');

    hideEl.addEventListener('animationend', function onLeave() {
      hideEl.removeEventListener('animationend', onLeave);
      hideEl.classList.remove('portfolio__view-leaving');
      hideEl.hidden = true;

      showEl.hidden = false;
      showEl.classList.add('portfolio__view-entering');

      showEl.addEventListener('animationend', function onEnter() {
        showEl.removeEventListener('animationend', onEnter);
        showEl.classList.remove('portfolio__view-entering');
      }, { once: true });
    }, { once: true });
  }

  portfolioToggle.addEventListener('click', () => {
    const listCurrentlyShown = !portfolioSimpleList.hidden;

    if (listCurrentlyShown) {
      // zurück zum Tisch
      switchPortfolioView(portfolioSimpleList, portfolioTableView, 'This table is too messy', 'false');
    } else {
      // zur einfachen Liste wechseln
      switchPortfolioView(portfolioTableView, portfolioSimpleList, 'Go back to messy table', 'true');
    }
  });
}


/* ------------------------------------------------------------
   PROJEKT-BLÖCKE (Portfolio-Detailseiten) — Scroll-Reveal
   Fadet jeden .project-block sanft ein, sobald er beim Scrollen
   ins Blickfeld kommt. Läuft automatisch auf jeder Seite, die
   .project-block nutzt (Social Content, Motion, Web Editorial,
   Videography, Photography, Snowsport) — kein Extra-Code pro
   Seite nötig. Auf allen anderen Seiten passiert nichts.
------------------------------------------------------------ */
const projectBlocks = document.querySelectorAll('.project-block');

if (projectBlocks.length > 0) {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReducedMotion) {
    // direkt alle sichtbar, kein Scroll-Fade
    projectBlocks.forEach(block => block.classList.add('is-visible'));
  } else {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target); // nur einmal einblenden
        }
      });
    }, {
      threshold: 0.15,
      rootMargin: '0px 0px -60px 0px' // etwas bevor der Block ganz im Bild ist
    });

    projectBlocks.forEach(block => revealObserver.observe(block));
  }
}


console.log("*nnika — ready.");


/* ------------------------------------------------------------
   CUSTOM CURSOR — Stern
   Läuft nur auf Geräten mit echter Maus (gleiche Media-Query-
   Bedingung wie in style.css, damit hier kein totes Element
   auf Touch-Geräten erzeugt wird). Das Element folgt der Maus
   per requestAnimationFrame — glatter als direktes Setzen bei
   jedem einzelnen mousemove-Event.
------------------------------------------------------------ */
if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const cursorEl = document.createElement('div');
  cursorEl.className = 'custom-cursor';
  cursorEl.innerHTML = `
    <span class="custom-cursor__outline"></span>
    <span class="custom-cursor__fill"></span>
  `;
  document.body.appendChild(cursorEl);

  const cursorFill = cursorEl.querySelector('.custom-cursor__fill');

  // Farben aus den CSS-Variablen lesen, statt Hex-Codes hier zu
  // duplizieren — bleibt automatisch synchron mit der Palette
  // in style.css, falls die sich mal ändert.
  const rootStyles = getComputedStyle(document.documentElement);
  const CURSOR_LIGHT = rootStyles.getPropertyValue('--butter').trim();
  const CURSOR_DARK  = rootStyles.getPropertyValue('--graphite').trim();

  // Seiten-Standardfarbe: Home hat meist dunklen Foto-/Video-
  // Hintergrund → Butter. Alle anderen Seiten sind meist hell
  // (Linen) → Graphite. Bei Bedarf hier weitere body-Klassen
  // ergänzen, falls später Seiten mit abweichendem Hintergrund
  // dazukommen.
  function defaultCursorColor() {
    return document.body.classList.contains('home') ? CURSOR_LIGHT : CURSOR_DARK;
  }

  cursorFill.style.backgroundColor = defaultCursorColor();

  // Element-Override: irgendein Element im HTML bekommt einfach
  // data-cursor="dark" oder data-cursor="light" — kein weiterer
  // Code nötig, closest() findet auch verschachtelte Treffer
  // (z.B. Klick auf ein <span> innerhalb eines <a data-cursor="dark">).
  document.addEventListener('mouseover', (e) => {
    const target = e.target.closest('[data-cursor]');
    cursorFill.style.backgroundColor = target
      ? (target.dataset.cursor === 'dark' ? CURSOR_DARK : CURSOR_LIGHT)
      : defaultCursorColor();
  });

  let mouseX = 0;
  let mouseY = 0;
  let cursorVisible = false;

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    if (!cursorVisible) {
      cursorEl.style.opacity = '1';
      cursorVisible = true;
    }
  });

  // Cursor ausblenden, wenn die Maus das Browserfenster verlässt
  // (z.B. Richtung Tab-Leiste) — verhindert einen "eingefrorenen"
  // Stern am Fensterrand
  document.addEventListener('mouseleave', () => {
    cursorEl.style.opacity = '0';
    cursorVisible = false;
  });

  function renderCursor() {
    cursorEl.style.left = `${mouseX}px`;
    cursorEl.style.top = `${mouseY}px`;
    requestAnimationFrame(renderCursor);
  }
  requestAnimationFrame(renderCursor);
}