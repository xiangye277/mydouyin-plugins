# mydouyin-plugins

[MyDouyin](https://github.com/margbug01/MyDouyin) 的插件源，目前提供 **MyEmby（我的 Emby）** 0.5.0：把你自己的 Emby 服务器当成 MyDouyin 里的一个内容来源，原片直连、本机解码，不转码、不占服务器 CPU。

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

装好后进入「我的 Emby」，**一进去就是「连接 Emby 服务器」页面**（左侧 dock 第二项「连接」/ 登录后变「账户」，右上角也有「连接」按钮）。填这几项：

| 字段 | 说明 |
|---|---|
| 服务器地址 | `http://192.168.1.10:8096`。自签名 `https` 证书不被接受，请用 `http` 或受信任证书 |
| 用户名 / 密码 | 你的 Emby 账号。密码只用于换令牌，**不会写进本机** |
| API 密钥（可选） | 填了就优先用密钥登录 |
| 弹幕源（可选） | **留空就用内置的两台公共 danmu_api**，会自动探活并挑一台能用的，失败自动换下一台；想自建就填自己的地址（如 `https://dm.example.com/654321`） |
| TMDB 密钥（可选） | 与应用全局共用：填了会写进 MyTV 用的那一份 `tvbox-state.json`，别的模式一起生效；留空则用已保存的。没有也能播，只是少海报剧照、评分与演职员 |

登录态由宿主保存：服务器、账号、令牌写在 `<配置目录>/emby-setup.json`，其中**令牌与密码类字段用系统级加密（Windows DPAPI，绑定当前用户）保存**，文件里看不到明文；密码本身换取令牌后即丢弃。备份时它跟「会话」一起走。

留空账号密码直接点「连接」，会走 Emby 的**快速连接**：页面给出 6 位代码，在 Emby 网页 → 设置 → 快速连接 里授权，再点一次「连接」即完成。

这个表单不是插件自己画的：MyDouyin 从 `v0.3.12` 起支持插件在 `manifest.json` 里声明 `setup` 字段（地址 / 文本 / 密码 / `secretKeys`），由宿主渲染统一表单、加密保存，并把值通过 `connect` 钩子交给插件。

内置的弹幕地址在 `plugin.ts` 里是**打包过的**（异或 + base64），不在仓库和安装包里以明文出现；运行时才解出来，并且只保留「探测能通」的那一台。

## 能力

| 面 | 行为 |
|---|---|
| 频道 | 按服务器 `/Views` 动态生成：首页、**全部剧集**、**全部电影**、每个媒体库一个频道（剧集库排前面，音乐/照片/直播/播放列表库跳过）、全部影片、我的收藏；影视库里再一条横滑频道条，切换即换库 |
| 首页 | 按版式声明区块：**焦点大图（hero）**、继续观看（progress，带进度条与剩余时间）、接下来（list，16:9 主图 + 一行事实）、最新入库 / 收藏 / 追剧 / 每个库（shelf 横滑）、高分片单（rank，前三名着色）；每块右上角有「查看全部」直达对应频道 |
| 详情页 | 原生详情页：海报 + 片名 + 一句话 + 评分（标明来源）+ 规格胶囊 + 关键词 + 简介折叠 + 圆形头像演职员横排 + 剧照横排 + 资料表（导演/编剧/片长/首播/季数/集数/类型）+ 季条 + 集数网格 + 「你可能也喜欢」（用服务器的 `/Similar`，点进去就能播） |
| 剧集 | 卡片显示「共 N 集」与「N 季」（`RecursiveItemCount` 缺失时向服务器单独计数并缓存）；集号统一 `第N集`、季 `第N季`，剧集自己的名字另起一行；未刮削的库从文件名回退解析 `SxxExx`、`第N集` |
| 浏览 | 观看状态（未看 / 在看 / 已看 / 收藏）、类型、排序（最近添加 / 名称 / 评分 / 年份 / 时长），分页跟随服务器；空结果给出「清除筛选」的出路 |
| 搜索 | Emby 索引全库搜索，联想直接进详情；AI 找片把一句话拆成关键词在库里检索，答案流式返回 |
| 选集 | 季 / 整剧 / 合集 / 单片四条路径；合集列它包含的电影，电影是单集「正片」 |
| 播放 | `PlaybackInfo` + 覆盖全部可封装容器的设备档案；每个 `MediaSource` 一条「原片」，服务器给了转码地址再加一条「服务器转码」 |
| 线路 | 线路按 `kind` 分组画成卡片：**原片直连**（服务器原样送出）/ **服务器转码**（画质由服务器压缩），每条带规格徽章（4K / HDR / HDR10+ / 杜比视界 / HEVC / 5.1 / 立体声 / 杜比音效）与一行码率·体积·容器；当前线路标「正在播放」，打不开的标「打不开」 |
| 字幕 | **服务器上的字幕文件能直接看**：Emby 给的外挂 `.srt`/`.ass` 或容器内文本轨，插件列出轨道（跳过 PGS/VOBSUB 位图轨），宿主下载、解析、按时间轴画在原生播放器上；自动选「默认 → 中文 → 强制 → 第一条」，记住你上次选的语言；播放栏与线路栏都有字幕入口，带字号调节；没有字幕时说明在 Emby 里放一份 `.srt` 就行 |
| 弹幕 | 内置公共弹幕源开箱可用，也可填自建 danmu_api；按「剧名 + 季集」匹配，拉全量弹幕（`chConvert=1` 简繁转换），滚动/顶部/底部三种模式；源坏掉时安静降级为 0 条 |
| 播放页 | 宿主原生播放页：海报 + 片名 + 季集 + 简介 + 选集抽屉（第N季 / 第N集，长剧按「第N-M集」分页）+ 线路分组卡片 + 字幕菜单 + 弹幕层；插件只提供解析结果、字幕轨与弹幕数据 |

插件契约没有「播放进度上报」这个钩子，所以进度不会回写 Emby：Emby 侧的位置只读（用于「继续观看」书架），MyDouyin 内的续播由它自己的历史驱动（插件模式首页的「继续观看」横排 + dock「历史」）。要在 Emby 官方客户端里看到进度，需要宿主补一个 progress hook。

## 目录

- `plugins/emby/manifest.json` 插件身份、频道、能力、网络策略
- `plugins/emby/plugin.ts` 入口模块，直接由宿主的纯 Go `moejs` 运行时编译执行
- `plugins/emby/market.json` 市场卡片文案
- `dist/emby-0.5.0.mdp` 确定性打包的安装包（zip，根目录 `emby/`）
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
