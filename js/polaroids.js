/* ============================================================
   *nnika Portfolio — polaroids.js
   ÖFFENTLICH SICHTBAR: eine fest ausgewählte Reihe Polaroids ist
   immer als Thumbnail sichtbar (PUBLIC_FILENAMES, in genau dieser
   Reihenfolge) — Hover-Zoom funktioniert für ALLE Polaroids,
   unabhängig vom Passwort-Status.

   PASSWORT-PFLICHT ZUM ÖFFNEN/DOWNLOADEN: gilt für JEDES Polaroid,
   auch die öffentlich sichtbaren 10. Klickt man ohne gültiges
   Passwort (diese Sitzung) auf ein Polaroid, öffnet sich NICHT die
   Lightbox — stattdessen scrollt die Seite zum Passwort-Feld und
   das Feld "schüttelt" kurz als Hinweis.

   SESSION-MERKER: einmal korrekt eingegeben, bleibt für den Rest
   der Sitzung entsperrt (sessionStorage) — auch nach Reload
   innerhalb derselben Sitzung, bis der Tab/Browser geschlossen wird.

   🟡 Kein echter Server-seitiger Schutz — rein client-seitig,
   reicht gegen zufällige Besucher/Google-Bildersuche, hält aber
   niemanden ab, der technisch gezielt umgehen will (siehe Chat).

   ZWEI AUFLÖSUNGSSTUFEN — gleicher Dateiname in zwei Ordnern:
   - web_thumbs/   → kleine Vorschau (Grid), schnelles Laden
   - web_download/ → hochauflösend (Lightbox-Ansicht + Download)
============================================================ */

const ITEMS_PER_PAGE = 20;
const THUMB_PATH     = '../assets/polaroids/web_thumbs/';
const DOWNLOAD_PATH  = '../assets/polaroids/web_download/';
const SESSION_KEY     = 'nnikaPolaroidsUnlocked';

// 🟡 Fest kuratierte, immer sichtbare Auswahl — genau in dieser
// Reihenfolge, NICHT gemischt. Diese 10 sind zwar immer als
// Thumbnail sichtbar, brauchen aber jetzt genau wie der Rest ein
// gültiges Passwort, um geöffnet/heruntergeladen zu werden.
const PUBLIC_FILENAMES = [
  'polaroid_001.jpeg',
  'polaroid_007.jpeg',
  'polaroid_009.jpeg',
  'polaroid_026.jpg',
  'polaroid_029.jpg',
  'polaroid_060.jpg',
  'polaroid_065.jpg',
  'polaroid_099.jpg',
  'polaroid_113.jpg',
  'polaroid_140.jpg',
];

// 🟡 SHA-256-Hash des Passworts — KEIN Klartext-Passwort im Code.
const PASSWORD_HASH = '3ba0dd9b804a0d0a41b21fcfd76939b0da1a8161941d027932e45d475d92f53b';

let lockedPolaroids = []; // alle Polaroids AUSSER den öffentlichen, gemischt
let visibleCount    = 0;
let masonryInstance = null;
let isUnlocked       = sessionStorage.getItem(SESSION_KEY) === '1';

const grid           = document.getElementById('polaroidGrid');
const loadMoreBtn     = document.getElementById('loadMoreBtn');
const passwordGate     = document.getElementById('polaroidPasswordGate');
const passwordInput    = document.getElementById('polaroidPasswordInput');
const passwordError    = document.getElementById('polaroidPasswordError');


/* ------------------------------------------------------------
   Zufällige Reihenfolge (Fisher-Yates Algorithmus) — gilt nur
   für die gesperrten Polaroids, die öffentliche Auswahl bleibt
   in ihrer festen Reihenfolge.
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
   SHA-256-Hash berechnen (Web Crypto API, im Browser verfügbar
   ohne externe Library) — für den Passwort-Vergleich.
------------------------------------------------------------ */
async function sha256(text) {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}


/* ------------------------------------------------------------
   1. Öffentliche Auswahl sofort rendern (als Thumbnail — Klick-
   Verhalten hängt separat vom Passwort-Status ab, siehe unten),
   dann JSON laden für den Rest.
------------------------------------------------------------ */
renderItems(PUBLIC_FILENAMES, true);

fetch('../assets/polaroids/index.json')
  .then(res => res.json())
  .then(data => {
    const remaining = data.filter(filename => !PUBLIC_FILENAMES.includes(filename));
    lockedPolaroids = shuffleArray(remaining);

    if (isUnlocked) {
      // Schon in dieser Sitzung freigeschaltet — Rest sofort zeigen,
      // kein erneutes Passwort nötig
      revealLockedPolaroids();
    } else if (lockedPolaroids.length === 0) {
      passwordGate.classList.add('hidden');
    }
  })
  .catch(err => console.error('Fehler beim Laden von index.json:', err));


