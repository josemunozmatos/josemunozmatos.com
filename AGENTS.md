# josemunozmatos.com

Read `CLAUDE.md` first and follow it. It holds the shared rules for every
agent working on this site, whatever tool you are.

To publish a blog post, follow `.claude/skills/publish/SKILL.md`. To turn a
post into social posts, follow `.claude/skills/share/SKILL.md`. In Codex they
are `$publish` and `$share`; `.agents/skills` only links to the same files, so
edit them in `.claude/skills`.

Picking up unfinished work, or stopping before it's done? Follow "Handing over"
in `CLAUDE.md`.

The publish scripts use the `gh` command line. Without it, run
`publish-staging.mjs` with `--local`, then push and open the pull request with
your GitHub connector.

Some steps need Notion, Craft or Claude's artifact tools. If you don't have the
one a step needs, do the rest, then tell José which step is left. Never skip it
quietly.

Never commit to `main` and never merge a pull request without José's OK.
Every change is a branch and a pull request with a preview link for José
to approve.

`voice.md` and `social.md` are private and are not in this repo. They're only on
José's Mac. Never commit or quote them.
