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

装好后进入「我的 Emby」，**一进去就是「连接 Emby 服务器」页面**（左侧 dock 第二项「连接」/ 登录后变「账户」，右上角也有「连接」按钮）。填这几项：

| 字段 | 说明 |
|---|---|
| 服务器地址 | `http://192.168.1.10:8096`。自签名 `https` 证书不被接受，请用 `http` 或受信任证书 |
| 用户名 / 密码 | 你的 Emby 账号。密码只用于换令牌，**不会写进本机** |
| API 密钥（可选） | 填了就优先用密钥登录 |
| 弹幕源（可选） | 自建 [danmu_api](https://github.com/huangxd-/danmu_api) 地址，如 `https://dm.example.com/654321`；留空则不加载弹幕 |

登录态由宿主保存：服务器、账号、令牌写在 `<配置目录>/emby-setup.json`，其中**令牌与密码类字段用系统级加密（Windows DPAPI，绑定当前用户）保存**，文件里看不到明文；密码本身换取令牌后即丢弃。备份时它跟「会话」一起走。

留空账号密码直接点「连接」，会走 Emby 的**快速连接**：页面给出 6 位代码，在 Emby 网页 → 设置 → 快速连接 里授权，再点一次「连接」即完成。

这个表单不是插件自己画的：MyDouyin 从 `v0.3.12` 起支持插件在 `manifest.json` 里声明 `setup` 字段（地址 / 文本 / 密码 / `secretKeys`），由宿主渲染统一表单、加密保存，并把值通过 `connect` 钩子交给插件。

## 能力

| 面 | 行为 |
|---|---|
| 频道 | 按服务器 `/Views` 动态生成：首页、**全部剧集**、**全部电影**、每个媒体库一个频道（剧集库排前面，音乐/照片/直播/播放列表库跳过）、全部影片、我的收藏；每个库带「类型」筛选（`/Genres`） |
| 首页 | 继续观看、接下来、最新入库、我的收藏、高分片单，外加每个库一行 |
| 剧集 | 卡片显示「共 N 集」与「N 季」（`RecursiveItemCount` 缺失时向服务器单独计数并缓存）；详情按季拆分；未刮削好的库从文件名/标题回退解析 `SxxExx`、`第N集`，集号不乱 |
| 浏览 | 观看状态（未看 / 在看 / 已看 / 收藏）、类型、排序（最近添加 / 名称 / 评分 / 年份 / 时长），分页跟随服务器 |
| 搜索 | Emby 索引全库搜索，联想直接进详情；AI 找片把一句话拆成关键词在库里检索，答案流式返回 |
| 选集 | 季 / 整剧 / 合集 / 单片四条路径；合集列它包含的电影，电影是单集「正片」 |
| 播放 | `PlaybackInfo` + 覆盖全部可封装容器的设备档案；每个 `MediaSource` 一条「原片」线路（多版本库出多条），服务器给了转码地址再加一条「转码」；线路标签只显示 `原片 · 1080P` / `转码 · 1080P`，完整规格放进 quality |
| 播放页 | 宿主原生播放页：海报 + 标题 + 季集 + 简介 + 选集抽屉 + 线路胶囊 + 弹幕层；插件只提供解析结果与弹幕数据 |
| 弹幕 | 配置 danmu_api 后按「剧名 + 季集」匹配，拉取全量弹幕（含 `chConvert=1` 简繁转换），支持滚动/顶部/底部模式；未配置返回空，不报错 |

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
