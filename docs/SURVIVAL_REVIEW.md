# IRON DUST · Survival review

The [local Combat Sandbox](http://127.0.0.1:8073/) includes the approved Phase 2.6.5 character work, the expanded range, directional camera and practice scoring. The public preview remains at Phase 2.3.

## Camera refinement 2.6.6.2 · Local review

The [camera](GAME_DESIGN.md#directional-camera) now places the runner at 380 px when traveling right and 772 px when traveling left, measured from the left edge. The previous columns were 346 and 806 px. The 410 px/s setting, 0.36–1.12 s pans and 20 px threshold are unchanged.

At 30 Hz, ID's final half-frame of sliding looked like a new sustained speed to the camera. The view overshot and returned 12.55 px in a run-to-slide stop. Using the remaining physics time to brake eliminated that return. Six focused checks passed. Chrome verified both columns, slide exits into aim and running, world limits, co-op sliding, separation and respawn. Try a reverse slide from rest and a slide directly into running to judge comfort.

The rollback baseline is `fbf0272`. From a clean tree, run `git switch --detach fbf0272` and reload the game. Return with `git switch experiment/phase-2.6-survival` and reload.

## Previous camera motion refinement

The first motion refinement moved from `33edefb` on `checkpoint/phase-2.6.7-complete` to `fbf0272` on `checkpoint/phase-2.6.7-camera`.

The camera test compares the largest displayed movement in one frame at 60 Hz. Starting from the solo lineup, ID runs right for five seconds and BL for four, then each reverses for 1.6 seconds.

| Fighter | Starting pan, before → after | Reversal, before → after |
| --- | ---: | ---: |
| ID | 21 → 10 px | 26 → 12 px |
| BL | 22 → 11 px | 27 → 13 px |

Five focused camera checks passed, including rapid turns at 30 and 60 Hz. Chrome confirmed both heroes held the original 346 and 806 px columns during sustained travel, with stationary aiming, world limits, co-op visibility and respawn working. Camera comfort awaits manual review.

## Phase 2.6.7 review

**Ready for manual gameplay approval.** Run right from Range 02 to Range 03, reverse mid-run and stop to aim. Check the current camera columns above. Try a co-op split, let one partner fall and keep moving. Check that the return is visible. Open **Survival**, choose **Next crown** and try the boss and bonus buttons. Watch the multiplier reset independently on death. All points here are practice only.

The five camera and seven score tests passed. Ten targeted combat, return and hazard checks also passed. Chrome measured ID and BL at columns 346 and 806, traversed both ends, held the view during stationary aim and exercised shared movement, separation, pointer controls and respawn. The score smoke test verified a moving-target +300 stayed at its world location, the transfer-deck pickup, fixed HUD positions, independent crowns and bonuses, lineup, practice isolation and clean Retry. Both final browser checks finished without JavaScript or network errors.

Use the [local launch command](../README.md#launch) before the browser checks. The larger queue handles the initial burst of module requests. No additional packages are needed.

```powershell
node --test tests/camera.mjs tests/scoring.mjs
node tests/browser/camera.mjs
node tests/browser/scoring.mjs
```

The [essential testing policy](DEVELOPMENT_ROADMAP.md#development-policy-for-future-sessions) leaves camera feel and visual approval to manual play. Campaign balance depends on the future encounter counts. No public deployment, authentication, online submission or Phase 2.7 work is included.

## Manual review

Use **Live** animation mode. The [Survival panel](../README.md#developer-controls) at bottom right applies its player controls to the selected participant while the game runs.

1. **Take a hit.** Move right into Live Fire. Watch the warning, hurt pose, boot brackets and health segments. Duck under the high shot and jump over the low pulse. Return to the lineup with **C**. Try **Set 1 HP** followed by **Drop H** to see the Critical warning clear.
2. **Earn a crown.** Use **Next crown** three times, allowing each award to fade. Check that the HP increases remain. At Inferno, the maximum is 19 for ID or 17 for BL. A normal hit preserves the streak.
3. **Return to play.** Equip an L2 weapon and use **Death**. Check the collapse, safe landing and brief protection. The fighter returns with the same loadout and base HP. Press Fire again if you held it through the return.
4. **Try co-op.** Give P2 a crown, then spend P1’s last life. P2 should keep moving and firing with their own health, lives and streak. Use **Game over**, wait for the final collapse and choose **Retry** to restart with the same heroes.

See the [survival rules](GAME_DESIGN.md#player-survival) for timing, configuration and the intended carryover through future chapters and stages. For the current changes, see the [camera and scoring review](#phase-267-review).

## Recovered materials and verification history

The [Phase 2.6 viewer](http://127.0.0.1:8073/previews/survival.html) contains eight animated clips and nine stills from the interrupted session. Use **1×** for stored pixels. Jump to [co-op recovery](http://127.0.0.1:8073/previews/survival.html#coop), [all three crowns](http://127.0.0.1:8073/previews/survival.html#crowns), [HUD states](http://127.0.0.1:8073/previews/survival.html#hud) or [last lives and Retry](http://127.0.0.1:8073/previews/survival.html#last). These captures predate the gaze changes.

The previous session reported 123 passing Node tests, successful co-op damage checks, 54 approved assets preserved byte for byte and 560 matching browser renders and muzzle samples against `49ffbaf`. Those numbers describe the earlier Phase 2.6 build. The [historical comparison](../tests/browser/baseline26.mjs) assumes identical pixels, including poses that deliberately change in Phase 2.6.1.

The resumed Phase 2.6 build passed 124 Node tests, including a new test that carries two players into a different world with separate co-op thresholds. The 60 Hz browser smoke test passed 35 player and HUD checks across solo and co-op, including lineup during a crown and after elimination, immunity, respawn, Game Over and Retry. With the local server running, use these commands for those checks.

```powershell
node --test tests/*.mjs
node tests/browser/survival.mjs --smoke
```

## Phase 2.6.1 review

The [aiming comparison](../previews/directional-aim.png) shows the original gameplay pixels above each 4× detail. A short co-op run used the L1 Gatling and Magnum, then the L2 Heavy Shotgun and Crimson Rail. The same inputs against `ecc82f3` and Phase 2.6.1 produced 15 matching shot origins and headings. Sampled animation frames, recoil flashes and foot corrections matched, as did the horizontal reference crops and BL's vertical deck crop.

## Phase 2.6.2 review

The [new comparison](../previews/upward-aim.png) uses the same inputs with the Phase 2.6.1 and 2.6.2 heads. Both players' horizontal, vertical down and diagonal down samples matched, including both angles during a drop. The 15 shots retained their timing, origins and headings. The arsenal and platform suites passed 30 tests.

## Phase 2.6.3 review

The [four upward poses](../previews/upward-aim-263.png) use the same gameplay frames as the prior build. In the short co-op check against `394819f`, the 15 shots, sampled poses and flashes matched. Both players' horizontal and downward samples remained identical.

## Phase 2.6.4 review

The [2.6.4 comparison](../previews/upward-aim-264.png) records the superseded visor and rear three-quarter view. The developer rejected both in manual review.

The arsenal, platform and overhead suites passed 34 focused tests. The short Chrome check loaded the new atlas and exercised the Magnum L1, SMG L2, sawed-off L1 and Crimson Rail L2. Each showed torso motion, steady boot pixels and a vertical launch aligned with the drawn muzzle and flash. A quick-release check covers the late flash that could reappear at waist height.

The co-op replay against `1088554` preserved all 15 shot times and headings. BL's grounded overhead origin follows the new grip. Both fighters' sampled horizontal, upward running diagonal, airborne vertical, deck and drop crops matched the previous build. These checks cover representative samples under the [essential testing policy](DEVELOPMENT_ROADMAP.md#development-policy-for-future-sessions).

## Phase 2.6.5 review

The [sandbox comparison](../previews/upward-aim-265.png) shows the approved ID helmet and BL rear pose. The [motion clip](../previews/upward-recoil-265.png) uses the fighter clock and game renderer at 60 Hz with half-speed playback. In the [local game](http://127.0.0.1:8073/), hold Up after moving in either direction. Tap Fire, then hold it. BL keeps the same rear pose until she exits. Her hair follows the shoulder movement and the boots stay planted.

The rebuild matched all four settled body and foreground layers to [revision 03](../previews/lotus-rear-A-v3.png). The motion capture checked that changing facing gives identical BL pixels during entry, rest, impact and compression. The arsenal, platform and overhead suites passed 34 tests. Chrome checked the four BL reactions across L1 and L2, including flash alignment, contact with the floor, release and jump.

The co-op replay matched all 15 shot times and headings against `1279ec6`. The two heroes' sampled horizontal, running diagonal, airborne, deck and drop frames matched. BL's grounded overhead origin now follows the approved art. Publication remains separate.

```powershell
node --test tests/arsenal.mjs tests/platforms.mjs tests/overhead.mjs
node tests/browser/gaze.mjs --sheet
node tests/browser/overhead-motion.mjs
```

Omit `--sheet` for a short live check without replaying the baseline or writing the preview.

## Local recovery

| Commit | Contents |
| --- | --- |
| `49ffbaf` | Manually approved Phase 2.5.5 combat and BL deck recoil |
| `8ad5212` | Initial Phase 2.6 health, lives and respawn logic |
| `563d97e` | Refined playable Phase 2.6 before the interrupted review files were saved to Git |
| `cdde95f` | Recovered work, including the viewer, captures, scripts and partial documentation. Also named `checkpoint/phase-2.6-recovered` |
| `ecc82f3` | Complete Phase 2.6 before the directional refinements. Also named `checkpoint/phase-2.6-complete` |
| `d384abe` | Approved ID downward artwork and previous upward poses. Also named `checkpoint/phase-2.6.2-before` |
| `394819f` | Phase 2.6.2 before the subtle head adjustments. Also named `checkpoint/phase-2.6.3-before` |
| `1088554` | Phase 2.6.3 review and clean `checkpoint/phase-2.6.4-before` |
| `5fa75aa` | Rear Magnum study and native master for both turns |
| `f8f87e9` | Four static grips and vertical weapon registration |
| `164e68a` | First animated turn, four recoil tracks and ID's visor |
| `477692e` | Quick-release fix, focused tests and gameplay comparison |
| `checkpoint/phase-2.6.4-review` | Local review build and approved future Mission Clear notes |
| `a123779` | Approved rear A revision 03 and ID candidate, before integration. Also named `checkpoint/phase-2.6.5-before-live` |
| `171c8c2` | Approved Phase 2.6.5 baseline, also `checkpoint/phase-2.6.6-before` |
| `15931d4` | Recovered expanded sandbox before directional tracking, `checkpoint/phase-2.6.6-recovered` |
| `8aea8c5` | Directional camera and world checks, `checkpoint/phase-2.6.6.1-complete` |
| `a0a92b0` | Reusable scoring and stage records, `checkpoint/phase-2.6.7-scoring` |
| `b849804` | Defeat ownership and existing streak integration, `checkpoint/phase-2.6.7-multipliers` |
| `8dea0b7` | Practice HUD, controls, score effects and co-op smoke test, `checkpoint/phase-2.6.7-practice` |
| `checkpoint/phase-2.6.7-complete` | Local manual review build with documentation and essential verification |
| `fbf0272` | Approved motion settings, `checkpoint/phase-2.6.7-camera` |
| `checkpoint/phase-2.6.6.2-complete` | 33% and 67% composition and slide braking for manual review |

To inspect the directional camera before practice scoring, start with a clean working tree and switch to its checkpoint. The experiment branch retains the later work.

```powershell
git status --short
git switch --detach checkpoint/phase-2.6.6.1-complete
```

Reload the [local game](http://127.0.0.1:8073/) after switching. Return with `git switch experiment/phase-2.6-survival` and reload again. The development branch retains the later work.
