# devicecheck report

- Time: 2026-12-01T15:37:40.074Z
- URLs: 8
- Devices: ios, ipad, android
- Worst-case spend bound: $0.48
- First-run screens dismissed on ios: Close
- First-run screens dismissed on android: Use without an account, No thanks

## https://example.com

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 4 | 0 | 0 (0%) | 0 | 0 | 0 |
| ipad | 8 | 3 | 1 (33%) | 0 | 0 | 0 |
| android | 8 | 0 | 0 (0%) | 0 | 0 | 0 |

Cross-device differences:
- small-tap-target appears on ipad (1) but not on ios, android
- interactive element count differs a lot across devices (ios: 0, ipad: 3, android: 0); content or layout may differ

Findings:
- [warn] ipad: small-tap-target: 1 element(s). e.g. "Reload Page" (30x44pt, below 44pt)

Visual review, mode **offline-heuristic (not AI)**: 1 possible issue(s) found by pixel heuristics.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [error] ios: page looks blank or still loading (98.9% one color)
- [info] ios: 1170x2532px, 21 color buckets
- [info] ipad: mostly plain background (99%) but 3 text/link elements are on screen, so not blank
- [info] ipad: 1640x2360px, 18 color buckets
- [info] android: 1080x2400px, 26 color buckets

## https://news.ycombinator.com/

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 96 | 55 | 55 (100%) | 49 | 9 | 0 |
| ipad | 150 | 68 | 66 (97%) | 36 | 4 | 0 |
| android | 489 | 96 | 96 (100%) | 93 | 0 | 0 |

Cross-device differences:
- missing-accessible-name appears on ios (9), ipad (4) but not on android

Findings:
- [warn] android: small-tap-target: 96 element(s). e.g. "y18" (21x20dp, below 48dp); "Hacker News" (90x20dp, below 48dp); "new" (23x16dp, below 48dp)
- [warn] android: crowded-tap-targets: 93 element(s). e.g. "Hacker News" (small target within 8dp of another small target); "new" (small target within 8dp of another small target); "past" (small target within 8dp of another small target)
- [warn] ipad: small-tap-target: 66 element(s). e.g. "Reload Page" (30x44pt, below 44pt); "0" (397x32pt, below 44pt); "Close" (32x32pt, below 44pt)
- [warn] ios: small-tap-target: 55 element(s). e.g. "Hacker News" (111x20pt, below 44pt); "login" (29x16pt, below 44pt); unlabeled link (20x20pt, below 44pt)
- [warn] ios: crowded-tap-targets: 49 element(s). e.g. "Hacker News" (small target within 8pt of another small target); "new" (small target within 8pt of another small target); "past" (small target within 8pt of another small target)
- [warn] ipad: crowded-tap-targets: 36 element(s). e.g. "0" (small target within 8pt of another small target); "Close" (small target within 8pt of another small target); "1" (small target within 8pt of another small target)
- [warn] ios: missing-accessible-name: 9 element(s). e.g. unlabeled link (link has no label for screen readers); unlabeled link (link has no label for screen readers); unlabeled link (link has no label for screen readers)
- [warn] ipad: missing-accessible-name: 4 element(s). e.g. unlabeled link (link has no label for screen readers); unlabeled link (link has no label for screen readers); unlabeled link (link has no label for screen readers)

Visual review, mode **offline-heuristic (not AI)**: No pixel-level problems detected. This check cannot judge layout or text.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [info] ios: 1170x2532px, 47 color buckets
- [info] ipad: 1640x2360px, 45 color buckets
- [info] android: 1080x2400px, 60 color buckets

## https://en.wikipedia.org/wiki/Main_Page

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 38 | 16 | 11 (69%) | 3 | 1 | 0 |
| ipad | 138 | 72 | 66 (92%) | 39 | 0 | 0 |
| android | 489 | 20 | 19 (95%) | 6 | 0 | 0 |

Cross-device differences:
- missing-accessible-name appears on ios (1) but not on ipad, android
- interactive element count differs a lot across devices (ios: 16, ipad: 72, android: 20); content or layout may differ

