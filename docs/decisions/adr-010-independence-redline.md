---
title: ADR-010: 独立性红线
status: accepted (2026-10-08)
date: 2026-10-08
type: process
origin: 定稿计划 v1.0 ADR-0010 + 用户立项指令
---

# ADR-010: 独立性红线

## Status
accepted（2026-10-08）

## Decision
本项目禁止参考、复制、引用任何既有本地"独立插件-浏览器"项目的实现与经验。设计输入仅有：①DSH 官方仓库（deepseek-harness）只读调研产物（docs/plans/2026-10-08-000-origin-plan-frozen-v1.0.md 及其证据链）；②Electron/Chromium 公开文档。

## Rationale
用户立项指令明确要求全新开发立项（全新项目、全新目录、禁止既有经验引用），确保交付物可独立溯源。

## Consequences
- 执行期每阶段审核（阶段 0/4/5）含独立性红线核查条目：检查本轮产出有无引入既有本地插件实现/经验引用。
- 环境探测（如确认 desktop profile 安装通道可用）不构成红线违反——仅确认机制事实，不作为设计输入。
