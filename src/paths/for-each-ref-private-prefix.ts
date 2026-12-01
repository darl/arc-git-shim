// Private pins are stored behind a point-lookup interface, which cannot
// enumerate the descendants that git's prefix pattern would match. Do not
// report an empty list: that could hide existing checkpoint refs.
import { definePath, fail, isPrivateRef } from "../core"

export default definePath({
	name: "for-each-ref-private-prefix",
	summary: "reject private ref enumeration without an enumerable ref store",
	spec: "for-each-ref --format=<fmt> <pattern>",
	refine: (args) => args.pos.fmt === "%(refname)" && isPrivateRef(args.pos.pattern!),

	async run() {
		return fail(128, "fatal: 'for-each-ref' for private refs is not supported in an arc repository\n")
	},

	fixtures: [
		{
			name: "private checkpoint prefix cannot be enumerated",
			argv: ["for-each-ref", "--format=%(refname)", "refs/t3/checkpoints/example/turn"],
			arcReplies: {},
			want: {
				stdout: "",
				stderr: "fatal: 'for-each-ref' for private refs is not supported in an arc repository\n",
				code: 128,
			},
		},
	],
})