Findings:
- [warn] ipad: small-tap-target: 66 element(s). e.g. "Reload Page" (30x44pt, below 44pt); "0" (263x32pt, below 44pt); "0" (264x32pt, below 44pt)
- [warn] ipad: crowded-tap-targets: 39 element(s). e.g. "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target); "Close" (small target within 8pt of another small target)
- [warn] android: small-tap-target: 19 element(s). e.g. "main menu input" (34x45dp, below 48dp); "Wikipedia" (142x24dp, below 48dp); "Search" (45x45dp, below 48dp)
- [warn] ios: small-tap-target: 11 element(s). e.g. "Wikipedia" (140x22pt, below 44pt); "free" (28x20pt, below 44pt); "anyone can edit" (111x20pt, below 44pt)
- [warn] android: crowded-tap-targets: 6 element(s). e.g. "Search" (small target within 8dp of another small target); "User menu" (small target within 8dp of another small target); "252,394" (small target within 8dp of another small target)
- [warn] ios: crowded-tap-targets: 3 element(s). e.g. "amateur" (small target within 8pt of another small target); "Lancashire" (small target within 8pt of another small target); "first-class cricket" (small target within 8pt of another small target)
- [warn] ios: missing-accessible-name: 1 element(s). e.g. unlabeled button (button has no label for screen readers)

Visual review, mode **offline-heuristic (not AI)**: No pixel-level problems detected. This check cannot judge layout or text.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [info] ios: 1170x2532px, 106 color buckets
- [info] ipad: 1640x2360px, 182 color buckets
- [info] android: 1080x2400px, 97 color buckets

## https://www.python.org/

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 19 | 13 | 10 (77%) | 0 | 0 | 0 |
| ipad | 81 | 24 | 17 (71%) | 5 | 0 | 9 |
| android | 489 | 13 | 12 (92%) | 9 | 0 | 0 |

Cross-device differences:
- horizontal-overflow appears on ipad (9) but not on ios, android
- crowded-tap-targets appears on ipad (5), android (9) but not on ios

Findings:
- [warn] ipad: small-tap-target: 17 element(s). e.g. "Reload Page" (30x44pt, below 44pt); "0" (197x32pt, below 44pt); "0" (197x32pt, below 44pt)
- [warn] android: small-tap-target: 12 element(s). e.g. "Skip to content" (24x98dp, below 48dp); "Python" (412x44dp, below 48dp); "PSF" (412x44dp, below 48dp)
- [warn] ios: small-tap-target: 10 element(s). e.g. "Python" (50x20pt, below 44pt); "PSF" (26x20pt, below 44pt); "Docs" (34x20pt, below 44pt)
- [warn] ipad: horizontal-overflow: 9 element(s). e.g. "# For loop on a list" (extends 169pt past the screen edge (verify: may be inside a horizontally scrollable area)); ">>>" (extends 15pt past the screen edge (verify: may be inside a horizontally scrollable area)); ">>>" (extends 15pt past the screen edge (verify: may be inside a horizontally scrollable area))
- [warn] android: crowded-tap-targets: 9 element(s). e.g. "Skip to content" (small target within 8dp of another small target); "Python" (small target within 8dp of another small target); "PSF" (small target within 8dp of another small target)
- [warn] ipad: crowded-tap-targets: 5 element(s). e.g. "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target)

Visual review, mode **offline-heuristic (not AI)**: No pixel-level problems detected. This check cannot judge layout or text.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [info] ios: 1170x2532px, 136 color buckets
- [info] ipad: 1640x2360px, 170 color buckets
- [info] android: 1080x2400px, 103 color buckets

## https://developer.mozilla.org/en-US/

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 26 | 13 | 10 (77%) | 5 | 0 | 0 |
| ipad | 38 | 26 | 19 (73%) | 8 | 0 | 0 |
| android | 341 | 15 | 13 (87%) | 11 | 0 | 0 |

