
# 📄 Data Contracts & System Architecture

## 1. Cloudflare Ecosystem & Deployment Contracts

All Team Wow frontend web applications are hosted on **Cloudflare Pages** under the same standard deployment pattern:

| Project Name                 | Production URL                           | Local Repository Path                    | Deploy Command                                                      |
| :--------------------------- | :--------------------------------------- | :--------------------------------------- | :------------------------------------------------------------------ |
| **tw-launchpad**       | `https://tw-launchpad.pages.dev`       | `...\TW-Homepage`                      | `npx wrangler pages deploy . --project-name tw-launchpad`         |
| **driver-rewards**     | `https://driver-rewards.pages.dev`     | `...\Driver_Rewards`                   | `npx wrangler pages deploy public --project-name driver-rewards`  |
| **teamwow-assets**     | `https://teamwow-assets.pages.dev`     | `...\Team_Wow_Assets`                  | `npx wrangler pages deploy public --project-name teamwow-assets`  |
| **tw-career-path**     | `https://tw-career-path.pages.dev`     | `...\LMS_Git\TW-Career-Path`           | `npx wrangler pages deploy . --project-name tw-career-path`       |
| **tw-staffing**        | `https://tw-staffing.pages.dev`        | `...\Staffing_Git\TW-Staffing-Tracker` | `npx wrangler pages deploy . --project-name tw-staffing`          |
| **tw-do-tracker**      | `https://tw-do-tracker.pages.dev`      | `...\Staffing_Git\TW-DO-Tracker`       | `npx wrangler pages deploy . --project-name tw-do-tracker`        |
| **tw-catering-hub**    | `https://tw-catering-hub.pages.dev`    | `...\tw-catering-hub`                  | `npx wrangler pages deploy public --project-name tw-catering-hub` |

### What is a "Deployment"?

