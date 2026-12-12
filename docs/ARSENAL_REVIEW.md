# IRON DUST · Local arsenal review

Phases 2.5, 2.5.1 and 2.5.2 are implemented locally. The remaining step is manual gameplay and visual approval. No publication or Phase 2.6 work is part of this review.

## Manual review

Open the [Combat Sandbox](http://127.0.0.1:8073/) and the [review viewer](http://127.0.0.1:8073/previews/arsenal.html) in separate tabs. If a browser already had the old build open, reload it. The game uses manifest revision 8. All sprite sheets and previews are checked in.

1. Select Black Lotus in solo. Jump twice with **E**, landing between jumps. Move above the target on the middle deck. Try **↓ + W** on the upper deck, first facing right, then facing left. Test from standing and after holding Down long enough to crouch. **G** shows the foot anchor and full standing box. Compare the [live capture](../previews/arsenal-live.png) and the [four-weapon study](../previews/arsenal-front.png).
2. Choose D, M, S and E with the DEV buttons and try both levels. Keep an eye on the grip and the first shot after a crouch. Compare the [old and new stances](../previews/arsenal-revision.png), [synchronized volleys](../previews/arsenal-recoil.png) and [entry and exit](../previews/arsenal-transition.png). The front pose keeps the same orientation after either approach.
3. While firing, add Left or Right for diagonal aim. Release the direction to return to the front view. Press Jump with Down held to [drop through the deck](../previews/arsenal-rail-drop.png). Release Fire while still on a deck to crouch, or release both buttons to stand.
4. Run toward the three targets on the upper deck with [Crimson Rail](../previews/arsenal-rail-run.png). Compare the [two levels](../previews/arsenal-rail.png). L2 can strike two different targets. Try both [shotgun effects](../previews/arsenal-shotguns.png) and compare [range endpoints](../previews/arsenal-range.png). In co-op, select E for both players to see the rocket and pulse together.

See [controls and all sixteen configurations](../README.md#weapon-statistics) and the [grip conventions](ART_DIRECTION.md#phase-252--black-lotus-facing-the-camera). The approved Phase 2.4.1 files recorded 480 px/s for the Magnum. The recovered Phase 2.5 build already used the requested 528 px/s, which remains in effect.

## Checks run locally

| Check | Result |
| --- | --- |
| Node tests | 66 passed, including repeated fire, pickups, penetration, exact shotgun endpoints, collision height and direction on release |
| Solo browser checks during arsenal work | 2,080 scenarios across 16 configurations, both facings, 13 starts and 25, 30, 60, 120 and 144 Hz |
| Targeted rerun after the front view landed | 240 BL deck, diagonal and drop scenarios at all five rates, plus 60 co-op HUD and gameplay checks |
| Front view | 256 samples across entry directions, levels, poses and flash states. Both hands overlap the weapon, the boots remain fixed and the muzzle stays centered |
| Comparison against Phase 2.5.1 | 5,696 ID and 6,976 BL renders outside the new stance matched in pixels and muzzle coordinates |
| Comparison against Phase 2.4.1 | 26 original assets byte-identical. 1,584 of 1,616 default renders unchanged. The other 32 are BL vertical fire and rise, checked separately. All 112 isolated projectile and impact comparisons matched |
| Other BL grips | 3,924 samples passed the clearance scan |
| Viewer | 24 choices loaded, including both directions and levels for the aim sheets. All 11 animated PNGs played at 1× and 2× |
| Live timing | Chrome also ran all four L2 weapons over the middle target with native animation timing and returned BL to her entry direction |

These results cover the local Chrome sandbox and dummy targets. The controlled refresh rates test game timing. They do not measure display performance on other devices. The perceived feel of recoil, pose transitions and balance still needs manual review. The early vertical aim clips under Earlier references in the README are historical.

## Reproduce

From the repository root, use Node.js 24 and the existing [local server](../README.md#launch). The browser scripts run Chrome with a temporary profile. Set `CHROME_PATH` if Chrome is installed elsewhere. No dependency installation or artwork generation is needed to play.

```powershell
node --test tests/*.mjs
node tests/browser/center.mjs
node tests/browser/unchanged.mjs
node tests/browser/defaults.mjs
node tests/browser/clearance.mjs
node tests/browser/solo.mjs centered
node tests/browser/coop.mjs
node tests/browser/viewer.mjs
```

Omit `centered` for the full solo sweep. Historical comparisons read local Git objects from `389f03f`, `9718882` and `4fe1110`. After editing the upright masters, `node tests/browser/deck.mjs` writes both front atlases. Run `node tests/browser/sheets.mjs` and `node tests/browser/movies.mjs` only to replace review files. Both accept individual viewer keys as arguments.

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
| `checkpoint/phase-2.5.2-review` | Complete local review including documentation |

To inspect the previous build from a clean working tree, create a separate branch. The current review commits stay on `experiment/phase-2.5-arsenal`.

```powershell
git status --short
git switch -c review/restore-2.5.1 4fe1110
```

For the approved baseline use a different branch name and `389f03f`. To return, run `git switch experiment/phase-2.5-arsenal` and reload the browser. No reset or force operation is needed.
