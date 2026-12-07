// Le undici app di Cinema, nell'ordine del lavoro: le usano la pagina di presentazione e la home dell'app.
// href e icon sono relativi alla cartella cinema/; job è la riga che dice cosa fa e desc la descrizione della scheda, nelle 7 lingue.
self.CINEMA_APPS = [
 {
  "id": "spoglio",
  "href": "spoglio/",
  "icon": "spoglio/icon.svg",
  "name": "Breakdown & Stripboard",
  "c": "--t-white",
  "job": {
   "it": "Dal copione alle giornate di ripresa",
   "en": "From script to shooting days",
   "es": "Del guion a las jornadas de rodaje",
   "fr": "Du scénario aux journées de tournage",
   "de": "Vom Drehbuch zu den Drehtagen",
   "pt": "Do guião aos dias de filmagem",
   "zh": "从剧本到拍摄日"
  },
  "desc": {
   "it": "Incolli il copione: ogni scena diventa una striscia con cast, oggetti e reparti. Trascini le strisce nelle giornate e il piano di lavorazione è fatto; una giornata diventa un Call Sheet già compilato.",
   "en": "Paste the script: every scene becomes a strip with cast, props and departments. Drag the strips into shooting days and the schedule is done; a day becomes a Call Sheet already filled in.",
   "es": "Pegas el guion: cada escena se convierte en una tira con reparto, atrezo y departamentos. Arrastras las tiras a las jornadas y el plan de rodaje está hecho; una jornada se convierte en una hoja de citación ya rellenada.",
   "fr": "Collez le scénario : chaque séquence devient une bande avec comédiens, accessoires et départements. Glissez les bandes dans les journées et le plan de travail est prêt ; une journée devient une feuille de service déjà remplie.",
   "de": "Drehbuch einfügen: Jede Szene wird ein Streifen mit Besetzung, Requisiten und Abteilungen. Die Streifen in die Drehtage ziehen, und der Drehplan steht; ein Tag wird zur fertig ausgefüllten Tagesdispo.",
   "pt": "Colas o guião: cada cena torna-se uma tira com elenco, adereços e departamentos. Arrastas as tiras para os dias e o plano de rodagem está feito; um dia torna-se uma ordem do dia já preenchida.",
   "zh": "粘贴剧本：每场戏变成一条场景条，带演员、道具和各部门。把场景条拖进拍摄日，拍摄计划就排好了；某一天还能直接生成填好的通告单。"
  }
 },
 {
  "id": "budget",
  "href": "budget/",
  "icon": "budget/icon.svg",
  "name": "Budget",
  "c": "--t-teal",
  "job": {
   "it": "Preventivo e consuntivo per reparto",
   "en": "Budget and actuals by department",
   "es": "Presupuesto y coste real por departamento",
   "fr": "Devis et coût réel par département",
   "de": "Kalkulation und Ist-Kosten pro Abteilung",
   "pt": "Orçamento e custo real por departamento",
   "zh": "按部门的预算与实际花费"
  },
  "desc": {
   "it": "Preventivo e consuntivo per reparto, con i conti standard di un film già pronti. Giornate e cast arrivano dal Breakdown, le giornate reali e gli straordinari dal Production Report; totali, oneri e imprevisti si calcolano da soli. Esporta in CSV.",
   "en": "Budget and actuals by department, with a film's standard accounts ready to fill. Shooting days and cast come from Breakdown, actual days and overtime from the Production Report; totals, fringes and contingency add up on their own. Exports to CSV.",
   "es": "Presupuesto y coste real por departamento, con las cuentas habituales de una película ya preparadas. Jornadas y reparto llegan del Breakdown, las jornadas reales y las horas extra del Production Report; totales, cargas e imprevistos se calculan solos. Exporta a CSV.",
   "fr": "Devis et coût réel par département, avec les postes habituels d'un film déjà prêts. Journées et comédiens viennent du Breakdown, journées réelles et heures sup. du Production Report ; totaux, charges et imprévus se calculent seuls. Export CSV.",
   "de": "Kalkulation und Ist-Kosten pro Abteilung, mit den üblichen Konten eines Films. Drehtage und Besetzung kommen aus dem Breakdown, tatsächliche Drehtage und Überstunden aus dem Production Report; Summen, Nebenkosten und Reserve rechnen sich selbst. Export als CSV.",
   "pt": "Orçamento e custo real por departamento, com as rubricas habituais de um filme já prontas. Dias e elenco vêm do Breakdown, os dias reais e as horas extra do Production Report; totais, encargos e imprevistos calculam-se sozinhos. Exporta em CSV.",
   "zh": "按部门的预算与实际花费，电影常用科目已备好。拍摄日和演员来自 Breakdown，实际天数和加班来自 Production Report；合计、附加费用和不可预见费自动计算。可导出 CSV。"
  }
 },
 {
  "id": "location",
  "href": "location/",
  "icon": "location/icon.svg",
  "name": "Location Scout",
  "c": "--t-green",
  "job": {
   "it": "Sopralluoghi con foto, GPS e orari del sole",
   "en": "Scouting with photos, GPS and sun times",
   "es": "Localizaciones con fotos, GPS y horas de sol",
   "fr": "Repérages avec photos, GPS et soleil",
   "de": "Motivsuche mit Fotos, GPS und Sonnenzeiten",
   "pt": "Repérage com fotos, GPS e horas do sol",
   "zh": "勘景：照片、GPS 和日照时间"
  },
  "desc": {
   "it": "Per ogni posto foto, posizione GPS, alba e tramonto del giorno di ripresa, una lista di controllo e le note. Confronti i candidati fianco a fianco e colleghi le location alle scene del Breakdown.",
   "en": "For every place: photos, GPS position, sunrise and sunset on the shooting day, a checklist and notes. Compare candidates side by side and link locations to the Breakdown scenes.",
   "es": "Para cada lugar: fotos, posición GPS, salida y puesta de sol del día de rodaje, una lista de control y notas. Comparas candidatos lado a lado y vinculas las localizaciones a las escenas del Breakdown.",
   "fr": "Pour chaque lieu : photos, position GPS, lever et coucher du soleil le jour du tournage, une liste de contrôle et des notes. Comparez les candidats côte à côte et reliez les décors aux séquences du Breakdown.",
   "de": "Für jeden Ort: Fotos, GPS-Position, Sonnenauf- und -untergang am Drehtag, eine Checkliste und Notizen. Kandidaten nebeneinander vergleichen und Motive mit den Szenen aus dem Breakdown verknüpfen.",
   "pt": "Para cada sítio: fotos, posição GPS, nascer e pôr do sol no dia de rodagem, uma lista de verificação e notas. Comparas candidatos lado a lado e ligas os locais às cenas do Breakdown.",
   "zh": "每个地点都有照片、GPS 位置、拍摄当天的日出日落时间、检查清单和备注。可以并排比较备选地点，并把地点关联到 Breakdown 的场次。"
  }
 },
 {
  "id": "shotlist",
  "href": "shotlist/",
  "icon": "shotlist/icon.svg",
  "name": "Shot List & Storyboard",
  "c": "--t-violet",
  "job": {
   "it": "Inquadrature e storyboard per scena",
   "en": "Shots and storyboard for every scene",
   "es": "Planos y storyboard por escena",
   "fr": "Plans et storyboard par séquence",
   "de": "Einstellungen und Storyboard pro Szene",
   "pt": "Planos e storyboard por cena",
   "zh": "每场戏的镜头与分镜"
  },
  "desc": {
   "it": "Le inquadrature di ogni scena: misura, ottica, movimento, macchina e tempi di preparazione, con uno schizzo per lo storyboard. Le scene si prendono dal Breakdown; le inquadrature passano allo Script Supervisor e le ottiche al Camera Report. Si stampa la lista per il set.",
   "en": "The shots of every scene: size, lens, movement, camera and setup time, with a sketch for the storyboard. Scenes come from Breakdown; shots go to Script Supervisor and lenses to Camera Report. Print the list for the set.",
   "es": "Los planos de cada escena: tamaño, óptica, movimiento, cámara y tiempo de preparación, con un boceto para el storyboard. Las escenas llegan del Breakdown; los planos pasan al Script Supervisor y las ópticas al Camera Report. Imprimes la lista para el set.",
   "fr": "Les plans de chaque séquence : valeur, focale, mouvement, caméra et temps de mise en place, avec un croquis pour le storyboard. Les séquences viennent du Breakdown ; les plans vont au Script Supervisor et les focales au Camera Report. La liste s'imprime pour le plateau.",
   "de": "Die Einstellungen jeder Szene: Größe, Objektiv, Bewegung, Kamera und Umbauzeit, mit einer Skizze fürs Storyboard. Die Szenen kommen aus dem Breakdown; die Einstellungen gehen an den Script Supervisor, die Objektive an den Camera Report. Die Liste lässt sich fürs Set drucken.",
   "pt": "Os planos de cada cena: escala, objetiva, movimento, câmara e tempo de preparação, com um esboço para o storyboard. As cenas vêm do Breakdown; os planos passam para o Script Supervisor e as objetivas para o Camera Report. Imprimes a lista para o set.",
   "zh": "每场戏的镜头：景别、镜头焦段、运动、机位和准备时间，并可画分镜草图。场次来自 Breakdown；镜头会传给 Script Supervisor，焦段会传给 Camera Report。可打印给片场使用。"
  }
 },
 {
  "id": "callsheet",
  "href": "callsheet/",
  "icon": "callsheet/icon.svg",
  "name": "Call Sheet",
  "c": "--t-yellow",
  "job": {
   "it": "Il foglio di convocazione, in PDF",
   "en": "The call sheet, as a PDF",
   "es": "La hoja de citación, en PDF",
   "fr": "La feuille de service, en PDF",
   "de": "Die Tagesdispo als PDF",
   "pt": "A ordem do dia, em PDF",
   "zh": "PDF 格式的通告单"
  },
  "desc": {
   "it": "Il foglio di convocazione passo per passo: orari, troupe e cast con i contatti, scene del giorno, location e note. Ne esce un PDF da mandare sul telefono, con le versioni numerate, e un evento per il calendario; gli orari passano al Production Report.",
   "en": "The call sheet step by step: times, crew and cast with contacts, the day's scenes, locations and notes. Out comes a PDF to send to phones, with numbered versions, and a calendar event; the times go to the Production Report.",
   "es": "La hoja de citación paso a paso: horarios, equipo y reparto con contactos, escenas del día, localizaciones y notas. Sale un PDF para mandar al móvil, con versiones numeradas, y un evento para el calendario; los horarios pasan al Production Report.",
   "fr": "La feuille de service pas à pas : horaires, équipe et comédiens avec contacts, séquences du jour, décors et notes. Il en sort un PDF à envoyer sur les téléphones, avec des versions numérotées, et un événement d'agenda ; les horaires vont au Production Report.",
   "de": "Die Tagesdispo Schritt für Schritt: Zeiten, Team und Besetzung mit Kontakten, Szenen des Tages, Motive und Notizen. Heraus kommt ein PDF fürs Handy, mit nummerierten Versionen, und ein Kalendereintrag; die Zeiten gehen an den Production Report.",
   "pt": "A ordem do dia passo a passo: horários, equipa e elenco com contactos, cenas do dia, locais e notas. Sai um PDF para enviar para o telemóvel, com versões numeradas, e um evento para o calendário; os horários passam para o Production Report.",
   "zh": "一步步填写通告单：时间、剧组和演员及联系方式、当天场次、地点和备注。生成可发到手机的 PDF，并按版本编号，还可导出日历事件；时间会传给 Production Report。"
  }
 },
 {
  "id": "supervisor",
  "href": "supervisor/",
  "icon": "supervisor/icons/icon-192.png",
  "name": "Script Supervisor",
  "c": "--t-blue",
  "job": {
   "it": "Note di edizione e ciak col timecode",
   "en": "Script notes and takes with timecode",
   "es": "Notas de continuidad y tomas con timecode",
   "fr": "Notes de scripte et prises au timecode",
   "de": "Script-Notizen und Takes mit Timecode",
   "pt": "Notas de continuidade e takes com timecode",
   "zh": "场记笔记与带时间码的镜次"
  },
  "desc": {
   "it": "Le note di edizione sul set: ogni ciak con timecode, buona o da scartare anche dal blocco schermo, note e raccordi per scena. Le inquadrature previste arrivano dalla Shot List; i ciak passano a Camera Report, Continuity e Production Report, e arrivano sulle clip in DaVinci Resolve.",
   "en": "Script notes on set: every take with timecode, good or NG even from the lock screen, notes and continuity for each scene. Planned shots come from the Shot List; takes go to Camera Report, Continuity and the Production Report, and onto the clips in DaVinci Resolve.",
   "es": "Las notas de continuidad en el set: cada toma con timecode, buena o mala incluso desde la pantalla de bloqueo, notas y raccord por escena. Los planos previstos llegan de la Shot List; las tomas pasan a Camera Report, Continuity y Production Report, y llegan a los clips en DaVinci Resolve.",
   "fr": "Les notes de scripte sur le plateau : chaque prise au timecode, bonne ou NG même depuis l'écran verrouillé, notes et raccords par séquence. Les plans prévus viennent de la Shot List ; les prises vont au Camera Report, à Continuity et au Production Report, et sur les plans dans DaVinci Resolve.",
   "de": "Script-Notizen am Set: jeder Take mit Timecode, gut oder NG sogar vom Sperrbildschirm, Notizen und Anschlüsse pro Szene. Die geplanten Einstellungen kommen aus der Shot List; die Takes gehen an Camera Report, Continuity und Production Report und landen auf den Clips in DaVinci Resolve.",
   "pt": "As notas de continuidade no set: cada take com timecode, bom ou NG até no ecrã bloqueado, notas e raccord por cena. Os planos previstos vêm da Shot List; os takes passam para o Camera Report, a Continuity e o Production Report, e chegam aos clips no DaVinci Resolve.",
   "zh": "片场场记：每条镜次带时间码，锁屏也能标记可用或 NG，并按场次记笔记和连戏。计划镜头来自 Shot List；镜次会传给 Camera Report、Continuity 和 Production Report，并落到 DaVinci Resolve 的片段上。"
  }
 },
 {
  "id": "camera",
  "href": "camera/",
  "icon": "camera/icon.svg",
  "name": "Camera Report",
  "c": "--t-orange",
  "job": {
   "it": "Card, ottiche e scarico del DIT",
   "en": "Cards, lenses and the DIT offload",
   "es": "Tarjetas, ópticas y descarga del DIT",
   "fr": "Cartes, optiques et déchargement du DIT",
   "de": "Karten, Objektive und DIT-Sicherung",
   "pt": "Cartões, objetivas e descarga do DIT",
   "zh": "存储卡、镜头与 DIT 备份"
  },
  "desc": {
   "it": "Il rapporto di macchina: per ogni camera le card, i roll e le clip con ottica, diaframma e ISO, e lo scarico del DIT con le copie verificate. I ciak si importano dallo Script Supervisor senza doppioni, le ottiche dalla Shot List; card e clip passano al Production Report.",
   "en": "The camera report: for each camera the cards, rolls and clips with lens, stop and ISO, plus the DIT offload with verified copies. Takes import from Script Supervisor without duplicates, lenses from the Shot List; cards and clips go to the Production Report.",
   "es": "El parte de cámara: para cada cámara las tarjetas, rollos y clips con óptica, diafragma e ISO, y la descarga del DIT con copias verificadas. Las tomas se importan del Script Supervisor sin duplicados, las ópticas de la Shot List; tarjetas y clips pasan al Production Report.",
   "fr": "Le rapport caméra : pour chaque caméra les cartes, bobines et plans avec focale, diaphragme et ISO, et le déchargement du DIT avec copies vérifiées. Les prises s'importent du Script Supervisor sans doublons, les focales de la Shot List ; cartes et plans vont au Production Report.",
   "de": "Der Kamerabericht: pro Kamera Karten, Rollen und Clips mit Objektiv, Blende und ISO, dazu die DIT-Sicherung mit geprüften Kopien. Takes kommen ohne Doppelte aus dem Script Supervisor, Objektive aus der Shot List; Karten und Clips gehen an den Production Report.",
   "pt": "O relatório de câmara: para cada câmara os cartões, rolos e clips com objetiva, diafragma e ISO, e a descarga do DIT com cópias verificadas. Os takes importam-se do Script Supervisor sem duplicados, as objetivas da Shot List; cartões e clips passam para o Production Report.",
   "zh": "摄影报告：每台机器的存储卡、卷号和片段，带镜头、光圈和 ISO，以及 DIT 备份和校验。镜次可从 Script Supervisor 导入，不会重复，焦段来自 Shot List；存储卡和片段会传给 Production Report。"
  }
 },
 {
  "id": "sound",
  "href": "sound/",
  "icon": "sound/icon.svg",
  "name": "Sound Report",
  "c": "--t-lime",
  "job": {
   "it": "Il rapporto del fonico, take per take",
   "en": "The sound mixer's report, take by take",
   "es": "El parte de sonido, toma a toma",
   "fr": "Le rapport son, prise par prise",
   "de": "Der Tonbericht, Take für Take",
   "pt": "O relatório de som, take a take",
   "zh": "录音师报表，逐条记录"
  },
  "desc": {
   "it": "Il rapporto del fonico: per ogni giornata il roll del registratore con i file, il timecode di ingresso e uscita, le tracce e le buone; anche wild track e room tone. I ciak si importano dallo Script Supervisor senza doppioni; il CSV va diretto al montaggio.",
   "en": "The sound mixer's report: for each day the recorder roll with files, timecode in and out, tracks and good takes; wild tracks and room tone too. Takes import from Script Supervisor without duplicates; the CSV goes straight to editing.",
   "es": "El parte de sonido: para cada jornada el rollo de la grabadora con los archivos, el timecode de entrada y salida, las pistas y las buenas; también wild tracks y room tone. Las tomas se importan del Script Supervisor sin duplicados; el CSV va directo al montaje.",
   "fr": "Le rapport son : pour chaque journée le roll de l'enregistreur avec les fichiers, le timecode d'entrée et de sortie, les pistes et les bonnes prises ; aussi les sons seuls et les ambiances. Les prises s'importent du Script Supervisor sans doublons ; le CSV part directement au montage.",
   "de": "Der Tonbericht: pro Drehtag die Rolle des Recorders mit Dateien, Timecode Ein und Aus, Spuren und guten Takes; auch Wildtracks und Atmo. Takes kommen ohne Doppelte aus dem Script Supervisor; die CSV geht direkt in den Schnitt.",
   "pt": "O relatório de som: para cada dia o rolo do gravador com os ficheiros, o timecode de entrada e saída, as pistas e os bons; também wild tracks e room tone. Os takes importam-se do Script Supervisor sem duplicados; o CSV vai direto para a montagem.",
   "zh": "录音师报表：每个拍摄日的录音卷，含文件、入点和出点时间码、音轨和可用条；也包括单录声和环境底噪。镜次可从 Script Supervisor 导入，不会重复；CSV 可直接交给剪辑。"
  }
 },
 {
  "id": "continuity",
  "href": "continuity/",
  "icon": "continuity/icon.svg",
  "name": "Continuity",
  "c": "--t-pink",
  "job": {
   "it": "Foto di raccordo per personaggio",
   "en": "Continuity photos by character",
   "es": "Fotos de raccord por personaje",
   "fr": "Photos de raccord par personnage",
   "de": "Anschlussfotos pro Figur",
   "pt": "Fotos de raccord por personagem",
   "zh": "按角色的连戏照片"
  },
  "desc": {
   "it": "Le foto di raccordo per personaggio e per scena: trucco, costumi e oggetti, con la scena prima a portata di mano per rifare lo stesso look. Scene e personaggi arrivano dal Breakdown, i ciak girati dallo Script Supervisor.",
   "en": "Continuity photos by character and by scene: makeup, costume and props, with the previous scene at hand to match the look. Scenes and characters come from Breakdown, the takes shot from Script Supervisor.",
   "es": "Fotos de raccord por personaje y por escena: maquillaje, vestuario y objetos, con la escena anterior a mano para repetir el mismo look. Escenas y personajes llegan del Breakdown, las tomas rodadas del Script Supervisor.",
   "fr": "Les photos de raccord par personnage et par séquence : maquillage, costumes et accessoires, avec la séquence précédente sous la main pour refaire le même look. Séquences et personnages viennent du Breakdown, les prises tournées du Script Supervisor.",
   "de": "Anschlussfotos pro Figur und Szene: Maske, Kostüm und Requisiten, mit der vorherigen Szene zur Hand, um den Look zu treffen. Szenen und Figuren kommen aus dem Breakdown, die gedrehten Takes aus dem Script Supervisor.",
   "pt": "Fotos de raccord por personagem e por cena: caracterização, guarda-roupa e objetos, com a cena anterior à mão para repetir o mesmo look. Cenas e personagens vêm do Breakdown, os takes filmados do Script Supervisor.",
   "zh": "按角色和场次整理的连戏照片：化妆、服装和道具，随时对照上一场来保持造型一致。场次和角色来自 Breakdown，已拍镜次来自 Script Supervisor。"
  }
 },
 {
  "id": "marker",
  "href": "marker/",
  "icon": "marker/icon.svg",
  "name": "Marker",
  "c": "--t-red",
  "job": {
   "it": "Marker per le piccole produzioni",
   "en": "Markers for small productions",
   "es": "Marcadores para producciones pequeñas",
   "fr": "Marqueurs pour les petites productions",
   "de": "Marker für kleine Produktionen",
   "pt": "Marcadores para produções pequenas",
   "zh": "小型制作的标记"
  },
  "desc": {
   "it": "La versione leggera per le piccole produzioni, senza Script Supervisor. Un tocco segna il momento col timecode ora del giorno: buona, da rivedere, errore, idea. A fine giornata i marker vanno sulle clip in DaVinci Resolve con un file EDL, FCPXML o CSV, o con un prompt per Claude.",
   "en": "The light version for small productions without a script supervisor. One tap marks the moment with time-of-day timecode: good, review, error, idea. At wrap the markers go onto the clips in DaVinci Resolve with an EDL, FCPXML or CSV file, or a prompt for Claude.",
   "es": "La versión ligera para producciones pequeñas, sin script. Un toque marca el momento con timecode de hora del día: buena, revisar, error, idea. Al final del día los marcadores van a los clips en DaVinci Resolve con un archivo EDL, FCPXML o CSV, o con un prompt para Claude.",
   "fr": "La version légère pour les petites productions, sans scripte. Un geste marque l'instant au timecode heure du jour : bonne, à revoir, erreur, idée. En fin de journée les marqueurs vont sur les plans dans DaVinci Resolve avec un fichier EDL, FCPXML ou CSV, ou un prompt pour Claude.",
   "de": "Die leichte Version für kleine Produktionen ohne Script. Ein Tippen markiert den Moment mit Tageszeit-Timecode: gut, prüfen, Fehler, Idee. Nach Drehschluss landen die Marker per EDL, FCPXML oder CSV oder mit einem Prompt für Claude auf den Clips in DaVinci Resolve.",
   "pt": "A versão leve para produções pequenas, sem continuísta. Um toque marca o momento com timecode da hora do dia: bom, rever, erro, ideia. No fim do dia os marcadores vão para os clips no DaVinci Resolve com um ficheiro EDL, FCPXML ou CSV, ou um prompt para o Claude.",
   "zh": "适合没有场记的小型制作的轻量版。轻点一下，用时间码记录当下：可用、待看、错误、想法。收工后，通过 EDL、FCPXML、CSV 文件或给 Claude 的提示，把标记放到 DaVinci Resolve 的片段上。"
  }
 },
 {
  "id": "report",
  "href": "report/",
  "icon": "report/icon.svg",
  "name": "Production Report",
  "c": "--t-grey",
  "job": {
   "it": "Il rapporto di fine giornata",
   "en": "The end-of-day report",
   "es": "El parte de fin de jornada",
   "fr": "Le rapport de fin de journée",
   "de": "Der Bericht zum Drehschluss",
   "pt": "O relatório de fim de dia",
   "zh": "收工后的制片报告"
  },
  "desc": {
   "it": "Il rapporto di fine giornata: scene e pagine girate, orari, cast, ritardi e incidenti, e quanto manca alla fine. Il piano arriva dal Breakdown, gli orari previsti dal Call Sheet, i ciak dallo Script Supervisor e card e clip dal Camera Report; le giornate reali vanno al Budget e si stampa da firmare.",
   "en": "The end-of-day report: scenes and pages shot, times, cast, delays and incidents, and how much is left. The plan comes from Breakdown, planned times from the Call Sheet, takes from Script Supervisor and cards and clips from Camera Report; actual days go to the Budget. Print it to sign.",
   "es": "El parte de fin de jornada: escenas y páginas rodadas, horarios, reparto, retrasos e incidentes, y cuánto falta. El plan llega del Breakdown, los horarios previstos del Call Sheet, las tomas del Script Supervisor y tarjetas y clips del Camera Report; las jornadas reales van al Budget y se imprime para firmar.",
   "fr": "Le rapport de fin de journée : séquences et pages tournées, horaires, comédiens, retards et incidents, et ce qu'il reste. Le plan vient du Breakdown, les horaires prévus du Call Sheet, les prises du Script Supervisor et cartes et plans du Camera Report ; les journées réelles vont au Budget et il s'imprime pour signature.",
   "de": "Der Bericht zum Drehschluss: gedrehte Szenen und Seiten, Zeiten, Besetzung, Verzögerungen und Vorfälle, und was noch fehlt. Der Plan kommt aus dem Breakdown, die geplanten Zeiten aus dem Call Sheet, die Takes aus dem Script Supervisor, Karten und Clips aus dem Camera Report; die tatsächlichen Drehtage gehen ans Budget. Zum Unterschreiben ausdrucken.",
   "pt": "O relatório de fim de dia: cenas e páginas filmadas, horários, elenco, atrasos e incidentes, e quanto falta. O plano vem do Breakdown, os horários previstos do Call Sheet, os takes do Script Supervisor e cartões e clips do Camera Report; os dias reais vão para o Budget e imprime-se para assinar.",
   "zh": "收工报告：已拍场次和页数、时间、演员、延误和事故，以及剩余进度。计划来自 Breakdown，预定时间来自 Call Sheet，镜次来自 Script Supervisor，存储卡和片段来自 Camera Report；实际天数会传给 Budget，可打印签字。"
  }
 }
];
