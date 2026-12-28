# Paper materials follow-up

## Public routes and production compatibility

- /paper-materials redirects to /paper-materials/newspaper.
- /paper-materials/newspaper and /paper-materials/newtone are the separate archives.
- /paper-materials/newspaper/:id and /paper-materials/newtone/:id are canonical issue URLs.
- The production website uses /newspapers (with or without trailing slash), /newspapers?tab=newspaper, /newspapers?tab=newtone, and /newspapers/:id. Its published archive JavaScript was inspected to confirm the exact query values (newtone, not the API's newton). The detail API distinguishes newspaper and newton; the legacy issue page resolves that edition and replaces the URL without refetching or remounting the reader.
- No compatibility guarantee for the unpublished v2 ?type parameter. Existing production domain redirects are a deployment concern; GitHub Pages retains its SPA deep-link fallback.

## Acceptance

- Open both archives directly, switch tabs, use back/forward, click the home and footer links, verify only the section title is H1 and old production links route to the right edition.
- In the archive check short and wrapping long titles and narrower/wider original covers. Paper-only cover-to-title and title-to-date spacing uses existing 8 and 4 px tokens. Skeletons reserve the corresponding rows.
- Open newspaper #291 and NewTone #283; download PDF beside the title at desktop width, below it at narrow widths, and return using the BaseButton back pattern.
- Toolbar is a non-sticky block that scrolls away. Check the three labeled Material Symbols icon buttons and selected state, arrow/keyboard/swipe navigation, position and page count. Test reduced motion and a 4–5 spread round trip. Test Safari/iPhone touch manually.
- BaseButton already uses the Tailwind pointer utility, so do not add a competing CSS cursor declaration. Verify computed pointer for enabled buttons and links, default for disabled, progress for busy.

Run check:ds, typecheck, lint, npm test, test:ui, build and showcase:build before release. API filtering and storage range support are unchanged.
