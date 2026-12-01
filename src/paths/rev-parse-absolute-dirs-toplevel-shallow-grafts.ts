// This ordered plumbing probe emits one absolute path per requested item.
import { definePath, ok } from "../core"

export default definePath({
	name: "rev-parse-absolute-dirs-toplevel-shallow-grafts",
	summary: "absolute repository directories, shallow file and grafts file",
	spec: "rev-parse --path-format=absolute *",
	refine(args) {
		const rest = args.list.rest ?? []
		const expected = ["--absolute-git-dir", "--git-common-dir", "--show-toplevel", "--git-path", "shallow", "--git-path", "info/grafts"]
		return rest.length === expected.length && rest.every((value, i) => value === expected[i])
	},
	async run(_args, ctx) {
		const root = ctx.arcRoot === "/" ? "" : ctx.arcRoot
		const dir = `${root}/.arc`
		return ok(`${dir}\n${dir}\n${ctx.arcRoot}\n${dir}/shallow\n${dir}/info/grafts\n`)
	},
	fixtures: [
		{
			name: "absolute paths at root",
			argv: ["rev-parse", "--path-format=absolute", "--absolute-git-dir", "--git-common-dir", "--show-toplevel", "--git-path", "shallow", "--git-path", "info/grafts"],
			arcReplies: {},
			want: { stdout: "/arcadia/.arc\n/arcadia/.arc\n/arcadia\n/arcadia/.arc/shallow\n/arcadia/.arc/info/grafts\n", code: 0 },
		},
		{
			name: "absolute paths from a subdirectory",
			argv: ["rev-parse", "--path-format=absolute", "--absolute-git-dir", "--git-common-dir", "--show-toplevel", "--git-path", "shallow", "--git-path", "info/grafts"],
			cwd: "/arcadia/dir/sub",
			arcReplies: {},
			want: { stdout: "/arcadia/.arc\n/arcadia/.arc\n/arcadia\n/arcadia/.arc/shallow\n/arcadia/.arc/info/grafts\n", code: 0 },
		},
	],
})
