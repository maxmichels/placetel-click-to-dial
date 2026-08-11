/*
 * Lokalisiert statische Seiteninhalte über chrome.i18n / _locales/<lang>/messages.json.
 * Als erstes Script nach shared.js einbinden, läuft synchron beim Laden
 * (Script steht am Ende von <body>, DOM ist zu diesem Zeitpunkt bereits geparst).
 *
 * Unterstützte Attribute:
 *   data-i18n              -> textContent
 *   data-i18n-html          -> innerHTML (nur für eigene, vertrauenswürdige messages.json-Inhalte)
 *   data-i18n-placeholder   -> placeholder-Attribut
 *   data-i18n-title         -> title-Attribut
 *   data-i18n-doctitle      -> auf <html>, setzt document.title
 */
function localizePage(root = document) {
  const t = (key) => chrome.i18n.getMessage(key);

  root.querySelectorAll("[data-i18n]").forEach((el) => {
    const msg = t(el.getAttribute("data-i18n"));
    if (msg) el.textContent = msg;
  });

  root.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const msg = t(el.getAttribute("data-i18n-html"));
    if (msg) el.innerHTML = msg;
  });

  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const msg = t(el.getAttribute("data-i18n-placeholder"));
    if (msg) el.setAttribute("placeholder", msg);
  });

  root.querySelectorAll("[data-i18n-title]").forEach((el) => {
    const msg = t(el.getAttribute("data-i18n-title"));
    if (msg) el.setAttribute("title", msg);
  });

  const docTitleKey = document.documentElement.getAttribute("data-i18n-doctitle");
  if (docTitleKey) {
    const msg = t(docTitleKey);
    if (msg) document.title = msg;
  }
}

localizePage();
