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
      "bytes": 856,
      "sha256": "5ff7884c44fa69fb21a9756ea74c33e80bdbe912091c167a02cc591864c2a658"
    },
    {
      "path": "portal/atelier/api.mjs",
      "bytes": 7107,
      "sha256": "51b6ed5b4b09a22154569cea44feabccb4186c80571c7045b051ed5dea932889"
    },
    {
      "path": "portal/atelier/app.mjs",
      "bytes": 45422,
      "sha256": "7052afbe61c3bdc9fa01789a894900db5cc99e5df3caefda47bd400537c006f3"
    },
    {
      "path": "portal/atelier/atelier.css",
      "bytes": 26256,
      "sha256": "99d263cffbe223fce448e14123c153f3d462cf72acc3b5dd7036c15dadda2d4d"
    },
    {
      "path": "portal/atelier/copy.mjs",
      "bytes": 118202,
      "sha256": "11f8a8a4b286a9911c988c2922e833bac5a9570bf2235747a688b3f1a226e8c4"
    },
    {
      "path": "portal/atelier/views-memory.mjs",
      "bytes": 66656,
      "sha256": "603cc59f782cb8346845f2c8f8fbac4abb5363716a35c9b0cb8a1837ab6df137"
    },
    {
      "path": "portal/atelier/views-system.mjs",
      "bytes": 82161,
      "sha256": "126754ed543e0385f5c72681d40b16e102bd6ea87bfb23e0479777a60cb34cb3"
    },
    {
      "path": "portal/portal.mjs",
      "bytes": 165309,
      "sha256": "4117d8bd90bab0bbf528404f2474e28a2b8836d232fa60ee5032a9d439d3c8f5"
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
      "bytes": 40875,
      "sha256": "8d8da101774011e2f18ab0cdb48c23afdd0636a713b8c26725983edf24d7f389"
    },
    {
      "path": "portal/tests/atelier-frontend.test.mjs",
      "bytes": 20929,
      "sha256": "34584c9daf29c89c148e58b126cb1ce72277741f766661e41f2682f778badb27"
    },
    {
      "path": "portal/tests/portal-support.mjs",
      "bytes": 22538,
      "sha256": "adb6bd1f0cd9012066d1a1456107581d2737961978f6be7a14b81a5056a8a855"
    },
    {
      "path": "portal/tests/portal-work.test.mjs",
      "bytes": 58255,
      "sha256": "a8dd41436b8458f6f31a3c35e698317977539cea546cc610d8de95717d67b9ae"
    },
    {
      "path": "portal/tests/portal-configuration.test.mjs",
      "bytes": 74381,
      "sha256": "ce1700226ddb023901f5c4ee3a9ab49625b266bb262a7aa9cd43f0caad28d1ef"
    },
    {
      "path": "portal/tests/portal-library.test.mjs",
      "bytes": 38669,
      "sha256": "f1b2da166bd3b129e18800b61f9b2a17d7a80894c131ab4d3f3adce465487251"
    },
    {
      "path": "portal/tests/portal-library-catalog.test.mjs",
      "bytes": 38220,
      "sha256": "e42599f87564c7c84e3c89abac1c909437ceecf7907f743e427e5f88547676a3"
    },
    {
      "path": "portal/tests/ui-work.test.mjs",
      "bytes": 40323,
      "sha256": "c43a832006c8fc3737739a3164f6966d0d33781b04d56b8589812c7dd0e3e7e6"
    },
    {
      "path": "portal/tests/ui-configuration.test.mjs",
      "bytes": 114167,
      "sha256": "925551e7857812ebe4f0a7c29733016405f4fc11de527a080752fefef840d503"
    },
    {
      "path": "portal/tests/ui-shell-scope.test.mjs",
      "bytes": 46747,
      "sha256": "f1d78ef9621b2afd8069879c1613a5204def67928eb11a6fbd0e6f9c4f5a12be"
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
      "bytes": 41044,
      "sha256": "1437704405a14506d0323b4e34f873a4f7eeffecc4ade30569c1019550f3756d"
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
    "keys": 575
  }
}
```
