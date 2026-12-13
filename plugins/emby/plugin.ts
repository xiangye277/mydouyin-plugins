import type {
  AISearchResult,
  AuthInfo,
  BrowsePage,
  BrowseQuery,
  CatalogCard,
  ChannelSpec,
  EpisodeItem,
  EpisodePage,
  EpisodeResolve,
  FeedSection,
  FilterGroup,
  HomeFeed,
  LineOption,
  ResolvedStream,
  SeasonVariant,
  Suggestion,
  WorkDetail,
} from "../../types/mydouyin-plugin";

const USER_AGENT = "MyEmby/0.2.0";
const CLIENT_NAME = "MyDouyin";
const DEVICE_ID = "mydouyin-emby-0.2.0";
const VERSION = "0.2.0";
const DEFAULT_BASE = "http://127.0.0.1:8096";
const API_TIMEOUT_MS = 12000;
const IMAGE_WIDTH = 480;
const MAX_LIMIT = 60;
const MAX_EPISODES = 2000;
const VIEWS_TTL_MS = 5 * 60 * 1000;
const MAX_LIBRARY_CHANNELS = 8;
const SESSION_SERVER = "emby_server";
const SESSION_TOKEN = "emby_token";
const SESSION_USER_ID = "emby_uid";
const SESSION_USER_NAME = "emby_user";
const SESSION_SERVER_NAME = "emby_sname";
const SESSION_QC_SECRET = "emby_qc_secret";
const SESSION_QC_CODE = "emby_qc_code";

const ITEM_FIELDS =
  "Overview,ProductionYear,Genres,CommunityRating,OfficialRating,RunTimeTicks,DateCreated," +
  "ChildCount,RecursiveItemCount,PrimaryImageAspectRatio,ProviderIds,MediaSources,People,Studios";

interface EmbyUserData {
  Played?: boolean;
  PlaybackPositionTicks?: number;
  IsFavorite?: boolean;
}

interface EmbyPerson {
  Name?: string;
  Role?: string;
  Type?: string;
}

interface EmbyStream {
  Type?: string;
  Codec?: string;
  Width?: number;
  Height?: number;
  BitRate?: number;
  Language?: string;
  DisplayTitle?: string;
  Index?: number;
  IsDefault?: boolean;
}

interface EmbyMediaSource {
  Id?: string;
  Name?: string;
  Container?: string;
  RunTimeTicks?: number;
  Bitrate?: number;
  DirectStreamUrl?: string;
  TranscodingUrl?: string;
  SupportsDirectPlay?: boolean;
  SupportsDirectStream?: boolean;
  SupportsTranscoding?: boolean;
  PlaySessionId?: string;
  MediaStreams?: EmbyStream[];
}

interface EmbyItem {
  Id: string;
  Name?: string;
  Type?: string;
  CollectionType?: string;
  Overview?: string;
  ProductionYear?: number;
  RunTimeTicks?: number;
  CommunityRating?: number;
  OfficialRating?: string;
  IndexNumber?: number;
  ParentIndexNumber?: number;
  SeriesId?: string;
  SeasonId?: string;
  SeriesName?: string;
  ParentId?: string;
  Genres?: string[];
  ImageTags?: Record<string, string>;
  BackdropImageTags?: string[];
  ParentBackdropItemId?: string;
  ParentBackdropImageTags?: string[];
  UserData?: EmbyUserData;
  RecursiveItemCount?: number;
  ChildCount?: number;
  People?: EmbyPerson[];
  MediaSources?: EmbyMediaSource[];
}

interface EmbyPage {
  Items?: EmbyItem[];
  TotalRecordCount?: number;
}

interface EmbyView extends EmbyItem {
  CollectionType?: string;
}

interface EmbyAuth {
  server: string;
  token: string;
  userId: string;
  userName: string;
  serverName: string;
}

interface Creds {
  server: string;
  user: string;
  pass: string;
  token: string;
}

interface TokenParts {
  kind: string;
  itemId: string;
  seriesId: string;
  index: number;
  season: number;
  title: string;
}

interface VariantRef {
  kind: string;
  itemId: string;
  seriesId: string;
  seasonId: string;
}

interface ItemsQuery {
  parentId?: string;
  includeTypes?: string[];
  recursive?: boolean;
  sortBy?: string;
  sortOrder?: string;
  startIndex?: number;
  limit?: number;
  searchTerm?: string;
  filters?: string[];
  genres?: string;
  years?: string;
}

interface PlaybackInfoResponse {
  MediaSources?: EmbyMediaSource[];
  PlaySessionId?: string;
}

interface ViewCache {
  key: string;
  at: number;
  views: EmbyView[];
  channels: ChannelSpec[];
}

const DEVICE_PROFILE = {
  Name: CLIENT_NAME,
  MaxStreamingBitrate: 200000000,
  MaxStaticBitrate: 200000000,
  MusicStreamingTranscodingBitrate: 384000,
  DirectPlayProfiles: [
    {
      Container: "mkv",
      Type: "Video",
      VideoCodec: "h264,hevc,mpeg4,mpeg2video,vc1,vp8,vp9,av1",
      AudioCodec: "aac,mp3,ac3,eac3,dts,truehd,flac,opus,vorbis,pcm",
    },
    {
      Container: "mp4,m4v,mov",
      Type: "Video",
      VideoCodec: "h264,hevc,mpeg4,mpeg2video,av1,vp9",
      AudioCodec: "aac,mp3,ac3,eac3,flac,opus,alac",
    },
    {
      Container: "ts,m2ts",
      Type: "Video",
      VideoCodec: "h264,hevc,mpeg2video",
      AudioCodec: "aac,mp3,ac3,eac3",
    },
    {
      Container: "webm",
      Type: "Video",
      VideoCodec: "vp8,vp9,av1",
      AudioCodec: "vorbis,opus",
    },
  ],
  TranscodingProfiles: [
    {
      Container: "ts",
      Type: "Video",
      VideoCodec: "h264",
      AudioCodec: "aac,mp3,ac3",
      Context: "Streaming",
      Protocol: "hls",
      MaxAudioChannels: "6",
      MinSegments: 1,
      BreakOnNonKeyFrames: true,
    },
  ],
  ContainerProfiles: [],
  CodecProfiles: [],
  ResponseProfiles: [],
};

let viewCache: ViewCache | null = null;

function text(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function pad2(n: number): string {
  return n < 10 ? "0" + String(n) : String(n);
}

function clockText(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return String(h) + ":" + pad2(m) + ":" + pad2(sec);
  return String(m) + ":" + pad2(sec);
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const parts: string[] = [];
  const keys = Object.keys(params);
  for (const key of keys) {
    const value = params[key];
    if (value === undefined || value === null || value === "") continue;
    parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(String(value)));
  }
  return parts.length > 0 ? "?" + parts.join("&") : "";
}

function safeDecode(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch (err) {
    return raw;
  }
}

function normalizeServer(raw: string): string {
  let value = text(raw);
  if (!value) return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = "http://" + value;
  return value.replace(/\/+$/, "");
}

function pluginBase(): string {
  let base = "";
  try {
    const cfg = host.config();
    if (cfg && cfg.baseUrl) base = text(cfg.baseUrl);
  } catch (err) {
    base = "";
  }
  return normalizeServer(base) || DEFAULT_BASE;
}

