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

## Phase 2.4.1 · Grounded downward aim

Keep diagonal aim upright, with the feet planted and both hands supporting the weapon. ID holds the Gatling close to his chest. Black Lotus keeps her standing silhouette and her cybernetic right arm in both directions. For vertical fire, both fighters bend their knees slightly. The collision box stays anchored at the feet and loses five pixels of height only during vertical aim on a deck.

The [grounded pose builder](../art-source/build-ground-aim.js) produces separate [ID](../assets/characters/id-01/ground-aim.png) and [BL](../assets/characters/black-lotus/ground-aim.png) sheets. Each 148 × 112 body cell has a matching hand mask directly below it. The three columns show recoil, recovery and settled aim. Vertical and diagonal poses start on rows 0 and 2 facing right, 4 and 6 facing left. The first column holds the rise and release transitions on rows 8 and 10 facing right, 12 and 14 facing left. These brief poses never delay a shot or movement.

In the [manifest](../js/data/assets.json), `aimDown` and `aimDiagonal` store the grips for 90° and 45° downward fire. Draw the body, rotate the original weapon about the grip, then draw the foreground hand mask. ID’s vertical grip faces inward. Apply the same transform to the muzzle for both the flash and the projectile.

Airborne fire still uses the Phase 2.4 [ID](../assets/characters/id-01/deck.png) and [BL](../assets/characters/black-lotus/deck.png) sheets. The [original builder](../art-source/build-deck.js) uses `airDown` and `airDiagonal`. The `deckSeam` values align those upper bodies with the original jump and fall legs.

## Extending the sheets

The origin of each cell is its top-left pixel. Place the cell’s foot anchor at the actor’s world position. Draw the body, place the gun’s grip on the frame’s hand anchor, then draw the matching foreground hand cell. The muzzle point uses weapon-local coordinates. Collision dimensions, selection-art sizes, frame rates, and grip coordinates are recorded in the [asset manifest](../js/data/assets.json).

Keep left-facing art as a separate entry under each hero’s `facings` object. Across both directions, Black Lotus’s right arm must stay mechanical and her left arm gloved. Inspect the result with **Compare both**, **Guides**, and the animation selector before adding more poses.
