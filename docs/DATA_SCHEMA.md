# 数据契约与示例 · schemaVersion 1

## 1. 临时任务

TaskDraft 仅用于当前页面。text 去首尾空白后长度 1–2000 字符；taskType 为 writing/data/code，未确认可为空；还包括 requiredTags、preferredTags、zeroExtraOnly。标签去重，同标签同时出现时必需优先。标签字典为 table（表格）、chart（图表）、file-input（文件输入）、repo-edit（项目文件编辑）。

## 2. 持久化实体

顶层为 schemaVersion、algorithmVersion、dataset、preferences、profiles、runs。dataset 为 demo 或 personal，整包实体继承来源。demo 为合成只读；personal 为用户自报数据。

| 字段组 | 类型、语义与约束 |
| --- | --- |
| preferences | weights 为 quality、fit、speed、cost、rework 五个 0–100 整数，至少一项正数；zeroExtraOnly 为布尔值 |
| profile | id、tool、version、channel、accessPlan 标识具体工具配置；available 和 capabilities 值为 yes/no/unknown，缺失能力字段视为 unknown；extraFee 为 zero/positive/unknown；evidence 为核对说明，checkedAt 为核对日期 |
| run | id、profileId、caseId（脱敏材料编号）、rubricId、createdAt；outcome 为 accepted/abandoned；checks、genMin、reworkMin、extraCny 均为必填字段 |
| checks | 按清单顺序填写四项初稿布尔值，未出初稿即放弃时填 null |
| genMin | 首次提交至取得初稿的分钟数，有限非负数；未出初稿即放弃时填 null |
| reworkMin | 人实际投入的初稿审核与修改分钟数，有限非负数，排除等待；未出初稿即放弃时填 null，已出稿且确认未投入人工时填 0 |
| extraCny | 本次新增人民币费用，有限非负数或 null，已知无新增费用填 0 |

ID 为 1–64 位 ASCII 字母、数字、下划线或短横线，按实体类型唯一。profileId 必须引用本包现有配置。checkedAt 为有效 YYYY-MM-DD；createdAt 为带时区 ISO 8601 时间。工具版本、使用渠道或计费配置发生变化时新建配置，旧实测保留原归属。

对当前任务的偏好标签，`capabilities` 中的 `unknown` 与缺失字段均表示待核实。候选进入评分且 F 权重大于 0 时，两者都使总分留空。确认 `no` 表示能力已核实，但该标签不匹配。

`accepted` 和取得初稿后 `abandoned` 的记录均填写四项检查及两个时间值。只有未取得初稿即 `abandoned` 的记录可将 `checks`、`genMin`、`reworkMin` 同时填为 `null`。三者必须一起为空或一起有值，字段必须显式提供。`extraCny` 独立记录，费用未知时填 `null`。历史返工时间中位数只统计实际填写的 `reworkMin`，其中 0 是有效观测。放弃记录仍计入样本数和一次通过率分母。

以下为独立合成的未出初稿记录示例。在完整快照中，`profileId` 必须对应包内已有配置。

```json
{
  "id": "run-no-draft", "profileId": "profile-01", "caseId": "data-02",
  "rubricId": "data-v1", "createdAt": "2026-01-02T10:00:00Z",
  "checks": null, "outcome": "abandoned",
  "genMin": null, "reworkMin": null, "extraCny": 0
}
```

| rubricId | 固定检查顺序 |
| --- | --- |
| writing-v1 | 指定结构、事实正确、材料要点、长度 |
| data-v1 | 输入正确、计算正确、单位正确、结论有数据支持 |
| code-v1 | 能运行、主要功能正确、边界用例通过、复现说明 |

## 3. 完整合成演示包

```json
{
  "schemaVersion": 1,
  "algorithmVersion": "v1",
  "dataset": "demo",
  "preferences": {
    "weights": {"quality": 30, "fit": 25, "speed": 15, "cost": 10, "rework": 20},
    "zeroExtraOnly": false
  },
  "profiles": [
    {
      "id": "demo-a", "tool": "示例甲", "version": "fixture-1",
      "channel": "web", "accessPlan": "演示甲套餐",
      "available": "yes", "extraFee": "zero",
      "capabilities": {"table": "yes", "chart": "yes"},
      "evidence": "合成夹具", "checkedAt": "2026-01-01"
    },
    {
      "id": "demo-b", "tool": "示例乙", "version": "fixture-1",
      "channel": "web", "accessPlan": "演示乙套餐",
      "available": "yes", "extraFee": "positive",
      "capabilities": {"table": "yes", "chart": "no"},
      "evidence": "合成夹具", "checkedAt": "2026-01-01"
    }
  ],
  "runs": [
    {
      "id": "demo-r1", "profileId": "demo-a", "caseId": "data-01",
      "rubricId": "data-v1", "createdAt": "2026-01-01T10:00:00Z",
      "checks": [true, true, true, false], "outcome": "accepted",
      "genMin": 2, "reworkMin": 12, "extraCny": 0
    },
    {
      "id": "demo-r2", "profileId": "demo-b", "caseId": "data-01",
      "rubricId": "data-v1", "createdAt": "2026-01-01T11:00:00Z",
      "checks": [true, true, true, true], "outcome": "accepted",
      "genMin": 3, "reworkMin": 2, "extraCny": 2
    }
  ]
}
```

对应 [算法手算例](ALGORITHM.md)。两组配置、时间、费用及检查结果均为合成值，不属于真实工具。

## 4. 导入与存储

浏览器个人库键为 taskpilot.personal.v1。个人导入仅接受 dataset=personal、版本受支持的 JSON，demo- ID 前缀保留给演示。单次导入大小上限 1 MiB。检查 JSON 语法、版本、标签、字段白名单、类型、引用、唯一 ID、日期和数值约束。全部通过后预览并写入。

相同实体种类和 ID、内容一致时跳过；同 ID 内容不同时拒绝整包并显示冲突 ID。空库恢复全部数据和偏好；已有库合并配置与记录，保留本地偏好。删除配置前处理被其引用的实测记录；新增、删除、更正后按真实记录重算。

导出采用 UTF-8 JSON，包含来源与版本，且不含原始任务内容或 AI 回答。保存或导入失败时保留原快照。界面将输入与导入文本按普通文本呈现。新版本迁移使用临时快照，验证后再写入。