function cookieJar(rawURL: string): Record<string, string> {
  const out: Record<string, string> = {};
  const header = host.getCookieHeader(rawURL);
  const parts = text(header).split(";");
  for (const part of parts) {
    const item = part.trim();
    if (!item) continue;
    const eq = item.indexOf("=");
    if (eq <= 0) continue;
    out[item.slice(0, eq).trim()] = safeDecode(item.slice(eq + 1).trim());
  }
  return out;
}

function storedAuth(): EmbyAuth | null {
  const jar = cookieJar(pluginBase());
  const server = normalizeServer(jar[SESSION_SERVER] || "");
  const token = text(jar[SESSION_TOKEN]);
  if (!server || !token) return null;
  return {
    server,
    token,
    userId: text(jar[SESSION_USER_ID]),
    userName: text(jar[SESSION_USER_NAME]),
    serverName: text(jar[SESSION_SERVER_NAME]),
  };
}

function authHint(): string {
  return (
    "还没有连接 Emby。点「导入 Cookie」，粘贴下面任意一种：\n" +
    "· 服务器地址 用户名 密码，例如 http://192.168.1.10:8096 admin 你的密码\n" +
    "· 只写服务器地址，再用 Emby 网页上的「快速连接」授权\n" +
    "· 服务器地址 API 密钥，例如 http://nas:8096 0123456789abcdef0123456789abcdef"
  );
}

function requireAuth(): EmbyAuth {
  const auth = storedAuth();
  if (!auth) throw new Error(authHint());
  return auth;
}

function persistAuth(auth: EmbyAuth): void {
  host.importCookie(
    [
      SESSION_SERVER + "=" + encodeURIComponent(auth.server),
      SESSION_TOKEN + "=" + encodeURIComponent(auth.token),
      SESSION_USER_ID + "=" + encodeURIComponent(auth.userId),
      SESSION_USER_NAME + "=" + encodeURIComponent(auth.userName),
      SESSION_SERVER_NAME + "=" + encodeURIComponent(auth.serverName),
      SESSION_QC_SECRET + "=",
      SESSION_QC_CODE + "=",
    ].join("; ")
  );
}

function authHeader(token: string): string {
  let header =
    'MediaBrowser Client="' + CLIENT_NAME + '", Device="Desktop", DeviceId="' + DEVICE_ID + '", Version="' + VERSION + '"';
  if (token) header += ', Token="' + token + '"';
  return header;
}

async function rawRequest(
  server: string,
  token: string,
  path: string,
  params: Record<string, string | number | boolean | undefined>,
  method: string,
  body: unknown
): Promise<Response> {
  const base = normalizeServer(server);
  if (!base) throw new Error("Emby 服务器地址为空");
  const query: Record<string, string | number | boolean | undefined> = {};
  const keys = Object.keys(params);
  for (const key of keys) query[key] = params[key];
  if (token && query["api_key"] === undefined) query["api_key"] = token;
  const url = base + (path.charAt(0) === "/" ? path : "/" + path) + buildQuery(query);

  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": USER_AGENT,
    "X-Emby-Authorization": authHeader(token),
  };
  if (token) headers["X-Emby-Token"] = token;

  const init: RequestInit = { method, headers };
  if (body !== undefined && body !== null) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), API_TIMEOUT_MS);
  init.signal = ac.signal;
  try {
    return await fetch(url, init);
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    throw new Error("连不上 Emby 服务器 " + base + "：" + reason + "。请确认地址、端口与网络是否可达");
  } finally {
    clearTimeout(timer);
  }
}

async function readJson<T>(resp: Response): Promise<T> {
  const body = await resp.text();
  if (!body) return {} as T;
  try {
    return JSON.parse(body) as T;
  } catch (err) {
    throw new Error("Emby 返回的内容不是 JSON，可能连到了别的东西（检查端口是否指向 Emby）");
  }
}

async function httpError(resp: Response, path: string): Promise<Error> {
  let message = "";
  try {
    const body = await resp.text();
    if (body) {
      try {
        const parsed = JSON.parse(body) as Record<string, unknown>;
        message = text(parsed["Message"]) || text(parsed["error"]) || body.slice(0, 160);
      } catch (err) {
        message = body.slice(0, 160);
      }
    }
  } catch (err) {
    message = "";
  }
  if (resp.status === 401 || resp.status === 403) {
    return new Error("Emby 拒绝了这次请求（" + resp.status + "）：登录可能已过期，请重新导入服务器地址与账号");
  }
  return new Error("Emby 请求失败 " + resp.status + " " + path + (message ? "：" + message : ""));
}

async function apiJSON<T>(
  auth: EmbyAuth,
  path: string,
  params: Record<string, string | number | boolean | undefined>,
  method?: string,
  body?: unknown
): Promise<T> {
  const resp = await rawRequest(auth.server, auth.token, path, params || {}, method || "GET", body);
  if (!resp.ok) throw await httpError(resp, path);
  return readJson<T>(resp);
}

async function fetchPublicInfo(server: string): Promise<Record<string, unknown>> {
  const resp = await rawRequest(server, "", "/System/Info/Public", {}, "GET", null);
  if (!resp.ok) {
    throw new Error(
      "连不上 Emby 服务器（HTTP " + resp.status + "）：地址或端口可能不对。自签名的 https 证书目前不被插件运行时接受，可先用 http 或换成受信任的证书"
    );
  }
  return readJson<Record<string, unknown>>(resp);
}

async function serverNameOf(server: string): Promise<string> {
  try {
    const info = await fetchPublicInfo(server);
    return text(info["ServerName"]);
  } catch (err) {
    return "";
  }
}

async function loginWithPassword(server: string, user: string, pass: string): Promise<EmbyAuth> {
  const resp = await rawRequest(server, "", "/Users/AuthenticateByName", {}, "POST", {
    Username: user,
    Pw: pass,
  });
  if (!resp.ok) {
    if (resp.status === 401) {
      throw new Error("账号或密码不对（HTTP 401）。也可以改用 API 密钥连接：服务器地址 密钥");
    }
    throw await httpError(resp, "/Users/AuthenticateByName");
  }
  const out = await readJson<{ User?: { Id?: string; Name?: string }; AccessToken?: string }>(resp);
  const token = text(out.AccessToken);
  const userId = text(out.User && out.User.Id);
  if (!token || !userId) throw new Error("登录成功但服务器没有返回令牌");
  return {
    server,
    token,
    userId,
    userName: text(out.User && out.User.Name) || user,
    serverName: await serverNameOf(server),
  };
}

async function loginWithToken(server: string, token: string): Promise<EmbyAuth> {
  const resp = await rawRequest(server, token, "/Users/Me", {}, "GET", null);
  if (!resp.ok) {
    if (resp.status === 401 || resp.status === 403) throw new Error("API 密钥无效，或服务器不认这个密钥");
    throw await httpError(resp, "/Users/Me");
  }
  const me = await readJson<{ Id?: string; Name?: string }>(resp);
  const userId = text(me.Id);
  if (!userId) throw new Error("这个 API 密钥没有对应用户，请改用「服务器地址 用户名 密码」");
  return {
    server,
    token,
    userId,
    userName: text(me.Name),
    serverName: await serverNameOf(server),
  };
}

