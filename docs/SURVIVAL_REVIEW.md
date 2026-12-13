# IRON DUST · Survival review

Phase 2.6 is implemented in the [local Combat Sandbox](http://127.0.0.1:8073/). ID's downward aim was approved at Phase 2.6.1. Phase 2.6.3 revises upward aim for manual review. The public preview remains at Phase 2.3.

## Manual review

Use **Live** animation mode. The [Survival panel](../README.md#developer-controls) at bottom right applies its player controls to the selected participant while the game runs.

1. **Take a hit.** Move right into Live Fire. Watch the warning, hurt pose, boot brackets and health segments. Duck under the high shot and jump over the low pulse. Return to the lineup with **C**. Try **Set 1 HP** followed by **Drop H** to see the Critical warning clear.
2. **Earn a crown.** Use **Next crown** three times, allowing each award to fade. Check that the HP increases remain. At Inferno, the maximum is 19 for ID or 17 for BL. A normal hit preserves the streak.
3. **Return to play.** Equip an L2 weapon and use **Death**. Check the collapse, safe landing and brief protection. The fighter returns with the same loadout and base HP. Press Fire again if you held it through the return.
4. **Try co-op.** Give P2 a crown, then spend P1’s last life. P2 should keep moving and firing with their own health, lives and streak. Use **Game over**, wait for the final collapse and choose **Retry** to restart with the same heroes.

See the [survival rules](GAME_DESIGN.md#player-survival) for timing, configuration and the intended carryover through future chapters and stages. For the Phase 2.6.3 changes, compare horizontal and upward fire in the current game.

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

Use `node tests/browser/gaze.mjs` for the short gameplay check. Add `--sheet` to regenerate the Phase 2.6.3 comparison. See the [development policy](DEVELOPMENT_ROADMAP.md#development-policy-for-future-sessions) for when to expand coverage.

Check expressions, sustained fire, transitions, recoil feel and survival balance in the [game](http://127.0.0.1:8073/) before approval. The sandbox has no campaign transitions yet. The Node test verifies that the same player state can be carried into another world.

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
| `checkpoint/phase-2.6.3-review` | Four updated upward poses, pending manual approval |

With a clean working tree, use a temporary branch to play the recovered build. Substitute `ecc82f3` to keep the survival fixes and inspect the earlier aiming poses, or `49ffbaf` for the approved baseline.

```powershell
git status --short
git switch -c review/recovered-survival cdde95f
```

Reload the [local game](http://127.0.0.1:8073/) after switching. Return with `git switch experiment/phase-2.6-survival` and reload again. The development branch retains the later work.
