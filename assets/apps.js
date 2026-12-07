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
   "it": "Incolli il copione o carichi il PDF: ogni scena diventa una striscia con cast, oggetti e reparti. Trascini le strisce nelle giornate e il piano è fatto, con le indisponibilità degli attori segnalate. Le nuove versioni del copione arrivano come revisioni a colori; una giornata diventa un Call Sheet già compilato.",
   "en": "Paste the script or load the PDF: every scene becomes a strip with cast, props and departments. Drag strips into days and the schedule is done, with actor unavailability flagged. New script drafts come in as coloured revisions; a day becomes a ready-filled Call Sheet.",
   "es": "Pegas el guion o cargas el PDF: cada escena se convierte en una tira con reparto, atrezo y departamentos. Arrastras las tiras a las jornadas y el plan está hecho, con las indisponibilidades de los actores señaladas. Las nuevas versiones del guion llegan como revisiones de color; una jornada se convierte en un Call Sheet ya relleno.",
   "fr": "Collez le scénario ou chargez le PDF : chaque séquence devient une bande avec comédiens, accessoires et départements. Glissez les bandes dans les journées et le plan est prêt, avec les indisponibilités des comédiens signalées. Les nouvelles versions arrivent en révisions de couleur ; une journée devient un Call Sheet déjà rempli.",
   "de": "Drehbuch einfügen oder PDF laden: Jede Szene wird ein Streifen mit Besetzung, Requisiten und Abteilungen. Streifen in die Drehtage ziehen, und der Drehplan steht, mit markierter Nichtverfügbarkeit der Schauspieler. Neue Fassungen kommen als farbige Revisionen; ein Drehtag wird zur fertig ausgefüllten Dispo im Call Sheet.",
   "pt": "Cola o roteiro ou carrega o PDF: cada cena vira uma tira com elenco, objetos e departamentos. Arrasta as tiras para as diárias e o plano está feito, com as indisponibilidades dos atores assinaladas. As novas versões do roteiro chegam como revisões coloridas; uma diária vira um Call Sheet já preenchido.",
   "zh": "粘贴剧本或载入 PDF：每场戏变成一条场景条，含演员、道具和部门。把场景条拖进拍摄日，计划就排好了，演员档期冲突会被标出。新版剧本以彩色修订版导入；一个拍摄日直接生成填好的通告单。"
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
   "it": "Preventivo e consuntivo per reparto, con i conti standard di un film già pronti. Giornate e cast arrivano dal Breakdown; giornate reali, ore e straordinari di ogni persona dal Production Report, con le tariffe della troupe. Le ricevute fotografate restano nella voce di spesa; totali, oneri e imprevisti si calcolano da soli.",
   "en": "Estimate and actuals by department, with a film's standard accounts ready. Days and cast come from Breakdown; actual days, hours and each person's overtime from Production Report, with the crew's rates. Photographed receipts stay in their line; totals, fringes and contingency add up by themselves.",
   "es": "Presupuesto y gasto real por departamento, con las partidas estándar de una película ya listas. Jornadas y reparto llegan del Breakdown; jornadas reales, horas y horas extra de cada persona del Production Report, con las tarifas del equipo. Los tiques fotografiados quedan en su partida; totales, cargas e imprevistos se calculan solos.",
   "fr": "Devis et réel par département, avec les postes standard d'un film déjà prêts. Journées et comédiens viennent du Breakdown ; journées réelles, heures et heures sup de chacun du Production Report, avec les tarifs de l'équipe. Les reçus photographiés restent dans leur poste ; totaux, charges et imprévus se calculent seuls.",
   "de": "Kalkulation und Ist-Kosten nach Abteilung, mit den Standardkonten eines Films. Drehtage und Besetzung kommen aus dem Breakdown; reale Drehtage, Stunden und Überstunden jeder Person aus dem Production Report, mit den Sätzen der Crew. Fotografierte Belege bleiben bei ihrer Position; Summen, Nebenkosten und Reserve rechnen sich selbst.",
   "pt": "Orçado e realizado por departamento, com as rubricas padrão de um filme já prontas. Diárias e elenco vêm do Breakdown; diárias reais, horas e horas extras de cada pessoa do Production Report, com as tarifas da equipe. Os recibos fotografados ficam na rubrica; totais, encargos e imprevistos calculam-se sozinhos.",
   "zh": "按部门的预算与实际支出，电影的标准科目已备好。拍摄日和演员来自 Breakdown；实际拍摄日、每个人的工时和加班来自 Production Report，按剧组费率计算。拍下的收据留在对应科目；合计、附加费和不可预见费自动算好。"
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
   "it": "Il foglio di convocazione passo per passo: orari, convocati e contatti presi dalla troupe del progetto, scene del giorno, location, emergenza e sicurezza. Allergie e intolleranze restano fuori dal foglio e vanno al catering con il conto dei pasti. Ne esce un PDF con le versioni numerate e un evento per il calendario; gli orari passano al Production Report.",
   "en": "The call sheet step by step: times, crew and contacts from the project's crew directory, the day's scenes, locations, emergency and safety. Allergies and intolerances stay off the sheet and go to catering with the meal count. Out comes a numbered-version PDF and a calendar event; times go to Production Report.",
   "es": "La orden de rodaje paso a paso: horarios, citados y contactos desde el equipo del proyecto, escenas del día, localizaciones, emergencia y seguridad. Alergias e intolerancias quedan fuera de la hoja y van al catering con el número de comidas. Sale un PDF con versiones numeradas y un evento de calendario; los horarios pasan al Production Report.",
   "fr": "La feuille de service pas à pas : horaires, convoqués et contacts tirés de l'équipe du projet, séquences du jour, décors, urgences et sécurité. Allergies et intolérances restent hors de la feuille et partent au traiteur avec le nombre de repas. On obtient un PDF aux versions numérotées et un événement d'agenda ; les horaires passent au Production Report.",
   "de": "Die Dispo Schritt für Schritt: Zeiten, Team und Kontakte aus der Crew des Projekts, Szenen des Tages, Motive, Notfall und Sicherheit. Allergien und Unverträglichkeiten bleiben aus der Dispo und gehen mit der Essenszahl ans Catering. Heraus kommt ein PDF mit nummerierten Fassungen und ein Kalendereintrag; die Zeiten gehen an den Production Report.",
   "pt": "A ordem do dia passo a passo: horários, convocados e contactos da equipe do projeto, cenas do dia, locações, emergência e segurança. Alergias e intolerâncias ficam fora da folha e vão para o catering com o número de refeições. Sai um PDF com versões numeradas e um evento de calendário; os horários passam ao Production Report.",
   "zh": "一步步制作通告单：时间、通告人员和联系人取自项目剧组，当天场次、场地、紧急与安全信息。过敏与不耐受不写进通告单，连同餐数发给餐饮。生成带版本号的 PDF 和日历事件；时间传给 Production Report。"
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
   "it": "Le note di edizione sul set: ogni ciak con timecode, buona o da scartare anche dal blocco schermo, note e raccordi per scena. Le inquadrature previste arrivano dalla Shot List; i ciak passano a Camera Report, Sound Report, Continuity e Production Report. È la fonte del pacchetto per il montaggio: take buone, scartate e note arrivano sulle clip in DaVinci Resolve.",
   "en": "Script notes on set: every take with timecode, good or NG even from the lock screen, notes and continuity per scene. Planned shots come from Shot List; takes go to Camera Report, Sound Report, Continuity and Production Report. It feeds the editing package: good takes, NG takes and notes land on the clips in DaVinci Resolve.",
   "es": "Las notas de script en el rodaje: cada toma con timecode, buena o descartada incluso desde la pantalla bloqueada, notas y raccord por escena. Los planos previstos llegan de la Shot List; las tomas pasan a Camera Report, Sound Report, Continuity y Production Report. Es la fuente del paquete de montaje: tomas buenas, descartadas y notas llegan a los clips en DaVinci Resolve.",
   "fr": "Les notes de scripte au tournage : chaque prise avec timecode, bonne ou NG même depuis l'écran verrouillé, notes et raccords par séquence. Les plans prévus viennent de la Shot List ; les prises passent à Camera Report, Sound Report, Continuity et Production Report. C'est la source du dossier de montage : bonnes prises, NG et notes arrivent sur les rushes dans DaVinci Resolve.",
   "de": "Script-Notizen am Set: jeder Take mit Timecode, gut oder NG sogar vom Sperrbildschirm, Notizen und Anschlüsse pro Szene. Geplante Einstellungen kommen aus der Shot List; Takes gehen an Camera Report, Sound Report, Continuity und Production Report. Es speist das Schnittpaket: gute Takes, NG-Takes und Notizen landen auf den Clips in DaVinci Resolve.",
   "pt": "As notas de continuidade no set: cada take com timecode, bom ou descartado até no ecrã bloqueado, notas e raccords por cena. Os planos previstos vêm da Shot List; os takes passam ao Camera Report, Sound Report, Continuity e Production Report. É a fonte do pacote de montagem: takes bons, descartados e notas chegam aos clipes no DaVinci Resolve.",
   "zh": "现场场记：每条镜次带时间码，锁屏也能标可用或废条，按场次记备注和连戏。计划镜头来自 Shot List；镜次传给 Camera Report、Sound Report、Continuity 和 Production Report。它是剪辑包的来源：可用条、废条和备注会落在 DaVinci Resolve 的素材上。"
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
   "it": "Il rapporto di macchina: per ogni camera le card, i roll e le clip con ottica, diaframma e ISO, e lo scarico del DIT con le copie verificate. Le clip si caricano dai file ALE o CSV della camera o dello scarico, i ciak dallo Script Supervisor senza doppioni, le ottiche dalla Shot List; card e clip passano al Production Report e al pacchetto per il montaggio.",
   "en": "The camera report: for each camera the cards, rolls and clips with lens, stop and ISO, and the DIT offload with verified copies. Clips load from the camera's or offload's ALE or CSV files, takes from Script Supervisor without duplicates, lenses from Shot List; cards and clips go to Production Report and the editing package.",
   "es": "El parte de cámara: por cada cámara las tarjetas, rollos y clips con óptica, diafragma e ISO, y la descarga del DIT con copias verificadas. Los clips se cargan desde archivos ALE o CSV de la cámara o la descarga, las tomas desde Script Supervisor sin duplicados, las ópticas desde la Shot List; tarjetas y clips pasan al Production Report y al paquete de montaje.",
   "fr": "Le rapport caméra : pour chaque caméra les cartes, bobines et rushes avec optique, diaphragme et ISO, et le déchargement DIT avec copies vérifiées. Les rushes se chargent depuis les fichiers ALE ou CSV de la caméra ou du déchargement, les prises depuis Script Supervisor sans doublons, les optiques depuis la Shot List ; cartes et rushes passent au Production Report et au dossier de montage.",
   "de": "Der Kamerabericht: pro Kamera Karten, Rollen und Clips mit Objektiv, Blende und ISO, dazu das DIT-Offload mit geprüften Kopien. Clips kommen aus ALE- oder CSV-Dateien der Kamera oder des Offloads, Takes ohne Doppelte aus Script Supervisor, Objektive aus der Shot List; Karten und Clips gehen an den Production Report und ins Schnittpaket.",
   "pt": "O boletim de câmera: para cada câmera os cartões, rolos e clipes com lente, diafragma e ISO, e a descarga do DIT com cópias verificadas. Os clipes carregam-se dos ficheiros ALE ou CSV da câmera ou da descarga, os takes do Script Supervisor sem duplicados, as lentes da Shot List; cartões e clipes passam ao Production Report e ao pacote de montagem.",
   "zh": "摄影报告：每台机器的存储卡、卷和片段，含镜头、光圈和 ISO，以及 DIT 拷贝与校验记录。片段可从机器或拷贝生成的 ALE、CSV 文件导入，镜次从 Script Supervisor 导入且不重复，镜头来自 Shot List；存储卡和片段传给 Production Report 和剪辑包。"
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
   "it": "Il rapporto del fonico: per ogni giornata il roll del registratore con i file, il timecode di ingresso e uscita, le tracce e le buone; anche wild track e room tone. I ciak si importano dallo Script Supervisor senza doppioni; il CSV va al montaggio e i file audio entrano nel pacchetto per il montaggio, abbinati alle clip.",
   "en": "The sound report: for each day the recorder roll with files, timecode in and out, tracks and good takes; wild tracks and room tone too. Takes import from Script Supervisor without duplicates; the CSV goes to the edit and the audio files join the editing package, matched to the clips.",
   "es": "El parte de sonido: por cada jornada el rollo de la grabadora con archivos, timecode de entrada y salida, pistas y tomas buenas; también wild tracks y room tone. Las tomas se importan desde Script Supervisor sin duplicados; el CSV va a montaje y los archivos de audio entran en el paquete de montaje, emparejados con los clips.",
   "fr": "Le rapport son : pour chaque journée le rouleau de l'enregistreur avec fichiers, timecode d'entrée et de sortie, pistes et bonnes prises ; aussi sons seuls et ambiances. Les prises s'importent depuis Script Supervisor sans doublons ; le CSV part au montage et les fichiers audio entrent dans le dossier de montage, associés aux rushes.",
   "de": "Der Tonbericht: pro Drehtag die Rolle des Recorders mit Dateien, Timecode ein und aus, Spuren und guten Takes; auch Nur-Ton und Atmo. Takes kommen ohne Doppelte aus Script Supervisor; das CSV geht in den Schnitt, und die Audiodateien landen, den Clips zugeordnet, im Schnittpaket.",
   "pt": "O boletim de som: para cada diária o rolo do gravador com ficheiros, timecode de entrada e saída, pistas e takes bons; também wild tracks e room tone. Os takes importam-se do Script Supervisor sem duplicados; o CSV vai para a montagem e os ficheiros de áudio entram no pacote de montagem, emparelhados com os clipes.",
   "zh": "录音报告：每个拍摄日录音机的卷，含文件、入出点时间码、音轨和可用条；也包括单录声和环境底噪。镜次从 Script Supervisor 导入且不重复；CSV 交给剪辑，音频文件进入剪辑包并与素材配对。"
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
   "it": "Le foto di raccordo per personaggio e per scena: trucco, costumi e oggetti, con la scena prima a portata di mano per rifare lo stesso look. Per ogni attore una scheda con misure, allergie e cambi d'abito, da stampare per costumi e trucco. Scene e personaggi arrivano dal Breakdown, i ciak girati dallo Script Supervisor.",
   "en": "Continuity photos by character and scene: make-up, costume and props, with the previous scene at hand to match the look. For each actor a sheet with sizes, allergies and costume changes, to print for costume and make-up. Scenes and characters come from Breakdown, shot takes from Script Supervisor.",
   "es": "Las fotos de raccord por personaje y escena: maquillaje, vestuario y atrezo, con la escena anterior a mano para repetir el mismo look. Para cada actor una ficha con medidas, alergias y cambios de vestuario, para imprimir para vestuario y maquillaje. Escenas y personajes llegan del Breakdown, las tomas rodadas del Script Supervisor.",
   "fr": "Les photos de raccord par personnage et séquence : maquillage, costumes et accessoires, avec la séquence précédente sous la main pour refaire le même look. Pour chaque comédien une fiche avec mesures, allergies et changements de costume, à imprimer pour l'habillage et le maquillage. Séquences et personnages viennent du Breakdown, les prises tournées du Script Supervisor.",
   "de": "Anschlussfotos nach Figur und Szene: Maske, Kostüm und Requisiten, mit der vorigen Szene zur Hand für denselben Look. Für jeden Schauspieler ein Blatt mit Maßen, Allergien und Kostümwechseln, zum Drucken für Kostüm und Maske. Szenen und Figuren kommen aus dem Breakdown, gedrehte Takes aus Script Supervisor.",
   "pt": "As fotos de continuidade por personagem e cena: maquiagem, figurino e objetos, com a cena anterior à mão para repetir o mesmo visual. Para cada ator uma ficha com medidas, alergias e trocas de figurino, para imprimir para figurino e maquiagem. Cenas e personagens vêm do Breakdown, os takes filmados do Script Supervisor.",
   "zh": "按角色和场次的连戏照片：化妆、服装和道具，随时对照上一场还原同样造型。每位演员一张资料卡，含尺寸、过敏和换装，可打印给服装和化妆。场次和角色来自 Breakdown，已拍镜次来自 Script Supervisor。"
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
   "it": "Il rapporto di fine giornata: scene e pagine girate, orari, cast, ritardi e incidenti, e quanto manca alla fine. Il piano arriva dal Breakdown, gli orari previsti dal Call Sheet, i ciak dallo Script Supervisor, card e clip dal Camera Report, le persone dalla troupe del progetto con le loro ore e straordinari; giornate e ore vanno al Budget e si stampa da firmare.",
   "en": "The end-of-day report: scenes and pages shot, times, cast, delays and incidents, and how much is left. The plan comes from Breakdown, planned times from the Call Sheet, takes from Script Supervisor, cards and clips from Camera Report, people from the project's crew with their hours and overtime; days and hours go to the Budget. Print it to sign.",
   "es": "El parte de fin de jornada: escenas y páginas rodadas, horarios, reparto, retrasos e incidentes, y cuánto falta. El plan llega del Breakdown, los horarios previstos del Call Sheet, las tomas del Script Supervisor, tarjetas y clips del Camera Report, las personas del equipo del proyecto con sus horas y horas extra; jornadas y horas van al Budget y se imprime para firmar.",
   "fr": "Le rapport de fin de journée : séquences et pages tournées, horaires, comédiens, retards et incidents, et ce qu'il reste. Le plan vient du Breakdown, les horaires prévus du Call Sheet, les prises du Script Supervisor, cartes et rushes du Camera Report, les personnes de l'équipe du projet avec leurs heures et heures sup ; journées et heures vont au Budget, et il s'imprime pour signature.",
   "de": "Der Tagesbericht: gedrehte Szenen und Seiten, Zeiten, Besetzung, Verzögerungen und Vorfälle, und was noch fehlt. Der Plan kommt aus dem Breakdown, geplante Zeiten aus dem Call Sheet, Takes aus Script Supervisor, Karten und Clips aus Camera Report, die Personen aus der Crew des Projekts mit Stunden und Überstunden; Drehtage und Stunden gehen ans Budget. Zum Unterschreiben drucken.",
   "pt": "O relatório de fim de dia: cenas e páginas filmadas, horários, elenco, atrasos e incidentes, e quanto falta. O plano vem do Breakdown, os horários previstos do Call Sheet, os takes do Script Supervisor, cartões e clipes do Camera Report, as pessoas da equipe do projeto com as suas horas e horas extras; diárias e horas vão para o Budget e imprime-se para assinar.",
   "zh": "收工报告：已拍场次和页数、时间、演员、延误和事故，以及还剩多少。计划来自 Breakdown，预定时间来自 Call Sheet，镜次来自 Script Supervisor，存储卡和片段来自 Camera Report，人员来自项目剧组并记录工时和加班；拍摄日和工时传给 Budget，可打印签字。"
  }
 }
];
