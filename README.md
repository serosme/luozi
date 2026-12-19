# luozi

Windows 语音输入工具，将语音转为文字并粘贴到当前输入框。基于 [壳子（kezi-desktop）](https://github.com/serosme/kezi-desktop) 开发。

## 使用

在 `Settings → Speech Recognition` 中填写 `API Key`，可在 `Hotwords` 中添加人名、地名和专业术语。

按住 `CapsLock` 说话，松开后应用将录音发送到阿里云语音识别服务，并自动粘贴识别结果。短按 `CapsLock` 仍可切换大小写。

## 本地开发

使用 Node.js 24 和 pnpm 12，在仓库根目录运行以下命令。

```bash
pnpm install
pnpm dev
```

开发和打包后的桌面应用共用端口 `2071`，设置保存在 `~/.config/luozi/config.json`。

## 检查与打包

```bash
pnpm lint
pnpm typecheck
pnpm build
```

Windows x64 压缩包输出到 `apps/desktop/out/make/zip/win32/x64/`。推送到 `main` 会触发[发布工作流](.github/workflows/release.yml)，更新 `latest` 和 Scoop 清单。
