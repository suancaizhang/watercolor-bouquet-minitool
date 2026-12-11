# 小红书小工具打包校验

日期：2026-12-11。使用 .codex/minitool-zip-builder/SKILL.md 1.11.1，重新获取 https://miniapp-sandbox.xiaohongshu.com/minitool/doc ，与本次发笔记接入核验副本内容一致。

最新变更已包含：移除精选分类，默认主花；保留主花、配花、线条。此前 UI、配叶花茎衔接、背景氛围、图片素材和 postNote 接入均在包内。

- ZIP：F:\workspace\project2\release\watercolor-bouquet-minitool.zip
- 文件数：23
- ZIP 大小：1,824,288 bytes（1.74 MiB）
- SHA256：80542f09f475c7d8929410b944ba17782acc794c3bf58bfc8be5ff0e4a0a8f5d
- 构建含 TypeScript 检查通过；Webpack 有 3 条通用 244 KiB 性能建议，非构建错误。
- 项目审计通过：根入口、离线资源、经典 ES2017、禁用能力残留、CSS 基线与 Base64 检查。
- 技能审计：dist 24 个文件 / 0 警告；最终 ZIP 23 个文件 / 0 警告（ZIP 不含许可证说明文件）。
- UI 回归通过：按钮样式及对比度、分类居中、海报输出。
- 模拟 Bridge 检查：12 项通过，覆盖发笔记、保存相册、容器存储等。
- 浏览器试玩脚本、源码、node_modules、source map、高清生图原稿不在 ZIP 中。
- 静态入口包含可读标题、准备状态和失败恢复指引；未实测平台首帧性能。

待验证：在创服平台上传该 ZIP 后完成模拟器验证，再用 Android 和 iOS 真机扫码验证相册权限、图片分享、发笔记、触屏布局及启动性能。本轮未上传、未送审、未实际发布笔记。H5 试玩与模拟 SDK 检查不能替代平台真机验收。
