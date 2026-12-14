# ![Mana Orchestrate](mana-orchestrate.svg)

<div align="center">

**어제 남긴 작업을 다음 어시스턴트가 이어 갈 수 있게 합니다.**

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · **한국어** · [Français](README.fr.md)

[요청 예시](#요청-예시) · [인수인계](#인수인계-해-보기) · [설치](#설치) · [연결 확인](#연결-확인) · [이름의 유래](#이름의-유래)

</div>

Mana Orchestrate는 코딩 어시스턴트가 [Einzbern](https://github.com/tpmoonchefryan/einzbern)을 사용하도록 돕는 스킬입니다. 언제 프로젝트 기록을 조회하고 어디서 결정 원문을 찾으며 어떤 티켓에 테스트 결과를 남길지 안내합니다. 다른 어시스턴트도 같은 로컬 라이브러리에 연결해 이어 갈 수 있습니다. [직접 규칙과 변수를 설정하거나 사용을 일시 중지할 수 있습니다](#직접-관리할-수-있는-항목).

## 요청 예시

[설치](#설치) 후 프로젝트에 연결했다면 무엇을 찾아 어디에 기록할지 말하세요. 도구를 지정하려면 **“Mana Orchestrate를 불러오고 Einzbern으로 처리해 줘.”** 라고 시작하세요.

**방금 논의한 내용을 티켓으로 남기기**

> 방금 합의한 내용을 프로젝트 회의록에 남겨 줘. 관련 티켓이 있으면 보완하고 없으면 새로 만들어 줘. 라이브러리에서 번호, 상태, 인수 조건을 다시 읽어 줘. 아직 작업은 시작하지 마.

5.10.0의 격리된 라이브러리에서 이 작업을 검증했습니다. 생성한 티켓 `ORDER-INIT-01`은 회의록 `ORDER-MIN-01`과 연결됐고 조회한 상태는 `planned`였습니다. **“티켓은 열렸고 작업은 아직 시작하지 않았습니다.”** 라고 답할 수 있습니다.

| Einzbern | 이렇게 말해 보세요 |
| --- | --- |
| **확인** | 주문 내보내기의 최신 결정을 찾아 원문과 번호를 인용해 줘. 파일과 티켓은 변경하지 마. |
| **인수인계** | 프로젝트의 열린 티켓을 종료 가능, 검증 필요, 내 결정 대기로 나눠서 보여 줘. |
| **회고** | 방금 확인한 누락 원인과 재현 절차를 지식 카드에 적어 줘. 비슷한 카드가 있으면 먼저 보여 줘. |
| **변수** | `orders.legacy_sheet` 값과 출처를 알려 줘. 설정돼 있지 않으면 경로를 추측하지 말고 그대로 알려 줘. |

## 직접 관리할 수 있는 항목

**매번 어떤 작업을 맡기고 싶으신가요?** 결정과 진행 상황을 자동으로 기록하는 것 외에도 `AGENTS.md`에 검증 규칙을 직접 적을 수 있습니다.

> 주문 내보내기를 변경할 때마다 프로젝트 변수 `orders.legacy_sheet`를 읽고 해당 시트에서 금액 합계를 검증해 티켓에 기록한다.

Einzbern은 `einzbern:section`과 `einzbern:section-end` 사이만 관리합니다. **표시 밖은 자유롭게 편집하세요.** 안쪽을 직접 고쳐도 다음 업데이트 때 변경 사항을 보존하고 해당 부분을 검토 대기로 표시합니다.

팀이 라이브러리에서 이미 공유하는 규칙은 어시스턴트에게 엔진을 통해 수정해 달라고 할 수 있습니다.

> ‘기존 시트 검증’ 규칙에 ‘검산 결과를 티켓에 기록한다’를 추가한 전문과 영향을 받는 프로젝트를 보여 줘. 내가 승인하면 회의록에 남겨 줘. 그 결정을 인용해 Einzbern으로 규칙을 수정하고 `AGENTS.md` 변경 내역을 보여 줘.

**매번 다시 알려 주는 값은 무엇인가요?** 샘플 경로, 테스트 명령, 문서 폴더를 프로젝트의 사용자 정의 변수에 저장하면 새 대화에서도 이름으로 조회할 수 있습니다. 시트를 옮겨도 `orders.legacy_sheet`만 바꾸면 규칙은 그대로 쓸 수 있습니다.

<details>
<summary>테스트 샘플 경로를 사용자 정의 변수로 저장하기</summary>

예시 경로를 프로젝트에 실제로 있는 파일 경로로 바꿔서 요청하세요.

> 이 프로젝트의 문자열 변수 `orders.legacy_sheet`를 `tests/fixtures/orders-v1.xlsx`로 설정하는 것을 승인해. 다른 값이 이미 있으면 덮어쓰지 말고 알려 줘. 이 결정을 회의록에 남기고 설정할 때 인용한 뒤 변수 이름, 값, 출처를 다시 읽어 줘.

어시스턴트가 설정을 쓰려면 프로젝트 책임자가 해당 변수에 내린 유효한 결정을 인용해야 합니다. Atelier에서 직접 설정해도 됩니다. 새 대화에서는 `variable-list`로 값과 출처를 확인하고 파일을 검사하도록 요청하세요. 경로를 저장해도 파일 복사본이나 환경 변수가 생기지 않습니다.

</details>

**잠시 끄고 싶으신가요?** 이 기기에서 현재 사용자의 모든 프로젝트에 하나의 스위치가 적용됩니다. 삭제할 필요 없이 기록을 보존합니다.

> `user-switch`로 이 기기의 내 계정 전체에서 Einzbern과 Mana Orchestrate를 일시 중지해 줘. `AGENTS.md`와 기록은 보존하고 스위치 상태를 다시 읽어 줘.

일시 중지 중에는 Einzbern의 자동 알림과 프로젝트 기록 읽기·쓰기가 멈춥니다. 어시스턴트는 계속 작업하고 클라이언트가 `AGENTS.md`를 읽을 수도 있습니다. “이 기기에서 Einzbern과 Mana Orchestrate를 다시 켜고 파일은 바꾸지 말고 상태만 확인해 줘.”라고 요청하거나 [터미널](#연결-확인)에서 재개하세요.

## 인수인계 해 보기

**어제 어시스턴트가 “수정했습니다”라고 했습니다. 오늘 새 대화에서 티켓이 실제로 닫혔는지 확인하고 싶습니다.**

주문 내보내기에 고객 ID를 추가하고 내보내기 테스트도 통과했습니다. 재무팀의 기존 시트는 열 위치로 금액을 읽으므로 새 열 때문에 합계가 틀어지지 않았는지 확인해야 합니다.

![같은 티켓의 세 단계. 내보내기 통과 후 기존 시트 검증 대기, 합계 확인과 종료 조건 충족, 승인 후 실제로 닫고 done 재확인.](handoff.ko.svg)

연결된 프로젝트에서 본인의 티켓에 맞춰 다음 세 문장을 써 보세요.

**① 이전 결정 확인하기**

> 조회만 해 줘. 주문 내보내기에 고객 ID를 추가한 티켓을 찾아 줘. 기존 시트에서 금액을 B열에 둬야 하는 이유가 뭐야? 유효한 결정을 인용하고 아직 결과가 없는 인수 항목을 나열해 줘.

**② 남은 검증 실행하기**

> `orders.legacy_sheet`로 기존 시트를 찾아 복사본에 120위안과 80위안짜리 예시 주문을 넣어 줘. 합계가 200위안인지 확인하고 원래 티켓에 경로, 절차, 실측값을 적어 줘. 파일이 없으면 검증 대기로 남겨 줘.

**③ 새 대화에서 인수인계 확인하기**

> 주문 내보내기 티켓은 지금 어떤 상태야? 번호와 마지막 테스트 결과, 남은 일을 읽어 줘. 상태는 변경하지 마.

두 대화의 티켓 번호를 비교하세요. `closureReady` 는 종료 조건 충족 여부를 나타냅니다. 승인을 받아 티켓을 닫고 다시 조회한 상태가 `done` 일 때만 “종료했습니다”라고 답할 수 있습니다.

## 설치

Git, Node.js 24 이상, npx가 필요합니다. 프로젝트 폴더에서 다음 명령을 실행하고 어시스턴트와 설치 범위를 선택하세요.

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

<details>
<summary>v{{version}} 고정 설치 또는 로컬 엔진 패키지 사용</summary>

위 명령은 기본 브랜치를 따릅니다. 버전을 고정하려면 프로젝트 밖의 빈 폴더에서 아래 명령을 실행하고 전역 설치를 선택하세요. 특정 프로젝트에만 설치하려면 그 프로젝트에서 두 번째 명령을 실행하고 경로를 실제 복제 위치로 바꾸세요.

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

같은 버전의 Einzbern 배포본이 있다면 마법사에 로컬 압축 파일과 해당 `.sha256` 파일을 전달하세요. 스킬 업데이트 후에도 엔진 버전을 확인해야 합니다.

</details>

새 대화에서 어시스턴트가 스킬을 읽었는지 확인하세요.

> `mana-orchestrate`를 불러와서 어떤 설치 안내서를 찾았는지 알려 줘. 아직 다운로드하거나 파일을 쓰지 마.

`references/install.md`를 찾았다면 프로젝트 루트로 돌아가 설치 계획을 요청하세요.

> Mana Orchestrate를 불러오고 같은 버전의 Einzbern을 설치해 줘. 먼저 버전, 다운로드 출처, 라이브러리 위치, 변경할 파일과 클라이언트 설정을 알려 주고 내 승인을 기다려 줘.

기록이 있는 프로젝트는 먼저 이 기기에 등록된 라이브러리를 확인하세요. 컴퓨터를 바꿀 때는 [기존 라이브러리 복원](/skill/mana-orchestrate/references/restore.md)을 선택합니다. 기록이 안 보이면 빈 라이브러리를 새로 만들기 전에 연결 대상을 확인하세요.

## 연결 확인

| 증상 | 확인할 항목 |
| --- | --- |
| 스킬을 찾지 못함 | 설치 범위와 클라이언트가 실제로 읽는 스킬 폴더를 확인하세요. |
| 스킬을 읽었지만 엔진이 시작되지 않음 | Node.js, `EINZBERN_HOME`, 실행기 경로를 확인하세요. |
| 어제 티켓이 보이지 않음 | 번호로 직접 검색하고 프로젝트가 연결된 라이브러리를 확인하세요. |
| 직접 조회는 되지만 새 대화에 알림이 없음 | 훅 또는 플러그인 작동 여부를 확인하세요. 자동 알림과 사이드바에는 클라이언트 지원이 필요합니다. |

Claude Code와 Codex는 훅을 따로 설정하고 DeepSeek Harness는 플러그인으로 연결합니다. Kiro의 CLI와 IDE는 별도로 확인하세요. Antigravity, Devin, OpenCode, Dot은 지원 기능이 다르므로 각각의 안내를 참조하세요.

<details>
<summary>연결 확인, 일시 중지 및 재개 · POSIX / PowerShell</summary>

등록된 프로젝트 루트에서 셸에 맞는 명령을 선택합니다. 기기별 사용자 지정 폴더를 쓰면 먼저 `EINZBERN_HOME`을 설정하세요.

`user-switch --action status` 는 상태만 조회합니다. `status`를 일시 중지할 때는 `disable`로, 재개할 때는 `enable`로 바꾸세요. `status`로 다시 확인해 `enabled`가 `false`면 일시 중지, `true`면 활성 상태입니다.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" commands
node "$EINZBERN_LAUNCHER" user-switch --action status
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine\einzbern.mjs"
node $launcher engine-list
node $launcher commands
node $launcher user-switch --action status
node $launcher doctor --project .
```

처음 두 Node 명령은 각각 `ENGINE_LIST_READY`와 `CLI_CATALOG_READY`를 반환해야 합니다. 버전을 고정했다면 `current.version`이 `{{version}}` 인지 확인하세요. `doctor` 는 로컬 등록, 스킬 사본, 연결 설정을 점검합니다. 실패하면 검사 이름과 사유 코드를 어시스턴트에게 전달하세요.

Codex 네이티브 위임은 현재 클라이언트의 실제 허용 기록이 있을 때만 `doctor`에 `--codex-admission`을 전달해 검증하세요. 기록이 없으면 위임 가능 여부는 미확인 상태입니다.

</details>

어시스턴트가 읽은 내용은 모델의 문맥에 포함될 수 있습니다. 기록 전에 비밀 정보와 고객 원본 데이터를 제거하고 진단 결과를 공유할 때 개인 경로를 가리세요.

## 이름의 유래

성배는 소원을 들어줍니다. 그런데 어제 덧붙인 “기존 시트는 망가뜨리지 마”라는 말은 오늘의 새 어시스턴트에게 누가 알려 줄까요?

프로젝트의 기억을 마력 **Mana** 에 비유했습니다. 작업 전에는 라이브러리에서 그 약속을 가져오고, 검증 후에는 기존 시트에서 확인한 합계 200위안을 티켓에 돌려보냅니다. 마력이 언제 어디로 흐를지 조율하는 일이 **Orchestrate** 입니다.

---

**가끔 버그를 수정한다면 잘 관리한 Markdown 파일로 충분할 수 있습니다.** 한 저장소의 12문제로 96회 실험했습니다. Markdown 확인을 요청한 그룹과 Einzbern + Mana Orchestrate 5.10.0은 모두 첫 패치로 24회 모두 통과했습니다. 후자는 평균 2,434토큰과 1.4초를 더 사용했습니다. [네 그룹의 결과와 실험 범위](https://github.com/tpmoonchefryan/einzbern)

[설치](/skill/mana-orchestrate/references/install.md) · [업데이트](/skill/mana-orchestrate/references/update.md) · [진단](/skill/mana-orchestrate/references/doctor.md) · [제거](/skill/mana-orchestrate/references/uninstall.md) · [Apache-2.0](/LICENSE)
