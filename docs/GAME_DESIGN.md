# Game design

IRON DUST is a single-player and local two-player run-and-gun set in a rebellious dieselpunk industrial world. ID-01 carries a heavy rotary cannon. Black Lotus carries a custom .44 Magnum. The heroes should feel distinct even when crossing the same platform.

The Phase 1 room gives ID-01 a slower stride and jump, and Black Lotus a quicker pace and higher jump. A flash and tracer show where each gun fires. Players can loop any pose side by side or switch to Live for input-driven transitions. Focus loss clears keyboard state and pauses the room.

Future combat is built around health, readable attack warnings, checkpoints, and cooperative play without friendly fire. Each planned stage shares an environment art family between its run-and-gun chapter and its boss chapter.

## Platform combat

The [input table](../README.md#platform-controls) applies independently to each player. Both Jump bindings use the same action. A fresh Down + Jump press takes priority over firing. A held key, a slide on cooldown or an airborne Down + Jump cannot trigger another move. Opposite horizontal inputs cancel. Resolve aim after landing so continuous fire immediately follows the new surface rules.

[Surface collision](../js/engine/platforms.js) uses the fighter’s current support object. Its kind determines the controls, even when two surfaces share an elevation.

| Kind | Geometry and contact | Down + Jump | Down + Fire |
| --- | --- | --- | --- |
| `ground` | Continuous floor at the world’s ground height | Slide | Horizontal crouched fire |
| `oneWay` | Top edge at `x, y` with a width and 5 px foot allowance at each end. Feet land only on descent. | Drop through this deck | Stationary vertical or diagonal fire through the deck |
| `solid` | Elevated rectangle with width and height. Its sides and underside also stop the fighter. | Slide | Horizontal crouched fire |
| No support | Airborne with horizontal control | No slide or drop | Vertical or diagonal fire |

Dropping clears jump buffering and edge grace. Only the dropping fighter ignores the originating deck, until their feet pass its top. The first lower surface crossed catches the fighter, independent of platform order. No shared collision flags change. Projectiles pass through decks. The sandbox has no elevated solid blocks or projectile-blocking scenery.

## Level design

Each of the three stages has two chapters. Chapter 1 targets approximately 2–3 minutes of run-and-gun gameplay. Chapter 2 targets approximately 1–2 minutes of boss combat.

| Stage | Chapter 1 · Run-and-gun | Chapter 2 · Boss |
| --- | --- | --- |
| Dust Outpost | Border Breach | Outpost Crusher |
| Iron Convoy | Rail Pursuit | Iron Behemoth |
| Black Furnace | Foundry Descent | Doomsday Core |

Both players share a side-scrolling camera in co-op. Limit each combat section to three platform elevation levels at most. Combine placed enemies, controlled enemy waves, environmental hazards and checkpoints. Build encounters around jumping, crouching, sliding, dropping through platforms and shooting in eight directions. Raise difficulty gradually while keeping the game more forgiving than Contra.

## Enemy progression

The campaign features six regular enemy archetypes and three unique bosses. Reuse the original assets for each returning enemy type.

| Stage | New enemy types | Returning enemy types | Boss |
| --- | --- | --- | --- |
| 1 · Dust Outpost | Two, one easier than the other | None | Outpost Crusher |
| 2 · Iron Convoy | Two harder types | Both Stage 1 types | Iron Behemoth |
| 3 · Black Furnace | Two advanced types | Both types introduced in Stage 2 only. No Stage 1 enemies. | Dr. Doomsday, two phases |

## Music direction

Write original 32-bit-era arcade music with *Contra: Hard Corps* as the primary musical inspiration. Combine industrial dark synth, heavy metal riffs, retro FM synthesis, distorted bass and mechanical percussion to match IRON DUST’s rebellious industrial run-and-gun identity.

All seven core tracks must loop seamlessly.

| Stage | Gameplay | Boss combat |
| --- | --- | --- |
| Dust Outpost | One stage track | One Outpost Crusher track |
| Iron Convoy | One stage track | One Iron Behemoth track |
| Black Furnace | One stage track | Two distinct tracks, one per Dr. Doomsday phase |

Menu and ending music will be designed later.