async function quickConnect(server: string): Promise<EmbyAuth> {
  const jar = cookieJar(pluginBase());
  const sameServer = normalizeServer(jar[SESSION_QC_SECRET] ? server : "");
  let secret = "";
  let code = "";
  if (sameServer && normalizeServer(jar[SESSION_SERVER] || sameServer) === server) {
    secret = text(jar[SESSION_QC_SECRET]);
    code = text(jar[SESSION_QC_CODE]);
  }

  if (secret) {
    const poll = await rawRequest(server, "", "/QuickConnect/Connect", { secret }, "GET", null);
    if (poll.ok) {
      const state = await readJson<{ Authenticated?: boolean }>(poll);
      if (state.Authenticated) {
        const resp = await rawRequest(server, "", "/Users/AuthenticateWithQuickConnect", {}, "POST", {
          Secret: secret,
        });
        if (!resp.ok) throw await httpError(resp, "/Users/AuthenticateWithQuickConnect");
        const out = await readJson<{ User?: { Id?: string; Name?: string }; AccessToken?: string }>(resp);
        const token = text(out.AccessToken);
        const userId = text(out.User && out.User.Id);
        if (!token || !userId) throw new Error("快速连接已授权，但服务器没有返回令牌");
        return {
          server,
          token,
          userId,
          userName: text(out.User && out.User.Name),
          serverName: await serverNameOf(server),
        };
      }
    }
  }

  if (!secret) {
    const init = await rawRequest(server, "", "/QuickConnect/Initiate", {}, "POST", {});
    if (!init.ok) throw await httpError(init, "/QuickConnect/Initiate");
    const out = await readJson<{ Secret?: string; Code?: string }>(init);
    secret = text(out.Secret);
    code = text(out.Code);
    if (!secret || !code) throw new Error("服务器没有给出快速连接代码，请改用「服务器地址 用户名 密码」");
    host.importCookie(
      [SESSION_QC_SECRET + "=" + encodeURIComponent(secret), SESSION_QC_CODE + "=" + encodeURIComponent(code)].join("; ")
    );
  }

  throw new Error(
    "已生成快速连接代码 " +
      code +
      "。请在 Emby 网页 → 设置 → 快速连接 里输入它并授权，然后回到这里再点一次「保存会话」即可完成连接"
  );
}

function looksLikeServer(raw: string): boolean {
  const value = text(raw).toLowerCase();
  if (!value) return false;
  if (/^[a-z][a-z0-9+.-]*:\/\//.test(value)) return true;
  if (/^(\d{1,3}\.){3}\d{1,3}(:\d+)?$/.test(value)) return true;
  if (value === "localhost" || value.indexOf("localhost:") === 0) return true;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(:\d+)?$/.test(value)) return true;
  return /^[a-z0-9][a-z0-9.-]*:\d+$/.test(value);
}

function isTokenLike(raw: string): boolean {
  return /^[A-Za-z0-9_-]{20,}$/.test(text(raw));
}

function firstText(obj: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = text(obj[key]);
    if (value) return value;
  }
  return "";
}

