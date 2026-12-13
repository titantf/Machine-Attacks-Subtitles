# Robot models: weapon and pose check

Every robot model the site and wiki draw (`site/models/robots/*.glb` and the
boss models in `site/models/`) must hold the weapon its robot spawns with in
the missions and stand in the pose TF2 gives that weapon. Before this check
existed, a bake could put a melee robot in a primary pose, leave a Medic
holding a syringe gun, or (Titan Medic) put the backpack in its hands with no
Medi Gun at all, and nothing noticed.

`check-robots.mjs` runs before every deploy (`.github/workflows/pages.yml`)
and fails it when a model is wrong:

    node scripts/robots/check-robots.mjs

It needs nothing beyond Node (it decodes the models with
`site/vendor/meshopt_decoder.module.js`).

## What it checks

For each model:

1. **Weapon.** The weapon in its hands is the one its robots spawn with.
   A model drawn for several robots must show their most common loadout. A
   boss model (one robot, plus its clones) may show any of the boss's phases.
2. **Pose.** The arms are within 3° of the class's stand pose for that
   weapon's slot (primary, secondary, melee, item1...), frame 0 of TF2's
   `stand_<SLOT>`, the same pose Renown and Hype use (`stanceFor`).
3. Every model the wiki lists (`wiki/src/lib/robots.json`) exists, and every
   model has a loadout or an entry in `exceptions.json` with a reason.

## Files

| File | What it is |
| --- | --- |
| `loadouts.json` | Per model: its robots and each weapon and slot they spawn with, most spawns first. Made from the popfiles. |
| `stances/<class>.json` | TF2 stand pose per class and slot, per bone `[qx, qy, qz, qw, x, y, z]` (Hype `tools/tf-assets/stances.py`). |
| `exceptions.json` | Models the check skips, each with a reason (Sentry Busters: no weapon, no class skeleton). |
| `loadouts.ts`, `make-loadouts.py` | Rebuild `loadouts.json` from the popfiles. |
| `fix-robots.mjs` | Repairs models that fail. |
| `fix-textures.mjs` | Puts back texture colour a WebP encode wiped under alpha 0. |

## When the popfiles or the robot list change

`loadouts.ts` reads every TFBot in the mission popfiles with Renown's
popfile and loadout reader (`tools/popfile-bots.ts`, `popfile-kv.ts`,
`robot-loadout.ts`, `tf-items/`, `tf-schema/`), so a robot here holds exactly
what Renown's robot previews show. Copy it next to those files in a Renown
checkout, then:

    bun tools/loadouts.ts <population dir> <tf dir with scripts/items/items_game.txt> wiki/src/lib/robots.json robot-loadouts.json
    python3 scripts/robots/make-loadouts.py robot-loadouts.json scripts/robots/loadouts.json

Rules it applies, same as the game:

- A robot holds the weapon its `WeaponRestrictions` allow, else its primary
  (Renown `resolveLoadout`).
- A Medic with a Medi Gun and no other weapon rule switches to the Medi Gun
  as soon as it spawns, so that is what it shows.
- A boss named `Slayer(Reaper)` in the mission is `Slayer` on the site.

## Repairing models

`fix-robots.mjs` needs `@gltf-transform/core`, `@gltf-transform/extensions`,
`@gltf-transform/functions` and `meshoptimizer` (install them outside the
repo). It reads every model, and for each one that fails:

- gives it its robot's weapon from another robot of the same class that holds
  it (same skeleton), removing the wrong one;
- sets the class bones to the stand pose of that weapon's slot.

```
node scripts/robots/fix-robots.mjs site/models out scripts/robots/stances scripts/robots/loadouts.json --write
cp -r out/. site/models/
node scripts/robots/check-robots.mjs
```

If no robot holds a weapon, `--items <dir>` takes it from TF2's own item
model as Hype converts it (`<dir>/<model>.glb`, from
`https://hype.titan.tf/assets/tf/models/<model path>.glb`). Render the result
and look at it before you ship it.

## Black or dark textures

TF2 keeps paint and team-tint masks (and phong masks) in a texture's alpha.
A WebP encoder run without `exact` treats alpha 0 as see-through and blacks
out the colour under it, which turned the Cow Mangler and 40 more items
black. When you re-encode a texture, keep the colour (`cwebp -exact`, or
sharp/libwebp with exact on), or drop the alpha if nothing uses it.

`fix-textures.mjs` finds wiped textures and puts the game's colour back from
Hype's converted items (RED from `/assets/tf/<model>.glb`, BLU from
`/assets/tf/skins/`), after checking it is the same picture:

    node scripts/robots/fix-textures.mjs site/models --items-game <tf>/scripts/items/items_game.txt --fix

Without `--fix` it only lists them. Textures that are black in the game too
(about 13, unused texture space) are reported and left alone.
