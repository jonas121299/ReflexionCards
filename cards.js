const DEFAULT_CARDS = [
  // =========================================================================
  // Alltags-Challenges – Leicht (30 Karten: Wärme, Präsenz, Stimme & leichte Kontakte)
  // =========================================================================
  {
    id: "challenge-1",
    category: "challenge",
    level: "leicht",
    text: "Grüß eine Nachbarin oder einen Nachbarn im Hausflur oder vor der Tür bewusst mit Blickkontakt und einem kurzen Satz zum Tag."
  },
  {
    id: "challenge-2",
    category: "challenge",
    level: "leicht",
    text: "Bedanke dich heute bei jemandem für eine Kleinigkeit und benenne dabei genau, was für dich hilfreich war."
  },
  {
    id: "challenge-3",
    category: "challenge",
    level: "leicht",
    text: "Schalte in einem Video-Call oder kurzen Online-Austausch heute bewusst die Kamera ein und halte beim Zuhören ruhig Blickkontakt Richtung Linse."
  },
  {
    id: "challenge-4",
    category: "challenge",
    level: "leicht",
    text: "Sprich im Büro oder beim Sport jemanden, den du sonst nur flüchtig siehst, bewusst mit Gruß und kurzem Blickkontakt an."
  },
  {
    id: "challenge-5",
    category: "challenge",
    level: "leicht",
    text: "Nimm an der Kasse, im Café oder beim Bäcker kurz Blickkontakt auf und sag neben dem Dank noch einen kurzen, freundlichen Satz."
  },
  {
    id: "challenge-6",
    category: "challenge",
    level: "leicht",
    text: "Nenne dein Gegenüber in einem Gespräch heute einmal bewusst beim Namen."
  },
  {
    id: "challenge-7",
    category: "challenge",
    level: "leicht",
    text: "Lege bei einem persönlichen Gespräch heute das Handy komplett aus dem Blickfeld und bleibe ganz beim Gegenüber."
  },
  {
    id: "challenge-8",
    category: "challenge",
    level: "leicht",
    text: "Gib jemandem bei einer Verabschiedung heute einen kurzen, konkreten Wunsch mit statt nur einem knappen Tschüss."
  },
  {
    id: "challenge-9",
    category: "challenge",
    level: "leicht",
    text: "Fasse in einem Gespräch kurz in eigenen Worten zusammen, was dein Gegenüber gesagt hat, bevor du deinen eigenen Punkt bringst."
  },
  {
    id: "challenge-10",
    category: "challenge",
    level: "leicht",
    text: "Lass unterwegs beim Einkaufen oder im ÖPNV jemanden kurz vor oder halte die Tür auf und halte dabei ruhig Blickkontakt."
  },
  {
    id: "challenge-11",
    category: "challenge",
    level: "leicht",
    text: "Überlasse in einer Gesprächsrunde bewusst jemandem das Wort, der bisher noch wenig gesagt hat."
  },
  {
    id: "challenge-12",
    category: "challenge",
    level: "leicht",
    text: "Frage eine Kollegin oder einen Kollegen kurz nach der Woche oder dem Wochenende und hake bei der Antwort einmal ehrlich nach."
  },
  {
    id: "challenge-13",
    category: "challenge",
    level: "leicht",
    text: "Wenn sich unterwegs, im Café oder beim Sport ein Blick kreuzt, lächle kurz statt reflexartig wegzuschauen."
  },
  {
    id: "challenge-14",
    category: "challenge",
    level: "leicht",
    text: "Teile in einem Gespräch heute eine kurze eigene Beobachtung oder Erfahrung, ohne sie sofort kleinzureden."
  },
  {
    id: "challenge-15",
    category: "challenge",
    level: "leicht",
    text: "Frage jemanden aus deinem Freundes- oder Familienkreis, was ihn in den letzten Tagen am meisten beschäftigt hat."
  },
  {
    id: "challenge-16",
    category: "challenge",
    level: "leicht",
    text: "Wenn sich heute jemand bei dir bedankt oder etwas positiv erwähnt, nimm es ruhig mit „Gern“ oder „Danke“ an, ohne es mit „War ja nichts“ herunterzuspielen."
  },
  {
    id: "challenge-17",
    category: "challenge",
    level: "leicht",
    text: "Schreib im Homeoffice oder Arbeitsalltag einer Kollegin oder einem Kollegen eine kurze Nachricht ohne Arbeitsanlass, um kurz nachzufragen, wie der Tag läuft."
  },
  {
    id: "challenge-18",
    category: "challenge",
    level: "leicht",
    text: "Stelle in einem Gespräch eine offene Frage, die mit „Wie“ oder „Was“ beginnt, statt einer reinen Ja/Nein-Frage."
  },
  {
    id: "challenge-49",
    category: "challenge",
    level: "leicht",
    text: "Mache vor einer Antwort im Gespräch heute ein- bis zweimal bewusst eine ruhige Pause von ein bis zwei Sekunden, statt sofort loszusprechen."
  },
  {
    id: "challenge-50",
    category: "challenge",
    level: "leicht",
    text: "Achte in einem Gespräch heute auf eine ruhige, offene Körperhaltung: Schultern locker, nicht hektisch nicken und die Stimme am Satzende ruhig absenken."
  },
  {
    id: "challenge-51",
    category: "challenge",
    level: "leicht",
    text: "Lächle heute beim Sprechen einer Begrüßung oder kurzen Frage ganz leicht – auch am Telefon – und beobachte, wie sich der Ton des Gesprächs verändert."
  },
  {
    id: "challenge-52",
    category: "challenge",
    level: "leicht",
    text: "Wenn du heute an jemandem vorbeigehst, der dir sympathisch auffällt, nimm kurz Blickkontakt auf und nicke oder lächle ruhig, ohne etwas zu erwarten."
  },
  {
    id: "challenge-53",
    category: "challenge",
    level: "leicht",
    text: "Höre in einem Gespräch heute zu, ohne im Kopf schon deine nächste Antwort vorzubereiten – bleibe mit der Aufmerksamkeit ganz bei den Worten des anderen."
  },
  {
    id: "challenge-54",
    category: "challenge",
    level: "leicht",
    text: "Lass beim Gehen durch die Stadt, im Büro oder beim Sport heute für eine Strecke Kopfhörer und Handy in der Tasche und nimm deine Umgebung bewusst wahr."
  },
  {
    id: "challenge-55",
    category: "challenge",
    level: "leicht",
    text: "Sprich heute in einem Gespräch bewusst etwas langsamer als sonst und lass kurze Pausen zwischen deinen Sätzen stehen."
  },
  {
    id: "challenge-56",
    category: "challenge",
    level: "leicht",
    text: "Merke dir heute bei einer Begegnung oder im Gespräch ein kleines Detail (z. B. ein Projekt, ein Hobby oder einen Plan), um beim nächsten Mal daran anknüpfen zu können."
  },
  {
    id: "challenge-57",
    category: "challenge",
    level: "leicht",
    text: "Beantworte ein „Wie geht’s?“ heute nicht nur mit „Gut“, sondern mit einem ehrlichen, konkreten Satz dazu, was deinen Tag gerade prägt."
  },
  {
    id: "challenge-58",
    category: "challenge",
    level: "leicht",
    text: "Richte beim Betreten eines Raums, Cafés oder Meetings den Blick zuerst kurz und offen in die Runde, statt direkt auf den Boden oder dein Handy zu schauen."
  },
  {
    id: "challenge-59",
    category: "challenge",
    level: "leicht",
    text: "Schick einer Person, an die du heute kurz gedacht hast, eine kurze, ehrliche Nachricht ohne besonderen Anlass."
  },
  {
    id: "challenge-60",
    category: "challenge",
    level: "leicht",
    text: "Wenn heute jemand etwas Positives oder Erfreuliches erzählt, bleibe 30 Sekunden länger bei seinem Thema und frag nach Details, statt nur kurz „Cool“ zu sagen."
  },

  // =========================================================================
  // Alltags-Challenges – Angemessen (35 Karten: Follow-ups, Offenheit, Nähe & Routine)
  // =========================================================================
  {
    id: "challenge-19",
    category: "challenge",
    level: "angemessen",
    text: "Beginne im Büro oder beim Sport ein kurzes Gespräch mit jemandem, mit dem du sonst kaum redest."
  },
  {
    id: "challenge-20",
    category: "challenge",
    level: "angemessen",
    text: "Bitte heute jemanden um eine konkrete Einschätzung oder Empfehlung zu einem Thema, das dich ohnehin beschäftigt."
  },
  {
    id: "challenge-21",
    category: "challenge",
    level: "angemessen",
    text: "Sprich eine eigene Meinung im Gespräch klar aus, ohne sie direkt mit „eigentlich“ oder „vielleicht“ abzuschwächen."
  },
  {
    id: "challenge-22",
    category: "challenge",
    level: "angemessen",
    text: "Setze dich in der Pause oder beim Kaffee bewusst zu jemandem dazu, statt für dich zu bleiben."
  },
  {
    id: "challenge-23",
    category: "challenge",
    level: "angemessen",
    text: "Stelle unterwegs jemandem eine kurze, konkrete Frage – etwa im Supermarkt, im Café oder im ÖPNV."
  },
  {
    id: "challenge-24",
    category: "challenge",
    level: "angemessen",
    text: "Vertiefe ein Gespräch, das sonst im Smalltalk bleibt, mit einer etwas persönlicheren Nachfrage."
  },
  {
    id: "challenge-25",
    category: "challenge",
    level: "angemessen",
    text: "Hake bei einer kleinen Unklarheit im Job oder Alltag direkt nach, statt sie stillschweigend hinzunehmen."
  },
  {
    id: "challenge-26",
    category: "challenge",
    level: "angemessen",
    text: "Schlage einer Person aus deinem Freundes- oder Bekanntenkreis, die du länger nicht gesehen hast, konkret einen Kaffee oder ein Treffen vor."
  },
  {
    id: "challenge-27",
    category: "challenge",
    level: "angemessen",
    text: "Mach jemandem ein konkretes Kompliment zu etwas, das dir wirklich aufgefallen ist – etwa zur Arbeitsweise, Ruhe oder einer guten Idee."
  },
  {
    id: "challenge-28",
    category: "challenge",
    level: "angemessen",
    text: "Bringe in einer Gruppendiskussion einen eigenen Punkt ein, auch wenn schon mehrere Meinungen im Raum stehen."
  },
  {
    id: "challenge-29",
    category: "challenge",
    level: "angemessen",
    text: "Beende ein Gespräch heute freundlich und klar, wenn du weiter musst, statt dich aus Höflichkeit festreden zu lassen."
  },
  {
    id: "challenge-30",
    category: "challenge",
    level: "angemessen",
    text: "Bitte jemanden im Job oder Freundeskreis um einen kleinen Gefallen, den du sonst lieber allein erledigst."
  },
  {
    id: "challenge-31",
    category: "challenge",
    level: "angemessen",
    text: "Sag bei einem Thema, das du nicht kennst, offen „Damit kenne ich mich nicht aus – wie läuft das?“ statt zu nicken."
  },
  {
    id: "challenge-32",
    category: "challenge",
    level: "angemessen",
    text: "Stelle im Gespräch mit Familie oder Freunden eine Frage, die ihr euch lange nicht oder noch nie gestellt habt."
  },
  {
    id: "challenge-33",
    category: "challenge",
    level: "angemessen",
    text: "Melde dich in einem Video-Call oder Online-Meeting einmal aktiv per Mikrofon zu Wort – mit einer kurzen Rückfrage oder Ergänzung statt nur im Chat zu schreiben."
  },
  {
    id: "challenge-34",
    category: "challenge",
    level: "angemessen",
    text: "Ruf heute jemanden kurz an, um eine kleine Frage oder Absprache direkt zu klären, statt mehrere Chat-Nachrichten hin und her zu schreiben."
  },
  {
    id: "challenge-35",
    category: "challenge",
    level: "angemessen",
    text: "Frage heute jemanden, was ihn gerade im Alltag oder Job etwas nervt, und hör erst ruhig zu und frag nach, statt sofort eine Lösung vorzuschlagen."
  },
  {
    id: "challenge-61",
    category: "challenge",
    level: "angemessen",
    text: "Stelle in einem Gespräch nach der ersten Antwort bewusst eine zweite, vertiefende Nachfrage, statt sofort eine eigene Geschichte zu erzählen."
  },
  {
    id: "challenge-62",
    category: "challenge",
    level: "angemessen",
    text: "Wechsle im Smalltalk heute von „Wie war dein Tag?“ zu einer konkreteren Frage – etwa „Was war heute das Beste oder Überraschendste für dich?“."
  },
  {
    id: "challenge-63",
    category: "challenge",
    level: "angemessen",
    text: "Teile in einem Gespräch heute kurz etwas, wofür du dich wirklich begeisterst oder was dich gerade neugierig macht, ohne es herunterzuspielen."
  },
  {
    id: "challenge-64",
    category: "challenge",
    level: "angemessen",
    text: "Knüpfe bei einem bekannten Gesicht (im Büro, Kurs, Café oder Verein) an ein Detail aus einem früheren Gespräch an."
  },
  {
    id: "challenge-65",
    category: "challenge",
    level: "angemessen",
    text: "Mach heute jemandem im Alltag ein ehrliches, konkretes Kompliment zu seinem Stil, seiner Ausstrahlung oder seinem Auftreten – freundlich und ohne Hintergedanken."
  },
  {
    id: "challenge-66",
    category: "challenge",
    level: "angemessen",
    text: "Mache in einer Warteschlange, im Aufzug oder beim Warten eine kurze, lockere Bemerkung zur gemeinsamen Situation."
  },
  {
    id: "challenge-67",
    category: "challenge",
    level: "angemessen",
    text: "Erzähle in einer Runde eine kurze Begebenheit aus deiner Woche – mit einem klaren Anfang, einem Punkt und ohne dich dabei zu beeilen."
  },
  {
    id: "challenge-68",
    category: "challenge",
    level: "angemessen",
    text: "Lege für diese Woche einen festen Ort und eine feste Zeit fest (z. B. Sportkurs, Stammcafé, Verein oder Event), an dem du regelmäßig bekannte Gesichter wiedersiehst."
  },
  {
    id: "challenge-69",
    category: "challenge",
    level: "angemessen",
    text: "Lade jemanden aus deinem erweiterten Bekanntenkreis zu einer ganz normalen Alltagsaktivität ein – etwa einem Spaziergang, Mittagessen oder Sport."
  },
  {
    id: "challenge-70",
    category: "challenge",
    level: "angemessen",
    text: "Stelle in einem Gespräch mit einer Person, die du noch nicht so gut kennst, eine echte Neugier-Frage zu ihrer Geschichte – etwa „Wie bist du eigentlich dazu gekommen?“."
  },
  {
    id: "challenge-71",
    category: "challenge",
    level: "angemessen",
    text: "Gib nach einem Gespräch bewusst eine kleine Rückmeldung, was dir daran gefallen hat – etwa „War ein richtig angenehmer Austausch eben.“"
  },
  {
    id: "challenge-72",
    category: "challenge",
    level: "angemessen",
    text: "Stehe heute einmal bewusst zu einer kleinen Eigenheit oder Vorliebe von dir, statt dich im Gespräch glatt anzupassen."
  },
  {
    id: "challenge-73",
    category: "challenge",
    level: "angemessen",
    text: "Mache am Ende eines guten Gesprächs aus einem vagen „Man sieht sich“ einen konkreten nächsten Schritt mit Zeitvorschlag – und bleibe innerlich entspannt, falls es nicht passt."
  },
  {
    id: "challenge-74",
    category: "challenge",
    level: "angemessen",
    text: "Stelle zwei Menschen, die sich noch nicht kennen (z. B. im Job, beim Sport oder in einer Runde), locker einander vor und nenne dabei einen gemeinsamen Anknüpfungspunkt."
  },
  {
    id: "challenge-75",
    category: "challenge",
    level: "angemessen",
    text: "Frage jemanden im Café, Buchladen oder Geschäft nach einer persönlichen Empfehlung („Was nimmst du hier am liebsten?“) und bleibe für zwei Sätze im Austausch."
  },
  {
    id: "challenge-76",
    category: "challenge",
    level: "angemessen",
    text: "Reagiere auf einen kleinen eigenen Patzer oder ein Missgeschick heute mit ruhigem Humor statt mit Entschuldigungsspiralen."
  },
  {
    id: "challenge-77",
    category: "challenge",
    level: "angemessen",
    text: "Bleibe bei einem Gespräch, in dem die Chemie stimmt, heute bewusst ein paar Minuten länger stehen oder sitzen, statt aus Gewohnheit früh abzubrechen."
  },
  {
    id: "challenge-78",
    category: "challenge",
    level: "angemessen",
    text: "Wenn dir heute eine Person auffällt, die du sympathisch findest, halte den Blickkontakt eine halbe Sekunde länger als gewohnt und lächle warm."
  },

  // =========================================================================
  // Alltags-Challenges – Fordernd (25 Karten: Zugehen, Tiefe, Flirten & Souveränität)
  // =========================================================================
  {
    id: "challenge-36",
    category: "challenge",
    level: "fordernd",
    text: "Äußere im Café, Restaurant oder Geschäft heute freundlich einen kleinen Sonderwunsch oder weise ruhig darauf hin, wenn etwas nicht passt."
  },
  {
    id: "challenge-37",
    category: "challenge",
    level: "fordernd",
    text: "Vertritt in einer Gesprächsrunde ruhig eine abweichende Meinung, wenn du einen Punkt anders siehst als die Mehrheit."
  },
  {
    id: "challenge-38",
    category: "challenge",
    level: "fordernd",
    text: "Setze heute in einer laufenden Absprache, bei einer Bitte oder einem Terminvorschlag eine klare Grenze – freundlich und ohne lange Rechtfertigung."
  },
  {
    id: "challenge-39",
    category: "challenge",
    level: "fordernd",
    text: "Beginne im Café, im Zug, beim Sport oder in einer Warteschlange ein lockeres Kurzgespräch über die gemeinsame Situation."
  },
  {
    id: "challenge-40",
    category: "challenge",
    level: "fordernd",
    text: "Bitte heute jemanden aktiv um ehrliches, konkretes Feedback zu einer Arbeit, Entscheidung oder Idee von dir – und hör erst einmal nur zu."
  },
  {
    id: "challenge-41",
    category: "challenge",
    level: "fordernd",
    text: "Halte in einem Gespräch eine kurze Stille bewusst aus, ohne sie sofort mit Füllwörtern zu überbrücken."
  },
  {
    id: "challenge-42",
    category: "challenge",
    level: "fordernd",
    text: "Sprich eine unangenehme Kleinigkeit, die du schon etwas vor dir herschiebst, heute ruhig und direkt an."
  },
  {
    id: "challenge-43",
    category: "challenge",
    level: "fordernd",
    text: "Geh in einer größeren Runde, bei einer Veranstaltung oder beim Sport gezielt auf jemanden zu, der allein steht, und starte ein Gespräch."
  },
  {
    id: "challenge-44",
    category: "challenge",
    level: "fordernd",
    text: "Vertraue einer Person aus deinem Freundes- oder Familienkreis heute etwas Persönliches an, das dich wirklich beschäftigt."
  },
  {
    id: "challenge-45",
    category: "challenge",
    level: "fordernd",
    text: "Melde dich in einem Gespräch oder Call heute ruhig zurück zu Wort, wenn ein Punkt von dir untergeht oder du unterbrochen wirst – etwa mit „Einen Moment, den Gedanken bringe ich noch kurz zu Ende.“"
  },
  {
    id: "challenge-46",
    category: "challenge",
    level: "fordernd",
    text: "Führe heute ein Telefonat, das du eher vor dir herschiebst – etwa eine Nachfrage, Terminabsprache oder kurze Klärung –, statt eine Mail oder Nachricht zu schicken."
  },
  {
    id: "challenge-47",
    category: "challenge",
    level: "fordernd",
    text: "Sprich eine Nachbarin oder einen Nachbarn, mit der oder dem du bisher nur gegrüßt hast, heute aktiv für ein kurzes Gespräch an – etwa über das Haus, die Straße oder eine Kleinigkeit aus dem Alltag."
  },
  {
    id: "challenge-48",
    category: "challenge",
    level: "fordernd",
    text: "Gib jemandem im Job oder Alltag heute eine sachliche, konkrete Rückmeldung zu etwas, das aus deiner Sicht besser laufen könnte – ruhig und ohne es weichzuspülen."
  },
  {
    id: "challenge-79",
    category: "challenge",
    level: "fordernd",
    text: "Mach heute einer fremden Person ein kurzes, ehrliches Kompliment (z. B. zu Jacke, Buch, Lächeln oder Musik) – freundlich, direkt und ohne Erwartungsdruck."
  },
  {
    id: "challenge-80",
    category: "challenge",
    level: "fordernd",
    text: "Sprich eine Person, die du attraktiv oder interessant findest, ganz locker über die gemeinsame Situation an – ohne einstudierten Spruch, einfach mit einer ehrlichen Beobachtung oder Frage."
  },
  {
    id: "challenge-81",
    category: "challenge",
    level: "fordernd",
    text: "Frage nach einem angenehmen Gespräch mit jemandem, den du gern wiedersehen möchtest, entspannt nach einem Kontaktweg oder schlage konkret einen Kaffee vor."
  },
  {
    id: "challenge-82",
    category: "challenge",
    level: "fordernd",
    text: "Geh heute oder diese Woche allein zu einer Veranstaltung, einem Kurs, einer Ausstellung oder einem offenen Treff und sprich dort mit mindestens zwei neuen Menschen."
  },
  {
    id: "challenge-83",
    category: "challenge",
    level: "fordernd",
    text: "Zeige in einem Gespräch mit jemandem, den du sympathisch findest, dein Interesse klar und ohne Spielchen – etwa mit „Ich unterhalte mich richtig gern mit dir.“"
  },
  {
    id: "challenge-84",
    category: "challenge",
    level: "fordernd",
    text: "Bring in ein Gespräch mit einer neueren Bekanntschaft heute bewusst eine Ebene mehr Tiefe ein – etwa mit einer Frage zu Werten, Plänen oder was der Person gerade wirklich wichtig ist."
  },
  {
    id: "challenge-85",
    category: "challenge",
    level: "fordernd",
    text: "Organisiere ein kleines Treffen (z. B. Abendessen, Sport, Bar oder Ausflug) mit zwei bis vier Leuten aus verschiedenen Kontexten, statt darauf zu warten, eingeladen zu werden."
  },
  {
    id: "challenge-86",
    category: "challenge",
    level: "fordernd",
    text: "Mach im Gespräch mit jemandem, der dir gefällt, ein leichtes, charmantes Neck-Kompliment oder greife einen spielerischen Faden auf, ohne dich zu verstellen."
  },
  {
    id: "challenge-87",
    category: "challenge",
    level: "fordernd",
    text: "Wenn ein Gesprächsversuch heute kurz angebunden bleibt oder jemand keine Zeit hat, verabschiede dich gelassen und freundlich – und nimm es bewusst nicht persönlich."
  },
  {
    id: "challenge-88",
    category: "challenge",
    level: "fordernd",
    text: "Sprich eine Person aus deinem Bekannten- oder Freundeskreis an, die du gern näher kennenlernen möchtest, und schlage ein Treffen zu zweit vor."
  },
  {
    id: "challenge-89",
    category: "challenge",
    level: "fordernd",
    text: "Stelle dich in einer neuen Runde oder beim Betreten einer Gruppe zuerst aktiv mit Namen vor und frage dein Gegenüber, woher es die Runde kennt."
  },
  {
    id: "challenge-90",
    category: "challenge",
    level: "fordernd",
    text: "Sprich heute eine Person, mit der du beim Dating, im Alltag oder im Freundeskreis in Kontakt bist, offen darauf an, ob ihr euch bald persönlich trefft, statt es im Chat verlaufen zu lassen."
  },

  // =========================================================================
  // Abend-Reflexionen (30 Karten: Präsenz, Liking Gap, Echtheit & Verbindung)
  // =========================================================================
  {
    id: "reflection-1",
    category: "reflection",
    text: "In welchem Moment des Tages warst du heute am ehesten ganz bei der Sache?"
  },
  {
    id: "reflection-2",
    category: "reflection",
    text: "Gab es heute ein Gespräch oder eine Begegnung, die dir länger im Kopf geblieben ist – und warum?"
  },
  {
    id: "reflection-3",
    category: "reflection",
    text: "Was hat heute spürbar Energie gekostet, obwohl es von außen betrachtet klein wirkte?"
  },
  {
    id: "reflection-4",
    category: "reflection",
    text: "Welche Annahme über den heutigen Tag hat sich im Verlauf als unzutreffend herausgestellt?"
  },
  {
    id: "reflection-5",
    category: "reflection",
    text: "Wo hast du heute aus Gewohnheit reagiert, obwohl auch eine andere Reaktion möglich gewesen wäre?"
  },
  {
    id: "reflection-6",
    category: "reflection",
    text: "Welche Kleinigkeit lief heute reibungsloser, als du vorher erwartet hättest?"
  },
  {
    id: "reflection-7",
    category: "reflection",
    text: "Was darf heute einfach offenbleiben und erst morgen wieder Aufmerksamkeit bekommen?"
  },
  {
    id: "reflection-8",
    category: "reflection",
    text: "In welcher Begegnung heute hast du dich am wohlsten und entspanntesten gefühlt?"
  },
  {
    id: "reflection-9",
    category: "reflection",
    text: "Gab es heute einen Moment, in dem du kurz gezögert hast, etwas zu sagen – und was hat dich gebremst?"
  },
  {
    id: "reflection-10",
    category: "reflection",
    text: "Welche Person hat deinen Tag heute – vielleicht ganz nebenbei – ein kleines Stück angenehmer gemacht?"
  },
  {
    id: "reflection-11",
    category: "reflection",
    text: "Wann hast du heute am klarsten gespürt, was du eigentlich willst oder gerade brauchst?"
  },
  {
    id: "reflection-12",
    category: "reflection",
    text: "Gab es heute eine Situation, in der du dich selbst unnötig streng bewertet hast?"
  },
  {
    id: "reflection-13",
    category: "reflection",
    text: "Was hast du heute gehört oder beobachtet, das dich kurz neugierig gemacht hat?"
  },
  {
    id: "reflection-14",
    category: "reflection",
    text: "Wo hast du heute eine Grenze gewahrt – oder gemerkt, dass dir eine klare Grenze gutgetan hätte?"
  },
  {
    id: "reflection-15",
    category: "reflection",
    text: "Welcher kleine Moment heute hätte leicht übersehen werden können, war aber eigentlich gut?"
  },
  {
    id: "reflection-16",
    category: "reflection",
    text: "Wie hat sich dein Energielevel über den Tag verändert – und was hat es spürbar gehoben?"
  },
  {
    id: "reflection-17",
    category: "reflection",
    text: "Wenn du ein Gespräch von heute noch einmal führen könntest: Was würdest du genau so lassen?"
  },
  {
    id: "reflection-18",
    category: "reflection",
    text: "Was hat dich heute kurz aus der Ruhe gebracht – und wie schnell hast du wieder Boden unter den Füßen gefunden?"
  },
  {
    id: "reflection-19",
    category: "reflection",
    text: "Worüber hast du dir heute Gedanken gemacht, das in einer Woche vermutlich kaum noch eine Rolle spielt?"
  },
  {
    id: "reflection-20",
    category: "reflection",
    text: "In welchem Moment heute warst du besonders aufmerksam gegenüber jemand anderem?"
  },
  {
    id: "reflection-21",
    category: "reflection",
    text: "Was hast du heute erledigt oder angestoßen, das dir ein Stück Kopf frei gemacht hat?"
  },
  {
    id: "reflection-22",
    category: "reflection",
    text: "Gab es heute einen Augenblick, in dem du mutiger warst als sonst – auch wenn es nur eine Kleinigkeit war?"
  },
  {
    id: "reflection-23",
    category: "reflection",
    text: "Welche Rolle hat dein Handy heute in Pausen oder Wartezeiten gespielt – eher hilfreich oder eher ablenkend?"
  },
  {
    id: "reflection-24",
    category: "reflection",
    text: "Was nimmst du als einen konkreten, kleinen Eindruck aus diesem Tag mit in den morgigen?"
  },
  {
    id: "reflection-25",
    category: "reflection",
    text: "Was hast du heute durchgezogen, das du heute Abend ohne Einschränkung anerkennen kannst?"
  },
  {
    id: "reflection-26",
    category: "reflection",
    text: "Wie hat dein Gegenüber heute bei einem Gespräch tatsächlich reagiert – und war die Reaktion wärmer, als du es vorher oder im Nachhinein kritisch eingeschätzt hast?"
  },
  {
    id: "reflection-27",
    category: "reflection",
    text: "In welchem Moment heute hast du etwas Echtes von dir gezeigt, statt zu überlegen, wie du wirkst?"
  },
  {
    id: "reflection-28",
    category: "reflection",
    text: "Welche Frage oder Nachfrage hat heute ein Gespräch spürbar lockerer oder persönlicher gemacht?"
  },
  {
    id: "reflection-29",
    category: "reflection",
    text: "Wem hast du heute echte Aufmerksamkeit oder Wertschätzung geschenkt – und wie hat sich das für dich angefühlt?"
  },
  {
    id: "reflection-30",
    category: "reflection",
    text: "Wo hast du heute gemerkt, dass dir der Umgang mit Menschen ein kleines Stück leichter und selbstverständlicher fällt als früher?"
  }
];
