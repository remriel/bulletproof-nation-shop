# Review progress
2026-12-19 Codex review/noir-type from 28e6b53. Chrome stepped frames reached hero, rack and cards at 1366 and 390 with zero sampled campaign control intersections. Check live timing, reduced motion changes, fallback typography and bag. Unpublished. See [state](PROJECT_STATE.md).

Dot follow-through: REMY Chrome observed live hero/rack/card runs, jumps and climbs at desktop and mobile widths, a single usable campaign film, no sampled purchase/campaign overlap, and OS reduced-motion and explicit motion toggling at 1366, 390 and 320 px. Storefront UI release excludes the removed corner loop but retains its file as a historical asset.

- 2026-12-19 | ChatGPT | Based on main `0d05d54`; added independent vehicle state machines, explicit hop arcs, cabin clipping, seated sprites and cache version 12. JS syntax checked; deterministic 180-second simulations at 1366/390/320 px completed 13–15 exits per character with valid transforms and no duplicated seated sprites or opacity fades. Production merge pending at documentation time.

## 2026-12-20 | Chapter 01, The Rendezvous

Codex branch codex/rendezvous from 8b94e72. Homepage pairs Tiger & Rose and No Vacancy with two scroll-controlled pixel scenes. Shop opens all six at `?rack#shop`. Motion off shows the settled shots. Chase and shootout deferred. Local Chromium checked rewind, endpoints, reduced motion, toggle and six-card view at 320, 390, 768 and 1440px with media requests blocked. Node syntax and diff checks passed. Next verify Pages after merge.

- 2026-12-20 | Codex | Restore storefront to 42daf6d, two Pages releases before f27d747. All site files match the target. JS syntax passed. Verify Pages after merge.

- 2026-12-20 | Codex | Inline pixel chase from 1cc1a5f. Hero meetup, Rack row triggers, motorcycle jump, Camaro decoy and footer showdown. No storefront layout changes. Local Chromium 320/390/768/1440 simulated animation clock checked row progression, rewind, Lookbook expansion and Motion. Node syntax passed. Verify Pages on merge.

- 2026-12-20 | Codex | PR 26 deployed. At 1366px the visible footer could cut the decoy short. Restrict showdown to the scroll limit. Four-width checks passed.

- 2026-12-20 | Codex | Motion starts on for every load. Manual toggle retained. Chromium verified movement, pause, resume and reload under both reduced and standard motion preferences.

- 2026-12-20 | Codex | Continuous movement and immediate scroll response inside row scenes. Two police cars and Camaro 84x34, motorcycle 50x22. Verified local Chromium 1px forward/reverse and ongoing motion at 320 and 1440, progression/toggle across four widths. JS syntax passed.

- 2026-12-20 | Codex | Scroll now selects rows only. Fixed 0.42 scene units/sec, 24px reversal buffer. Compared 95 frames with stationary and rapid scrolling at 390 and 1440. Four widths tested for progression and rewind.

- 2026-12-20 | Codex | Continuous rounded laps around each active Rack card at 108 CSS px/s. Elapsed time drives the laps. At 320, 390, 768 and 1440px local Chromium verified all four sides of all six cards. Fixed-clock scroll comparison passed at 390/1440.

- 2026-12-20 | Codex | Continuous page route with individual vehicle positions. Depart and rejoin via card edges, no opacity handoffs or fast-forward. Chromium simulated 60ms frames at 320/390/768/1440 across all cards, reversals, expanded Lookbook, footer and return. Under 7px per frame, no fades. Fixed-clock scroll comparison passed.

- 2026-12-20 | Codex | Increase fleet speed and turning rate by 40%. Mirror leftward sprite orientation to keep wheels below roof. Four-width Chromium transform checks and fixed-clock scroll comparison passed.

- 2026-12-20 | Codex | PR 33 live checks passed. Start just below the top red banner. First scroll departure threshold 90px, return at 32px. Local opening positions, four-width orientation/continuity and constant-speed checks passed.

- 2026-12-20 | Codex | Opening anchored to red ticker top. Each police car follows recorded leader positions at 118/136px path distance. Camaro crosses to center pane after a lap. Verified banner alignment and trailing positions at 320 and 1440, four-width full routes and steady pace.

- 2026-12-20 | Codex | Fast scroll resynchronizes both pairs via their existing routes. 720ms catch-up window after boarding, no continuing boost. Local real-time Chromium 594–796ms to selected panes at 390/1440. Four simulated widths passed reversals and top/footer. Small scroll timing remained unchanged.

- 2026-12-20 | ChatGPT | Replace individual card loops with a connected serpentine circuit across every pane in each rendered row. Both chase pairs take complementary edges and alternate transfer rails each row; preserve path-following cruisers, idle motion, banner opening, scroll targets and existing catch-up behavior. Node syntax passed on REMY; actual route geometry tested at 320/390/768/1440 simulated widths, both halves traverse all panes continuously. Live browser playback pending.

- 2026-12-20 | ChatGPT | Fix outside screen-edge travel: use path tangent for leaders and cruisers, face wheels outward and roof inward, anchor the wheel baseline flush at x=0 or viewport width for both directions. Interior pane orientation and route unchanged. REMY Node syntax and 32 geometry combinations passed; live browser playback pending.

- 2026-12-20 | ChatGPT | Add the top edge of the hero-bottom ticker and the black Rack heading divider as traversable road surfaces, measured from live DOM rectangles. Both pursuit pairs cross both lines in opposite directions, including on return; horizontal wheel baselines match the divider. Existing pane circuits retained. REMY Node syntax and 64 geometry cases passed; live playback pending.

