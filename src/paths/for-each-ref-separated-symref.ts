// NUL-separated ref discovery with an explicit option terminator.
import { countRange, definePath, isExecResult, ok } from "../core"
import { byRefname, entryRefname, listBranches, refMatches, renderRef } from "../refs"

const FORMAT = "%(refname)%00%(objectname)%00%(symref)%00%(upstream)%00%(upstream:track,nobracket)"

export default definePath({
	name: "for-each-ref-separated-symref",
	summary: "discover branch refs, symbolic remote HEAD and upstream tracking",
	spec: "for-each-ref --format=<fmt> -- <patterns...>",
	refine: (args) => args.pos.fmt === FORMAT && (args.list.patterns ?? []).every((p) => p.startsWith("refs/heads/") || p === "refs/heads" || p.startsWith("refs/remotes/") || p === "refs/remotes" || p === "refs/replace"),

	async run(args, ctx) {
		const entries = await listBranches(ctx, "-a", "-vv")
		if (isExecResult(entries)) return entries
		const patterns = args.list.patterns ?? []
		const matches = (ref: string) => patterns.some((p) => refMatches(p, ref))
		const remotes = new Set(entries.filter((e) => !e.local).map((e) => e.name))
		const rows = entries.map((e) => ({ refname: entryRefname(e), entry: e, symref: "" }))
		const trunk = entries.find((e) => !e.local && e.name === "arcadia/trunk")
		if (trunk && !rows.some((r) => r.refname === "refs/remotes/arcadia/HEAD")) {
			rows.push({ refname: "refs/remotes/arcadia/HEAD", entry: trunk, symref: "refs/remotes/arcadia/trunk" })
		}
		const matched = rows.filter((r) => matches(r.refname)).sort(byRefname)
		const rendered: string[] = []
		for (const row of matched) {
			const e = row.entry
			const upstream = e.local ? e.remote ?? "" : ""
			let track = ""
			if (upstream) {
				if (!remotes.has(upstream)) track = "gone"
				else {
					const [ahead, behind] = await Promise.all([
						countRange(ctx, `${upstream}..${e.name}`),
						countRange(ctx, `${e.name}..${upstream}`),
					])
					if (isExecResult(ahead)) return ahead
					if (isExecResult(behind)) return behind
					track = [ahead ? `ahead ${ahead}` : "", behind ? `behind ${behind}` : ""].filter(Boolean).join(", ")
				}
			}
			rendered.push(renderRef(FORMAT, row.refname, !!e.current, {
				objectname: e.commit?.id ?? "",
				symref: row.symref,
				upstream: upstream ? `refs/remotes/${upstream}` : "",
				"upstream:track,nobracket": track,
			}) + "\n")
		}
		return ok(rendered.join(""))
	},
	fixtures: [
		{
			name: "matched branches and synthetic remote HEAD",
			argv: ["for-each-ref", `--format=${FORMAT}`, "--", "refs/heads/trunk", "refs/remotes/arcadia/HEAD", "refs/remotes/origin/HEAD", "refs/heads/main", "refs/remotes/arcadia/main", "refs/heads/master", "refs/remotes/arcadia/master", "refs/replace"],
			arcReplies: {
				"branch -a -vv --json": { stdout: JSON.stringify([
					{ local: true, name: "trunk", remote: "arcadia/trunk", commit: { id: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" } },
					{ name: "arcadia/trunk", commit: { id: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" } },
				]) },
				"log --format={commit} -n 1000 arcadia/trunk..trunk": { stdout: "one\ntwo\n" },
				"log --format={commit} -n 1000 trunk..arcadia/trunk": { stdout: "one\n" },
			},
			want: { stdout: "refs/heads/trunk\x00aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\x00\x00refs/remotes/arcadia/trunk\x00ahead 2, behind 1\nrefs/remotes/arcadia/HEAD\x00bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\x00refs/remotes/arcadia/trunk\x00\x00\n", code: 0 },
		},
		{
			name: "missing upstream and unmatched refs",
			argv: ["for-each-ref", `--format=${FORMAT}`, "--", "refs/heads/topic", "refs/replace"],
			arcReplies: { "branch -a -vv --json": { stdout: JSON.stringify([{ local: true, name: "topic", remote: "arcadia/topic", commit: { id: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" } }]) } },
			want: { stdout: "refs/heads/topic\x00aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\x00\x00refs/remotes/arcadia/topic\x00gone\n", code: 0 },
		},
	],
})
