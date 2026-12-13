# Game design

IRON DUST is a single-player and local two-player run-and-gun set in a rebellious dieselpunk industrial world. ID-01 carries a heavy rotary cannon. Black Lotus carries a custom .44 Magnum. The heroes should feel distinct even when crossing the same platform.

The Phase 1 room gives ID-01 a slower stride and jump, and Black Lotus a quicker pace and higher jump. A flash and tracer show where each gun fires. Players can loop any pose side by side or switch to Live for input-driven transitions. Focus loss clears keyboard state and pauses the room.

The Combat Sandbox supports health, lives, telegraphed hazards and cooperative play without friendly fire. Campaign checkpoints and stage transitions remain planned. Each stage will share an environment art family between its run-and-gun chapter and its boss chapter.

## Directional camera

The [sandbox layout](../js/entities/sandbox.js) doubles the world from 1152 × 648 to **2304 × 648**. The viewport remains **1152 × 648** at the original zoom. Five one-way decks, eight targets and eight supplies (previously six) span the two ranges. Range 02 is safe. Range 03 has a gallery above Live Fire and an endurance dummy beyond the shock pad.

The [horizontal camera](../js/engine/camera.js) uses actual displacement. After 20 px of sustained travel it places the runner at 30% from the left when moving right, or 70% when moving left. The old centered dead zone held the runner at its leading edge. Subtracting the requested screen position from the world midpoint gives the new left edge. A time-based eased pan takes 0.18–0.56 s depending on the distance at 820 px/s. Stopping holds the last composition. Facing, aim, brief taps, recoil and vertical motion do not turn the view.

Co-op uses the midpoint of the active players. Opposing travel requests a neutral view. A 96 px margin limits the pan so both stay visible, subject to the actual world ends. Outward movement slows over the last 96 px before the 896 px separation limit, before platform contacts resolve. A surviving player can continue alone. With nobody active the view holds. Safe anchors stay in view near a partner or the last fall.

The constructor accepts viewport dimensions and overrides for the composition fractions, travel threshold, pan timing, edge margin and separation. The [room](../js/scenes/room.js) translates the world canvas once in whole pixels. Muzzles, hits, supplies, projectiles, collision and respawns use world coordinates throughout. The HTML controls and HUD stay fixed.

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

When stationary on the floor or a deck, BL turns her back toward the camera to aim straight up. She keeps her last travel direction, her standing collision box and her firing clock. A weapon-specific arm pose and body reaction follow each shot. The vertical muzzle moves with the raised hands. Existing spread and pellet patterns stay centered on straight up. Releasing all inputs briefly lowers her arms through diagonal aim. Movement, firing, jumping and deck input interrupt that drawing immediately.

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

## Stage Clear presentation

This sequence is approved for future campaign production. The sandbox has no Stage Clear scene or scoring system.

1. Let the final boss defeat animation for the stage finish.
2. Cut to a brief Stage Clear presentation. Bring a pair of metal wings in from opposite sides on the opening hit of the [Mission Clear jingle](#mission-clear-victory-jingle). Lock the wings around a bold title such as **STAGE 1 CLEARED** on the final impact.
3. As the sound decays, show a legible performance summary. Candidate fields are stage score, takedowns, best streak and remaining lives. Give each co-op character a separate readout. Leave scoring formulas for the scoring design pass.
4. For Stages 1 and 2, announce the next stage, then enter it. After Stage 3, continue to Dr. Doomsday's conspiracy reveal, the explosion, the open ending and game completion. There is no Stage 4 announcement.

Use original 32-bit arcade artwork with angular industrial lettering, dark steel framing, gold and restrained amber highlights. Keep the motion short and the summary steady for reading. Let the winged emblem echo the Gold, Crimson and Inferno rewards. Anchor it to the title and leave the crown silhouette and player markers unique to streak rewards.

Apply the [campaign carryover rules](#streaks-and-chapter-transitions) at every chapter and stage boundary. Preserve current HP, remaining lives, equipped weapon, its upgrade level, current streak and temporary maximum-HP bonuses for each player independently. The summary grants no automatic refill or repeat bonus. A streak and its bonus HP last until that player dies.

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

### Mission Clear victory jingle

Write an original **2.5–3 second** cue that plays once on a successful stage clear. Keep all seven looping tracks. Give IRON DUST a recognizable industrial-metal victory sound through the same dark synth and retro arcade production as the score. Avoid orchestral fanfare and UI notification sounds.

| Moment | Sound | Picture |
| --- | --- | --- |
| Opening beat | A distorted guitar attack and a heavy industrial percussion hit establish victory immediately. | The wings enter from both sides. |
| Middle | Layer a deep Mongolian-style throat-singing texture into a short, aggressive metal riff and metallic rhythm. Keep the vocal brief and the riff distinct. | The wings converge around the title. |
| Final beat | Resolve the riff on a heavy metallic impact. Leave a short natural decay and a clean end. | The title lands, then the performance summary appears. |

Use an original short, non-lyrical vocalization. Do not copy a song, melody, recording or identifiable artist's performance. Use original music and recordings or assets licensed for public GitHub Pages distribution.

The approved use for throat singing is Mission Clear. A restrained texture during Dr. Doomsday's final phase is an optional idea for a later listening test.
