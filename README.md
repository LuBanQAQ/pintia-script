# PTA 粘贴助手

Tampermonkey 用户脚本，仅保留将剪贴板内容粘贴到 PTA（Pintia）CodeMirror 编辑器的核心流程，去掉了浮窗、菜单等冗余功能。

## 功能特点
- 监听 `Ctrl+V`/`Cmd+V`，直接将剪贴板内容写入 PTA 页面上的 CodeMirror 编辑器。
- 优先调用 CodeMirror 官方 API，如失败会降级到 `beforeinput`，最后将代码写入剪贴板并提示手动粘贴。
- 使用 SweetAlert2 提示成功或异常，确保交互清晰。

## 安装步骤
1. 在浏览器中安装 [Tampermonkey](https://www.tampermonkey.net/) 或兼容的用户脚本管理器。
2. 打开脚本源文件：[`PTA 粘贴助手-1.2.0.user.js`](PTA%20%E7%B2%98%E8%B4%B4%E5%8A%A9%E6%89%8B-1.2.0.user.js)。
3. Tampermonkey 会自动弹出安装界面，确认后即可完成安装。
4. 访问 PTA 任意编程题页面，在编辑器中按下 `Ctrl+V`/`Cmd+V` 即可快速粘贴。

## 开发说明
- 仓库地址：https://github.com/LuBanQAQ/pintia-script
- 发布新版本时请同步更新脚本头部的 `@version`。
- 当前仅依赖 SweetAlert2，保持依赖最小化以降低兼容风险。

## 许可证
本项目遵循 [MIT License](LICENSE)。
