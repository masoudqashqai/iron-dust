# IRON DUST · Local arsenal review

Phase 2.5.3 is ready for local review. The remaining step is manual gameplay and visual approval. No publication or Phase 2.6 work is part of this review.

## Manual review

Open the [Combat Sandbox](http://127.0.0.1:8073/) and the [review viewer](http://127.0.0.1:8073/previews/arsenal.html) in separate tabs. If a browser already had the old build open, reload it. The game uses manifest revision 9. All sprite sheets and previews are checked in.

Start with [the five poses on a common baseline](../previews/arsenal-identity.png). Select 1× in the viewer for native pixel dimensions. Compare the [Magnum sequence](../previews/arsenal-continuity.png) and the [game-scale comparison](../previews/arsenal-sandbox.png). The IDLE figure is a reference drawn on the exported canvas copy. Only P1 is playing.

1. Select Black Lotus in solo. Jump twice with **E**, landing between jumps. Move above the target on the middle deck. Try **↓ + W** on the upper deck, first facing right, then facing left. Test from standing and after holding Down long enough to crouch. **G** shows the foot anchor and full standing box. Compare the [live capture](../previews/arsenal-live.png) and the [four-weapon study](../previews/arsenal-front.png).
2. Choose D, M, S and E with the DEV buttons and try both levels. Keep an eye on the grip and the first shot after a crouch. Compare the [old and new stances](../previews/arsenal-revision.png), [synchronized volleys](../previews/arsenal-recoil.png) and [entry and exit](../previews/arsenal-transition.png). The torso follows each approach. The mechanical arm stays on the viewer’s left.
3. While firing, add Left or Right for diagonal aim. Release the direction to return to the three-quarter turn. Press Jump with Down held to [drop through the deck](../previews/arsenal-rail-drop.png). Release Fire while still on a deck to crouch, or release both buttons to stand.
4. Run toward the three targets on the upper deck with [Crimson Rail](../previews/arsenal-rail-run.png). Compare the [two levels](../previews/arsenal-rail.png). L2 can strike two different targets. Try both [shotgun effects](../previews/arsenal-shotguns.png) and compare [range endpoints](../previews/arsenal-range.png). In co-op, select E for both players to see the rocket and pulse together.

See [controls and all sixteen configurations](../README.md#weapon-statistics) and the [grip conventions](ART_DIRECTION.md#phase-253--three-quarter-deck-aim). The approved Phase 2.4.1 files recorded 480 px/s for the Magnum. The recovered Phase 2.5 build already used the requested 528 px/s, which remains in effect.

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
node tests/browser/center.mjs
node tests/browser/unchanged.mjs
node tests/browser/defaults.mjs
node tests/browser/turns.mjs
node tests/browser/solo.mjs centered
node tests/browser/coop.mjs
node tests/browser/viewer.mjs
```

Omit `centered` for the full solo sweep. Historical comparisons read local Git objects from `389f03f`, `9718882` and `ea5d440`. After editing the turn master, `node tests/browser/deck.mjs` writes only the BL body and foreground atlas. The weapon artwork stays in place. `node tests/browser/sandbox-view.mjs` captures the browser and the native idle comparison. Run `node tests/browser/sheets.mjs` and `node tests/browser/movies.mjs` only to replace review files. Both accept individual viewer keys as arguments.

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
| `checkpoint/phase-2.5.3-review` | Complete local proposal and documentation |

To inspect the previous build from a clean working tree, create a separate branch. The current review commits stay on `experiment/phase-2.5-arsenal`.

```powershell
git status --short
git switch -c review/restore-2.5.2 ea5d440
```

For the approved baseline use a different branch name and `389f03f`. To return, run `git switch experiment/phase-2.5-arsenal` and reload the browser. No reset or force operation is needed.
