// Git prints the cwd relative to the worktree root, with a trailing slash
// for non-root directories and an empty line at the root.
import { relative } from "node:path"
import { definePath, ok } from "../core"

export default definePath({
	name: "rev-parse-show-prefix",
	summary: "working directory prefix relative to the worktree root",
	spec: "rev-parse --show-prefix",

	async run(_args, ctx) {
		const prefix = relative(ctx.arcRoot, ctx.cwd)
		return ok(prefix ? `${prefix}/\n` : "\n")
	},

	fixtures: [
		{
			name: "root prints an empty line",
			argv: ["rev-parse", "--show-prefix"],
			arcReplies: {},
			want: { stdout: "\n", code: 0 },
		},
		{
			name: "nested directory prints a trailing slash",
			argv: ["rev-parse", "--show-prefix"],
			cwd: "/arcadia/dir/sub",
			arcReplies: {},
			want: { stdout: "dir/sub/\n", code: 0 },
		},
	],
})
