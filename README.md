# IRON DUST

**Development preview · Phase 2.3**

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
| Duck / aim down in air | ↓ | S | ↓ |
| Hold to fire | W | H | Numpad 4 |
| Jump | E | J | Numpad 5 |
| Alternate jump | Space | Space | Right Shift |
| Slide | ↓ + E | S + J | ↓ + Numpad 5 |

In **Controls**, select a binding and press its replacement. **Laptop** restores the standard layouts with **K** for co-op P2 fire and **L** for jump. **Defaults** restores all three original Phase 2.2 layouts. Remaps are saved locally, independently of prior versions.

Hold Duck on the ground, then press Jump to slide in the direction you face. Hold Fire to shoot forward during the slide. Keep Duck held to finish crouched, or release it to stand or resume running. Sliding lowers the hitbox and grants no invulnerability. Leaving a platform ends the slide.

| Fighter | Duration | Speed | Cooldown after exit |
| --- | ---: | ---: | ---: |
| ID-01 | 0.45 s | 1.6× | 0.6 s |
| Black Lotus | 0.40 s | 1.8× | 0.6 s |

Tune slides in [fighter.js](js/entities/fighter.js). The dedicated [ID-01](assets/characters/id-01/slide.png) and [Black Lotus](assets/characters/black-lotus/slide.png) sheets each contain six frames per direction, with the foreground hand masks below each body row.

**F8** shows held physical key codes and the last combination the browser received, including unbound keys and modifiers. If a key works alone but disappears in a combination, try a different binding. The display cannot detect presses blocked before they reach the browser.

Combine a vertical direction with left or right for diagonal fire. **R** resets the range. **G** shows collision boxes and foot anchors. **C** compares both heroes in solo or restores the co-op lineup. **[** and **]** cycle through Live, Idle, Run, Jump, Fall, Fire, Crouch, Crouch Fire and Slide.

## Combat Sandbox

Each dummy starts with 10 HP and respawns at full health after 1.8 seconds. Hold fire for continuous shots.

| Fighter | Damage | Shots per second | Speed in pixels per second | Hits to destroy |
| --- | ---: | ---: | ---: | ---: |
| ID-01 | 1 | 12 | 960 | 10 |
| Black Lotus (BL) | 2 | 6 | 480 | 5 |

Tune each fighter’s `weapon` entry in [assets.json](js/data/assets.json) for damage, cadence, projectile speed, muzzle flash, trails and impact sparks.

## Review files

- [Character scale comparison](previews/character-lineup.png)
- [ID-01 animation sheet](previews/id-01-animations.png) and [Black Lotus animation sheet](previews/black-lotus-animations.png)
- [Crouch and fire in local co-op](previews/crouch-showcase.gif)
- [Main menu](previews/main-menu.png), [character selection](previews/character-select.png), and [showcase](previews/character-showcase.png) browser captures
- [Asset manifest](js/data/assets.json), [art direction](docs/ART_DIRECTION.md), [game design](docs/GAME_DESIGN.md), and [roadmap](docs/DEVELOPMENT_ROADMAP.md)

The scene modules live in `js/scenes`. The draw order and asset loader live in `js/engine/art.js`. Physical key bindings live in `js/input/keyboard.js`. Display preferences use local browser storage.
