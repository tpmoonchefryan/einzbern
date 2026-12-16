# Library writer selection

The default writer uses the local device directory. An empty library permits first use.
An existing library requires a validated local stream manifest, or for a crest operation
a validated crest head. Either retirement marker blocks further publication.
An unrelated local identity, an empty directory or a matching display name grants no access.

For an isolated command pass EINZBERN_LIBRARY_WRITER as the JSON encoding of
`{root, libraryId, home, deviceId}`. Use the physical absolute library root, its manifest
ID, the physical absolute device directory and its independently confirmed device ID.
Scope the variable to that command. Leave EINZBERN_HOME pointing at the private
runtime. Only the writer identity and library lock follow the binding. A different
target library needs its own binding. Remove the variable for ordinary local use.

For an approved independent writer initialize its own local identity once using
`await readOrCreateDevice()`, confirm its ID, then add `enroll: true` to that command's
binding with home equal to its own EINZBERN_HOME. Remove the enrollment option after
the first successful append. Never copy device files. This explicit selection assumes
a trusted invoking process and existing filesystem authorization. It does not confer
filesystem permissions or independently establish the operator's authority.

Explicitly bound appends check the target device and current manifest under
the bound library lock. A direct append acquires that lock when needed.
During explicit enrollment or the first workspace append to an empty library,
a local .pending file beside the lock records the proposed
first manifest digest and admission mode before any format upgrade or stream creation. Keep that home,
library, binding and all request inputs including timestamp and segment settings
unchanged after interruption. Check for an already committed event first.
If the manifest is absent, retry the identical command with the original enrollment setting.
Recovery verifies the proposed digest and existing segment and temporary manifest
bytes before upgrading or creating any missing segments. An interrupted targeted
first write checks the prospective format and all version gates before publication. A changed clock or request, partial
bytes, unknown files or either retirement marker require investigation. Preserve
the evidence and stop. Never delete a stream or fabricate a pending file.
After commit verify the event and remove the enrollment option.
