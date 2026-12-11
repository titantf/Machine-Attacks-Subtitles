import { type DeckRobot, RobotDeckClient } from "@/components/robot-stage";
import robots from "@/lib/robots.json";

// Every robot in the MA mission files (scripts/population/mvm_ma_*.pop), one row
// per name and class: the 3D model it stands as (site/models), and its health in
// each episode, the most common value when a map sends it more than once.
type Row = { name: string; cls: string; giant: boolean; model: string; eps: Record<string, number> };
const ROWS = robots as Row[];

const CLASSES = ["Scout", "Soldier", "Pyro", "Demoman", "Heavy", "Engineer", "Medic", "Sniper", "Spy"];
const hp = (n: number) => n.toLocaleString("en");
const epName = (slug: string) => slug.replace(/^ep/, "");
const byEp = (a: string, b: string) => parseInt(epName(a), 10) - parseInt(epName(b), 10) || a.localeCompare(b);

/** Health over a set of maps: one number when they agree, else the range. 1 HP stand-ins are left out. */
function healthOf(values: number[]) {
	const real = values.filter((v) => v > 1);
	if (!real.length) return undefined;
	const lo = Math.min(...real);
	const hi = Math.max(...real);
	return lo === hi ? hp(lo) : `${hp(lo)} to ${hp(hi)}`;
}

function episodesOf(eps: string[]) {
	const list = [...eps].sort(byEp).map(epName);
	if (list.length > 5) return `In ${list.length} episodes`;
	if (list.length === 1) return `Episode ${list[0]}`;
	return `Episodes ${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
}

function order(a: DeckRobot & { top: number }, b: DeckRobot & { top: number }) {
	return (
		CLASSES.indexOf(a.cls) - CLASSES.indexOf(b.cls) ||
		Number(b.giant) - Number(a.giant) ||
		b.top - a.top ||
		a.name.localeCompare(b.name)
	);
}

/**
 * The robots of an episode, or of a kind, in 3D.
 * ep: every robot that episode's mission files send, with its health there.
 * cls, giant, match, exclude: robots across the campaign, by class, size and name (match and exclude are patterns).
 */
export function RobotDeck({
	ep,
	cls,
	giant,
	match,
	exclude,
	label,
}: {
	ep?: string;
	cls?: string | string[];
	giant?: boolean;
	match?: string;
	exclude?: string;
	label?: string;
}) {
	const classes = cls === undefined ? null : Array.isArray(cls) ? cls : [cls];
	const want = match ? new RegExp(match, "i") : null;
	const skip = exclude ? new RegExp(exclude, "i") : null;
	const picked = ROWS.filter(
		(r) =>
			(!ep || ep in r.eps) &&
			(!classes || classes.includes(r.cls)) &&
			(giant === undefined || r.giant === giant) &&
			(!want || want.test(r.name)) &&
			(!skip || !skip.test(r.name)),
	);
	const list = picked
		.map((r) => {
			const values = ep ? [r.eps[ep]] : Object.values(r.eps);
			return {
				name: r.name,
				cls: r.cls,
				giant: r.giant,
				model: r.model,
				hp: healthOf(values),
				eps: ep ? undefined : episodesOf(Object.keys(r.eps)),
				top: Math.max(...values),
			};
		})
		.sort(order)
		.map(({ top: _, ...r }) => r);
	if (!list.length) return null;
	return <RobotDeckClient label={label ?? (ep ? `Robots in episode ${epName(ep)}` : "Robots")} robots={list} />;
}
