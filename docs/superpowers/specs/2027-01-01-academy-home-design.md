# Starseed Academy moves to synergify.com: design

Status: approved by the owner on 2027-01-01 («да исполнение отдай кодексу свою квоту береги»). Date: 2027-01-01.
Mockups (private to the owner): design canvas "Starseed Academy home, three directions", boards **1. Dawn** and
**Masters entrance**. The boards "Circle" and "Dragon" are rejected.
Full texts in both languages: `2027-01-01-academy-home-copy.md`.

## 1. Intent

The academy is the main product. The course "Tochka Sborki" did not take off as a separate product, and today it is the
locked door in front of the academy. The home page of synergify.com is a Russian-only umbrella page that sends people
elsewhere.

The mission, in the owner's words (2026-12-31):

> «мой миссия это встреча вновь прибывших работников света, с других звёздных систем, они же starseeds, чтобы они быстро
> могли похватить суть данной точки координат во времени и пространстве, сориентировались по накопленным остаткам
> эзотерических знаний и быстро нашли свою стаю, свои supernatural способности и пристили к исполнению взятых на себя
> миссий переходного периода этой солнечной системы. единое название Synergema Authentica Starseed Holon Academy. ИИ
> здесь всего лишь вспомогательная технология»

Every page answers one question of a person who has just landed: where am I, who is here with me, what do I do next.

## 2. What the owner decided

| # | Decision | Words |
|---|---|---|
| D1 | English is the default language | «по умолчанию английский язык» |
| D2 | One name: Synergema Authentica Starseed Holon Academy | «единое название …» |
| D3 | The live circle is the backbone | «1» |
| D4 | The whole academy moves to synergify.com; the old address goes off with no redirect | «2 + старый адрес без переадресации» |
| D5 | Subscription, mail logo and sign-in may be rebuilt on the way | «можешь переделать все три по дороге» |
| D6 | The masters' entrance follows the frame of the owner's deck | «возьми каркас для входа мастеров» |
| D7 | No founder pedestal: the owner is one master among equals | «я тоже хочу растворится в академии как мастер» |
| D8 | Look: Dawn, without the ring of seats | «1», then «без круга с местами» |

## 3. Goals, non-goals, anti-goals

**Goals**
1. A visitor at synergify.com understands on the first screen that this is a meeting place for starseeds, and can sign up
   for the next circle there.
2. All courses, tools and trainers are open without finishing another course first.
3. A master can read the terms and write to the academy.
4. Nothing in the live product still points at the old address.

**Non-goals**
- Voice or video inside our own products. The circle runs on an ordinary video call.
- New courses, and new lessons in old courses.
- Changing how the Tochka Sborki course works. It stays at ai.synergify.com as a tool for those who want it.
- Payments, and a catalogue of retreats or venues.
- Accounts for masters.

**Anti-goals** (failure even if everything works)
- A promise of abilities, healing or income. Abilities are "explored and trained, not promised".
- Invented people, reviews, dates or numbers. An empty seat is shown as empty.
- A founder block, a portrait or a guru tone.
- AI as the selling point.
- Paid access to a course.

## 4. Approaches

**How the site reaches synergify.com**

| Way | Trade-off |
|---|---|
| **A. The existing Pages project gets the domain synergify.com; the small home Worker keeps only its own paths** (chosen) | No new hosting, no extra hop, the same build pipeline. Needs a careful order of steps (section 9) |
| B. The home Worker stays in front and proxies every page | Easy switch, but one more failing part on every request, for ever |
| C. Rebuild everything as one Worker with static files | Cleanest in the long run; rewrites the whole deploy for no visible gain |

Chosen by the agent: the owner handed over the "how". **A** is the smallest change that gives the full result.

**How far English-first goes**

| Way | Trade-off |
|---|---|
| **A. Flip the shell: English at `/`, Russian at `/ru/`. Courses keep their inner scheme: Russian at `/<course>/`, English at `/<course>/en/`** (chosen) | The shell always links to the right language. Russian is still the root inside a course |
| B. Flip the course engine too | Touches the engine, four courses, the mirror, letters and sign-in redirects. Also moves live Tochka Sborki addresses |

**B** becomes a backlog row if A bothers people.

## 5. What a visitor gets

### 5.1 Home (`/`, `/ru/`)

