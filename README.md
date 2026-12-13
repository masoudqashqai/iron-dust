# IRON DUST

**Phase 2.7.3.3 · Black Lotus L2 Magnum sprite ready for local review**

Travel across two connected ranges, earn practice points and test streak rewards solo or in local co-op. The approved Phase 2.6.5 character art and recoil remain in place. The public development preview remains on Phase 2.3.

[Play locally](http://127.0.0.1:8073/?v=2.7.3.3) · [Audio A/B](http://127.0.0.1:8073/previews/audio.html?v=2.7.3.3) · [Weapon and projectile comparison](http://127.0.0.1:8073/previews/levels.html?v=2.7.3.3) · [Practice score](#practice-score) · [Camera settings](docs/GAME_DESIGN.md#directional-camera) · [Survival review](docs/SURVIVAL_REVIEW.md#phase-267-review)

Pick ID-01 or Black Lotus and try the 2304 × 648 Combat Sandbox solo or with a second player. The view stays at 1152 × 648.

## Launch

Run the following command from the project directory on Windows. The larger queue accommodates the initial burst of module requests.

```powershell
py -c "from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer; ThreadingHTTPServer.request_queue_size=64; ThreadingHTTPServer(('127.0.0.1',8073),SimpleHTTPRequestHandler).serve_forever()"
```

Open [the arcade](http://127.0.0.1:8073/). On systems with `python3`, substitute it for `py`. Any static HTTP host can serve the same directory. The browser loads the ES modules, font, artwork and sound bank locally with relative URLs.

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

### Sound effects

Open the [weapon audio preview](http://127.0.0.1:8073/previews/audio.html?v=2.7.3.1) and choose L1 or L2. **A** plays the archived 2.7.3 Magnum and **B** plays the 2.7.3.1 game samples. Use **A → B** for a single shot or six consecutive reports per version. Both versions use 5.4 shots/s so you can compare the decay at the same pace. **Builds** retains both earlier comparisons. Preview volume is independent of the game.

Press a key or click to enable audio. In **Options**, adjust **Master Volume** (80% by default) and **Sound Effects Volume** (85%) with ← / → or drag the sliders. **Mute** silences all effects without changing either level. The browser saves all three settings locally when storage is available.

For a quick listening check, try both heroes in co-op. Listen for footsteps on planted frames, one report per shotgun volley and a clean stop when you release automatic fire. Switch tabs while firing, then return and resume. The motor should stay quiet until you fire again. **R** resets the range. The sandbox has no weapon reload action.

See the [sound bank and verification notes](docs/DEVELOPMENT_ROADMAP.md#phase-27--combat-sound-effects) for the audio sources and focused checks.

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

In solo, stand still and hold **↑** to see BL turn away or ID lift his visor. Hold **W** to fire. Watch BL's shoulders, hair and planted feet as you change weapons with the DEV buttons. Add **←** or **→** for diagonal running fire, release the direction to return overhead, then jump with **E**. From a deck, try **↓ + W** to compare the approved downward stances.

## Combat Sandbox

Jump twice from the starting lineup, landing between presses, to reach the upper deck. Aim down at the dummy on the middle deck, or fire diagonally at it from either side. Try dropping through while firing. The lower deck also has a stationary target beneath its left end. In co-op, one player can stay on a deck while the other drops.

Run right from the safe Range 02 lineup. Jump across the transfer deck or follow the open floor underneath. The camera gives you about 67% of the screen ahead in either direction and holds that view when you stop. In co-op, travel together to look ahead. If you spread out, outward movement eases near the shared limit.

Seven targets have 10 HP, including the moving target under the transfer deck and three grouped on the Range 03 gallery. The far-right target has 100 HP. All respawn after 1.8 seconds. Hold Fire to keep shooting. The player panel shows HP, total lives including the active life, streak, weapon icon, category, name and level. The separate DEV line counts hits, damage dealt and takedowns.

Find **M** on the left floor, **S** on both lower decks, **D** on the starting upper deck and **E** on the transfer deck. Collect the same category twice to upgrade. Changing categories starts at L1. Weapon pickups return after two seconds. For quick comparisons, click a category and level in each player’s **DEV** controls. These buttons leave the other selection intact. **R** restores the starting loadouts.

### Surviving the range

ID starts with **12 HP** and BL with **10 HP**. Each has three lives and can carry up to five. Move right into **Live Fire**. Duck or slide below the violet high shot (1 HP), then jump over the low orange pulse (2 HP). The middle port tests hits on the lower deck and during a drop. The glowing floor pad marked **Shock** deals 1 HP on contact. After a hit, brackets at your boots show 1.2 seconds of protection. At 1 HP, the Critical indicator and intermittent sparks warn you without changing your abilities.

Collect a teal **H** on the floor on either side of Live Fire for up to 2 HP. Find the gold **1UP** on the Range 03 gallery for one life. Both return after six seconds. At full capacity, leave the module for a partner. The game credits the first eligible player in P1, P2 order.

At **15 / 30 / 50** takedowns in one life, earn a Golden, Crimson or Inferno crown. Each adds **2 / 2 / 3** to current and maximum HP. A hit leaves your streak intact. Death resets only your own streak and bonus HP. With lives left, you return after 1.5 seconds at full base health with your weapon, its level and two seconds of protection. Release and press Fire again if you were holding it through the return.

An eliminated partner stays out. When the last fighter finishes their final collapse, choose **Retry** for a fresh lineup or **Main menu**. No lives are shared.

**C** keeps player progress and loadouts, including an eliminated partner's status. Future chapters and stages must carry each player's streak and extra maximum HP forward. See [survival settings](docs/GAME_DESIGN.md#streaks-and-chapter-transitions) for co-op tuning.

### Practice score

Score stays local to the current run. The two floor targets near the start pay **100** each, the lower target **200** and the moving target **300**. The gallery group pays **400 / 500 / 600** from left to right. The endurance dummy pays **600**.

The final hit earns points. Defeats 15, 30 and 50 unlock **×1.5**, **×2** and **×3** for the next defeat. Death keeps your points and returns your multiplier to ×1. In co-op the team total includes both scores plus shared bonuses. **C** keeps scores and lives. **R** or Retry starts a fresh practice run.

Open **Survival** to test a crown, then simulate a boss or a fixed award. Bosses use the selected player's multiplier. Deathless and campaign completion pay once for the team. Life bonuses go to their owners. See [scoring rules](docs/GAME_DESIGN.md#arcade-scoring) and the [future access plan](docs/GAME_DESIGN.md#global-scoreboard-and-access--phase-7). No sandbox score qualifies for ranking.

### Developer controls

In the Live animation mode, click **Survival** at bottom right. The panel works while the game runs. These are sandbox buttons and leave keyboard bindings untouched.

| Button | What to check |
| --- | --- |
| P1 / P2 | Select a participant independently of the weapon selectors |
| −1 HP / −2 HP | Apply a standard or heavy hit. Both respect protection |
| Set 1 HP / Full HP / Death | Force a critical hit, heal to the current maximum or spend a life. Critical and Death bypass protection |
| − Life / + Life / Lives ×3 | Adjust lives between one and five or restore the starting count |
| Drop H / Drop 1UP | Drop a collectible above the selected player. Ordinary collection rules apply |
| Next crown | Advance the selected streak to the next milestone without changing dummy statistics |
| Boss 1 / Boss 2 / DD final | Simulate one completed boss defeat for 2,000 / 3,500 / 5,000 base points, each once per run |
| Deathless stage | Add 2,000 if no player has died |
| Finish + lives | Add 5,000 plus 1,000 per remaining life once, then keep practicing |
| Live fire / Dummy streak | Toggle hostile shots and the pad together, or change whether defeated dummies grant streak credit |
| Reset P1 / Reset P2 | Restart that fighter’s health, lives and streak test, retaining the loadout |
| Game over | Trigger final deaths for the participants still in the run |

Use **R** for a full range reset. **F8** still shows keyboard diagnostics. More detail is in [game design](docs/GAME_DESIGN.md#player-survival) and [the manual review guide](docs/SURVIVAL_REVIEW.md).

### Weapon statistics

Open the [weapon and projectile comparison](http://127.0.0.1:8073/previews/levels.html?v=2.7.3.3) to compare both tiers of any weapon. The top lane shows L1 and the bottom lane shows L2. For the Magnum, **Weapon art** shows the [previous and revised side views](previews/magnum-l2-comparison.png) with identical L2 projectiles. Select **Projectile FX** for the earlier flight comparison. Use **1× speed** for normal play, switch direction or background, or pause and step through a flash, flight and impact. The lanes use the game’s native pixel scale when at least 1,152 pixels of display width are available inside the page.

Read each pair from L1 to L2. A single value applies at both levels. Shotgun damage is per pellet. Range is the length of each pellet’s path in world pixels.

| Fighter | Pickup | Weapon | Damage in HP | Shots/s | Speed in px/s | Behavior |
| --- | --- | --- | --- | --- | --- | --- |
| ID | D | Industrial Gatling | 1 | 12 → 16 | 960 | Continuous fire |
| ID | M | Heavy Machine Gun | 3 | 5 | 1,050 | L2 can hit two targets |
| ID | S | Heavy Shotgun | 1 × 7 → 1 × 9 | 2 | 760 | 32° → 34° fan, range 295.24 → 326.7 |
| ID | E | Rocket Launcher | 7 → 9 | 1.5 | 630 | Up to 5 splash HP, radius 88 → 106 px |
| BL | D | Custom .44 Magnum | 2 → 3 | 5.4 | 607.2 | Original L1 tracer, white core and split crimson trail at L2 |
| BL | M | Compact SMG | 1 | 15 → 18 | 800 | Spread 5° → 3° |
| BL | S | Sawed-off Shotgun | 2 × 4 → 2 × 6 | 2 | 650 | 25° fan, range 210.54 → 234.74 |
| BL | E | Crimson Rail | 4 → 5 | 3.5 | 1,400 | Straight pulse, up to two distinct targets at L2 |

**E means Experimental.** ID keeps his Rocket Launcher. BL’s two-handed rail carbine replaces her Grenade Launcher. The pulse launches immediately and travels across the screen. Regular weapons have unlimited ammunition and two levels.

Tune the starting weapons in [assets.json](js/data/assets.json) and the other weapons and upgrades in [weapons.js](js/data/weapons.js). See [game design](docs/GAME_DESIGN.md#arsenal) for range changes and collision rules.

## Review files

The [Phase 2.6.5 comparison](previews/upward-aim-265.png) shows both heroes in the sandbox before and after the update. The [motion clip](previews/upward-recoil-265.png) shows a tap and a burst at half speed. See the [art notes](docs/ART_DIRECTION.md#phase-265--grounded-overhead-aim), [approved BL poses](previews/lotus-rear-A-v3.png) and [approved ID downward poses](previews/directional-aim.png).

The [Mission Clear brief](docs/DEVELOPMENT_ROADMAP.md#mission-clear--approved-for-future-production) records the future victory cue and stage transition. Both remain in design.

The [Phase 2.6 viewer](http://127.0.0.1:8073/previews/survival.html) includes game-speed clips, [hurt poses](previews/survival-hurt-D-1x.png), [collapse timing](previews/survival-death-D-1x.png), [HUD states](previews/survival-hud.png) and [Game Over](previews/survival-end.png). Use 1× for native pixels or zoom for the enlarged views.

### Approved Phase 2.5.5 archive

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

Follow the [essential testing policy](docs/DEVELOPMENT_ROADMAP.md#development-policy-for-future-sessions). The [current review guide](docs/SURVIVAL_REVIEW.md#phase-267-review) lists focused camera and scoring checks. Run `node --test tests/*.mjs` with Node.js 24 when the full simulation suite is needed. See [game design](docs/GAME_DESIGN.md#platform-combat) for the collision rules.
