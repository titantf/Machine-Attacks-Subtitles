# loadouts.json for the site: per robot model (its path under site/models), the
# robots drawn with it and each weapon and stand slot they spawn with, most
# spawns first. Input is the per-robot list loadouts.ts writes.
#   python3 make-loadouts.py <robot-loadouts.json> <scripts/robots/loadouts.json>
import json, collections, sys
L = json.load(open(sys.argv[1]))
votes = collections.defaultdict(collections.Counter)
names = collections.defaultdict(set)
for r in L:
    g = r["model"].removeprefix("/models/")
    for v in r["variants"]:
        if v.get("error") or not v.get("pose"): continue
        held = (v["heldModel"] or "").split("/")[-1] or None
        votes[g][(v["pose"], held)] += len(v["files"])
        names[g].add(r["name"])
out = {}
for g, c in sorted(votes.items()):
    out[g] = {"robots": sorted(names[g]), "variants": [{"slot": s, "held": h, "spawns": n} for (s, h), n in c.most_common()]}
with open(sys.argv[2], "w") as f:
    json.dump(out, f, indent=1)
    f.write("\n")
print(len(out), "models")
