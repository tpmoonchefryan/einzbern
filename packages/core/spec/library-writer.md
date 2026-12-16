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
