# Character art

## Official visual reference

The [approved IRON DUST key art](../assets/ui/menu-keyart.png) is the main menu background and the primary visual reference for all future character portraits and dialogue assets. Keep the original file at its native 1672 × 941 resolution. Match the characters’ silhouettes, proportions, colors and identifying details across expressions and crops.

- **ID-01 (ID)** has a red crest, angular amber visor, chest stencil and layered blue armor. When the Gatling appears in a portrait or dialogue scene, match its larger scale in the official artwork.
- **Black Lotus (BL)** has wine-highlighted brunette hair, a glossy black catsuit and a mechanical right arm. Her revolver carries the **black lotus engraving**. Reserve the DD emblem for Dr. Doomsday.

## Artwork and assembly

The built-in image generator produced new right-facing character poses and an isolated weapon sheet using the approved art as reference. The working pose sheets are in [art-source](../art-source). The pixel assets use a shared palette per hero, binary transparency, registered feet, and foreground knuckle masks. The selection screen uses larger idle artwork from the same poses. [Generation prompts](ART_PROMPTS.md)

The gameplay body and hand atlases have matching 148 × 112 cells. Read rows from top to bottom and play the occupied cells from left to right. The fitted stance measures approximately 96 px for ID-01 and 80 px for Black Lotus. The table records the initial Phase 1 clips. Use the current [manifest](../js/data/assets.json) for playback, including ID’s eight-frame run and BL’s 16-frame run.

| Row | Action | Frames | ID-01 fps | Black Lotus fps |
| --- | --- | ---: | ---: | ---: |
| 0 | Idle | 4 | 4 | 5 |
| 1 | Run | 6 | 9 | 12 |
| 2 | Jump | 2 | 8 | 10 |
| 3 | Fall | 2 | 6 | 7 |
| 4 | Fire | 3 | 13 | 12 |

ID-01’s upper body settles into his hips on contact. Black Lotus has a faster heel recovery and trailing hair. Each run combines four drawn running poses with two adjusted contact frames. Jump and fall share the tucked airborne pose across their transition.

## Phase 2.7.3.3 · Black Lotus L2 Magnum side view

The former L2 [trim](../assets/weapons/magnum-trim.png) extended below the front of the [L1 sprite](../assets/weapons/magnum.png). The bend was visible in the original pixels before mirroring or HUD scaling. The [new L2 sprite](../assets/weapons/magnum-2.png) uses a straight steel highlight, a distinct cylinder, a small opening in the guard and a crimson grip. The comparison viewer retains the old layers for reference.

The [L2 definition](../js/data/weapons.js) selects a single 22 × 10 side view with the original grip at (3, 7) and muzzle at (21, 3). The existing hand mask, recoil frames, mirroring and rotations still apply. The separate 16 × 48 vertical view at (16, 0) in [lotus-down.png](../assets/weapons/lotus-down.png) is unchanged. Rebuild only this side view with `node art-source/build-arsenal.mjs --magnum-only`.