Board "Dawn", top to bottom:
1. Full name, menu: The path, Masters, House rules, Русский.
2. "You have landed." One sentence, one button "Join the next circle". Beside it the address: Earth, third planet of the
   Sun, Orion Arm, Milky Way, Local Group of galaxies, and today's date in the visitor's own time zone.
3. The path, five bands from night to day: Arrive, Get your bearings, Find your pack, Train your abilities, Take up your
   mission.
4. The next circle: date, what happens, email field.
5. Open today: The Silence Where You Can Hear, A Retreat From Both Sides, One to One and Beyond, Trainers. Below them one
   quiet line "More tools" leads to the tool shelf; Tochka Sborki is there.
6. Masters: Alexander (attention practice, one-to-one work, tools), then open seats: astrology, shamanic traditions,
   energy and healing. Link "Bring your craft".
7. House rules in four lines, link to the full page.

The Russian page is written for a Russian reader, not translated word by word. Its headline is «С прибытием на Землю.»:
it carries the same idea and needs no grammatical gender.

### 5.2 The circle

- Every second week, one hour, on a video call, in English. A master opens it, each person speaks once, then open talk.
  Camera off is fine.
- One config file holds the next date: start time with time zone, or "not set". The page shows the date in the visitor's
  time zone. With no date, or a date in the past, it says "The date comes by letter" and the form still works. A stale
  date can never stay on the page.
- The form adds the address to a **new, separate** mailing list "Circle" (one for English, one for Russian), with a
  confirmation letter. The people on the old lists are not moved.
- The circle itself is in English for everyone. The Russian page says so; people who sign up there get the same circle
  and letters in Russian.
- The call link goes out by letter, sent by hand for the first three circles. Automation waits for the decision after
  the third circle.
- Between circles the pack stays in a pitch room. The invitation is in the letter after the circle, not on the site:
  pitch is by invitation and for adults.
- The existing Telegram chat stays as the chat for Russian speakers. It is linked from the Russian page only, and the bot
  works as today.

### 5.3 Masters' entrance (`/masters/`, `/ru/masters/`)

Board "Masters entrance": equals not followers; knowledge is not sold in steps; no promises we cannot keep; four ways in
(craft, retreat, place, code or translation); you bring / the academy brings; six retreat deals; "Shall we co-create?"
with three steps and a form.

The form goes through the existing care desk as a new topic "I want to lead here". It gives the owner a letter and the
sender an automatic answer with the response time already in the care config. No new table.

**Needs the owner's word, see section 11:** the page says a guest master builds and leads their own course.

### 5.4 Everything open

The course "The Silence Where You Can Hear" loses both locks: the finished Tochka Sborki and the sign-in. The other two
academy courses are already open. Sign-in stays available for people who want their progress saved. Admissions already
granted stay in the database, and the code that grants them stays for the Tochka Sborki certificate. Every text that
says "closed school", "the door" or "first finish" is rewritten.

### 5.5 Names and addresses

The old addresses die anyway, so this is the one free moment to give pages English names. The same names work under
`/ru/`.

| Now | New |
|---|---|
| `/praktika` | `/silence` |
| `/retrit` | `/retreat` |
| `/odin-na-odin` | `/one-to-one` |
| `/trenazhery` | `/trainers` |
| `/instrumenty` | `/tools`, with English names for every tool page |
| `/pravila` | `/rules` |
| `/zabota` | `/care` |

Retired names: S.A.S.H.A., «Школа синергемы», "Synergify" as the name of the school. Synergify stays only as the address.
Course identifiers in the database and in the registry (`living-practice`, `retreat`, `one-to-one`) do not change, so
progress saved under a sign-in survives. Progress, trainer results and tool drafts kept only in the browser do **not**
move to the new address. This is accepted: in the owner's words nobody uses any of it now.

### 5.6 House rules

The twelve rules stay. Two of them need one more sentence, because masters now open circles and lead paid retreats:
- "The calendar sets the topic, not the facilitator": the topic of a circle is announced in advance, whichever master
  opens it.
- "Roles rotate, and no one is paid for them": masters take turns, and nobody is paid for a circle or a course. A retreat
  is a separate agreement between its leader and the venue, outside the academy.

The word "school" becomes "academy". The AI passage stays: it protects people from depending on a voice in the pocket.

## 6. Look