function parseConnection(rawInput: string): Creds {
  let source = text(rawInput);
  if (!source) throw new Error("请粘贴 Emby 连接信息：服务器地址 用户名 密码");
  if (/^cookie:/i.test(source)) source = source.slice(7).trim();

  if (source.charAt(0) === "{") {
    let obj: Record<string, unknown> = {};
    try {
      obj = JSON.parse(source) as Record<string, unknown>;
    } catch (err) {
      throw new Error("连接信息不是有效的 JSON");
    }
    const parsed = {
      server: normalizeServer(firstText(obj, ["server", "serverUrl", "baseUrl", "url", "host"])),
      user: firstText(obj, ["username", "user", "name"]),
      pass: firstText(obj, ["password", "pass", "pw"]),
      token: firstText(obj, ["apiKey", "api_key", "token"]),
    };
    return finishCreds(parsed);
  }

  const plain = source.replace(/\bemby:\/\//gi, "http://").replace(/\bembyserver:\/\//gi, "http://");
  let parts: string[] = [];
  if (plain.indexOf("|") >= 0) parts = plain.split("|");
  else if (/[\r\n]/.test(plain)) parts = plain.split(/[\r\n]+/);
  else if (plain.indexOf("\t") >= 0) parts = plain.split(/\t+/);
  else parts = plain.split(/\s+/);
  parts = parts.map((p) => p.trim()).filter((p) => p.length > 0);

  let server = "";
  let user = "";
  let pass = "";
  let token = "";

  for (let i = 0; i < parts.length; i++) {
    if (looksLikeServer(parts[i])) {
      server = parts.splice(i, 1)[0];
      break;
    }
  }
  if (server) {
    const inline = /^([a-z][a-z0-9+.-]*:\/\/)([^\/@]+)@(.+)$/i.exec(server);
    if (inline) {
      server = inline[1] + inline[3];
      const info = inline[2];
      const colon = info.indexOf(":");
      if (colon > 0) {
        user = safeDecode(info.slice(0, colon));
        pass = safeDecode(info.slice(colon + 1));
      } else {
        user = safeDecode(info);
      }
    }
  }

  const rest = parts.filter((p) => p.length > 0);
  if (!user && rest.length >= 2) {
    user = rest[0];
    pass = rest[1];
  } else if (!user && rest.length === 1) {
    if (isTokenLike(rest[0])) token = rest[0];
    else user = rest[0];
  } else if (user && !pass && rest.length === 1) {
    pass = rest[0];
  }
  return finishCreds({ server, user, pass, token });
}

function finishCreds(creds: Creds): Creds {
  let server = normalizeServer(creds.server);
  if (!server) {
    const previous = storedAuth();
    if (previous) server = previous.server;
  }
  if (!server) throw new Error("还需要服务器地址，例如：http://192.168.1.10:8096 admin 密码");
  const user = text(creds.user);
  const pass = text(creds.pass);
  const token = text(creds.token);
  if (!token && !user) return { server, token: "", user: "", pass: "" };
  if (!token && !pass) throw new Error("还需要密码，例如：http://192.168.1.10:8096 admin 密码");
  return { server, user, pass, token };
}

function imageURL(auth: EmbyAuth, item: EmbyItem, kind: string, width: number): string {
  let itemId = item.Id;
  let tag = "";
  if (kind === "Backdrop") {
    if (item.BackdropImageTags && item.BackdropImageTags.length > 0) {
      tag = text(item.BackdropImageTags[0]);
    } else if (item.ParentBackdropItemId && item.ParentBackdropImageTags && item.ParentBackdropImageTags.length > 0) {
      itemId = item.ParentBackdropItemId;
      tag = text(item.ParentBackdropImageTags[0]);
    }
  } else if (item.ImageTags) {
    tag = text(item.ImageTags[kind]);
  }
  if (!tag || !itemId) return "";
  return (
    auth.server +
    "/Items/" +
    encodeURIComponent(itemId) +
    "/Images/" +
    encodeURIComponent(kind) +
    buildQuery({ maxWidth: width, quality: 90, tag, api_key: auth.token })
  );
}

function itemKind(item: EmbyItem): string {
  const type = text(item.Type).toLowerCase();
  if (type === "series" || type === "season" || type === "boxset" || type === "episode") return "series";
  return "movie";
}

function runtimeText(ticks?: number): string {
  const minutes = Math.round((ticks || 0) / 600000000);
  if (minutes <= 0) return "";
  if (minutes < 60) return String(minutes) + " 分钟";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? String(hours) + " 小时 " + String(rest) + " 分" : String(hours) + " 小时";
}

function episodeBadge(item: EmbyItem): string {
  const season = item.ParentIndexNumber || 0;
  const number = item.IndexNumber || 0;
  if (season > 0 && number > 0) return "S" + pad2(season) + "E" + pad2(number);
  if (number > 0) return "第 " + String(number) + " 集";
  return "";
}

function peopleOf(item: EmbyItem, kind: string, limit: number): string[] {
  const out: string[] = [];
  const list = item.People || [];
  for (const person of list) {
    if (out.length >= limit) break;
    if (text(person.Type).toLowerCase() !== kind) continue;
    const name = text(person.Name);
    if (name) out.push(name);
  }
  return out;
}

function watchState(item: EmbyItem): string {
  const data = item.UserData || {};
  if (data.Played) return "已看完";
  if ((data.PlaybackPositionTicks || 0) > 0) return "看到 " + clockText((data.PlaybackPositionTicks || 0) / 10000000);
  return "";
}

function itemToCard(auth: EmbyAuth, item: EmbyItem): CatalogCard {
  const type = text(item.Type).toLowerCase();
  const remarks: string[] = [];
  if (type === "series") {
    const count = item.RecursiveItemCount || item.ChildCount || 0;
    if (count > 0) remarks.push("共 " + String(count) + " 集");
  } else if (type === "boxset") {
    const count = item.RecursiveItemCount || item.ChildCount || 0;
    if (count > 0) remarks.push(String(count) + " 部");
  } else if (type === "episode") {
    const badge = episodeBadge(item);
    if (badge) remarks.push(badge);
    const length = runtimeText(item.RunTimeTicks);
    if (length) remarks.push(length);
  } else {
    const length = runtimeText(item.RunTimeTicks);
    if (length) remarks.push(length);
    if (text(item.OfficialRating)) remarks.push(text(item.OfficialRating));
  }
  const state = watchState(item);
  if (state) remarks.push(state);

  return {
    id: item.Id,
    work_id: item.Id,
    title: text(item.Name) || "未命名",
    content_kind: itemKind(item),
    year: item.ProductionYear || 0,
    genres: (item.Genres || []).slice(0, 4),
    actors: peopleOf(item, "actor", 6),
    directors: peopleOf(item, "director", 3),
    poster_url: imageURL(auth, item, "Primary", IMAGE_WIDTH),
    backdrop_url: imageURL(auth, item, "Backdrop", 1280),
    remarks: remarks.join(" · "),
    description: text(item.Overview),
    score: item.CommunityRating ? Number(item.CommunityRating).toFixed(1) : "",
    playable: true,
  };
}

function episodeCard(auth: EmbyAuth, item: EmbyItem): CatalogCard {
  if (text(item.Type).toLowerCase() !== "episode" || !item.SeriesId) return itemToCard(auth, item);
  const card = itemToCard(auth, item);
  card.id = item.SeriesId;
  card.work_id = item.SeriesId;
  card.title = text(item.SeriesName) || text(item.Name) || card.title;
  card.content_kind = "series";
  const badge = episodeBadge(item);
  const name = text(item.Name);
  const state = watchState(item);
  card.remarks = [badge, name, state].filter((part) => part.length > 0).join(" · ");
  return card;
}

async function queryItems(auth: EmbyAuth, q: ItemsQuery): Promise<EmbyPage> {
  return apiJSON<EmbyPage>(
    auth,
    "/Users/" + encodeURIComponent(auth.userId) + "/Items",
    {
      ParentId: q.parentId || "",
      IncludeItemTypes: q.includeTypes && q.includeTypes.length > 0 ? q.includeTypes.join(",") : "",
      Recursive: q.recursive ? "true" : "false",
      SortBy: q.sortBy || "",
      SortOrder: q.sortOrder || "",
      StartIndex: q.startIndex && q.startIndex > 0 ? q.startIndex : "",
      Limit: q.limit && q.limit > 0 ? q.limit : "",
      SearchTerm: q.searchTerm || "",
      Filters: q.filters && q.filters.length > 0 ? q.filters.join(",") : "",
      Genres: q.genres || "",
      Years: q.years || "",
      Fields: ITEM_FIELDS,
      ImageTypeLimit: 1,
      EnableImageTypes: "Primary,Backdrop,Thumb",
    },
    "GET"
  );
}

async function getItem(auth: EmbyAuth, itemId: string): Promise<EmbyItem> {
  return apiJSON<EmbyItem>(
    auth,
    "/Users/" + encodeURIComponent(auth.userId) + "/Items/" + encodeURIComponent(itemId),
    { Fields: ITEM_FIELDS },
    "GET"
  );
}

async function listSeasons(auth: EmbyAuth, seriesId: string): Promise<EmbyItem[]> {
  const resp = await apiJSON<{ Items?: EmbyItem[] }>(
    auth,
    "/Shows/" + encodeURIComponent(seriesId) + "/Seasons",
    { UserId: auth.userId, Fields: "ItemCounts,Overview" },
    "GET"
  );
  return resp.Items || [];
}

async function listEpisodes(auth: EmbyAuth, seriesId: string, seasonId: string): Promise<EmbyItem[]> {
  const resp = await apiJSON<{ Items?: EmbyItem[] }>(
    auth,
    "/Shows/" + encodeURIComponent(seriesId) + "/Episodes",
    { UserId: auth.userId, SeasonId: seasonId || "", Fields: ITEM_FIELDS },
    "GET"
  );
  const items = (resp.Items || []).slice().sort((a, b) => {
    const sa = a.ParentIndexNumber || 0;
    const sb = b.ParentIndexNumber || 0;
    if (sa !== sb) return sa - sb;
    return (a.IndexNumber || 0) - (b.IndexNumber || 0);
  });
  return items.slice(0, MAX_EPISODES);
}

async function listViews(auth: EmbyAuth): Promise<EmbyView[]> {
  const resp = await apiJSON<{ Items?: EmbyView[] }>(
    auth,
    "/Users/" + encodeURIComponent(auth.userId) + "/Views",
    { Fields: "RecursiveItemCount,ChildCount" },
    "GET"
  );
  return resp.Items || [];
}

async function listGenres(auth: EmbyAuth, parentId: string): Promise<string[]> {
  try {
    const resp = await apiJSON<{ Items?: Array<{ Name?: string }> }>(
      auth,
      "/Genres",
      { ParentId: parentId, UserId: auth.userId, SortBy: "SortName", SortOrder: "Ascending", Limit: 24 },
      "GET"
    );
    const out: string[] = [];
    for (const item of resp.Items || []) {
      const name = text(item.Name);
      if (name) out.push(name);
    }
    return out;
  } catch (err) {
    return [];
  }
}

function encodeToken(parts: TokenParts): string {
  return [
    parts.kind,
    parts.itemId,
    parts.seriesId,
    String(parts.index || 0),
    String(parts.season || 0),
    encodeURIComponent(parts.title || ""),
  ].join("|");
}

function decodeToken(raw: string): TokenParts {
  const pieces = text(raw).split("|");
  return {
    kind: text(pieces[0]) || "movie",
    itemId: text(pieces[1]),
    seriesId: text(pieces[2]),
    index: Number(pieces[3] || 0) || 0,
    season: Number(pieces[4] || 0) || 0,
    title: safeDecode(pieces[5] || ""),
  };
}

function parseVariant(raw: string): VariantRef {
  const value = text(raw);
  if (value.indexOf("season|") === 0) {
    const pieces = value.split("|");
    return { kind: "season", itemId: text(pieces[1]), seriesId: text(pieces[1]), seasonId: text(pieces[2]) };
  }
  return { kind: "item", itemId: value, seriesId: "", seasonId: "" };
}

function makeEpisodeToken(item: EmbyItem, seriesId: string, index: number): string {
  return encodeToken({
    kind: "episode",
    itemId: item.Id,
    seriesId: text(item.SeriesId) || seriesId,
    index,
    season: item.ParentIndexNumber || 0,
    title: text(item.Name),
  });
}

function movieToken(item: EmbyItem, index: number): string {
  return encodeToken({
    kind: "movie",
    itemId: item.Id,
    seriesId: "",
    index,
    season: 0,
    title: text(item.Name),
  });
}

function absoluteURL(server: string, raw: string): string {
  const value = text(raw);
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  return server + (value.charAt(0) === "/" ? value : "/" + value);
}

function withToken(url: string, token: string): string {
  if (!url) return "";
  if (/[?&]api_key=/i.test(url)) return url;
  return url + (url.indexOf("?") >= 0 ? "&" : "?") + "api_key=" + encodeURIComponent(token);
}

function containerKind(container: string): string {
  const value = text(container).toLowerCase();
  if (value.indexOf("m3u8") >= 0) return "m3u8";
  if (value === "ts" || value === "m2ts" || value === "mpegts") return "ts";
  if (value === "mkv" || value === "matroska") return "mkv";
  if (value === "webm") return "webm";
  if (value === "mp4" || value === "m4v" || value === "mov") return "mp4";
  if (value === "avi") return "avi";
  if (value === "wmv") return "wmv";
  if (value === "flv") return "flv";
  return "mp4";
}

function qualitySuffix(source: EmbyMediaSource): string {
  const streams = source.MediaStreams || [];
  const parts: string[] = [];
  let width = 0;
  let height = 0;
  let codec = "";
  let bitrate = source.Bitrate || 0;
  for (const stream of streams) {
    if (text(stream.Type).toLowerCase() !== "video") continue;
    width = stream.Width || 0;
    height = stream.Height || 0;
    codec = text(stream.Codec);
    if (!bitrate) bitrate = stream.BitRate || 0;
    break;
  }
  if (width > 0 && height > 0) parts.push(String(width) + "×" + String(height));
  if (codec) parts.push(codec.toUpperCase());
  if (bitrate > 0) parts.push((bitrate / 1000000).toFixed(1) + " Mbps");
  return parts.join(" · ");
}

function staticStreamURL(auth: EmbyAuth, itemId: string, sourceId: string): string {
  return (
    auth.server +
    "/Videos/" +
    encodeURIComponent(itemId) +
    "/stream" +
    buildQuery({ static: "true", MediaSourceId: sourceId, api_key: auth.token })
  );
}

async function playbackInfo(auth: EmbyAuth, itemId: string): Promise<PlaybackInfoResponse | null> {
  try {
    return await apiJSON<PlaybackInfoResponse>(
      auth,
      "/Items/" + encodeURIComponent(itemId) + "/PlaybackInfo",
      { UserId: auth.userId },
      "POST",
      {
        UserId: auth.userId,
        StartTimeTicks: 0,
        IsPlayback: true,
        AutoOpenLiveStream: true,
        MaxStreamingBitrate: 200000000,
        DeviceProfile: DEVICE_PROFILE,
      }
    );
  } catch (err) {
    return null;
  }
}

function buildLines(auth: EmbyAuth, itemId: string, info: PlaybackInfoResponse | null): LineOption[] {
  const sources = info && info.MediaSources ? info.MediaSources : [];
  const lines: LineOption[] = [];
  const used = new Set<string>();

  const pushSource = (source: EmbyMediaSource | null, index: number) => {
    const sourceId = source ? text(source.Id) : "";
    const url =
      source && text(source.DirectStreamUrl)
        ? withToken(absoluteURL(auth.server, text(source.DirectStreamUrl)), auth.token)
        : staticStreamURL(auth, itemId, sourceId);
    if (!url || used.has(url)) return;
    used.add(url);
    const quality = source ? qualitySuffix(source) : "";
    const provider = index === 0 ? "direct" : "direct-" + String(index + 1);
    const sourceName = source && sources.length > 1 ? text(source.Name) : "";
    lines.push({
      id: provider,
      provider_id: provider,
      label: ["原片直连", sourceName, quality].filter((part) => part.length > 0).join(" · "),
      url,
      url_kind: containerKind(source ? text(source.Container) : ""),
      resolve_required: false,
      preference_weight: 100 - index,
      quality,
    });
  };

  if (sources.length === 0) {
    pushSource(null, 0);
  } else {
    for (let i = 0; i < sources.length; i++) pushSource(sources[i], i);
  }

  for (const source of sources) {
    const transcode = text(source.TranscodingUrl);
    if (!transcode) continue;
    const url = withToken(absoluteURL(auth.server, transcode), auth.token);
    if (!url || used.has(url)) continue;
    used.add(url);
    lines.push({
      id: "transcode",
      provider_id: "transcode",
      label: "服务器转码 · HLS",
      url,
      url_kind: "m3u8",
      resolve_required: false,
      preference_weight: 40,
      quality: "HLS",
    });
    break;
  }
  return lines;
}

function chooseLine(lines: LineOption[], preferredProviderId: string): LineOption {
  const preferred = text(preferredProviderId).toLowerCase();
  if (preferred) {
    for (const line of lines) {
      if (text(line.provider_id).toLowerCase() === preferred || text(line.id).toLowerCase() === preferred) {
        return line;
      }
    }
  }
  return lines[0];
}

function sortFilters(): FilterGroup {
  return {
    key: "sort",
    label: "排序",
    options: [
      { value: "recent", label: "最近添加" },
      { value: "name", label: "名称" },
      { value: "rating", label: "评分" },
      { value: "year", label: "年份" },
      { value: "runtime", label: "时长" },
    ],
  };
}

function statusFilters(): FilterGroup {
  return {
    key: "status",
    label: "观看状态",
    options: [
      { value: "", label: "全部" },
      { value: "unplayed", label: "未看" },
      { value: "inprogress", label: "在看" },
      { value: "played", label: "已看" },
      { value: "favorite", label: "收藏" },
    ],
  };
}

function staticChannels(): ChannelSpec[] {
  return [
    { id: "home", title: "首页", kind: "shelves" },
    { id: "library", title: "全部影片", kind: "grid", filters: [statusFilters(), sortFilters()] },
    { id: "favorites", title: "我的收藏", kind: "grid", filters: [sortFilters()] },
  ];
}

function libraryChannel(view: EmbyView, genres: string[]): ChannelSpec {
  const filters: FilterGroup[] = [statusFilters()];
  if (genres.length > 0) {
    const options = [{ value: "", label: "全部类型" }];
    for (const genre of genres) options.push({ value: genre, label: genre });
    filters.push({ key: "genre", label: "类型", options });
  }
  filters.push(sortFilters());
  return { id: "lib_" + view.Id, title: text(view.Name) || "媒体库", kind: "grid", filters };
}

async function dynamicChannels(): Promise<ChannelSpec[]> {
  const auth = storedAuth();
  if (!auth) return staticChannels();
  const cacheKey = auth.server + "|" + auth.userId;
  if (viewCache && viewCache.key === cacheKey && host.nowMillis() - viewCache.at < VIEWS_TTL_MS) {
    return viewCache.channels;
  }
  try {
    const views = await listViews(auth);
    const usable: EmbyView[] = [];
    for (const view of views) {
      const type = text(view.CollectionType).toLowerCase();
      if (type === "music" || type === "photos" || type === "livetv" || type === "playlists" || type === "channels") {
        continue;
      }
      usable.push(view);
      if (usable.length >= MAX_LIBRARY_CHANNELS) break;
    }
    const channels: ChannelSpec[] = [{ id: "home", title: "首页", kind: "shelves" }];
    const genreLists = await Promise.all(usable.map((view) => listGenres(auth, view.Id)));
    for (let i = 0; i < usable.length; i++) {
      channels.push(libraryChannel(usable[i], genreLists[i]));
    }
    channels.push({ id: "library", title: "全部影片", kind: "grid", filters: [statusFilters(), sortFilters()] });
    channels.push({ id: "favorites", title: "我的收藏", kind: "grid", filters: [sortFilters()] });
    viewCache = { key: cacheKey, at: host.nowMillis(), views: usable, channels };
    return channels;
  } catch (err) {
    if (viewCache && viewCache.key === cacheKey) return viewCache.channels;
    return staticChannels();
  }
}

export async function channels(): Promise<ChannelSpec[]> {
  return dynamicChannels();
}

export async function importCookie(raw: string): Promise<void> {
  const creds = parseConnection(raw);
  // Reuse the saved session when the box is submitted without new credentials.
  if (!creds.token && !creds.user) {
    const auth = await quickConnect(creds.server);
    persistAuth(auth);
    return;
  }
  const auth = creds.user ? await loginWithPassword(creds.server, creds.user, creds.pass) : await loginWithToken(creds.server, creds.token);
  persistAuth(auth);
  viewCache = null;
}

export async function logout(): Promise<void> {
  host.clearCookies();
  viewCache = null;
}

export async function authStatus(): Promise<AuthInfo> {
  const auth = storedAuth();
  if (!auth) return { signed_in: false };
  const serverLabel = auth.serverName || auth.server.replace(/^https?:\/\//i, "");
  const nickname = auth.userName ? auth.userName + " · " + serverLabel : serverLabel;
  return { signed_in: true, user_id: auth.userId, nickname };
}

interface ShelfDef {
  id: string;
  title: string;
  subtitle: string;
  load: () => Promise<EmbyItem[]>;
}

export async function homeFeed(_cursor: string): Promise<HomeFeed> {
  const auth = requireAuth();
  const shelves: ShelfDef[] = [
    {
      id: "resume",
      title: "继续观看",
      subtitle: "看到一半的电影与剧集",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Episode"],
          filters: ["IsResumed"],
          sortBy: "DatePlayed",
          sortOrder: "Descending",
          limit: 16,
        });
        return page.Items || [];
      },
    },
    {
      id: "nextup",
      title: "接下来",
      subtitle: "剧集还没看的下一集",
      load: async () => {
        const resp = await apiJSON<{ Items?: EmbyItem[] }>(
          auth,
          "/Shows/NextUp",
          { UserId: auth.userId, Limit: 16, Fields: ITEM_FIELDS, EnableImageTypes: "Primary,Backdrop,Thumb" },
          "GET"
        );
        return resp.Items || [];
      },
    },
    {
      id: "latest",
      title: "最新入库",
      subtitle: "服务器最近添加的电影与剧集",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Series"],
          sortBy: "DateCreated",
          sortOrder: "Descending",
          limit: 16,
        });
        return page.Items || [];
      },
    },
    {
      id: "favorites",
      title: "我的收藏",
      subtitle: "在 Emby 里标了收藏的影片",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Series"],
          filters: ["IsFavorite"],
          sortBy: "DateCreated",
          sortOrder: "Descending",
          limit: 16,
        });
        return page.Items || [];
      },
    },
    {
      id: "toprated",
      title: "高分片单",
      subtitle: "库里评分最高的电影",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie"],
          sortBy: "CommunityRating",
          sortOrder: "Descending",
          limit: 12,
        });
        const items = page.Items || [];
        return items.filter((item) => (item.CommunityRating || 0) > 0);
      },
    },
  ];

  if (!viewCache || viewCache.views.length === 0) {
    try {
      await dynamicChannels();
    } catch (err) {
      // Library shelves are optional; the core shelves already cover the home page.
    }
  }
  const libraries = viewCache ? viewCache.views.slice(0, 3) : [];
  for (const view of libraries) {
    shelves.push({
      id: "lib_" + view.Id,
      title: text(view.Name) || "媒体库",
      subtitle: "这个库最近添加的内容",
      load: async () => {
        const page = await queryItems(auth, {
          parentId: view.Id,
          recursive: true,
          includeTypes: ["Movie", "Series", "BoxSet"],
          sortBy: "DateCreated",
          sortOrder: "Descending",
          limit: 12,
        });
        return page.Items || [];
      },
    });
  }

  let firstError: Error | null = null;
  const results = await Promise.all(
    shelves.map(async (shelf) => {
      try {
        const items = await shelf.load();
        return { shelf, items };
      } catch (err) {
        if (!firstError) firstError = err instanceof Error ? err : new Error(String(err));
        return { shelf, items: [] as EmbyItem[] };
      }
    })
  );

  const sections: FeedSection[] = [];
  for (const result of results) {
    if (result.items.length === 0) continue;
    sections.push({
      id: result.shelf.id,
      type: "emby_shelf",
      title: result.shelf.title,
      subtitle: result.shelf.subtitle,
      cards: result.items.slice(0, 16).map((item) => episodeCard(auth, item)),
    });
  }
  if (sections.length === 0 && firstError) throw firstError;
  return { sections, has_more: false };
}

