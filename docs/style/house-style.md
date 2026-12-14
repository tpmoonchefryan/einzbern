# Editing the project home pages

Someone opening Einzbern wants to know what a project can remember and how to
check a decision. Someone opening Mana Orchestrate wants to get a coding
assistant working in a project. Give each reader a small task they can finish
before sending them to the reference material.

## Where to edit

Both repositories publish a Simplified Chinese `README.md` and four translations
in `docs/`. Edit the source trees in this repository.

| Project | Main template | Translations |
| --- | --- | --- |
| Einzbern | [简体中文](../readme/einzbern/README.md) | [English](../readme/einzbern/docs/README.en.md) · [日本語](../readme/einzbern/docs/README.ja.md) · [한국어](../readme/einzbern/docs/README.ko.md) · [Français](../readme/einzbern/docs/README.fr.md) |
| Mana Orchestrate | [简体中文](../readme/mana-orchestrate/README.md) | [English](../readme/mana-orchestrate/docs/README.en.md) · [日本語](../readme/mana-orchestrate/docs/README.ja.md) · [한국어](../readme/mana-orchestrate/docs/README.ko.md) · [Français](../readme/mana-orchestrate/docs/README.fr.md) |

The template directories mirror the published trees. Use relative links between
languages. Use repository-root links for files that live outside the template
tree and check them in the destination repository. Keep the release version in
the `{{version}}` slot. Never hand-edit a generated page.

## What a reader should be able to verify

- Start with a real task. Keep the same example across languages and use
  invented project data. Give the reader a question to ask and a result to check.
- Distinguish finding the skill, installing the engine and connecting a host.
  Include POSIX and PowerShell commands where the launchers differ.
- Describe the limits of a feature in the paragraph that introduces it.
  Installation alone gives no proof that a particular hook has run.
- Keep command names, case, paths and error codes literal. Translate the
  explanation naturally. Check CJK emphasis in the rendered page.
- Leave measurements out unless the method, sample and limits are available.
  Do not put project memories, local paths or private issue details in examples.

## Checks before a change

Run `node scripts/render-readme.mjs` from the engine checkout, then repeat with
`--check`. After building the engine, use `node scripts/render-helper-docs.mjs
--out <scratch-directory>` with an existing, empty directory to preview the
skill repository. Inspect both home pages, all four language switches on each
page and the links back to the main language. Check that no translation is
written at either repository root.

Use the [release procedure](../versioning/release-policy.md) for the paired
publication. Keep previous release notes and archived test fixtures intact.