A **deployment** takes your local source files (HTML, CSS, JavaScript, images, and fonts from the project's build directory) and uploads them to Cloudflare's global content delivery network (CDN). Once uploaded:

1. Cloudflare distributes copies to edge data centers worldwide.
2. The site is immediately accessible at its `*.pages.dev` address.
3. Every project follows standard Wrangler CLI deployment patterns.

---

## 2. Global Asset Hub (`teamwow-assets`)

The central repository for shared design tokens, Domino's fonts, and brand assets:

- **Base CDN URL:** `https://teamwow-assets.pages.dev`
- **Master CSS:** `https://teamwow-assets.pages.dev/brand_master.css` (Canonical styles, headers, typography, buttons, modals, footers)
- **Universal Portals Drawer & Welcome Modal:** `https://teamwow-assets.pages.dev/portals_drawer.js?v=3` (Self-contained slide-out drawer on desktop, 4-column pull-up sheet on mobile, keyword search, and `"What's New"` modal)
- **Legacy LMS CSS:** `https://teamwow-assets.pages.dev/LMS_Global_Styles.css`
- **Images:** `https://teamwow-assets.pages.dev/image/<filename>.png`
- **Fonts:** `https://teamwow-assets.pages.dev/fonts/<fontname>.ttf`

### Universal Portals Drawer & `"What's New"` Contract (`portals_drawer.js`):

- **Trigger Convention:** Standard header button `#tw-portals-trigger-btn` (`.header-portals-btn`) invokes `window.openPortalsDrawer()`. Never injected into `tw-launchpad` or `tw-catering-hub`.
- **Search Matching:** Driven by programmed `keywords` lists + card titles/audiences/markets (`applyDrawerSearch`); requires all query words to match. `wow-way-training` strictly represents **New Hires** (not MIT classes).
- **`"What's New"` Welcome Modal & Suppression Rules:**
  - **Persistence:** `localStorage` key `tw_whats_new_portals_v1` (when `"Don't show this again"` is checked) and per-session `sessionStorage` key `tw_whats_new_portals_session_v1`.
  - **Strict Exclusions (`isWhatsNewEligiblePage`):** Never auto-displays on trainee/form/admin/directory routes (`wow_way_`, `learning_hub`, `lms_dashboard`, `pos_simulator`, `/modules`, `orientation`, `completion`, `catering`, `admin`, `tw-launchpad`) or when `#trainerPinOverlay`, `#updateModal`, or `#pushSetupModal` is already open.

### Master Typography Contract & Fallback Protection:

- **Unified 5-Weight Condensed Family:**
  1. `Header1` / `ExtraBlack` / `PizzaPress`: `Dominos Sans Header 1.ttf` (Display / Hero)
  2. `Header2` / `ExtraBold`: `Dominos Sans Header 2.ttf` (Primary Headings & Section Dividers)
  3. `Subhead1` / `OneDotCd-Bold`: `Dominos Sans Subhead 1.ttf` (Action CTAs & Pill Buttons)
  4. `Subhead2`: `Dominos Sans Subhead 2.ttf` (Labels, Badges & Chips)
  5. `Condensed` / `OneDotCd`: `Dominos Sans Body Condensed.ttf` (UI Body & Form Data)
- **No Synthetic Bolding:** All `@font-face` definitions MUST declare `font-weight: normal;`. Heading elements (`h1`, `h2`, `h3`) must explicitly declare `font-weight: normal !important;` to override browser user-agent bold defaults (which cause synthetic font distortion or fallback to generic Arial).
- **Outlier Fonts:** `Dominos Sans Body Compact` is retired and strictly prohibited from condensed UI. `Sans Body` and `Sans Body Bold` are permanently retired.

---

## 3. Driver Rewards D1 Database Schemas (`driver_rewards_d1`)

### Table: `active_roster`

Stores verified active employees from weekly roster syncs.

```sql
CREATE TABLE IF NOT EXISTS active_roster (
    driver_key TEXT PRIMARY KEY,       -- Format: FIRSTNAME_LASTNAME (uppercase, e.g. INES_SERRAO)
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    store TEXT NOT NULL,              -- 4-digit store number (e.g. 6784)
    market TEXT NOT NULL,             -- Dallas, Denver, El Paso, LA
    role TEXT NOT NULL,               -- Driver, Assistant Manager, General Manager
    status TEXT DEFAULT 'ACTIVE',     -- ACTIVE or TERMINATED
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### Table: `driver_ledger`

Stores historical points transactions, split-shift aggregates, and prize redemptions.

```sql
CREATE TABLE IF NOT EXISTS driver_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    driver_key TEXT NOT NULL,
    driver_name TEXT NOT NULL,
    store TEXT NOT NULL,
    market TEXT NOT NULL,
    period TEXT NOT NULL,             -- e.g. P2_2026, P13_2025
    trips INTEGER DEFAULT 0,
    drivescore REAL DEFAULT 0.0,
    points_earned INTEGER NOT NULL,   -- Positive for rewards, negative for redemptions
    description TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### Table: `prize_redemptions` (Planned)

Tracks prize redemption orders and DO fulfillment status.

```sql
CREATE TABLE IF NOT EXISTS prize_redemptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    driver_key TEXT NOT NULL,
    store TEXT NOT NULL,
    market TEXT NOT NULL,
    do_name TEXT NOT NULL,
    item_name TEXT NOT NULL,
    points_spent INTEGER NOT NULL,
    status TEXT DEFAULT 'Pending',    -- 'Pending', 'Ordered', 'Purchased Locally', 'Delivered'
    redemption_date TEXT NOT NULL,
    fulfilled_date TEXT,
    notes TEXT
);
```

---

## 4. Team Wow Staffing & Career Path D1 Database (`tw-team-data`)

Database backing `tw-dallas-staffing.pages.dev` and `tw-career-path.pages.dev`:

### Table: `training_classes`

Stores upcoming and historical training class sessions (NTO and MIT).

```sql
CREATE TABLE IF NOT EXISTS training_classes (
    id TEXT PRIMARY KEY,                       -- e.g. '20261006-11-Lea'
    market TEXT NOT NULL DEFAULT 'Dallas',     -- 'Dallas', 'Denver', 'Virtual'
    program TEXT NOT NULL DEFAULT 'MIT',       -- 'MIT' | 'NTO'
    name TEXT NOT NULL,                        -- Course Name (e.g. 'Leading the Shift')
    level INTEGER DEFAULT 1,                   -- 1, 2, 3
    class_date TEXT NOT NULL,                  -- 'M/D/YYYY'
    start_time TEXT NOT NULL,                  -- e.g. '11:00 AM'
    end_time TEXT NOT NULL,                    -- e.g. '1:00 PM'
    trainer TEXT DEFAULT '',                   -- Trainer Name (Amanda, Chris, Kevin, etc.)
    location TEXT DEFAULT 'McKinney',          -- 'McKinney', 'Mesquite', 'Virtual'
    meet_link TEXT DEFAULT '',                 -- Virtual class link if applicable
    spots_total INTEGER DEFAULT 15,
    spots_taken INTEGER DEFAULT 0,
    open_date TEXT DEFAULT '',                 -- Enrollment window start
    close_date TEXT DEFAULT '',                -- Cutoff date for enrollees
    is_active INTEGER DEFAULT 1,               -- 1 = Open, 0 = Concluded/Cancelled
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

### Table: `class_registrations`

Stores expected roster / candidates registered online for class sessions.

```sql
CREATE TABLE IF NOT EXISTS class_registrations (
    id TEXT PRIMARY KEY,                       -- UUID
    class_id TEXT NOT NULL,                    -- Foreign key to training_classes.id
    candidate_id TEXT DEFAULT '',              -- Optional link to onboarding / employee ID
    candidate_name TEXT NOT NULL,
    store_num TEXT NOT NULL,
    position TEXT DEFAULT '',
    phone TEXT DEFAULT '',
    email TEXT DEFAULT '',                     -- Candidate email for confirmation & reminders
    status TEXT DEFAULT 'Confirmed',           -- 'Confirmed', 'Attended', 'Absent', 'Completed'
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(class_id) REFERENCES training_classes(id) ON DELETE CASCADE
);
```

### Table: `mit_attendance_records`

Ground-truth attendance log populated when attendees submit completion forms or check in.

```sql
CREATE TABLE IF NOT EXISTS mit_attendance_records (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp TEXT DEFAULT CURRENT_TIMESTAMP,
    candidate_name TEXT NOT NULL,
    candidate_id TEXT DEFAULT '',
    do_name TEXT DEFAULT '',
    store_num TEXT NOT NULL,
    attendance_date TEXT NOT NULL,
    class_name TEXT NOT NULL,
    level INTEGER DEFAULT 1,
    market TEXT NOT NULL DEFAULT 'Dallas',
    delivery_mode TEXT DEFAULT 'In-Person',
    trainer_name TEXT DEFAULT '',
    source_tab TEXT DEFAULT 'Form Responses', -- 'Form Responses', 'D1_Live', 'Old Roster'
    is_active_employee INTEGER DEFAULT 1,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. API Endpoints Reference

### Driver Rewards API (`Driver_Rewards/functions/api/rewards.js`)

- `GET /api/rewards?action=search&q=<name>`: Searches active drivers and returns total points.
- `GET /api/rewards?action=driver_detail&key=<driver_key>`: Returns full ledger history for a specific driver.
- `GET /api/rewards?action=manager_summary&market=<market>&store=<store>`: Returns store/market leaderboard for active employees.

### Staffing & Training API (`Staffing_Git/TW-Staffing-Tracker/functions/api/staffing.js`)

- `GET /api/staffing?action=getMitClasses&market=<market>`: Fetches active classes with live spot counts.
- `POST /api/staffing` (`action: "registerMitCandidate"`): Registers candidate, increments spots taken, and triggers confirmation email.
- `POST /api/staffing` (`action: "saveMitClass"`): Creates or updates class sessions (from Admin Hub).
- `POST /api/staffing` (`action: "saveMitAttendance"`): Updates registration status (`Attended`, `Absent`, `Completed`).
- `GET /api/staffing?action=getMitAttendanceHistory&q=<query>`: Queries completed training records for candidates/stores.
- `POST /api/staffing` (`action: "sendMitMorningReminders"`): Dispatches morning reminder emails for today's classes.
- `POST /api/staffing` (`action: "sendMitTrainerRosters"`): Dispatches finalized attendee roster to assigned trainer after signups close.

### Wow Way Training API (`TW-Career-Path/functions/api/wow-way-training.js` / `/api/lms`)

- `POST /api/wow-way-training?action=login`: Authenticates trainee against `employees` table in `tw-team-data` with Apps Script fallback.
- `POST /api/wow-way-training?action=update`: Records module completion, score, time spent, mistakes, and game scores to `lms_module_tracking` (preserving high-water marks).
- `GET /api/wow-way-training?action=verifyTrainerPin&pin=<pin>&module=<module>`: Verifies 4-digit trainer authorization PIN with role & store/market RBAC scoping (`traineeStore`, `traineeMarket`). Universal access for Execs/Admins; market-wide access for DOs & Market Trainers; store-scoped for store GMs/runners. Blanket exec bypass retired (all staff use individual credentials). Client modals enforce a 3-attempt / 3-minute rapid-fire lockout.
- `POST /api/wow-way-training` (`action: "registerTrainerPin"`): Native registration/update of 4-digit Trainer PIN in D1 `trainer_credentials` table. Disallows trivial/sequential PINs (`0000`, `1234`, etc.) and rejects duplicate collisions with an opaque error (`"This is not a valid option. Please choose a different 4-digit PIN."`) to prevent credential probing. Auto-activates `is_wow_way_trainer = 1`.
- `POST /api/wow-way-training` (`action: "feedback"`): Submits LMS bug reports/support tickets to `lms_support_tickets` in D1 and dispatches email alerts.

### Support Ticket System & Resolution API (Google Apps Script & Cloudflare D1)

Support tickets and bug reports from `lms_feedback.js` flow to two backends:

1. **Google Apps Script (`LMS_Git/Code.js`)**: Primary resolution & email dispatch engine. Directly reads/updates the central `Beta_Feedback` Google Sheet and manages Gmail thread replies with CCs.
   - **Base URL**: `https://script.google.com/macros/s/AKfycbyRM9OqqGMhDmrssDQ3MMEleWEsWbYra9xtuwlJJYLct4WeBA5j15B53Bzcmla54Pcfig/exec`
   - **Active Deployment ID**: `AKfycbyRM9OqqGMhDmrssDQ3MMEleWEsWbYra9xtuwlJJYLct4WeBA5j15B53Bzcmla54Pcfig`
2. **Cloudflare D1 (`lms_support_tickets` table)**: Edge cache & historical ticket ledger.
   - **Base URL**: `https://tw-career-path.pages.dev/api/wow-way-training`

#### 1. Pull Open Tickets (`action=getTickets`)

- **Method**: `GET`
- **URL**: `https://script.google.com/macros/s/AKfycbyRM9OqqGMhDmrssDQ3MMEleWEsWbYra9xtuwlJJYLct4WeBA5j15B53Bzcmla54Pcfig/exec?action=getTickets&limit=10&status=Open`
- **Parameters**:
  - `action`: `getTickets` (or `getRecentTickets`)
  - `limit`: Number of tickets to retrieve (default: `15`)
  - `status`: Status filter (`Open`, `Resolved`, or omitted for all)
- **Response Shape**:
  ```json
  {
    "success": true,
    "count": 1,
    "tickets": [
      {
        "row": 84,
        "ticketId": "WOW-8468",
        "timestamp": "10/17/2026 5:01 PM",
        "name": "Kam Dove",
        "store": "8791",
        "email": "8791@team-wow.com",
        "employeeId": "gquiroga74",
        "traineeFirstName": "Gabriel",
        "market": "dallas",
        "pageLocation": "POS_Simulator_Stage_2 (Step 90)",
        "category": "Support & Bug Report",
        "comments": "number pad on sodas not working",
        "status": "Open",
        "resolvedAt": "",
        "resolutionNotes": ""
      }
    ]
  }
  ```

#### 2. Resolve & Dispatch Ticket (`action=resolveTicket`)

- **Method**: `GET` or `POST`
- **Parameters**:
  - `ticketId`: Ticket ID to resolve (e.g. `WOW-8468`, case-insensitive).
  - `notes`: Full resolution text explaining fix/guidance to the reporter.
  - `alsoResolveTicketId` *(optional)*: Secondary ticket ID to mark resolved simultaneously if duplicate.
  - `showTicketId` *(optional)*: Pass `"false"` to suppress ticket ID tag in subject/header.
  - `skipEmail` / `silent` *(optional)*: Pass `"true"` to resolve in Sheet without sending an email.
  - Fallbacks *(optional)*: `email`, `name`, `store`, `page` if missing in the Sheet row.
- **Automated Backend Behavior**:
  - Updates `Beta_Feedback` Sheet row status to `Resolved`, timestamps `resolvedAt`, and writes `resolutionNotes`.
  - Threads the reply into the existing Gmail submission thread.
  - Automatically CCs Bobby (`bhamill@team-wow.com`), Mike (`mjacobs@team-wow.com`), and store GM (`<store>@team-wow.com`).
  - Standardized email sign-off: strictly `The Wow Way Training Design & Development`.
- **Known Limitation & Critical Encoding Rule**:
  > [!CAUTION]
  > **Never construct `resolveTicket` query strings manually in PowerShell.** PowerShell mangles URL encoding, spaces, and punctuation in long resolution notes. Always use Python with `urllib.parse.urlencode()`.
  >

#### 3. Ready-to-Run Assistant Python Snippets

**Quick Pull Open Tickets:**

```python
import urllib.request, json
url = "https://script.google.com/macros/s/AKfycbyRM9OqqGMhDmrssDQ3MMEleWEsWbYra9xtuwlJJYLct4WeBA5j15B53Bzcmla54Pcfig/exec?action=getTickets&limit=5&status=Open"
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
with urllib.request.urlopen(req) as resp:
    data = json.loads(resp.read().decode("utf-8"))
    for t in data.get("tickets", []):
        print(f"[{t['ticketId']}] {t['name']} (Store {t['store']}): {t['comments']} ({t['pageLocation']})")
```

**Dispatch Resolution (After User Approval):**

```python
import urllib.request, urllib.parse, json
base = "https://script.google.com/macros/s/AKfycbyRM9OqqGMhDmrssDQ3MMEleWEsWbYra9xtuwlJJYLct4WeBA5j15B53Bzcmla54Pcfig/exec"
params = {
    "action": "resolveTicket",
    "ticketId": "WOW-XXXX",
    "notes": "Your approved resolution notes here."
}
url = f"{base}?{urllib.parse.urlencode(params)}"
req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
with urllib.request.urlopen(req) as resp:
    result = json.loads(resp.read().decode("utf-8"))
    print("Resolution status:", result.get("success"), result.get("emailResult"))
```

## 6. Module State & Client Interaction Contracts

### 6.0 Day 1 Module 1: Intro & System Setup

- **Module Identifier:** `'Day 1 Mod 1'`
- **Target Container:** `TW-Career-Path/LMS_Files/Modules/module1.html` (embedded into `wow_way_day1.html#mod1`)
- **Layout Architecture:** Zero-scroll desktop constraint (`1536 × 729`), 820px presentation card with `var(--crust-base)` canvas and framed bottom footer (`.classroom-card-footer`).
- **Title & Video Layout Standard:**
  - Header title (`WELCOME TO TEAM WOW!`) uses standardized `.slide-center-title` (`Header1`, 1.55rem) anchored at the top (`10.0px` from card top).
  - Native 16:9 player box (`640px × 360px`) is vertically centered in the body area below the title, maintaining balanced breathing room without black pillarbox bars.
- **Completion Flow:** Step 1 (Welcome Video with anti-scrub & watchdog) → Step 2 (3-Question Knowledge Check) → Step 3 (Store Tour prompt & trainer PIN authorization).

### 6.1 Day 1 Module 2: Customer Service Basics & Uniform Explorer

- **Module Identifier:** `'Day 1 Mod 2'`
- **Target Container:** `TW-Career-Path/LMS_Files/Modules/module2.html` (embedded into `wow_way_day1.html#mod2`)
- **Layout Architecture:** Zero-scroll desktop constraint (`1536 × 729`), unified 1,140px classroom card (`var(--crust-base)`) matching Modules 3 & 5, with 2-column video selection library and standardized Domino's `Header1` title (`CUSTOMER SERVICE BASICS`). Thumbnail containers widened to 165px to prevent title graphics cropping.

#### `session_state` JSON Schema (`lms_module_tracking.session_state`):

```json
{
  "completedVideos": [1, 2, 3, 4, 5, 6, 7],
  "videoStates": {
    "1": { "completed": true, "maxTimeWatched": 142.5, "duration": 142.5 },
    "2": { "completed": true, "maxTimeWatched": 218.0, "duration": 218.0 },
    "3": { "completed": true, "maxTimeWatched": 95.2, "duration": 95.2 },
    "4": { "completed": true, "maxTimeWatched": 110.1, "duration": 110.1 },
    "5": { "completed": true, "maxTimeWatched": 88.4, "duration": 88.4 },
    "6": { "completed": true, "maxTimeWatched": 134.0, "duration": 134.0 },
    "7": { "completed": true, "maxTimeWatched": 180.0, "duration": 180.0 }
  },
  "uniformParts": {
    "video": true,
    "lookbook": true,
    "posterItems": ["hat", "shirt", "apron", "name_tag", "pants_belt", "shoes"]
  },
  "quizPassed": true,
  "attempts": 1
}
```

#### Card Visual & Interaction Standards:

1. **Left Status Stripe (Mandatory Token Standards):**
   - **Unwatched Card:** `border-left: 5px solid var(--brand-red)` (`#ff0000`).
   - **Completed Card:** `border-left: 5px solid var(--brand-blue)` (`#0090e2`).
   - **Perimeter Border:** `1.5px solid var(--crust-med)` (`#f0decc`).
   - **Color Ban:** Strict ban on non-brand `#28a745` green borders or status indicators anywhere in the module.
2. **Completed Check Badges:**
   - Official high-contrast CDN asset: `https://teamwow-assets.pages.dev/image/custom-emojis/check_badge_blue.png`.
   - Accompanied by micro pop-in animation (`animation: badgePopIn 0.35s cubic-bezier(0.175, 0.885, 0.32, 1.275)`).
3. **Anti-Scrubbing Policy:**
   - Vimeo Player API `timeupdate` monitors forward movement against `maxTimeWatched`.
   - Forward skips exceeding `+2.0s` trigger instant seek back to `maxTimeWatched`.
   - Interactive modal checkpoints (e.g. Uniform Lookbook at 200s, Interactive Poster at 218s) require hoisted enforcement: if student scrubs forward to or past trigger timestamps, the video resets back to `maxTimeWatched` and modal trigger is blocked until natural playback reaches the timestamp.
   - `seeking` and `seeked` events lock UI to prevent frame race conditions.
4. **Admin Mode Bypass:**
   - Admin override is **strictly URL parameter driven**: `?admin=true`.
   - Never persist admin bypass into `localStorage` (`localStorage.setItem('tw_admin_mode')` is prohibited) to avoid leaving production learner devices permanently unlocked.

---

### 10.2 Day 1 Module 3: Menu Overview & Menu Arcade

- **Module Identifier:** `'Day 1 Mod 3'`
- **Target Container:** `TW-Career-Path/LMS_Files/Modules/module3.html` & `module3_game_lobby.html` (embedded into `wow_way_day1.html#mod3`)
- **Layout Architecture:** Fixed presentation canvas (`max-width: 1140px; height: calc(100vh - 120px); min-height: 520px;`) with zero-scroll internal budgets.
- **Strict Device Scope:** Desktop & store training laptops only. Mobile is 100% blocked via `STORE LAPTOP REQUIRED` screen.

#### `session_state` JSON Schema (`lms_module_tracking.session_state`):

```json
{
  "slidesCompleted": true,
  "visitedCrustTabs": ["overview", "sizes", "cuts"],
  "arcadeScores": {
    "game_1_score": 100,
    "game_2_score": 95,
    "game_3_score": 100,
    "game_4_score": 90,
    "arcade_total": 385
  },
  "gamesCompleted": 4,
  "requiredGamesCount": 3,
  "passed": true,
  "completedAt": "2026-10-09T18:00:00Z"
}
```

#### Content & Catalog Rules:

1. **Domino Crust Overview Rule:**
   - Description on Crust Overview card: Strictly `"Crispy Detroit Style Parmesan crust."`
   - Restriction `"3 toppings max"` belongs strictly on the **Size Constraints** tab under the Domino™ size box and rule callout.
2. **Arcade Drills Architecture & Mini-Game Catalog:**
   - **Game Lobby:** `TW-Career-Path/LMS_Files/Modules/module3_game_lobby.html`
   - **Game 1 (Pizza Matcher):** `TW-Career-Path/LMS_Files/Modules/module3_game.html`
   - **Game 2 (POS Tab Finder):** `TW-Career-Path/LMS_Files/Modules/module3_tab_finder.html`
   - **Game 3 (Menu Jeopardy):** `TW-Career-Path/LMS_Files/Modules/module3_jeopardy.html`
   - **Game 4 (Perfect Pairs):** `TW-Career-Path/LMS_Files/Modules/module3_perfect_pairs.html`
3. **Arcade Viewport & Display Contract:**
   - **Target Viewport:** Desktop & store training laptops strictly constrained to `1536 × 729` inner viewport.
   - **Zero-Scroll Policy:** No vertical scrolling permitted inside mini-game viewports. Layouts must budget for the portal header (~64px), portal footer (~45px), and classroom frame padding.
   - **Round Progression:** Multi-round drills feature a polite 3-second auto-advancing reading window between rounds with an optional skip button (`[Next Round →]`).
   - **Scorecard Scoping:** The Master Arcade Scorecard is displayed strictly inside `module3_game_lobby.html` upon completing drills; individual mini-games show only their own drill summary before routing back to the lobby.
4. **Arcade Drills Completion Standard & High-Water Mark Persistence:**
   - Trainee must complete at least 3 of the 4 arcade games with a passing score to unlock Module 4 (POS Simulator).
   - High-water mark scores are preserved across sessions in D1 (`tw-team-data` / `lms_module_tracking`): individual game scores and the `arcade_total` are only overwritten if the new attempt score exceeds the existing recorded score.
   - **Edge Sync Payload Contract (`/api/lms`):**

     ```json
     {
       "action": "update",
       "market": "Dallas",
       "id": "jane_doe",
       "module": "Day 1 Mod 3",
       "game1Score": 1250,
       "game2Score": 1400,
       "game3Score": 2200,
       "game4Score": 1800,
       "timeSpent": 65
     }
     ```

     *(Note: Edge function `functions/api/wow-way-training.js` also resiliently aliases `action=saveGameScore` and generic `gameNumber: 1..4` to ensure backward compatibility).*
5. **Game 3 (Menu Jeopardy) Specifications:**
   - **Board Grid:** 5 Columns × 3 Rows ($100, $200, $300) with 15 authenticated Domino's recipe/product clues.
   - **Category Headers:** Crisp condensed typography (`clamp(1.12rem, 1.25vw, 1.24rem)`), locked `min-height: 48px`, balanced 2-line wraps with `<br>`.
   - **Clue Modal (`#trivia-modal`):** Fullscreen frosted backdrop (`rgba(30,20,10,0.65)` with `backdrop-filter: blur(5px); z-index: 2500`). Toggled via `.modal-overlay.active`.
   - **Live Streak Tracking:** Real-time streak pill inside modal header (`#clue-streak-pill`) displaying glowing orange `Streak: X 🔥` on correct answers or `Streak: 0 ❌` on misses, mirrored on the main board HUD with an animated pulse (`@keyframes streakPulse`).
6. **Game 4 (Perfect Pairs) Specifications:**
   - **Container Standard:** Master `.classroom-card` container (1,180px) inside `.classroom-main`, with standardized `.portal-header` and `.portal-footer` powered by `brand_master.css`.
   - **Scenario Database:** 12 customer scenarios covering crust constraints, register defaults, salads, cut styles, and food cost rules.
   - **2×2 Tactile Options Grid:** Options cards with letter badges (A, B, C, D), brand blue hover states, and clear brand blue (`.selected-correct`) / deep red (`.selected-incorrect`) answer feedback states (purging rogue green).
   - **Arcade Scoring & Streak Mechanics:** +150 PTS base per correct scenario, consecutive answer streak multipliers, and -50 PTS penalty per miss.
   - **Edge D1 Persistence:** Writes `game4Score` (high-water mark) and `timeSpent` to `/api/lms` (`action=update`), updating `lms_module_tracking` and advancing progress in `module3_game_lobby.html`.

---

### 6.3 Day 1 Module 4: POS Simulator (Interactive Orders & Multi-Stage Training Engine)

- **Module Identifier:** `'Day 1 Mod 4'`
- **Target Containers:** `TW-Career-Path/LMS_Files/POS_Simulator_Stage_0.html` through `Stage_4.html` (embedded into `wow_way_day1.html#mod4`)
- **Stage Sequence & Curriculum:**
  - **Stage 0 (Basic Navigation):** System tour, button layout, and initial phone greeting.
  - **Stage 1 (Simple Orders):** Standard carryout & delivery orders with crust and topping selections.
  - **Stage 2 (Split Orders & Specials):** Half-and-half specialty pizzas, soda quantity pads, coupon applications.
  - **Stage 3 (Advanced Customizations):** Side dips, sauce customizations, allergen notes, and customer address lookups.
  - **Stage 4 (Full Practice Orders & Speed Drills):** Complete timed orders with simulated payments and manager overrides.
- **Unified Stage Switcher Contract (`pos_stage_switcher.js`):**
  - **Drawer UI:** Slide-out stage selector drawer allowing trainers or admins to jump between completed or active stages.
  - **Auto-Persistence:** Preserves active trainee identity and current stage in `sessionStorage`.
  - **Container Width Locking:** All simulator stage views are locked to the POS container width (`1140px` max-width) to prevent visual misalignment across different resolutions.
- **Universal Stage Footer Contract (`.pos-global-footer`):**
  - **Dimensions & Layout:** Standardized 45px fixed height bar centered directly beneath the POS workstation canvas.
  - **Brand Styling:** Framed in `--crust-med` (`#f0decc`) with high-contrast text (`--crust-burnt`), displaying copyright left and stage milestone badge right.
  - **PIN Security & Privacy Standard:**
    - On incorrect trainer PIN submissions, error messaging MUST display a generic rejection (e.g. `"Invalid PIN. Please try again."`).
    - **Security Rule:** Never reveal the identity, role, or name of the PIN owner on failed attempts to prevent store-level shoulder-surfing or credential probing.
- **Cloudflare Edge D1 Sync (`/api/lms`):**
  - Upon Stage 4 completion, the simulator submits an edge completion payload:
    ```json
    {
      "action": "update",
      "market": "Dallas",
      "id": "trainee_id",
      "module": "Day 1 Mod 4",
      "score": 96,
      "mistakes": 2,
      "timeSpent": 480,
      "coachingAssists": 1
    }
    ```
  - High-water mark scores and completion flags are preserved in `lms_module_tracking`, unlocking Module 5.

---

### 6.4 Day 1 Module 5: Day 1 Recap & Sign-Off (6-Step Flow & Edge-to-Edge Certification Contract)

- **Module Identifier:** `'Day 1 Mod 5'`
- **Target Container:** `TW-Career-Path/LMS_Files/Modules/module5.html` (embedded into `wow_way_day1.html#mod5`)
- **Layout Architecture:**
  - Standardized `.classroom-main` + `.classroom-card` container (1,140px max-width) constrained to zero-scroll desktop budget (`1536 × 729`).
  - **Symmetrical Crust Framing:** Top stage header (`.classroom-stage-header`) and bottom navigation footer (`.classroom-card-footer`) both framed in `--crust-med` (`#f0decc`) with 2px `--crust-dark` (`#c0a588`) divider borders.
  - **Stage Pill Track:** 6 numbered stages (`1. Breakdown`, `2. Review Quiz`, `3. WOW Culture`, `4. Shift Metrics`, `5. Drill Stats`, `6. Certification`) on `--crust-base` badges with `--crust-dark` borders and `--brand-blue` active state.
- **Step 5: Skill Mastery & Practice Drills (50/50 Balanced Showcase):**
  - **Left Card (Module 3 Menu Arcade):** 3D Arcade Machine icon (`arcade_machine_3d.png`), total points badge (`8,817 PTS • 4/4 Completed`), and 2×2 grid of all 4 games (Pizza Matcher, POS Tab Finder, Menu Jeopardy, Perfect Pairs) with high-water scores and 3D icons.
  - **Right Card (Module 4 POS Simulator):** 3D POS workstation icon (`pos_simulator_3d.png`), "Live Orders Certified" status pill, and live performance metrics from Cloudflare D1 (Register Accuracy %, Operational Grade & Stars, Graded Errors, Coaching Assists).
- **Step 6: Official Day 1 Certification (Direct Canvas Contract):**
  - **Zero Nested Boxes (No Container-Ception):** The certificate parchment spans 100% edge-to-edge between the top stage header and bottom action bar without floating sub-cards or inner signature boxes.
  - **Background Graphic Contract:** `TW-Career-Path/image/certificate_bg.png` (`3840 × 1620 px`, 1920×810 @ 2x retina, matching the exact ~2.37:1 canvas aspect ratio).
  - **Verification Flow:**
    - Pending: Trainer enters individual 4-digit PIN into `.pin-input`.
    - Edge Verification: `GET /api/wow-way-training?action=verifyTrainerPin` checks against Cloudflare D1 `trainer_credentials` table (with Apps Script fallback).
    - Success State: Reveals edge-to-edge certificate stamped with Trainee Candidate, Certifying Trainer, Store Location, Total Day 1 Duration, Certified Timestamp, and custom 3D calendar icon (`image/custom-emojis/points_calendar.png`).
    - Cloud Persistence: Automatically writes completion record to D1 `lms_module_tracking` (`action=update`), stamps Day 1 complete, and unlocks Day 2.


---

## 7. Wow Way Hub & Resource Library Contract

The Wow Way Hub (`TW-Career-Path/wow_way_hub.html`) serves as the central Resource Library for all store job aids, training guides, checklists, and reference media.

### 7.1 Asset Storage Conventions
All downloadable or embeddable documents live under `TW-Career-Path/resources/` partitioned by category folder:
* **Product Guides / CSR:** `TW-Career-Path/resources/csr/`
* **Manager Tools:** `TW-Career-Path/resources/gm/`
* **Driver Tools:** `TW-Career-Path/resources/drivers/` (or `resources/drivosity/`)
* **Trainer Materials:** `TW-Career-Path/resources/training/`
* **New Hire Materials:** `TW-Career-Path/resources/new hire/`
* **HR & Payroll:** `TW-Career-Path/resources/HR/`

### 7.2 Resource Schema (`resources` array in `wow_way_hub.html`)
To add or update a card in the Resource Library, append or insert an object in the `resources` JavaScript array inside `wow_way_hub.html`:

```javascript
{
    id: <number>,           // Unique sequential integer ID
    category: <string>,     // Category slug (see table below)
    type: <string>,         // 'PDF' | 'Video' | 'Link' | 'Image'
    title: <string>,        // Store-friendly title displayed on card
    desc: <string>,         // 1-2 sentence description
    link: <string>,         // Local path (e.g. 'resources/csr/file.pdf') or external URL
    pulse: <boolean>        // Optional: true to apply glowing pulse highlight border
}
```

### 7.3 Category Mapping Reference
| Category Slug | Hub Label | URL Hash | Local Storage Directory |
| :--- | :--- | :--- | :--- |
| `'insiders'` | **Product Guides** | `#product`, `#csr`, `#insiders` | `resources/csr/` |
| `'managers'` | **Manager Resources** | `#manager`, `#gm` | `resources/gm/` |
| `'drivers'` | **Driver Resources** | `#driver` | `resources/drivers/` |
| `'training'` | **Trainer Resources** | `#training` | `resources/training/` |
| `'newhire'` | **New Hire Onboarding**| `#newhire`, `#onboarding` | `resources/new hire/` |
| `'hr'` | **Human Resources** | `#hr`, `#benefit` | `resources/HR/` |

Card display order matches array insertion order within each category. Unless otherwise requested, new resources should be inserted at the top of their category so the most recently added items appear first.

---

## 8. Live Training Lobby (`wow_way_lobby.html`) & Day 2 Architecture

### 8.1 Canonical Lobby & `_redirects`
* `TW-Career-Path/_redirects` routes `/wow_way_day1`, `/wow_way_day1.html`, `/wow_way_training`, `/wow_way_training.html`, `/LMS_Files/`, and `/LMS_Files/lms_dashboard.html` via `302` to **`/wow_way_lobby`** (`TW-Career-Path/wow_way_lobby.html`). All live lobby updates must target `wow_way_lobby.html`.
* **Day Overview Cards (`#step-master-lobby`):** `980px` max-width, full-height stretch (`flex: 1 1 auto`, `min-height: 440px`), full-width `.btn-small` pills, and `aspect-ratio: 4 / 3` banners (`2400 × 1792 px`):
  * Day 1: `/image/Day-1.png` (*"Culture, Service Basics & Order Entry"*)
  * Day 2 (track-dynamic): `/image/CSR-Day-2.png` or `/image/Driver-Day-2.png`
  * Day 3 (track-dynamic): `/image/CSR-Day-3.png` or `/image/Driver-Day-3.png`
* **Day 1 Printable Certificate (`module5.html`):** Screen uses `certificate_bg.png`; `@media print` locks `@page { size: letter landscape; margin: 0; }`, renders `<img class="cert-print-bg" src="../../image/Certificate_v2.png">` edge-to-edge, hides `.cert-footer-reminder`, and centers `.cert-details-strip`. Print button uses `https://teamwow-assets.pages.dev/image/custom-emojis/print.png`.

### 8.2 Private Dev Gate (`isMikeOnlyDay2()`)
* Day 2 remains locked (`showUnreleasedNotice('Day 2')`) for **all** trainees, store trainers (even with Trainer PIN), and executives (`TW2026!exec` / `9999` / `tw_admin_mode`).
* Only `tw_id === 'mjacobs'` or explicit `?admin=true` unlocks `#card-day2`, `nextStep('day2-dashboard')`, `#day2*` hash routes, and the header track-preview switcher (`#day2-track-switcher`).

### 8.3 Conditional Day 2 Position Tracks (`#step-day2-dashboard`)
Single lobby container renders cards dynamically via `getDay2Track()` (`tw_role.toLowerCase().includes('driver') ? 'driver' : 'insider'`) and `getDay2ModulesForTrack(track)`:
* **Universal Modules (Both Tracks):**
  * **Module 0 (`#day2_mod0` → `Modules2/module0.html`):** *Check-in, Recap, & Quiz* (`day2_mod0_complete`)
  * **Module 1 (`#day2_mod1` → `Modules2/module1.html`):** *LEADS in Action* (`day2_mod1_complete`)
  * **Module 2 (`#day2_mod2` → `Modules2/module2.html`):** *Cleaning & Sanitation* (`day2_mod2_complete`)
* **CSR / Insider Track (6 Modules Total — `6`-column desktop grid):**
  * **Module 3:** *RTU/RTE & PRP* (`day2_mod3_complete` — In Production)
  * **Module 4:** *Product Training & The Makeline* (`day2_mod4_complete` — In Production)
  * **Module 5:** *Recap & Trainer Authorization* (`day2_mod5_complete` — In Production)
* **Delivery Driver Track (5 Modules Total — `.track-driver` `5`-column desktop grid):**
  * **Module 3:** *Driver Safety & Curbside Delivery* (`day2_driver_mod3_complete` — In Production)
  * **Module 4:** *Recap & Trainer Authorization* (`day2_driver_mod4_complete` — In Production)
* **Progress Sync (`syncProgressBars()`):** `#day2-progress-text` / `#day2-progress-fill` uses the active track's denominator (`6` or `5`); `#master-dash-progress-text` / `#master-dash-progress-fill` sums `day1Count + day2Count` out of `TOTAL_COURSE_MODULES = 15`.

### 8.4 Day 2 Module 0 (`LMS_Files/Modules2/module0.html`) Contract
* **Audio & Synced Graphics:** Plays `../resources/Day2_audio/Day 2 intro.wav?v=5` (`149.95s` trimmed WAV) and swaps `#tape-coach-image` across 5 preloaded `1024×828` graphics (`Tape_Review_Intro.jpg` at `0s`, `Tape_Review_Point1.jpg` at `35.9s`, `Tape_Review_Point2.jpg` at `47.6s`, `Tape_Review_Point3.jpg` at `77.1s`, `Tape_Review_Point4.jpg` at `110.9s`).
* **Play/Pause Icon & Next Gate:** `setAudioState(state)` swaps `#tape-audio-btn-icon` between Play triangle and two-bar Pause SVG; `#btn-next` starts `disabled` (greyed out via `LMS_Global_Styles.css`) for regular trainees until `markAudioComplete()` fires, and unlocks immediately when `isAdmin` (`?admin=true`).
* **Score & Progress Persistence:** `computeQuizScore()` calculates `score` (`Math.round((firstTryCorrect / totalQ) * 100)`), `grade` (`"${firstTryCorrect}/${totalQ} (${score}%)"`), and `mistakes` across the 7 randomized recap questions, then `POST`s JSON (`action: 'saveProgress'`, `module: 'Day 2 Mod 0'`) to **`/api/lms`** (with Apps Script fallback), skipping DB writes when `isAdmin || !traineeId || traineeId === 'guest'`.
* **Return Routing:** Header Back & Finish buttons route to `/wow_way_lobby#day2` (or `window.parent.location.hash = '#day2'` inside the lobby iframe).
