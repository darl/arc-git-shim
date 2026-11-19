// Preserve rev-parse's order-sensitive output by matching the remaining argv
// exactly after --path-format=absolute.
import { definePath, ok } from "../core"

export default definePath({
	name: "rev-parse-absolute-index-common-dir-toplevel",
	summary: "absolute index, common directory and working-tree root",
	spec: "rev-parse --path-format=absolute *",
	refine(args) {
		const rest = args.list.rest ?? []
		return rest.length === 4 && rest[0] === "--git-path" && rest[1] === "index" &&
			rest[2] === "--git-common-dir" && rest[3] === "--show-toplevel"
	},
	async run(_args, ctx) {
		const root = ctx.arcRoot === "/" ? "" : ctx.arcRoot
		return ok(`${root}/.arc/index\n${root}/.arc\n${ctx.arcRoot}\n`)
	},
	fixtures: [
		{
			name: "absolute paths at root",
			argv: ["rev-parse", "--path-format=absolute", "--git-path", "index", "--git-common-dir", "--show-toplevel"],
			arcReplies: {},
			want: { stdout: "/arcadia/.arc/index\n/arcadia/.arc\n/arcadia\n", code: 0 },
		},
		{
			name: "absolute paths from a subdirectory",
			argv: ["rev-parse", "--path-format=absolute", "--git-path", "index", "--git-common-dir", "--show-toplevel"],
			cwd: "/arcadia/dir/sub",
			arcReplies: {},
			want: { stdout: "/arcadia/.arc/index\n/arcadia/.arc\n/arcadia\n", code: 0 },
		},
	],
})
