# OpenCode host integration v1

This contract describes the candidate OpenCode V2 (CLI and Desktop) integration: managed local server bridge plugin, the `read` window guard, subagent profiles with `#variant` reasoning tiers, and dispatch records. It does not establish that an OpenCode session ran a candidate plugin, or that a subagent used the model a profile names. The `opencode run` headless runner, TUI/GUI extensions, and npm plugin packaging are outside this contract.

## Surfaces, selection and configuration directory

OpenCode CLI and Desktop share one user configuration directory: `${XDG_CONFIG_HOME:-$HOME/.config}/opencode`. Einzbern follows `XDG_CONFIG_HOME` only when it names a directory inside the home being configured, so a run for another home is never redirected to the invoking user's configuration.

The existing user configuration directory is the selection evidence. A project `.opencode/` directory or an installed binary alone does not select OpenCode. `probeOpenCodeHost` observes `opencode --version` and, on macOS, the Desktop bundle; neither proves which surface a later session used. Doctor reports `selected`, `not-selected` or `selection-unknown`; when OpenCode is not selected its missing plugin and profiles are not failures.

## Managed local bridge plugin

OpenCode V2 has no configuration-file command hooks and does not import Claude Code `settings.json` hooks; lifecycle hooks run inside its Server Plugin API. OpenCode automatically discovers and hot-reloads local plugins placed under `${XDG_CONFIG_HOME:-$HOME/.config}/opencode/plugins/<name>/index.js` without editing `opencode.json(c)`.

Einzbern manages a single zero-dependency ESM plugin at `plugins/einzbern/index.js` carrying a `// einzbern:managed-plugin v1 sha256=<digest>` ownership line whose digest covers every other line of the file. It embeds only a home-relative device directory binding (honoring `EINZBERN_HOME` first) and delegates to the device's stable `engine/hook.mjs` with `EINZBERN_HOST=opencode` using `node` (`shell: false`):

| OpenCode hook | Einzbern event | Behaviour |
| --- | --- | --- |
| `ctx.session.hook("prompt")` | `user-prompt-submit` | Resolves the session directory (`ctx.session.get` `location.directory`, else `ctx.location.directory`) and recalls for the submitted prompt without mutating the persisted user prompt text. Caches the recalled text per session for the turn. |
| `ctx.session.hook("context")` | `session-start` (once per session) + cached recall | Injects the navigation pointer only when `agents.sharedNavigation` is `declined`, plus the current turn's cached recall text into `event.system`. Skips `title`, `compaction` and `generate` auxiliary requests. |
| `ctx.tool.hook("execute.before")` | `pre-tool-use` (only for `event.tool === "read"`) | Runs the read window below and throws an `Error` carrying `permissionDecisionReason` when denied. Never spawns a hook process for other tools or parses shell commands. |

OpenCode has no subagent-start hook event. A subagent starts with `AGENTS.md`, skills, and its profile text.

Setup, update, repair and uninstall manage only `plugins/einzbern/index.js` and never touch `opencode.json(c)` or unrelated plugins. An unmodified managed plugin is updated or removed after a backup under `backups/<UTC>/host-plugins/opencode/index.js`. A file whose marker digest no longer matches, or that carries no marker, is preserved and reported as a conflict (`OPENCODE_PLUGIN_USER_EDITED`).

## Read window

OpenCode's file and directory reader is `read`, with `path`, a one-based `offset` and `limit`. For a regular file larger than 32 KiB (`32768` bytes) the call requires a positive integer `limit` of at most 200 lines whose window is at most 32 KiB. A call outside that is answered by `einzbern-hook.mjs` with `hookSpecificOutput.permissionDecision: "deny"` and rejected by the bridge plugin before execution. Directories, image files and PDFs are handled natively by OpenCode and are not held to the text window. Shell commands are never interpreted as reads. Unknown input, missing paths and filesystem errors fail open.

## Coordination and subagent profiles