- 2026-12-20 | ChatGPT | Promote hero-bottom ticker and Rack heading divider from transfer waypoints into independent scroll-selected stages in the continuous snake route. Cars continue traversing the active divider while idle, use alternating endpoint gates to advance/reverse, and physically traverse both lines even when scrolling directly to the Rack. Keep outer-edge wheel contact and existing pane paths. Disable fast catch-up across these two divider stages so their movement is not compressed into a flash. REMY Node syntax and actual route simulation: 16 idle traversal cases plus forward/reverse, fast-scroll crossing and scroll target selection at four widths passed. Live playback pending.

- 2026-12-20 | ChatGPT | Gev reported that vehicles were not following scroll. Restore bounded catch-up on every selected stage change (including both dividers), not on every scroll pixel. Use a 0.9s transfer plan following the actual route, keep same-stage idle speed, maintain reverse travel and no skipped intermediate divider in route simulation. REMY Node syntax and 56 simulated sync cases passed at four widths. Live deployment verification pending.

- 2026-12-20 | ChatGPT | Unite the ticker and Rack divider as one continuous rectangular serpentine section, with alternating surface traversal by each chase pair. All transfers now follow card corners, horizontal rules and outside page rails; add thin connecting rules in otherwise empty gutters. Wheels anchor on pane, banner, footer and page-edge surfaces, remove airborne stunt shortcuts, keep all four vehicles persistent and cap per-frame catch-up rather than jumping across multiple screens. REMY Node syntax, 8 complete forward/reverse simulations at 320/390/768/1440 and 318 catch-up frames (all <=36px/frame at 60fps) passed. Live playback pending.

- 2026-12-20 | ChatGPT | Gev clarified the continuous driving route must be invisible. Removed the SVG road overlay and gutter line rendering only; preserved the entire movement, surface contact, police trail and scroll synchronization logic. Exact source comparison passed; live deployment pending.

- 2026-12-20 | ChatGPT | Gev clarified that every transfer between different chase surfaces must travel vertically on the outside screen edge, particularly Rack divider to first mockup. Move pane entry/exit gates to top/bottom corners and route all transfers horizontally to an outer rail, vertically on that rail, then horizontally onto the destination border. No visible path lines. REMY Node syntax and 64 full transfers across four widths passed, with 3,784 vertical transfer samples exclusively on outside rails and outward wheel pose. Live playback pending.

- 2026-12-20 | ChatGPT | Reduce all pixel cast dimensions by 30%: vehicle SVGs and their rider art 70% width and height, on-foot sprites 28×42 instead of 40×60, with corresponding foot anchor offsets. Preserve route centerlines, wheel contact calculations, scroll progression and chase spacing. Live deployment verification pending.

- 2026-12-21 | ChatGPT | Add two uniformed pixel officers to the footer showdown. Each cruiser completes its recorded pursuit route and parks on the footer; all four characters visibly dismount, cross the scene to opposite sides, turn toward each other, and enter a repeating non-graphic arcade exchange only after arrival. Reverse scroll returns them to their vehicles before chase resumes. Existing chase surfaces, artwork scale, motion toggle, and storefront layout retained. JavaScript syntax and mocked-DOM frame simulation passed at 320, 390, 768, and 1440 px (officer crossings 114–375 px); Desktop Commander monthly quota blocked visual browser verification. Hosted playback pending.

- 2026-12-21 | ChatGPT | Enforce inside-screen edge bridges between the ticker, Rack, mockup rows and footer. Fixed missing vertical coordinate in edge poses (previously invalid NaN transforms), stop at route corners before turning, constrain the full rotated vehicle footprint including the motorcycle rider, and keep police on the return trail until reaching the hero road. On-foot actors stay inside horizontal bounds. Mocked-DOM frame simulation at 320/390/768/1440/1920 px passed 10,286 frames with 2,411 gap samples on the side rails, no invalid transforms or horizontal sprite overflow, and repeated forward/reverse trips through the footer. Real browser playback and Pages publication not yet verified.

- 2026-12-21 | ChatGPT | Gev reported slow opening reset after rapid upward scroll and requested officers chase the women on foot before all four board. Added a rapid upward-scroll detector; when the entire previous cast is below the visible viewport, reaching the top immediately restarts the opening and clears stale trails/boarding/footer state. Visible returns retain the edge-bridge route with faster bounded catch-up; normal scrolling is unchanged. Added two paired foot chases along the hero road, all-four boarding hops and officer seat pixels. Earliest departure includes about 1.05 s of foot chase plus 0.8 s boarding. Mocked-DOM tests at 320/390/768/1440/1920 px passed 5,257 frames and 1,109 edge-gap samples; all four move, board, appear at footer, reset on the same fast-return scroll event, and reappear after ordinary return. No invalid transforms or horizontal overflow. Actual browser playback and Pages publication unverified.

- 2026-12-21 | ChatGPT | Gev requested the same immediate synchronization when scrolling straight to the bottom. Made rapid-scroll detection bidirectional; when all four previous sprites are above the visible viewport, a rapid arrival at the footer clears stale route/boarding state, parks the cast on the footer road, and immediately renders the initial dismount frame. The entire dismount/cross/ready/exchange sequence plays. Visible movement retains the existing edge routes, with bounded catch-up for rapid endpoint transitions. Mocked-DOM tests at 320/390/768/1440/1920 px passed 9,303 frames and 2,371 gap samples: direct downward jumps, cumulative flicks, repeated top resets, and ordinary forward/reverse scrolling. Actual browser playback and Pages publication unverified.