function sortParams(raw: string): { by: string; order: string } {
  switch (text(raw).toLowerCase()) {
    case "name":
      return { by: "SortName", order: "Ascending" };
    case "rating":
      return { by: "CommunityRating", order: "Descending" };
    case "year":
      return { by: "ProductionYear", order: "Descending" };
    case "runtime":
      return { by: "Runtime", order: "Descending" };
    default:
      return { by: "DateCreated", order: "Descending" };
  }
}

function includeTypesFor(kind: string): string[] {
  switch (text(kind).toLowerCase()) {
    case "movie":
      return ["Movie"];
    case "series":
      return ["Series"];
    case "boxset":
      return ["BoxSet"];
    default:
      return ["Movie", "Series", "BoxSet"];
  }
}

function filterList(status: string, favoritesOnly: boolean): string[] {
  const out: string[] = [];
  const add = (value: string) => {
    if (out.indexOf(value) < 0) out.push(value);
  };
  if (favoritesOnly) add("IsFavorite");
  switch (text(status).toLowerCase()) {
    case "unplayed":
      add("IsUnplayed");
      break;
    case "played":
      add("IsPlayed");
      break;
    case "inprogress":
      add("IsResumable");
      break;
    case "favorite":
      add("IsFavorite");
      break;
    default:
      break;
  }
  return out;
}

