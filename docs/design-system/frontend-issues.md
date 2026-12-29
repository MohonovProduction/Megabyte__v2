# Frontend fixes: podcast player, mobile controls and floating panels

## Scope and decisions (2026-12-29)

- #30: remove unused production mocks only; the local story catalogue remains until the stories API (#28), and intentional showcase/test fixtures remain separate from production.
- #32: both the current position and every known episode duration use MM:SS below one hour and H:MM:SS afterwards. Initial position is 00:00; unknown total duration stays a dash. Displayed position is independent from whether seeking is possible. Keyboard and drag remain enabled only for seekable media.
- #33: persist the latest actually played episode and position in browser storage, restore it paused (never autoplay), and clear recovery on explicit close or episode completion. Rebuild the series queue using the existing API, without inventing releases or durations.
- #34: one-row desktop floating player, two-row mobile player, outer padding greater than inner gap. Loading appears as the existing skeleton-style background gradient instead of a third line of text. On error, replace the whole two-line copy block with the vertically centred error state. Preserve the controls, focus and live status, the PDF hot bar/player stack and cookie clearance.

- #37: hide the heading link icon below the existing content breakpoint (768px) without reserving any space or leaving a hidden tab stop. Clicking or tapping the heading, clipboard/manual fallback, semantic anchors and desktop icon remain available.
- #36: mobile menu opens in 400ms from a 24px offset with a bounded 4px upward overshoot. Its independent text animation starts after 80ms, with 45ms stagger and 180ms per item. Closing, focus, keyboard navigation and reduced motion retain their existing contract.
- #38: normal floating player and PDF hot bar use a capped 4px positional crest and 400ms entry, with opacity kept in range. Native reveal geometry and cookie clearance share a progress clock; the stack layout, ordinary exit, and fullscreen transitions retain their own roles.

- Mobile PDF navigation uses the same 56px outer height token as the burger toggle (44px tap controls + 12px total vertical inset). The bar stays centered; the existing collision guard raises it only where there is not enough horizontal room. Desktop geometry and stack behavior remain unchanged.

## Manual acceptance

1. Open a podcast on desktop and phone. Before playback, check 00:00 and an unknown-duration dash only on the right. Verify shorter and longer episode durations, drag and keyboard seeking.
2. Play, seek to a noticeable position, pause and refresh. The exact episode and saved time should reappear paused; clicking play should continue from that position. Check a refresh while playing, switch to another episode, then close with the X and refresh. Confirm completed episodes do not restore at their end.
3. Throttle audio loading and try rapid play/cancel/retry. The loading gradient fades to the normal panel without a size jump. A failed request replaces the copy block with the centred error; retry remains available. Check long Russian titles and the two-row mobile layout at narrow widths.
4. Open a paper issue while the player is visible; switch the floating cards, enter and exit PDF fullscreen, and close/reopen the player. Cookie notice and menu should stay clear of both panels. Reduced motion should suppress shimmer and movement without removing functionality.
5. On a phone, open and close the burger menu rapidly; the card should pass its target slightly, then settle, and text should enter in sequence. Check that heading taps still copy links while the icon is absent; at 768px and above the icon reappears.
6. Open and close the player and scroll the PDF reader in and out of view. Check the small upward crest and return, notice clearance, stack swaps, and calm fullscreen return.
7. Check on a real iPhone/Safari as well as desktop. Automated WebKit runs use Linux WebKit, not the physical Safari application.

The API/storage backlog (#10, #17, #27, #28 and #31) is outside this iteration.