/* ------------------------------------------------------------
   2. Items rendern + Masonry
------------------------------------------------------------ */
function renderItems(filenames, isFirstBatch = false) {
  const newElements = [];

  filenames.forEach(filename => {
    const div = document.createElement('div');
    div.className = 'polaroid-item';
    div.dataset.filename = filename;
    div.dataset.download = DOWNLOAD_PATH + filename;

    const img = document.createElement('img');
    img.src     = THUMB_PATH + filename;
    img.alt     = '';
    img.loading = 'lazy';

    div.appendChild(img);
    div.addEventListener('click', () => handlePolaroidClick(div));
    grid.appendChild(div);
    newElements.push(div);
  });

  imagesLoaded(newElements, () => {
    const isFirstLoad = !masonryInstance;

    if (!masonryInstance) {
      masonryInstance = new Masonry(grid, {
        itemSelector: '.polaroid-item',
        percentPosition: true,
        gutter: 16
      });
    } else {
      masonryInstance.appended(newElements);
      masonryInstance.layout();
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        newElements.forEach(el => el.classList.add('is-visible'));

        if (isFirstLoad) {
          const footer = document.querySelector('.site-footer');
          if (footer) footer.classList.add('is-visible');
        }
      });
    });
  });
}


/* ------------------------------------------------------------
   3. Klick-Handler — gilt für ALLE Polaroids (öffentliche 10
   genauso wie die gesperrten). Ohne gültiges Passwort (diese
   Sitzung) öffnet sich die Lightbox NICHT — stattdessen scrollt
   die Seite zum Passwort-Feld + Shake-Hinweis.
------------------------------------------------------------ */
function handlePolaroidClick(item) {
  if (isUnlocked) {
    openLightbox(item);
    return;
  }

  passwordGate.scrollIntoView({ behavior: 'smooth', block: 'center' });

  // Kurze Verzögerung, damit der Scroll spürbar begonnen hat,
  // bevor die Shake-Animation losgeht — wirkt sonst wie zwei
  // unabhängige Ereignisse statt einer zusammenhängenden Reaktion
  window.setTimeout(() => {
    passwordGate.classList.remove('is-shaking');
    void passwordGate.offsetWidth; // Reflow erzwingen, damit die Animation bei wiederholtem Klick neu startet
    passwordGate.classList.add('is-shaking');
    passwordInput.focus();
  }, 150);

  passwordGate.addEventListener('animationend', () => {
    passwordGate.classList.remove('is-shaking');
  }, { once: true });
}


/* ------------------------------------------------------------
   4. Passwort-Prüfung
------------------------------------------------------------ */
passwordGate.addEventListener('submit', async (e) => {
  e.preventDefault();

  const enteredHash = await sha256(passwordInput.value);

  if (enteredHash === PASSWORD_HASH) {
    sessionStorage.setItem(SESSION_KEY, '1');
    isUnlocked = true;
    revealLockedPolaroids();
  } else {
    passwordError.hidden = false;
    passwordInput.value = '';
    passwordInput.focus();
  }
});

function revealLockedPolaroids() {
  passwordGate.classList.add('hidden');

  visibleCount = Math.min(ITEMS_PER_PAGE, lockedPolaroids.length);
  renderItems(lockedPolaroids.slice(0, visibleCount));

  if (lockedPolaroids.length > visibleCount) {
    loadMoreBtn.style.display = 'inline-block';
  }
}


/* ------------------------------------------------------------
   5. Load More
------------------------------------------------------------ */
loadMoreBtn.addEventListener('click', () => {
  const nextCount = Math.min(visibleCount + ITEMS_PER_PAGE, lockedPolaroids.length);
  renderItems(lockedPolaroids.slice(visibleCount, nextCount));
  visibleCount = nextCount;
  if (visibleCount >= lockedPolaroids.length) {
    loadMoreBtn.style.display = 'none';
  }
});


/* ------------------------------------------------------------
   6. Lightbox
------------------------------------------------------------ */
const lightbox      = document.getElementById('polaroidLightbox');
const lightboxImg   = document.getElementById('lightboxImg');
const lightboxDl    = document.getElementById('lightboxDownload');
const lightboxClose = document.getElementById('lightboxClose');
const lightboxBg    = document.getElementById('lightboxBackdrop');

function openLightbox(item) {
  item.classList.add('is-clicked');
  item.addEventListener('animationend', () => {
    item.classList.remove('is-clicked');
  }, { once: true });

  const downloadSrc = item.dataset.download;
  const filename     = item.dataset.filename;

  lightboxImg.src     = downloadSrc;
  lightboxImg.alt     = '';
  lightboxDl.href     = downloadSrc;
  lightboxDl.download = filename;

  window.setTimeout(() => {
    lightbox.classList.add('active');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }, 120);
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