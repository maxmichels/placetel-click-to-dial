(() => {
  const $ = (sel) => document.querySelector(sel);
  const form = $("#options-form");
  const apiTokenInput = $("#api_token");
  const sipuidSelect = $("#sipuid");
  const fromNameInput = $("#from_name");
  const debugCheckbox = $("#debugmode");
  const saveStatus = $("#save-status");

  async function populateSipUsers(selected) {
    const result = await fetchSipUsers();
    if (!result.ok) return;

    sipuidSelect.replaceChildren();
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = chrome.i18n.getMessage("sipUserPlaceholder");
    placeholder.disabled = true;
    sipuidSelect.appendChild(placeholder);

    result.data.forEach((user) => {
      const option = document.createElement("option");
      option.value = user.sipuid;
      option.textContent = `${user.name} | ${JSON.stringify(user.did)}`;
      sipuidSelect.appendChild(option);
    });

    if (selected) sipuidSelect.value = selected;
  }

  async function prefillFromAccountInfo() {
    if (fromNameInput.value) return; // Nutzereingabe nicht überschreiben
    const result = await fetchAccountInfo();
    if (result.ok && result.data.company) {
      fromNameInput.value = result.data.company;
    }
  }

  async function restore() {
    const { apiToken, sipuid, fromName, debugmode } = await getSettings();
    apiTokenInput.value = apiToken;
    fromNameInput.value = fromName;
    debugCheckbox.checked = debugmode;
    if (apiToken) {
      await populateSipUsers(sipuid);
      await prefillFromAccountInfo();
    }
  }

  function showSaved() {
    saveStatus.textContent = chrome.i18n.getMessage("savedStatus");
    saveStatus.hidden = false;
    setTimeout(() => (saveStatus.hidden = true), 2000);
  }

  async function onSubmit(event) {
    event.preventDefault();
    await chrome.storage.local.set({
      api_token: apiTokenInput.value.trim(),
      sipuid: sipuidSelect.value,
      from_name: fromNameInput.value.trim(),
      debugmode: debugCheckbox.checked ? "true" : "false",
    });
    showSaved();
    await populateSipUsers(sipuidSelect.value);
    await prefillFromAccountInfo();
  }

  form.addEventListener("submit", onSubmit);
  restore();
})();
