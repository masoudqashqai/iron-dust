# Development roadmap

1. **Through Phase 2.3 · Approved baseline.** Both heroes have directional artwork, distinct movement and firing, and local co-op controls. Preserve foot contact, grips during recoil and Black Lotus’s mechanical right arm in each direction.
2. **Phase 2.4.1 · Approved locally.** Grounded aim and platform combat were accepted at `389f03f`.
3. **Phases 2.5 through 2.5.5 · Approved locally.** The full arsenal and BL refinements were manually approved at `49ffbaf`.
4. **Phase 2.6 · Implemented locally.** Player survival, recovery, rewards and the HUD await manual approval.
5. **Phase 2.6.5 · Implemented locally.** Both approved overhead masters are in the sandbox. BL has one rear view for both directions and four recoil cycles. The diagonal and downward artwork stays unchanged.
6. **Phases 2.6.6 through 2.6.6.2 · Implemented locally.** Expanded Combat Sandbox, directional camera and slide stability. The approved camera checkpoint is `831d471`.
7. **Phase 2.6.7 · Implemented locally.** Arcade scoring, streak multipliers, practice HUD and run summaries. Awaiting manual approval.
8. **Phase 2.7 · Implemented and verified locally.** Combat sound effects for solo and co-op. Listening and gameplay review remain with the developer.
9. **Phase 2.7.2 · Manually tested.** The player liked the general sound quality and requested changes to both shotgun endings, the Magnum and L2 readability.
10. **Phase 2.7.3 · Manually reviewed.** The player approved both shotguns, the other weapon sounds and the general L1/L2 progression. Further work is confined to the Magnum.
11. **Phase 2.7.3.1 · Approved locally.** The player approved the Magnum audio, 5.4 shots/s cadence and both levels’ visuals.
12. **Phase 2.7.3.2 · Approved locally.** Both Magnum levels retain the approved 607.2 px/s speed.
13. **Phase 2.7.3.3 · Ready for player review.** Compare [the three Magnum side views](http://127.0.0.1:8073/previews/levels.html?v=2.7.3.3) or try [L2 in the sandbox](http://127.0.0.1:8073/?v=2.7.3.3).

## Next phases

| Phase | Scope |
| --- | --- |
| 3 | Dialogue system and character portraits |
| 4 | Stage 1 · Dust Outpost |
| 5 | Stage 2 · Iron Convoy |
| 6 | Stage 3 · Black Furnace |
| 7 | Google authentication, Supabase and Global Scoreboard |
| 8 | Final balancing, security review and release |

Review each stage with its boss. Preserve the three stages, six chapters, six enemy types, two-phase final boss, seven music loops and the separate victory cue below.

## Phase 2.6.6.2 · Directional camera and slides

The [expanded range](GAME_DESIGN.md#directional-camera) is 2304 × 648 with a 1152 × 648 view. Rightward travel places the runner near 33% from the left, leftward travel near 67%. The camera eases into slide endings and keeps the last meaningful direction at rest. In co-op, visibility of both active players takes priority. Only the world scrolls. Review turns, sliding and shared movement in the [local build](http://127.0.0.1:8073/).

## Phase 2.6.7 · Arcade scoring

- [Enemy A–F](GAME_DESIGN.md#arcade-scoring) pay 100, 200, 300, 400, 500 and 600 points wherever they appear. Bosses pay 2,000, 3,500 and 5,000 once on final defeat.
- Start at ×1. Golden at 15 grants ×1.5, Crimson at 30 grants ×2 and Inferno at 50 grants ×3 for subsequent defeats. Preserve the +2, +2 and +3 health rewards. Death keeps the points and resets only that fighter's streak, multiplier and extra maximum HP. Carry run state across chapters and stages.
- The deathless stage reward is 2,000. Finishing the campaign grants 5,000 plus 1,000 per remaining life. Fixed awards bypass multipliers. Track independent co-op totals, award shared bonuses once and require zero deaths across the team for a deathless stage.
- Practice points stay in the sandbox. The [local controls](../README.md#practice-score) exercise scoring without campaign entities or online records. Review feedback, HUD readability and co-op ownership before moving on.

## Phase 2.7 · Combat sound effects

The original audio checkpoint is `checkpoint/phase-2.7-complete`. Use the [current local build](http://127.0.0.1:8073/?v=2.7.3.3) and [Options](../README.md#sound-effects) to adjust the mix. Publication and music production remain separate.

- All eight weapons play from actual launches. Each shotgun volley has one report and one grouped impact if pellets connect. Automatic fire follows the existing firing cadence. The Gatling adds a continuous motor. Level 2 adds an accent. Contacts distinguish metal, armor, rail penetration, explosions and target destruction.
- Both fighters have distinct footsteps, jumps, landings, slides, deck drops, damage, death and respawn sounds. Steps follow the same half-stride boundaries as the planted animation frames. Pickups, upgrades, healing, extra lives, all three crowns, menu navigation, selection, pause, resume and Game Over also have cues.
- The [mixer](../js/engine/audio.js) prepares the buffers once and creates playback nodes only when a sound starts. It pans world sounds, limits each cue per player, caps active voices at 20 by priority and softens overlapping peaks. [Combat events](../js/engine/combat-audio.js) stop the motor on release, weapon change or death. Pause, Game Over and scene exit clear combat audio. Losing focus stops playback and suspends the audio context.

The [offline synthesizer](../audio-source/synth.mjs) and [bank builder](../audio-source/build.mjs) originally produced 53 cues in 68 takes. The game loads one [local JSON file](../assets/audio/effects.json) containing 32 kHz, 16-bit mono PCM. It needs no external audio service or separate WAV. Run `node audio-source/build.mjs` only when rebuilding the bank.

### Phase 2.7 verification

- All 68 decoded takes matched the original render at `c5d0f91` byte for byte, including the motor loop. The PCM payload totals 1,046,720 bytes.
- `node --test tests/audio.mjs` passed all five tests for bank coverage, all eight firing reports, contacts, movement, pickups and survival events.
- `node tests/browser/audio.mjs` passed in local Chrome with the [server](../README.md#launch) running. All 53 cues loaded. The check measured a co-op signal, stayed within the voice cap and verified both shotguns, release, pause, simulated window blur, resume, crown, damage, death with fire held, respawn and Game Over. Both volume settings and mute survived a page reload. Chrome reported no JavaScript or network errors.
- Manual review covers sound quality, co-op balance and responsiveness during normal play.

### Phase 2.7.1 · Sandbox startup fix

Firefox reused the Phase 2.6 entry and selection scripts with the Phase 2.7 room. The old entry supplied no audio manager. During room setup, `CombatAudio.silence()` called `stopAll()` on that missing manager before the HUD and first frame could appear. The fresh browser profile used for the initial audio check missed this combination.

The [entry page](../index.html) versions the changed modules together. Keep the import map and entry script in sync when changing their shared interfaces. Scenes can run without a mixer, and playback failures no longer interrupt selection.

At `checkpoint/phase-2.7.1-sandbox-start`, Firefox rendered the environment, fighter and HUD for both solo launches. Each fighter moved and fired once. ID-01 loaded all 53 cues and Black Lotus ran with audio context creation blocked. Chrome also passed a replay of the mixed scripts without a mixer. Neither browser reported JavaScript or network errors after the fix.

### Phase 2.7.2 · Weapon sound and projectile review

The local checkpoint is `checkpoint/phase-2.7.2-weapon-review`. The [A/B preview](http://127.0.0.1:8073/previews/audio.html) plays 24 archived takes and their original gains from `c5af9c4` alongside samples from the live bank. Only the preview loads the archive. The game now has 53 cues and 76 takes in about 1.51 MB. The 43 cues outside the eight firing reports, motor and detonation are unchanged.

- The [synthesis source](../audio-source/arsenal.mjs) layers short pressure pulses, filtered noise and early reflections. ID’s shotgun has a longer low body and a two-part metal return. BL’s has a shorter, brighter double attack in one sample. Both rotate through three takes.
- The Gatling and SMG each cycle through five variations. The Gatling retains a continuous motor and release. The HMG has a slower, heavier pulse. The Magnum pairs a short crack with a ringing decay, and the rail sweeps through a brief electrical burst. The rocket’s rising propulsion sound and low detonation play on separate events.
- Only rows 4–6 of the projectile atlas changed. Run `node art-source/build-effects.mjs --ordnance-only` to rebuild it. The rocket travels at 630 px/s and both shotgun levels gained 10% range. See the [measured values](GAME_DESIGN.md#arsenal).

**Technical verification.** The audio, arsenal and projectile suites passed 46 tests. Three focused rocket checks in the camera and scoring suites also passed. Coverage includes both levels, 25–144 Hz flight, thin solids, world exits, offscreen impacts, splash, scoring and contacts just inside and outside the new pellet limits.

Chrome verified co-op launch and impact timing, the Gatling motor, both shotguns, pause, simulated blur, death, respawn, Game Over and saved preferences. The old entry script still started the current room without a mixer in a separate replay. Firefox launched both fighters, including a run with audio blocked. Both browsers loaded and played the A/B samples without JavaScript or network errors.

The highest stored sample was 0.880 of full scale. Four three-second offline L2 mixes at full volume and pans of ±0.25 peaked at or below −2.66 dBFS before the output guard. Folding to mono changed RMS by at most 0.18 dB. The pairs were both shotguns, HMG and SMG, Gatling and SMG, and rockets with impacts plus SMG. Listening on speakers and headphones, co-op clarity and gameplay feel await manual approval.

### Phase 2.7.3 · Shotgun decay, Magnum and Level 2 effects

The recovery branch is `checkpoint/phase-2.7.3-effects-review`. Select **2.7.2 → 2.7.3** under **Builds** in the [listening preview](http://127.0.0.1:8073/previews/audio.html?v=2.7.3.1) to compare nine archived takes from `7a3a3bb` against `3db3e2a`. Only three of the 53 cues changed. The bank has 77 takes. All gains and the other 50 cues stayed the same.

- Both shotguns keep their original pressure and bass layers. The late noise swell and two delayed metallic strikes were removed from each. A short resonance now starts within the first 9 ms. Heavy takes run 254 ms and sawed-off takes run 194 ms.
- Four new Custom .44 Magnum takes combine a short air crack, a low-mid pulse with a third harmonic and a pair of closely spaced alloy resonances. Each lasts 158 ms, leaving a gap at six shots per second.
- The [projectile viewer](http://127.0.0.1:8073/previews/levels.html?v=2.7.3) runs two synchronized firing lanes using the actual fighters, launch logic, collision simulation and renderer. It supports both directions, two range backgrounds and frame stepping. See the [per-weapon visual cues](GAME_DESIGN.md#arsenal).

**Essential checks.** All 35 focused audio and projectile tests passed. The nine A samples matched the checkpoint exactly. In 20 ms windows averaged across takes, both shotgun tails decayed without a second peak. The revised samples peaked at 88% of full scale. Chrome and Firefox exercised both previews without script or network errors. Chrome also checked both directions during co-op fire and camera movement at native scale.

### Phase 2.7.3.1 · Black Lotus Custom .44 Magnum

The approved local recovery branch is `checkpoint/phase-2.7.3.1-magnum-review` at `e0b4d4c`.

- Both levels fire at 5.4 shots/s with the original recoil timing. Four new 160 ms takes layer a sharp crack, a broader low-mid punch, a brief mechanical texture and metallic resonance under a smooth fade. The other 52 cues match `3db3e2a` byte for byte.
- Only the Magnum L2 flight pixels changed. The new white core pulses inside a crimson rim with two short rose streaks. The previews preserve the previous four takes and three flight frames from `3db3e2a`. Both versions run at the new cadence for comparison.
- All 13 focused tests passed. Both levels produced 27 shots in five seconds at 25, 30, 60, 120 and 144 Hz. Chrome and Firefox ran the game and both previews without script or network errors. Chrome recorded seven complete game reports with no early stops. Of 72 L2 effect frames compared, only the three Magnum flight frames changed.

### Phase 2.7.3.2 · Magnum projectile speed

The local recovery branch is `checkpoint/phase-2.7.3.2-magnum-speed`. L1 and L2 now travel at 607.2 px/s, up 15% from 528. An explicit [1,320 px limit](GAME_DESIGN.md#arsenal) preserves the old reach. Audio, visuals, recoil, cadence and damage are unchanged.

Four focused checks passed, including thin targets and the range boundary in both directions. Chrome and Firefox confirmed the new speed in gameplay without script or network errors. The other seven weapons match the approved checkpoint at both levels.

### Phase 2.7.3.3 · Magnum L2 sprite

The local recovery branch is `checkpoint/phase-2.7.3.3-magnum-art`. The [new L2 side view](ART_DIRECTION.md#phase-2733--black-lotus-l2-magnum-side-view) replaces the old composite at the same size and attachment points. The existing viewer compares the two L2 sprites with identical projectile effects. The player’s art review is pending.

Chrome and Firefox displayed both orientations without script or network errors. Native captures cover the HUD, standing fire, running and diagonal aim. Compared with `161aabb`, only the L2 Magnum image path and trim selection changed across all sixteen loadouts. All prior assets, audio, animation and projectile code are unchanged.

## Phase 7 · Future access and Global Scoreboard

Keep the GitHub Pages frontend and use hosted Supabase Auth, Google OAuth and PostgreSQL. Guests can sign in, play the Combat Sandbox or open Options. Only authenticated players can access the campaign, read the scoreboard, view personal records or submit eligible scores. One signed-in host covers both local players. Keep Solo and Co-op leaderboards independent.

Follow the [menu, profile and security plan](GAME_DESIGN.md#global-scoreboard-and-access--phase-7). Protect private account data, show nicknames, enforce database policies and validate submissions on the backend. A modified public client can bypass menu locks and falsify scores. Exclude sandbox and developer activity. Authentication and live records remain future work.

## Phase 2.4 · Platform mechanics verified

- The original Combat Sandbox had two overlapping one-way decks, a solid floor and targets on all three levels. Each fighter tracks support independently.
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

## Phases 2.6.1 through 2.6.5 · Directional artwork

- **2.6.1** established the [approved downward visor and stance](../previews/directional-aim.png) for ID at `d384abe`. Preserve these and BL's 2.5.5 downward animations. The upward poses required revision.
- **2.6.2** used [larger head drawings](../previews/upward-aim.png) that were rejected in manual review.
- **2.6.3** kept the original side profiles and used [small changes to the eyes, visor and chin](ART_DIRECTION.md#phase-263--upward-aim). Manual review accepted both upward diagonals. BL's side profile still obscured her upward gaze.
- **2.6.4** introduced the overhead shot clock and interruptible exit. The developer rejected the rear three-quarter view and the tilted visor.
- **2.6.5** integrates the approved ID helmet and [BL rear A revision 03](../previews/lotus-rear-A-v3.png). The [recoil clip](../previews/upward-recoil-265.png) shows the four BL reactions alongside ID. Review the animation in the [local build](http://127.0.0.1:8073/). Phase 2.7 and publication remain separate.

## Development policy for future sessions

Prioritize implementation, responsive play and polished, consistent artwork. Preserve approved art, alignment, collision and motion. Save a local recovery point before resuming interrupted work.

- **Use essential verification for incremental changes.** Read prior results, run relevant automated tests and a short browser smoke test, check changed assets load and exercise representative gameplay. Cover both heroes when applicable and local co-op for independent player state. Investigate failures, fix them and recheck the affected path.
- **For art changes**, inspect a small set of native gameplay renders. Use one compact comparison sheet when useful. Leave extensive galleries, repeated recordings, exhaustive pixel comparisons, weapon permutations, input sweeps and refresh-rate matrices out of routine work.
- **Expand coverage** for major integrations, significant architecture changes, public releases or a specific risk that needs deeper investigation. Keep successful prior checks as history and focus new evidence on what changed.
- **Stop for the developer's manual approval** of appearance, animation, feel and balance. Record open issues and rollback points. Keep publication separate from local review.

## Before Stage 1

Apply the approved level design principles below. Review platform and movement behavior, then finalize platform use, combat layouts and enemy placement rules before building Dust Outpost. Solid ledges have a collision model for future use. Environmental projectile blocking and stage geometry remain future work. Keep core mechanics settled during stage production and revisit them only when a stage genuinely requires it.

Design encounters around [forward visibility and scoring](GAME_DESIGN.md#level-design). Allow reaction time at both heroes’ speeds, during backtracking and at co-op separation limits. Assign finite eligible populations, reward optional harder routes and prevent farming. After Stage 3, reassess solo and co-op tier reachability, extra HP and the ×3 multiplier against actual enemy counts.

The public Combat Sandbox is the planned demo. Publication remains separate from local review.

## Approved level design and enemy progression

Each of the three stages opens with 2–3 minutes of run-and-gun gameplay and closes with 1–2 minutes of boss combat. These are approximate targets. Use a shared side-scrolling camera in co-op and up to three platform elevation levels per combat section.

Combine placed enemies, controlled waves, environmental hazards and checkpoints. Design encounters around jumping, crouching, sliding, dropping through platforms and eight-direction shooting. Increase difficulty gradually and keep it more forgiving than Contra.

Introduce six regular enemy archetypes across three stages and reuse their assets according to the [stage roster](GAME_DESIGN.md#enemy-progression). Each stage has a unique boss.

1. **Dust Outpost** introduces two enemy types, one easier than the other, followed by Outpost Crusher.
2. **Iron Convoy** brings back both Stage 1 types and adds two harder types, followed by Iron Behemoth.
3. **Black Furnace** brings back only the two types introduced in Stage 2 and adds two advanced types. Dr. Doomsday is the two-phase final boss.

## Approved music direction

Plan seven original, seamlessly looping tracks in the [32-bit arcade style](GAME_DESIGN.md#music-direction). Use one gameplay track per stage, one boss track each for Stages 1 and 2, and a distinct track for each of Dr. Doomsday’s two phases. Defer menu and ending music until later.

## Mission Clear · Approved for future production

Plan a separate **2.5–3 second victory jingle** in addition to the seven loops. A distorted guitar and industrial drum hit lead into an original non-lyrical Mongolian-style throat-singing phrase over a short metal riff. A final metallic impact resolves into the summary. Keep the dark arcade synth palette and clear the music for public GitHub Pages distribution. A restrained vocal texture in Dr. Doomsday's final phase remains an optional experiment.

After each boss defeat sequence, bring in metallic wings from both sides and land the industrial stage title on the jingle. Show the performance summary, announce the next stage and carry each player's score, multiplier, health, lives, weapon, level, streak and temporary maximum HP forward independently. Only that player's death resets their streak and bonuses. Stage 3 leads to the open ending and game completion.

Follow the [Stage Clear sequence](GAME_DESIGN.md#stage-clear-presentation) and [Mission Clear music brief](GAME_DESIGN.md#mission-clear-victory-jingle) when campaign work begins. Use the Phase 2.6.7 summary data when the audiovisual sequence enters production.

## Approved narrative and visual direction

- Use **ID**, **BL**, and **DD** in-game for ID-01, Black Lotus, and Dr. Doomsday.
- Keep the story minimal, humorous, and secondary to arcade gameplay. Use short, skippable dialogue sequences in the style of Contra over the actual gameplay environment.
- Design original dialogue boxes inspired by Persona 5 Royal. Use bold, angular comic-book graphics with an industrial punk identity.
- Use the [official menu artwork](../assets/ui/menu-keyart.png) as the primary reference for all portraits and dialogue assets. Follow the [character details](ART_DIRECTION.md#official-visual-reference), including ID’s larger Gatling and BL’s black lotus engraving.
- Create five expressive portraits each for ID, BL, and DD, and two or three for each secondary boss.
- Express ID’s emotions through changing visor shapes, mechanical facial features, eye illumination, and glitch effects. Keep BL elegant, commanding, sarcastic, and PG-13.
- Include a short joke where DD mistakes BL for Blade and she corrects him with “Black Lotus.” Include one brief, indirect DD/Diddy wordplay joke without explicit real-world references.
- End Stage 3 with DD revealing that he is only part of a larger conspiracy, followed by an explosion and an open ending.
