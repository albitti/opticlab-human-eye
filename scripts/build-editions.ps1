param(
  [string]$CacheTag = "de47"
)

$ErrorActionPreference = "Stop"
$utf8 = [System.Text.UTF8Encoding]::new($false)
$root = Split-Path -Parent $PSScriptRoot

$indexPath = Join-Path $root "index.html"
$baseHtml = [System.IO.File]::ReadAllText($indexPath, $utf8)

# 1. Bump cache tag in index.html, datenschutz.html & sw.js
$baseHtml = [regex]::Replace($baseHtml, '\?v=de\d+', "?v=$CacheTag")
[System.IO.File]::WriteAllText($indexPath, $baseHtml, $utf8)

$datenschutzPath = Join-Path $root "datenschutz.html"
if (Test-Path $datenschutzPath) {
  $ds = [System.IO.File]::ReadAllText($datenschutzPath, $utf8)
  $ds = [regex]::Replace($ds, '\?v=de\d+', "?v=$CacheTag")
  [System.IO.File]::WriteAllText($datenschutzPath, $ds, $utf8)
}

$swPath = Join-Path $root "sw.js"
if (Test-Path $swPath) {
  $sw = [System.IO.File]::ReadAllText($swPath, $utf8)
  $sw = [regex]::Replace($sw, 'const CACHE_NAME = "sehlabor-v-de\d+";', "const CACHE_NAME = `"sehlabor-v-$CacheTag`";")
  $sw = [regex]::Replace($sw, '\?v=de\d+', "?v=$CacheTag")
  [System.IO.File]::WriteAllText($swPath, $sw, $utf8)
}

# V3 Fallout figure replacements (keyed by topic-image stem)
$v3Figures = [ordered]@{
  'images/topic-lobby-senses.jpg' = @'
<figure class="topic-figure-card">
        <button type="button" class="topic-figure-btn" data-lightbox-src="images/retro80s-lobby-senses.jpg"
          data-lightbox-title="MED-TEK ARCHIV I // Sinnesorgane Auge &amp; Ohr"
          data-lightbox-caption="Sehen und Hören verbinden uns jeden Augenblick mit Licht, Farben, Stimmen und der Natur.">
          <img src="images/retro80s-lobby-senses.jpg"
            alt="Med-Tek Archivtafel: Anatomischer Schnitt von menschlichem Auge und Hörschnecke (Cochlea)"
            loading="lazy" />
          <span class="topic-zoom-pill">🔍 Scan vergrößern</span>
        </button>
        <figcaption class="topic-figure-caption">
          <strong>MED-TEK SCAN 01 // Auge &amp; Hörorgan — Klick zum Vergrößern</strong>
          <p>Lichtstrahlen, Farben und Schallwellen werden von unseren Sinnesorganen blitzschnell in bewusste Eindrücke
            verwandelt.</p>
        </figcaption>
      </figure>
'@
  'images/topic-explore-iris.jpg' = @'
<figure class="topic-figure-card">
        <button type="button" class="topic-figure-btn" data-lightbox-src="images/retro80s-explore-eye.jpg"
          data-lightbox-title="MED-TEK ARCHIV II // Anatomischer Sagittalschnitt des Augapfels"
          data-lightbox-caption="Die klare Hornhaut schützt das Auge und bündelt erstes Licht; die fein gezeichnete Iris regelt wie eine Blende die Weite der Pupille.">
          <img src="images/retro80s-explore-eye.jpg"
            alt="Vault-Tec Med-Archiv: Anatomische Sagittalschnitt-Zeichnung des menschlichen Augapfels"
            loading="lazy" />
          <span class="topic-zoom-pill">🔍 Scan vergrößern</span>
        </button>
        <figcaption class="topic-figure-caption">
          <strong>ANATOMIE-SCAN 02 // Schichten &amp; Binnenbau — Klick zum Vergrößern</strong>
          <p>Die feinen Muskelfasern der Regenbogenhaut passen unsere Sehöffnung in Sekundenbruchteilen an die
            Helligkeit an.</p>
        </figcaption>
      </figure>
'@
  'images/topic-labs-optics.jpg' = @'
<figure class="topic-figure-card">
        <button type="button" class="topic-figure-btn" data-lightbox-src="images/retro80s-labs-optics.jpg"
          data-lightbox-title="OPTIK-TERMINAL III // Strahlengang, Akkommodation &amp; Korrektur"
          data-lightbox-caption="Konvexe Sammellinsen bündeln parallele Lichtstrahlen in einem Brennpunkt — genau nach diesem Prinzip projiziert auch die elastische Augenlinse das Bild auf die Netzhaut.">
          <img src="images/retro80s-labs-optics.jpg"
            alt="RobCo Optik-Schautafel: Strahlengang durch Sammel- und Zerstreuungslinsen ins Auge" loading="lazy" />
          <span class="topic-zoom-pill">🔍 Scan vergrößern</span>
        </button>
        <figcaption class="topic-figure-caption">
          <strong>OPTIK-SCAN 03 // Linsenbrechung &amp; Korrektur — Klick zum Vergrößern</strong>
          <p>Je stärker die Wölbung einer Sammellinse, desto stärker werden einfallende Lichtstrahlen zum Brennpunkt hin
            gebrochen.</p>
        </figcaption>
      </figure>
'@
  'images/topic-experiments-color.jpg' = @'
<figure class="topic-figure-card">
        <button type="button" class="topic-figure-btn" data-lightbox-src="images/retro80s-experiments-retina.jpg"
          data-lightbox-title="MIKROSKOPIE IV // Feinbau der Netzhaut (Stäbchen &amp; Zapfen)"
          data-lightbox-caption="Drei verschiedene Zapfentypen (Rot, Grün, Blau) ermöglichen uns das Farbensehen im Sonnenlicht — bei intensiver Betrachtung ermüden einzelne Zapfen vorübergehend und lassen Komplementärfarben erscheinen.">
          <img src="images/retro80s-experiments-retina.jpg"
            alt="Med-Tek Mikroskopie-Tafel: Netzhautschichten mit Stäbchen- und Zapfenrezeptoren" loading="lazy" />
          <span class="topic-zoom-pill">🔍 Scan vergrößern</span>
        </button>
        <figcaption class="topic-figure-caption">
          <strong>NETZHAUT-SCAN 04 // Stäbchen &amp; Zapfen — Klick zum Vergrößern</strong>
          <p>Stäbchen liefern Hell-Dunkel-Kontraste in der Dämmerung, während Zapfen am Tag Millionen Farbnuancen
            unterscheiden.</p>
        </figcaption>
      </figure>
'@
  'images/topic-escape-protection.jpg' = @'
<figure class="topic-figure-card">
        <button type="button" class="topic-figure-btn" data-lightbox-src="images/retro80s-escape-ear-eye.jpg"
          data-lightbox-title="VAULT-SICHERHEIT V // Schutz von Haarzellen &amp; Netzhaut"
          data-lightbox-caption="UV-Schutzbrillen bewahren Netzhaut und Linse, gedrosselte Kopfhörer-Lautstärke schützt die empfindlichen Haarzellen im Innenohr, und bewusste Bildschirmpausen mit Blick ins Grüne entlasten die Augenmuskeln.">
          <img src="images/retro80s-escape-ear-eye.jpg"
            alt="Vault-Tec Sicherheitstafel: Cochlea-Haarzellen, UV-Schutz &amp; Schallschutz" loading="lazy" />
          <span class="topic-zoom-pill">🔍 Scan vergrößern</span>
        </button>
        <figcaption class="topic-figure-caption">
          <strong>SCHUTZ-PROTOCOL 05 // Gehör- &amp; Augenschutz — Klick zum Vergrößern</strong>
          <p>Achte auf die 20-20-20-Regel beim Smartphone, die 60/60-Regel bei Kopfhörern und zuverlässigen
            UV400-Schutz.</p>
        </figcaption>
      </figure>
'@
  'images/topic-study-camera-eye.jpg' = @'
<figure class="topic-figure-card">
        <button type="button" class="topic-figure-btn" data-lightbox-src="images/retro80s-study-camera-eye.svg"
          data-lightbox-title="ARCHIV-VERGLEICH VI // Kamera-Objektiv vs. Menschliches Auge"
          data-lightbox-caption="Wie ein Fotoapparat besitzen Augen eine verstellbare Blende (Iris), ein Linsensystem (Hornhaut &amp; Linse), eine lichtdichte Kammer (Aderhaut) und eine lichtempfindliche Schicht (Netzhaut).">
          <img src="images/retro80s-study-camera-eye.svg"
            alt="Technisches Archiv-Diagramm: Schnittzeichnung Spiegelreflexkamera vs. menschliches Auge"
            loading="lazy" />
          <span class="topic-zoom-pill">🔍 Scan vergrößern</span>
        </button>
        <figcaption class="topic-figure-caption">
          <strong>LEXIKON-SCAN 06 // Kamera ↔ Auge — Klick zum Vergrößern</strong>
          <p>Die optischen Bauteile unseres Auges funktionieren erstaunlich ähnlich wie eine moderne Kamera — nur mit
            lebendiger Anpassung.</p>
        </figcaption>
      </figure>
'@
}

$editions = @(
  @{
    file      = "v2.html"
    title     = "SehLabor V2 (GTA 6 Vice Edition) — Auge, Ohr &amp; Sinnesschutz | Biologie Klasse 8"
    themeCss  = "css/theme-gta6.css"
    bodyClass = "theme-gta6"
    fontsUrl  = "https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Outfit:wght@400;600;700;800&display=swap"
    imgPrefix = "gta"
    imgQuery  = "?v=$CacheTag"
    nextHref  = "v3.html"
    stepLabel = "2 von 6"
    v3Custom  = $false
  },
  @{
    file      = "v3.html"
    title     = "SehLabor V3 (Vault-Tec Fallout Edition) — Auge, Ohr &amp; Sinnesschutz | Biologie Klasse 8"
    themeCss  = "css/theme-fallout.css"
    bodyClass = "theme-fallout"
    fontsUrl  = "https://fonts.googleapis.com/css2?family=Oswald:wght@500;700&family=Share+Tech+Mono&display=swap"
    imgPrefix = ""
    imgQuery  = ""
    nextHref  = "v4.html"
    stepLabel = "3 von 6"
    v3Custom  = $true
  },
  @{
    file      = "v4.html"
    title     = "SehLabor V4 (K-Pop Prism Edition) — Auge, Ohr &amp; Sinnesschutz | Biologie Klasse 8"
    themeCss  = "css/theme-kpop.css"
    bodyClass = "theme-kpop"
    fontsUrl  = "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=Syne:wght@600;700;800&display=swap"
    imgPrefix = "kpop"
    imgQuery  = ""
    nextHref  = "v5.html"
    stepLabel = "4 von 6"
    v3Custom  = $false
  },
  @{
    file      = "v5.html"
    title     = "SehLabor V5 (Minecraft Blockwelt) — Auge, Ohr &amp; Sinnesschutz | Biologie Klasse 8"
    themeCss  = "css/theme-minecraft.css"
    bodyClass = "theme-minecraft"
    fontsUrl  = "https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@400;600;700&family=Silkscreen:wght@400;700&display=swap"
    imgPrefix = "mc"
    imgQuery  = "?v=$CacheTag"
    nextHref  = "v6.html"
    stepLabel = "5 von 6"
    v3Custom  = $false
  },
  @{
    file      = "v6.html"
    title     = "SehLabor V6 (Augenschonender Nachtmodus) — Auge, Ohr &amp; Sinnesschutz | Biologie Klasse 8"
    themeCss  = "css/theme-nightcare.css"
    bodyClass = "theme-nightcare"
    fontsUrl  = ""
    imgPrefix = ""
    imgQuery  = ""
    nextHref  = "index.html"
    stepLabel = "6 von 6"
    v3Custom  = $false
  }
)

foreach ($ed in $editions) {
  $out = $baseHtml

  # Title
  $out = $out.Replace(
    "<title>SehLabor — Auge, Ohr &amp; Sinnesschutz | Biologie Klasse 8</title>",
    "<title>$($ed.title)</title>"
  )

  # Fonts + Theme stylesheet
  $fontBlock = ""
  if ($ed.fontsUrl) {
    $fontBlock = "  <link rel=`"preconnect`" href=`"https://fonts.googleapis.com`" />`r`n" +
                 "  <link rel=`"preconnect`" href=`"https://fonts.gstatic.com`" crossorigin />`r`n" +
                 "  <link rel=`"stylesheet`" href=`"$($ed.fontsUrl)`" />`r`n"
  }
  $themeLink = "  <link rel=`"stylesheet`" href=`"css/styles.css?v=$CacheTag`" />`r`n" +
               "  <link rel=`"stylesheet`" href=`"$($ed.themeCss)?v=$CacheTag`" />"
  $out = $out.Replace(
    "  <link rel=`"stylesheet`" href=`"css/styles.css?v=$CacheTag`" />",
    "$fontBlock$themeLink"
  )

  # Body class
  $out = $out.Replace("<body>", "<body class=`"$($ed.bodyClass)`">")

  # Topic images / figures
  if ($ed.v3Custom) {
    foreach ($stem in $v3Figures.Keys) {
      $pattern = "(?s)<figure class=`"topic-figure-card`">(?:(?!</figure>).)*?" + [regex]::Escape($stem) + "(?:(?!</figure>).)*?</figure>"
      if ([regex]::Matches($out, $pattern).Count -ne 1) {
        throw "Failed matching $stem figure in V3 build"
      }
      $out = [regex]::Replace($out, $pattern, $v3Figures[$stem].TrimEnd(), 1)
    }
  } elseif ($ed.imgPrefix) {
    $out = [regex]::Replace(
      $out,
      'images/topic-([a-z0-9-]+)\.jpg',
      { param($m) "images/$($ed.imgPrefix)-$($m.Groups[1].Value).jpg$($ed.imgQuery)" }
    )
  }

  # Footer design-cycle button
  $out = $out.Replace(
    'href="v2.html" title="Design wechseln" aria-label="Nächstes Design aktivieren (1 von 6)"',
    "href=`"$($ed.nextHref)`" title=`"Design wechseln`" aria-label=`"Nächstes Design aktivieren ($($ed.stepLabel))`""
  )

  $targetPath = Join-Path $root $ed.file
  [System.IO.File]::WriteAllText($targetPath, $out, $utf8)
}

# Verify 100% DOM ID parity across all 6 editions
$allFiles = @("index.html", "v2.html", "v3.html", "v4.html", "v5.html", "v6.html")
$idSets = @{}
foreach ($f in $allFiles) {
  $c = [System.IO.File]::ReadAllText((Join-Path $root $f), $utf8)
  $ms = [regex]::Matches($c, '\bid="([^"]+)"')
  $ids = @($ms | ForEach-Object { $_.Groups[1].Value })
  $uniq = @($ids | Sort-Object -Unique)
  if ($ids.Count -ne $uniq.Count) {
    throw "$f has duplicate IDs! total=$($ids.Count) unique=$($uniq.Count)"
  }
  $idSets[$f] = $uniq
}
$ref = $idSets["index.html"]
foreach ($f in $allFiles) {
  $diff = Compare-Object $ref $idSets[$f]
  if ($diff.Count -gt 0) {
    throw "DOM ID mismatch between index.html and $f"
  }
}
Write-Output "Built all 6 editions (v=$CacheTag): $($ref.Count)/$($ref.Count) identical unique DOM IDs across V1-V6!"
