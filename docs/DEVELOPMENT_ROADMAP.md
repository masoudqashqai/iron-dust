# Development roadmap

1. **Phase 1 · Visual review.** Review the two masters at gameplay scale, check the foot contacts through a full run cycle, and watch the grips through firing recoil. The comparison sheet and character showcase are the review surfaces.
2. **Next phase · Movement and facing.** After visual approval, draw the opposite-facing art, refine transitions using the review feedback, and tune movement and firing for both players in the test room. Check Black Lotus’s mechanical right arm in each direction.
3. **Stage production.** Develop Dust Outpost first, once the movement, combat and level design decisions below are settled. Follow it with Iron Convoy and Black Furnace, reviewing each stage and its boss together.

## Proposed platform controls for the next session

- Add drop-through support to pass-through platforms. While standing on one, **Down + Jump** should drop the fighter through the platform in place of a slide.
- While standing on a platform, **Down + Fire** should shoot straight down. **Down + Left or Right + Fire** should shoot diagonally downward from the platform, with the fighter still grounded.
- At the lowest ground level, keep horizontal crouched fire and prevent shots aimed into the floor.
- Review how crouching, sliding, downward aiming and dropping through platforms compete for the same inputs before implementing these rules.

## Before Stage 1

Apply the approved level design principles below. Finalize platform types, combat layouts, movement mechanics and enemy placement rules before building Dust Outpost. Keep core mechanics settled during stage production and revisit them only when a stage genuinely requires it.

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
- Match the approved menu artwork faithfully in every character portrait. Create five expressive portraits each for ID, BL, and DD, and two or three for each secondary boss.
- Express ID’s emotions through changing visor shapes, mechanical facial features, eye illumination, and glitch effects. Keep BL elegant, commanding, sarcastic, and PG-13.
- Include a short joke where DD mistakes BL for Blade and she corrects him with “Black Lotus.” Include one brief, indirect DD/Diddy wordplay joke without explicit real-world references.
- End Stage 3 with DD revealing that he is only part of a larger conspiracy, followed by an explosion and an open ending.
