# Getting help with Einzbern

Start with the [installation guide](README.md). If an agent cannot find
Mana Orchestrate, check which host loaded the skill. If the skill loads but a
command fails, run `engine-list` with the same Einzbern launcher and check
`current.version`. Report the skill and engine versions separately.

| What happened? | Where to go |
| --- | --- |
| You need help choosing a command or setting up a project | Ask in GitHub Discussions when available. Include your goal and the last step that worked. |
| You can repeat a failure with sample data | Search existing issues, then choose **Issues → New issue → Bug report** and follow the [report form](.github/ISSUE_TEMPLATE/bug.yml). |
| You suspect a vulnerability or data exposure | Follow the [private reporting instructions](SECURITY.md) before sharing details. |
| You want to submit a fix | Read the [contribution guide](CONTRIBUTING.md). |
| You have a concern about someone's behavior | Contact maintainers privately under the [code of conduct](CODE_OF_CONDUCT.md). |

## Make a failure easy to repeat

Use an empty test project and invented examples. Give the exact command, the
result you expected and the first unexpected result. A short error code is often
enough. Check the [privacy guide](PRIVACY.md) before posting any output.
Keep your real project library and configuration private.

Support is community provided. Development support requires the toolchain
pinned in [package.json](package.json). Release support requires a verified
install-tree digest and separate acceptance under the [security policy](SECURITY.md).
