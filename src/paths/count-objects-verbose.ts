// Arc's object store is not a Git object database, so Git's loose-object and
// pack statistics have no meaningful Arc equivalent.
import { definePath, fail } from "../core"

export default definePath({
	name: "count-objects-verbose",
	summary: "reject Git object database statistics in an Arc repository",
	spec: "count-objects -v",

	async run() {
		return fail(128, "fatal: count-objects is not supported in an arc repository\n")
	},

	fixtures: [
		{
			name: "verbose Git object statistics are unsupported",
			argv: ["count-objects", "-v"],
			arcReplies: {},
			want: { stdout: "", stderr: "fatal: count-objects is not supported in an arc repository\n", code: 128 },
		},
	],
})
