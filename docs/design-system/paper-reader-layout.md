# Paper issue layout and navigation-grid audit

Baseline: `34f7ff0`, Chromium, viewport 1920 × 1000 with route fixtures. For ordinary page-level navigation (not intentionally fixed overlays, header/footer navigation, centered tabs or the release carousel), the relevant horizontal anchor is the corresponding page content grid.

| Route | Navigation anchor | Baseline button x | Baseline grid/heading x | Offset |
| --- | --- | ---: | ---: | ---: |
| `/paper-materials/newspaper/1` | «К архиву» / PDF column | 320 | 480 | −160 px |
| `/podcasts/1` | «Все подкасты» / series heading grid | 360 | 360 | 0 px |
| `/about` | «Связаться с редакцией» / intro column | 570 | 570 | 0 px |
| `/publication/999` | status back action / status heading | 570 | 570 | 0 px |
| unknown route | status back action / status heading | 320 | 320 | 0 px |

Component and route review included the homepage release actions, editorial archives and their pagination, podcast series and status actions, publication and author readers, the topic and stories routes, catalog controls, and About links. No other page-level navigation element was found outside its owning grid; centered, inline, or viewport-fixed controls are intentional and were not redesigned.

**Fix:** paper/newtone issue layout is constrained to one centered, responsive `--reader-cover-width` track (960 px maximum) inside the page gutters, including its heading/date, return/download buttons, toolbar and PDF. This is scoped to the paper issue layout, not the narrow reader heading on publications or the podcast/author grids. At 390, 768, 1440 and 1920 px, integration checks confirm all of those elements share the horizontal bounds. The back button's desktop start is now x=480 at 1920.

**Skeleton:** API loading uses the same layout, responsive title/date line boxes and the real design-system download button geometry without exposing its disabled placeholder to focus or accessibility APIs. The paper ratio starts from the known route's newspaper or NewTone category; decoded cover dimensions refine it when available. `PdfToolbarSkeleton` reserves the same 3-icon pill group and right-side fullscreen icon geometry as the ready toolbar, and is shared across the parent async chunk and PDF document loading stage. It is decorative; loading uses the existing busy/status semantics. If the reader module fails, its skeleton is replaced by a retry and direct PDF link. A metadata-free skeleton cannot know whether the future title wraps or the actual PDF ratio differs from the category; those remaining content-driven differences are inherent, not a delayed toolbar/layout jump.

**Tests:** Chromium desktop/mobile with mocked Catalog API and local synthetic PDF fixture; deliberately delayed API and reader module, module failure/retry, existing cover/PDF loading failures, navigation-grid assertions in the 20-route regression test. The browser test exercises both paper types and legacy redirects. Real-device Safari and externally fetched production files were not checked in this isolated stage.
