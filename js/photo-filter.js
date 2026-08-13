// ============================================================
// *nnika Portfolio — photo-filter.js
// Steuert:
//   1) Kamera-Filter-Buttons
//   2) Kameras mit Trip-Karten (Canon, Fujifilm, Sony, Analog):
//      eigenes Grid statt Einzelbilder
//   3) Shuffle-Loop auf Trip-Karten:
//      - Desktop: Hover startet/stoppt den Loop
//      - Mobile (kein Hover): die erste Karte pro Grid shuffelt
//        automatisch, alle anderen sind "im Standby" (ausgegraut).
//        Tippen auf eine Karte übernimmt den Auto-Shuffle.
//   4) Fade-In-Animation beim ersten Laden UND bei jedem Tab-Wechsel
// ============================================================

document.addEventListener('DOMContentLoaded', () => {

  // --- Elemente einsammeln ---
  const filterButtons = document.querySelectorAll('.photo-filter-btn');
  const photoGrid      = document.getElementById('photoGrid'); // aktuell ungenutzt (iPhone-Tab entfernt), bewusst nicht gelöscht
  const photoItems     = photoGrid ? photoGrid.querySelectorAll('.photo-item') : [];
  const descriptionTexts = document.querySelectorAll('.camera-description__text');

  const tripGrids = {
    canon: document.getElementById('canonGrid'),
    fujifilm: document.getElementById('fujifilmGrid'),
    analogue: document.getElementById('analogueGrid'),
    sony: document.getElementById('sonyGrid'),
  };

  const isMobile = () => window.matchMedia('(max-width: 768px)').matches;

  // Ein einziges wiederverwendetes Hinweis-Element ("Tap the
  // photos to see more"), wird per JS immer VOR das gerade aktive
  // Grid gesetzt statt eins pro Grid zu erzeugen
  const mobileHint = document.createElement('span');
  mobileHint.className = 'photo-mobile-hint';
  mobileHint.textContent = 'Tap the photos to see more';


  // ------------------------------------------------------------
  // SHUFFLE-KERN — wiederverwendbar für Hover (Desktop) UND
  // Auto-Shuffle/Tap (Mobile).
  // ------------------------------------------------------------
  const CYCLE_INTERVAL_MS = 500;
  const shuffleIntervals = new Map(); // card → intervalId

  function getImages(card) {
    return card.dataset.images.split(',').map((name) => name.trim());
  }

  function setImage(card, index) {
    const img = card.querySelector('img');
    const basePath = card.dataset.path;
    const images = getImages(card);
    img.src = basePath + images[index];
  }

  function startShuffle(card) {
    const images = getImages(card);
    if (images.length <= 1) return;

    stopShuffle(card, false);

    let currentIndex = 0;
    const intervalId = window.setInterval(() => {
      currentIndex = (currentIndex + 1) % images.length;
      setImage(card, currentIndex);
    }, CYCLE_INTERVAL_MS);

    shuffleIntervals.set(card, intervalId);
  }

  function stopShuffle(card, resetImage = true) {
    const intervalId = shuffleIntervals.get(card);
    if (intervalId !== undefined) {
      window.clearInterval(intervalId);
      shuffleIntervals.delete(card);
    }
    if (resetImage) setImage(card, 0);
  }


  // ------------------------------------------------------------
  // GRID-FADE-IN — beim ersten Laden UND bei jedem Tab-Wechsel
  // ------------------------------------------------------------
  function playGridRevealAnimation(grid) {
    if (!grid) return;
    grid.classList.remove('is-entering');
    void grid.offsetWidth;
    grid.classList.add('is-entering');
    grid.addEventListener('animationend', () => {
      grid.classList.remove('is-entering');
    }, { once: true });
  }


  // ------------------------------------------------------------
  // 1) FILTER BUTTONS
  // ------------------------------------------------------------
  function applyFilter(selectedFilter) {
    filterButtons.forEach((b) => {
      b.classList.toggle('active', b.dataset.filter === selectedFilter);
    });

    descriptionTexts.forEach((text) => {
      text.classList.toggle('active', text.dataset.description === selectedFilter);
    });

    const matchingTripGrid = tripGrids[selectedFilter];

    Object.values(tripGrids).forEach((grid) => {
      if (grid) grid.classList.add('hidden');
    });

    if (matchingTripGrid) {
      if (photoGrid) photoGrid.classList.add('hidden');
      matchingTripGrid.classList.remove('hidden');
      setupMobileShuffle(matchingTripGrid);
      playGridRevealAnimation(matchingTripGrid);
    } else {
      if (photoGrid) photoGrid.classList.remove('hidden');

      photoItems.forEach((item) => {
        if (item.dataset.camera === selectedFilter) {
          item.classList.remove('hidden');
        } else {
          item.classList.add('hidden');
        }
      });

      if (photoGrid) {
        photoGrid.classList.toggle('photo-grid--portrait', selectedFilter === 'iphone');
        playGridRevealAnimation(photoGrid);
      }
    }
  }

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter));
  });

  const initiallyActiveBtn = document.querySelector('.photo-filter-btn.active') || filterButtons[0];
  if (initiallyActiveBtn) {
    applyFilter(initiallyActiveBtn.dataset.filter);
  }


  // ------------------------------------------------------------
  // 2) DESKTOP — Hover-Loop
  // ------------------------------------------------------------
  const tripCards = document.querySelectorAll('.photo-trip-card');

  tripCards.forEach((card) => {
    card.addEventListener('mouseenter', () => {
      if (isMobile()) return;
      startShuffle(card);
    });

    card.addEventListener('mouseleave', () => {
      if (isMobile()) return;
      stopShuffle(card);
    });
  });


  // ------------------------------------------------------------
  // 3) MOBILE — Auto-Shuffle + Tap-Übernahme
  //    🐛 FIX: bisher nur 'click' registriert — auf iOS Safari
  //    kann ein 'click' auf Elementen mit :hover-Styles (auch
  //    nach dem CSS-Fix von letztens) in manchen Fällen weiterhin
  //    verzögert oder inkonsistent feuern. 'touchstart' zusätzlich
  //    registriert garantiert eine SOFORTIGE Reaktion beim ersten
  //    Antippen, unabhängig von Safaris Klick-Simulation-Timing.
  //    Doppel-Auslösung (touchstart UND click kurz danach) ist
  //    unkritisch: der Handler bricht beim zweiten Aufruf selbst
  //    ab, da "mobileActiveCard === card" dann bereits zutrifft.
  // ------------------------------------------------------------
  let mobileActiveCard = null;

  function handleMobileCardActivate(event, card) {
    if (!isMobile()) return;
    if (mobileActiveCard === card) return;

    event.preventDefault();

    if (mobileActiveCard) {
      stopShuffle(mobileActiveCard);
      mobileActiveCard.classList.add('is-standby');
    }

    card.classList.remove('is-standby');
    startShuffle(card);
    mobileActiveCard = card;
  }

  function setupMobileShuffle(grid) {
    if (!isMobile() || !grid) return;

    const cards = grid.querySelectorAll('.photo-trip-card');
    if (cards.length === 0) return;

    cards.forEach((card) => {
      stopShuffle(card);
      card.classList.remove('is-standby');
    });

    grid.parentNode.insertBefore(mobileHint, grid);

    const firstCard = cards[0];
    mobileActiveCard = firstCard;
    startShuffle(firstCard);

    cards.forEach((card, index) => {
      if (index !== 0) card.classList.add('is-standby');

      if (card.dataset.mobileTapBound === 'true') return;
      card.dataset.mobileTapBound = 'true';

      card.addEventListener('touchstart', (event) => handleMobileCardActivate(event, card), { passive: false });
      card.addEventListener('click', (event) => handleMobileCardActivate(event, card));
    });
  }

});