export async function browseCatalog(q: BrowseQuery): Promise<BrowsePage> {
  const auth = requireAuth();
  const page = Math.max(1, Number(q.page || 1));
  const limit = Math.min(MAX_LIMIT, Math.max(1, Number(q.limit || 24)));
  const start = (page - 1) * limit;
  const filters = q.filters || {};
  const channel = text(q.kind).toLowerCase();
  const search = text(q.query).trim();

  if (search) {
    const result = await queryItems(auth, {
      recursive: true,
      searchTerm: search,
      includeTypes: ["Movie", "Series", "BoxSet"],
      sortBy: "SortName",
      sortOrder: "Ascending",
      startIndex: start,
      limit,
    });
    const cards = (result.Items || []).map((item) => itemToCard(auth, item));
    return { cards, page, has_more: start + cards.length < (result.TotalRecordCount || 0) };
  }

  let parentId = "";
  let includeTypes = includeTypesFor(text(filters.kind));
  if (channel.indexOf("lib_") === 0) {
    parentId = channel.slice(4);
  } else if (channel === "favorites") {
    includeTypes = ["Movie", "Series", "BoxSet"];
  }
  const sort = sortParams(text(filters.sort) || text(q.sort));
  const activeFilters = filterList(text(filters.status), channel === "favorites");
  const genre = text(filters.genre).trim() || text(q.genre).trim();
  const year = text(q.year).trim();

  const result = await queryItems(auth, {
    parentId,
    recursive: true,
    includeTypes,
    filters: activeFilters,
    genres: genre,
    years: year,
    sortBy: sort.by,
    sortOrder: sort.order,
    startIndex: start,
    limit,
  });
  const cards = (result.Items || []).map((item) => itemToCard(auth, item));
  return { cards, page, has_more: start + cards.length < (result.TotalRecordCount || 0) };
}

