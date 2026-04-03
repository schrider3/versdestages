// Übersetzung: elb | lu12 | lut | neu
const TRANSLATION = 'elb';

function extractVerseFromWrapper(wrapper) {
  // Deutschen Bibelstellen-Pattern: z.B. "Johannes 7:16" oder "1. Mose 1:1"
  const refPattern = /([1-3]?\s*[A-ZÄÖÜ][a-zäöüß\.]+(?:\s+[A-Za-zäöüßÄÖÜ]+)*\s+\d+:\d+(?:[–-]\d+)?)\s*$/;

  // Zuerst via DOM-Selektoren versuchen
  const textSelectors = ['[class*="text"]', '[id*="text"]', 'p:first-of-type', 'blockquote'];
  const refSelectors  = ['[class*="ref"]',  '[id*="ref"]',  '[class*="book"]', 'cite', 'small'];

  let text = '', ref = '';

  for (const sel of refSelectors) {
    const el = wrapper.querySelector(sel);
    if (el && refPattern.test(el.textContent.trim())) {
      ref = el.textContent.trim(); break;
    }
  }
  for (const sel of textSelectors) {
    const el = wrapper.querySelector(sel);
    if (el && el.textContent.trim().length > 10) {
      text = el.textContent.trim().replace(refPattern, '').trim(); break;
    }
  }

  // Fallback: Regex auf den gesamten Text anwenden
  if (!text) {
    const fullText = (wrapper.innerText || wrapper.textContent || '').trim();
    const match = fullText.match(/^([\s\S]+?)\s*([1-3]?\s*[A-ZÄÖÜ][a-zäöüß\.]+(?:\s+[A-Za-zäöüßÄÖÜ]+)*\s+\d+:\d+(?:[–-]\d+)?)\s*$/);
    if (match) {
      text = match[1].trim();
      ref  = match[2].trim();
    } else {
      text = fullText;
    }
  }

  return { text, ref };
}

function loadDailyVerse() {
  const verseTextEl = document.getElementById('verseText');
  const verseRefEl  = document.getElementById('verseReference');

  // Unsichtbaren Wrapper erstellen / leeren
  let wrapper = document.getElementById('dailyVersesWrapper');
  if (!wrapper) {
    wrapper = document.createElement('div');
    wrapper.id = 'dailyVersesWrapper';
    wrapper.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0;height:0;overflow:hidden;';
    document.body.appendChild(wrapper);
  } else {
    wrapper.innerHTML = '';
  }

  // Altes Widget-Script entfernen
  const old = document.querySelector('script[src*="dailyverses.net"]');
  if (old) old.remove();

  // Warten bis Widget-Content geschrieben wird
  const observer = new MutationObserver(() => {
    if (wrapper.children.length > 0 && wrapper.textContent.trim().length > 10) {
      observer.disconnect();
      const { text, ref } = extractVerseFromWrapper(wrapper);
      if (verseTextEl && text) verseTextEl.textContent = text;
      if (verseRefEl  && ref)  verseRefEl.textContent  = ref;
    }
  });
  observer.observe(wrapper, { childList: true, subtree: true });

  // Widget-Script von dailyverses.net laden
  const script = document.createElement('script');
  script.src = `https://dailyverses.net/get/verse.js?language=${TRANSLATION}`;
  script.async = true;
  document.body.appendChild(script);

  // Sicherheits-Timeout nach 8 Sekunden
  setTimeout(() => {
    observer.disconnect();
    if (wrapper.textContent.trim().length > 10) {
      const { text, ref } = extractVerseFromWrapper(wrapper);
      if (verseTextEl && text) verseTextEl.textContent = text;
      if (verseRefEl  && ref)  verseRefEl.textContent  = ref;
    }
  }, 8000);
}

// Beim Laden der Seite starten
window.addEventListener('load', loadDailyVerse);

// Automatisch um Mitternacht aktualisieren
function scheduleNextUpdate() {
  const now      = new Date();
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  setTimeout(() => { loadDailyVerse(); scheduleNextUpdate(); }, tomorrow - now);
}
scheduleNextUpdate();