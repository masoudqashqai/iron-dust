# IRON DUST · Local arsenal review

Phase 2.5.5 was manually approved at `49ffbaf`, including Black Lotus’s vertical recoil, three-quarter stance, planted legs and 2.5.4 face. This document archives the earlier review. See [Phase 2.6](SURVIVAL_REVIEW.md) for the current local build and rollback.

## Manual review

Open the [Combat Sandbox](http://127.0.0.1:8073/) and the [review viewer](http://127.0.0.1:8073/previews/arsenal.html#reaction) in separate tabs. Reload an existing tab to pick up manifest revision 11.

Select **1×** for the [native comparison](../previews/arsenal-reaction.png). The rows show horizontal fire, the previous vertical pose and the new recoil. The first burst faces right at L1. The second faces left at L2. Use the [3× detail at half speed](../previews/arsenal-reaction-detail.png) to follow the shoulders, chin and loose hair. The [Magnum sequence](../previews/arsenal-continuity.png) includes entry and exit. The IDLE figure in the [game-scale comparison](../previews/arsenal-sandbox.png) appears only on the exported copy.

1. Select Black Lotus in solo. Jump twice with **E**, landing between jumps. Move above the target on the middle deck. Try **↓ + W** on the upper deck, first facing right, then facing left. Test from standing and after holding Down long enough to crouch. **G** shows the foot anchor and full standing box. Compare the [live capture](../previews/arsenal-live.png) and the [four-weapon study](../previews/arsenal-front.png).
2. Choose D, M, S and E with the DEV buttons and try both levels. Keep an eye on the grip and the first shot after a crouch. Compare the [old and new stances](../previews/arsenal-revision.png), [synchronized volleys](../previews/arsenal-recoil.png) and [entry and exit](../previews/arsenal-transition.png). The torso follows each approach. The mechanical arm stays on the viewer’s left.
3. While firing, add Left or Right for diagonal aim. Release the direction to return to the three-quarter turn. Press Jump with Down held to [drop through the deck](../previews/arsenal-rail-drop.png). Release Fire while still on a deck to crouch, or release both buttons to stand.
4. Run toward the three targets on the upper deck with [Crimson Rail](../previews/arsenal-rail-run.png). Compare the [two levels](../previews/arsenal-rail.png). L2 can strike two different targets. Try both [shotgun effects](../previews/arsenal-shotguns.png) and compare [range endpoints](../previews/arsenal-range.png). In co-op, select E for both players to see the rocket and pulse together.

See [controls and all sixteen configurations](../README.md#weapon-statistics) and the [grip conventions](ART_DIRECTION.md#phase-253--three-quarter-deck-aim). The approved Phase 2.4.1 files recorded 480 px/s for the Magnum. The recovered Phase 2.5 build used 528 px/s through Phase 2.7.3.1. Phase 2.7.3.2 raises this to 607.2 px/s at both levels.

## Phase 2.5.5 verification

The renderer was advancing frames on each shot. In the previous Magnum and SMG frames the chest, shoulders and head stayed still. The other two weapons moved mostly at the arms. The revised atlas adds articulated upper-body poses with separate recovery times. The approved horizontal animation guided the amount of movement. Three experimental changes to the brow, lid and cheek gave no consistent improvement at native scale, so the [2.5.4 face](../previews/arsenal-face.png) stays intact.

- Recorded sustained sandbox fire at 60 Hz. All 86 shot times matched across the horizontal reference, saved vertical version and current vertical version. The SMG has the smallest motion, with the head steady. At lower refresh rates a short intermediate pose can fall between displayed frames.
- Compared all 48 body frames with the saved stance and grip positions. The face matched in all 96 level-specific renders. All 384 deck checks passed, including muzzle alignment, hand contact, flashes and planted boots.
- Passed 67 Node tests, 16 keyboard sequences, 240 targeted solo scenarios and 60 co-op checks in local Chrome. All 12,608 unaffected render comparisons, 64 release checks and 112 isolated effects matched. All 31 gallery entries loaded and the 14 animations played at 1× and 2×.

## Phase 2.5.4 verification

The Magnum study used the brow and lid from the approved horizontal face. Relative to the forehead, the eye sits one pixel lower than in horizontal fire. The cheek, lower lip and chin follow the downward turn. The same face appears in both directions across entry, recoil, recovery and settled aim. Release still uses the approved diagonal cel.

- Compared every pixel of the deck atlas against `9f74206`. Exactly 35 facial pixels changed in each of 32 body frames. The alpha channel, hair and all foreground hand layers matched. Every other game asset was unchanged.
- Checked the face in 64 renders across the four weapons, two levels, two directions and four frames. All matched the master. All 256 deck samples and 16 keyboard sequences passed in local Chrome.
- Inspected native gameplay, both directional comparisons and the captured transitions. The viewer loaded all 29 entries and played the 12 animations at both zoom levels. All 66 Node tests passed.

## Phase 2.5.3 verification

| Check run this phase | Result |
| --- | --- |
| Node | 66 tests passed, including standing collision height, release direction, weapon timing and platform behavior |
| Targeted Chrome runs | 240 BL deck, diagonal and drop scenarios at 25, 30, 60, 120 and 144 Hz, plus 60 co-op HUD and gameplay checks |
| Continuous keyboard input | 16 sequences covering the four weapons, two levels and both approach directions. Each goes through a run, release, horizontal fire, crouch, rise, diagonal fire, drop, air steering and landing |
| Deck artwork | 256 samples across weapons, levels, poses, flashes and travel directions. Both hands overlap the weapon, shins and boots match idle, and muzzle positions and headings match Phase 2.5.2 |
| Phase 2.5.2 comparison | 5,696 ID and 6,912 BL unaffected renders matched in pixels and muzzle coordinates. All 64 BL release samples matched the saved upright diagonal cel |
| Phase 2.4.1 comparison | 26 original assets byte-identical. 1,576 of 1,616 default renders unchanged. The other 40 comprise 32 BL vertical or rise samples and 8 release samples. All 112 isolated projectile and impact comparisons matched |
| Viewer | 28 choices loaded, including both directions and levels for the aim sheets. All 12 animated PNGs played at 1× and 2× |

The earlier 2,080-scenario solo run and the 3,924-sample grip scan belong to previous checkpoints. This art pass used the targeted checks above. In the runtime asset tree, only BL’s deck body and fingers atlas changed from Phase 2.5.2. The weapon atlas, other sprites and effects remain unchanged.

The browser checks used local Chrome and the sandbox dummies. Controlled refresh rates test timing without measuring performance on other devices. The first shot remains immediate. A fast change of direction can switch the aim on a single frame. Manual review should focus on the gaze, silhouette, hand positions and continuity at normal speed. The early clips in the README’s Earlier references section are historical.

## Reproduce

From the repository root, use Node.js 24 and the existing [local server](../README.md#launch). The browser scripts run Chrome with a temporary profile. Set `CHROME_PATH` if Chrome is installed elsewhere. No dependency installation or artwork generation is needed to play.

```powershell
node --test tests/*.mjs
node tests/browser/face.mjs
node tests/browser/center.mjs
node tests/browser/unchanged.mjs
node tests/browser/defaults.mjs
node tests/browser/turns.mjs
node tests/browser/solo.mjs centered
node tests/browser/coop.mjs
node tests/browser/viewer.mjs
```

Run `node tests/browser/recoil.mjs` to recreate both motion comparisons. The first Chrome session loads the five changed game resources from `29bc443` in an isolated tab. The second uses the current build. Both use the same keyboard sequence. The local server continues to serve the current game throughout.

Run `node tests/browser/face.mjs --sheet` to recreate the facial comparison using the stored `9f74206` atlas. Omit `centered` for the full solo sweep. Earlier comparisons read local Git objects from `389f03f`, `9718882` and `ea5d440`. After editing the turn master, `node tests/browser/deck.mjs` writes only the BL body and foreground atlas. The weapon artwork stays in place. `node tests/browser/sandbox-view.mjs` captures the browser and the native idle comparison. Run `node tests/browser/sheets.mjs` and `node tests/browser/movies.mjs` only to replace review files. Both accept individual viewer keys as arguments.

## Local recovery

| Point | What it preserves |
| --- | --- |
| `389f03f` | Last manually approved Phase 2.4.1 |
| `9718882` | Recovered Phase 2.5 with the retired Grenade Launcher, tests and viewer |
| `777eacf` | Crimson Rail, Experimental mapping, shotgun effects and ranges |
| `5e0601a` | Weapon-specific BL arm and grip layers |
| `4fe1110` | Full Phase 2.5.1 review build immediately before the upright revision |
| `34746cb` | Phase 2.5.2 upright artwork, standing bounds and regression checks |
| `ce0e9cc` | New review boards and animated clips |
| `ea5d440` | Full 2.5.2 build, preserved on both `checkpoint/phase-2.5.2-review` and `checkpoint/phase-2.5.3-before` |
| `a1d9272` | Directional three-quarter turn masters and upright release |
| `80ee69f` | Final lowered gaze and continuous keyboard checks |
| `61505f1` | Updated comparison sheets and captures |
| `9f74206` | Approved 2.5.3 stance and previous face on `checkpoint/phase-2.5.3-review` and `checkpoint/phase-2.5.4-before` |
| `29bc443` | Revised face and previous motion on `checkpoint/phase-2.5.4-review` and `checkpoint/phase-2.5.5-before` |
| `checkpoint/phase-2.5.5-review` | Body recoil, captured comparisons and verification |

To inspect the previous build from a clean working tree, create a separate branch. The current review commits stay on `experiment/phase-2.5-arsenal`.

```powershell
git status --short
git switch -c review/restore-2.5.4 29bc443
```

For the earlier Phase 2.4.1 baseline use a different branch name and `389f03f`. The approved Phase 2.5.5 branch is `experiment/phase-2.5-arsenal`. Return to the current review with `git switch experiment/phase-2.6-survival` and reload the browser.