export async function suggest(prefix: string): Promise<Suggestion[]> {
  const auth = storedAuth();
  const query = text(prefix);
  if (!auth || query.length === 0) return [];
  try {
    const result = await queryItems(auth, {
      recursive: true,
      searchTerm: query,
      includeTypes: ["Movie", "Series", "BoxSet"],
      sortBy: "SortName",
      sortOrder: "Ascending",
      limit: 8,
    });
    return (result.Items || []).slice(0, 8).map((item) => {
      const type = text(item.Type).toLowerCase();
      const label = type === "series" ? "剧集" : type === "boxset" ? "合集" : "电影";
      const subtitle = [item.ProductionYear ? String(item.ProductionYear) : "", label]
        .filter((part) => part.length > 0)
        .join(" · ");
      return { label: text(item.Name), subtitle, variant_id: item.Id, playable: true };
    });
  } catch (err) {
    return [];
  }
}

export async function detail(variantID: string): Promise<WorkDetail> {
  const auth = requireAuth();
  const ref = parseVariant(variantID);
  const item = await getItem(auth, ref.kind === "season" ? ref.seriesId : ref.itemId);
  const card = itemToCard(auth, item);
  const type = text(item.Type).toLowerCase();

  let description = text(item.Overview);
  let total = 1;
  let current = 1;
  const variants: SeasonVariant[] = [];

  if (type === "series") {
    total = item.RecursiveItemCount || item.ChildCount || 0;
    current = total;
    const seasons = await listSeasons(auth, item.Id);
    for (const season of seasons) {
      const count = season.RecursiveItemCount || season.ChildCount || 0;
      variants.push({
        id: "season|" + item.Id + "|" + season.Id,
        title: text(season.Name) || "第 " + String(season.IndexNumber || 1) + " 季",
        season: season.IndexNumber ? String(season.IndexNumber) : "",
        remarks: count > 0 ? String(count) + " 集" : "",
      });
    }
  } else if (type === "boxset") {
    total = item.RecursiveItemCount || item.ChildCount || 0;
    current = total;
  }

  if (ref.kind === "season" && ref.seasonId) {
    try {
      const season = await getItem(auth, ref.seasonId);
      if (text(season.Overview)) description = text(season.Overview);
      const count = season.RecursiveItemCount || season.ChildCount || 0;
      if (count > 0) {
        total = count;
        current = count;
      }
    } catch (err) {
      // A season that cannot be read still renders its series.
    }
  }

  let progress = "";
  const position = item.UserData && item.UserData.PlaybackPositionTicks ? Number(item.UserData.PlaybackPositionTicks) : 0;
  if (position > 0 && item.RunTimeTicks) {
    progress = "上次看到 " + clockText(position / 10000000) + " / " + clockText((item.RunTimeTicks || 0) / 10000000);
  }
  if (!progress && total > 0 && (type === "series" || type === "boxset")) {
    progress = "共 " + String(total) + (type === "boxset" ? " 部" : " 集");
  }
  if (!progress && item.UserData && item.UserData.Played) progress = "已看完";

  return {
    card,
    description,
    current_episode_count: current,
    total_episode_count: total,
    episode_progress_text: progress,
    variants,
  };
}

function toEpisodeItem(item: EmbyItem, seriesId: string, index: number): EpisodeItem {
  const season = item.ParentIndexNumber || 0;
  const number = item.IndexNumber || index + 1;
  const parts: string[] = [];
  if (season > 0) parts.push("S" + pad2(season));
  if (number > 0) parts.push("E" + pad2(number));
  return {
    id: item.Id,
    number,
    track: season > 0 ? "第 " + String(season) + " 季" : "",
    key: parts.join(""),
    title: text(item.Name) || "第 " + String(number) + " 集",
    token: makeEpisodeToken(item, seriesId, index + 1),
  };
}

async function collectEpisodes(auth: EmbyAuth, ref: VariantRef): Promise<EpisodeItem[]> {
  if (ref.kind === "season") {
    const list = await listEpisodes(auth, ref.seriesId, ref.seasonId);
    return list.map((item, index) => toEpisodeItem(item, ref.seriesId, index));
  }
  const item = await getItem(auth, ref.itemId);
  const type = text(item.Type).toLowerCase();
  if (type === "series") {
    const list = await listEpisodes(auth, item.Id, "");
    return list.map((entry, index) => toEpisodeItem(entry, item.Id, index));
  }
  if (type === "boxset") {
    const page = await queryItems(auth, {
      parentId: item.Id,
      recursive: false,
      sortBy: "SortName",
      sortOrder: "Ascending",
      limit: 500,
    });
    const children = page.Items || [];
    return children.map((child, index) => ({
      id: child.Id,
      number: index + 1,
      title: text(child.Name) || "第 " + String(index + 1) + " 部",
      token: movieToken(child, index + 1),
    }));
  }
  return [{ id: item.Id, number: 1, title: "正片", token: movieToken(item, 1) }];
}

