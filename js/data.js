/* ==========================================================================
   SehLabor — Biologie Klasse 8: Datensatz „Das menschliche Auge“
   Alle Lehrplaninhalte, deutschen Fachbegriffe, Vergleiche und Prüfungsfragen.
   ========================================================================== */
window.OpticLab = window.OpticLab || {};

window.OpticLab.getActiveUserKey = function () {
  if (window.OpticLab.Lobby && window.OpticLab.Lobby.getCurrentStudent) {
    const stu = window.OpticLab.Lobby.getCurrentStudent();
    if (stu && stu.loggedIn && stu.studentId) {
      return String(stu.studentId);
    }
  }
  try {
    const raw = localStorage.getItem("sehlabor_klasse8_session_v1");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.loggedIn && parsed.studentId) {
        return String(parsed.studentId);
      }
    }
  } catch (e) {
    // Speicherzugriff nicht verfügbar
  }
  return "guest";
};

window.OpticLab.DATA = {
  parts: [
    {
      id: "cornea",
      name: "Hornhaut",
      latin: "Cornea",
      category: "optics",
      categoryLabel: "Lichtbrechende Medien",
      shortRole: "Glasklare Schutzhülle mit der stärksten Brechkraft",
      description:
        "Die Hornhaut ist das durchsichtige, uhrglasförmig gewölbte Fenster an der Vorderseite des Augapfels. Da sie stark gekrümmt und optisch dichter als Luft ist, bewirkt sie rund 70 % der gesamten Lichtbrechung des Auges – noch bevor die Lichtstrahlen auf die Augenlinse treffen.",
      analogy: "Entspricht der gewölbten Frontlinse bzw. dem Schutzglas eines Fotoapparats.",
      funFact:
        "Die Hornhaut besitzt keinerlei Blutgefäße, damit sie vollkommen durchsichtig bleibt – sie wird außen über die Tränenflüssigkeit und innen über das Kammerwasser ernährt!"
    },
    {
      id: "aqueous-humor",
      name: "Kammerwasser",
      latin: "Humor aquosus",
      category: "optics",
      categoryLabel: "Lichtbrechende Medien",
      shortRole: "Klare Nährflüssigkeit in den Augenkammern",
      description:
        "Eine glasklare, wässrige Flüssigkeit in der vorderen und hinteren Augenkammer (zwischen Hornhaut, Regenbogenhaut und Augenlinse). Es versorgt die gefäßfreie Hornhaut und Augenlinse mit Sauerstoff und Nährstoffen und erhält den Augeninnendruck.",
      analogy: "Entspricht einer klaren Füllflüssigkeit, die die vordere Kuppel stabil in Form hält.",
      funFact:
        "Das Kammerwasser wird im Ziliarkörper ständig neu gebildet und etwa alle 90 bis 100 Minuten vollständig ausgetauscht."
    },
    {
      id: "iris",
      name: "Regenbogenhaut",
      latin: "Iris",
      category: "optics",
      categoryLabel: "Lichtbrechende Medien",
      shortRole: "Farbige Muskelschicht zur Regelung des Lichteinfalls",
      description:
        "Die farbige, ringförmige Muskelschicht vor der Augenlinse, die deinem Auge seine Augenfarbe verleiht. Durch das Zusammenspiel von Ringmuskel und Radialmuskeln verengt oder erweitert sie unwillkürlich das Sehloch (Pupillenreflex bzw. Hell-Dunkel-Adaptation).",
      analogy: "Entspricht der verstellbaren Blende im Objektiv eines Fotoapparats.",
      funFact:
        "Die feine Struktur der Regenbogenhaut ist bei jedem Menschen einmalig – selbst eineiige Zwillinge unterscheiden sich darin!"
    },
    {
      id: "pupil",
      name: "Pupille (Sehloch)",
      latin: "Pupilla",
      category: "optics",
      categoryLabel: "Lichtbrechende Medien",
      shortRole: "Verstellbare Eintrittsöffnung für das Licht",
      description:
        "Die kreisrunde Öffnung in der Mitte der Regenbogenhaut. Die Pupille ist kein schwarzes Bauteil, sondern ein echtes Sehloch! Sie erscheint nur deshalb tiefschwarz, weil das einfallende Licht im dunklen Augeninneren von der Pigmentschicht verschluckt wird.",
      analogy: "Entspricht der Blendenöffnung eines Fotoapparats.",
      funFact:
        "Bei hellem Sonnenschein verengt sich die Pupille auf rund 2 mm, bei Dunkelheit erweitert sie sich auf bis zu 8 mm – dadurch gelangt bis zu 16-mal mehr Licht auf die Netzhaut!"
    },
    {
      id: "lens",
      name: "Augenlinse",
      latin: "Lens crystallina",
      category: "optics",
      categoryLabel: "Lichtbrechende Medien",
      shortRole: "Verformbare Sammellinse zur Naheinstellung und Ferneinstellung",
      description:
        "Ein durchsichtiger, elastischer, beidseitig nach außen gewölbter Körper (bikonvexe Sammellinse) hinter der Pupille. Sie verändert ihre Wölbung, um nahe wie entfernte Gegenstände scharf auf der Netzhaut abzubilden – diesen Vorgang nennt man Akkommodation.",
      analogy: "Entspricht der verstellbaren Sammellinse zur Scharfstellung im Fotoapparat.",
      funFact:
        "Im Laufe des Lebens verliert die Augenlinse langsam an Elastizität – deshalb benötigen viele Erwachsene ab etwa 45 Jahren eine Lesebrille (Altersweitsichtigkeit)."
    },
    {
      id: "ciliary-body",
      name: "Ziliarmuskel & Linsenbänder",
      latin: "Ziliarkörper & Zonulafasern",
      category: "optics",
      categoryLabel: "Lichtbrechende Medien",
      shortRole: "Ringmuskel und Haltefasern zur Verformung der Augenlinse",
      description:
        "Der ringförmige Ziliarmuskel ist über feine Linsenbänder (Zonulafasern) mit dem Rand der Augenlinse verbunden. Beim Nahsehen zieht sich der Ziliarmuskel zusammen, die Linsenbänder erschlaffen und die elastische Linse kugelt sich ab. Beim Fernsehen erschlafft der Ziliarmuskel und die gespannten Linsenbänder ziehen die Linse flach.",
      analogy: "Entspricht dem Einstellmechanismus zur Scharfstellung am Objektiv.",
      funFact:
        "Langes Lesen im Heft oder auf einem Bildschirm hält den Ziliarmuskel dauerhaft angespannt – ein kurzer Blick aus dem Fenster in die Ferne entspannt ihn sofort!"
    },
    {
      id: "vitreous-humor",
      name: "Glaskörper",
      latin: "Corpus vitreum",
      category: "coats",
      categoryLabel: "Augenhäute & Glaskörper",
      shortRole: "Durchsichtige Gallertmasse zur Formgebung des Augapfels",
      description:
        "Eine glasklare, geleeartige Masse (aus rund 98 % Wasser und einem feinen Netz aus Bindegewebsfasern), die den großen hinteren Augeninnenraum ausfüllt. Der Glaskörper erhält die Kugelform des Augapfels und legt die empfindliche Netzhaut glatt an die Aderhaut an.",
      analogy: "Entspricht dem dunklen, formstabilen Innenraum zwischen Objektiv und Bildsensor.",
      funFact:
        "Winzige Faserverdichtungen im Glaskörper werfen manchmal zarte Schatten auf die Netzhaut, die man beim Blick in den hellen Himmel als kleine „fliegende Mücken“ wahrnimmt."
    },
    {
      id: "sclera",
      name: "Lederhaut",
      latin: "Sclera",
      category: "coats",
      categoryLabel: "Augenhäute & Glaskörper",
      shortRole: "Feste, weiße äußere Schutzhaut des Augapfels",
      description:
        "Die zähe, widerstandsfähige weiße Außenhaut, die den Augapfel schützend umschließt und vorn in die durchsichtige Hornhaut übergeht. An der Lederhaut setzen außen sechs Augenmuskeln an, mit denen wir den Blick in alle Richtungen wenden können.",
      analogy: "Entspricht dem stabilen, schützenden Außengehäuse eines Fotoapparats.",
      funFact:
        "Beim Menschen ist viel mehr weiße Lederhaut sichtbar als bei Menschenaffen – das erleichtert uns die wortlose Verständigung über Blickrichtungen!"
    },
    {
      id: "choroid",
      name: "Aderhaut",
      latin: "Choroidea",
      category: "coats",
      categoryLabel: "Augenhäute & Glaskörper",
      shortRole: "Blutgefäßreiche und dunkel pigmentierte Mittelschicht",
      description:
        "Die mittlere Augenhaut zwischen Lederhaut und Netzhaut. Ihr dichtes Netz aus feinen Blutgefäßen versorgt die Netzhaut mit Sauerstoff und Nährstoffen. Gleichzeitig enthält die angrenzende Pigmentschicht dunklen Farbstoff (Melanin), der störendes Streulicht verschluckt.",
      analogy: "Entspricht der mattschwarzen Innenauskleidung eines Fotoapparats gegen Reflexionen.",
      funFact:
        "Rote Augen auf Blitzlichtaufnahmen entstehen, wenn das helle Blitzlicht durch die geweitete Pupille direkt von den roten Blutgefäßen der Aderhaut zurückgestrahlt wird!"
    },
    {
      id: "retina",
      name: "Netzhaut",
      latin: "Retina",
      category: "neural",
      categoryLabel: "Netzhaut & Reizleitung",
      shortRole: "Lichtempfindliche Innenschicht mit Stäbchen und Zapfen",
      description:
        "Die innerste Augenhaut kleidet den hinteren Teil des Augapfels aus. Sie beherbergt zwei Arten von Lichtsinneszellen (Fotorezeptoren): rund 120 Millionen Stäbchen für das Hell-Dunkel-Sehen bei Dämmerung sowie rund 6 Millionen Zapfen für das Farbsehen (Rot, Grün, Blau) bei Tageslicht. Sie wandeln Lichtreize in elektrische Erregungen um.",
      analogy: "Entspricht dem lichtempfindlichen Bildsensor bzw. Film im Fotoapparat.",
      funFact:
        "Durch die Lichtbrechung in Hornhaut und Sammellinse entsteht auf der Netzhaut stets ein verkleinertes, seitenverkehrtes und auf dem Kopf stehendes Bild!"
    },
    {
      id: "fovea",
      name: "Gelber Fleck",
      latin: "Fovea centralis (Sehgrube)",
      category: "neural",
      categoryLabel: "Netzhaut & Reizleitung",
      shortRole: "Ort des schärfsten Sehens im Zentrum der Netzhaut",
      description:
        "Eine kleine Einsenkung (Sehgrube) genau gegenüber der Pupille auf der optischen Achse. Hier sitzen ausschließlich Zapfen in höchster Dichte beieinander, während Stäbchen fehlen. Wenn du ein Wort fixierst, lenkst du sein Abbild genau auf den Gelben Fleck.",
      analogy: "Entspricht dem hochauflösenden Messfeld in der Mitte eines Bildsensors.",
      funFact:
        "Obwohl der Gelbe Fleck nur rund 1,5 mm Durchmesser hat, ist fast die Hälfte der gesamten Sehrinde im Gehirn allein für die Auswertung seiner Signale zuständig!"
    },
    {
      id: "blind-spot",
      name: "Blinder Fleck",
      latin: "Sehnervenpapille",
      category: "neural",
      categoryLabel: "Netzhaut & Reizleitung",
      shortRole: "Austrittsstelle des Sehnervs ohne Lichtsinneszellen",
      description:
        "Die Stelle der Netzhaut, an der sämtliche ableitenden Nervenfasern zusammentreffen und den Augapfel als Sehnerv verlassen. Da dort weder Stäbchen noch Zapfen vorhanden sind, ist die Netzhaut an diesem Punkt vollkommen lichtunempfindlich.",
      analogy: "Entspricht der Kabeldurchführung auf der Rückseite eines Bildsensors.",
      funFact:
        "Du bemerkst im Alltag keine Lücke im Gesichtsfeld, weil das zweite Auge den Bereich abdeckt und dein Gehirn fehlende Bildteile unbemerkt aus der Umgebung ergänzt!"
    },
    {
      id: "optic-nerve",
      name: "Sehnerv",
      latin: "Nervus opticus",
      category: "neural",
      categoryLabel: "Netzhaut & Reizleitung",
      shortRole: "Nervenstrang zur Weiterleitung der Erregung ans Gehirn",
      description:
        "Ein Strang aus über einer Million Nervenfasern, der die elektrischen Impulse von den Sinneszellen der Netzhaut zum Sehzentrum in der Großhirnrinde (Hinterhauptslappen) leitet. Erst durch die Verarbeitung im Gehirn sehen wir ein aufrechtes, scharfes und räumliches Bild.",
      analogy: "Entspricht der Datenleitung vom Bildsensor zum Bildprozessor.",
      funFact:
        "Die elektrischen Signale werden mit Geschwindigkeiten von bis zu 100 Metern pro Sekunde an das Sehzentrum im Gehirn weitergeleitet!"
    }
  ],

  comparisons: [
    {
      title: "Stäbchen und Zapfen im Vergleich (Lichtsinneszellen der Netzhaut)",
      headers: ["Merkmal", "Stäbchen (ca. 120 Millionen)", "Zapfen (ca. 6 Millionen)"],
      rows: [
        ["Lichtempfindlichkeit", "Sehr hoch – zuständig für Dämmerungs- und Nachtsehen", "Geringer – benötigen helles Tageslicht"],
        ["Farbwahrnehmung", "Kein Farbsehen (nur Hell-Dunkel-Abstufungen / Grautöne)", "Farbsehen durch drei Zapfentypen (Rot, Grün, Blau)"],
        ["Sehschärfe", "Geringere Auflösung (nehmen Bewegungen im Augenwinkel gut wahr)", "Sehr hohe Sehschärfe für feinste Einzelheiten"],
        ["Vorkommen auf der Netzhaut", "Überwiegend in den Randbereichen der Netzhaut", "Besonders dicht gedrängt im Gelben Fleck (Sehgrube)"]
      ]
    },
    {
      title: "Nahakkommodation und Fernakkommodation (Entfernungsanpassung)",
      headers: ["Bauteil / Vorgang", "Nahsehen (Nahakkommodation)", "Fernsehen (Fernakkommodation)"],
      rows: [
        ["Ziliarmuskel", "Angespannt (zieht sich ringförmig zusammen)", "Entspannt (Muskelring ist weit)"],
        ["Linsenbänder (Zonulafasern)", "Erschlafft (locker)", "Gespannt (straff gezogen)"],
        ["Form der Augenlinse", "Stark gewölbt, dick und kugelig", "Schwach gewölbt, dünn und abgeflacht"],
        ["Brechkraft der Linse", "Hoch (bündelt stark auseinanderlaufende Lichtstrahlen)", "Niedrig (nahezu parallele Strahlen müssen weniger gebrochen werden)"]
      ]
    },
    {
      title: "Kurzsichtigkeit und Weitsichtigkeit (Fehlsichtigkeiten)",
      headers: ["Merkmal", "Kurzsichtigkeit (Myopie)", "Weitsichtigkeit (Hyperopie)"],
      rows: [
        ["Was wird unscharf gesehen?", "Entfernte Gegenstände (z. B. Wandtafel, Straßenschilder)", "Nahe Gegenstände (z. B. Buchseite, Heft)"],
        ["Häufigste Ursache", "Augapfel zu lang gebaut (oder Brechkraft zu stark)", "Augapfel zu kurz gebaut (oder Brechkraft zu schwach)"],
        ["Lage des Brennpunkts (ohne Brille)", "Vor der Netzhaut (im Glaskörper)", "Hinter der Netzhaut"],
        ["Korrektur durch Sehhilfe", "Zerstreuungslinse (Konkavlinse) – verringert die Gesamtbrechkraft", "Sammellinse (Konvexlinse) – erhöht die Gesamtbrechkraft"]
      ]
    }
  ],

  quiz: [
    {
      id: 1,
      topic: "Bau des Auges",
      question: "Welcher durchsichtige Bestandteil an der Vorderseite des Auges bewirkt bereits rund 70 % der gesamten Lichtbrechung?",
      options: ["Lederhaut", "Hornhaut", "Netzhaut", "Aderhaut"],
      correct: 1,
      explanation: "Beim Übergang des Lichts aus der Luft in die stark gewölbte, durchsichtige Hornhaut werden die Lichtstrahlen am stärksten gebrochen. Die Augenlinse übernimmt danach die feine Scharfstellung."
    },
    {
      id: 2,
      topic: "Pupillenreflex",
      question: "Du trittst aus einem abgedunkelten Raum direkt ins helle Sonnenlicht. Wie reagieren Regenbogenhaut und Pupille bei dieser Hell-Adaptation?",
      options: [
        "Die Radialmuskeln der Regenbogenhaut ziehen sich zusammen und die Pupille erweitert sich",
        "Der Ringmuskel der Regenbogenhaut zieht sich zusammen und die Pupille verengt sich zum Schutz der Netzhaut",
        "Die Hornhaut trübt sich kurzzeitig ein, um überschüssiges Licht abzufangen",
        "Die Augenlinse flacht sich ab, damit weniger Licht ins Auge gelangt"
      ],
      correct: 1,
      explanation: "Beim unwillkürlichen Pupillenreflex zieht sich bei starker Helligkeit der Ringmuskel der Regenbogenhaut zusammen: Die Pupille wird eng, um die empfindlichen Lichtsinneszellen der Netzhaut vor Blendung zu schützen."
    },
    {
      id: 3,
      topic: "Lichtsinneszellen",
      question: "Warum gilt das Sprichwort „Nachts sind alle Katzen grau“ – weshalb können wir in der Dämmerung kaum Farben unterscheiden?",
      options: [
        "Weil sich der Blinde Fleck bei Dunkelheit über die Netzhaut ausbreitet",
        "Weil bei schwachem Licht fast nur die lichtempfindlichen Stäbchen arbeiten, die lediglich Hell-Dunkel-Unterschiede wahrnehmen",
        "Weil Gegenstände in der Dunkelheit überhaupt kein Licht mehr zurückwerfen",
        "Weil der Glaskörper bei schwachem Licht farbiges Licht herausfiltert"
      ],
      correct: 1,
      explanation: "Die Zapfen ermöglichen das Farbsehen, benötigen dafür aber viel Licht. Bei Dämmerung reichen die Lichtreize nur noch für die sehr empfindlichen Stäbchen aus – diese liefern jedoch nur Graustufen."
    },
    {
      id: 4,
      topic: "Akkommodation",
      question: "Du blickst zuerst in die Ferne aus dem Klassenfenster und schaust danach auf dein Heft in 25 cm Entfernung. Was geschieht bei dieser Nahakkommodation im Auge?",
      options: [
        "Der Ziliarmuskel erschlafft, die Linsenbänder spannen sich und die Augenlinse flacht ab",
        "Der Ziliarmuskel zieht sich zusammen, die Linsenbänder erschlaffen und die elastische Augenlinse wölbt sich kugelig",
        "Der gesamte Augapfel verlängert sich durch äußere Augenmuskeln nach hinten",
        "Die Hornhaut verschiebt sich nach vorn, um den Abstand zu vergrößern"
      ],
      correct: 1,
      explanation: "Für nahe Gegenstände wird eine hohe Brechkraft benötigt: Der ringförmige Ziliarmuskel spannt sich an, dadurch lassen die Linsenbänder locker und die eigenelastische Augenlinse rundet sich stark ab."
    },
    {
      id: 5,
      topic: "Netzhaut & Gehirn",
      question: "Welche Eigenschaften hat das Bild eines Gegenstands, das auf der Netzhaut entworfen wird?",
      options: [
        "Aufrecht, seitenrichtig und vergrößert",
        "Umgekehrt (auf dem Kopf stehend), seitenverkehrt und verkleinert",
        "Aufrecht und exakt in Originalgröße",
        "Nur aus schwarzen Umrisslinien bestehend"
      ],
      correct: 1,
      explanation: "Nach den Gesetzen der Optik erzeugt das Sammellinsensystem aus Hornhaut und Augenlinse auf der Netzhaut ein verkleinertes, seitenverkehrtes und auf dem Kopf stehendes (reelles) Bild. Erst das Sehzentrum im Gehirn verrechnet es zu einem aufrechten Eindruck!"
    },
    {
      id: 6,
      topic: "Bau des Auges",
      question: "Wie heißt die Stelle des schärfsten Sehens in der Mitte der Netzhaut, an der die Zapfen besonders dicht stehen?",
      options: ["Blinder Fleck", "Aderhaut", "Gelber Fleck (Sehgrube)", "Kammerwasser"],
      correct: 2,
      explanation: "Im Gelben Fleck (mit der Sehgrube, Fachbegriff: Fovea centralis) stehen ausschließlich Zapfen dicht an dicht – dadurch erreicht das Auge dort seine höchste Sehschärfe."
    },
    {
      id: 7,
      topic: "Netzhaut & Gehirn",
      question: "Weshalb befindet sich in jedem gesunden menschlichen Auge ein sogenannter „Blinder Fleck“?",
      options: [
        "Weil die Regenbogenhaut einen Schatten auf den Rand der Netzhaut wirft",
        "Weil dort die Nervenfasern gebündelt als Sehnerv aus dem Augapfel austreten und an dieser Stelle Lichtsinneszellen fehlen",
        "Weil die Lederhaut dort das einfallende Licht verschluckt",
        "Weil dort nur abgenutzte Stäbchen gesammelt werden"
      ],
      correct: 1,
      explanation: "An der Austrittsstelle des Sehnervs durchbrechen die gebündelten Nervenfasern die Netzhaut nach hinten. Da dort weder Stäbchen noch Zapfen liegen, können eintreffende Lichtstrahlen an diesem Punkt keine Erregung auslösen."
    },
    {
      id: 8,
      topic: "Fehlsichtigkeiten",
      question: "Lukas kann im Biologiebuch mühelos lesen, erkennt aber die Schrift an der Wandtafel nur verschwommen. Sein Augapfel ist zu lang gebaut. Welche Fehlsichtigkeit liegt vor und welche Sehhilfe korrigiert sie?",
      options: [
        "Weitsichtigkeit, korrigiert durch eine Zerstreuungslinse",
        "Kurzsichtigkeit, korrigiert durch eine Zerstreuungslinse (Konkavlinse)",
        "Kurzsichtigkeit, korrigiert durch eine Sammellinse (Konvexlinse)",
        "Rot-Grün-Sehschwäche, korrigiert durch eine Sammellinse"
      ],
      correct: 1,
      explanation: "Bei Kurzsichtigkeit (Myopie) vereinigen sich parallel einfallende Strahlen ferner Gegenstände schon VOR der Netzhaut. Eine Zerstreuungslinse (Konkavlinse) streut das Licht vorab leicht, sodass der Brennpunkt wieder genau auf der Netzhaut liegt."
    },
    {
      id: 9,
      topic: "Fehlsichtigkeiten",
      question: "Wo würden sich bei einer weitsichtigen Person (ohne Brille) die Lichtstrahlen eines nahen Gegenstands erst schneiden?",
      options: [
        "Bereits vor der Hornhaut",
        "Mitten im Glaskörper vor der Netzhaut",
        "Erst hinter der Netzhaut",
        "Genau in der Pupille"
      ],
      correct: 2,
      explanation: "Bei Weitsichtigkeit (Hyperopie) ist der Augapfel im Verhältnis zur Brechkraft zu kurz: Strahlen aus der Nähe sind beim Auftreffen auf die Netzhaut noch nicht vollständig gebündelt – ihr Brennpunkt läge dahinter. Eine Sammellinse (Konvexlinse) schafft Abhilfe."
    },
    {
      id: 10,
      topic: "Bau des Auges",
      question: "Welche optische Bedeutung hat die dunkle Pigmentschicht im Bereich der Aderhaut?",
      options: [
        "Sie legt fest, ob ein Mensch blaue, grüne oder braune Augen hat",
        "Sie verschluckt einfallendes Streulicht im Augeninneren und verhindert störende Innenreflexionen",
        "Sie spiegelt das Licht mehrfach durch den Glaskörper zurück",
        "Sie ernährt die äußeren Augenmuskeln"
      ],
      correct: 1,
      explanation: "Wie die mattschwarze Auskleidung eines Fotoapparats verhindert die dunkle Pigmentschicht, dass Lichtstrahlen im Augeninneren hin- und hergeworfen werden und das Netzhautbild überstrahlen."
    },
    {
      id: 11,
      topic: "Bau des Auges",
      question: "Welche Beschreibung trifft auf die Pupille zu?",
      options: [
        "Sie ist eine schwarz gefärbte Knorpelscheibe vor der Linse",
        "Sie ist eine veränderbare Öffnung (Sehloch) in der Mitte der Regenbogenhaut",
        "Sie ist die durchsichtige Gallertmasse hinter der Linse",
        "Sie ist die Schutzschicht auf der Außenseite des Augapfels"
      ],
      correct: 1,
      explanation: "Die Pupille ist kein Gewebe, sondern eine Öffnung in der Regenbogenhaut, durch die das Licht in das dunkle Augeninnere gelangt."
    },
    {
      id: 12,
      topic: "Netzhaut & Gehirn",
      question: "Welche Aufgabe übernimmt der Sehnerv beim Sehvorgang?",
      options: [
        "Er bricht die einfallenden Lichtstrahlen auf die Sehgrube",
        "Er spannt und entspannt die Augenlinse beim Lesen",
        "Er leitet die elektrischen Erregungen von der Netzhaut an das Sehzentrum im Gehirn weiter",
        "Er reguliert den Augeninnendruck über das Kammerwasser"
      ],
      correct: 2,
      explanation: "In der Netzhaut wird Licht in elektrische Nervenimpulse übersetzt. Der Sehnerv leitet diese Erregungen in die Sehrinde des Gehirns weiter, wo unsere bewusste Wahrnehmung entsteht."
    }
  ]
};
