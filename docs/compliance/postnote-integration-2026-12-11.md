# 发笔记 Bridge 接入

核对来源：https://miniapp-sandbox.xiaohongshu.com/minitool/doc ，2026-12-11 在线获取，§3.3 postNote 与 §3.5 writeTempFile。

完成页增加“发小红书笔记”，点击后生成 1080×1440 海报，通过 postNote({ title, content, pageType: 'photo_publish', mediaInfo: { image_resources: [{ url }] } }) 带入发布页。标题按 Unicode 字符截至 20 字，正文上限 1000 字。优先临时文件，失败后使用文档支持的 Data URI。用户自行编辑、取消或确认发布。调用成功不被视为审核通过，不改变花束持久化状态。

H5 试玩脚本仅显示图片和文案预览，明确标注未发布；不进入离线 ZIP。

验证：12 项模拟 SDK 契约检查通过，含正常参数、临时文件失败、无 Bridge、无效图片、取消和失败处理。未实际发布笔记。创服模拟器及 Android/iOS 真机仍待验证。
