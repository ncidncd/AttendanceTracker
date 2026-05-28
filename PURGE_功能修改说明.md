# Purge（彻底删除）功能：代码修改说明

这份文档说明本项目的“彻底删除（Purge）”是如何实现的，以及你后续要改 UI / 逻辑时应该改哪些地方。

## 目标行为（当前实现）

- 历史记录列表（主列表）
  - 只有 `Edit` 和 `Delete`
  - `Delete` 的行为：把记录移入回收站（可恢复）
  - 不显示 `Purge`
- 回收站列表（Recycle Bin）
  - 每条记录显示 `Restore` 与 `Purge`
  - `Restore`：把记录从回收站恢复回历史记录（遇到同日期冲突会提示是否覆盖）
  - `Purge`：从本地存储中永久移除该条记录（不可恢复）

## 关键文件与职责

- 数据层（真正删数据的地方）
  - [record.service.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/services/record.service.js)
  - 关键函数：
    - `deleteRecord(id)`：软删除（移入回收站）
    - `restoreRecord(id, { overwrite })`：从回收站恢复
    - `purgeRecord(id)`：彻底删除（会同时从 `records` 与 `deletedRecords` 里清理）

- Hooks（页面调用的统一入口）
  - [useRecords.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/hooks/useRecords.js)
  - 页面不直接操作 storage，而是调用：
    - `deleteRecord(id)`
    - `restoreRecord(id, options)`
    - `purgeRecord(id)`

- UI：历史记录列表（不显示 Purge）
  - [RecordCard.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/components/RecordCard.js)
  - [RecordList.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/components/RecordList.js)

- UI：回收站（显示 Restore / Purge）
  - [RecycleBinModal.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/components/RecycleBinModal.js)
  - 这里的 `Purge` 按钮使用和 `Restore` 相同的基础样式（尺寸一致），只覆盖背景色。

- 页面接线（把回收站按钮和数据层动作连起来）
  - [AttendanceScreen.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/app/AttendanceScreen.js)
  - 关键点：
    - 主列表的 `Delete` -> `deleteRecord(id)`（进入回收站）
    - 回收站 `Restore` -> `restoreRecord(id, { overwrite })`
    - 回收站 `Purge` -> `purgeRecord(id)`

## 常见改动怎么做

### 1) 想让主列表也出现 Purge？

- 在 [RecordCard.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/components/RecordCard.js) 里加一个按钮，并通过 props 把回调从页面传下来
- 再在 [AttendanceScreen.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/app/AttendanceScreen.js) 给 `RecordList` 传入对应回调

### 2) 想把 Purge 改成“长按 Delete 才出现”

- UI 逻辑放在 [RecordCard.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/components/RecordCard.js)
- 数据层依然用 `purgeRecord(id)`，不需要改 service

### 3) 想改变回收站按钮布局（横排/竖排）

- 只改 [RecycleBinModal.js](file:///e:/%E6%BA%90%E7%A0%81/APP/src/components/RecycleBinModal.js) 的 `DeletedCard` 布局与样式即可
- 不需要改 service / hook

## 自检清单（改完后建议快速验证）

- 在主列表点 `Delete`：记录从主列表消失，回收站计数增加
- 打开回收站：
  - 点 `Restore`：记录回到主列表
  - 点 `Purge`：记录永久消失，重新打开回收站也不存在

