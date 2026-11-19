// Arc cannot faithfully supply Git's raw blob IDs and rename detection.
import { definePath, fail } from "../core"

export default definePath({
	name: "diff-raw-numstat-submodule-short-ignore-space",
	summary: "reject combined raw and numstat output requiring Git blob metadata",
	spec: "diff --find-renames --no-color --no-ext-diff --no-textconv --submodule=short --src-prefix=a/ --dst-prefix=b/ --ignore-all-space --raw --numstat -z <rev> --",
	refine: (args) => args.pos.rev === "HEAD",

	async run() {
		return fail(128, "fatal: diff --raw --numstat is not supported in an arc repository\n")
	},

	fixtures: [
		{
			name: "combined raw and numstat cannot be represented faithfully",
			argv: ["diff", "--find-renames", "--no-color", "--no-ext-diff", "--no-textconv", "--submodule=short", "--src-prefix=a/", "--dst-prefix=b/", "--ignore-all-space", "--raw", "--numstat", "-z", "HEAD", "--"],
			arcReplies: {},
			want: { code: 128, stderr: "fatal: diff --raw --numstat is not supported in an arc repository\n" },
		},
	],
})