Findings:
- [warn] ipad: small-tap-target: 19 element(s). e.g. "Reload Page" (30x44pt, below 44pt); "0" (157x32pt, below 44pt); "0" (157x32pt, below 44pt)
- [warn] android: small-tap-target: 13 element(s). e.g. "MDN" (100x41dp, below 48dp); "Search the site" (81x34dp, below 48dp); "Toggle navigation" (47x47dp, below 48dp)
- [warn] android: crowded-tap-targets: 11 element(s). e.g. "MDN" (small target within 8dp of another small target); "MDN" (small target within 8dp of another small target); "Search the site" (small target within 8dp of another small target)
- [warn] ios: small-tap-target: 10 element(s). e.g. "MDN" (84x25pt, below 44pt); "Search the site" (81x35pt, below 44pt); "MDN" (38x21pt, below 44pt)
- [warn] ipad: crowded-tap-targets: 8 element(s). e.g. "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target)
- [warn] ios: crowded-tap-targets: 5 element(s). e.g. "Search the site" (small target within 8pt of another small target); "Switch color theme" (small target within 8pt of another small target); "English (US)" (small target within 8pt of another small target)

Visual review, mode **offline-heuristic (not AI)**: No pixel-level problems detected. This check cannot judge layout or text.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [info] ios: 1170x2532px, 94 color buckets
- [info] ipad: 1640x2360px, 104 color buckets
- [info] android: 1080x2400px, 98 color buckets

## https://lite.cnn.com/

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 20 | 8 | 7 (88%) | 3 | 0 | 0 |
| ipad | 35 | 28 | 26 (93%) | 7 | 0 | 0 |
| android | 456 | 20 | 13 (65%) | 6 | 0 | 0 |

Cross-device differences:
- interactive element count differs a lot across devices (ios: 8, ipad: 28, android: 20); content or layout may differ

Findings:
- [warn] ipad: small-tap-target: 26 element(s). e.g. "Reload Page" (30x44pt, below 44pt); "0" (130x32pt, below 44pt); "0" (130x32pt, below 44pt)
- [warn] android: small-tap-target: 13 element(s). e.g. "CNN" (35x20dp, below 48dp); "US space companies are going abroad to …" (293x39dp, below 48dp); "Rihanna speaks about ‘terrifying’ shoot…" (317x38dp, below 48dp)
- [warn] ios: small-tap-target: 7 element(s). e.g. "CNN" (35x20pt, below 44pt); "Privacy Policy" (89x17pt, below 44pt); "List of Partners (vendors)" (160x17pt, below 44pt)
- [warn] ipad: crowded-tap-targets: 7 element(s). e.g. "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target)
- [warn] android: crowded-tap-targets: 6 element(s). e.g. "Israel likely committed war crimes in L…" (small target within 8dp of another small target); "List of Partners (vendors)" (small target within 8dp of another small target); "This island paradise lives up to the hy…" (small target within 8dp of another small target)
- [warn] ios: crowded-tap-targets: 3 element(s). e.g. "Show Purposes, Opens the preference cen…" (small target within 8pt of another small target); "This island paradise lives up to the hy…" (small target within 8pt of another small target); "‘Slopaganda’ is Oxford’s Word of the Ye…" (small target within 8pt of another small target)

Visual review, mode **offline-heuristic (not AI)**: No pixel-level problems detected. This check cannot judge layout or text.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [info] ios: 1170x2532px, 21 color buckets
- [info] ipad: 1640x2360px, 26 color buckets
- [info] android: 1080x2400px, 31 color buckets

## https://httpbin.org/forms/post

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 22 | 7 | 7 (100%) | 2 | 0 | 0 |
| ipad | 41 | 22 | 20 (91%) | 8 | 0 | 0 |
| android | 41 | 13 | 13 (100%) | 5 | 4 | 0 |

Cross-device differences:
- missing-accessible-name appears on android (4) but not on ios, ipad
- interactive element count differs a lot across devices (ios: 7, ipad: 22, android: 13); content or layout may differ

