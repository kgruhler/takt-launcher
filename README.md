# Takt Launcher – Webseite

Statische Seite (GitHub Pages): Produktseite DE (`index.html`) und EN (`en/index.html`), Datenschutz (DE/EN), Impressum.

- `assets/site.css`, `assets/site.js`: gemeinsam für alle Seiten. Drei Ansichten (Fokus, Papier, Ruhig) über `data-look` auf `<html>`; die Wahl liegt nur in `localStorage` (`takt-look`), keine Cookies. Zum Teilen oder Testen: `?look=papier`.
- `img/shots/{de,en}/`: echte App-Bildschirme (ohne Statusleiste) aus `TaktLauncher/docs/store/src/raw/`, 600 × 1304, WebP.
- `fonts/`: Schriften der App (OFL), nur die der aktiven Ansicht werden geladen.
- Keine externen Anfragen, keine Frameworks, kein Tracking.
