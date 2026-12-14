# Einzbern

Einzbern은 코딩 도우미가 프로젝트 기록을 이어서 활용할 수 있게 해 주는 엔진입니다. 새 세션에서도 지난번에 코드를 바꾼 이유와 결정의 근거, 아직 실행하지 않은 테스트를 찾을 수 있습니다. [Mana Orchestrate](https://github.com/tpmoonchefryan/mana-orchestrate)는 도우미에게 설치와 기록 조회, 저장 방법을 안내하는 스킬입니다. 두 프로젝트는 같은 버전으로 함께 출시됩니다.

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · **한국어** · [Français](README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## 시작하기

Node.js 24.0.0 이상과 npx가 필요합니다. 프로젝트 디렉터리에서 다음 명령을 실행하고 사용할 도우미와 설치 범위를 선택하세요. 특정 버전을 설치하거나 오프라인에서 진행하려면 [Mana Orchestrate 설치 안내](https://github.com/tpmoonchefryan/mana-orchestrate)를 참고하세요.

**POSIX / PowerShell**

```sh
npx skills add tpmoonchefryan/mana-orchestrate
```

프로젝트 루트로 돌아와 도우미에게 Mana Orchestrate를 불러오도록 한 다음 이렇게 요청하세요.

> 스킬과 같은 버전의 Einzbern을 설치해 줘. 먼저 프로젝트 라이브러리를 어디에 저장하고 어떤 파일과 호스트 설정을 바꿀지 알려 줘. 내가 확인할 때까지 기다려 줘.

엔진을 내려받기 전에 버전과 출처를 확인하세요. 같은 버전의 오프라인 압축 파일이 있다면 설치 마법사에 전달해도 됩니다. 새 프로젝트라면 라이브러리를 만들고, 다른 컴퓨터에서 작업을 이어 간다면 기존 라이브러리를 복원하세요. 이미 설치했다면 현재 버전과 상태를 먼저 확인한 뒤 업데이트 여부를 결정하세요. 기록이 보이지 않을 때는 새 라이브러리를 만들기 전에 연결된 위치부터 확인하세요.

## 설치 확인하기

프로젝트 루트에서 사용 중인 셸에 맞는 명령을 실행하세요. 첫 번째 Node 명령은 실행기를 확인하고 두 번째 명령은 프로젝트를 읽기 전용으로 진단합니다.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine/einzbern.mjs"
node $launcher engine-list
node $launcher doctor --project .
```

- **엔진** — `current.version`이 원하는 버전인지, `engine-version` 검사를 통과했는지 확인하세요. 실행기가 시작되지 않으면 `EINZBERN_HOME`과 Node.js 버전을 확인하세요.
- **호스트** — `doctor`의 `ok` 값과 스킬 사본, 관리 대상 섹션, 해당 호스트의 훅 검사 결과를 살펴보세요. 설정을 마쳤다면 새 세션에서 아래의 읽기 전용 질문으로 도우미가 원하는 라이브러리에서 원문을 가져오는지 확인하세요.

Claude Code와 Codex는 각각 별도의 훅 설정을 사용합니다. Codex의 기본 작업 할당 기능을 확인하려면 `doctor`에 `--codex-admission codex-admission.json`을 추가하세요. 해당 App Server가 최근 5분 이내에 생성한 관측 파일을 사용해 `hooks-present.detail.codexGuard.ready=true`인지 확인하세요. 유효한 관측 자료가 없으면 작업을 할당할 준비가 됐는지 판단할 수 없습니다.

DeepSeek Harness는 플러그인을 통해 훅을 실행합니다. Dot에는 네이티브 훅을 설치하지 않습니다. Kiro, Antigravity, Devin, OpenCode는 연동 절차와 지원 기능이 다르므로 스킬의 호스트별 안내에 따라 확인하세요.

## 다음 세션에 결정 사항 전달하기

주문 내역 내보내기 기능을 관리한다고 가정해 보겠습니다. 사용자의 스프레드시트 수식이 특정 열을 참조하므로 열 순서를 바꾸면 계산 결과가 달라집니다. 호환성 요건과 검증 방법을 함께 기록해 두세요.

> CSV의 기존 열 순서를 유지하고 새 열은 끝에만 추가하기로 한 결정과 그 이유를 회의록에 남겨 줘. 기존 내보내기 티켓에 이 결정을 연결하고 예전 시트로 검증하는 항목을 인수 조건에 추가해 줘. 기록 ID도 알려 줘.

다음 날 새 세션을 열고 질문만으로 같은 기록을 찾을 수 있는지 확인해 보세요.

> 조회만 해 줘. 내보내는 열 순서를 바꿔도 될까? 결정 원문과 ID를 보여 주고 이후에 변경된 사항이 있는지 확인한 다음 티켓에 어떤 검증 자료가 더 필요한지 알려 줘.

검색 결과에 나온 ID로 원문과 적용 범위, 후속 결정을 확인하세요. 찾을 수 없다면 현재 디렉터리에 연결된 라이브러리를 확인하고 ‘CSV’나 ‘예전 시트’로 다시 검색하세요. 추측을 프로젝트 규칙으로 기록하는 일을 피할 수 있습니다.

> 새로 내보낸 파일을 예전 시트에서 열어 수식 결과를 확인해 줘. 실제 결과와 재현 절차를 티켓에 기록하고 상태를 다시 읽어 줘. 실행하지 않은 검사는 따로 정리해 줘.

티켓을 다시 읽어 상태가 `done`인지 확인하고 실제 결과를 처음 정한 조건과 비교하세요. 예전 시트가 없다면 검증용 샘플이 없다고 기록하고 해당 검사는 미완료로 남겨 두세요.

## 기록 관리와 공유

`.ether/` 라이브러리는 티켓, 회의록, 지식 카드, 설정을 저장합니다. 프로젝트 안과 밖 어디에나 둘 수 있으며 프로젝트와 라이브러리의 연결 정보는 기기에 등록됩니다. Atelier에서 기록을 조회하고 적용할 프로젝트 원칙을 선택하세요. 변경 전에는 `AGENTS.md`의 관리 대상 섹션을 살펴보고 직접 수정한 부분이 있다면 차이를 확인하세요.

엔진에는 원격 측정 클라이언트가 없습니다. 도우미가 읽은 내용은 모델의 컨텍스트에 포함될 수 있으며 처리 방식은 호스트에 따라 다릅니다. 비밀 키나 고객 원본 데이터를 기록하지 마세요. 공유 전에는 라이브러리 전체를 누가 읽을 수 있는지 확인하세요. 쓰기 대기열은 한 기기 안에서만 작동합니다. 여러 기기에서는 번갈아 기록하고 동기화가 끝난 뒤에 작업을 넘기세요.

잠시 중지하려면 도우미에게 먼저 `user-switch --action status`로 상태를 확인해 달라고 하세요. `disable`은 이 기기에서 현재 계정의 모든 프로젝트에 적용됩니다. 기록은 유지되며 `enable`로 다시 시작할 수 있습니다.

## 더 알아보기

[설치](/docs/wiki/Install-Wizard.md) · [명령어](/docs/wiki/CLI-Reference.md) · [동기화](/docs/wiki/Multi-Device-and-Cloud.md) · [지원](/SUPPORT.md) · [기여](/CONTRIBUTING.md) · [보안](/SECURITY.md) · [개인정보](/PRIVACY.md)
