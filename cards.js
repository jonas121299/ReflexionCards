const DEFAULT_CARDS = [
  // Alltags-Challenges – Leicht (1–18)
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

  // Alltags-Challenges – Angemessen (19–35)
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

  // Alltags-Challenges – Fordernd (36–48)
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

  // Abend-Reflexionen (1–25)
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
  }
];
