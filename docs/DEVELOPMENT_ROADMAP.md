# Development roadmap

1. **Through Phase 2.3 · Approved baseline.** Both heroes have directional artwork, distinct movement and firing, and local co-op controls. Preserve foot contact, grips during recoil and Black Lotus’s mechanical right arm in each direction.
2. **Phase 2.4.1 · Approved locally.** Grounded aim and platform combat were accepted at `389f03f`.
3. **Phases 2.5 through 2.5.5 · Local review.** The three-quarter deck pose is approved. The new upper-body recoil awaits manual review.
4. **Stage production · Planned.** Develop Dust Outpost first, once the movement, combat and level design decisions below are settled. Follow it with Iron Convoy and Black Furnace, reviewing each stage and its boss together.

## Phase 2.4 · Platform mechanics verified

- The Combat Sandbox has two overlapping one-way decks, a solid floor and targets on all three levels. Each fighter tracks support independently.
- **Down + Jump** drops through one deck or slides on solid ground. A drop takes priority over firing. Holding Jump cannot chain drops.
- **Down + Fire** aims straight down on a deck. Add Left or Right to aim diagonally without moving. On solid ground these combinations fire horizontally from a crouch.
- ID and BL have dedicated downward aiming and recoil poses in both directions. The original airborne leg animation continues during a drop.

## Phases 2.5 through 2.5.5 · Awaiting manual approval

- **2.5** completed the character-specific arsenal with four categories per fighter, two levels, pickups, independent co-op loadouts and range controls.
- **2.5.1** introduced Crimson Rail in BL’s Experimental slot, individual grips, distinct shotgun effects and 10% more shotgun range at both levels. ID keeps the Rocket Launcher.
- **2.5.2** replaced BL’s semi-crouch for vertical deck fire with an upright front view. Both travel directions use the same artwork and full standing bounds. The former stance remains available at `4fe1110`. The straight-on redraw at `ea5d440` failed the character continuity review.
- **2.5.3** restores the approved hair and standing silhouette, adds directional three-quarter deck turns for all four BL weapons and removes the dip on release. The stance and handling were approved at `9f74206`.
- **2.5.4** refines only the facial pixels during vertical deck fire. The [face comparison](../previews/arsenal-face.png) shows the approved horizontal reference, previous face and proposed face in both directions.
- **2.5.5** adds [weapon-specific upper-body recoil](../previews/arsenal-reaction.png) to BL’s vertical deck fire and keeps the face from `29bc443`.

Review the [game](http://127.0.0.1:8073/) and [comparison viewer](http://127.0.0.1:8073/previews/arsenal.html). See [test results and local checkpoints](ARSENAL_REVIEW.md). The public preview remains at Phase 2.3. Publishing, Phase 2.6 and stage production are on hold for manual approval.

## Before Stage 1

Apply the approved level design principles below. Review platform and movement behavior, then finalize platform use, combat layouts and enemy placement rules before building Dust Outpost. Solid ledges have a collision model for future use. Environmental projectile blocking and stage geometry remain future work. Keep core mechanics settled during stage production and revisit them only when a stage genuinely requires it.

The public Combat Sandbox is a development preview for testing the current build.

## Approved level design and enemy progression

Each of the three stages opens with 2–3 minutes of run-and-gun gameplay and closes with 1–2 minutes of boss combat. These are approximate targets. Use a shared side-scrolling camera in co-op and up to three platform elevation levels per combat section.

Combine placed enemies, controlled waves, environmental hazards and checkpoints. Design encounters around jumping, crouching, sliding, dropping through platforms and eight-direction shooting. Increase difficulty gradually and keep it more forgiving than Contra.

Introduce six regular enemy archetypes across three stages and reuse their assets according to the [stage roster](GAME_DESIGN.md#enemy-progression). Each stage has a unique boss.

1. **Dust Outpost** introduces two enemy types, one easier than the other, followed by Outpost Crusher.
2. **Iron Convoy** brings back both Stage 1 types and adds two harder types, followed by Iron Behemoth.
3. **Black Furnace** brings back only the two types introduced in Stage 2 and adds two advanced types. Dr. Doomsday is the two-phase final boss.

## Approved music direction

Plan seven original, seamlessly looping tracks in the [32-bit arcade style](GAME_DESIGN.md#music-direction). Use one gameplay track per stage, one boss track each for Stages 1 and 2, and a distinct track for each of Dr. Doomsday’s two phases. Defer menu and ending music until later.

## Approved narrative and visual direction

- Use **ID**, **BL**, and **DD** in-game for ID-01, Black Lotus, and Dr. Doomsday.
- Keep the story minimal, humorous, and secondary to arcade gameplay. Use short, skippable dialogue sequences in the style of Contra over the actual gameplay environment.
- Design original dialogue boxes inspired by Persona 5 Royal. Use bold, angular comic-book graphics with an industrial punk identity.
- Use the [official menu artwork](../assets/ui/menu-keyart.png) as the primary reference for all portraits and dialogue assets. Follow the [character details](ART_DIRECTION.md#official-visual-reference), including ID’s larger Gatling and BL’s black lotus engraving.
- Create five expressive portraits each for ID, BL, and DD, and two or three for each secondary boss.
- Express ID’s emotions through changing visor shapes, mechanical facial features, eye illumination, and glitch effects. Keep BL elegant, commanding, sarcastic, and PG-13.
- Include a short joke where DD mistakes BL for Blade and she corrects him with “Black Lotus.” Include one brief, indirect DD/Diddy wordplay joke without explicit real-world references.
- End Stage 3 with DD revealing that he is only part of a larger conspiracy, followed by an explosion and an open ending.
