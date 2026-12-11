# OpenCode host

- Add OpenCode (V2) as a supported single-conversation host (`specs/opencode-host-v1.md`).
- Manage a zero-dependency local server bridge plugin at `${XDG_CONFIG_HOME:-$HOME/.config}/opencode/plugins/einzbern/index.js` (leaving `opencode.json(c)` untouched) that bridges prompt recall, declined-navigation pointers and the `read` tool 32 KiB / 200-line window guard to the stable `engine/hook.mjs` with `EINZBERN_HOST=opencode`.
- Render `mode: subagent` profiles under `agents/einzbern-<category>-<order>.md` from the device policy's `opencode` host (mapping explicit effort to OpenCode's `provider/model#variant` syntax), surface `opencodeProfile` from `execution-policy-resolve --host opencode`, accept `hostKind: "opencode"` / `toolName: "subagent"` in native dispatch records, and list OpenCode in Atelier's model-policy host tabs and Mana Orchestrate's host catalog.
- When a tier is removed, report user-edited managed profiles in the repair plan and doctor while preserving every profile byte.

[Version directory](Release-Notes-5.9.4.md)

Related modules

- [CLI configuration proposals](Release-Notes-5.9.4-CLI-configuration-proposals.md)
