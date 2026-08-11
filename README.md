# Placetel Click-to-Dial

Chromium extension, um aus dem Browser einen Anruf zu initiieren. Löst Anrufe über die
Placetel-REST-API aus (`POST /v2/calls`): Placetel ruft zuerst dein eigenes
SIP-Gerät an und verbindet danach zur Zielnummer. **Es findet kein Audio im
Browser statt** – der Browser stößt den Anruf nur an.

## Funktionen

- Klick auf `tel:`-Links auf beliebigen Webseiten löst einen Callback aus
- Manuelles Wählfeld im Popup
- Lokale Anruf-Historie sowie Historie über die Placetel-API
- SIP-User-Liste (Anklicken ruft die zugehörige Nebenstelle an)
- Kontextmenü: "Link anrufen", Auswahl anrufen, Adresse in Google Maps öffnen
- Ein/Aus-Schalter (Klick auf das Logo im Popup) und Debug-Modus (Einstellungen)

## Installation (Entwicklermodus)

### Microsoft Edge

1. `edge://extensions` öffnen
2. "Entwicklermodus" oben rechts aktivieren
3. "Entpackt laden" klicken und diesen Ordner (`edge-extension/`) auswählen

### Google Chrome

1. `chrome://extensions` öffnen
2. "Entwicklermodus" oben rechts aktivieren
3. "Entpackt laden" klicken und diesen Ordner (`edge-extension/`) auswählen

## Einrichtung

1. Auf das Zahnrad-Icon im Popup klicken (oder Erweiterungsdetails →
   Erweiterungsoptionen)
2. **API-Token** aus dem Placetel-Kundenportal (Einstellungen → API) eintragen
3. **SIP-User** aus der automatisch geladenen Liste auswählen
4. Optional: **Absendername**, wird beim Callback als `from_name` mitgesendet
5. Speichern – fertig

## Sprache

Die Erweiterung ist über `chrome.i18n` internationalisiert
(`_locales/de`, `_locales/en`). Sie zeigt automatisch die Sprache passend zur
Browsersprache an; ist die Browsersprache weder Deutsch noch Englisch, greift
Englisch als Fallback (`default_locale` in `manifest.json`).

Weitere Sprache ergänzen: `_locales/<code>/messages.json` (z. B. `fr`) mit
denselben Schlüsseln wie in `_locales/en/messages.json` anlegen — keine
Code-Änderung nötig.

## Bekannte Einschränkungen / mögliche Erweiterung

- Reines Click-to-Dial über die REST-API, kein In-Browser-Audio (kein WebRTC)
- Für echtes Telefonieren direkt im Browser wäre eine Anbindung an ein
  WebRTC-/SIP-fähiges SDK von Placetel nötig – aktuell nicht Teil dieser
  Erweiterung, aber als spätere Ausbaustufe denkbar
