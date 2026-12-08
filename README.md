# cinema
Undici app per tutta la troupe, dal copione al montaggio 🎥

Sito: https://mariomele.github.io/cinema/

## La home
La home ha due pagine. La pagina di presentazione ([`index.html`](index.html)) dice cos'è Cinema, mostra le undici app e spiega come installarle; il pulsante «Apri l'app» porta alla home dell'app ([`app/`](app/)), dove ci sono i tuoi progetti e tutti gli strumenti.

**Progetti condivisi.** Un progetto si crea una volta sola e vale per tutte le app: l'elenco sta in [`assets/progetti.js`](assets/progetti.js) (chiave `cinema.progetti.v1` nel browser, i dati restano sul telefono). Per ogni progetto la home dell'app mostra in quali app ci sono già i suoi dati, riconoscendolo dal titolo, e propone di aggiungere i progetti trovati nelle app. Le undici app (nome, icona, colore, descrizione nelle 7 lingue) sono in [`assets/apps.js`](assets/apps.js), usato da entrambe le pagine.

Nella home dell'app, per il progetto in uso, ci sono anche:
- **Troupe**: la rubrica condivisa ([`assets/troupe.js`](assets/troupe.js), chiave `cinema.troupe.v1`). Ogni persona si scrive una volta (ruolo, reparto, telefono, email, allergie e intolleranze, paga giornaliera e straordinario) e si aggiunge ai progetti. Call Sheet, Production Report e Budget la usano.
- **Montaggio** ([`app/montaggio.html`](app/montaggio.html)): il pacchetto per il montaggio, clip per clip. Unisce per scena, inquadratura e take i ciak e le note di Script Supervisor, card e ottiche di Camera Report, file audio di Sound Report, Marker e note di Continuity, e li esporta per DaVinci Resolve (ALE e CSV).
- **Liberatorie** ([`app/liberatorie.html`](app/liberatorie.html)): liberatorie da firmare sul telefono, compilate dalla troupe o a mano. I testi sono fac-simile di esempio da far verificare al legale della produzione.
- **Esporta / Importa**: tutto il progetto (dati di ogni app, foto e troupe) in un file solo, per passarlo a un altro telefono.

La pagina iniziale mette le undici app nell'ordine in cui si usano, dallo spoglio al montaggio: Breakdown & Stripboard → Budget → Location Scout → Shot List & Storyboard → Call Sheet → Script Supervisor → Camera Report → Sound Report → Continuity → Marker → Production Report. Le app sono disposte come un provino a contatto scuro, in una griglia a tessere (bento): ogni app è un fotogramma con il suo numero (A001…A011) e il colore solo nell'icona; le app che passano i dati alle altre hanno le tessere grandi e dicono a chi li passano.

In ogni app, nella schermata iniziale, il pulsante **‹ Cinema** in alto a sinistra riporta a questa pagina. Dentro un progetto lo stesso pulsante torna indietro alla schermata iniziale dell'app.

Le app funzionano offline: il service worker chiede prima la rete, così una versione nuova si vede subito, e usa la copia salvata quando non c'è campo.

Le regole grafiche della home sono in [`DESIGN.md`](DESIGN.md); cosa sono le app e per chi, in [`PRODUCT.md`](PRODUCT.md).

### Come passano i dati
Sempre con un pulsante di importazione, mai ricopiando a mano:
- **Breakdown** → Budget, Location Scout, Shot List, Call Sheet, Script Supervisor, Continuity, Production Report.
- **Location Scout** → Call Sheet. **Shot List** → Script Supervisor (inquadrature previste) e Camera Report (ottiche).
- **Call Sheet** → Production Report (orari previsti).
- **Script Supervisor** → Camera Report, Sound Report, Continuity, Production Report e il pacchetto per il montaggio.
- **Camera Report** e **Sound Report** → Production Report e il pacchetto per il montaggio.
- **Production Report** → Budget (giornate reali, ore e straordinari).
- **Marker** → DaVinci Resolve, direttamente.

### Lingue
La home e le undici app parlano sette lingue: italiano, inglese, spagnolo, francese, tedesco, portoghese e cinese. La prima volta si apre nella lingua del telefono (in inglese se non è fra queste). La lingua scelta, nella home o in una qualsiasi app, vale per tutte: resta finché non la cambi di nuovo. Nei termini del set che la troupe usa così (Clip, Take, TC, Roll, Rec) le traduzioni lasciano l'originale.

