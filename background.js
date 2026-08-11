importScripts("shared.js");

const MENU_CALL_LINK = "call-link";
const MENU_CALL_SELECTION = "call-selection";
const MENU_OPEN_ADDRESS = "open-address";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: MENU_CALL_LINK,
    title: chrome.i18n.getMessage("menuCallLink"),
    contexts: ["link"],
    targetUrlPatterns: ["tel:*"],
  });
  chrome.contextMenus.create({
    id: MENU_CALL_SELECTION,
    title: chrome.i18n.getMessage("menuCallSelectionTemplate"),
    contexts: ["selection"],
  });
  chrome.contextMenus.create({
    id: MENU_OPEN_ADDRESS,
    title: chrome.i18n.getMessage("menuOpenAddress"),
    contexts: ["selection"],
  });
});

function openPopupWindow(url, width = 420, height = 620) {
  chrome.windows.create({ type: "popup", url, focused: true, width, height });
}

chrome.contextMenus.onClicked.addListener(async (info) => {
  switch (info.menuItemId) {
    case MENU_CALL_LINK: {
      const number = (info.linkUrl || "").replace("tel:", "");
      if (validatePhoneNumber(number)) {
        await callAction(number);
      }
      break;
    }
    case MENU_CALL_SELECTION: {
      const number = info.selectionText || "";
      if (validatePhoneNumber(number)) {
        await callAction(number);
      }
      break;
    }
    case MENU_OPEN_ADDRESS: {
      const address = encodeURIComponent(info.selectionText || "");
      openPopupWindow(`https://www.google.com/maps/search/?api=1&query=${address}`, 840, 650);
      break;
    }
  }
});

// Nachrichten vom Content-Script (tel:-Link-Klick) und vom Popup.
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "call" && message.phone) {
    callAction(message.phone).then(sendResponse);
    return true; // asynchrone Antwort
  }
  return false;
});
