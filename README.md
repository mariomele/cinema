# cinema
Una raccolta di app utili sul set 🎥

Sito: https://mariomele.github.io/cinema/

| App | Cartella | Cosa fa |
|---|---|---|
| Script Supervisor | [`supervisor/`](supervisor/) | Progetti multipli con date e luoghi per giornata. Note di edizione: ciak con cronometro e timecode, buone/riserve/scarti e scelta regia (anche dalla schermata di blocco con i tasti multimediali), camera e setup con le opzioni del modello (ND, risoluzioni, codec, profili, FPS) scelte su rulli, ottiche del set in uso, ciak digitale, piano scene con import del copione, schede di raccordo con foto, report di giornata. Export PDF, Excel, CSV per DaVinci Resolve. Installabile sul telefono, funziona offline. |
| Call Sheet | [`callsheet/`](callsheet/) | Foglio di convocazione in 8 step: copertina con giornate, indirizzi e contatti, la scena, la sceneggiatura (incollata e impaginata), una pagina per giornata (orari, fasce, shot list con orari previsti, convocati per figura con nome, telefono ed email e totale persone), set e logistica. Progetti con versioni, memoria di persone e luoghi che compila da sola nomi e contatti, backup di tutto in un file. Anteprima live, export PDF (formato telefono 90×305 mm), HTML autonomo e JSON, condivisione e riepilogo per WhatsApp. Controlli su cosa manca prima di mandarlo, annulla e ripeti. Interfaccia e foglio in italiano, inglese, spagnolo, francese e cinese. Funziona offline e si installa come app. |

Per aggiungere un'app: crea una nuova cartella e aggiungi una riga all'array `APPS` in `index.html`.
