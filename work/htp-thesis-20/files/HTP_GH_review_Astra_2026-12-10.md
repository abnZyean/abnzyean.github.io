# HTP THESIS 20 Grasshopper definition – ChatGPT Astra code review (2026-12-10)

## Run
- Reviewer: ChatGPT (chatgpt.com, owner's account), Work mode, **GPT-6.2 Astra**, effort **High**, built-in browser.
- Chat: https://chatgpt.com/c/6b1a8731-0cb4-83ee-a061-563a931d1241 ("Review Grasshopper Code"). Astra worked 2 min 46 s.
- Sent: one text message (36,449 characters) = review brief + `common.py` + the six component scripts
  (towers, watchtower, footbridges, landscape, context, bake). The 43-row tree table and the 27 post
  coordinates were shortened to their first/last rows with a note; all logic was sent in full.
  `HTP_GH_review_prompt.txt` holds the same brief and code with the two data tables in full.
- Astra read the code and McNeel documentation. It did not run anything in Rhino.
- Verification below: done by Claude against the scripts and inside the open thesis Rhino (Rhino 9.0.26300),
  using a temporary test object that was deleted afterwards. No script was changed.

## Findings and verification

| # | Astra | Where | Finding | Verdict | Evidence / note | Rating |
|---|---|---|---|---|---|---|
| 1 | High | bake · ensure_layer, run | If a layer can't be created, index -1 is used; `doc.Layers[-1]` is the current layer, so the bake would delete everything on it | **Confirmed** | `doc.Layers[-1]` returned "Default" (current layer). Only happens if layer creation fails | High impact, low likelihood – fix |
| 2 | High | bake · run | Old bake is deleted before the new one is added; an empty or failed input wipes that part | **Valid, overstated** | Only HTP_GH layers are touched and the bake is one undo step. Realistic case: a generator errors → empty list → that part is erased | Medium – fix |
| 3 | High | bake · run | Anything a user moves onto an HTP_GH layer is deleted on re-bake | Valid (design) | Matches the documented "replaces what is on the HTP_GH layers" | Low – tag baked objects |
| 4 | High | context · read_group | Cache only checks object count, so moved/replaced objects stay stale; no Rhino-event refresh | **Confirmed** | Moving a test object changed its RuntimeSerialNumber 63161 → 63162 with the count unchanged | High (breaks the "live" promise) – fix |
| 5 | Medium | bake · set_originals_visible | Re-hides layers the user shows by hand; hiding the current layer fails but is counted | Partly valid | Re-hiding is by design while the toggle is on; the miscount is real | Low |
| 6 | Medium | bake · run | Button is level-triggered; multi-branch inputs would bake per branch; undo record may be 0 | Mostly theoretical | Generators output single lists; button pulses once | Low – flatten inputs |
| 7 | Medium | bake, context | Acts on whatever .3dm is active | Valid | Guard: require HTP::TOWER_W1 before hiding/baking | Low–Medium – fix |
| 8 | Medium | common · box8 / bar / strut | Eight-corner boxes are inside-out | **Confirmed** | Inward solids: 1,820 of 1,898 mullions, 77 of 77 truss members, 2 of 2 crown roof plates | Medium – fix in box8 |
| 9 | Medium | towers · crown | West crown glass and north triangle face inward | **Confirmed** | West normal (+1,0,0), north normal (0,-1,0) | Low–Medium – fix |
| 10 | Medium | towers · facade | Glass of a floor stops at the lower outline where the next slab is recessed (open strip at terrace transitions) | Uncertain / design | Follows the hand model's rule (glass follows each floor's own slab edge) | Low – compare with model |
| 11 | Medium | towers | Extreme sliders put the shaft off the fixed core, or let the twins overlap | Valid | lean 8 × 6 m moves the shaft to x 80.85, past the core (48.0–57.1) | Low – info warning |
| 12 | Medium | towers · level | floor_h 3 + slab_t 2.5 leaves 0.01 m glass at the transfer floor | Valid | Geometry stayed valid in my test | Low – warning |
| 13 | Medium | towers · outline, poly_minus | Edges < 0.05 m skipped; a failed Boolean would silently give an uncut floor | Theoretical | No failing value found in 12 edge-case runs | Low |
| 14 | Medium | footbridges | "Tie every N bays" is equal fractions, not panel points (e.g. 9 bays, every 2) | **Confirmed** by code | Ties at 0, 2.25, 4.5 … bays | Low–Medium – fix |
| 15 | Medium | watchtower | Lower disc can float above the mast or sit inside the shaft | **Confirmed** | shaft_top 60 + disc_low_z 150 gave a floating disc | Low – clamp |
| 16 | Medium | bake · ensure_layer | Re-bake doesn't refresh layer colour/material | Valid | First bake materials were correct | Low |
| 17 | Medium | context, towers | Sticky entries accumulate; W2 is rebuilt instead of copied | Valid | Towers solve in ~0.5 s now | Low – optimisation |
| 18 | Low | towers · facade | Mullion depth is measured in plan on leaning east/west glass | Valid | Visual nit | Nit |
| 19 | Low | landscape | post_spacing ≤ 0.5 keeps the modelled posts; 0.51 gives ~1,000 posts | Valid | 0.6 m gave 930 posts in my test | Nit – raise the minimum |
| 20 | Low | landscape | Extreme height/thickness makes plates overlap | Valid | | Nit |
| 21 | Low | towers · crown | crown_rise 0.15 is reported but not drawn | Valid | | Nit |

