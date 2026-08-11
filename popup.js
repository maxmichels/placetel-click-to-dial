(() => {
  const $ = (sel) => document.querySelector(sel);

  const phoneInput = $("#phone");
  const callButton = $("#call-button");
  const dialError = $("#dial-error");
  const toggleLogo = $("#toggle");
  const loading = $("#loading");
  const errorBanner = $("#error-banner");
  const localLogEl = $("#local-log");
  const localLogEmpty = $("#local-log-empty");
  const remoteLogEl = $("#remote-log");
  const sipUsersEl = $("#sip-users");
  const tabButtons = document.querySelectorAll(".tab-button");
  const pages = { 1: $("#page-1"), 2: $("#page-2"), 3: $("#page-3") };

  function setLoading(isLoading) {
    loading.hidden = !isLoading;
  }

  function showError(show) {
    errorBanner.hidden = !show;
  }

  function formatDate(iso) {
    try {
      return new Date(iso).toLocaleString("de-DE");
    } catch {
      return "";
    }
  }

  function copyToClipboard(el, number) {
    navigator.clipboard.writeText(number).then(() => {
      el.classList.add("copied");
      const original = el.querySelector(".number").textContent;
      el.querySelector(".number").textContent = chrome.i18n.getMessage("copiedText");
      setTimeout(() => {
        el.classList.remove("copied");
        el.querySelector(".number").textContent = original;
      }, 1000);
    });
  }

  function makeListItem({ number, meta, badge, cssClass, onClick }) {
    const item = document.createElement("div");
    item.className = "list-item" + (cssClass ? ` ${cssClass}` : "");

    const rowMain = document.createElement("div");
    rowMain.className = "row-main";

    const numberEl = document.createElement("span");
    numberEl.className = "number";
    numberEl.textContent = number;
    rowMain.appendChild(numberEl);

    if (badge) {
      const badgeEl = document.createElement("span");
      badgeEl.className = `badge ${badge.cssClass}`;
      badgeEl.textContent = badge.text;
      rowMain.appendChild(badgeEl);
    }

    item.appendChild(rowMain);

    if (meta) {
      const metaEl = document.createElement("span");
      metaEl.className = "meta";
      metaEl.textContent = meta;
      item.appendChild(metaEl);
    }

    item.addEventListener("click", onClick);
    item.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      copyToClipboard(item, number);
    });

    return item;
  }

  // Placetels /v2/calls-Antwort liefert kein einheitliches "direction"-Feld,
  // aber ein "type" (u. a. "missed", "voicemail", "busy", "accepted", …) und
  // die Gesprächsdauer. Daraus wird ein grober Status abgeleitet: eingehend,
  // ausgehend, verpasst oder Mailbox.
  function classifyRemoteCall(call) {
    const type = (call.type || "").toLowerCase();
    const direction = (call.direction || call.call_direction || "").toLowerCase();
    const isOutgoing = direction.startsWith("out");

    if (type === "voicemail") return "voicemail";
    if (["missed", "blocked", "unavailable", "congestion", "busy", "canceled", "cancelled"].includes(type)) {
      return "missed";
    }
    if (type === "accepted" || type === "answered") {
      return isOutgoing ? "outgoing" : "incoming";
    }
    if (typeof call.duration === "number" && call.duration === 0) return "missed";
    return isOutgoing ? "outgoing" : "incoming";
  }

  function statusBadge(status) {
    const map = {
      incoming: { key: "statusIncoming", cssClass: "badge-incoming" },
      outgoing: { key: "statusOutgoing", cssClass: "badge-outgoing" },
      missed: { key: "statusMissed", cssClass: "badge-missed" },
      voicemail: { key: "statusVoicemail", cssClass: "badge-voicemail" },
    };
    const entry = map[status];
    if (!entry) return null;
    return { text: chrome.i18n.getMessage(entry.key), cssClass: entry.cssClass };
  }

  async function renderLocalLog() {
    const { log } = await getSettings();
    localLogEl.replaceChildren();
    localLogEmpty.hidden = log.length > 0;
    log.forEach(([number, date]) => {
      localLogEl.appendChild(
        makeListItem({
          number,
          meta: formatDate(date),
          badge: statusBadge("outgoing"), // über die Erweiterung ausgelöste Anrufe sind immer ausgehend
          onClick: () => triggerCall(number),
        })
      );
    });
  }

  async function renderRemoteLog() {
    setLoading(true);
    const result = await fetchRemoteCallLog();
    setLoading(false);
    if (!result.ok) {
      showError(true);
      return;
    }
    showError(false);
    remoteLogEl.replaceChildren();
    (result.data || []).forEach((call) => {
      remoteLogEl.appendChild(
        makeListItem({
          number: call.from_number,
          meta: formatDate(call.received_at),
          badge: statusBadge(classifyRemoteCall(call)),
          onClick: () => triggerCall(call.from_number),
        })
      );
    });
  }

  async function renderSipUsers() {
    setLoading(true);
    const result = await fetchSipUsers();
    setLoading(false);
    if (!result.ok) {
      showError(true);
      return;
    }
    showError(false);
    sipUsersEl.replaceChildren();
    (result.data || []).forEach((user) => {
      sipUsersEl.appendChild(
        makeListItem({
          number: `${user.name} | ${JSON.stringify(user.did)}`,
          cssClass: user.online ? "online" : "offline",
          onClick: () => triggerCall(JSON.stringify(user.did)),
        })
      );
    });
  }

  async function triggerCall(number) {
    const result = await callAction(number);
    if (!result.ok) {
      showError(true);
    } else {
      showError(false);
      await renderLocalLog();
    }
  }

  function flashInvalid(el) {
    el.classList.add("invalid-flash");
    setTimeout(() => el.classList.remove("invalid-flash"), 1200);
  }

  async function handleCallButton() {
    const value = phoneInput.value.trim();
    const { apiToken, sipuid } = await getSettings();

    if (!apiToken || !sipuid) {
      dialError.textContent = chrome.i18n.getMessage("dialErrorMissingSettings");
      dialError.hidden = false;
      return;
    }
    if (!validatePhoneNumber(value)) {
      dialError.textContent = chrome.i18n.getMessage("dialErrorInvalidNumber");
      dialError.hidden = false;
      return;
    }
    dialError.hidden = true;
    await triggerCall(value);
    phoneInput.value = "";
  }

  function switchTab(page) {
    tabButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.page === page));
    Object.entries(pages).forEach(([key, el]) => {
      el.hidden = key !== page;
    });
    chrome.storage.local.set({ page });

    if (page === "2") renderRemoteLog();
    if (page === "3") renderSipUsers();
  }

  async function applyToggleState() {
    const { active } = await getSettings();
    toggleLogo.style.opacity = active ? "1" : "0.4";
  }

  async function toggleActive() {
    const { active } = await getSettings();
    await chrome.storage.local.set({ active: active ? "false" : "true" });
    applyToggleState();
  }

  async function init() {
    const { page } = await getSettings();
    switchTab(page || "1");
    applyToggleState();
    await renderLocalLog();

    callButton.addEventListener("click", handleCallButton);
    phoneInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleCallButton();
      }
    });
    toggleLogo.addEventListener("click", toggleActive);
    tabButtons.forEach((btn) => btn.addEventListener("click", () => switchTab(btn.dataset.page)));
    $("#clear-button").addEventListener("click", async () => {
      await clearCallLog();
      renderLocalLog();
    });
    $("#options-button").addEventListener("click", () => chrome.runtime.openOptionsPage());
    $("#openwindow-button").addEventListener("click", () => {
      chrome.windows.create({ type: "popup", url: "popup.html", focused: true, width: 320, height: 620 });
    });
  }

  init();
})();
