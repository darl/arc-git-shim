// Native git rejects a bare mv with its usage synopsis.
import { definePath, fail } from "../core"

export default definePath({
	name: "mv-no-arguments",
	summary: "report git mv usage when no operands are supplied",
	spec: "mv",

	async run() {
		return fail(129, "usage: git mv [<options>] <source>... <destination>\n\n" +
			"    -v, --verbose         be verbose\n" +
			"    -n, --dry-run         dry run\n" +
			"    -f, --force           force move/rename even if target exists\n" +
			"    -k                    skip move/rename errors\n" +
			"    --sparse              allow updating entries outside of the sparse-checkout cone\n\n")
	},

	fixtures: [
		{
			name: "bare mv prints usage",
			argv: ["mv"],
			arcReplies: {},
			want: {
				stderr: "usage: git mv [<options>] <source>... <destination>\n\n" +
					"    -v, --verbose         be verbose\n" +
					"    -n, --dry-run         dry run\n" +
					"    -f, --force           force move/rename even if target exists\n" +
					"    -k                    skip move/rename errors\n" +
					"    --sparse              allow updating entries outside of the sparse-checkout cone\n\n",
				code: 129,
			},
		},
	],
})
