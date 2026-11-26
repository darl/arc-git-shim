// NUL-delimited hash, subject and committer date for range comparisons.
// Arc exposes one commit date in log JSON; use it as the committer date.
import { arcJson, arcRevRange, definePath, isExecResult, ok } from "../core"
import { type LogEntry, renderCommit } from "../gitlog"

export default definePath({
	name: "log-z-commit-subject-date",
	summary: "NUL-delimited commit hashes, subjects and dates",
	spec: "log -z --no-notes --no-show-signature --format=<fmt> --max-count=<num> <range>",
	refine: (args) => args.pos.fmt === "%H%x00%s%x00%cI" && /^\d+$/.test(args.pos.num!),

	async run(args, ctx) {
		const entries = await arcJson<LogEntry[]>(ctx, ["log", "--json", "-n", args.pos.num!, arcRevRange(args.pos.range!)])
		if (isExecResult(entries)) return entries
		return ok(entries.map((e) => `${renderCommit("%H", e)}\0${renderCommit("%s", e)}\0${e.date}\0`).join(""))
	},

	fixtures: [
		{
			name: "empty comparison",
			argv: ["log", "-z", "--no-notes", "--no-show-signature", "--format=%H%x00%s%x00%cI", "--max-count=101", "HEAD..HEAD"],
			arcReplies: { "log --json -n 101 HEAD..HEAD": { stdout: "[]" } },
			want: { stdout: "", code: 0 },
		},
		{
			name: "multiple records with NUL terminators and normalized remote",
			argv: ["log", "-z", "--no-notes", "--no-show-signature", "--format=%H%x00%s%x00%cI", "--max-count=2", "origin/trunk..HEAD"],
			arcReplies: {
				"log --json -n 2 arcadia/trunk..HEAD": { stdout: JSON.stringify([
					{ commit: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", author: "user", date: "2024-01-02T03:04:05+03:00", message: "First subject\n\nBody" },
					{ commit: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", author: "user", date: "2024-01-01T12:00:00+00:00", message: "Second subject" },
				]) },
			},
			want: { stdout: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\0First subject\x002024-01-02T03:04:05+03:00\0bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\0Second subject\x002024-01-01T12:00:00+00:00\0", code: 0 },
		},
		{
			name: "arc failure propagates",
			argv: ["log", "-z", "--no-notes", "--no-show-signature", "--format=%H%x00%s%x00%cI", "--max-count=1", "missing..HEAD"],
			arcReplies: { "log --json -n 1 missing..HEAD": { stderr: "unknown revision\n", code: 1 } },
			want: { stdout: "", stderr: "unknown revision\n", code: 1 },
		},
	],
})
