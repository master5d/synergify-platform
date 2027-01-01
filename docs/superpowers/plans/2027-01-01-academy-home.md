# Plan: the academy moves to synergify.com

Design: `docs/superpowers/specs/2027-01-01-academy-home-design.md`. Texts: `2027-01-01-academy-home-copy.md` beside it.
Executor: Codex, one task after another in one branch. Review: another model family per task where marked, and for the
whole branch at the end. The controller commits, merges and does the cutover.

| # | Package | Done when |
|---|---|---|
| 1 | Shell addresses: English at `/`, Russian at `/ru/`, English page names | every shell page builds at its new address in both languages; no old shell address in `academy/` |
| 2 | Course addresses and the domain: registry, care, course packs, platform Worker, deploy | the three courses build and merge at `/silence`, `/retreat`, `/one-to-one`; a guard test finds no retired address |
| 3 | Open entry and house rules | lessons of "The Silence" open with no sign-in; no "closed school" copy |
| 4 | Dawn look for the shell | tokens, Forum and Geologica, mark, DESIGN.md; contrast under test |
| 5 | Home page and the next circle | both languages match the copy file; no date, future date and past date under test |
| 6 | Home Worker: circle sign-up, explicit routes, mail logo | `/api/subscribe` unchanged; `/api/circle` under test |
| 7 | Masters' entrance | both languages; the form reaches the care desk as its own topic |
| 8 | PRD and docs | PRD section 11 of the design applied; READMEs name the new addresses |

After the packages, by the controller: section 9 of the design (mail lists, preview, cutover, production check, links in
other projects, old address off last), then texts into Logos Foundry.

Rulings:
- The owner's words «исполнение отдай кодексу» are taken as the one `go`. Cost if wrong: nothing is live before the
  cutover, the branch can be dropped.
- Mail list ids and the Google callback are configuration. Code ships before they exist and fails with a clear message,
  not silently. Cost if wrong: the form says "did not go through" until the id is set.
