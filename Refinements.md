# Refinements

An aesthetic pass over aadamgafar.com, done on 2026-12-09. The site was rendered in headless Edge at 1440×900 (desktop) and 390×844 (mobile), including the boot sequence. Contrast and layout were measured in the browser.

- **Fails** are worth fixing.
- **Neutral** items are judgement calls.
- **Works** should be kept.

Every fix has to respect the site's standing rules: the terminal aesthetic, Geist Mono for all text, and every heading in uppercase.

## Principles

Agreed while working on fail 1. Fixes should follow from these, not from tuning values.

1. **Reading text never sits on the face.** Body text, labels and other small text always sit on the plain background. Only the headline, which is large and bright, may cross the face.
2. **Output appears in order, and scrolls with the page.** Nothing is pinned to the screen.
3. **Space is divided by rules and panes.** The masthead is the only place with a back layer, and only the face lives there.

The first principle started as "nothing ever sits behind text". It was narrowed because the actual failure was reading text, and large display type stays readable over the face.

## Fails

Ordered by impact.

| # | Fail | Status |
|---|------|--------|
| 1 | The portrait competes with body text | Done |
| 2 | Lines are too long | Open |
| 3 | Grid lines don't meet | Open |
| 4 | Social preview image is out of date | Open |
| 5 | Section labels sit closer to the rule above than to their content | Open |
| 6 | Project cards break the portrait | Done (by 1) |
| 7 | Off-palette colours | Open |
| 8 | Mobile nav has a double bottom border | Open |

### 1. The portrait competes with body text