## Le app

| App | Cartella | Cosa fa |
|---|---|---|
| Breakdown & Stripboard | [`spoglio/`](spoglio/) | Spoglio della sceneggiatura e piano di lavorazione. Incolli il copione o carichi un file PDF, .txt, .fountain o .fdx (Final Draft): ogni intestazione INT./EST. diventa una scena con set, momento, pagine in ottavi e i personaggi che parlano già nel cast. Scheda di spoglio con 12 categorie colorate (cast, comparse, stunt, effetti, oggetti, arredo, veicoli, animali, costumi, trucco, suono, attrezzatura speciale). Piano a strisce colorate (interno/esterno × giorno/notte/alba-tramonto) da trascinare fra le giornate, con orari stimati, pagine e cast di ogni giorno e le indisponibilità degli attori segnalate. Le nuove versioni del copione arrivano come revisioni a colori. Report: day out of days del cast (SW, W, WF, H), set e location, elenchi degli elementi. Ogni giornata, o tutte insieme, diventa un foglio di Call Sheet già compilato. Stampa e PDF, backup JSON, annulla. |
| Budget | [`budget/`](budget/) | Preventivo e consuntivo per reparto, con i conti standard di un film già pronti (sopra la linea, sotto la linea, post, altro); ogni riga ha quantità, unità, tariffa e persone. Giornate e cast arrivano dal Breakdown; giornate reali, ore e straordinari di ogni persona dal Production Report, con le tariffe della troupe. Le ricevute fotografate restano nella voce di spesa. Oneri e imprevisti in percentuale, valute EUR, USD, GBP, CHF. Top sheet, dettaglio per reparto e scostamento; stampa e CSV. |
| Location Scout | [`location/`](location/) | Sopralluoghi: per ogni location stato (da vedere, candidata, opzionata, confermata, scartata), indirizzo, posizione GPS, link alle mappe, foto con didascalia, alba, tramonto e ore d'oro del giorno di ripresa, lista pratica (corrente, parcheggio, bagni, rumore, permessi…), contatti e costo. Confronta fino a tre candidate per lo stesso set e collega le location alle scene del Breakdown. La location confermata va nei luoghi del Call Sheet. Stampa e CSV. |
| Shot List & Storyboard | [`shotlist/`](shotlist/) | Le inquadrature di ogni scena (1A, 1B…) con taglio, ottica, movimento, camera, cast, note e minuti di preparazione, più un fotogramma: una foto o un disegno fatto col dito. Le scene arrivano dal Breakdown; le inquadrature passano allo Script Supervisor e le ottiche al Camera Report. Vista storyboard a 2 o 3 per riga; stampa e CSV. |
| Call Sheet | [`callsheet/`](callsheet/) | Il foglio di convocazione passo per passo: copertina con giornate, indirizzi e contatti, scene del giorno, sceneggiatura impaginata, una pagina per giornata (orari, shot list con orari previsti, convocati con contatti presi dalla troupe del progetto), location, emergenza e sicurezza. Allergie e intolleranze restano fuori dal foglio e vanno al catering con il conto dei pasti. Versioni numerate, controlli su cosa manca prima di mandarlo, anteprima live, export PDF (formato telefono 90×305 mm), HTML e JSON, evento per il calendario, riepilogo per WhatsApp. Gli orari passano al Production Report. |
| Script Supervisor | [`supervisor/`](supervisor/) | Le note di edizione sul set: ciak con cronometro e timecode, buone/riserve/scarti e scelta regia (anche dalla schermata di blocco con i tasti multimediali), camera e setup con le opzioni del modello, ottiche, ciak digitale, piano scene con le inquadrature previste dalla Shot List, raccordi con foto, report di giornata. Tasto Marker durante il take per segnare i punti da ritrovare. Nome file standard per camera nella forma A003C031 (camera, reel, C, clip), «Nuova card» porta il reel a +1. I ciak passano a Camera Report, Sound Report, Continuity e Production Report; è la fonte principale del pacchetto per il montaggio. Export PDF, Excel e CSV per DaVinci Resolve. |
| Camera Report | [`camera/`](camera/) | Rapporto di macchina per giornata e camera: card, roll e clip con scena, inquadratura, take, ottica, T-stop, ISO, otturatore, bilanciamento, filtri, fps e cerchiata. Le clip si caricano dai file ALE o CSV della camera o dello scarico, i ciak dallo Script Supervisor senza doppioni, le ottiche dalla Shot List. Scarico DIT per card (dischi, GB, copie, checksum, card formattata solo dopo due copie verificate). Card e clip passano al Production Report e al pacchetto per il montaggio. Stampa e CSV. |
| Sound Report | [`sound/`](sound/) | Il rapporto del fonico: per ogni giornata il roll del registratore con i file, il timecode di ingresso e uscita, le tracce e le take buone; anche wild track e room tone. I ciak si importano dallo Script Supervisor senza doppioni; il CSV va al montaggio e i file audio entrano nel pacchetto per il montaggio, abbinati alle clip. |
| Continuity | [`continuity/`](continuity/) | Foto di raccordo per personaggio e scena, divise per costume, trucco, capelli, oggetti e posizione, con il numero di cambio e le note. Viste per personaggio e per scena, e Confronta: due scene affiancate prima del ciak. Per ogni attore una scheda con misure, allergie e cambi d'abito, da stampare per costumi e trucco. Scene e personaggi arrivano dal Breakdown, i ciak girati dallo Script Supervisor. |
| Marker | [`marker/`](marker/) | La versione leggera per le piccole produzioni, senza Script Supervisor: marker col timecode ora del giorno, presi sul set con un tocco. Pulsanti grandi con i colori dei marker di DaVinci Resolve (nomi e colori modificabili, tasti 1–9), nota per il prossimo marker, intervalli con inizio e fine, nome file standard A003C031 su rotelle, tasto Rec facoltativo, sincronizzazione con la camera a mano, dal timecode LTC letto dal microfono o da una foto del display letta con l'OCR, schermo sempre acceso. Esporta un prompt per Claude che, con l'MCP di DaVinci Resolve, mette i marker sulle clip del Media Pool; lo stesso lavoro come script Python per Resolve; EDL, FCPXML per Final Cut Pro e CSV. |
| Production Report | [`report/`](report/) | Il rapporto di fine giornata: orari reali (convocazione, primo ciak, pranzo, fine riprese), scene previste, girate, parziali e aggiunte, pagine, setup, minuti girati, cast con gli orari, ritardi, incidenti e note, con le firme. Il piano arriva dal Breakdown, gli orari previsti dal Call Sheet, i ciak dallo Script Supervisor, card e clip dal Camera Report, le persone dalla troupe del progetto con le loro ore e straordinari; giornate e ore vanno al Budget. Totali a oggi con giorni di anticipo o ritardo. Stampa su una pagina e CSV. |

