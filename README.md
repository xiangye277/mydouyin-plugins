# mydouyin-plugins

[MyDouyin](https://github.com/margbug01/MyDouyin) 的插件源，目前提供 **MyEmby（我的 Emby）**：把你自己的 Emby 服务器当成 MyDouyin 里的一个内容来源，原片直连、本机解码，不转码、不占服务器 CPU。

```
https://raw.githubusercontent.com/xiangye277/mydouyin-plugins/main/index.json   ← 插件市场源
```

## 安装

**图形界面**：MyDouyin → 设置 → 插件市场 → 「直链拉取与市场源」粘贴上面的 index 地址 → 拉取安装；装好后在「影视剧集」分组（`Ctrl+4`）里出现「我的 Emby」。

**命令行**：

```sh
mydouyin plugin install https://github.com/xiangye277/mydouyin-plugins/tree/main/plugins/emby
mydouyin plugin verify emby
```

装完不需要重启，切到「我的 Emby」即可。

## 连接你的 Emby 服务器

装好后进入「我的 Emby」：这是一个带登录页的模式，**一进去就是「连接 Emby 服务器」页面**（左侧 dock 的第二项「连接」/ 登录后变「账户」，右上角也有「连接」按钮）。填三项即可：

| 字段 | 说明 |
|---|---|
| 服务器地址 | `http://192.168.1.10:8096`。自签名 `https` 证书不被接受，请用 `http` 或受信任证书 |
| 用户名 / 密码 | 你的 Emby 账号 |
| API 密钥（可选） | 填了就优先用密钥登录，不用账号密码 |

留空账号密码直接点「连接」，会走 Emby 的**快速连接**：弹窗给出 6 位代码，在 Emby 网页 → 设置 → 快速连接 里授权，再点一次「连接」即完成。

登录态是宿主替你保存的表单值（`<配置目录>/emby-setup.json`，0600，含服务器、账号与令牌），重启后自动重连，不需要重新输入；它跟着 WebDAV / NAS 伴侣的「会话」一起备份。点「退出」只清令牌，服务器地址与账号保留。

这个表单不是插件自己画的：MyDouyin 从 `v0.3.12` 起支持插件在 `manifest.json` 里声明 `setup` 字段（地址 / 文本 / 密码）、由宿主渲染统一的连接弹窗，并把值通过 `connect` 钩子交给插件。任何插件都能用它，Emby 只是第一个用的。

## 能力

| 面 | 行为 |
|---|---|
| 频道 | 按服务器 `/Views` 动态生成：首页 + 每个视频库一个频道（音视频库以外的音乐/照片/直播/播放列表库自动跳过）+ 全部影片 + 我的收藏；每个库带「类型」筛选（`/Genres`） |
| 首页 | 继续观看、接下来、最新入库、我的收藏、高分片单，外加每个库一行 |
| 浏览 | 观看状态（未看 / 在看 / 已看 / 收藏）、类型、排序（最近添加 / 名称 / 评分 / 年份 / 时长），分页跟随服务器 |
| 搜索 | Emby 索引全库搜索，联想直接进详情；AI 找片把一句话拆成关键词在库里检索，答案流式返回 |
| 详情 | 简介、评分、分级、时长、主演、导演、续播位置、季切换 |
| 选集 | 季 / 整剧 / 合集 / 单片四条路径；合集列它包含的电影，电影是单集「正片」 |
| 播放 | `PlaybackInfo` + 覆盖全部可封装容器的设备档案；每个 `MediaSource` 一条「原片直连」线路（多版本库会出多条），服务器给了转码地址再补一条「服务器转码 · HLS」；token 同时走 `api_key` 与 `X-Emby-Token`，容器魔术字节嗅探打开 |
| 弹幕 | 返回空：Emby 库里没有弹幕源 |

插件契约没有「播放进度上报」这个钩子，所以进度不会回写 Emby：Emby 侧的位置只读（用于「继续观看」书架），MyDouyin 内的续播由它自己的历史驱动（插件模式首页的「继续观看」横排 + dock「历史」）。要在 Emby 官方客户端里看到进度，需要宿主补一个 progress hook。

## 目录

- `plugins/emby/manifest.json` 插件身份、频道、能力、网络策略
- `plugins/emby/plugin.ts` 入口模块，直接由宿主的纯 Go `moejs` 运行时编译执行
- `plugins/emby/market.json` 市场卡片文案
- `dist/emby-0.2.0.mdp` 确定性打包的安装包（zip，根目录 `emby/`）
- `index.json` 市场索引（由脚本生成，含 sha256）
- `types/mydouyin-plugin.d.ts` 宿主 `host` 绑定与 hook 类型

## 开发

```sh
npx --yes --package typescript@5.7.3 tsc -p tsconfig.json --noEmit   # 类型检查
python scripts/build-market.py                                        # 重打 dist + index
python scripts/build-market.py --check                                # CI 用：产物是否最新
```

改了 `plugins/emby` 里任何被打包的文件都要 bump `manifest.json` 的 `version`，再重跑打包。

## 许可

Apache License 2.0，见 [LICENSE](LICENSE)。插件契约（hook 名、类型声明、manifest 结构与 `.mdp` 归档格式）来自 [MyDouyin](https://github.com/margbug01/MyDouyin)，同样以 Apache-2.0 使用，见 [NOTICE](NOTICE)。
