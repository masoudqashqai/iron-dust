# Character art

Use the supplied menu key art as the design reference. ID-01’s red crest, angular amber visor, chest stencil, and layered blue plates carry his silhouette. Black Lotus’s wine-highlighted brunette hair frames a compact face. Cool highlights separate the black catsuit from the near-side mechanical shoulder and the revolver grip.

## Artwork and assembly

The built-in image generator produced new right-facing character poses and an isolated weapon sheet using the approved art as reference. The working pose sheets are in [art-source](../art-source). The pixel assets use a shared palette per hero, binary transparency, registered feet, and foreground knuckle masks. The selection screen uses larger idle artwork from the same poses. [Generation prompts](ART_PROMPTS.md)

The gameplay body and hand atlases have matching 148 × 112 cells. Read rows from top to bottom and play the occupied cells from left to right. The fitted stance measures approximately 96 px for ID-01 and 80 px for Black Lotus.

| Row | Action | Frames | ID-01 fps | Black Lotus fps |
| --- | --- | ---: | ---: | ---: |
| 0 | Idle | 4 | 4 | 5 |
| 1 | Run | 6 | 9 | 12 |
| 2 | Jump | 2 | 8 | 10 |
| 3 | Fall | 2 | 6 | 7 |
| 4 | Fire | 3 | 13 | 12 |

ID-01’s upper body settles into his hips on contact. Black Lotus has a faster heel recovery and trailing hair. Each run combines four drawn running poses with two adjusted contact frames. Jump and fall share the tucked airborne pose across their transition.

## Extending the sheets

The origin of each cell is its top-left pixel. Place the cell’s foot anchor at the actor’s world position. Draw the body, place the gun’s grip on the frame’s hand anchor, then draw the matching foreground hand cell. The muzzle point uses weapon-local coordinates. Collision dimensions, selection-art sizes, frame rates, and grip coordinates are recorded in the [asset manifest](../js/data/assets.json).

Add left-facing art as a separate entry under each hero’s `facings` object. Across both directions, Black Lotus’s right arm must stay mechanical and her left arm gloved. Inspect the result with **Compare both**, **Guides**, and the animation selector before adding more poses.
