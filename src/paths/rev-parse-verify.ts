// orca probes ref existence: rev-parse --verify [--quiet] <ref>[^{commit}]
// Exit 1 (quiet: silent) = ref missing — that exit code is DATA for orca.
// arc rev-parse has no --verify; a plain resolve + exit-code mapping matches.
import { dirname, relative } from "node:path"
import { arcRev, isPrivateRef, definePath, fail, ok } from "../core"

export default definePath({
	name: "rev-parse-verify",
	summary: "ref existence probe: OID on stdout, exit 1 when missing",
	spec: "rev-parse --verify (--quiet|-q)? --end-of-options? <ref>",

	async run(args, ctx) {
		const quiet = args.flags.has("--quiet") || args.flags.has("-q")
		const ref = args.pos.ref!.replace(/\^\{commit\}$/, "")
		if (isPrivateRef(ref)) {
			const sha = ctx.refs.get(ref)
			return sha ? ok(sha + "\n") : quiet ? fail(1, "") : fail(128, "fatal: Needed a single revision\n")
		}
		// Git's HEAD:./ names the cwd's tree, not a branch named "HEAD:./".
		// T3 uses this to distinguish a tracked monorepo package from an untracked folder.
		const prefix = relative(ctx.arcRoot, ctx.cwd)
		if (ref === "HEAD:./" && prefix && prefix !== ".." && !prefix.startsWith("../")) {
			const tree = await ctx.arc(["ls-tree", "--json", "-d", "HEAD", dirname(prefix)], { cwd: ctx.arcRoot })
			if (tree.code !== 0) return quiet ? fail(1, "") : fail(128, tree.stderr)
			let entries: unknown
			try { entries = JSON.parse(tree.stdout) } catch { return fail(128, "fatal: Invalid Arc tree response\n") }
			if (!Array.isArray(entries)) return fail(128, "fatal: Invalid Arc tree response\n")
			const entry = entries.find((item) => item && item.name === prefix && item.type === "tree")
			return entry && typeof entry.hash === "string" && /^[0-9a-f]{40}$/.test(entry.hash)
				? ok(entry.hash + "\n")
				: quiet ? fail(1, "") : fail(128, "fatal: Needed a single revision\n")
		}
		const r = await ctx.arc(["rev-parse", arcRev(args.pos.ref!)])
		if (r.code !== 0) return quiet ? fail(1, "") : fail(128, "fatal: Needed a single revision\n")
		return ok(r.stdout.endsWith("\n") ? r.stdout : r.stdout + "\n")
	},

	fixtures: [
		{"name": "tracked project directory", "cwd": "/arcadia/dir/project", "argv": ["rev-parse", "--verify", "--quiet", "HEAD:./"], "arcReplies": {"ls-tree --json -d HEAD dir": {"stdout": "[{\"name\": \"dir/project\", \"hash\": \"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\", \"type\": \"tree\", \"mode\": \"040000\"}]"}}, "want": {"code": 0, "stdout": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n", "stderr": ""}},
		{"name": "untracked project directory", "cwd": "/arcadia/dir/project", "argv": ["rev-parse", "--verify", "--quiet", "HEAD:./"], "arcReplies": {"ls-tree --json -d HEAD dir": {"stdout": "[]"}}, "want": {"code": 1, "stdout": "", "stderr": ""}},
		{"name": "untracked directory loud", "cwd": "/arcadia/dir/project", "argv": ["rev-parse", "--verify", "HEAD:./"], "arcReplies": {"ls-tree --json -d HEAD dir": {"stdout": "[]"}}, "want": {"code": 128, "stdout": "", "stderr": "fatal: Needed a single revision\n"}},
		{"name": "tracked directory with spaces", "cwd": "/arcadia/dir/my project", "argv": ["rev-parse", "--verify", "--quiet", "HEAD:./"], "arcReplies": {"ls-tree --json -d HEAD dir": {"stdout": "[{\"name\": \"dir/my project\", \"hash\": \"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\", \"type\": \"tree\", \"mode\": \"040000\"}]"}}, "want": {"code": 0, "stdout": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\n", "stderr": ""}},
		{"name": "directory replaced a tracked file", "cwd": "/arcadia/dir/project", "argv": ["rev-parse", "--verify", "--quiet", "HEAD:./"], "arcReplies": {"ls-tree --json -d HEAD dir": {"stdout": "[{\"name\": \"dir/project\", \"hash\": \"cccccccccccccccccccccccccccccccccccccccc\", \"type\": \"blob\", \"mode\": \"100644\"}]"}}, "want": {"code": 1, "stdout": "", "stderr": ""}},

		{
			"name": "T3 base revision with end-of-options",
			"argv": [
				"rev-parse",
				"--verify",
				"--end-of-options",
				"origin/trunk^{commit}"
			],
			"arcReplies": {
				"rev-parse arcadia/trunk": {
					"stdout": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n"
				}
			},
			"want": {
				"stdout": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\n",
				"code": 0
			}
		},
		{
			name: "existing ref with ^{commit} suffix",
			argv: ["rev-parse", "--verify", "--quiet", "trunk^{commit}"],
			arcReplies: {
				"rev-parse trunk": { stdout: "c79064cbea91ca389afe153a347d588452fe50df\n" },
			},
			want: { stdout: "c79064cbea91ca389afe153a347d588452fe50df\n", code: 0 },
		},
		{
			// orca verifies the exact ref our symbolic-ref emulation advertises —
			// the shim must resolve what it hands out
			name: "qualified remote-tracking ref (symbolic-ref round-trip)",
			argv: ["rev-parse", "--verify", "--quiet", "refs/remotes/arcadia/trunk"],
			arcReplies: {
				"rev-parse arcadia/trunk": { stdout: "c79064cbea91ca389afe153a347d588452fe50df\n" },
			},
			want: { stdout: "c79064cbea91ca389afe153a347d588452fe50df\n", code: 0 },
		},
		{
			name: "qualified + peeled, origin alias",
			argv: ["rev-parse", "--verify", "refs/remotes/origin/trunk^{commit}"],
			arcReplies: {
				"rev-parse arcadia/trunk": { stdout: "c79064cbea91ca389afe153a347d588452fe50df\n" },
			},
			want: { stdout: "c79064cbea91ca389afe153a347d588452fe50df\n", code: 0 },
		},
		{
			name: "refs/heads form maps to bare branch",
			argv: ["rev-parse", "--verify", "--quiet", "refs/heads/users/darl/x"],
			arcReplies: {
				"rev-parse users/darl/x": { stdout: "a7819db772eed4b7b5a49b558b22f185464b80a0\n" },
			},
			want: { stdout: "a7819db772eed4b7b5a49b558b22f185464b80a0\n", code: 0 },
		},
		{
			name: "missing ref, quiet: silent exit 1",
			argv: ["rev-parse", "--verify", "--quiet", "users/darl/nope"],
			arcReplies: {
				"rev-parse users/darl/nope": { stderr: "Error: ambiguous argument 'users/darl/nope'\n", code: 1 },
			},
			want: { stdout: "", stderr: "", code: 1 },
		},
		{
			name: "missing ref, loud: git fatal 128",
			argv: ["rev-parse", "--verify", "nosuch"],
			arcReplies: {
				"rev-parse nosuch": { stderr: "Error: ambiguous argument 'nosuch'\n", code: 1 },
			},
			want: { stdout: "", stderr: "fatal: Needed a single revision\n", code: 128 },
		},
	],
})
