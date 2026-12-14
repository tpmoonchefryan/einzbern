# Mana Orchestrate

새 세션에서 어제 살펴본 버그를 다시 다룰 때 코딩 도우미에게 지난번에 어떤 테스트가 실패했는지 물어보세요. Mana Orchestrate는 도우미가 설치를 진행하고 기록을 조회하고 결과를 남기도록 안내하는 스킬입니다. 로컬에서 실행되는 [Einzbern](https://github.com/tpmoonchefryan/einzbern) 엔진은 프로젝트의 작업 항목과 결정 사항, 지식 카드를 관리합니다.

[简体中文](../README.md) · [English](README.en.md) · [日本語](README.ja.md) · **한국어** · [Français](README.fr.md)

![release](https://img.shields.io/badge/release-{{version}}-blue?style=flat-square)

## 스킬 불러오기

Git, Node.js 24.0.0 이상, npx가 필요합니다.

현재 버전은 프로젝트에서 `npx skills add tpmoonchefryan/mana-orchestrate`를 실행하고 도우미와 설치 범위를 선택하세요. 이 릴리스로 고정하려면 프로젝트 밖의 빈 디렉터리에서 다음 명령을 실행하고 전역 설치를 선택하세요. 한 프로젝트에만 설치하려면 그 프로젝트에서 두 번째 명령을 실행하고 복제한 디렉터리 경로를 지정하세요.

```sh
git clone --branch v{{version}} --depth 1 https://github.com/tpmoonchefryan/mana-orchestrate
npx skills add ./mana-orchestrate
```

호스트에서 새 세션을 열고 다음과 같이 요청하세요.

> `mana-orchestrate`를 불러와서 어떤 설치 안내서를 찾았는지 알려 줘. 아직 다운로드하거나 파일을 수정하지 마.

도우미가 `references/install.md`를 찾으면 됩니다. 찾지 못하면 프로젝트에 설치했는지 전역으로 설치했는지 살펴보고 호스트가 검색하는 경로를 확인합니다.

## 이 프로젝트에서 Einzbern 설정하기

> 이 프로젝트에 Einzbern {{version}}을 설치해 줘. 라이브러리 위치와 연결할 호스트, 변경할 파일을 먼저 보여 주고 내 확인을 기다려 줘.

설치 마법사가 아직 정하지 않은 항목을 모아서 질문합니다. 엔진을 다운로드하려면 허가가 필요합니다. 로컬 배포 압축 파일과 함께 제공된 `.sha256` 파일을 사용해도 됩니다. 적용 전에 프로젝트 루트와 공유 라이브러리 `Ether`의 위치, 호스트 설정을 확인하세요. 특히 다른 프로젝트에도 영향을 주는 전역 설정을 살펴보세요.

**이미 사용 중이라면** 현재 버전과 업데이트 계획을 요청하세요. 스킬을 업데이트한 뒤에도 엔진 버전을 확인합니다. 다른 기기에서 기존 라이브러리를 쓰려면 복원을 선택하세요. 연동 설정에만 문제가 있으면 복구를 시도하고, 업데이트 후 문제가 생기면 이전 엔진 버전으로 되돌려 달라고 요청할 수 있습니다.

## 설치 결과 확인하기

등록한 프로젝트 루트에서 사용 중인 셸에 맞는 명령 묶음을 실행합니다. 설치 위치를 변경했다면 먼저 `EINZBERN_HOME`을 실제 기기 디렉터리로 설정합니다.

**POSIX**

```sh
EINZBERN_LAUNCHER="${EINZBERN_HOME:-$HOME/.einzbern}/engine/einzbern.mjs"
node "$EINZBERN_LAUNCHER" engine-list
node "$EINZBERN_LAUNCHER" commands
node "$EINZBERN_LAUNCHER" doctor --project .
```

**PowerShell**

```powershell
$einzbernHome = if ($env:EINZBERN_HOME) { $env:EINZBERN_HOME } else { Join-Path $HOME ".einzbern" }
$launcher = Join-Path $einzbernHome "engine\einzbern.mjs"
node $launcher engine-list
node $launcher commands
node $launcher doctor --project .
```

1. **엔진**. 처음 두 Node 명령이 차례로 `ENGINE_LIST_READY`와 `CLI_CATALOG_READY`를 반환하고 `current.version`이 `{{version}}`인지 확인합니다. 시작하지 못하면 Node.js 버전과 실행 파일 경로를 확인합니다.
2. **프로젝트**. `doctor`는 로컬 등록 정보와 스킬 사본, 연동 설정을 검사합니다. 실패한 검사 이름과 사유 코드를 도우미에게 알려 주고 복구 계획을 요청하세요.
3. **호스트**. 새 세션에서 호스트별 진단 안내에 따라 훅이 실제로 실행됐는지 확인해 달라고 요청합니다. Claude Code, Codex, Kiro, Antigravity, DeepSeek Harness는 연동 방식이 다릅니다. Kiro CLI와 IDE는 각각 확인합니다. Codex에서는 현재 클라이언트에서 실제로 관찰한 허가 판정 기록이 있을 때만 `--codex-admission`으로 `doctor`에 전달합니다. 기록이 없으면 에이전트에 작업을 맡길 권한은 아직 확인되지 않은 상태입니다.

## 실패한 테스트부터 이어서 작업하기

> 빈 표 내보내기에 실패한 이슈를 찾아 줘. 지난번에 뭘 시도했어? 아직 실패하는 테스트와 근거가 된 기록을 보여 줘.

> 그 케이스만 다시 실행해 줘. 명령과 결과, 아직 확인하지 못한 항목을 원래 이슈에 추가하고 저장된 내용을 다시 읽어서 보여 줘.

다른 세션에서 같은 프로젝트와 이슈를 지정하고 다음에 할 일을 물어보세요. 기록을 남기기 전에 토큰과 고객 데이터를 제거하고 진단 결과를 공유할 때는 개인 경로도 가리세요.

[설치](/skill/mana-orchestrate/references/install.md) · [업데이트](/skill/mana-orchestrate/references/update.md) · [진단](/skill/mana-orchestrate/references/doctor.md) · [제거](/skill/mana-orchestrate/references/uninstall.md)
