import { metric } from '@vercel/functions';

const VERSES = [
  // Schöpfung & Sinne des Menschen
  {
    id: 'ps139_14',
    tag: 'Wunderbar geschaffen',
    quote: 'Ich danke dir dafür, dass ich wunderbar gemacht bin; wunderbar sind deine Werke; das erkennt meine Seele.',
    ref: 'Psalm 139,14',
    themes: ['creation', 'eye', 'wisdom'],
  },
  {
    id: 'spr20_12',
    tag: 'Auge & Ohr',
    quote: 'Ein hörendes Ohr und ein sehendes Auge, die macht beide der HERR.',
    ref: 'Sprüche 20,12',
    themes: ['creation', 'eye', 'hearing'],
  },
  {
    id: 'ps94_9',
    tag: 'Staunen über die Sinne',
    quote: 'Der das Ohr gepflanzt hat, sollte der nicht hören? Der das Auge gemacht hat, sollte der nicht sehen?',
    ref: 'Psalm 94,9',
    themes: ['creation', 'eye', 'hearing'],
  },
  {
    id: 'gen1_31',
    tag: 'Gute Schöpfung',
    quote: 'Und Gott sah an alles, was er gemacht hatte, und siehe, es war sehr gut.',
    ref: '1. Mose 1,31',
    themes: ['creation', 'joy'],
  },
  {
    id: 'ps8_6',
    tag: 'Würde des Menschen',
    quote: 'Du hast ihn wenig niedriger gemacht als Gott, mit Ehre und Herrlichkeit hast du ihn gekrönt.',
    ref: 'Psalm 8,6',
    themes: ['creation', 'wisdom'],
  },
  {
    id: 'hiob10_12',
    tag: 'Geschenk des Lebens',
    quote: 'Leben und Wohltat hast du an mir getan, und dein Aufsehen bewahrt meinen Odem.',
    ref: 'Hiob 10,12',
    themes: ['creation', 'protection'],
  },
  {
    id: 'ps139_13',
    tag: 'Kunstvoll gebildet',
    quote: 'Denn du hast meine Nieren bereitet und hast mich gebildet im Mutterleibe.',
    ref: 'Psalm 139,13',
    themes: ['creation'],
  },

  // Auge & Sehen
  {
    id: 'mt6_22',
    tag: 'Licht des Leibes',
    quote: 'Das Auge ist des Leibes Licht. Wenn dein Auge lauter ist, so wird dein ganzer Leib licht sein.',
    ref: 'Matthäus 6,22',
    themes: ['eye', 'light'],
  },
  {
    id: 'lk11_34',
    tag: 'Klarer Blick',
    quote: 'Dein Auge ist das Licht des Leibes. Wenn dein Auge klar ist, so ist auch dein ganzer Leib licht.',
    ref: 'Lukas 11,34',
    themes: ['eye', 'light'],
  },
  {
    id: 'ps119_18',
    tag: 'Offene Augen',
    quote: 'Öffne mir die Augen, dass ich sehe die Wunder an deinem Gesetz.',
    ref: 'Psalm 119,18',
    themes: ['eye', 'wisdom'],
  },
  {
    id: 'spr15_30',
    tag: 'Freundlicher Blick',
    quote: 'Freundlicher Blick erfreut das Herz; eine gute Botschaft labt das Gebein.',
    ref: 'Sprüche 15,30',
    themes: ['eye', 'joy'],
  },
  {
    id: 'ps121_1_2',
    tag: 'Blick nach oben',
    quote: 'Ich hebe meine Augen auf zu den Bergen. Woher kommt mir Hilfe? Meine Hilfe kommt vom HERRN, der Himmel und Erde gemacht hat.',
    ref: 'Psalm 121,1–2',
    themes: ['eye', 'protection'],
  },
  {
    id: 'spr4_25',
    tag: 'Gerader Blick',
    quote: 'Lass deine Augen stracks vor sich sehen und deine Augenlider geradeaus blicken.',
    ref: 'Sprüche 4,25',
    themes: ['eye', 'wisdom'],
  },
  {
    id: 'ps145_15',
    tag: 'Vertrauen & Fürsorge',
    quote: 'Aller Augen warten auf dich, und du gibst ihnen ihre Speise zur rechten Zeit.',
    ref: 'Psalm 145,15',
    themes: ['eye', 'creation'],
  },

  // Licht & Klarheit
  {
    id: 'pred11_7',
    tag: 'Freude am Licht',
    quote: 'Es ist das Licht süß, und den Augen lieblich, die Sonne zu sehen.',
    ref: 'Prediger 11,7',
    themes: ['light', 'eye', 'joy'],
  },
  {
    id: 'ps36_10',
    tag: 'Quelle des Lichts',
    quote: 'Denn bei dir ist die Quelle des Lebens, und in deinem Lichte sehen wir das Licht.',
    ref: 'Psalm 36,10',
    themes: ['light', 'wisdom'],
  },
  {
    id: 'ps27_1',
    tag: 'Mein Licht',
    quote: 'Der HERR ist mein Licht und mein Heil; vor wem sollte ich mich fürchten?',
    ref: 'Psalm 27,1',
    themes: ['light', 'protection'],
  },
  {
    id: 'ps119_105',
    tag: 'Licht auf dem Weg',
    quote: 'Dein Wort ist meines Fußes Leuchte und ein Licht auf meinem Wege.',
    ref: 'Psalm 119,105',
    themes: ['light', 'wisdom'],
  },
  {
    id: 'joh8_12',
    tag: 'Licht des Lebens',
    quote: 'Ich bin das Licht der Welt. Wer mir nachfolgt, der wird nicht wandeln in der Finsternis, sondern wird das Licht des Lebens haben.',
    ref: 'Johannes 8,12',
    themes: ['light', 'joy'],
  },
  {
    id: 'jes60_1',
    tag: 'Werde licht',
    quote: 'Mache dich auf, werde licht; denn dein Licht kommt, und die Herrlichkeit des HERRN geht auf über dir!',
    ref: 'Jesaja 60,1',
    themes: ['light', 'joy'],
  },
  {
    id: 'ps18_29',
    tag: 'Leuchtende Kraft',
    quote: 'Denn du erleuchtest meine Leuchte; der HERR, mein Gott, macht meine Finsternis licht.',
    ref: 'Psalm 18,29',
    themes: ['light', 'protection'],
  },
  {
    id: 'kor2_4_6',
    tag: 'Heller Schein',
    quote: 'Denn Gott, der sprach: Licht soll aus der Finsternis hervorleuchten, der hat einen hellen Schein in unsre Herzen gegeben.',
    ref: '2. Korinther 4,6',
    themes: ['light', 'creation'],
  },
  {
    id: 'mt5_14',
    tag: 'Licht der Welt',
    quote: 'Ihr seid das Licht der Welt. Es kann die Stadt, die auf einem Berge liegt, nicht verborgen sein.',
    ref: 'Matthäus 5,14',
    themes: ['light', 'joy'],
  },

  // Schutz & Hören
  {
    id: 'ps17_8',
    tag: 'Schutz & Bewahrung',
    quote: 'Behüte mich wie einen Augapfel im Auge, beschirme mich unter dem Schatten deiner Flügel.',
    ref: 'Psalm 17,8',
    themes: ['protection', 'eye'],
  },
  {
    id: 'deut32_10',
    tag: 'Behüteter Augapfel',
    quote: 'Er umfing ihn, er hatte acht auf ihn, er behütete ihn wie seinen Augapfel.',
    ref: '5. Mose 32,10',
    themes: ['protection', 'eye'],
  },
  {
    id: 'jak1_19',
    tag: 'Achtsames Hören',
    quote: 'Ein jeder Mensch sei schnell zum Hören, langsam zum Reden, langsam zum Zorn.',
    ref: 'Jakobus 1,19',
    themes: ['hearing', 'protection'],
  },
  {
    id: 'spr18_15',
    tag: 'Offenes Ohr',
    quote: 'Ein verständiges Herz erwirbt Erkenntnis, und das Ohr der Weisen sucht Erkenntnis.',
    ref: 'Sprüche 18,15',
    themes: ['hearing', 'wisdom'],
  },
  {
    id: 'jes50_4',
    tag: 'Waches Hören',
    quote: 'Er weckt mich alle Morgen; er weckt mir das Ohr, dass ich höre, wie Jünger hören.',
    ref: 'Jesaja 50,4',
    themes: ['hearing', 'wisdom'],
  },
  {
    id: 'spr2_2',
    tag: 'Weises Lauschen',
    quote: 'Lass dein Ohr auf Weisheit achthaben und neige dein Herz der Einsicht zu.',
    ref: 'Sprüche 2,2',
    themes: ['hearing', 'wisdom'],
  },

  // Ermutigung & Erkenntnis
  {
    id: 'eph1_18',
    tag: 'Erleuchtete Augen',
    quote: 'Er erleuchte die Augen eures Herzens, damit ihr erkennt, zu welcher Hoffnung ihr berufen seid.',
    ref: 'Epheser 1,18',
    themes: ['wisdom', 'eye', 'light'],
  },
];