Findings:
- [warn] ipad: small-tap-target: 20 element(s). e.g. "Reload Page" (30x44pt, below 44pt); "0" (111x32pt, below 44pt); "0" (111x32pt, below 44pt)
- [warn] android: small-tap-target: 13 element(s). e.g. unlabeled text-field (81x9dp, below 48dp); unlabeled text-field (81x10dp, below 48dp); unlabeled text-field (81x10dp, below 48dp)
- [warn] ipad: crowded-tap-targets: 8 element(s). e.g. "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target)
- [warn] ios: small-tap-target: 7 element(s). e.g. "Customer name:" (63x9pt, below 44pt); "Telephone:" (63x9pt, below 44pt); "E-mail address:" (63x9pt, below 44pt)
- [warn] android: crowded-tap-targets: 5 element(s). e.g. unlabeled text-field (small target within 8dp of another small target); unlabeled text-field (small target within 8dp of another small target); unlabeled text-field (small target within 8dp of another small target)
- [warn] android: missing-accessible-name: 4 element(s). e.g. unlabeled text-field (text-field has no label for screen readers); unlabeled text-field (text-field has no label for screen readers); unlabeled text-field (text-field has no label for screen readers)
- [warn] ios: crowded-tap-targets: 2 element(s). e.g. "Medium" (small target within 8pt of another small target); "Large" (small target within 8pt of another small target)

Visual review, mode **offline-heuristic (not AI)**: No pixel-level problems detected. This check cannot judge layout or text.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [info] ios: mostly plain background (99%) but 13 text/link elements are on screen, so not blank
- [info] ios: 1170x2532px, 17 color buckets
- [info] ipad: mostly plain background (96%) but 17 text/link elements are on screen, so not blank
- [info] ipad: 1640x2360px, 20 color buckets
- [info] android: mostly plain background (91%) but 5 text/link elements are on screen, so not blank
- [info] android: 1080x2400px, 27 color buckets

## https://github.com/aeerisoma-cmyk/ai-dev-toolkit

| device | nodes | interactive | small targets | crowded | unnamed | overflow |
|---|---|---|---|---|---|---|
| ios | 48 | 27 | 27 (100%) | 6 | 0 | 0 |
| ipad | 92 | 57 | 55 (97%) | 19 | 0 | 0 |
| android | 297 | 29 | 29 (100%) | 13 | 0 | 0 |

Cross-device differences:
- interactive element count differs a lot across devices (ios: 27, ipad: 57, android: 29); content or layout may differ

Findings:
- [warn] ipad: small-tap-target: 55 element(s). e.g. "Reload Page" (30x44pt, below 44pt); "0" (100x32pt, below 44pt); "0" (100x32pt, below 44pt)
- [warn] android: small-tap-target: 29 element(s). e.g. "Toggle navigation" (25x34dp, below 48dp); "Homepage" (25x26dp, below 48dp); "Sign in" (43x34dp, below 48dp)
- [warn] ios: small-tap-target: 27 element(s). e.g. "Homepage" (25x24pt, below 44pt); "Sign in" (47x19pt, below 44pt); "Toggle navigation" (24x32pt, below 44pt)
- [warn] ipad: crowded-tap-targets: 19 element(s). e.g. "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target); "0" (small target within 8pt of another small target)
- [warn] android: crowded-tap-targets: 13 element(s). e.g. "Code" (small target within 8dp of another small target); "Issues" (small target within 8dp of another small target); "Pull requests" (small target within 8dp of another small target)
- [warn] ios: crowded-tap-targets: 6 element(s). e.g. "Sign in" (small target within 8pt of another small target); "Toggle navigation" (small target within 8pt of another small target); "Star (0)" (small target within 8pt of another small target)

Visual review, mode **offline-heuristic (not AI)**: No pixel-level problems detected. This check cannot judge layout or text.
(Offline mode is pixel heuristics only. It is not an AI review.)
- [info] ios: mostly plain background (88%) but 39 text/link elements are on screen, so not blank
- [info] ios: 1170x2532px, 59 color buckets
- [info] ipad: mostly plain background (87%) but 71 text/link elements are on screen, so not blank
- [info] ipad: 1640x2360px, 60 color buckets
- [info] android: 1080x2400px, 57 color buckets