Astra's "looks correct" list: script-mode inputs/outputs and API signatures, CCW orientation and the
offset_poly mitre at concave terrace corners, lean translation of glass and mullions, crown_rise 0,
short faces vs. module, Warren webs, triangle plates, tree_plates 1, no worker-thread document writes.
Claude's own edge-case runs (12 slider combinations) produced valid geometry with no exceptions.

## Recommended fix set (all applied in v2, see below)
1. common.box8: flip Inward solids (fixes #8 for mullions, trusses, crown plate).
2. towers crown: reverse the west quad and the north triangle (#9).
3. context: cache key from the objects' RuntimeSerialNumbers + a `refresh` button (#4).
4. bake: guard every layer index, skip empty inputs, add-then-delete, tag baked objects,
   check the model is the thesis file (#1, #2, #3, #7).
5. footbridges: ties at integer bay stations (#14). Watchtower: clamp disc heights (#15).
6. Info warnings for #11, #12, #21; post_spacing minimum 1 m (#19).

## Fixes applied – v2 (2026-12-10)

ChatGPT Astra (GPT-6.2 Astra, High, Work mode, same chat) wrote complete replacement files for all six
components plus a shared `common.py`, in two messages (the Work-usage limit stopped the first one; it
resumed after the 6:45 PM reset). Claude checked every change, integrated it, tested it in the thesis
Rhino and rebuilt the definition.

| # | Fix in v2 | Checked by |
|---|---|---|
| 1 | Layers are looked up by index **and** full path; the HTP_GH hierarchy is created on demand; index -1 is never used | bake test: 13 layers created, current layer stayed "Default" |
| 2 | Add-then-delete; empty or invalid inputs are skipped with a warning and the previous bake is kept | press 2 with empty glass: glass kept its 154 objects, warning shown |
| 3 | Baked objects carry user text `HTP_GH_owner=HTP_THESIS20`; only tagged objects are replaced | an untagged object on HTP_GH::SLABS survived the re-bake |
| 4 | Cache signature = sorted layer paths + RuntimeSerialNumbers; Rhino document events schedule a re-solve (400 ms, coalesced); new `live` toggle and `refresh` button | in Grasshopper, without forcing a solve: add → podium 1386, top +90.00; move +10 m → top +100.00; delete → 1385, +77.80 |
| 5 | Visibility is snapshotted per layer Id when hiding and restored exactly when the toggle goes off; only real changes are counted | TREES hidden by hand stayed hidden after restore; 5 changed, not 6 |
| 6 | Rising-edge latch on the button; bake inputs set to Flatten; the undo record is closed only if this component opened it | held press did not re-bake |
| 7 | Bake and hide require HTP::TOWER_W1 and HTP::PODIUM; caches are keyed by document | – |
| 8 | `outward()` flips inward solids in `box8` and `extrude_region` | all mullions, slabs, spandrels, cores, disc and mast parts, trusses, plates, posts and sticks are Outward |
| 9 | Crown faces rebuilt with correct winding | normals west (-1,0,0), south (0,-1,0), north (0,1,0) |
| 10 | Kept the hand-model rule; open terrace strips are now counted and reported; glass returns kept down to 0.01 m | "Open terrace strips: 15 per tower, 30 total" |
| 11 | Warnings when the core falls outside a floor and when the roof bands of the twins overlap | lean 8 × 6 m and twin_gap 40 both warn |
| 12 | Clear-height warning (+ Claude's zero-height guard, below) | 0.010 m clear height warns, geometry valid |
| 13 | `poly_minus` needs exactly one result loop, else warns and keeps the uncut floor; holes only on a real overlap > 0.05 m | 18 edge cases, no exceptions |
| 14 | Ties at integer bay stations (plus the end); FB1 maps by fraction | 9 bays / every 2 → 73 members |
| 15 | Lower disc clamped between plinth and shaft; warning when the upper disc doesn't project (≤ 7.7 m) | disc_low_z 150 on a 60 m shaft → 58.60 |
| 16 | Layer colour and render material synced and verified on every bake | press 1: no sync errors |
| 17 | W2 = W1 duplicates moved by twin_gap; sticky keys namespaced v2, old v1 keys removed, live hooks removed when the document closes | live registry 1 → 0 on removing the old canvas → 1 after rebuild |
| 18 | Mullion depth measured normal to the glass | 316 mullions on the 4 leaning floors moved ≤ 0.152 m; everything else identical to v1 |
| 19 | post_spacing minimum 1.0 m with a clamp warning | 0.6 → 1.0 m, 558 posts |
| 20 | Plate-overlap warning | warns for all trees at extreme settings |
| 21 | crown_rise below 0.20 m warns that it is not drawn | 0.15 warns |

### Claude's integration changes
- **towers**: Astra's `unit()` now raises on a zero vector, so a floor with no clear height would have
  stopped the whole component. Added a guard that skips that floor's façade.
- **bake**: in Grasshopper every Python 3 solve already runs inside an undo record, so Astra's
  "Changes share Rhino's active undo record" warning appeared on every toggle. It is now an info line;
  one Ctrl+Z in Rhino was checked to undo a hide in one step.
- Restored the full v1 docstrings (with a v2 note), spliced in the measured TREES / POSTS data and the
  shared helpers.
- Builder: `refresh` button and `live` toggle on LIVE MODEL REFERENCE, Flatten on the bake inputs.

### Test summary (thesis Rhino, 2026-12-10)
- Defaults: towers 0.44 s – glass 154, mullions 1,898, slabs 32, spandrels 26, cores 2; watchtower 2/4/2/2;
  trusses 77; plates 208, posts 27, sticks 43.
- Rebuilt canvas: 84 objects, **0 errors, 0 warnings**; saved and re-opened (6 Python components).
- Bake (headless run): press 1 added 2,477 tagged objects; all test objects and layers removed afterwards.

### Notes for use
- Grasshopper hides its previews while its window is minimised – keep the editor open or restored.
- If you undo a hide/unhide in Rhino, flip `hide_originals` once to bring the toggle back in step.
- v1 backup: `HTP_GH_scripts\_working\v1\` (scripts and `HTP_THESIS20_parametric_v1.gh`).
- The .3dm was not saved; the open session has the originals hidden by `hide_originals = True`.

