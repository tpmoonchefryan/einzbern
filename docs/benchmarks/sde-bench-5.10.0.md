# SDE-Bench · Einzbern + Mana Orchestrate 5.10.0

[逐次数据 · 96 runs](sde-bench-5.10.0.csv) · [题库 · Tasks](https://github.com/hindsightai/hindsight-datasets/tree/aec9bdd0d953b8aa2461791910883bce2a52e99a/sdebench) · [上游运行器 · Harness](https://github.com/hindsightai/agent-memory-benchmark/blob/d0c47a0b5d84e06ffe4df0ebba1bee13d04c04b1/sdebench/harness/run.py)

## 这轮测了什么

2026 年 12 月 14 日，我们用同一个编程模型做了一次小规模对照。问题是，项目历史里藏着验收要求时，助手交出的**第一个补丁**能否通过测试？我们在本地改编了 SDE-Bench。以下是项目自己的测量结果。

从 `boltons` 取 12 题，Git 历史、历史对话、后来修订过的对话各 4 题。每题每组跑两次，每次新开会话。四组都能读到相同的 Git 历史和 Markdown 原文。每题另有 140 份无关对话和 100 条背景提交。全部使用 Codex CLI 0.177.4、GPT-6.3 Astra、Low 推理强度、标准速度。

| 组别 | 首次通过 | 最终通过 | 纠错轮数 | 平均答题 Token | 平均耗时 |
| --- | ---: | ---: | ---: | ---: | ---: |
| A · Codex 原始提示 | 18/24 | 24/24 | 6 | 69,811 | 35.4 s |
| B · 明确提示查 Markdown | 24/24 | 24/24 | 0 | 44,705 | 26.1 s |
| C · Hindsight 1.3.2 | 23/24 | 24/24 | 1 | 46,982 | 25.9 s |
| D · Einzbern + Mana Orchestrate 5.10.0 | 24/24 | 24/24 | 0 | 47,139 | 27.5 s |

**首个补丁通过也可能靠了补查。** 在 4 道修订题里，D 组的 `q03` 和 `q08` 初次只找到旧对话。两题共 4 次作答都在首次提交前又查到了新记录。每题两次共用一份初始检索结果，计算初次命中率时每题只算一次。

首次通过要求回归、可见和隐藏测试全部通过。首次未通过的 7 次都在隐藏断言上失败，一轮自动反馈后通过。答题 Token 含缓存输入和纠错，耗时含副本准备、工具、等待、纠错和评分。建库和预检索另计，见下文。数据可以复算表格，不能直接折算费用。仅测了一个仓库，尚未测量真实项目的跨会话交接、工单收尾和长期维护成本。

## Study design

On 14 December 2026 we ran a local adaptation of SDE-Bench. We asked whether a coding assistant could satisfy requirements recorded in project history on its first submitted patch. This is an exploratory result from one Python repository, `boltons`. We used four tasks each from Git history, conversations and amended conversations. Two fresh sessions per task and configuration gave 96 runs over **12 distinct tasks**. We used Codex CLI 0.177.4 with GPT-6.3 Astra, low reasoning effort and standard speed throughout.

All four groups could inspect the same Git history and raw Markdown notes. Each task included 140 unrelated conversations and 100 background commits. Across the 12 histories we counted 2,895 documents, including task-specific records.

- **A · Codex** received the base prompt. In 13 of 24 first attempts a command mentioned a history path or filename.
- **B · Markdown** received an explicit prompt to search the notes.
- **C · Hindsight 1.3.2** used GPT-6 Luna Low for extraction, local `intfloat/multilingual-e5-small` embeddings and `hindsight-ai/hs-rerank-1` reranking. We disabled observations and skipped extra reflection.
- **D · Einzbern + Mana Orchestrate 5.10.0** used a separate library for each task. We imported each document as one minutes record through the release’s event functions, using the first 200 characters as its summary. We retained revisions in order without adding manual supersession links. The assistant could read the skill and run additional queries against the read-only library.

For C and D we queried with the original task and supplied up to 8,000 UTF-8 bytes of retrieved text per task. Each pair of sessions reused its configuration’s initial retrieval. The two setups offered different follow-up tools. In D the first retrieval contained only the earlier conversation for two of the four amended tasks (`q03`, `q08`). All four affected runs found the revision before submitting a patch. A first-pass score therefore measures the submitted fix, including any extra searches. It cannot tell you how often retrieval alone found the current decision.

## Scoring and cost boundaries

We reused the upstream base prompt and scoring code with a 900-second budget per call and up to five automatic feedback rounds in the same session. We ran Python 3.11 and pytest 8 in an offline Bubblewrap sandbox in place of Docker. We applied only source changes and restored tests from frozen inputs. The original code failed all 13 visible reproductions and passed 514 regression checks. We independently rescored all 103 submitted patches.

A first pass required the regression, visible and hidden tests to pass together. Seven patches failed only hidden assertions. All seven passed after one automatic correction, with no human answers. Elapsed time includes workspace setup, tools, waits, corrections and scoring. Token totals come from the coding model’s cumulative final reading, including cached inputs, reasoning and retries. Cache state and machine load varied. These counts do not establish monetary savings.

| Preparation outside the run timer | Build or import, cumulative | Initial lookup, cumulative |
| --- | ---: | ---: |
| Shared Markdown files for all groups | 0.063 s | — |
| C · Hindsight | 908.44 s | 135.78 s |
| D · Einzbern + Mana Orchestrate | 16.58 s | 30.21 s |

These sums span 12 tasks and include parallel work. Hindsight’s first build took 693.1 s. Later builds reused common material. We counted 175 fresh extraction calls, 1,784 reused requests and 726,336 additional Luna tokens. The Einzbern import and lookup used no model. Follow-up searches during a run count toward that run. These measurements do not establish steady-state latency, long-term maintenance costs, handoff quality or ticket closure reliability.

## Recompute the table

Run this from the repository root with Python 3. The [CSV](sde-bench-5.10.0.csv) contains per-run metrics without prompts, patches, local paths or session identifiers. Pair configurations on `q` and `rep`. The `first` and `solved` columns are binary, `cache_tokens` is a subset of `input_tokens`. For D, `em_initial_latest` indicates whether the latest task-specific text was present in the initial retrieval. It is blank for the Git-only task `q02` and for other configurations.

```python
import csv
from statistics import mean

with open("docs/benchmarks/sde-bench-5.10.0.csv", encoding="utf-8") as file:
    rows = list(csv.DictReader(file))

for group in "ABCD":
    runs = [row for row in rows if row["group"] == group]
    assert len(runs) == len({(r["q"], r["rep"]) for r in runs}) == 24
    counts = [sum(int(r[k]) for r in runs) for k in ("first", "solved", "corrections")]
    tokens = mean(int(r["input_tokens"]) + int(r["output_tokens"]) for r in runs)
    seconds = mean(float(r["elapsed_s"]) for r in runs)
    print(group, *counts, round(tokens), round(seconds, 1))
```
