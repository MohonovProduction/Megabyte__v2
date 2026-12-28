# Layout refinement acceptance

This iteration follows the approved plan; it is independent of the motion implementation already merged in main. See [Grid System](grid.md) for the outer layout contract.

- Paper archives: only page-level paper grids opt into mobile compact rows (16px). Tablet/desktop row gap stays 32px; column gap and 8/4px cover/title/date spacing remain unchanged. The same grid owns placeholders and paginated snapshots.
- Author: shared AuthorProfile with centered horizontal composition on desktop/tablet, avatar above the centered copy on narrow screens. Both loaded and skeleton use the same avatar size and stable copy track; optional fields and long names wrap naturally. Name uses the section-scale H1, publications the visually smaller display-scale H2. Article cards and API untouched.
- Cookie notice: a nonblocking, rounded notice, with the direct link to /about#official. A versioned localStorage acknowledgement is independent of the router; storage exceptions fall back to in-memory state. By placement role it stays above the fixed mobile menu, player, PDF navigation, or stacked panels. It is not painted in reader fullscreen. The banner contains no tracking scripts and its acknowledgement does not enable them. The original production policy text was retrieved from https://mbradio.ru/about?tab=official, section «Контакты»; it is explicitly identified as the current production site's information because the v2 code has no Yandex Metrica integration. No new analytics, API or consent-manager behavior has been introduced.
- 404: one surface for unknown routes and API 404 (including invalid resource IDs), with unchanged header/footer and no extra actions. Network and 5xx keep retry; empty successful lists stay empty. The user's ASCII source is preserved byte-for-byte (574 bytes, SHA-256 5c23d6f9e3de93eee88ca15d41181449559267f52e0e7465d81af7df29a28e04), with a deterministic 18-frame cycle of visually related glyphs, no changes to 40×14 mask, reduced motion static, visibility and intersection gating. The deployment workflow continues to copy the built SPA entry to 404.html; the host determines the actual HTTP status.

## Manual acceptance

1. At desktop width and on phone/tablet, navigate between home, article, author, podcast, paper catalog, issue and About: header/footer edges remain consistent. Test search and mobile menu; rotate phone while on either archive.
2. Check both paper archives: mobile rows are 16px apart; left-aligned text, 8/4px title/date gaps, full covers and page swipe remain intact.
3. Open an author with an avatar and biography; check centered group, hierarchy and long name. On mobile avatar above the text. Verify empty and loading.
4. In a fresh browser profile, check the cookie notice and policy link; reload before accepting, click Ок, navigate and reload again. Verify safe area and playing podcast, PDF navigation/stack, fullscreen. Confirm production policy wording is applicable before enabling any future analytics.
5. Type an unknown address and an absent resource id, compare the 404 with the mockup, observe ASCII changes without visual movement. Test reduced motion, refresh, footer navigation and back.
6. Retest protected PDF page turns and fullscreen in physical Safari/iPhone, the existing controls and filter reveal. Linux WebKit results are not physical Safari results.
