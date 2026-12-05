# cinema
Una raccolta di app utili sul set 🎥

Sito: https://mariomele.github.io/cinema/

## La home
La pagina iniziale mette le quattro app nell'ordine in cui si usano, dallo spoglio al montaggio: Spoglio & Piano → Call Sheet → Script Supervisor → Marker. Ogni app è un'etichetta di nastro da camera, con il suo colore e un numero di rullo (A001…A004). Sotto la lista ci sono due blocchi: come passano i dati (una giornata del piano diventa un call sheet; note di edizione e marker finiscono sulle clip di DaVinci Resolve) e cosa vuol dire che restano sul telefono (offline, installabili, senza account, cinque lingue).

In ogni app, nella schermata iniziale, il pulsante **‹ Cinema** in alto a sinistra riporta a questa pagina. Dentro un progetto lo stesso pulsante torna indietro alla schermata iniziale dell'app.

Le app funzionano offline: il service worker chiede prima la rete, così una versione nuova si vede subito, e usa la copia salvata quando non c'è campo.

Le regole grafiche della home sono in [`DESIGN.md`](DESIGN.md); cosa sono le app e per chi, in [`PRODUCT.md`](PRODUCT.md).

## Le app

| App | Cartella | Cosa fa |
|---|---|---|
| Script Supervisor | [`supervisor/`](supervisor/) | Progetti multipli con date e luoghi per giornata. Note di edizione: ciak con cronometro e timecode, buone/riserve/scarti e scelta regia (anche dalla schermata di blocco con i tasti multimediali), camera e setup con le opzioni del modello (ND, risoluzioni, codec, profili, FPS) scelte su rulli, ottiche del set in uso, ciak digitale, piano scene con import del copione, schede di raccordo con foto, report di giornata. Tasto Marker (blu) durante il take per segnare i punti da ritrovare: finiscono nel take col loro timecode e negli export. Export PDF, Excel, CSV per DaVinci Resolve. Installabile sul telefono, funziona offline. |
| Call Sheet | [`callsheet/`](callsheet/) | Foglio di convocazione in 8 step: copertina con giornate, indirizzi e contatti, la scena, la sceneggiatura (incollata e impaginata), una pagina per giornata (orari, fasce, shot list con orari previsti, convocati per figura con nome, telefono ed email e totale persone), set e logistica. Progetti con versioni, memoria di persone e luoghi che compila da sola nomi e contatti, backup di tutto in un file. Anteprima live, export PDF (formato telefono 90×305 mm), HTML autonomo e JSON, condivisione e riepilogo per WhatsApp. Controlli su cosa manca prima di mandarlo, annulla e ripeti. Interfaccia e foglio in italiano, inglese, spagnolo, francese e cinese. Funziona offline e si installa come app. |
| Spoglio & Piano | [`spoglio/`](spoglio/) | Spoglio della sceneggiatura e piano di lavorazione. Incolli il copione o carichi un file .txt, .fountain o .fdx (Final Draft): ogni intestazione INT./EST. diventa una scena con set, momento, pagine in ottavi e i personaggi che parlano già nel cast. Scheda di spoglio con 12 categorie colorate (cast, comparse, stunt, effetti, oggetti, arredo, veicoli, animali, costumi, trucco, suono, attrezzatura speciale). Piano a strisce colorate (interno/esterno × giorno/notte/alba-tramonto) da trascinare con il dito o il mouse fra le giornate, con orari stimati, pagine e cast di ogni giorno. Report: day out of days del cast (SW, W, WF, H), set e location, elenchi degli elementi con scene e giornate. Ogni giornata, o tutte insieme, diventa un foglio di Call Sheet già compilato. Stampa e PDF, backup JSON, annulla, cinque lingue, offline e installabile. |
| Marker | [`marker/`](marker/) | Marker col timecode ora del giorno, presi sul set con un tocco. Pulsanti grandi con i colori dei marker di DaVinci Resolve (nomi e colori modificabili, tasti 1–9 da tastiera), nota per il prossimo marker, intervalli con inizio e fine, sincronizzazione con la camera a mano o leggendo il timecode LTC dal microfono o dall'ingresso audio, o da una foto del display del timecode letta con l'OCR, schermo sempre acceso. Esporta un prompt per Claude che, con l'MCP di DaVinci Resolve, mette i marker sulle clip del Media Pool che coprono quel timecode e dice quali non hanno trovato una clip; lo stesso lavoro come script Python da lanciare in Resolve; EDL dei marker per la timeline, FCPXML per Final Cut Pro e CSV. Cinque lingue, offline e installabile. |

Per aggiungere un'app: crea una nuova cartella, aggiungi una riga all'array `APPS` in `index.html` (nell'ordine del lavoro; il colore libero è il verde), metti nella sua schermata iniziale il pulsante «‹ Cinema» e un'immagine `og.png` da 1200×630 con i meta `og:` e `twitter:`.
