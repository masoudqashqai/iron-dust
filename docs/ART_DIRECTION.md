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

## Phase 2.5.2 · Black Lotus facing the camera

The approved upright reference supersedes the earlier semi-crouch for **straight-down fire from a one-way deck**. Keep the 80 px standing silhouette, upright spine, straight legs, planted boots and a lowered gaze beneath the swept burgundy fringe. Her anatomical right arm is mechanical and always appears on the viewer’s left. Keep her other shoulder relaxed. Show the slight forward reach through the overlapping forearms and the glove around the weapon. The barrel stays vertical.

The [four masters](../previews/arsenal-front.png) are drawn directly on the pixel grid in [lotus-front.js](../art-source/lotus-front.js). Both movement directions use one front view. The actor retains its last direction for release. Ordinary crouching, diagonal deck fire, the 16-frame run and airborne aim keep their directional artwork.

- [center-down.png](../assets/characters/black-lotus/center-down.png) pairs a body row and foreground fingers for each of D, M, S and E. Each 148 × 112 cell uses the same foot anchor at (55, 106). Columns show recoil, recovery, settled aim and entry from crouch. Only the hands, arms and a few hair pixels respond to recoil.
- [lotus-down.png](../assets/weapons/lotus-down.png) stores dedicated front views. The two columns select L1 and L2. Each 16 × 48 cell uses the same pivot at (8, 12). Draw it between body and fingers. The shared lift moves the hands, weapon, flash and shot origin together.
- The [pose table](../js/data/lotus-poses.js) stores the vertical grip and lift. The Magnum uses a compact hold. Make room for the SMG magazine, place the shotgun support farther out and move the rail glove lower down the long housing. Keep the split emitter visible at both levels.
- The [renderer](../js/engine/lotus.js) uses the front view only for BL’s `aimDown` and `aimRise`. Enter immediately on a shot from crouch. Use the existing directional return on release. A new action interrupts that return. Inspect [both entry directions](../previews/arsenal-revision.png), [recoil](../previews/arsenal-recoil.png) and [transitions](../previews/arsenal-transition.png).

## Phase 2.5.1 · Weapon handling and effects

For BL’s SMG, sawed-off and Crimson Rail, the [arm builder](../art-source/build-lotus.mjs) creates [holds.png](../assets/characters/black-lotus/holds.png). Each facing has paired 64 × 64 arm and foreground layers for three recoil offsets. Columns cover up, diagonal up, level, deck diagonal, air down, crouch or slide, and air diagonal down. The local pose table places the primary palm, both elbows and the supporting hand. Preserve the approved legs and foot timing when clearing the original sleeve. The original Magnum art remains in every directional pose.

Crimson Rail uses a forked silhouette with lit channels, a white pulse, magenta trail and brief electrical impact. ID’s shotgun uses gold-white streaks and metallic sparks. BL’s uses shorter, sharp white and crimson pellets. Keep individual paths readable at 1×. The [weapon](../art-source/build-arsenal.mjs) and [effects](../art-source/build-effects.mjs) builders contain the pixel masters.

## Phase 2.4.1 · Original grounded downward aim

Keep diagonal aim upright, with the feet planted and both hands supporting the weapon. ID holds the Gatling close to his chest. Black Lotus keeps her standing silhouette and her cybernetic right arm in both directions. In Phase 2.4.1 both vertical poses used a small knee bend and a five-pixel reduction in collision height. Only ID retains that reduction. BL now uses her full standing bounds.

The [grounded pose builder](../art-source/build-ground-aim.js) produces separate [ID](../assets/characters/id-01/ground-aim.png) and [BL](../assets/characters/black-lotus/ground-aim.png) sheets. Each 148 × 112 body cell has a matching hand mask directly below it. The three columns show recoil, recovery and settled aim. Vertical and diagonal poses start on rows 0 and 2 facing right, 4 and 6 facing left. The first column holds the rise and release transitions on rows 8 and 10 facing right, 12 and 14 facing left. These brief poses never delay a shot or movement.

In the [manifest](../js/data/assets.json), directional clips store their grips. BL’s vertical and rise entries now select her separate front artwork. Draw each directional body, rotate the weapon about the grip, then draw the foreground hand mask. ID’s vertical grip faces inward. Apply the same transform to the muzzle for both the flash and the projectile.

Airborne fire still uses the Phase 2.4 [ID](../assets/characters/id-01/deck.png) and [BL](../assets/characters/black-lotus/deck.png) sheets. The [original builder](../art-source/build-deck.js) uses `airDown` and `airDiagonal`. The `deckSeam` values align those upper bodies with the original jump and fall legs.

## Extending the sheets

The origin of each cell is its top-left pixel. Place the cell’s foot anchor at the actor’s world position. Draw the body, place the gun’s grip on the frame’s hand anchor, then draw the matching foreground hand cell. The muzzle point uses weapon-local coordinates. Collision dimensions, selection-art sizes, frame rates, and grip coordinates are recorded in the [asset manifest](../js/data/assets.json).

Keep left-facing art as a separate entry under each hero’s `facings` object. Across both directions, Black Lotus’s right arm must stay mechanical and her left arm gloved. Inspect the result with **Compare both**, **Guides**, and the animation selector before adding more poses.
