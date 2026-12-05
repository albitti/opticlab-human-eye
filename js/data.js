/* ==========================================================================
   OpticLab — Biologie Klasse 8: Datensatz „Das menschliche Auge“
   Alle Lehrplaninhalte, Fachbegriffe, Vergleiche und Quizfragen auf Deutsch.
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.DATA = {
  parts: [
    {
      id: "cornea",
      name: "Hornhaut (Cornea)",
      category: "optics",
      categoryLabel: "Lichtbrechung & Optik",
      shortRole: "Durchsichtige Schutzhülle mit stärkster Lichtbrechung",
      description:
        "Die Hornhaut ist das durchsichtige, uhrglasförmig gewölbte Fenster an der Vorderseite des Auges. Da sie stark gekrümmt und dichter als Luft ist, übernimmt sie rund 70 % der gesamten Lichtbrechung, noch bevor das Licht die Augenlinse erreicht.",
      analogy: "Wie die gewölbte Frontlinse bzw. das Schutzglas eines Kameraobjektivs.",
      funFact:
        "Die Hornhaut enthält keinerlei Blutgefäße, damit sie glasklar bleibt – sie wird direkt über die Tränenflüssigkeit und die Luft mit Sauerstoff versorgt!",
      pin: { x: 148, y: 185 },
      labelPos: { x: 52, y: 112 }
    },
    {
      id: "aqueous-humor",
      name: "Kammerwasser",
      category: "optics",
      categoryLabel: "Lichtbrechung & Optik",
      shortRole: "Klare Flüssigkeit zwischen Hornhaut und Augenlinse",
      description:
        "Eine glasklare, wässrige Flüssigkeit in der vorderen und hinteren Augenkammer. Es versorgt die gefäßfreie Hornhaut und Augenlinse mit Nährstoffen und hält den Augeninnendruck stabil.",
      analogy: "Wie eine klare Hydraulikflüssigkeit, die eine Kuppel in Form hält.",
      funFact:
        "Dein Auge erneuert das Kammerwasser ununterbrochen – etwa alle 90 bis 100 Minuten wird es komplett ausgetauscht.",
      pin: { x: 173, y: 205 },
      labelPos: { x: 52, y: 165 }
    },
    {
      id: "iris",
      name: "Regenbogenhaut (Iris)",
      category: "optics",
      categoryLabel: "Lichtbrechung & Optik",
      shortRole: "Farbiger Muskelring, der den Lichteinfall steuert",
      description:
        "Der farbige Muskelring rund um die Pupille. Die Iris besitzt Ring- und Radialmuskeln, die die Größe der Pupille reflexartig an die Umgebungshelligkeit anpassen (Pupillenreflex / Adaptation).",
      analogy: "Wie die verstellbare Blende im Objektiv einer Kamera.",
      funFact:
        "Das Muster jeder Regenbogenhaut ist einzigartig – sogar eineiige Zwillinge haben unterschiedliche Iris-Strukturen!",
      pin: { x: 196, y: 158 },
      labelPos: { x: 118, y: 60 }
    },
    {
      id: "pupil",
      name: "Pupille (Sehloch)",
      category: "optics",
      categoryLabel: "Lichtbrechung & Optik",
      shortRole: "Verstellbare Öffnung in der Iris für einfallendes Licht",
      description:
        "Die dunkle Kreisfläche in der Mitte der Iris. Die Pupille ist kein schwarzer Fleck, sondern eine verstellbare Öffnung! Sie erscheint schwarz, weil das Licht ins Augeninnere eintritt und dort von der Aderhaut absorbiert wird.",
      analogy: "Wie die eigentliche Blendenöffnung einer Kamera.",
      funFact:
        "Bei grellem Sonnenlicht verengt sich deine Pupille auf ca. 2 mm, im Dunkeln weitet sie sich auf bis zu 8 mm – so fällt bis zu 16-mal mehr Licht ein!",
      pin: { x: 198, y: 210 },
      labelPos: { x: 48, y: 245 }
    },
    {
      id: "lens",
      name: "Augenlinse",
      category: "optics",
      categoryLabel: "Lichtbrechung & Optik",
      shortRole: "Elastische Sammellinse zur Scharfstellung auf nah & fern",
      description:
        "Eine durchsichtige, elastische Sammellinse direkt hinter der Pupille. Anders als eine starre Glaslinse kann sie ihre Krümmung verändern: Für nahe Gegenstände wird sie dick und kugelig, für ferne Gegenstände flach und langgezogen (Akkommodation).",
      analogy: "Wie das bewegliche Autofokus-Linsensystem einer Kamera.",
      funFact:
        "Die Augenlinse bildet ein Leben lang neue, hauchdünne Proteinschichten – ähnlich wie die Schalen einer Zwiebel.",
      pin: { x: 230, y: 210 },
      labelPos: { x: 86, y: 318 }
    },
    {
      id: "ciliary-body",
      name: "Ziliarmuskel & Linsenbänder",
      category: "optics",
      categoryLabel: "Lichtbrechung & Optik",
      shortRole: "Ringmuskel und Fasern zur Verformung der Linse",
      description:
        "Ein ringförmiger Muskel (Ziliarmuskel), der über feine Linsenbänder (Zonulafasern) mit der Augenlinse verbunden ist. Beim Nahsehen spannt sich der Ziliarmuskel an, die Bänder erschlaffen und die elastische Linse rundet sich ab. Beim Fernsehen entspannt der Muskel, die gespannten Bänder ziehen die Linse flach.",
      analogy: "Wie der Autofokus-Motor, der die Linsen scharf stellt.",
      funFact:
        "Wenn du stundenlang aufs Handy oder ins Buch schaust, bleibt der Ziliarmuskel dauerhaft angespannt – alle 20 Minuten kurz in die Ferne schauen entspannt ihn!",
      pin: { x: 228, y: 126 },
      labelPos: { x: 225, y: 42 }
    },
    {
      id: "vitreous-humor",
      name: "Glaskörper",
      category: "coats",
      categoryLabel: "Augenhäute & Kammern",
      shortRole: "Durchsichtige Gelmasse, die dem Augapfel Form gibt",
      description:
        "Eine durchsichtige, geleeartige Masse (zu etwa 98 % aus Wasser sowie Kollagenfasern), die den großen Innenraum des Augapfels ausfüllt. Der Glaskörper verleiht dem Auge seine runde Form und drückt die dünne Netzhaut glatt an die Rückwand.",
      analogy: "Wie der lichtdurchlässige Hohlraum im Inneren einer Kamera.",
      funFact:
        "Manchmal sieht man gegen einen hellen Himmel winzige schwebende Fäden oder Punkte – das sind harmlose Schatten mikroskopischer Fasern im Glaskörper („Mouches volantes“).",
      pin: { x: 358, y: 212 },
      labelPos: { x: 356, y: 378 }
    },
    {
      id: "sclera",
      name: "Lederhaut (Sclera)",
      category: "coats",
      categoryLabel: "Augenhäute & Kammern",
      shortRole: "Zähe, weiße Außenhülle zum Schutz des Augapfels",
      description:
        "Die feste, undurchsichtige, weiße äußere Schicht, die fast den gesamten Augapfel umgibt. Sie schützt das empfindliche Augeninnere vor Verletzungen, gibt dem Augapfel Stabilität und dient den sechs äußeren Augenmuskeln als Ansatzstelle.",
      analogy: "Wie das robuste, lichtdichte Gehäuse einer Kamera.",
      funFact:
        "Menschen haben im Vergleich zu anderen Primaten besonders viel sichtbares Weiß im Auge – dadurch können wir blitzschnell erkennen, wohin jemand schaut!",
      pin: { x: 375, y: 74 },
      labelPos: { x: 382, y: 34 }
    },
    {
      id: "choroid",
      name: "Aderhaut (Choroidea)",
      category: "coats",
      categoryLabel: "Augenhäute & Kammern",
      shortRole: "Blutgefäßreiche, dunkle Mittelschicht zur Versorgung",
      description:
        "Die mittlere Schicht zwischen Lederhaut und Netzhaut. Sie ist von zahlreichen feinen Blutgefäßen durchzogen, die die Netzhaut mit Sauerstoff und Nährstoffen versorgen. Ihre dunklen Pigmente schlucken Streulicht, damit im Auge keine störenden Reflexionen entstehen.",
      analogy: "Wie die mattschwarze Innenbeschichtung einer Kamera gegen Streulicht.",
      funFact:
        "Der „Rote-Augen-Effekt“ auf Blitzlichtfotos entsteht, weil der Kamerablitz von den roten Blutgefäßen der Aderhaut zurückgeworfen wird!",
      pin: { x: 432, y: 94 },
      labelPos: { x: 525, y: 60 }
    },
    {
      id: "retina",
      name: "Netzhaut (Retina)",
      category: "neural",
      categoryLabel: "Netzhaut & Gehirn",
      shortRole: "Lichtempfindliche Innenschicht mit Stäbchen & Zapfen",
      description:
        "Die innerste, lichtempfindliche Schicht im Augenhintergrund. Sie enthält rund 120 Millionen Stäbchen (für Hell-Dunkel- und Dämmerungssehen) sowie 6 Millionen Zapfen (für Tages- und Farbsehen in Rot, Grün und Blau). Diese Sinneszellen wandeln Lichtreize in elektrische Nervenimpulse um.",
      analogy: "Wie der digitale Bildsensor (CMOS) oder Film einer Kamera.",
      funFact:
        "Da sich die Lichtstrahlen im Auge kreuzen, entsteht auf deiner Netzhaut immer ein umgekehrtes (auf dem Kopf stehendes) und verkleinertes Bild!",
      pin: { x: 465, y: 146 },
      labelPos: { x: 565, y: 118 }
    },
    {
      id: "fovea",
      name: "Gelber Fleck (Fovea centralis)",
      category: "neural",
      categoryLabel: "Netzhaut & Gehirn",
      shortRole: "Stelle des schärfsten Sehens in der Netzhautmitte",
      description:
        "Eine kleine Vertiefung direkt auf der optischen Achse in der Mitte der Netzhaut. Hier liegen fast ausschließlich Zapfen extrem dicht beieinander – sie ermöglichen gestochen scharfes Sehen und feine Farbwahrnehmung, etwa beim Lesen.",
      analogy: "Wie der höchstauflösende Mittelpunkt eines Bildsensors.",
      funFact:
        "Obwohl der Gelbe Fleck nur etwa 1,5 mm groß ist, verarbeitet fast die Hälfte des gesamten Sehzentrums im Gehirn ausschließlich Signale aus dieser winzigen Stelle!",
      pin: { x: 492, y: 210 },
      labelPos: { x: 590, y: 186 }
    },
    {
      id: "blind-spot",
      name: "Blinder Fleck",
      category: "neural",
      categoryLabel: "Netzhaut & Gehirn",
      shortRole: "Austrittsstelle des Sehnervs ohne Lichtsinneszellen",
      description:
        "Die kleine Stelle auf der Netzhaut, an der alle Nervenfasern gebündelt den Augapfel verlassen und den Sehnerv bilden. Weil dort weder Stäbchen noch Zapfen sitzen, kann Licht an dieser Stelle nicht wahrgenommen werden.",
      analogy: "Wie die Durchführung eines Kabels auf der Rückseite eines Sensors.",
      funFact:
        "Im Alltag bemerkst du kein Loch im Blickfeld, weil sich beide Augen gegenseitig ergänzen und dein Gehirn die fehlende Stelle automatisch mit dem Hintergrund „auffüllt“!",
      pin: { x: 478, y: 264 },
      labelPos: { x: 582, y: 318 }
    },
    {
      id: "optic-nerve",
      name: "Sehnerv (Nervus opticus)",
      category: "neural",
      categoryLabel: "Netzhaut & Gehirn",
      shortRole: "Nervenkabel, das elektrische Signale zum Gehirn leitet",
      description:
        "Ein dickes Bündel aus über einer Million Nervenfasern, das die elektrischen Impulse der Netzhaut zum Sehzentrum im Hinterhauptslappen des Gehirns weiterleitet. Erst dort entsteht das bewusste, aufrechte und räumliche Bild.",
      analogy: "Wie das Datenkabel vom Kamerasensor zum Computer.",
      funFact:
        "Nervenimpulse rasen mit bis zu 100 Metern pro Sekunde durch den Sehnerv – deshalb nimmst du deine Umgebung praktisch verzögerungsfrei wahr!",
      pin: { x: 556, y: 266 },
      labelPos: { x: 580, y: 256 }
    }
  ],

  comparisons: [
    {
      title: "Stäbchen vs. Zapfen (Lichtsinneszellen in der Netzhaut)",
      headers: ["Merkmal", "Stäbchen (~120 Millionen)", "Zapfen (~6 Millionen)"],
      rows: [
        ["Lichtempfindlichkeit", "Sehr hoch – ermöglichen Dämmerungs- und Nachtsehen", "Geringer – benötigen helles Tageslicht"],
        ["Farbwahrnehmung", "Nur Hell-Dunkel / Graustufen (keine Farben)", "Farbsehen (Rot-, Grün- und Blau-Zapfen)"],
        ["Sehschärfe", "Geringere Schärfe (erkennen Bewegungen gut)", "Sehr hohe Sehschärfe für feine Details"],
        ["Verteilung auf der Netzhaut", "Vor allem in den äußeren Bereichen (Rand)", "Dicht gedrängt im Zentrum (Gelber Fleck)"]
      ]
    },
    {
      title: "Nahakkommodation vs. Fernakkommodation (Scharfstellen)",
      headers: ["Struktur", "Nahsehen (Nahakkommodation)", "Fernsehen (Fernakkommodation)"],
      rows: [
        ["Ziliarmuskel", "Angespannt (zieht sich ringförmig zusammen)", "Entspannt (Ring weitet sich)"],
        ["Linsenbänder (Zonulafasern)", "Erschlafft / locker", "Gespannt / straff gezogen"],
        ["Form der Augenlinse", "Dick, kugelig, stark gekrümmt", "Flach, dünn, schwach gekrümmt"],
        ["Lichtbrechung", "Stark (bündelt auseinanderlaufende Strahlen)", "Geringer (parallele Strahlen brauchen weniger Brechung)"]
      ]
    },
    {
      title: "Kurzsichtigkeit vs. Weitsichtigkeit (Fehlsichtigkeiten)",
      headers: ["Merkmal", "Kurzsichtigkeit (Myopie)", "Weitsichtigkeit (Hyperopie)"],
      rows: [
        ["Was erscheint unscharf?", "Ferne Gegenstände (Tafel, Straßenschilder)", "Nahe Gegenstände (Buch, Smartphone)"],
        ["Ursache im Auge", "Augapfel zu lang (oder Brechkraft der Linse zu stark)", "Augapfel zu kurz (oder Brechkraft der Linse zu schwach)"],
        ["Lage des Brennpunkts", "Vor der Netzhaut", "Hinter der Netzhaut"],
        ["Korrektur (Brille)", "Zerstreuungslinse (Konkavlinse) – streut Strahlen leicht", "Sammellinse (Konvexlinse) – bündelt Strahlen stärker"]
      ]
    }
  ],

  quiz: [
    {
      id: 1,
      topic: "Anatomie",
      question: "Welche durchsichtige Struktur an der Vorderseite des Auges übernimmt rund 70 % der Lichtbrechung, noch bevor das Licht die Pupille erreicht?",
      options: ["Lederhaut (Sclera)", "Hornhaut (Cornea)", "Netzhaut (Retina)", "Aderhaut (Choroidea)"],
      correct: 1,
      explanation: "Die gewölbte, durchsichtige Hornhaut bricht die einfallenden Lichtstrahlen beim Übergang von Luft ins Auge am stärksten. Die Augenlinse übernimmt anschließend die Feinjustierung."
    },
    {
      id: 2,
      topic: "Pupillenreflex",
      question: "Du kommst aus einem dunklen Kinosaal heraus in die grelle Mittagssonne. Wie reagieren Regenbogenhaut (Iris) und Pupille?",
      options: [
        "Die Radialmuskeln der Iris ziehen sich zusammen und die Pupille weitet sich",
        "Der Ringmuskel der Iris zieht sich zusammen und die Pupille verengt sich zum Schutz der Netzhaut",
        "Die Hornhaut färbt sich dunkel, um UV-Licht abzublocken",
        "Die Augenlinse wird flacher, damit weniger Licht eintritt"
      ],
      correct: 1,
      explanation: "Beim Pupillenreflex (Adaptation) verengt der Ringmuskel der Iris bei starker Helligkeit die Pupille, damit die lichtempfindliche Netzhaut nicht geblendet oder geschädigt wird."
    },
    {
      id: 3,
      topic: "Sinneszellen",
      question: "Warum sagt man „Nachts sind alle Katzen grau“ – also warum erkennen wir im schwachen Mondlicht kaum Farben?",
      options: [
        "Der Blinde Fleck vergrößert sich bei Dunkelheit",
        "Im Dämmerlicht arbeiten vor allem die lichtempfindlichen Stäbchen, die nur Hell-Dunkel-Kontraste und keine Farben wahrnehmen",
        "Bei Nacht reflektieren Gegenstände keine Lichtwellen mehr",
        "Der Glaskörper filtert im Dunkeln alle Farbwellenlängen heraus"
      ],
      correct: 1,
      explanation: "Zapfen sind für das Farbsehen zuständig, benötigen aber helles Licht. Im Dämmerlicht übernehmen die viel empfindlicheren Stäbchen – sie liefern nur Graustufen."
    },
    {
      id: 4,
      topic: "Akkommodation",
      question: "Du schaust zuerst aus dem Fenster auf ferne Berge und blickst dann auf dein Biologiebuch in 25 cm Entfernung. Was geschieht bei dieser Nahakkommodation?",
      options: [
        "Der Ziliarmuskel entspannt sich, die Linsenbänder spannen sich und die Linse wird flach",
        "Der Ziliarmuskel spannt sich an, die Linsenbänder erschlaffen und die elastische Linse wölbt sich kugelig",
        "Der gesamte Augapfel dehnt sich nach hinten aus",
        "Die Hornhaut schiebt sich wie ein Zoom-Objektiv nach vorn"
      ],
      correct: 1,
      explanation: "Um auseinanderlaufende (divergierende) Strahlen eines nahen Gegenstands auf der Netzhaut zu bündeln, spannt sich der Ziliarmuskel an. Die Linsenbänder werden locker und die elastische Augenlinse nimmt ihre kugelige Form an."
    },
    {
      id: 5,
      topic: "Netzhaut & Gehirn",
      question: "Wie ist das reelle Bild auf der Netzhaut im Vergleich zum tatsächlichen Gegenstand ausgerichtet?",
      options: [
        "Aufrecht und vergrößert",
        "Umgekehrt (auf dem Kopf stehend) und verkleinert",
        "Aufrecht und in Originalgröße",
        "Um 90 Grad zur Seite gedreht"
      ],
      correct: 1,
      explanation: "Da sich die Lichtstrahlen von oben und unten im Auge kreuzen, entsteht auf der Netzhaut ein verkleinertes, umgekehrtes (und seitenverkehrtes) Bild. Erst das Gehirn dreht es richtig herum!"
    },
    {
      id: 6,
      topic: "Anatomie",
      question: "Welche winzige Region in der Mitte der Netzhaut ist extrem dicht mit Zapfen besetzt und bildet die Stelle des schärfsten Sehens?",
      options: ["Blinder Fleck", "Aderhaut", "Gelber Fleck (Fovea centralis)", "Lederhaut"],
      correct: 2,
      explanation: "Im Gelben Fleck (Fovea centralis) liegen fast ausschließlich Zapfen sehr dicht beieinander – ideal zum scharfen Lesen und Farbsehen."
    },
    {
      id: 7,
      topic: "Netzhaut & Gehirn",
      question: "Warum besitzt jedes menschliche Auge einen „Blinden Fleck“?",
      options: [
        "Weil die Pupille das Zentrum der Netzhaut verdeckt",
        "Weil an dieser Stelle die Fasern des Sehnervs das Auge verlassen und dort keine Stäbchen oder Zapfen sitzen",
        "Weil die Aderhaut dort besonders dick pigmentiert ist",
        "Er tritt nur bei Menschen mit Fehlsichtigkeit auf"
      ],
      correct: 1,
      explanation: "Am Blinden Fleck bündeln sich alle Nervenfasern der Netzhaut zum Sehnerv und treten aus dem Augapfel aus. Ohne Lichtsinneszellen kann dort kein Lichtreiz registriert werden."
    },
    {
      id: 8,
      topic: "Fehlsichtigkeiten",
      question: "Mia kann ihr Buch aus der Nähe scharf lesen, aber die Tafel im Klassenzimmer sieht verschwommen aus. Ihr Augapfel ist etwas zu lang. Welche Fehlsichtigkeit hat sie und welche Brille hilft?",
      options: [
        "Weitsichtigkeit (Hyperopie), korrigiert mit einer Zerstreuungslinse",
        "Kurzsichtigkeit (Myopie), korrigiert mit einer Zerstreuungslinse (Konkavlinse)",
        "Kurzsichtigkeit (Myopie), korrigiert mit einer Sammellinse (Konvexlinse)",
        "Rot-Grün-Schwäche, korrigiert mit einer getönten Brille"
      ],
      correct: 1,
      explanation: "Bei Kurzsichtigkeit (Myopie) treffen sich ferne Lichtstrahlen bereits VOR der Netzhaut. Eine Zerstreuungslinse (Konkavlinse) spreizt die Strahlen leicht, sodass der Brennpunkt genau auf die Netzhaut wandert."
    },
    {
      id: 9,
      topic: "Fehlsichtigkeiten",
      question: "Wo liegt bei Weitsichtigkeit (Hyperopie) der Brennpunkt von Lichtstrahlen eines nahen Gegenstands (ohne Brille)?",
      options: [
        "Vor der Hornhaut",
        "Im Glaskörper, vor der Netzhaut",
        "Hinter der Netzhaut",
        "Genau im Gelben Fleck"
      ],
      correct: 2,
      explanation: "Bei einem zu kurzen Augapfel (oder zu schwacher Linse) sind die Strahlen noch nicht vollständig gebündelt, wenn sie die Netzhaut erreichen – der Brennpunkt läge HINTER der Netzhaut. Eine Sammellinse (Konvexlinse) gleicht das aus."
    },
    {
      id: 10,
      topic: "Anatomie",
      question: "Welche wichtige optische Aufgabe erfüllen die dunklen Pigmente in der Aderhaut (Choroidea)?",
      options: [
        "Sie bestimmen die sichtbare Augenfarbe eines Menschen",
        "Sie schlucken Streulicht im Augeninneren, damit keine störenden Reflexionen das Bild unscharf machen",
        "Sie spiegeln das Licht zurück durch die Pupille nach außen",
        "Sie befestigen die Hornhaut am Augapfel"
      ],
      correct: 1,
      explanation: "Genau wie das mattschwarze Innere eines Fotoapparats absorbiert die dunkel pigmentierte Aderhaut überschüssiges Streulicht und sorgt für ein kontrastreiches Bild."
    },
    {
      id: 11,
      topic: "Anatomie",
      question: "Welche Aussage beschreibt die Pupille biologisch korrekt?",
      options: [
        "Sie ist ein schwarzer Muskel, der über der Linse liegt",
        "Sie ist eine verstellbare Öffnung (Sehloch) in der Mitte der Regenbogenhaut",
        "Sie ist die gelartige Flüssigkeit im Inneren des Augapfels",
        "Sie ist der Nerv, der die Signale ans Gehirn weiterleitet"
      ],
      correct: 1,
      explanation: "Die Pupille ist kein fester Körper, sondern ein Loch in der Iris. Sie wirkt tiefschwarz, weil fast das gesamte eintretende Licht im Augeninneren geschluckt wird."
    },
    {
      id: 12,
      topic: "Netzhaut & Gehirn",
      question: "Was ist die Hauptaufgabe des Sehnervs (Nervus opticus)?",
      options: [
        "Die Lichtstrahlen auf den Gelben Fleck zu brechen",
        "Die Krümmung der Augenlinse zu verändern",
        "Die elektrischen Nervenimpulse von der Netzhaut zum Sehzentrum im Gehirn zu leiten",
        "Tränenflüssigkeit zur Befeuchtung der Hornhaut zu bilden"
      ],
      correct: 2,
      explanation: "Die Lichtsinneszellen (Stäbchen und Zapfen) wandeln Licht in elektrische Signale um, und der Sehnerv leitet diese Impulse blitzschnell ans Gehirn, wo das eigentliche Sehen stattfindet."
    }
  ]
};
