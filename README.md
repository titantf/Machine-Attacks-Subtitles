<p align="center"><a href="https://ma.titan.tf"><img src=".github/banner.jpg" alt="Machine Attacks Subtitles: the Reapers stand beside the game caption bar" width="100%"></a></p>

# Machine Attacks Subtitles

Better English for **Machine Attacks**, the 21-map Mann vs Machine story campaign by redmyclan, in hamn's New Version remakes. The maps tell their story through on-screen text, and the original lines were hard to follow. This project rewrites every line so the story reads clearly and each class sounds like themselves, without changing a single map.

The subtitles run on the [titan.tf](https://titan.tf) MvM servers.

## The campaign

| Episode | Chapter | File |
| --- | --- | --- |
| 1 | Machine Attacks | `mvm_ma_ep1_3_v4` |
| 2 | Escape | `mvm_ma_ep2_3_v4` |
| 3 | To a New Place | `mvm_ma_ep3_3_v5` |
| 4 | Reaper | `mvm_ma_ep4_3_v5` |
| 5 | Into the Deep | `mvm_ma_ep5_3_v7` |
| 6 | The Mastermind | `mvm_ma_ep6_3_v4` |
| 7 | The Trial | `mvm_ma_ep7_3_v3` |
| 8 | The Waves | `mvm_ma_ep8_3_v4` |
| 9 | The Battle Ships | `mvm_ma_ep9_3_v4` |
| 10 | Death Ahead | `mvm_ma_ep10_3_v4` |
| 10b | Afterlife | `mvm_ma_ep10b_3_v3` |
| 11 | We Are Back! | `mvm_ma_ep11_3_v5` |
| 12 | The Rebel Robot | `mvm_ma_ep12_3_v6` |
| 12, part 1 | No title card | `mvm_ma_ep12b1_3_v3` |
| 12, part 2 | No title card | `mvm_ma_ep12b2_3_v3` |
| 12, part 3 | No title card | `mvm_ma_ep12b3_3_v3` |
| 13 | Dust | `mvm_ma_ep13_3_v3` |
| 14 | Welcome to Mann City | `mvm_ma_ep14_3_v5` |
| 15 | The Way to the Main Base | `mvm_ma_ep15_3_v5a` |
| 16 | Final Fight! | `mvm_ma_ep16_3_v4` |
| 16b | No title card | `mvm_ma_ep16b_3_v6` |

## How it works

Each map has one `.cfg` file. Every line pairs a map text entity with the words it should show:

```
"t_scd_e_96458"		"Sniper: Over here, everyone! Found the door!"
```

The key on the left is the entity's name plus its Hammer ID. When a round starts, the server plugin finds each `game_text` and `game_text_tf` entity in the map, looks up its key, and swaps the text. The map file itself is never touched, so the maps stay the same for everyone.

| Folder | What it holds |
| --- | --- |
| `Updated/` | The rewritten subtitles. These are the files servers load. |
| `Original/` | The text exactly as it ships in the maps. Reference only, never edit. |

### Running it on your server

Copy the files from `Updated/` into `addons/sourcemod/configs/maps_translation/` on your server. The file name must match the map name. You also need a plugin that applies them; titan.tf uses its own translation hook plugin for this.

## Help improve them

Spotted a typo, a line that sounds off, or something that does not match what happens on screen?

1. [Fork this repository](https://github.com/TitanTF/Machine-Attacks-Subtitles/fork) and edit the files in `Updated/`.
2. Read the [style guide](STYLE.md). It covers the rules every line has to follow and how each class talks.
3. Run the checker from the repo root and make sure it passes:
   ```
   node scripts/check.mjs
   ```
   It works with `bun` too. It catches changed keys, lines that are too long, characters the game cannot show, and other mistakes that would break a map.
4. Open a pull request. We review every change.

## Credits

Everybody who helped is in [CONTRIBUTORS.md](CONTRIBUTORS.md).

- **[redmyclan](https://gamebanana.com/members/1192845)** made Machine Attacks.
- **[hamn](https://gamebanana.com/members/1567028)** remade every map as the New Version. These subtitles match those maps.
- Subtitle fixes by the titan.tf team, **[fk456](https://github.com/fk456)**, **[Ah_Roon](https://github.com/RoonMoonlight)**, **[Realswitzer](https://github.com/Realswitzer)** and everyone who sent a pull request.
