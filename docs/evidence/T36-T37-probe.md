# T36/T37 端点探针留证（Session 04.5 执行期实测）

## T36：Google `translate_a/t`（2026-10-09，实现期 curl 只读实测）

- 请求：`GET https://translate.googleapis.com/translate_a/t?client=gtx&dt=t&sl=auto&tl=zh-CN&q=hello&q=thank%20you%20very%20much`
- 响应：`[["你好","en"],["非常感谢","en"]]`
- **关键发现**：`client=gtx` 在 `/t` 端点返回 `[translation, detectedLang]` 对数组（非调研所述扁平串数组——dict-chrome-ex 客户端形态）。实现据此双形态兼容（providers.ts 解析层），spec 以「observed against the real endpoint」钉住该形态。
- 边界记录（阶段 4 建议 9）：单段 CJK 最长 2000 字符（host 批上限），encodeURIComponent 膨胀 ~9 倍后可独超 7000 URL 预算——不可再分时该请求仍发出，超长由服务端 4xx 拒绝、分类 provider-failed（可折分至单段后仍 4xx 则终态失败）；此边界已被编码预算测试覆盖到批级、段级留待真实站点冒烟观察。

## T37：Edge authless（2026-10-09，实现期 curl 实测）

- 请求：`POST https://edge.microsoft.com/translate/translatetext?isEnterpriseClient=false&to=zh-CN`，头 `Content-Type: application/json` + Edge UA（`…Edg/140…`），体 `["hello world","thank you very much"]`
- 响应：`[{"detectedLanguage":{"language":"en","score":0.9},"translations":[{"text":"你好，世界","to":"zh-Hans","sentLen":{…}}]}, …]`
- **关键发现**：`to=zh-CN` 请求被接受，响应规范化为 `zh-Hans`；按序返回、译文取 `translations[0].text`（实现解析层照此，spec 同形）。
