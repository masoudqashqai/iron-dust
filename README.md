# IRON DUST

**Phase 2.5.5 · Black Lotus vertical firing recoil ready for manual review**

The public development preview remains on Phase 2.3. The last manually approved local build is Phase 2.4.1.

Pick ID-01 or Black Lotus and try the 1152 × 648 Combat Sandbox solo or with a second player.

## Launch

From the project directory on Windows, run:

```powershell
py -m http.server 8073 --bind 127.0.0.1
```

Open [the arcade](http://127.0.0.1:8073/). On systems with `python3`, substitute it for `py`. Any static HTTP host can serve the same directory. The browser loads the ES modules, font, and artwork locally with relative URLs.

## Play and inspect

Use the arrows to navigate, Enter to confirm, Esc to cancel or pause, and F for fullscreen. In co-op, P1 locks a fighter first. P2 takes the other fighter. Esc during P2 selection releases P1’s choice.

| Action | Solo | Co-op P1 | Co-op P2 |
| --- | --- | --- | --- |
| Move | ← / → | A / D | ← / → |
| Aim up | ↑ | W | ↑ |
| Duck / aim down | ↓ | S | ↓ |
| Hold to fire | W | H | Numpad 4 |
| Jump | E | J | Numpad 5 |
| Alternate jump | Space | Space | Right Shift |
| Slide / drop | ↓ + E | S + J | ↓ + Numpad 5 |

In **Controls**, select a binding and press its replacement. **Laptop** restores the standard layouts with **K** for co-op P2 fire and **L** for jump. **Defaults** restores all three original Phase 2.2 layouts. Remaps are saved locally, independently of prior versions.

### Platform controls

| While holding Duck | Ground or solid ledge | One-way deck | Airborne |
| --- | --- | --- | --- |
| Duck alone | Crouch | Crouch | Aim down |
| Press Jump | Slide | Drop one deck | No extra action |
| Hold Fire | Crouched forward fire | Straight down | Straight down |
| Left or Right + Fire | Crouched fire left or right | Down 45° left or right | Down 45° with air control |

Both Jump bindings work. On a deck, Duck locks your feet while Left or Right selects your aim. Jump takes priority over Fire. You can steer and keep firing during the fall. Release and press Jump again after landing to drop another level.

On solid ground, Duck + Jump slides in the direction you face. Hold Fire to shoot forward during the slide. Keep Duck held to finish crouched, or release it to stand or resume running. Sliding lowers the hitbox and grants no invulnerability. Leaving a ledge ends the slide.

| Fighter | Duration | Speed | Cooldown after exit |
| --- | ---: | ---: | ---: |
| ID-01 | 0.45 s | 1.6× | 0.6 s |
| Black Lotus | 0.40 s | 1.8× | 0.6 s |

Tune slides in [fighter.js](js/entities/fighter.js). The dedicated [ID-01](assets/characters/id-01/slide.png) and [Black Lotus](assets/characters/black-lotus/slide.png) sheets each contain six frames per direction, with the foreground hand masks below each body row.

**F8** shows held physical key codes and the last combination the browser received, including unbound keys and modifiers. If a key works alone but disappears in a combination, try a different binding. The display cannot detect presses blocked before they reach the browser.

Combine a vertical direction with left or right for diagonal fire. **R** resets the range. **G** shows collision boxes and foot anchors. **C** compares both heroes in solo or restores the co-op lineup. **[** and **]** cycle through Live, Idle, Run, Jump, Fall, Fire, Crouch, Crouch Fire and Slide.

## Combat Sandbox

Jump twice from the starting lineup, landing between presses, to reach the upper deck. Aim down at the dummy on the middle deck, or fire diagonally at it from either side. Try dropping through while firing. The lower deck also has a stationary target beneath its left end. In co-op, one player can stay on a deck while the other drops.

Seven targets have 10 HP. The far-right target has 100 HP. All respawn after 1.8 seconds. Hold Fire to keep shooting. The HUD shows the current category, weapon, level, hits, damage and KOs for each player.

Find **D** and **M** on the floor to the left, **S** and **E** on the lower deck. Collect the same category twice to upgrade. Changing categories starts at L1. Pickups return after two seconds. For quick comparisons, click a category and level in each player’s **DEV** controls. These buttons leave the other selection intact. **R** restores the starting loadouts.

### Weapon statistics

Read each pair from L1 to L2. A single value applies at both levels. Shotgun damage is per pellet. Range is the length of each pellet’s path in world pixels.

| Fighter | Pickup | Weapon | Damage in HP | Shots/s | Speed in px/s | Behavior |
| --- | --- | --- | --- | --- | --- | --- |
| ID | D | Industrial Gatling | 1 | 12 → 16 | 960 | Continuous fire |
| ID | M | Heavy Machine Gun | 3 | 5 | 1,050 | L2 can hit two targets |
| ID | S | Heavy Shotgun | 1 × 7 → 1 × 9 | 2 | 760 | 32° → 34° fan, range 268.4 → 297 |
| ID | E | Rocket Launcher | 7 → 9 | 1.5 | 420 | Up to 5 splash HP, radius 88 → 106 px |
| BL | D | Custom .44 Magnum | 2 → 3 | 6 | 528 | Original tracer and impact |
| BL | M | Compact SMG | 1 | 15 → 18 | 800 | Spread 5° → 3° |
| BL | S | Sawed-off Shotgun | 2 × 4 → 2 × 6 | 2 | 650 | 25° fan, range 191.4 → 213.4 |
| BL | E | Crimson Rail | 4 → 5 | 3.5 | 1,400 | Straight pulse, up to two distinct targets at L2 |

**E means Experimental.** ID keeps his Rocket Launcher. BL’s two-handed rail carbine replaces her Grenade Launcher. The pulse launches immediately and travels across the screen. Regular weapons have unlimited ammunition and two levels.

Tune the starting weapons in [assets.json](js/data/assets.json) and the other weapons and upgrades in [weapons.js](js/data/weapons.js). See [game design](docs/GAME_DESIGN.md#arsenal) for range changes and collision rules.

## Review files

Open the [local review viewer](http://127.0.0.1:8073/previews/arsenal.html) for 14 animations and the comparison sheets. Choose **1×** to see a file at its stored pixel size. The [verification and recovery notes](docs/ARSENAL_REVIEW.md) include test commands, checkpoints and rollback instructions.

- [Recoil at game speed](previews/arsenal-reaction.png) and [3× detail at half speed](previews/arsenal-reaction-detail.png). Each column compares horizontal fire with vertical fire before and after the change.
- [Horizontal reference, previous and revised faces at 1× and 8×](previews/arsenal-face.png). Phase 2.5.5 keeps the 2.5.4 face.
- [Character continuity at 1× and 3×](previews/arsenal-identity.png), [front and three-quarter views](previews/arsenal-revision.png) and [four weapons at both levels](previews/arsenal-front.png)
- [Magnum entries, release and drop](previews/arsenal-continuity.png), [native canvas with an idle reference](previews/arsenal-sandbox.png) and [unaltered browser capture](previews/arsenal-live.png)
- [Synchronized L1 and L2 recoil](previews/arsenal-recoil.png), [entry and release](previews/arsenal-transition.png), [all four weapons on a deck](previews/arsenal-center.png) and [platform drop](previews/arsenal-rail-drop.png)
- [BL at native scale](previews/arsenal-lineup.png), [grip comparison](previews/arsenal-grips.png), [Crimson Rail artwork](previews/arsenal-rail.png) and [running fire](previews/arsenal-rail-run.png)
- [Shotgun effects](previews/arsenal-shotguns.png) and [old and new ranges](previews/arsenal-range.png)

### Earlier references

- [Official main menu artwork](assets/ui/menu-keyart.png) and [portrait and dialogue art direction](docs/ART_DIRECTION.md#official-visual-reference)
- Compare the Phase 2.4 and 2.4.1 poses facing [right](previews/aim-compare-right.png) and [left](previews/aim-compare-left.png).
- Open the animated PNGs in a browser to review [ID-01](previews/aim-id.png), [Black Lotus](previews/aim-bl.png) and [co-op drop-throughs](previews/aim-drop.png). The solo clips show sustained fire, changes of aim, crouch transitions and the return to standing and running.
- [Character scale comparison](previews/character-lineup.png)
- [ID-01 animation sheet](previews/id-01-animations.png) and [Black Lotus animation sheet](previews/black-lotus-animations.png)
- [Crouch and fire in local co-op](previews/crouch-showcase.gif)
- [Main menu](previews/main-menu.png), [character selection](previews/character-select.png), and [showcase](previews/character-showcase.png) browser captures
- [Asset manifest](js/data/assets.json), [art direction](docs/ART_DIRECTION.md), [game design](docs/GAME_DESIGN.md), and [roadmap](docs/DEVELOPMENT_ROADMAP.md)

The scene modules live in `js/scenes`. The draw order and asset loader live in `js/engine/art.js`. Physical key bindings live in `js/input/keyboard.js`. Display preferences use local browser storage.

Run `node --test tests/*.mjs` with Node.js 24 to check platform movement, weapon timing, pickups and projectile collisions. See [Game design](docs/GAME_DESIGN.md#platform-combat) for the collision rules.