Tutte le app parlano sette lingue, funzionano offline e si installano sul telefono.

## Immagini di anteprima
Ogni pagina ha la sua immagine `og.png` da 1200×630 (la home in [`assets/og.png`](assets/og.png), ogni app nella sua cartella), con i meta `og:` e `twitter:`. Escono tutte da un solo modello, [`.impeccable/og/og.html`](.impeccable/og/og.html): senza parametri disegna la home (due strisce di pellicola con le undici app), con `?app=<cartella>` (per esempio `?app=camera`) disegna l'app con il suo colore, il numero A001…A011 e la riga «Prende da → Passa a» con le app collegate. Il modello usa percorsi `/assets/…`, quindi va aperto dalla radice del sito servita in locale e fotografato a 1200×630 con un browser headless. Dopo averle rifatte, alza il `?v=` dell'immagine nei meta di ogni `index.html`, così i social la ricaricano.

Per aggiungere un'app: crea una nuova cartella, aggiungi la sua voce in [`assets/apps.js`](assets/apps.js) (nell'ordine del lavoro, con un colore nuovo fra le variabili `--t-*`) e in [`.impeccable/og/og.html`](.impeccable/og/og.html) con i suoi collegamenti, metti nella sua schermata iniziale il pulsante «‹ Cinema», poi genera la sua `og.png`.
