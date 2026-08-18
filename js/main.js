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
      () => {
        // 🐛 FIX: Klasse NICHT einfach entfernen — das liess das
        // Element auf die Basis-Regel (.home__logo mit dem normalen
        // Fade-In) zurückfallen, wodurch nnikaFadeInUp direkt im
        // Anschluss NEU startete ("doppelte Animation": erst Pop,
        // dann nochmal von unten einfaden). Stattdessen Animation
        // explizit stilllegen und Endzustand (voll sichtbar, keine
        // Transformation) per Inline-Style fixieren — das überstimmt
        // jede CSS-Klassen-Regel dauerhaft, unabhängig davon, ob
        // logo-pop-in danach noch entfernt wird oder nicht.
        homeLogo.style.animation = 'none';
        homeLogo.style.opacity = '1';
        homeLogo.style.transform = 'none';
        homeLogo.classList.remove('logo-pop-in');
      },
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
      switchPortfolioView(portfolioSimpleList, portfolioTableView, 'this table is too messy', 'false');
    } else {
      // zur einfachen Liste wechseln
      switchPortfolioView(portfolioTableView, portfolioSimpleList, 'go back to messy table', 'true');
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


/* ------------------------------------------------------------
   VIDEO-AUTOPLAY-FALLBACK
   Safari blockiert Autoplay in manchen Fällen selbst bei
   korrektem muted+playsinline+autoplay-Setup — abhängig von einer
   GERÄTE-/BROWSER-EINSTELLUNG (Safari-Einstellungen → Autoplay,
   oder pro Website über das "aA"-Symbol in der Adressleiste),
   nicht vom Code selbst. Dieser Fallback versucht trotzdem aktiv
   .play() auf jedes Video aufzurufen (inkl. erneutem Setzen von
   .muted, da manche Safari-Versionen das Attribut ignorieren,
   wenn es nur im HTML steht) — behebt NICHT den Fall, in dem die
   Geräte-Einstellung Autoplay komplett blockiert, hilft aber bei
   allen anderen Fällen, in denen der Browser aus anderen Gründen
   zögert (z. B. sehr langsames erstes Laden).
------------------------------------------------------------ */
document.querySelectorAll('video[autoplay]').forEach((video) => {
  video.muted = true;
  const playPromise = video.play();
  if (playPromise !== undefined) {
    playPromise.catch(() => {
      // Autoplay wurde blockiert — Video bleibt pausiert/mit
      // Play-Button sichtbar, kein Absturz. Für den harten Fall
      // (Geräte-Einstellung blockiert generell) siehe Chat.
    });
  }
});


console.log("*nnika — ready.");