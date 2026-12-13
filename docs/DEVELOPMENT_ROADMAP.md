# Development roadmap

1. **Through Phase 2.3 · Approved baseline.** Both heroes have directional artwork, distinct movement and firing, and local co-op controls. Preserve foot contact, grips during recoil and Black Lotus’s mechanical right arm in each direction.
2. **Phase 2.4.1 · Approved locally.** Grounded aim and platform combat were accepted at `389f03f`.
3. **Phases 2.5 through 2.5.5 · Approved locally.** The full arsenal and BL refinements were manually approved at `49ffbaf`.
4. **Phase 2.6 · Implemented locally.** Player survival, recovery, rewards and the HUD await manual approval.
5. **Phase 2.6.1 · Implemented locally.** Directional head artwork awaits manual approval alongside Phase 2.6.
6. **Stage production · Planned.** Develop Dust Outpost first, once the movement, combat and level design decisions below are settled. Follow it with Iron Convoy and Black Furnace, reviewing each stage and its boss together.

## Phase 2.4 · Platform mechanics verified

- The Combat Sandbox has two overlapping one-way decks, a solid floor and targets on all three levels. Each fighter tracks support independently.
- **Down + Jump** drops through one deck or slides on solid ground. A drop takes priority over firing. Holding Jump cannot chain drops.
- **Down + Fire** aims straight down on a deck. Add Left or Right to aim diagonally without moving. On solid ground these combinations fire horizontally from a crouch.
- ID and BL have dedicated downward aiming and recoil poses in both directions. The original airborne leg animation continues during a drop.

## Phases 2.5 through 2.5.5 · Approved

- **2.5** completed the character-specific arsenal with four categories per fighter, two levels, pickups, independent co-op loadouts and range controls.
- **2.5.1** introduced Crimson Rail in BL’s Experimental slot, individual grips, distinct shotgun effects and 10% more shotgun range at both levels. ID keeps the Rocket Launcher.
- **2.5.2** replaced BL’s semi-crouch for vertical deck fire with an upright front view. Both travel directions use the same artwork and full standing bounds. The former stance remains available at `4fe1110`. The straight-on redraw at `ea5d440` failed the character continuity review.
- **2.5.3** restores the approved hair and standing silhouette, adds directional three-quarter deck turns for all four BL weapons and removes the dip on release. The stance and handling were approved at `9f74206`.
- **2.5.4** refines only the facial pixels during vertical deck fire. The [face comparison](../previews/arsenal-face.png) shows the approved horizontal reference, previous face and proposed face in both directions.
- **2.5.5** adds [weapon-specific upper-body recoil](../previews/arsenal-reaction.png) to BL’s vertical deck fire and keeps the face from `29bc443`.

The [arsenal viewer](http://127.0.0.1:8073/previews/arsenal.html) and [verification history](ARSENAL_REVIEW.md) remain available for comparison.

## Phase 2.6 · Implementation complete, pending manual approval

- Independent HP, guard, knockback, lives, collapse, safe return and elimination are integrated in solo and local co-op. The last elimination opens Game Over with Retry and Main menu.
- Teal repairs, gold lives and the 15 / 30 / 50 streak awards extend the sandbox. The new HUD keeps player information above the separate development counters.
- Each player's streak and extra maximum HP last until their own death. Preserve their [survival state](GAME_DESIGN.md#streaks-and-chapter-transitions) across future stage and chapter changes. Co-op can override the shared thresholds.
- The [local game](http://127.0.0.1:8073/) includes test lanes, a shock pad and Survival controls. Review the [clips](http://127.0.0.1:8073/previews/survival.html) and [verification notes](SURVIVAL_REVIEW.md) before approving the character art and gameplay.
- The public preview remains at Phase 2.3. Publication, actual enemy encounters, stage checkpoints, campaign transitions, final audio and stage production remain future work. Revisit streak pacing when encounters have real enemy counts.

## Phase 2.6.1 · Implementation complete, pending manual approval

- BL raises her chin and eyes for overhead fire and looks slightly higher for diagonal fire. ID tilts his helmet and visor upward and lowers his gaze for deck and airborne fire.
- The [directional artwork](ART_DIRECTION.md#phase-261--directional-aim) shares head poses across both levels of the arsenal and both facings. BL's downward animations and ID's close hold are preserved.
- Compare the [native gameplay and head details](../previews/directional-aim.png) and play the [local build](http://127.0.0.1:8073/). Await developer approval of both phases before continuing. Publication, Phase 2.7, sound, dialogue and stage development remain on hold.

## Development policy for future sessions

Prioritize implementation, responsive play and polished, consistent artwork. Preserve approved art, alignment, collision and motion. Save a local recovery point before resuming interrupted work.

- **Use essential verification for incremental changes.** Read prior results, run relevant automated tests and a short browser smoke test, check changed assets load and exercise representative gameplay. Cover both heroes when applicable and local co-op for independent player state. Investigate failures, fix them and recheck the affected path.
- **For art changes**, inspect a small set of native gameplay renders. Use one compact comparison sheet when useful. Leave extensive galleries, repeated recordings, exhaustive pixel comparisons, weapon permutations, input sweeps and refresh-rate matrices out of routine work.
- **Expand coverage** for major integrations, significant architecture changes, public releases or a specific risk that needs deeper investigation. Keep successful prior checks as history and focus new evidence on what changed.
- **Stop for the developer's manual approval** of appearance, animation, feel and balance. Record open issues and rollback points. Keep publication separate from local review.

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
