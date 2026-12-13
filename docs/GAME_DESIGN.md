# Game design

IRON DUST is a single-player and local two-player run-and-gun set in a rebellious dieselpunk industrial world. ID-01 carries a heavy rotary cannon. Black Lotus carries a custom .44 Magnum. The heroes should feel distinct even when crossing the same platform.

The Phase 1 room gives ID-01 a slower stride and jump, and Black Lotus a quicker pace and higher jump. A flash and tracer show where each gun fires. Players can loop any pose side by side or switch to Live for input-driven transitions. Focus loss clears keyboard state and pauses the room.

The Combat Sandbox supports health, lives, telegraphed hazards and cooperative play without friendly fire. Campaign checkpoints and stage transitions remain planned. Each stage will share an environment art family between its run-and-gun chapter and its boss chapter.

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

BL stands upright when firing straight down from a one-way deck. She turns partway toward the camera while retaining her travel direction. Only the artwork changes during the turn. The brief release uses her upright diagonal cel. Her collision box is 19 × 71 px, including the first shot from a crouch. Ordinary crouching stays at 47 px high. ID keeps his 78 px deck pose and 83 px standing height. Directional input immediately selects diagonal aim, and a drop immediately restores the airborne pose.

## Arsenal

[All sixteen configurations](../README.md#weapon-statistics) share the same controls. D selects a signature weapon, M an automatic weapon, S a shotgun, and E an Experimental weapon. The HUD and the selected loadout belong to each player. A different pickup equips L1, a matching pickup upgrades it, and a further match shows MAX. At simultaneous contact the lower player number gets the pickup. The range replaces each pickup after two seconds. Its DEV buttons can change the category or level independently.

The Phase 2.5.1 revision retired BL’s Grenade Launcher. Crimson Rail fires immediately on a clear cooldown, then repeats at 3.5 pulses/s with Fire held. Each pulse travels straight at 1,400 px/s with zero gravity. L1 does 4 HP to one target. L2 does 5 HP to each of up to two distinct targets. The L2 Heavy Machine Gun uses the same penetration rule. The original Rocket Launcher keeps its direct hit and distance-based splash, excluding the direct victim.

| Shotgun | L1 range before → after | L2 range before → after | Speed in px/s |
| --- | --- | --- | --- |
| Heavy | 244 → 268.4 | 270 → 297 | 760 |
| Sawed-off | 174 → 191.4 | 194 → 213.4 | 650 |

Each pellet travels 10% farther at its original speed. Lifetime is range divided by speed. An angled pellet’s horizontal displacement is shorter than its path. Counts, spread, damage and shot intervals stayed fixed. Other rounds last at most 2.5 seconds, except rockets at 3 seconds.

The [projectile simulation](../js/engine/projectiles.js) resolves swept contacts by time, including moving dummies. A round retains its launch definition after a pickup or upgrade. It cannot hit the same target twice or damage a player. The floor and solid surfaces stop flight. One-way decks let rounds through. The flash and the shot share the same muzzle position. The SMG’s spread and the shotgun fans remain centered around the selected direction.

## Player survival

Each fighter owns a [Vitals](../js/engine/survival.js) instance. ID starts at **12 HP** and BL at **10 HP**. Each has three lives including the active one, capped at five. The arcade HUD tracks each player’s health, lives, streak and loadout. The separate DEV counters accumulate hits, damage dealt and takedowns across lives.

The [training lanes](../js/entities/training.js) warn before each shot. A violet bolt deals 1 HP and a heavy orange pulse deals 2 HP. The first fighter in the path intercepts the shot, even during immunity. The shock pad deals 1 HP and can hit again after protection expires. A nonlethal hit starts a 0.2 s reaction and 1.2 s of immunity measured from impact. Brackets at the boots show protection. At 1 HP, sparks and a Critical warning appear. Movement and firing remain responsive.

The teal **H** restores up to 2 HP and the gold **1UP** adds one life. The first eligible fighter in P1, P2 order collects the [pickup](../js/entities/pickups.js). A fighter at the relevant cap leaves it for a partner. Placed recovery supplies return after six seconds in the sandbox.

### Streaks and chapter transitions

Each takedown counts toward the firing player’s current life. A late shot from a previous life can still count toward the DEV total. It cannot start a new streak. Each milestone adds its bonus to both current and maximum HP once per life, preserving any existing health deficit.

| Winged crown | Takedowns | HP gained | ID max HP | BL max HP |
| --- | ---: | ---: | ---: | ---: |
| Gold | 15 | +2 | 14 | 12 |
| Crimson | 30 | +2 | 16 | 14 |
| Inferno | 50 | +3 | 19 | 17 |

Tune the three ascending `{at, bonus}` entries in [`survival.tiers`](../js/engine/survival.js). Solo and co-op share these defaults. To balance co-op separately, set `survival.coopTiers` to its own ordered list. Leaving it `null` keeps the shared values.

The [crown animation](../js/scenes/survival-fx.js) lasts three seconds. **Only the corresponding player’s death clears their streak and bonus maximum HP during a run.** Hits, healing, loadout changes and a partner’s death leave both intact.

**Compare both** and **Line up** keep the same fighters’ survival state. Future checkpoints, chapters and stages must carry each player’s `Vitals` forward. When replacing a body in another world, pass that instance as the fifth argument to [`Fighter`](../js/entities/fighter.js). This preserves the streak, tier settings, current HP, increased maximum HP and life identity without granting bonuses twice or refilling lost HP. Reserve fresh state for a new run, Retry or an explicit sandbox restart. Campaign transitions remain future work.

### Death and return

A lethal hit spends one life immediately. The fighter collapses for 1.15 s. With lives left, they wait another 0.35 s and return at full base HP with the same weapon and level, plus two seconds of protection. If Fire was held through the return, release and press it again. [Spawn selection](../js/engine/survival.js) checks standing clearance and avoids live hazards. It prefers a safe landing near an active partner and waits if every anchor is blocked.

An eliminated fighter stays out while a partner continues. The last elimination opens Game Over after the final collapse. Retry starts a fresh run with the selected lineup. See the [local review guide](SURVIVAL_REVIEW.md) for a short walkthrough.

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