Compare [L1, previous L2 and revised L2](../previews/magnum-l2-comparison.png) at 1× and 8× or use the [interactive viewer](http://127.0.0.1:8073/previews/levels.html?v=2.7.3.3). The [pose sheet](../previews/magnum-l2-poses.png) shows both directions at 1×. Native 1152 × 648 captures show [standing fire](../previews/magnum-l2-right.png), [running left](../previews/magnum-l2-left.png) and [diagonal aim](../previews/magnum-l2-aim.png).

## Phase 2.6.5 · Grounded overhead aim

ID uses the squared helmet from the [approved candidate](../previews/vertical-masters-265.png). The brow, visor and lower plate follow the bearing in the original idle and firing frames. The [drawing code](../js/engine/gaze.js) keeps the airborne and diagonal details separate.

Black Lotus uses [rear A revision 03](../previews/lotus-rear-A-v3.png) for both movement directions. The player’s last facing controls the exit. Never flip this rear view. Her mechanical arm stays on the viewer’s right. D and S share the raised silhouette. M and E keep the elbows tucked and the glove pixels behind the prop. The round shoulder plate sits in front.

- The [overhead atlas](../assets/characters/black-lotus/overhead.png) has seven columns and eight rows of 148 × 112 cells. The foot anchor is (55, 106). Each category in D, M, S, E order has a body row and a foreground row. The columns show impact, compression, recovery, follow-through, settled aim, entry and entry with a shot.
- The [key drawings](../art-source/phase-265/lineup.js) and [reaction poses](../art-source/lotus-overhead.js) articulate the chest, shoulders, elbows and head over fixed hips. The loose curls lift and settle after the roots. The Magnum snaps back, the SMG gives a short pulse, the sawed-off compresses deepest and the Rail holds briefly before easing out. See the [half-speed clip](../previews/upward-recoil-265.png).
- The [pose table](../js/data/lotus-poses.js) drives the animation and [renderer](../js/engine/lotus.js) at both levels. The first shot can interrupt entry. An earlier shot on cooldown cannot replay its flash. Neutral release passes through the existing diagonal for 35 ms. Movement, jumping or another aim can interrupt the return.

Run `node tests/browser/overhead-atlas.mjs` with the local server running to rebuild this atlas. The builder checks settled frames against the approved layers and verifies that the hips and feet stay fixed. The game loads the finished atlas directly. The [2.6.4 comparison](../previews/upward-aim-264.png) is historical.

## Phase 2.6.3 · Upward aim

The [gameplay comparison](../previews/upward-aim-263.png) pairs each previous pose with the current one at native size and 4×. Keep the approved horizontal silhouettes. The arms and weapon carry the angle.

The [directional pixel drawings](../js/engine/gaze.js) keep BL’s dark eye shape one pixel higher on the ground. The overhead adjustment covers 5 × 10 pixels and the diagonal one covers 4 × 9. Preserve the hairline, curls and outer cheek from the moving cel.

ID keeps his original moving crest and round side bearing. The amber visor rises two pixels overhead and one on the diagonal. Align it with the lower face on the run. In the air, leave the original jaw and collar intact. Preserve [ID's approved 2.6.1 downward artwork](../previews/directional-aim.png) and BL's approved 2.5.5 downward turn and recoil.

Place the drawings on the cached body before the moving arms, receiver, hands and damage reaction are drawn. A dot leaves the underlying pixel intact and a dash clears the old contour. The head follows the firing grip displacement, with separate offsets for run lean and airborne poses. Reflect only the patch into each facing's existing artwork. The [aim renderer](../js/engine/aim.js) and [two-handed BL renderer](../js/engine/lotus.js) share the same drawings across weapons and levels. BL's downward poses bypass the gaze drawings.

## Phase 2.5.5 · Vertical recoil

The [motion comparison](../previews/arsenal-reaction.png) uses the horizontal firing animation as a reference. Keep the 2.5.4 face and the planted base intact. The torso turns at the waist, the shoulders rise independently, and the hands keep their grip as the elbows flex. Draw the loose hair a beat behind the crown. Compare the [slow detail](../previews/arsenal-reaction-detail.png) with the native view.

The Magnum snaps up and back. The SMG pulses at the shoulders with a steady head. The sawed-off has the largest lift and longest return. Crimson Rail rises more vertically and briefly holds its height. The [timing table](../js/data/lotus-poses.js) measures the end of each pose in milliseconds after a shot. The input and flash clocks stay independent of these drawing choices.

## Phase 2.5.3 · Three-quarter deck aim

Use the approved game sprites as the primary model. The [standing and running comparison](../previews/arsenal-identity.png) puts them beside the two most recent deck poses on the same foot line. Phase 2.5.2 drew a new face, compressed the loose locks and reflected one boot to create the other. The 33 px stance and its heavier calf highlights changed her outline when she switched aim. Phase 2.5.3 restores the standing pose’s 47 px footprint and keeps the original 80 px height.

The [turn master](../art-source/lotus-turn.js) samples the approved idle cel directly. It preserves the swept crown, loose curls, hip chain, boot straps and asymmetrical foot contacts. Repaint the eye line and chin for the lowered gaze. Fill the suit where the raised arm used to cross the chest. The slight torso turn follows the previous travel direction. Keep the arms mostly extended and show their forward reach through the hands’ overlap with the housing. The [menu art](../assets/ui/menu-keyart.png) guides materials and expression. The earlier concept guides the posture.

- [center-down.png](../assets/characters/black-lotus/center-down.png) now has six columns for impact, peak, return, follow-through, settled aim and entry from crouch. Rows 0–7 cover right entry and 8–15 left entry. Each group pairs a body row and foreground fingers for D, M, S and E. Every 148 × 112 cell uses the same foot anchor at (55, 106).
- Reflect only the directional base. Draw the mechanical right arm on the viewer’s left for both turns. Place the original circular shoulder cap separately and adjust the near and far elbows. Preserve the opposing hand’s glove and finger silhouettes. Keep the boots fixed in every frame.
- [lotus-down.png](../assets/weapons/lotus-down.png) retains the Phase 2.5.2 vertical weapon views. Each 16 × 48 cell uses the pivot at (8, 12). The two columns select L1 and L2. The [pose table](../js/data/lotus-poses.js) keeps the weapon, grip, flash and shot origin moving together. Keep both hands close together for the Magnum, allow room for the SMG magazine, support the shotgun farther out, and place the rail glove lower down its housing.
- The [renderer](../js/engine/art.js) selects the turn only for BL’s vertical deck fire and rise from crouch. During the existing 40 ms release it uses the settled upright diagonal cel. This removes the old knee dip. An input interrupts the release immediately. Diagonal play, the 16-frame run and airborne aim keep their existing artwork and timing.

Review the [two directions](../previews/arsenal-revision.png), [all weapon grips](../previews/arsenal-front.png), [sustained fire](../previews/arsenal-recoil.png), [Magnum transitions](../previews/arsenal-continuity.png) and [sandbox reference](../previews/arsenal-sandbox.png). The IDLE figure appears only on the comparison copy.

## Phase 2.5.1 · Weapon handling and effects

For BL’s SMG, sawed-off and Crimson Rail, the [arm builder](../art-source/build-lotus.mjs) creates [holds.png](../assets/characters/black-lotus/holds.png). Each facing has paired 64 × 64 arm and foreground layers for three recoil offsets. Columns cover up, diagonal up, level, deck diagonal, air down, crouch or slide, and air diagonal down. The local pose table places the primary palm, both elbows and the supporting hand. Preserve the approved legs and foot timing when clearing the original sleeve. The Magnum keeps its original directional poses.

Crimson Rail uses a forked silhouette with lit channels, a white pulse, magenta trail and brief electrical impact. ID’s shotgun uses gold-white streaks and metallic sparks. BL’s uses shorter, sharp white and crimson pellets. Keep individual paths readable at 1×. The [weapon](../art-source/build-arsenal.mjs) and [effects](../art-source/build-effects.mjs) builders contain the pixel masters.

## Phase 2.4.1 · Original grounded downward aim

Keep diagonal aim upright, with the feet planted and both hands supporting the weapon. ID holds the Gatling close to his chest. Black Lotus keeps her standing silhouette and her cybernetic right arm in both directions. In Phase 2.4.1 both vertical poses used a small knee bend and a five-pixel reduction in collision height. Only ID retains that reduction. BL now uses her full standing bounds.

The [grounded pose builder](../art-source/build-ground-aim.js) produces separate [ID](../assets/characters/id-01/ground-aim.png) and [BL](../assets/characters/black-lotus/ground-aim.png) sheets. Each 148 × 112 body cell has a matching hand mask directly below it. The three columns show recoil, recovery and settled aim. Vertical and diagonal poses start on rows 0 and 2 facing right, 4 and 6 facing left. The first column holds the rise and release transitions on rows 8 and 10 facing right, 12 and 14 facing left. These brief poses never delay a shot or movement.

In the [manifest](../js/data/assets.json), directional clips store their grips. BL’s vertical and rise entries now select her separate front artwork. Draw each directional body, rotate the weapon about the grip, then draw the foreground hand mask. ID’s vertical grip faces inward. Apply the same transform to the muzzle for both the flash and the projectile.

Airborne fire still uses the Phase 2.4 [ID](../assets/characters/id-01/deck.png) and [BL](../assets/characters/black-lotus/deck.png) sheets. The [original builder](../art-source/build-deck.js) uses `airDown` and `airDiagonal`. The `deckSeam` values align those upper bodies with the original jump and fall legs.

## Extending the sheets

The origin of each cell is its top-left pixel. Place the cell’s foot anchor at the actor’s world position. Draw the body, place the gun’s grip on the frame’s hand anchor, then draw the matching foreground hand cell. The muzzle point uses weapon-local coordinates. Collision dimensions, selection-art sizes, frame rates, and grip coordinates are recorded in the [asset manifest](../js/data/assets.json).

Keep left-facing art as a separate entry under each hero’s `facings` object. Across both directions, Black Lotus’s right arm must stay mechanical and her left arm gloved. Inspect the result with **Compare both**, **Guides**, and the animation selector before adding more poses.
