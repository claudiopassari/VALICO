# Valico

Diagramma di Gantt e roadmap in un **unico file HTML** che funziona offline, senza server, account o dipendenze. Autore: Claudio Passari. Lingua del progetto: italiano (interfaccia, commenti, changelog, messaggi di commit).

## Vincoli che non si violano

- Il file distribuito (`dist/valico.html`) resta **unico e autonomo**: nessuna libreria esterna, CDN, font remoto o fase di build che trasformi il codice. Tutto ciò che serve è scritto nei moduli di `src/`.
- I dati del progetto non lasciano il dispositivo. Le sole connessioni ammesse sono quelle attivate esplicitamente dall'utente (assistente AI) o dall'autore (`APP.stats`, spento per impostazione).
- Compatibilità dei file: un progetto `.json` salvato con una versione precedente deve aprirsi senza perdite. Ogni nuovo campo ha un valore predefinito in `normalizeLoaded` (`src/js/03-model.js`); `APP.schema` cambia solo con una migrazione esplicita.
- Nessun dato reale di progetto nel repository (vedi `.gitignore`).

## Struttura

- `src/template.html`: struttura HTML, dialoghi e segnaposto `/*@css*/` e `/*@js*/`.
- `src/css/NN-nome.css` e `src/js/NN-nome.js`: moduli concatenati **in ordine di prefisso numerico**. Tutti i moduli JS stanno dentro un'unica funzione esterna `(function(){ 'use strict'; ... })();` definita nel modello: condividono lo stesso ambito, non usano `import`/`export` e non sono eseguibili da soli. Una funzione dichiarata in un modulo è visibile in tutti gli altri.
- `tools/build.js`: concatenazione senza trasformazioni → `dist/valico.html` e `docs/index.html` (GitHub Pages).
- `tests/`: `test.js`, `test2.js` (logica, jsdom) e `uiNN.js` (Playwright, Chromium). I test aprono `./app.html` e usano gli agganci di `window.GanttApp` definiti in `src/js/40-init.js`.

Moduli JS principali: `01-config` (APP, versione, note di versione, tavolozza), `03-model` (modello dati, caricamento), `06-calendar` (date, festivi, durate), `09-rigid-links`, `11-ops` (operazioni pure sul progetto), `12-state`, `13..16` (pannello Item), `19..26` (timeline), `27-file`, `28/30/31` (esportazioni immagine, PDF vettoriale, Excel), `29-roadmap`, `32-ai`, `33-render`, `39-keyboard`, `40-init`. Per trovare una funzione: `grep -n "function nome" src/js/*.js`.

## Flusso di lavoro

1. Modifica solo `src/`. Mai `dist/` o `docs/` a mano.
2. `node tools/build.js` dopo ogni modifica; `dist/` e `docs/` vanno nello stesso commit dei sorgenti (la CI fallisce se non coincidono).
3. Test: `bash tests/runall.sh` (tutti, lento) oppure `bash tests/runall.sh ui12 ui40` (solo quelli pertinenti durante lo sviluppo; suite completa prima del commit finale). Dipendenze: `npm ci`, `npx playwright install chromium`, poppler (`pdfinfo`, `pdftotext`, `pdffonts`).
4. Ogni nuova funzione ha almeno un test: nuovo file `tests/uiNN.js` con il numero successivo, che stampa `pass N fail M` (vedi i test esistenti).
5. Prima di leggere un modulo grande, cerca con `grep` e leggi solo le righe necessarie.

## Versioni e changelog

Per ogni rilascio, nello stesso commit:
- `APP.version` e `APP.date` in `src/js/01-config.js`;
- una voce in testa a `APP.notes` (stesso file) e la stessa voce in testa a `CHANGELOG.md` (`## X.Y.Z` e testo);
- messaggio di commit `X.Y.Z: sintesi delle novità`.

Modifiche che non cambiano il programma (test, documentazione, strumenti) non cambiano versione; messaggio di commit con prefisso descrittivo (es. `Test:`, `Sviluppo:`).
