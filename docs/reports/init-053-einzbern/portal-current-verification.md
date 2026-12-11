# INIT-053 current Portal verification

This record covers the current Portal tree. Historical INC-153 and INC-155 evidence remains bound to its original commits and bytes; `verify:portal` replays those blocks in their historical source snapshots, then checks the current sources and five-locale proof below.

```verbatim:node scripts/verbatim-evidence-proof.mjs init053-current-portal-proof
{
  "schemaVersion": "tcrn.init053-current-portal-proof.v1",
  "historicalEvidence": [
    {
      "path": "docs/reports/init-028-design/evidence/INC-140-ci-portal-train.md",
      "commit": "c9e658caad929f8866df547403ca06a4849a93c1",
      "committedAt": "2026-12-03T11:36:06Z",
      "bytes": 2848,
      "sha256": "fa06441dd28364da6b84da0127a38b6cdf94a49def3ee174287b6949f65edc0e",
      "command": "node scripts/verbatim-evidence-proof.mjs inc140-design-proof",
      "outputBytes": 493,
      "outputSha256": "001a4a6aa1cf723ab8e6011eca5e8318a1d9f96ae4b173c1cf6367d7f0c6d977"
    },
    {
      "path": "docs/reports/init-028-design/evidence/INC-153-restore-and-docs.md",
      "commit": "390eb5a1578dcd1086bde6b7c717ab1553d054b9",
      "committedAt": "2026-09-12T09:46:08+08:00",
      "bytes": 2758,
      "sha256": "e05b14591927af0df67dacf3eaabf4f7c12b4892111e8d350bc69b393aafe139",
      "command": "node scripts/verbatim-evidence-proof.mjs inc153-host-role-scan",
      "outputBytes": 560,
      "outputSha256": "89f414561a0f1d2f13e0431252f9801fc628f677efdc49e5060c3495fc004c9f"
    },
    {
      "path": "docs/reports/init-028-design/evidence/INC-155-coverage-integrity.md",
      "commit": "4058d96e83c696c7faf319b1c1d94face4219554",
      "committedAt": "2026-09-24T09:51:27+08:00",
      "bytes": 12416,
      "sha256": "438921486a1154e958a5adefdda3f80c9a80a4bdfb1ec53c637d67f55e58d97a",
      "command": "node scripts/coverage-conservation-proof.mjs",
      "outputBytes": 2048,
      "outputSha256": "6d5b7fe9a7e8b44981e84ea2e544b7ed104697faf2a631bf62a6642933e168ec"
    },
    {
      "path": "docs/reports/init-029-component-loop/evidence/STORY-252-ds-css-snapshot.md",
      "commit": "f58a238b2df55bd9c55144ea718cf807dc1dc5f1",
      "committedAt": "2026-10-14T06:51:28+08:00",
      "bytes": 5188,
      "sha256": "677ccd503004af2fb26370e2f5317082b913f10f5799667d27c26f16309a27c0",
      "command": "node scripts/ds-component-css-proof.mjs",
      "outputBytes": 1167,
      "outputSha256": "34649dc46d51fee1367a96f20515f7d186cbac0391c8250cb48019abf477cca9"
    }
  ],
  "currentSources": [
    {
      "path": "portal/index.html",
      "bytes": 822,
      "sha256": "0654af2ede13225a542d92961d65681ec699dd50c3934dce3610c020e2d536e4"
    },
    {
      "path": "portal/atelier/api.mjs",
      "bytes": 7107,
      "sha256": "51b6ed5b4b09a22154569cea44feabccb4186c80571c7045b051ed5dea932889"
    },
    {
      "path": "portal/atelier/app.mjs",
      "bytes": 42678,
      "sha256": "a2061930f50cc1e177f7e811065e460d74a53bd97189740a902c012ed65d7e0b"
    },
    {
      "path": "portal/atelier/atelier.css",
      "bytes": 26256,
      "sha256": "99d263cffbe223fce448e14123c153f3d462cf72acc3b5dd7036c15dadda2d4d"
    },
    {
      "path": "portal/atelier/copy.mjs",
      "bytes": 113427,
      "sha256": "58402a9642fac1de5962f97c56daed34bb3a1b1fe954e5f950d91af594ae752c"
    },
    {
      "path": "portal/atelier/views-memory.mjs",
      "bytes": 59373,
      "sha256": "50b163308c57a7e72dadcfcc2e0eb9ca6abf5bb313e58e204c897a1e4f863159"
    },
    {
      "path": "portal/atelier/views-system.mjs",
      "bytes": 82090,
      "sha256": "096f9d70968e84b803c9f5084650f54160f29289e335991a4be3d279abbfedc4"
    },
    {
      "path": "portal/portal.mjs",
      "bytes": 159762,
      "sha256": "ebcaf3e54c2a643e0abb82a00f97d4fe3c56fdcb507580a0a6c1bc985d21b341"
    },
    {
      "path": "portal/scripts/design-proof.mjs",
      "bytes": 3865,
      "sha256": "ed13e6c908a5f735b2f209f85b1290739bca8f1433bf6487f8ffeb8f0e54e2ed"
    },
    {
      "path": "portal/scripts/i18n-proof.mjs",
      "bytes": 1636,
      "sha256": "06226040dbe62ec658e73bf999c82041be81132f1a2aa00f1a1f5ddf2c058b10"
    },
    {
      "path": "portal/scripts/proof.mjs",
      "bytes": 790,
      "sha256": "898da358d7bbc21912b28051ebf93544fd51bdca70f06466c499b943be3d5351"
    },
    {
      "path": "portal/tests/portal.test.mjs",
      "bytes": 40776,
      "sha256": "bd1bfc09b1ff0c11abf548e20ad208d2b9eac53ba6fc1a5e1d2a13e13274e462"
    },
    {
      "path": "portal/tests/atelier-frontend.test.mjs",
      "bytes": 18897,
      "sha256": "33ecce1e0422468e91168290f99be58a9d29b6626339636b660bc770cc9da70e"
    },
    {
      "path": "portal/tests/portal-support.mjs",
      "bytes": 20723,
      "sha256": "37d8513a1a059de85da2e60f7308dc6be8ecf01c2b83ec6835afb43183e3d29c"
    },
    {
      "path": "portal/tests/portal-work.test.mjs",
      "bytes": 57888,
      "sha256": "8db82f3915be4a4cffd9073c4618e7711fcc82686486d0e8971f8b6992d38ec4"
    },
    {
      "path": "portal/tests/portal-configuration.test.mjs",
      "bytes": 73191,
      "sha256": "b2e5cb53a5dcf19913b91673f7615a2c8ef6f5607e5c4df9aa56cde413b33815"
    },
    {
      "path": "portal/tests/portal-library.test.mjs",
      "bytes": 38634,
      "sha256": "c3fb10b74dcfba40c625bef37a7a88e5c6016227db2a9a819054b98bc530ea5d"
    },
    {
      "path": "portal/tests/portal-library-catalog.test.mjs",
      "bytes": 34278,
      "sha256": "053eca906efb516bab2b3d0ad7c91a5444bcab4ab894c552920417117b958b4d"
    },
    {
      "path": "portal/tests/ui-work.test.mjs",
      "bytes": 35769,
      "sha256": "5246a816574fc346954bd38b7d55f1922fee1d85fc6be215a690d9555aad860d"
    },
    {
      "path": "portal/tests/ui-configuration.test.mjs",
      "bytes": 113919,
      "sha256": "714ddd3972b5a9dcc2364260fbf23656656f29536f386ed5ce7f167b8cbfe46e"
    },
    {
      "path": "portal/tests/ui-shell-scope.test.mjs",
      "bytes": 43773,
      "sha256": "8d9f720b62153605db93e3ef826dcf9d39922a0ef02dfb13a2b4015663b27369"
    },
    {
      "path": "tests/helpers/register-portal-libraries.mjs",
      "bytes": 2240,
      "sha256": "05d510779b40a8ebe0fc066ee580761a28726cb2ae8e88c316c6cd9351d1baaa"
    },
    {
      "path": "scripts/portal-tests.mjs",
      "bytes": 2521,
      "sha256": "f79b1d22464c5e058114fe6cdda36d1b7a4163baffa8fda25d7bdf068ca276f7"
    },
    {
      "path": "scripts/lib/test-roster.mjs",
      "bytes": 941,
      "sha256": "d907c71a875121d21d6b9cbb3bb63d9039240f0186b851588392a5d1bdfbcdc8"
    },
    {
      "path": "scripts/lib/verification-evidence.mjs",
      "bytes": 1515,
      "sha256": "91a3b99f18e1546a76697613b6a622977ee5e81b853af1a7f330030b675e76b2"
    },
    {
      "path": "portal/tests/disposable-portal-fetch.test.mjs",
      "bytes": 3592,
      "sha256": "bd33b82655afc88abe8f3ad77b219cd03d1650a8ed4979da439cccd0dd4e1e80"
    },
    {
      "path": "portal/tests/helpers/disposable-portal-fetch.mjs",
      "bytes": 790,
      "sha256": "8fb381787cc63f2286b462330f86f9aa69bb721680c9651aec01a75619c7a82b"
    },
    {
      "path": "packages/core/src/doctor.ts",
      "bytes": 52925,
      "sha256": "781470fd7feb20d6c9fae2222ce5e3f8b8dde3a2b6aa4995826e043d58721aef"
    },
    {
      "path": "tests/doctor.test.mjs",
      "bytes": 38913,
      "sha256": "918f709c767f453e12aa9e5a9473206a4438719f298adf05cbaba237f473e375"
    },
    {
      "path": "scripts/verify-portal.mjs",
      "bytes": 4083,
      "sha256": "48772da37076d98a04665f368b7314334583053dbc5ecb7d83d45817d0c165e9"
    },
    {
      "path": "scripts/lib/windows-historical-coverage.mjs",
      "bytes": 1749,
      "sha256": "c08fe4531ca65324ff8d945038f2fb4e215006cc7d63fb49d755e53c1da10b6c"
    },
    {
      "path": "scripts/verbatim-evidence-meta-proof.mjs",
      "bytes": 5439,
      "sha256": "4bf8d3bf6ea41f1d2200e95c966daec5d1a432a3113bb82ae8d3527364ba2da3"
    },
    {
      "path": "scripts/verbatim-evidence-proof.mjs",
      "bytes": 29232,
      "sha256": "065f50ba1d5b0f50f6408beed81b76805586e133c4904d5468cfeb66eb52502f"
    }
  ],
  "hostRoleScan": {
    "scan": "rg --no-line-number 'claude-code|codex|reviewer|role ===|host ===|host \\?' portal/index.html | sed 's/^ *//' | sort -u",
    "exitCode": 1,
    "matchCount": 0,
    "matches": []
  },
  "i18n": {
    "sourceCommand": "node portal/scripts/i18n-proof.mjs",
    "ok": true,
    "reasonCode": "ATELIER_COPY_VERIFIED",
    "languages": 5,
    "keys": 556
  }
}
```
