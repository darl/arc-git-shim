import { definePath, fail, ok } from "../core"

export default definePath({
	name: "cat-file-exists-gitmodules",
	summary: "probe for the committed .gitmodules file",
	spec: "cat-file -e HEAD:.gitmodules",

	async run(_args, ctx) {
		const result = await ctx.arc(["show", "HEAD:.gitmodules"], { cwd: ctx.arcRoot })
		if (result.code === 0) return ok()
		if (result.stderr.startsWith("error: no path 'HEAD:.gitmodules' in ")) {
			return fail(128, "fatal: Not a valid object name HEAD:.gitmodules\n")
		}
		return result
	},

	fixtures: [
		{
			name: "committed file exists",
			argv: ["cat-file", "-e", "HEAD:.gitmodules"],
			arcReplies: { "show HEAD:.gitmodules": { stdout: "[submodule \"example\"]\n" } },
			want: { stdout: "", stderr: "", code: 0 },
		},
		{
			name: "committed file absent",
			argv: ["cat-file", "-e", "HEAD:.gitmodules"],
			arcReplies: {
				"show HEAD:.gitmodules": {
					code: 1,
					stderr: "error: no path 'HEAD:.gitmodules' in aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n",
				},
			},
			want: { stdout: "", stderr: "fatal: Not a valid object name HEAD:.gitmodules\n", code: 128 },
		},
		{
			name: "arc failure is not mistaken for a missing file",
			argv: ["cat-file", "-e", "HEAD:.gitmodules"],
			arcReplies: { "show HEAD:.gitmodules": { code: 1, stderr: "error: unavailable\n" } },
			want: { stdout: "", stderr: "error: unavailable\n", code: 1 },
		},
	],
})
