const DEFAULT_CARDS = [
  // =========================================================================
  // PHASE 1 – Monat 1 (Januar): Präsenz, Wärme & Sicherheitsverhalten abbauen
  // Basis: Clark & Wells (externer Fokus, Safety Behaviors), Sandstrom & Dunn
  // (Weak Ties), Antonakis (nonverbale Charisma-Signale), Gable (ACR)
  // 30 Karten (25 leicht, 5 angemessen)
  // =========================================================================
  {
    id: "q-challenge-1",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Mache heute in einem Gespräch ein- bis zweimal bewusst eine ruhige Pause von ein bis zwei Sekunden, bevor du antwortest."
  },
  {
    id: "q-challenge-2",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Achte heute bei einer Unterhaltung auf eine ruhige, offene Haltung: Schultern locker, nicht hektisch nicken und am Satzende die Stimme leicht absenken."
  },
  {
    id: "q-challenge-3",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Lächle heute beim Sprechen einer Begrüßung oder kurzen Frage ganz leicht – auch am Telefon – und beobachte, wie warm deine Stimme dadurch klingt."
  },
  {
    id: "q-challenge-4",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Lege bei einem persönlichen Gespräch heute das Handy komplett außer Sichtweite und bleibe ungeteilt beim Gegenüber."
  },
  {
    id: "q-challenge-5",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Richte beim Betreten eines Cafés, Raums oder Meetings den Blick zuerst kurz und offen in die Runde, statt sofort aufs Handy oder den Boden zu schauen."
  },
  {
    id: "q-challenge-6",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Lass unterwegs durch die Stadt, zur Arbeit oder beim Sport heute für eine Strecke die Kopfhörer weg und nimm die Menschen um dich herum bewusst wahr."
  },
  {
    id: "q-challenge-7",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Wenn dir heute jemand sympathisch auffällt oder sich euer Blick kreuzt, halte den Blick kurz und lächle ruhig, ohne etwas zu erwarten."
  },
  {
    id: "q-challenge-8",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Wechsle heute beim Bäcker, im Café oder an der Kasse neben dem „Danke“ noch einen freundlichen Satz mit Blickkontakt."
  },
  {
    id: "q-challenge-9",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Grüß heute drei Menschen, an denen du sonst schweigend vorbeigehst (z. B. im Hausflur, Büro oder beim Sport), klar, freundlich und mit Blickkontakt."
  },
  {
    id: "q-challenge-10",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Sprich heute in einem Gespräch bewusst etwas langsamer als gewohnt und lass kurze Pausen zwischen deinen Gedanken stehen."
  },
  {
    id: "q-challenge-11",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Höre in einem Gespräch heute zu, ohne im Kopf schon deine nächste Antwort vorzuformulieren – lass dieses Sicherheitsverhalten bewusst weg und bleib neugierig."
  },
  {
    id: "q-challenge-12",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Wenn heute jemand etwas Erfreuliches erzählt, bleibe 30 Sekunden länger bei seinem Thema und frag interessiert nach Details, statt nur kurz „Cool“ zu sagen."
  },
  {
    id: "q-challenge-13",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Beantworte ein „Wie geht’s?“ heute nicht automatisch mit „Gut“, sondern mit einem kurzen, ehrlichen Satz dazu, was deinen Tag gerade ausmacht."
  },
  {
    id: "q-challenge-14",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Nenne dein Gegenüber heute in einem Gespräch einmal bewusst und natürlich beim Namen."
  },
  {
    id: "q-challenge-15",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Merke dir heute in einem Gespräch ein kleines Detail (z. B. einen Plan, ein Hobby oder ein Projekt), um beim nächsten Wiedersehen locker daran anknüpfen zu können."
  },
  {
    id: "q-challenge-16",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Schick heute einer Person, an die du kurz gedacht hast, eine kurze, herzliche Nachricht ohne besonderen Anlass."
  },
  {
    id: "q-challenge-17",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Wenn sich heute jemand bei dir bedankt oder dich lobt, nimm es ruhig mit Blickkontakt und einem schlichten „Danke“ oder „Gern“ an, statt es kleinzureden."
  },
  {
    id: "q-challenge-18",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Stelle heute in einem Gespräch eine offene Frage mit „Wie“ oder „Was“ statt einer reinen Ja/Nein-Frage."
  },
  {
    id: "q-challenge-19",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Verabschiede dich heute bei jemandem mit einem kurzen, konkreten Wunsch (z. B. für den Abend oder das Projekt) statt nur mit einem knappen „Tschüss“."
  },
  {
    id: "q-challenge-20",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Bedanke dich heute bei jemandem konkret für etwas, das dir aufgefallen ist, und benenne genau, was daran gut war."
  },
  {
    id: "q-challenge-21",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Gib in einer Gesprächsrunde heute einer ruhigeren Person bewusst Raum, indem du sie freundlich nach ihrer Einschätzung fragst."
  },
  {
    id: "q-challenge-22",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Halte unterwegs jemandem die Tür auf oder mach kurz Platz – und verbinde es mit einem entspannten Lächeln und Blickkontakt."
  },
  {
    id: "q-challenge-23",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Lenke vor einem Gespräch heute mit zwei ruhigen Atemzügen den Fokus bewusst von „Wie wirke ich?“ nach außen auf „Wer sitzt mir gegenüber?“."
  },
  {
    id: "q-challenge-24",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Achte heute beim Gehen in der Öffentlichkeit auf aufrechte, entspannte Haltung und freien Blick nach vorn statt gesenktem Kopf oder Blick aufs Handy."
  },
  {
    id: "q-challenge-25",
    category: "challenge",
    phase: 1,
    level: "leicht",
    text: "Fasse in einem Gespräch kurz in eigenen Worten zusammen, was dein Gegenüber gerade bewegt, bevor du deinen eigenen Gedanken teilst."
  },
  {
    id: "q-challenge-26",
    category: "challenge",
    phase: 1,
    level: "angemessen",
    text: "Warte heute an einer Haltestelle, in einer Schlange oder im Café zwei Minuten bewusst ohne aufs Handy zu schauen – ruhig, offen und ansprechbar."
  },
  {
    id: "q-challenge-27",
    category: "challenge",
    phase: 1,
    level: "angemessen",
    text: "Teile heute in einer Unterhaltung eine kleine eigene Beobachtung oder Erfahrung, ohne sie direkt mit „ist ja nicht so wichtig“ abzuwerten."
  },
  {
    id: "q-challenge-28",
    category: "challenge",
    phase: 1,
    level: "angemessen",
    text: "Achte heute auf ein kleines Kontaktangebot im Alltag (einen Nebensatz, ein Seufzen, ein Lächeln) und greife es kurz mit Interesse auf, statt darüber hinwegzugehen."
  },
  {
    id: "q-challenge-29",
    category: "challenge",
    phase: 1,
    level: "angemessen",
    text: "Frage heute eine Person aus deinem Umfeld, worauf sie sich in dieser Woche am meisten freut, und bleibe kurz bei ihrer Antwort."
  },
  {
    id: "q-challenge-30",
    category: "challenge",
    phase: 1,
    level: "angemessen",
    text: "Schreibe heute im Arbeitsalltag oder Bekanntenkreis jemandem kurz ohne Sachthema, einfach um locker nach seinem Tag zu fragen."
  },

  // =========================================================================
  // PHASE 2 – Monat 2 (Februar): Gespräche, Tiefe & echte Verbindung
  // Basis: Kardas, Kumar & Epley (Overly Shallow), Boothby & Sandstrom
  // (Liking Gap), Gottman (Bids), Antonakis (verbale CLTs), Aron (Selbstöffnung)
  // 30 Karten (6 leicht, 21 angemessen, 3 fordernd)
  // =========================================================================
  {
    id: "q-challenge-31",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Stelle heute in einem Gespräch nach der ersten Antwort bewusst eine zweite, vertiefende Nachfrage, statt sofort eine eigene Story zu erzählen."
  },
  {
    id: "q-challenge-32",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Wechsle im Smalltalk heute von „Wie war dein Tag?“ zu einer lebendigeren Frage – etwa „Was war heute das Beste oder Überraschendste für dich?“."
  },
  {
    id: "q-challenge-33",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Teile heute in einem Gespräch kurz etwas, wofür du dich ehrlich begeisterst oder was dich gerade neugierig macht, ohne dich dafür zu rechtfertigen."
  },
  {
    id: "q-challenge-34",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Mach heute jemandem im Alltag ein spezifisches, ehrliches Kompliment zu Stil, Ausstrahlung, Humor oder einer Handlung – locker und ohne Hintergedanken."
  },
  {
    id: "q-challenge-35",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Mache heute in einer Warteschlange, im Aufzug, beim Sport oder im ÖPNV eine kurze, lockere Bemerkung zur gemeinsamen Situation."
  },
  {
    id: "q-challenge-36",
    category: "challenge",
    phase: 2,
    level: "leicht",
    text: "Knüpfe heute bei einem bekannten Gesicht (Büro, Café, Sport, Nachbarschaft) gezielt an ein Detail aus einem früheren Gespräch an."
  },
  {
    id: "q-challenge-37",
    category: "challenge",
    phase: 2,
    level: "leicht",
    text: "Reagiere heute auf eine Nachricht einer nahestehenden Person mit einer kurzen, ruhigen Sprachnachricht statt nur Text."
  },
  {
    id: "q-challenge-38",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Lade heute jemanden aus deinem erweiterten Bekanntenkreis locker zu einer normalen Alltagsaktivität ein – etwa Kaffee, Mittagessen, Sport oder Spaziergang."
  },
  {
    id: "q-challenge-39",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Setze dich heute in der Pause, im Café oder beim Sport bewusst zu jemandem dazu, statt automatisch für dich zu bleiben."
  },
  {
    id: "q-challenge-40",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Stelle heute jemandem, den du noch nicht gut kennst, eine echte Neugier-Frage zu seiner Geschichte – etwa „Wie bist du eigentlich dazu gekommen?“."
  },
  {
    id: "q-challenge-41",
    category: "challenge",
    phase: 2,
    level: "leicht",
    text: "Gib nach einem angenehmen Austausch heute eine kurze, ehrliche Rückmeldung – etwa „Hat richtig gutgetan, kurz mit dir zu quatschen.“"
  },
  {
    id: "q-challenge-42",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Stehe heute in einem Gespräch bewusst zu einer eigenen Vorliebe, Meinung oder kleinen Eigenheit, statt dich glatt anzupassen."
  },
  {
    id: "q-challenge-43",
    category: "challenge",
    phase: 2,
    level: "leicht",
    text: "Schalte in einem Video-Call heute die Kamera ein, sitze ruhig und offen und schau beim Sprechen Richtung Kamera statt nebenher Mails zu prüfen."
  },
  {
    id: "q-challenge-44",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Reagiere heute auf einen kleinen eigenen Patzer, Versprecher oder ein Missgeschick mit ruhigem Humor statt mit Entschuldigungsspiralen."
  },
  {
    id: "q-challenge-45",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Bleibe heute bei einem Gespräch, in dem die Stimmung angenehm ist, bewusst ein paar Minuten länger stehen oder sitzen, statt aus Gewohnheit früh abzubrechen."
  },
  {
    id: "q-challenge-46",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Wenn dir heute eine Person sympathisch oder attraktiv auffällt, halte den Blickkontakt eine halbe Sekunde länger als gewohnt und lächle ruhig."
  },
  {
    id: "q-challenge-47",
    category: "challenge",
    phase: 2,
    level: "leicht",
    text: "Frage heute im Café, Buchladen oder Geschäft nach einer persönlichen Empfehlung („Was nimmst du hier am liebsten?“) und bleibe für zwei Sätze im Austausch."
  },
  {
    id: "q-challenge-48",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Erzähle heute in einer Runde oder im Gespräch eine kurze Begebenheit aus deiner Woche – mit lebendigem Bild, klarem Punkt und ohne dich dabei zu beeilen."
  },
  {
    id: "q-challenge-49",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Stelle heute zwei Menschen, die sich noch nicht kennen (z. B. im Job, beim Sport oder in einer Runde), locker einander vor und nenne einen gemeinsamen Anknüpfungspunkt."
  },
  {
    id: "q-challenge-50",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Beginne heute im Büro, beim Sport oder in der Nachbarschaft ein kurzes Gespräch mit jemandem, mit dem du bisher höchstens gegrüßt hast."
  },
  {
    id: "q-challenge-51",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Sprich heute eine eigene Einschätzung im Gespräch klar aus, ohne sie direkt mit „eigentlich“ oder „vielleicht“ abzuschwächen."
  },
  {
    id: "q-challenge-52",
    category: "challenge",
    phase: 2,
    level: "leicht",
    text: "Bitte heute jemanden um eine konkrete Empfehlung oder Einschätzung zu einem Thema, das dich ohnehin interessiert."
  },
  {
    id: "q-challenge-53",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Nutze heute beim Erzählen eine bildhafte Beschreibung oder einen klaren Kontrast („Früher dachte ich …, heute merke ich …“), damit dein Gedanke greifbar bleibt."
  },
  {
    id: "q-challenge-54",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Ruf heute jemanden kurz an, um etwas direkt zu klären oder kurz zu plaudern, statt mehrere Textnachrichten hin und her zu schicken."
  },
  {
    id: "q-challenge-55",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Sag heute bei einem Thema, das du nicht kennst, entspannt und neugierig „Damit kenne ich mich gar nicht aus – wie funktioniert das?“ statt nur zu nicken."
  },
  {
    id: "q-challenge-56",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Bitte heute jemanden im Alltag oder Freundeskreis um einen kleinen Gefallen, den du sonst aus Gewohnheit lieber allein machst."
  },
  {
    id: "q-challenge-57",
    category: "challenge",
    phase: 2,
    level: "fordernd",
    text: "Stelle heute in einem Gespräch mit Freunden oder Familie eine persönlichere Frage, die ihr euch lange nicht oder noch nie gestellt habt."
  },
  {
    id: "q-challenge-58",
    category: "challenge",
    phase: 2,
    level: "angemessen",
    text: "Frage heute jemanden, was ihn gerade beschäftigt oder herausfordert, und hör erst ruhig zu und frag nach, statt sofort Ratschläge zu geben."
  },
  {
    id: "q-challenge-59",
    category: "challenge",
    phase: 2,
    level: "fordernd",
    text: "Teile heute mit jemandem eine ehrliche kleine Unsicherheit oder etwas, worüber du gerade nachdenkst, statt nur die glatte Fassade zu zeigen."
  },
  {
    id: "q-challenge-60",
    category: "challenge",
    phase: 2,
    level: "fordernd",
    text: "Mach heute bewusst den Liking-Gap-Test: Sprich jemanden locker an, notiere vorher deine Befürchtung – und vergleiche sie danach mit der tatsächlichen Reaktion."
  },

  // =========================================================================
  // PHASE 3 – Monat 3 (März): Initiative, Zugehen & Erwartungsverletzung
  // Basis: Craske (Inhibitory Learning & Expectancy Violation), Hall
  // (Friendship Hours & Mere Exposure), Boothby & Bohns (Reach-Out)
  // 30 Karten (15 angemessen, 15 fordernd)
  // =========================================================================
  {
    id: "q-challenge-61",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Lege für die kommenden Wochen mindestens einen festen Ort und eine feste Zeit fest (Sportkurs, Stammcafé, Verein, Treff), um regelmäßig bekannte Gesichter aufzubauen."
  },
  {
    id: "q-challenge-62",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Stelle heute einer Person, mit der du öfter locker sprichst, eine Frage, die ein Stück hinter die Oberfläche geht – etwa „Was macht dir daran eigentlich am meisten Spaß?“."
  },
  {
    id: "q-challenge-63",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Nimm heute in einem Gespräch bewusst einen spielerischen oder humorvollen Faden auf, statt zu sachlich oder steif zu bleiben."
  },
  {
    id: "q-challenge-64",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Frag heute beim Sport, Kurs oder im Café jemanden nach einer Kleinigkeit zur Umgebung oder Aktivität und lass das Gespräch für zwei bis drei Sätze laufen."
  },
  {
    id: "q-challenge-65",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Melde dich heute bei einer Person, die du länger nicht gesehen hast, mit einem konkreten Terminvorschlag für einen Kaffee oder Spaziergang."
  },
  {
    id: "q-challenge-66",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Mach heute einer fremden Person ein kurzes, ehrliches Kompliment (z. B. zu Jacke, Buch, Lächeln oder Ausstrahlung) – freundlich, direkt und völlig ohne Erwartungsdruck."
  },
  {
    id: "q-challenge-67",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Beginne heute im Café, im Zug, beim Sport oder in einer Warteschlange ein lockeres Kurzgespräch mit einer fremden Person über die gemeinsame Situation."
  },
  {
    id: "q-challenge-68",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Mache am Ende eines guten Gesprächs aus einem vagen „Man sieht sich“ einen konkreten Vorschlag mit grober Zeit – und bleibe innerlich entspannt, falls es nicht passt."
  },
  {
    id: "q-challenge-69",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Beende ein Gespräch heute freundlich, warm und klar, wenn du weiter musst, statt dich aus Höflichkeit festreden zu lassen."
  },
  {
    id: "q-challenge-70",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Bringe heute in einer Gruppendiskussion oder einem Meeting ruhig einen eigenen Gedanken ein, auch wenn schon mehrere Meinungen im Raum stehen."
  },
  {
    id: "q-challenge-71",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Geh heute oder diese Woche allein zu einer Veranstaltung, einem Kurs, einer Ausstellung oder einem offenen Treff und sprich dort mit mindestens zwei neuen Menschen."
  },
  {
    id: "q-challenge-72",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Geh in einer größeren Runde, beim Sport oder auf einem Event gezielt auf jemanden zu, der allein steht, stell dich mit Namen vor und starte ein lockeres Gespräch."
  },
  {
    id: "q-challenge-73",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Bring in ein Gespräch mit einer neueren Bekanntschaft heute bewusst eine Ebene mehr Tiefe ein – etwa mit einer Frage zu Werten, Plänen oder was ihr gerade wirklich wichtig ist."
  },
  {
    id: "q-challenge-74",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Organisiere ein kleines Treffen (z. B. Abendessen, Sport, Bar oder Ausflug) mit zwei bis vier Leuten, statt darauf zu warten, eingeladen zu werden."
  },
  {
    id: "q-challenge-75",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Schicke heute jemandem, der dir in letzter Zeit geholfen oder dich inspiriert hat, eine unerwartete, konkrete Dankesnachricht – ohne Gegenerwartung."
  },
  {
    id: "q-challenge-76",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Wenn heute ein Gesprächsversuch kurz angebunden bleibt oder jemand keine Zeit hat, verabschiede dich gelassen und freundlich – und prüfe danach, wie harmlos es tatsächlich war."
  },
  {
    id: "q-challenge-77",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Setze heute bewusst auf Wiedersehen: Besuche einen deiner festen Orte erneut und grüße mindestens ein bekanntes Gesicht mit einem kurzen Satz."
  },
  {
    id: "q-challenge-78",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Erzähle heute im Gespräch kurz etwas, das dir neulich nicht auf Anhieb gelungen ist – locker und selbstironisch, ohne dich kleinzumachen."
  },
  {
    id: "q-challenge-79",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Halte heute in einem Gespräch eine kurze Stille bewusst und ruhig aus, ohne sie aus Nervosität sofort mit Füllwörtern zu überbrücken."
  },
  {
    id: "q-challenge-80",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Vertritt heute in einer Gesprächsrunde freundlich und souverän eine abweichende Meinung, wenn du einen Punkt anders siehst als die Mehrheit."
  },
  {
    id: "q-challenge-81",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Sprich heute eine Nachbarin oder einen Nachbarn, mit der oder dem du bisher nur gegrüßt hast, aktiv für ein kurzes Gespräch an."
  },
  {
    id: "q-challenge-82",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Halte heute bei einer Unterhaltung bewusst Gestik und Mimik lebendig statt erstarrt – unterstreiche einen wichtigen Punkt ruhig mit den Händen."
  },
  {
    id: "q-challenge-83",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Stelle dich in einer neuen Runde oder Gruppe zuerst aktiv mit Namen vor und frage dein Gegenüber, wie es in die Runde gekommen ist."
  },
  {
    id: "q-challenge-84",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Äußere heute im Café, Restaurant oder Geschäft freundlich einen kleinen Sonderwunsch oder weise ruhig darauf hin, wenn etwas nicht passt."
  },
  {
    id: "q-challenge-85",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Verzichte heute in einem Gespräch ganz auf einstudiertes Überlegen vorab: Geh mit einer schlichten ersten Beobachtung hinein und vertraue darauf, dass sich der Rest ergibt."
  },
  {
    id: "q-challenge-86",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Melde dich heute in einem Gespräch ruhig zurück zu Wort, wenn ein Punkt von dir untergeht – etwa mit „Einen Moment, den Gedanken bringe ich noch kurz zu Ende.“"
  },
  {
    id: "q-challenge-87",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Frage heute jemanden aus deinem Freundes- oder Bekanntenkreis, ob er dich demnächst zu einer Aktivität oder Runde mitnehmen möchte, die du noch nicht kennst."
  },
  {
    id: "q-challenge-88",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Sag jemandem, mit dem du gern Zeit verbringst, heute direkt und ohne Umwege, was du an ihm oder an euren Gesprächen besonders schätzt."
  },
  {
    id: "q-challenge-89",
    category: "challenge",
    phase: 3,
    level: "fordernd",
    text: "Bitte heute jemanden um ehrliches, konkretes Feedback zu deiner Wirkung, einer Idee oder einer Entscheidung – und hör erst einmal offen zu."
  },
  {
    id: "q-challenge-90",
    category: "challenge",
    phase: 3,
    level: "angemessen",
    text: "Reaktiviere heute einen losen Kontakt, den du sympathisch findest, mit einem konkreten Bezug („Musste gerade an dein Thema X denken – wie lief es weiter?“)."
  },

  // =========================================================================
  // PHASE 4 – Monat 4 (April): Nähe, Souveränität & Dating-Bereitschaft
  // Basis: Aron (eskalierende Selbstöffnung), Gottman (romantische Bids),
  // Hall (Beziehungsaufbau), Craske (Mut trotz Unsicherheit), Neff (Souveränität)
  // 30 Karten (1 leicht, 9 angemessen, 20 fordernd)
  // =========================================================================
  {
    id: "q-challenge-91",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Sprich heute eine Person, die du attraktiv oder interessant findest, ganz natürlich über die gemeinsame Situation an – ohne einstudierten Spruch, einfach mit einer ehrlichen Beobachtung."
  },
  {
    id: "q-challenge-92",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Frage nach einem angenehmen Gespräch mit jemandem, den du gern wiedersehen möchtest, entspannt nach einem Kontaktweg oder schlage konkret einen Kaffee vor."
  },
  {
    id: "q-challenge-93",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Zeige heute in einem Gespräch mit jemandem, den du sympathisch findest, dein Interesse klar und ohne Spielchen – etwa mit „Ich unterhalte mich richtig gern mit dir.“"
  },
  {
    id: "q-challenge-94",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Mach im Gespräch mit jemandem, der dir gefällt, ein leichtes, charmantes Neck-Kompliment oder greife einen spielerischen Flirt-Faden auf, ohne dich zu verstellen."
  },
  {
    id: "q-challenge-95",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Sprich eine Person aus deinem Bekannten- oder Freundeskreis an, die du gern näher kennenlernen möchtest, und schlage ein entspanntes Treffen zu zweit vor."
  },
  {
    id: "q-challenge-96",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Sprich heute eine Person, mit der du beim Dating oder im Bekanntenkreis schreibst, offen darauf an, ob ihr euch bald persönlich trefft, statt es im Chat verlaufen zu lassen."
  },
  {
    id: "q-challenge-97",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Setze heute bei einer Bitte, Absprache oder einem Terminvorschlag eine klare, freundliche Grenze – ruhig und ohne lange Rechtfertigung."
  },
  {
    id: "q-challenge-98",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Vertraue heute einer Person, die dir wichtig ist, etwas Persönliches an, das dich wirklich beschäftigt, statt alles mit dir allein auszumachen."
  },
  {
    id: "q-challenge-99",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Sprich heute eine unangenehme Kleinigkeit, die du vor dir herschiebst, ruhig, wertschätzend und direkt an."
  },
  {
    id: "q-challenge-100",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Nutze heute eine alltägliche Gelegenheit, bei der du sonst gezögert hättest (jemanden ansprechen, nachfragen, einladen), innerhalb von fünf Sekunden – bevor der Kopf Ausreden findet."
  },
  {
    id: "q-challenge-101",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Zeige heute bei einem Treffen oder Date echte Präsenz: Stelle zwei offene Fragen zu Werten oder Träumen und teile im Gegenzug auch eine eigene ehrliche Antwort."
  },
  {
    id: "q-challenge-102",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Schreibe heute jemandem nach einem guten Treffen oder Gespräch noch am selben Abend eine kurze, klare Nachricht ohne künstliches Warten."
  },
  {
    id: "q-challenge-103",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Nimm heute in einem Gespräch bewusst wahr, wie sich die andere Person für dich anfühlt – statt nur zu fragen „Gefalle ich ihr?“, frag dich auch „Passt sie zu mir?“."
  },
  {
    id: "q-challenge-104",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Mache heute jemandem, der dir sympathisch ist, ein persönliches Kompliment über seine Art oder Wirkung – nicht nur über Kleidung oder Äußerlichkeiten."
  },
  {
    id: "q-challenge-105",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Schlage heute bei einer Verabredung selbst aktiv Ort und Aktivität vor, statt die Entscheidung komplett abzugeben."
  },
  {
    id: "q-challenge-106",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Bleibe heute in einem Gespräch mit einer interessanten Person körperlich entspannt und zugewandt, halte ruhigen Blickkontakt und gib dem Moment Zeit, statt hastig das Thema zu wechseln."
  },
  {
    id: "q-challenge-107",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Stelle heute in einem Zweiergespräch eine Frage, die echte Nähe ermöglicht – etwa „Was war in den letzten Monaten etwas, das dich wirklich verändert hat?“."
  },
  {
    id: "q-challenge-108",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Geh heute bewusst an einen Ort, an dem sich Menschen mit ähnlichen Interessen treffen, und bleibe mindestens 45 Minuten ohne Kopfhörer oder Handy-Rückzug."
  },
  {
    id: "q-challenge-109",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Wenn dir heute bei einem Gespräch ein kleiner Moment der Unsicherheit aufsteigt, sprich ihn locker und unverkrampft an, statt ihn zu überspielen."
  },
  {
    id: "q-challenge-110",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Pflege heute eine deiner wichtigeren Freundschaften ganz bewusst: Plane ein ungestörtes Treffen zu zweit ohne Ablenkung ein."
  },
  {
    id: "q-challenge-111",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Erzähle heute in einem Gespräch eine Geschichte über etwas, das dir wirklich am Herzen liegt – mit ruhiger Stimme, klarem Blick und ohne dich dafür zu entschuldigen."
  },
  {
    id: "q-challenge-112",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Geh heute auf einer Veranstaltung, im Café oder beim Sport auf jemanden zu, der dich interessiert, und starte mit einem einfachen, ehrlichen „Hey, mir ist gerade aufgefallen …“."
  },
  {
    id: "q-challenge-113",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Bringe heute zwei verschiedene Bereiche deines Umfelds zusammen – lade zum Beispiel einen guten Bekannten zu einer bestehenden Runde ein."
  },
  {
    id: "q-challenge-114",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Sprich heute offen aus, was dir in einer Freundschaft oder beim Kennenlernen wichtig ist, wenn das Gespräch sich dafür anbietet."
  },
  {
    id: "q-challenge-115",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Übe heute Gelassenheit bei Ungewissheit: Wenn jemand später antwortet oder absagt, deute es nicht als Abwertung, sondern geh ruhig deinem eigenen Tag nach."
  },
  {
    id: "q-challenge-116",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Verabschiede dich nach einem guten Gespräch mit einer sympathischen Person mit einer klaren Brücke in die Zukunft – etwa „Lass uns das nächste Woche bei einem Kaffee fortsetzen.“"
  },
  {
    id: "q-challenge-117",
    category: "challenge",
    phase: 4,
    level: "angemessen",
    text: "Teile heute in einer Runde oder im Zweiergespräch eine klare Haltung zu einem Thema, das dir wichtig ist – warm im Ton, aber eindeutig im Inhalt."
  },
  {
    id: "q-challenge-118",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Übernimm heute in einer Gruppe oder bei einer Planung entspannt die Gastgeber-Rolle: Begrüße neue Gesichter, stelle Leute vor und achte darauf, dass sich alle wohlfühlen."
  },
  {
    id: "q-challenge-119",
    category: "challenge",
    phase: 4,
    level: "leicht",
    text: "Nimm dir heute zehn ruhige Minuten und notiere auf der Rückseite, welche drei Menschen in deinem Leben du in den nächsten Monaten bewusst näher an dich heranlassen möchtest."
  },
  {
    id: "q-challenge-120",
    category: "challenge",
    phase: 4,
    level: "fordernd",
    text: "Wähle heute selbst einen mutigen sozialen Schritt, der für dich persönlich gerade ansteht – ob Ansprechen, Einladen, ehrliches Gespräch oder Date-Vorschlag – und zieh ihn entspannt durch."
  },

  // =========================================================================
  // Abend-Reflexionen (45 Karten: Erwartungsverletzung, Liking Gap,
  // Sicherheitsverhalten, Kontaktangebote, Selbstmitgefühl & Verbindung)
  // =========================================================================
  {
    id: "q-reflection-1",
    category: "reflection",
    text: "In welchem Gespräch heute warst du gedanklich ganz beim anderen – und wann warst du eher damit beschäftigt, wie du selbst wirkst?"
  },
  {
    id: "q-reflection-2",
    category: "reflection",
    text: "Wie hat dein Gegenüber heute bei einem Gespräch tatsächlich reagiert – und war die Reaktion wärmer, als du es vorher oder im Nachhinein kritisch eingeschätzt hast?"
  },
  {
    id: "q-reflection-3",
    category: "reflection",
    text: "Welche Frage oder Nachfrage hat heute ein Gespräch spürbar lockerer oder persönlicher gemacht?"
  },
  {
    id: "q-reflection-4",
    category: "reflection",
    text: "In welchem Moment heute hast du etwas Echtes von dir gezeigt, statt zu performen oder dich anzupassen?"
  },
  {
    id: "q-reflection-5",
    category: "reflection",
    text: "Wo hast du heute kurz gezögert, auf jemanden zuzugehen oder etwas zu sagen – und was genau hat dich gebremst?"
  },
  {
    id: "q-reflection-6",
    category: "reflection",
    text: "Welche Begegnung heute hat dir spürbar Energie gegeben, und was an der Stimmung hat dazu beigetragen?"
  },
  {
    id: "q-reflection-7",
    category: "reflection",
    text: "Wem hast du heute echte Aufmerksamkeit, Wärme oder ein konkretes Kompliment geschenkt – und was hat das beim anderen ausgelöst?"
  },
  {
    id: "q-reflection-8",
    category: "reflection",
    text: "Wo hast du heute gemerkt, dass dir der Umgang mit Menschen ein kleines Stück leichter und selbstverständlicher fällt als früher?"
  },
  {
    id: "q-reflection-9",
    category: "reflection",
    text: "Gab es heute eine Situation, in der du befürchtet hast, unangenehm aufzufallen – und haben andere es überhaupt bemerkt?"
  },
  {
    id: "q-reflection-10",
    category: "reflection",
    text: "Welche kleine Begegnung heute lief deutlich entspannter und reibungsloser, als dein Kopf es vorher ausgemalt hat?"
  },
  {
    id: "q-reflection-11",
    category: "reflection",
    text: "Wann hast du dich heute im Kontakt mit anderen am ruhigsten, sichersten und am meisten bei dir gefühlt?"
  },
  {
    id: "q-reflection-12",
    category: "reflection",
    text: "Welcher Mensch hat heute – vielleicht ganz nebenbei – deine Neugier geweckt, und was hat dich an ihm interessiert?"
  },
  {
    id: "q-reflection-13",
    category: "reflection",
    text: "Wie haben sich heute deine Stimme, dein Tempo oder deine Körperhaltung auf ein Gespräch ausgewirkt?"
  },
  {
    id: "q-reflection-14",
    category: "reflection",
    text: "Gab es heute einen Moment, in dem du eine kleine Unsicherheit oder Ablehnung gelassen wegstecken konntest?"
  },
  {
    id: "q-reflection-15",
    category: "reflection",
    text: "Wenn du ein Gespräch von heute noch einmal führen könntest: Was hat daran gut funktioniert und möchtest du genauso beibehalten?"
  },
  {
    id: "q-reflection-16",
    category: "reflection",
    text: "Wo hast du heute eher aus Gewohnheit auf dein Handy geschaut, obwohl ein kurzer Blick in die Umgebung oder ein kurzes Gespräch möglich gewesen wäre?"
  },
  {
    id: "q-reflection-17",
    category: "reflection",
    text: "Mit welcher Person aus deinem Alltag oder Bekanntenkreis hättest du eigentlich Lust, in den nächsten Wochen öfter Zeit zu verbringen?"
  },
  {
    id: "q-reflection-18",
    category: "reflection",
    text: "In welchem Moment heute warst du ein kleines Stück mutiger oder offener als sonst?"
  },
  {
    id: "q-reflection-19",
    category: "reflection",
    text: "Welche Art von Menschen oder Gesprächen tut dir wirklich gut – und welche ziehen dir eher Energie?"
  },
  {
    id: "q-reflection-20",
    category: "reflection",
    text: "Wo hast du heute klar für dich eingestanden oder eine Grenze gewahrt, ohne dabei unfreundlich zu werden?"
  },
  {
    id: "q-reflection-21",
    category: "reflection",
    text: "Was ist eine Eigenschaft oder Stärke von dir, die andere Menschen in Gesprächen an dir schätzen können?"
  },
  {
    id: "q-reflection-22",
    category: "reflection",
    text: "Gab es heute einen Augenblick echter Verbindung oder gemeinsamen Lachens – und wie ist er entstanden?"
  },
  {
    id: "q-reflection-23",
    category: "reflection",
    text: "Wo hast du dich heute nach einem Gespräch unnötig streng selbst bewertet, obwohl es für dein Gegenüber wahrscheinlich völlig normal war?"
  },
  {
    id: "q-reflection-24",
    category: "reflection",
    text: "An welchen Orten oder bei welchen Aktivitäten triffst du am ehesten Menschen, mit denen du auf einer Wellenlänge bist?"
  },
  {
    id: "q-reflection-25",
    category: "reflection",
    text: "Wie fühlt es sich an, wenn du ohne Erwartungsdruck einfach freundlich und neugierig auf jemanden zugehst?"
  },
  {
    id: "q-reflection-26",
    category: "reflection",
    text: "Was hast du heute über eine andere Person erfahren, das du ohne nachzufragen nie gewusst hättest?"
  },
  {
    id: "q-reflection-27",
    category: "reflection",
    text: "Welches kleine soziale Risiko hat sich heute gelohnt – oder war zumindest halb so wild wie gedacht?"
  },
  {
    id: "q-reflection-28",
    category: "reflection",
    text: "Was darfst du heute Abend an Selbstkritik oder Grübelei über Gespräche einfach loslassen?"
  },
  {
    id: "q-reflection-29",
    category: "reflection",
    text: "Was möchtest du dir für deine nächste Begegnung morgen ganz locker vornehmen – ohne Druck, nur als kleines Experiment?"
  },
  {
    id: "q-reflection-30",
    category: "reflection",
    text: "Was hast du heute im Umgang mit Menschen durchgezogen, das du heute Abend ohne Einschränkung anerkennen kannst?"
  },
  {
    id: "q-reflection-31",
    category: "reflection",
    text: "Was hast du vor der heutigen Challenge befürchtet – und was ist in der Realität tatsächlich passiert?"
  },
  {
    id: "q-reflection-32",
    category: "reflection",
    text: "Welches kleine Sicherheitsverhalten (Handy, Kopfhörer, Sätze im Kopf vorformulieren, schnelles Reden) hast du heute bemerkt oder bewusst weggelassen?"
  },
  {
    id: "q-reflection-33",
    category: "reflection",
    text: "Wo fängt dein Kopf gerade an, ein Gespräch von heute nachträglich schlechtzureden – und was sprechen die nüchternen Fakten dagegen?"
  },
  {
    id: "q-reflection-34",
    category: "reflection",
    text: "Welches kleine Kontaktangebot eines anderen Menschen (ein Blick, ein Nebensatz, eine Frage) hast du heute wahrgenommen – und wie hast du darauf reagiert?"
  },
  {
    id: "q-reflection-35",
    category: "reflection",
    text: "In welche Beziehung oder Bekanntschaft hast du heute echte gemeinsame Zeit investiert, damit sie langsam wachsen kann?"
  },
  {
    id: "q-reflection-36",
    category: "reflection",
    text: "Wo hat ein Stück ehrliche Offenheit von dir heute spürbar die Distanz zwischen dir und jemand anderem verringert?"
  },
  {
    id: "q-reflection-37",
    category: "reflection",
    text: "Falls heute ein Gespräch etwas holprig lief: Was würdest du einem guten Freund sagen, wenn er dir genau diese Situation erzählen würde?"
  },
  {
    id: "q-reflection-38",
    category: "reflection",
    text: "In welchem Moment heute hast du ruhig Raum eingenommen, ohne laut, gehetzt oder aufgesetzt wirken zu müssen?"
  },
  {
    id: "q-reflection-39",
    category: "reflection",
    text: "Was zieht dich an anderen Menschen jenseits von Äußerlichkeiten wirklich an – und wo im Alltag begegnest du solchen Menschen?"
  },
  {
    id: "q-reflection-40",
    category: "reflection",
    text: "Wann warst du heute im Umgang mit anderen genau der Mensch, der du in Freundschaften und einer Partnerschaft sein möchtest?"
  },
  {
    id: "q-reflection-41",
    category: "reflection",
    text: "Welche Begegnung heute hat dir gezeigt, dass Menschen meist offener und wohlwollender sind, als wir es im Stress annehmen?"
  },
  {
    id: "q-reflection-42",
    category: "reflection",
    text: "Wo hast du heute bewusst das Tempo rausgenommen – beim Zuhören, Sprechen oder Dableiben – und wie hat sich das angefühlt?"
  },
  {
    id: "q-reflection-43",
    category: "reflection",
    text: "Welche eine Sache hättest du heute gern gesagt oder gefragt, dich aber nicht getraut – und wie könntest du sie beim nächsten Mal ganz schlicht formulieren?"
  },
  {
    id: "q-reflection-44",
    category: "reflection",
    text: "Welche kleinen Routinen (Orte, Zeiten, Kurse, Treffs) bringen dich gerade zuverlässig unter Menschen, ohne dass du dich jedes Mal neu überwinden musst?"
  },
  {
    id: "q-reflection-45",
    category: "reflection",
    text: "Wenn du auf die letzten Tage zurückblickst: Welches alte Vermeidungsmuster verliert bei dir gerade spürbar an Macht?"
  }
];
