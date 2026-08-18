// ============================================================
// *nnika Portfolio — photo-filter.js
// Steuert:
//   1) Kamera-Filter-Buttons
//   2) Kameras mit Trip-Karten (Canon, Fujifilm, Sony, Analog):
//      eigenes Grid statt Einzelbilder
//   3) Shuffle-Loop auf Trip-Karten — NUR Desktop (Hover startet/
//      stoppt den Loop). Auf Mobile/Touch zeigt jede Karte einfach
//      statisch ihr erstes Bild (Cover) — keine Tap-Interaktion
//      mehr, die frühere Mobile-Tap-Shuffle-Logik wurde bewusst
//      entfernt, da sie auf iOS nicht zuverlässig funktionierte.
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


  // ------------------------------------------------------------
  // SHUFFLE-KERN — nur noch für den Desktop-Hover-Loop genutzt.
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
  // 2) DESKTOP — Hover-Loop (einzige verbleibende Shuffle-
  //    Interaktion — auf Touch-Geräten greift @media (hover:hover)
  //    in der CSS ohnehin nicht, daher hier kein isMobile()-Check
  //    mehr nötig)
  // ------------------------------------------------------------
  const tripCards = document.querySelectorAll('.photo-trip-card');

  tripCards.forEach((card) => {
    card.addEventListener('mouseenter', () => startShuffle(card));
    card.addEventListener('mouseleave', () => stopShuffle(card));
  });

});