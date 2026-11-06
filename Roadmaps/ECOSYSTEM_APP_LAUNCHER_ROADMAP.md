# 🌐 Team Wow Ecosystem App Launcher & Navigation Roadmap

**Document Created:** October 16, 2026  
**Project Lead:** Mike Jacobs (Talent Acquisition & Training Design)  
**Workspace:** `LMS_Git` / `TW-Career-Path`  
**Status:** 📌 Planned / Exploration Note  

---

## 🎯 Executive Summary & Problem Statement

As the Team Wow digital ecosystem has grown across multiple Cloudflare Pages deployments and markets, navigating between portals currently relies on top-bar navigation buttons and secondary ribbon strips (e.g., Driver Rewards, Wow Way Hub, Class Signups for Dallas/Denver/Virtual).

### Core Challenges Identified:
1. **Header Sprawl & Mobile Real Estate**: Stacking multiple navigation links in the primary blue navbar forces two-tier headers or compromises vertical screen height on mobile devices (e.g., causing unnecessary vertical scroll or awkward button wrapping).
2. **Disconnected GM Tools**: General Manager tools (such as the Dallas and Denver Staffing Trackers on `tw-staffing.pages.dev`) are currently unlinked from the main crew training headers to prevent confusing new hires, leaving GMs without a direct bridge between staffing and training portals.
3. **Multi-Market Scaling**: Managing hardcoded navbar links across 15+ separate HTML templates makes updates labor-intensive when new market classes or tools launch.

---

## 💡 Proposed Solution: The "Team Wow Portals" Slide-Out Drawer

Replace top-bar button sprawl with a universal, lightweight **App Launcher Drawer** (modeled after Google’s 9-dot waffle or Microsoft 365 launcher):

* **Single Header Trigger**: A sleek `⊞ Portals` (or `☰ Menu`) icon button docked on the right side of the navbar next to `Report Issue`.
* **Zero Layout Bloat**: Header heights are locked to a crisp, single row (~54px) across both desktop and mobile.
* **Global Injection**: Deployed as a lightweight script linked alongside `brand_master.css`, instantly providing the drawer to every site in the franchise without editing individual page templates.

---

## 🗺️ Portal Inventory & Logical Groupings

```
┌────────────────────────────────────────────────────────────────────────┐
│  TEAM WOW ECOSYSTEM                                               [✕]  │
├────────────────────────────────────────────────────────────────────────┤
│  🎓 LEARNING & TRAINING                                                │
│  • Wow Way Training (3-Day Onboarding Portal)                          │
│    URL: https://tw-career-path.pages.dev/wow_way_lobby                │
│  • Resource Library (Job Aids, Standards & Policies)                   │
│    URL: https://tw-career-path.pages.dev/wow_way_hub#resources        │
│  • Main Career Path Roadmap                                            │
│    URL: https://tw-career-path.pages.dev                               │
│                                                                        │
│  🚗 RECOGNITION & REWARDS                                              │
│  • Driver Rewards Portal                                               │
│    URL: https://driver-rewards.pages.dev                               │
│                                                                        │
│  👔 LEADERSHIP & MIT (Classes & Trainer Portals)                       │
│  • Dallas MIT (Class Signup & Trainer Portal)                          │
│    Signup:  https://tw-career-path.pages.dev/classes                   │
│    Trainer: https://tw-career-path.pages.dev/trainer_dashboard         │
│  • Denver MIT (Class Signup & Trainer Portal)                          │
│    Signup:  https://tw-career-path.pages.dev/denver_classes            │
│    Trainer: https://tw-career-path.pages.dev/denver_trainer_dashboard  │
│  • Virtual MIT (Multi-Market Leadership Portal)                        │
│    Signup:  https://tw-career-path.pages.dev/virtual_classes           │
│    Trainer: https://tw-career-path.pages.dev/virtual_trainer_dashboard │
│                                                                        │
│  👥 STORE OPERATIONS & GM COMMAND                                      │
│  • Dallas Staffing Tracker (Applicant & Orientation Pipeline)          │
│    URL: https://tw-staffing.pages.dev/dallas                           │
│  • Denver Staffing Tracker (Applicant & Orientation Pipeline)          │
│    URL: https://tw-staffing.pages.dev/denver                           │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📅 Phased Roadmap

* **Phase 1: Concept & Documentation (Completed)**
  * Full URL mapping and store-friendly definitions documented.
  * Mobile layout stabilized with zero-scroll on Wow Way Hub.
* **Phase 2: Global Drawer Component Build**
  * Develop modular `teamwow_drawer.js` / CSS within `brand_master.css`.
  * Support keyboard navigation (`Esc` to close) and touch swipe-to-dismiss on mobile.
* **Phase 3: Rollout Across Cloudflare Pages**
  * Pilot on `TW-Career-Path` (Career Path, Hub, MIT dashboards).
  * Extend to `tw-staffing` and `driver-rewards`.