export async function episodes(variantID: string, offset: number, limit: number): Promise<EpisodePage> {
  const auth = requireAuth();
  const ref = parseVariant(variantID);
  const start = Math.max(0, Number(offset || 0));
  const size = Math.min(MAX_LIMIT, Math.max(1, Number(limit || 30)));
  const items = await collectEpisodes(auth, ref);
  const slice = items.slice(start, start + size);
  return {
    episodes: slice,
    offset: start,
    limit: size,
    total_count: items.length,
    has_more: start + slice.length < items.length,
  };
}

export async function allEpisodes(variantID: string): Promise<EpisodeItem[]> {
  const auth = requireAuth();
  return collectEpisodes(auth, parseVariant(variantID));
}

export async function resolveEpisode(episodeToken: string): Promise<EpisodeResolve> {
  const auth = requireAuth();
  const token = decodeToken(episodeToken);
  if (!token.itemId) throw new Error("这条没有可播放的地址，请回到详情页重新点播");

  const info = await playbackInfo(auth, token.itemId);
  const lines = buildLines(auth, token.itemId, info);
  if (lines.length === 0) throw new Error("服务器没有给出这个条目的播放地址");

  let previous = "";
  let next = "";
  if (token.kind === "episode" && token.seriesId) {
    try {
      const list = await listEpisodes(auth, token.seriesId, "");
      let found = -1;
      for (let i = 0; i < list.length; i++) {
        if (list[i].Id === token.itemId) {
          found = i;
          break;
        }
      }
      if (found > 0) previous = makeEpisodeToken(list[found - 1], token.seriesId, found);
      if (found >= 0 && found + 1 < list.length) next = makeEpisodeToken(list[found + 1], token.seriesId, found + 2);
    } catch (err) {
      previous = "";
      next = "";
    }
  }

  return {
    episode_id: token.itemId,
    episode_token: episodeToken,
    display_name: token.title,
    episode_number: token.index || 1,
    prev_episode_token: previous,
    next_episode_token: next,
    lines,
  };
}

export async function resolveLine(ticket: string): Promise<LineOption> {
  const auth = requireAuth();
  const pieces = text(ticket).split("|");
  const itemId = text(pieces[0]);
  const provider = text(pieces[1]);
  if (!itemId) throw new Error("线路票据无效，请重新打开这个条目");
  const info = await playbackInfo(auth, itemId);
  const lines = buildLines(auth, itemId, info);
  if (lines.length === 0) throw new Error("服务器没有给出这个条目的播放地址");
  return chooseLine(lines, provider);
}

export async function resolvePlayable(episodeToken: string, preferredProviderId: string): Promise<ResolvedStream> {
  const auth = requireAuth();
  const resolved = await resolveEpisode(episodeToken);
  const line = chooseLine(resolved.lines, preferredProviderId);
  if (!line || !line.url) throw new Error("这条线路没有可用的播放地址");
  return {
    stream_url: line.url,
    url_kind: line.url_kind,
    is_live: false,
    provider_id: line.provider_id,
    label: line.label,
    headers: {
      "User-Agent": USER_AGENT,
      "X-Emby-Token": auth.token,
    },
    sniff_container_magic: true,
    episode_id: resolved.episode_id,
    episode_token: episodeToken,
    display_name: resolved.display_name,
    next_episode_token: resolved.next_episode_token,
    lines: resolved.lines,
  };
}

const STOP_WORDS = [
  "帮我",
  "我要",
  "我想",
  "想看",
  "想找",
  "找一下",
  "找找",
  "找一部",
  "找点",
  "推荐",
  "有没有",
  "有什么",
  "什么",
  "那种",
  "类似",
  "关于",
  "一部",
  "一个",
  "几个",
  "那个",
  "这部",
  "电视剧",
  "电影",
  "影片",
  "片子",
  "动漫",
  "综艺",
  "短剧",
  "合集",
  "资源",
  "片名",
  "剧情",
  "主角",
  "主演",
  "讲的",
  "讲的是",
  "的",
  "和",
  "与",
  "在",
  "里",
  "看的",
  "看点",
  "高分",
  "好看",
  "一下",
  "吧",
  "吗",
  "呢",
];

function keywordsOf(prompt: string): string[] {
  let source = text(prompt).toLowerCase();
  source = source.replace(/[，。、！？；：,.!?;:()（）【】\[\]"'“”‘’…—\-~～/\\|]/g, " ");
  for (const word of STOP_WORDS) source = source.split(word).join(" ");
  const out: string[] = [];
  for (const token of source.split(/\s+/)) {
    const value = token.trim();
    if (value.length < 2 && !/[\u4e00-\u9fff]/.test(value)) continue;
    if (!value) continue;
    if (out.indexOf(value) < 0) out.push(value);
  }
  return out;
}

export async function aiSearch(prompt: string, emitDelta?: (chunk: string) => void): Promise<AISearchResult> {
  const auth = requireAuth();
  const emit = (chunk: string) => {
    if (emitDelta) emitDelta(chunk);
  };
  const keywords = keywordsOf(prompt);
  if (keywords.length === 0) {
    emit("给我一个片名、演员或剧情关键词，我就在你的 Emby 库里翻一遍。");
    return { answer: "没有可用的关键词。", cards: [] };
  }

  emit("在你的 Emby 库里查找「" + keywords.join(" ") + "」…");
  const seen = new Set<string>();
  const cards: CatalogCard[] = [];
  for (const keyword of keywords.slice(0, 3)) {
    try {
      const page = await queryItems(auth, {
        recursive: true,
        searchTerm: keyword,
        includeTypes: ["Movie", "Series", "BoxSet"],
        sortBy: "CommunityRating",
        sortOrder: "Descending",
        limit: 12,
      });
      for (const item of page.Items || []) {
        if (seen.has(item.Id)) continue;
        seen.add(item.Id);
        cards.push(itemToCard(auth, item));
      }
    } catch (err) {
      // Keep the matches already found; a failing keyword should not blank the answer.
    }
    if (cards.length >= 12) break;
  }

  if (cards.length === 0) {
    const answer = "库里没有匹配「" + keywords.join(" ") + "」的内容。这个搜索走 Emby 自己的索引，换个片名或演员名更准。";
    emit(answer);
    return { answer, cards };
  }
  const titles = cards.slice(0, 6).map((card) => card.title).join("、");
  const answer =
    "找到 " + String(cards.length) + " 部： " + titles + (cards.length > 6 ? " 等" : "") + "。点封面直接进详情。";
  emit(answer);
  return { answer, cards: cards.slice(0, 12) };
}

export async function danmaku(_episodeID: string): Promise<Array<{ time_ms: number; text: string; color: number; mode: number }>> {
  return [];
}
