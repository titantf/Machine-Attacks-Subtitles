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
- **Write a percent sign once: `75%`, never `75%%`.** The text is shown as written, so a doubled sign shows up doubled.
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

## Who they are

The voices above are how each class sounds. This is who they are, from the Meet the Team films, the official comics and the wider TF2 story. Use it to pick the right attitude for a line, not to add story.

- **Scout:** from Boston, the youngest of eight brothers. Brags, talks over people, needs to be the best. Baseball and Bonk! fan. Doesn't know Spy is his father, and finds Spy creepy.
- **Soldier:** a self-made patriot who was never actually in the army. Gets history and famous quotes wrong with total confidence. Merasmus is his roommate. Not smart, but brave and loyal to the team.
- **Pyro:** nobody knows who is under the mask. Sees the world as a happy candy land while setting it on fire. Gentle and childlike, gleeful in a fight.
- **Demoman:** Tavish DeGroot from Ullapool, Scotland. One eye, always a bottle within reach, explosives run in his family. Loud, cheerful, a mean fighter when sober enough. Gets on with Soldier.
- **Heavy:** Russian, softer-spoken and smarter than he looks. Loves his minigun Sasha and his sandvich more than most people. Medic is his closest friend. Calls weak enemies tiny or babies.
- **Engineer:** Dell Conagher from Texas, a soft-spoken problem solver with a stack of engineering degrees. Plays guitar. Fixes things first, panics never.
- **Medic:** German, lost his medical licence, and enjoys his experiments a little too much. Keeps doves. Cheerful about blood. Heavy's closest friend.
- **Sniper:** an Australian bushman who lives in his camper van. Calls himself a professional, not a killer. Dry, patient, a loner. Jarate is his.
- **Spy:** French, smokes, impeccably polite and quietly superior. Secretly Scout's father. Calls the others gentlemen or laborers, never panics in public.
- **Gray Mann:** the third Mann brother, who built the robot army to take Mann Co. Polite, patient and completely ruthless.
- **Merasmus:** a wizard who can never quite win. Theatrical, easily offended, and Soldier's long-suffering roommate.

How to use it:

- Let a trait change the attitude of a line, not its facts. Spy stays calm when everyone else shouts. Engineer solves, Soldier charges, Heavy is blunt but not stupid.
- Small references are fine where they fit the moment: Heavy and his sandvich, Medic's doves, Sniper being a professional, Soldier getting a quote wrong. One per scene at most, never in a line that carries a plot point.
- Never add story the map does not show. No new relationships, reveals or jokes that need wiki knowledge to follow.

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
