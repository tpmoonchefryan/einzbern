# Library writer selection

The default writer uses the local device directory. An empty library permits first use.
An existing library requires a validated local stream manifest with a committed event,
or for a crest operation a validated crest head. Either retirement marker blocks further publication.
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
a local `.pending` file beside the lock records the digest of the proposed event
manifest and admission mode. After checking admission and the intent, the writer
reserves the stream directory before any format upgrade. For a targeted first
append it publishes the format 4 root first if needed, then a format 4 stream
manifest at sequence zero, then writes the segments. Sequence zero protects
readers while the root is in transit. It grants no enrollment or crest access.
The writer checks the intent against the read-back segment digests and replaces
the stream manifest to commit the events before removing the intent.

After interruption, check for a committed event first. Verify it against the
original request and remove the enrollment option after success. If the manifest
is absent or still at sequence zero, preserve the intent, root, stream, device
directory and all staging files. Retry only the identical command with the same
binding, enrollment setting, timestamp and segment settings. Recovery compares
the proposed digest, existing segments and every staged stream manifest. A
targeted first write also checks the root staging and the exact sequence-zero
manifest. A missing intent for an existing unfinished stream, changed clock,
partial bytes, unknown files or either retirement marker require investigation.
Stop and preserve the evidence. Never delete a stream or fabricate a pending file.
