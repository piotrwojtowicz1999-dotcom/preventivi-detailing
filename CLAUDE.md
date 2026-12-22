# Preventivi Car Detailing

App web (un solo file HTML, JS vanilla, nessun framework) per creare preventivi di car detailing e wrapping.
Lingua interfaccia e documenti: italiano. Nasce come artifact di Claude ma funziona anche in un browser normale.

## Struttura
- `src/head.html` CSS e <head> (variabili colore chiaro/scuro, componenti, stile "paper" dell'anteprima)
- `src/body.html` scheletro (header, tab, `#main`, `#layer` per modali)
- `src/data.js` marche/modelli con classe (U/B/S/V), listino di esempio, impostazioni di esempio
- `src/core.js` utilità, `Store`, stato `S`, `quoteModel()`, scheda "Nuovo preventivo"
- `src/export-tabs.js` schede Clienti/Listino/Storico/Impostazioni, generatori PDF (jsPDF + autotable) e Word (docx), anteprima
- `src/events.js` eventi delegati su `document`, backup/ripristino, avvio (`init`)
- `assets/logo.png` logo predefinito (incorporato in base64 al posto di `__LOGO__`)
- `build.py` → `dist/index.html`. Non modificare `dist/` a mano.
- `index.html` in radice = copia di `dist/index.html` pubblicata su GitHub Pages (ramo `main`, cartella radice). Dopo ogni modifica: `python3 build.py && cp dist/index.html index.html`.
- `tests/smoke.py` test di fumo (Playwright)

## Comandi
- `python3 build.py` compila · `npm install && npm test` compila e prova esportazione PDF/Word
- Gli script sono caricati a runtime da jsDelivr: jspdf@2.5.2, jspdf-autotable@3.8.4, docx@8.5.0 (lazy, in `ensure()`).

## Modello dati (documenti, un id per documento)
- `settings` impostazioni impresa/IBAN/IVA/acconto/condizioni/logo
- `catalog` `{items:[{id,cat,name,desc,p:[U,B,S,V]}]}` (assente = listino di esempio da `CATALOG_RAW`)
- `c_<id>` cliente · `q_<id>` preventivo (copia del draft + `total`, `vatRate`, `forfettario`, `depositOn`, `depositPct`)
- Classe veicolo: U utilitaria, B berlina/compatta, S SUV, V van/monovolume. Il prezzo di una riga = `catalog.p[classe]` finché `manual` è falso.
- `S.draft` è il preventivo in corso (copia anche in `localStorage.rzq_draft`).

## Archiviazione (`Store`)
- Nell'artifact Claude: capability `db` + `user`, percorso privato `data/users/<id>/<docId>` (`db.doc(...).set/delete`, `collection(...).onSnapshot`). Dichiarare `{db:{}, user:{}, downloads:true}`.
- Altrove (o se `claude.use('db')` è null): ripiego su `localStorage.rzq_docs`. Backup/ripristino JSON in Impostazioni.
- Mai scrivere dati di partenza al caricamento; i default vivono nel codice e si salvano solo su modifica.

## Esportazione
- `quoteModel(draft)` è l'unica fonte dei numeri: la usano anteprima (`paperHTML`), `buildPdf`, `buildDocx`. Se cambi un campo del documento, aggiorna tutti e tre.
- Il layout PDF/Word è pensato per stare in 1 pagina A4 con 4-5 voci; l'acconto è un riquadro in fondo; nessuna firma (rimossa su richiesta).
- File salvati con `saveFile()`: capability `downloads` nell'artifact, altrimenti `<a download>`.

## Convenzioni / insidie
- Eventi delegati su `document` (`data-act`, `data-c`, `data-v`, `data-d`, `data-ln`, `data-li`, `data-s`, `data-dep`). Non ri-renderizzare un campo con il focus: aggiorna solo riepilogo/totali.
- `S.catLock` evita che uno snapshot del database sovrascriva il listino mentre si digita.
- Nell'artifact sono bloccati `window.print`, `alert/confirm/prompt`, download diretti, `fetch` verso altri host: usare `ask()`/`toast()` e `saveFile()`.
- Dati di esempio: impresa e IBAN sono fittizi (IBAN di documentazione).

## Idee non ancora fatte
- Più marche/modelli; pacchetti di lavorazioni predefiniti; numerazione per anno configurabile; più immagini/foto nel preventivo; stato preventivo (inviato/accettato).