OpenCode belongs to the single-conversation family: one main conversation dispatches background subagents with `subagent` and receives `<background-result kind="subagent">` completion notifications from the host when each child goes idle. It does not poll, and no second coordinating conversation is used.

OpenCode's `subagent` tool takes a named subagent profile. Built-in `general` and `explore` inherit the session model or host default. To bind tiers explicitly without overriding the tool's model guard, Einzbern renders one `mode: subagent` profile for each tier row of the device model policy's `opencode` host:

- file: `agents/einzbern-<category>-<order>.md` in OpenCode's user configuration directory;
- frontmatter: `name`, `description`, `mode: subagent` and `model`. When `effort` is explicit (not empty and not `default`) and `model` does not already include `#`, `model` is rendered as `<model>#<effort>` using OpenCode's native `provider/model#variant` selector; otherwise `<model>` is written as configured;
- body: the Skill entry (`~/.agents/skills/mana-orchestrate/SKILL.md`), the report rule and a managed marker line (`<!-- einzbern:managed-profile v1 sha256=... -->`) whose digest covers the rest of the file.

A tier row without a model gets no profile, and a device without an `opencode` policy gets none; dispatch then uses the built-in subagents. OpenCode discovers `~/.agents/skills` automatically, so no separate Skill copy is installed.

Setup, update and repair reconcile the profiles with the policy. An unmodified engine copy is updated or, when its tier row is gone, removed after a backup under `backups/<UTC>/host-profiles/opencode/`. A file whose marker no longer matches, or that carries no marker, is kept and reported (`OPENCODE_PROFILE_USER_EDITED`). During uninstall, such an edited or foreign managed-name profile is named in the plan warning `OPENCODE_PROFILE_PRESERVED_ON_UNINSTALL`; it does not block removal of the unmodified managed plugin and profiles, which are backed up before removal. Policy edits reach profiles at the next reconcile; until then the affected profile reports `stale`.

`execution-policy-resolve --host opencode` returns the resolved tier row and `opencodeProfile: { name, status }`, where `status` is `current`, `missing`, `stale`, `modified` or `not-selected`.

## Dispatch records

Native dispatch uses the general protocol in `specs/host-fallback-v1.md` with `hostKind: "opencode"`, `invocationKind: "native-tool"` and `toolName: "subagent"`. Selection is `explicit` when a managed profile is dispatched and `host-managed` for the built-in subagents. `<background-result kind="subagent">` notifications are retained as host returns. Unless OpenCode's returned evidence proves the model a subagent used, `actualSelection` stays `unknown`.

Permissions are owned by the user's OpenCode configuration; Einzbern writes no permission rules.

## Evidence boundary

Repository tests exercise the config root, selection, version probe, plugin render/ownership/plan/apply/conflict/uninstall, hook recall and `read` window guard, subagent profiles with `#variant`, policy resolution, dispatch records, setup and doctor with OpenCode-shaped inputs. A Phase 0 probe on OpenCode `v2.5.1` observed that background subagents deliver `<background-result kind="subagent">` with zero polling, that the zero-dependency local plugin loads automatically in an isolated `XDG_CONFIG_HOME` via `opencode --standalone`, and that `opencode debug agents --standalone` parses rendered `provider/model#variant` profiles. Running the installed candidate plugin and managed profiles in a live interactive OpenCode session remains a native acceptance item.

## Source contracts

- [OpenCode Config](https://opencode.ai/docs/config/) — configuration directories and precedence.
- [OpenCode Server Plugins](https://opencode.ai/docs/build/plugins/server/) — local auto-discovery, `session.hook`, `tool.hook`, `session.get`.
- [OpenCode Agents](https://opencode.ai/docs/agents/) — Markdown subagent profiles, `mode: subagent`, `provider/model#variant`.
- [OpenCode Skills](https://opencode.ai/docs/skills/) — automatic `~/.agents/skills` discovery.
- [OpenCode Tools](https://opencode.ai/docs/tools/) — `read` (`path`, `offset`, `limit`) and background `subagent`.