- **Colour:** night `#161A3F`, indigo `#2A2F6B`, violet `#4B4A9C`, berry `#A94A6C`, apricot `#F6A76C`, dawn `#FFD98F`,
  button yellow `#FFD66B`, day `#EAF2FF` and `#DCE7FB`, white.
- **Type:** Forum for headings, Geologica for text. Both have Cyrillic and an open licence; the files live in the repo,
  the page makes no outside request for fonts.
- **One bold thing:** night turns into day as you walk the path. Everything else stays quiet. No other motion.
- Yellow and apricot never carry text on a light ground. Text contrast meets WCAG AA.
- The new look covers the whole shell: home, masters, rules, care, tools, trainers. Courses keep their own skins.
- The white dragon leaves the home page. The mark of the academy is an orbit with one yellow dot, used for the favicon
  and the mail logo.
- `academy/DESIGN.md` is rewritten. It cancels the 2026-08-07 rules "a closed school" and paper/ink/gold, and keeps "no
  marketing grammar", "no acronym", "no theme switch".

## 7. Subscription, mail logo, sign-in

- **Subscription:** the address `synergify.com/api/subscribe` and its contract stay as they are, because the blog form on
  mamaev.coach uses it. The circle form uses the same Worker with its own list. The bot trap stays.
- **Mail logo:** the new mark replaces the old drawing at the same address `/bimi-logo.svg`, so DNS does not change.
- **Sign-in:** the code stays. What changes is the list of allowed addresses, and the course addresses that come from
  the registry. Sessions already cover the whole synergify.com. Google sign-in also needs the new callback address in the
  owner's Google Console. Until it is there, the academy shows sign-in by letter only.

## 8. Constraints

- Public repo: no personal data, internal addresses or private numbers.
- RU and EN change in one commit. `LMS/registry.json` stays the only source of course names and addresses.
- Push to main deploys to production. The home Worker is deployed by hand, as today.
- Works at 390 px and 1440 px, with a keyboard, and with reduced motion. Checked in Chrome, then Firefox (Camoufox).
- Texts of the home and the masters' page are registered in Logos Foundry after release.

## 9. Order of the move

The order matters: a wrong step breaks the blog form on mamaev.coach.

1. The home Worker gets explicit routes for `/api/subscribe`, `/api/circle` and `/bimi-logo.svg`, and still serves the
   old page.
2. Accounts are prepared: two Circle lists in the mail service, the Google callback. Pages gets the domain synergify.com.
   Nothing changes for visitors: the Worker still answers first.
3. The new build goes to a **preview** address of the same Pages project and is checked there. Production is untouched.
4. Cutover, in one go: merge to main, the platform API gets the route `synergify.com/api/*`, then the home Worker drops
   `synergify.com/*`. The old page names stop working here. A gap of some minutes is accepted and not announced.
   Rollback: previous Worker routes, previous Pages deployment, previous platform Worker.
5. Check on production: every page in the sitemap, sign-in by letter, course progress, the circle form, the masters'
   form, the blog form on mamaev.coach, the mail logo.
6. Links in other projects are changed (mamaev.coach and the lab's own materials).
7. Only then academy.synergify.com is switched off: domain, API route and DNS record. No redirect.

A test fails the build if the old address or a retired page name appears in product code or lessons. Dated specs and logs
are history and keep the old address.

## 10. Success

Decided after **three circles**, not before:
- **Keep:** people who are not friends of a master come, and some of them come back to a second circle.
- **Rethink:** three circles in a row with no newcomer. Then the problem is how people find us, not the page.

Counted without trackers: size of the Circle list, people per circle, people who return, letters from masters. The host
notes the numbers by hand.

## 11. Changes to the PRD, approved together with this document

1. First user: a starseed who has just arrived. The second: a master. A Tochka Sborki learner comes after them.
2. New goal: the live circle, with the keep / rethink rule above.
3. **Guest masters may lead whole courses.** Today the PRD allows them only modules inside existing courses. The owner
   still merges every course after green checks.
4. The entry is open: admission through Tochka Sborki is no longer a requirement.

## 12. Left to the builder

File layout, component split, exact English names of the tool pages, the format of the circle config and the roster, how
the two forms show errors, whether the date script runs without a framework. Not left: texts on the boards, the order in
section 9, the anti-goals.

## 13. Open

- Date, time and time zone of the first circle. Does not block the build: the page works with "not set".
