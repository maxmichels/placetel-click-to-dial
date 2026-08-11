/*
 * Gemeinsame Funktionen für Background-Service-Worker, Popup und Options-Seite.
 * Wird per <script src="shared.js"> (Popup/Options) bzw. importScripts (Background) geladen.
 * Enthält keine DOM-Zugriffe, daher in allen drei Kontexten lauffähig.
 */

const PLACETEL_BASE_URL = "https://api.placetel.de/v2";
const MAX_LOG_ENTRIES = 10;

/** Grobe Plausibilitätsprüfung einer eingegebenen/erkannten Telefonnummer. */
function validatePhoneNumber(input) {
  if (!input) return false;
  const re = /(\(?([\d \-)–+/(]+){6,}\)?([ .\-–/]?)([\d]+))/;
  return re.test(input);
}

/** Liest alle relevanten Einstellungen aus dem lokalen Storage (mit Defaults). */
async function getSettings() {
  const res = await chrome.storage.local.get([
    "api_token",
    "sipuid",
    "from_name",
    "active",
    "debugmode",
    "page",
    "log",
  ]);
  return {
    apiToken: res.api_token || "",
    sipuid: res.sipuid || "",
    fromName: res.from_name || "",
    active: res.active !== "false", // Default: aktiv
    debugmode: res.debugmode === "true",
    page: res.page || "1",
    log: res.log || [],
  };
}

/** Löst einen Placetel-Callback aus: Placetel ruft zuerst das eigene SIP-Gerät, dann das Ziel. */
async function callAction(phone) {
  const { apiToken, sipuid, fromName, debugmode } = await getSettings();

  if (!apiToken || !sipuid) {
    return { ok: false, error: "missing_settings" };
  }
  if (debugmode) {
    console.log("[Placetel Click-to-Dial] Debug-Modus aktiv – kein Anruf ausgelöst:", phone);
    return { ok: true, debug: true };
  }

  try {
    const response = await fetch(`${PLACETEL_BASE_URL}/calls`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ sipuid, target: phone, from_name: fromName }),
    });
    const json = await response.json().catch(() => null);
    if (!response.ok || (json && json.error)) {
      return { ok: false, error: (json && json.error) || `http_${response.status}` };
    }
    await saveOutgoingCall(phone);
    return { ok: true, data: json };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function fetchSipUsers() {
  const { apiToken } = await getSettings();
  if (!apiToken) return { ok: false, error: "missing_token" };
  try {
    const response = await fetch(`${PLACETEL_BASE_URL}/sip_users`, {
      headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
    });
    const json = await response.json();
    if (json.error) return { ok: false, error: json.error };
    return { ok: true, data: json };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function fetchRemoteCallLog() {
  const { apiToken } = await getSettings();
  if (!apiToken) return { ok: false, error: "missing_token" };
  try {
    const response = await fetch(`${PLACETEL_BASE_URL}/calls`, {
      headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
    });
    const json = await response.json();
    if (json.error) return { ok: false, error: json.error };
    return { ok: true, data: json };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

async function fetchAccountInfo() {
  const { apiToken } = await getSettings();
  if (!apiToken) return { ok: false, error: "missing_token" };
  try {
    const response = await fetch(`${PLACETEL_BASE_URL}/me`, {
      headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
    });
    const json = await response.json();
    if (json.error) return { ok: false, error: json.error };
    return { ok: true, data: json };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

/** Merkt sich einen ausgehenden Anruf lokal (jüngste zuerst, max. MAX_LOG_ENTRIES). */
async function saveOutgoingCall(number) {
  const { log } = await getSettings();
  const next = [[number, new Date().toISOString()], ...log].slice(0, MAX_LOG_ENTRIES);
  await chrome.storage.local.set({ log: next });
  return next;
}

async function clearCallLog() {
  await chrome.storage.local.set({ log: [] });
}
