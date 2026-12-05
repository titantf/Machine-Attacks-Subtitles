# Subtitle style guide

How the lines in `Updated/` are written. Follow this when you change a line, so the 21 maps read like one story.

## Hard rules

These are checked by `node scripts/check.mjs` (or `bun scripts/check.mjs`). A pull request that fails the check will not be merged.

- **Never touch a key.** The left side (`"t_1_89121"`) is the entity name plus its Hammer ID. The plugin finds the line by it. Change only the text on the right.
- **Keep every line, in order.** No new keys, no removed keys.
- **255 bytes at most per line.** The plugin reads 255 characters and cuts the rest.
- **Plain ASCII only.** Straight quotes `'`, three dots `...`, no curly quotes, no accents, no emoji. The game font drops anything else.
- **No double quotes inside a line.** They end the value early and break the whole file.
- **No em dashes or en dashes.** Use a comma, a full stop or `...` instead.
- **Keep `%` and `%%` exactly as they are.** Some maps need the doubled form.
- **Leave counters alone.** Lines that are only a number (`"7"`) are countdown digits.
- **Leave the robot language alone.** The `0101...` lines stay as they are.
- **`GAME_TEXT` and `GAME_TEXT_TF` stay `"MOD"`.** They are markers, not text.

## Writing

- Say the same thing the map author meant. When `Updated/` and `Original/` disagree on meaning, `Original/` wins and the wording gets fixed.
- Short and spoken. These flash on screen for a few seconds while people are fighting. One idea per line where you can.
- Plain grammar: `Did you see`, not `Did you saw`. One space after punctuation, never before it.
- Sentence case. Capitals only for names, places and the odd shout (`RUN!`). Shouting a whole line is for real panic only.
- `!` for urgency, `?` for questions, `...` for trailing off. Never `!!`, `?!?`, `..` or `....`.
- Spell out small numbers in speech (`three of us`). Keep digits for timers, money, levels and percentages.
- No new swearing. Keep what the author used (`damn`), never add more.

## Speakers

Every spoken line starts with the speaker and a colon: `Heavy: ...`. No space before the colon.

| Write it as | Not |
| --- | --- |
| `Robot Soldier`, `Robot Spy`, `Robot Scout`, `Robot Heavy`, `Robot Demoman`, `Robot Pyro`, `Robot Sniper` | `Spy Robot`, `Heavy Robot`, `Pyro Robot :` |
| `BLU Spy` | `Blu Spy`, `Blue Spy` |
| `Gray` (Gray Mann) | `Grey`, `Gray mann` |
| `Merasmus` | `MERASMUS` (unless he is shouting the whole line) |

Named characters (`Metalgen`, `Duvada`, `Spencer`, `KrizaUba`, `Bannai`, `Tinke`, `Maha`, `Jakete`, `Cymanic`) are people from the community. Spell their names exactly as they are.

## Voices

A light touch of each class's own voice. The line must still read clearly to someone whose first language is not English.

- **Scout:** fast, cocky, a bit rude. `Let's go, let's go!` `You guys seein' this?`
- **Soldier:** loud orders, proud, sure of himself even when he is wrong. `Maggots!` sparingly.
- **Pyro:** muffled noises only. `Mmph mmhmm!`
- **Demoman:** Scottish, rowdy. `lads`, `aye`, `och`. One touch per line at most.
- **Heavy:** short, blunt, drops little words. `Heavy will open door!` `Is good plan.` `Robots are tiny babies.`
- **Engineer:** easy-going Texan, practical. `y'all`, `partner`, `reckon`.
- **Medic:** calm and a bit unhinged, German. `Ja`, `Schnell!`, `Wunderbar!`
- **Sniper:** dry Australian. `mate`, `crikey`, `strewth`.
- **Spy:** cool, smug, polished. Full sentences, never shouts.
- **Robots:** clear, direct, a little stiff. Rebel robots are friendly; Gray's robots are cold.
- **Gray:** calm, superior, threatening.
- **Merasmus:** theatrical, self-important, a bit pathetic.
- **Announcer:** the robots' arena host. Big, showy, wrestling-ring energy.

## Game messages

Objectives, warnings and pickups talk straight to the player.

- `Objective: Find the secret door!`
- `Picked up the batteries!`
- `Warning: Stay near the gate or you will lose!`
- `Careful! The water is boiling hot!`
- Chapter cards: `Chapter 4: Reaper`. End cards: `To be continued in Episode 5`.

Bonus pickups use one wording everywhere, so the same reward always reads the same:

| Reward | Line |
| --- | --- |
| Overheal | `You got an overheal buff` |
| Resistance | `You got 75% damage resistance` |
| Soldier buffs | `You got every Soldier banner buff` |
| Dodge + spawn | `You got a 75% dodge chance and became a spawn point` |
| Cloak + dodge | `You got a cloak and a 75% dodge chance` |
| Respawn point | `You are now a respawn point` |
| Robot stunner | `You got a robot stun aura` |
| Damage aura | `You got a damage aura` |
| Crit weakness | `You got a crit weakness aura` |
| Dispenser | `You got a dispenser` |
| Sentry | `You got a sentry` |
| Damage cloak | `You got a damage cloak` |
| Uber | `You are ubercharged for 180 seconds` |
| Speed | `You got super speed for 180 seconds` |
| Crits | `You got crits for 180 seconds` |
| Giant | `You are a giant for 180 seconds` |

Timed rewards keep the map's own time (`60 seconds` or `180 seconds`).
| Money | `You found a pile of money!` |
| Invisible | `You are invisible!` |
