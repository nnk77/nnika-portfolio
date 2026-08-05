/* ============================================================
   *nnika Portfolio — polaroids.js
   Lädt Polaroids aus assets/polaroids/index.json (reine Liste
   von Dateinamen, keine Metadaten mehr).
   Zufällige Reihenfolge bei jedem Laden.
   Masonry Grid, Lightbox, Load More.

   ZWEI AUFLÖSUNGSSTUFEN — gleicher Dateiname in zwei Ordnern:
   - web_thumbs/   → kleine Vorschau (Grid), schnelles Laden
   - web_download/ → hochauflösend (Lightbox-Ansicht + Download)
============================================================ */

const ITEMS_PER_PAGE = 20;
const THUMB_PATH     = '../assets/polaroids/web_thumbs/';
const DOWNLOAD_PATH  = '../assets/polaroids/web_download/';

let allPolaroids    = [];
let visibleCount    = 0;
let masonryInstance = null;

const grid        = document.getElementById('polaroidGrid');
const loadMoreBtn = document.getElementById('loadMoreBtn');


/* ------------------------------------------------------------
   Zufällige Reihenfolge (Fisher-Yates Algorithmus)
   Jedes Mal beim Laden der Seite eine neue Reihenfolge.
------------------------------------------------------------ */
function shuffleArray(array) {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}


/* ------------------------------------------------------------
   1. JSON laden + shufflen + Grid aufbauen
   index.json ist jetzt eine reine Liste von Dateinamen
   (["polaroid_001.jpeg", "polaroid_002.jpg", ...]).
------------------------------------------------------------ */
fetch('../assets/polaroids/index.json')
  .then(res => res.json())
  .then(data => {
    allPolaroids = shuffleArray(data); // ← zufällige Reihenfolge
    renderItems(0, ITEMS_PER_PAGE);
    visibleCount = Math.min(ITEMS_PER_PAGE, allPolaroids.length);
    if (allPolaroids.length > ITEMS_PER_PAGE) {
      loadMoreBtn.style.display = 'inline-block';
    }
  })
  .catch(err => console.error('Fehler beim Laden von index.json:', err));


/* ------------------------------------------------------------
   2. Items rendern + Masonry
   Wichtig für die Performance: wir warten nur auf die NEUEN
   Bilder (nicht das ganze Grid) und übergeben Masonry nur die
   neuen Elemente via .appended() — reloadItems()+layout() auf
   dem kompletten Grid bei jedem Load-More-Klick war der Grund
   fürs Ruckeln, weil dabei ALLE bereits platzierten Items neu
   eingelesen und neu positioniert wurden, nicht nur die neuen.
------------------------------------------------------------ */
function renderItems(from, to) {
  const slice = allPolaroids.slice(from, to);
  const newElements = [];

  slice.forEach(filename => {
    const div = document.createElement('div');
    div.className = 'polaroid-item';
    // Dateiname ist identisch in beiden Ordnern — nur der
    // Pfad-Präfix unterscheidet Vorschau- von Download-Qualität
    div.dataset.filename = filename;
    div.dataset.download = DOWNLOAD_PATH + filename;

    const img = document.createElement('img');
    img.src     = THUMB_PATH + filename;
    img.alt     = '';
    img.loading = 'lazy';

    div.appendChild(img);
    div.addEventListener('click', () => openLightbox(div));
    grid.appendChild(div);
    newElements.push(div);
  });

  // Nur auf die neuen Bilder warten, nicht auf's ganze Grid
  imagesLoaded(newElements, () => {
    const isFirstLoad = !masonryInstance;

    if (!masonryInstance) {
      masonryInstance = new Masonry(grid, {
        itemSelector: '.polaroid-item',
        percentPosition: true,
        gutter: 16
      });
    } else {
      // .appended() statt reloadItems() — trägt nur die neuen
      // Elemente ein, statt das komplette Grid neu einzulesen
      masonryInstance.appended(newElements);
      masonryInstance.layout();
    }

    // sanfter Fade-In nur für die neu hinzugekommenen Karten,
    // erst NACHDEM Masonry sie positioniert hat (sonst sieht
    // man kurz ein Aufblitzen an der falschen Stelle)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        newElements.forEach(el => el.classList.add('is-visible'));

        // Footer erst einblenden, wenn Masonry beim ALLERERSTEN
        // Laden fertig positioniert hat — vorher hätte das Grid
        // noch die "ungestylte" Höhe (Karten normal untereinander
        // statt im Raster), wodurch der Footer kurz an falscher
        // Stelle steht und beim Layout-Wechsel sichtbar "springt"
        if (isFirstLoad) {
          const footer = document.querySelector('.site-footer');
          if (footer) footer.classList.add('is-visible');
        }
      });
    });
  });
}


/* ------------------------------------------------------------
   3. Load More
------------------------------------------------------------ */
loadMoreBtn.addEventListener('click', () => {
  const nextCount = Math.min(visibleCount + ITEMS_PER_PAGE, allPolaroids.length);
  renderItems(visibleCount, nextCount);
  visibleCount = nextCount;
  if (visibleCount >= allPolaroids.length) {
    loadMoreBtn.style.display = 'none';
  }
});


/* ------------------------------------------------------------
   4. Lightbox
   Zeigt die HOCHAUFLÖSENDE Version (web_download) — beim
   Lightbox-Öffnen ist nur noch 1 Bild aktiv statt dem ganzen
   Grid, da darf's ruhig die bessere Qualität sein.
   Keine Metadaten mehr (Datum/Kamera/Ort) — bewusst entfernt.
------------------------------------------------------------ */
const lightbox      = document.getElementById('polaroidLightbox');
const lightboxImg   = document.getElementById('lightboxImg');
const lightboxDl    = document.getElementById('lightboxDownload');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxBg    = document.getElementById('lightboxBackdrop');

function openLightbox(item) {
  const downloadSrc = item.dataset.download;
  const filename     = item.dataset.filename;

  lightboxImg.src     = downloadSrc; // hochauflösende Version für die Grossansicht
  lightboxImg.alt     = '';
  lightboxDl.href     = downloadSrc;
  lightboxDl.download = filename;

  lightbox.classList.add('active');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeLightbox() {
  lightbox.classList.remove('active');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

lightboxClose.addEventListener('click', closeLightbox);
lightboxBg.addEventListener('click', closeLightbox);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeLightbox();
});