const TAB_THEMES = {
  lobby: ['creation', 'joy', 'eye'],
  explore: ['eye', 'creation', 'hearing'],
  labs: ['light', 'eye'],
  experiments: ['light', 'joy', 'eye'],
  quiz: ['wisdom', 'light', 'hearing'],
  escape: ['protection', 'hearing', 'eye'],
  finaltest: ['wisdom', 'light', 'creation'],
  arcade: ['joy', 'eye', 'light'],
  records: ['joy', 'wisdom', 'light'],
  study: ['hearing', 'creation', 'wisdom'],
  teacher: ['wisdom', 'eye', 'protection'],
};

function shuffled(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function pickSingleForTab(tab, excludeId) {
  const preferred = TAB_THEMES[tab] || ['eye', 'light', 'hearing', 'creation'];
  const themed = VERSES.filter(
    (v) => v.id !== excludeId && v.themes.some((t) => preferred.includes(t))
  );
  const pool = themed.length > 0 ? themed : VERSES.filter((v) => v.id !== excludeId);
  const candidates = pool.length > 0 ? pool : VERSES;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

function pickAllTabs() {
  const usedIds = new Set();
  const selection = {};
  const tabKeys = shuffled(Object.keys(TAB_THEMES));

  tabKeys.forEach((tab) => {
    const preferred = TAB_THEMES[tab];
    const themedUnused = shuffled(
      VERSES.filter((v) => !usedIds.has(v.id) && v.themes.some((t) => preferred.includes(t)))
    );
    const anyUnused = themedUnused.length > 0
      ? themedUnused
      : shuffled(VERSES.filter((v) => !usedIds.has(v.id)));
    const picked = anyUnused[0] || VERSES[Math.floor(Math.random() * VERSES.length)];
    usedIds.add(picked.id);
    selection[tab] = {
      id: picked.id,
      tag: picked.tag,
      quote: picked.quote,
      ref: picked.ref,
    };
  });

  return selection;
}

export async function GET(request) {
  const startedAt = performance.now();
  let modeForMetric = 'batch';

  try {
    const { searchParams } = new URL(request.url);
    const tab = (searchParams.get('tab') || '').trim().toLowerCase();
    const excludeId = (searchParams.get('exclude') || '').trim();

    if (tab && TAB_THEMES[tab]) {
      modeForMetric = 'single';
      const picked = pickSingleForTab(tab, excludeId);
      metric('verses.read', 1, { outcome: 'success', mode: 'single' });
      return Response.json(
        {
          mode: 'server',
          totalCount: VERSES.length,
          tab,
          verse: {
            id: picked.id,
            tag: picked.tag,
            quote: picked.quote,
            ref: picked.ref,
          },
          generatedAt: Date.now(),
        },
        {
          headers: {
            'Cache-Control': 'no-store, no-cache, must-revalidate',
          },
        }
      );
    }

    const selection = pickAllTabs();
    metric('verses.read', 1, { outcome: 'success', mode: 'batch' });
    return Response.json(
      {
        mode: 'server',
        totalCount: VERSES.length,
        selection,
        generatedAt: Date.now(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      }
    );
  } catch (error) {
    console.error('Fehler beim Laden der Bibelverse:', error);
    metric('verses.read', 1, { outcome: 'error', mode: modeForMetric });
    return Response.json(
      { error: 'Bibelverse konnten nicht geladen werden.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  } finally {
    metric('verses.duration_ms', performance.now() - startedAt, { mode: modeForMetric });
  }
}
