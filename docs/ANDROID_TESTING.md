# Android 0.1.5 安装与验收

当前统一版本为 **0.1.5 / versionCode 21**，同时提供 Android 和 Web/PWA。备注核对突出金额和待处理项，可直接补分类、改时间及选账户；识别依据和余额说明默认折叠。核对中的修改明确采用后才写回，关闭或保留填写不改原草稿。包含账户选择、金额隐私、固定记账布局、滑动选时和统计等累计改进。详细规则见 [记账页布局](ENTRY_EDITOR_LAYOUT.md) 和 [页面审查](UI_REVIEW_2026-11-22.md)。

[下载 APK](https://github.com/BensonLaur/BesLedger/releases/download/v0.1.5/BesLedger-0.1.5-release.apk) · [版本说明和校验文件](https://github.com/BensonLaur/BesLedger/releases/tag/v0.1.5)

Android 10 起可用。包名和长期签名不变，versionCode 21，可覆盖 0.1.4 及此前版本。

1. 先独立保存加密备份和恢复密钥。
2. 下载 APK，直接安装覆盖，不要先卸载或清空应用数据。
3. 用原解锁密码打开，确认原有账本和账户仍在。

## 开发版与正式版并存（本分支）

| 构建 | 桌面名称与图标 | 应用 ID | 用途 |
| --- | --- | --- | --- |
| Release | Bes记账，米白底钱包 | `com.bensoftware.besledger` | 正式使用；沿用长期签名与升级路径 |
| Debug | Bes记账 Dev，薄荷绿底、紫色钱包和 DEV 字样 | `com.bensoftware.besledger.debug` | 版本号加 `-dev`，只用虚构账本 |
| Emulator | Bes记账 模拟器专用 | `com.bensoftware.besledger.emulator` | `-emulator`，只在专用模拟器验证合成短信和虚构授权，不上传 APK |

这些变更不影响已发布的旧安装包。只使用本分支新构建且实际包名带 `.debug` 的测试包；若提示替换正式版或签名冲突，立即取消，切勿卸载正式版。不同运行环境生成的调试签名可能不同，不保证不同批次的 Dev 可直接覆盖升级。

三个应用 ID 分别拥有本地数据目录、WebView 存储和 FileProvider 授权域。Dev 的清单移除 `INTERNET` 和 `READ_SMS`，不注册短信桥，只能粘贴；不恢复 GitHub 会话，不授权或同步。实际安装身份读取失败也按仅本地处理。文件选择、粘贴、分享和外部浏览器不受这种隔离保护：请勿导入真实备份、粘贴真实短信或分享敏感内容。

云端使用“验证 Web 与 Android”，必须选择包含本分支改动的提交，不要用旧 master 的产物或正式签名流程。[构建入口](../scripts/run-android-ci.sh) 在 `assembleDebug` 时额外构建 Emulator；[校验脚本](../scripts/verify_android_apk.py) 检查签名有效性、实际包名、版本后缀、调试与备份标记、Activity、FileProvider、权限与默认应用名。失败即停止。校验签名有效不等于跨批次签名相同。

现有工作流先在全新 API 36 模拟器安装 Debug，验证仅本地界面、粘贴入口与 SQLite 重启；再安装独立 Emulator 验证虚构同步密钥。该包仅认虚构身份，API 走 Playwright 拦截的 `.invalid` 地址，不支持真实授权。工作流仍只上传 Debug。真机安装需另行确认；仅用虚构账本检查两版共存、名称、图标及数据隔离，单独记录结果。

安装 ID 的后缀不改变 Java 类名；模拟器脚本统一使用 [开发版目标](../scripts/android-debug-target.mjs)。单独运行原生授权脚本前，在全新专用模拟器中启动 Emulator，并以 `node scripts/test-android.mjs --emulator-fixture` 准备虚构账本。短信脚本另需专用环境，会清空 **Emulator** 包的数据并向模拟器短信箱写入合成短信，不属于默认 CI，不得用于日用手机。

## 手机 Ubuntu 构建

Node 24 下按顺序使用 `npm ci`、`npm test`、`npm run check`、`npm run build`。部分 proot 环境返回空 CPU 列表，Web 构建仅为 Workbox 7 加载的 Terser 指定单线程，保留生产压缩与离线缓存。升级 Workbox 或压缩插件后需重新验证。已安装依赖可直接复测；`npm run android:sync` 会写入原生工程，不等于编译 APK。

## 0.1.5 验证范围

新增批量短信记账、自定义分类规则、三餐归类、左滑和复制记账。核心和浏览器回归覆盖批量保存、重试、重复判断、重启后的已记账状态以及手选字段保护。原生脚本使用隔离 API 36 模拟器和虚构短信，具体手机的短信权限与系统分组需实测。

## 记账体验

- 记一笔 → 填写备注 → 开启“自动识别”。如“停车费10块”，明确金额和分类直接填入，可直接保存；手动模式仍可先预览再采用。
- 手动修改金额、使用数字键盘或另选分类后，再改备注，手动值会保留。清空手动字段也不会被重填。
- 多个金额/分类、推断单位和未确认年份等继续选择；餐饮用途结合原文时间推荐餐次。旧自动值会在新备注不明确时撤回。
- 账户起算时间可从历史记录提示快捷调整。本包也包含网页已体验的解锁密码重设、备份恢复、“我的”和跨设备同步改进；同步仍需主动点击。

0.1.4 发布时的 375 项核心测试、Android 签名构建及完整 Release Lint 通过。浏览器流程使用 Edge、Android 尺寸及 WebKit iPad；隔离 API 36 模拟器验证实际软键盘和签名包覆盖升级，完整结果与历史真实登录验收分别记录在 [逐项验收](DELIVERY_VERIFICATION.md)。本轮没有以模拟 GitHub 响应或空凭证表重新宣称真实授权通过。

请实测手机上的输入法、软键盘、粘贴、滑动及覆盖升级后的数据保持。公开 Web/PWA 与 APK 均为 0.1.4；使用原网址更新，保留已有站点数据。