**Where:** [style.css:83](style.css#L83) (portrait colour), [style.css:96](style.css#L96) (glitch colour)

The ASCII portrait is fixed and centred on the viewport, so it always sits behind the text column. It is drawn at 50% opacity. Where body text crosses a portrait character, contrast drops from 8:1 to about 2:1. Over the densest parts of the face it is about 4.6:1. This is most visible over the glasses and cheek highlights in Education and Experience.

The glitch characters are drawn at 65%, only a little brighter than the 50% base, so the glitch effect is hard to see.

| Portrait opacity | Text over a portrait character | Text over the densest areas |
|---|---|---|
| 50% (now) | 2.1:1 | 4.6:1 |
| 35% | 3.3:1 | 5.7:1 |
| 30% | 3.9:1 | 6.1:1 |

**Root cause:** the portrait had no place of its own. Fixed behind the text column, it was doing two jobs that pull against each other: a feature (bright, animated) and a background (behind all the content). Any opacity value is a compromise between the two. It was also the one non-terminal idea on the page: a terminal has no see-through layers.

**Fix (done):** the masthead is now a title screen, 70% of the screen tall, with the prompt at the top and the nav at the bottom. A hero lockup of the face and the headline sits between them.

- The lockup is centred in the masthead. The face is ten times the headline's type size wide, and shifted right of the headline's left edge by a quarter of its width. The headline's last baseline sits on the face's bottom edge, so the text overlaps the lower part of the face, slightly out of register.
- The headline is two lines at every width. Its size follows the column (36px at most), so on phones the whole lockup is the desktop one scaled down. It's smaller than before, so the lockup stays compact. The face is drawn solid, with no fade.
- The lockup has the same proportions on desktop and mobile.
- The headline stays readable over the face: 4.3:1 over a portrait character, above the 3:1 bar for large text. Small text never sits on the face.
- The nav and the GitHub/LinkedIn buttons have solid backgrounds as a safeguard, because small text over a portrait character is only 2.1:1.
- The blank rows and columns around the drawing are trimmed when it loads, so it sits flush with the column's right edge. face.txt itself is unchanged.
- The face scrolls away with the page. The fade at its bottom and the ongoing flicker were removed; it prints in once on load and then stays still.
- On load, the face prints top to bottom while the headline decodes.
- About starts near the bottom of the first screen.

The lockup was checked at desktop (1440×900) and mobile (390×844). An earlier layout, with the face beside the headline, had a full multi-size check.

**Options considered:**
- Local tweaks, set aside in favour of a structural fix:
  - dimming the face to 30–35%;
  - a dark halo around text.
- Other structural options:
  - a split pane with the face on the left;
  - the face beside the headline in a normal-height masthead (this became the fix once the masthead filled the screen);
  - the face only on the intro screen;
  - the face above About;
  - a masthead at 75% of the screen, with the headline over the face.

### 2. Lines are too long

**Where:** [style.css:224](style.css#L224) (`.about-text`), [style.css:109](style.css#L109) (`.prose`)

On desktop, body text runs about 106 characters per line (862px). Comfortable reading is 60–80 characters.

**Fix direction:** cap body text at `max-width: 80ch`. 80 columns is also the classic terminal width.

### 3. Grid lines don't meet

**Where:** [style.css:102](style.css#L102) (`.wrap` padding), [style.css:204-210](style.css#L204-L210) (section `+` marks)

The vertical frame lines sit on the edges of `.wrap`, but the section rules start 49px further in because of its padding. So the `+` marks, meant to sit where the grid lines cross, float at the ends of the rules instead. Each `+` also sits slightly below its rule.

**Fix direction:** run the section rules across the full width of `.wrap` so the `+` marks land on the vertical lines.

### 4. Social preview image is out of date

**Where:** [art/screenshot.png](art/screenshot.png), used as the `og:image` ([index.html:11](index.html#L11)) and in the README

The image shows the old font, six nav items (including Skills and Contact) and the old "Mono Suite" copy. Link previews on LinkedIn and elsewhere show a site that no longer exists.

**Fix direction:** retake it after the other fixes land, at 1200×630 (the standard preview size).

### 5. Section labels sit closer to the rule above than to their content

**Where:** [style.css:214](style.css#L214) (`.section-head` margin), [style.css:265](style.css#L265) (`.timeline-item` padding)

In Education and Experience, the gap is 57px from the rule to the label and 76px from the label to the first entry. The first entry's top padding adds to the label's bottom margin, so the label reads as belonging to the section above.

**Fix direction:** remove the top padding from the first timeline item in each section, and move its marker square to match.

### 6. Project cards break the portrait

**Where:** [style.css:232-237](style.css#L232-L237) (`.card`)

The cards have a solid background, but every other section is see-through. The portrait disappears behind the cards, and a strip of face shows through the 24px gap between them, which looks like a rendering glitch.

**Fixed by fail 1:** the face no longer sits behind the cards, so nothing shows through the gap between them. The cards keep their solid background.

### 7. Off-palette colours

**Where:** [main.js:27-31](main.js#L27-L31) (`LANG_COLORS`), [art/icon.svg](art/icon.svg)

The GitHub language dots (orange, purple, yellow, salmon) are the only non-green colours on the page, and the purple CSS dot is only 2.2:1 against the card. The favicon is lime (`#b8ff65`), not the site's green (`#3df08f`).

**Fix direction:** replace the dots with markers in the site's palette, and recolour the favicon to `#3df08f`.

### 8. Mobile nav has a double bottom border

**Where:** [style.css:326](style.css#L326)

`.doc-meta a:nth-child(-n+4)` gives all four cells a bottom border. On the bottom row that border stacks on the container's own border, making it 2px instead of 1px.

**Fix:** change the selector to `:nth-child(-n+2)`.

## Neutral

- **Name size.** Your name in the prompt is 11px, the second-smallest text in the header. It fits the terminal idea, and the page title still carries the name.
- **Boot sequence.** Content appears about 1.5s after load on every visit, and 1s of that is the idle blinking cursor ([main.js:33-35](main.js#L33-L35)). It's charming the first time but slows down return visits. One option is to skip it after the first visit in a session.
- **Scanlines.** At 5% ([style.css:57-60](style.css#L57-L60)) they only show on the h1, and only faintly. Either make them stronger or remove them.
- **Label colours.** The nav and section labels use opposite colours. The nav shows a green number with a grey word ([style.css:165-168](style.css#L165-L168)); section labels show a white number with a green word ([style.css:216-222](style.css#L216-L222)).
- **Type scale.** Sizes are 10 / 11 / 12.5 / 13 / 13.5 / 14 / 48px. Four body sizes within 1.5px of each other look accidental rather than deliberate.
- **Employer names and dates.** They're set in 10px uppercase ([style.css:274](style.css#L274)). That's readable, but they're key CV information shown at the smallest size on the page.
- **Card links.** The link buttons sit between the title and the description. They could go on the title row, aligned right, the same way GitHub and LinkedIn sit in the header.
- **Dashes.** The copy uses plain hyphens (` - `), while the bullets and footer use em dashes (`—`).
- **Footer rule.** It has no `+` marks, unlike the section rules. Fixing fail 3 sorts this out.

## Works

- **Palette.** A green-tinted near-black background with three text colours and one accent. Body text is 8:1, bright text 16.7:1 and green 13.6:1.
- **Headline.** The bold, uppercase, tightly spaced h1 and its decode animation are the strongest thing on the page.
- **Boot prompt.** Typing out the prompt sets the scene quickly.
- **Nav.** The numbered nav grid flips to solid green on hover and folds cleanly into a 2×2 grid on mobile.
- **Hover style.** One hover style is used everywhere: an instant flip to green. Cards add corner brackets on hover.
- **Timeline.** Square green markers and dim dash bullets make it read like a log.
- **Frame.** The vertical lines down each side give the page its "sheet" feel.
- **Type rules.** Both are kept everywhere: Geist Mono for all text and every heading in uppercase.
- **Portrait.** As a concept, with its top-to-bottom reveal, it's the site's signature. It stays, now on the title screen (fail 1).
- **Mobile.** There's no sideways scrolling at 390px, everything stacks cleanly, and reduced-motion settings are respected.
- **Footer and details.** "HTML · CSS · JS — NOTHING ELSE" has a good voice. Text selection, focus outlines and the scrollbar are styled to match.
