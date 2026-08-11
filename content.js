/*
 * Fängt Klicks auf tel:-Links ab und löst statt der Standard-Telefon-App
 * einen Placetel-Callback über den Service Worker aus.
 */
(() => {
  const state = { active: true, apiToken: "", sipuid: "", debugmode: false };

  chrome.storage.local
    .get(["active", "api_token", "sipuid", "debugmode"])
    .then((res) => {
      state.active = res.active !== "false";
      state.apiToken = res.api_token || "";
      state.sipuid = res.sipuid || "";
      state.debugmode = res.debugmode === "true";
    });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if ("active" in changes) state.active = changes.active.newValue !== "false";
    if ("api_token" in changes) state.apiToken = changes.api_token.newValue || "";
    if ("sipuid" in changes) state.sipuid = changes.sipuid.newValue || "";
    if ("debugmode" in changes) state.debugmode = changes.debugmode.newValue === "true";
  });

  document.addEventListener(
    "click",
    (event) => {
      if (!state.active) return;

      const link = event.target.closest && event.target.closest('a[href^="tel:"]');
      if (!link) return;

      event.preventDefault();

      if (!state.apiToken || !state.sipuid) {
        alert(chrome.i18n.getMessage("contentMissingSettingsAlert"));
        return;
      }

      const phone = link.getAttribute("href").replace("tel:", "");

      if (state.debugmode) {
        console.log("[Placetel Click-to-Dial] Debug-Modus aktiv – kein Anruf ausgelöst:", phone);
        return;
      }

      chrome.runtime.sendMessage({ type: "call", phone });
    },
    true
  );
})();
