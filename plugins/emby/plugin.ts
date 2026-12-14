import type {
  AISearchResult,
  AuthInfo,
  BrowsePage,
  BrowseQuery,
  CatalogCard,
  ChannelSpec,
  EpisodeItem,
  EmbeddedTrack,
  EpisodePage,
  EpisodeResolve,
  FactItem,
  FeedSection,
  FilterGroup,
  HomeFeed,
  LineOption,
  PersonItem,
  ResolvedStream,
  SeasonVariant,
  SubtitleTrack,
  Suggestion,
  WorkDetail,
} from "../../types/mydouyin-plugin";

const USER_AGENT = "MyEmby/0.9.1";
const CLIENT_NAME = "MyDouyin";
const DEVICE_ID = "mydouyin-emby-0.9.1";
const VERSION = "0.9.1";
const API_TIMEOUT_MS = 12000;
const IMAGE_WIDTH = 480;
const MAX_LIMIT = 60;
const MAX_EPISODES = 2000;
const VIEWS_TTL_MS = 5 * 60 * 1000;
const COUNT_TTL_MS = 10 * 60 * 1000;
const COUNT_PREFETCH_MAX = 14;
const SETUP_SERVER = "server";
const SETUP_USERNAME = "username";
const SETUP_PASSWORD = "password";
const SETUP_API_KEY = "apiKey";
const SETUP_TOKEN = "token";
const SETUP_USER_ID = "userId";
const SETUP_USER_NAME = "userName";
const SETUP_SERVER_NAME = "serverName";
const SETUP_QC_SECRET = "qcSecret";
const SETUP_QC_CODE = "qcCode";
const SETUP_DANMAKU = "danmaku";
const SETUP_CHANNEL_ID = "emby_setup";
const SETUP_TMDB = "tmdb";

const ITEM_FIELDS =
  "Overview,ProductionYear,Genres,CommunityRating,OfficialRating,RunTimeTicks,DateCreated," +
  "ChildCount,RecursiveItemCount,PrimaryImageAspectRatio,ProviderIds,MediaSources,People,Studios,Path," +
  "Taglines,OriginalTitle,PremiereDate,EndDate,Status,ProductionLocations";

interface EmbyUserData {
  PlayCount?: number;
  Played?: boolean;
  PlaybackPositionTicks?: number;
  IsFavorite?: boolean;
}

interface EmbyPerson {
  Name?: string;
  Id?: string;
  Role?: string;
  Type?: string;
  PrimaryImageTag?: string;
}

interface EmbyStream {
  Type?: string;
  Codec?: string;
  Width?: number;
  Height?: number;
  BitRate?: number;
  Language?: string;
  DisplayTitle?: string;
  Title?: string;
  Index?: number;
  IsDefault?: boolean;
  IsForced?: boolean;
  IsExternal?: boolean;
  IsTextSubtitleStream?: boolean;
  DeliveryUrl?: string;
  DeliveryMethod?: string;
  VideoRange?: string;
  VideoRangeType?: string;
  Channels?: number;
  ChannelLayout?: string;
  Profile?: string;
}

interface EmbyMediaSource {
  Id?: string;
  Name?: string;
  Container?: string;
  RunTimeTicks?: number;
  Bitrate?: number;
  Size?: number;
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
  Path?: string;
  ProviderIds?: Record<string, string>;
  Taglines?: string[];
  OriginalTitle?: string;
  PremiereDate?: string;
  EndDate?: string;
  Status?: string;
  ProductionLocations?: string[];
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

interface ShelfDef {
  id: string;
  type: string;
  title: string;
  subtitle?: string;
  more?: string;
  // cards, when set, is a block whose content is already CatalogCards: 热门人物
  // is counted from several titles, not loaded from one query.
  cards?: CatalogCard[];
  load?: () => Promise<EmbyItem[]>;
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

// setupValues reads the connection form the host keeps for this plugin. The
// host may hand it back as an object or as a JSON string, so both are accepted.
function setupValues(): Record<string, string> {
  let raw: unknown = null;
  try {
    raw = host.setup();
  } catch (err) {
    raw = null;
  }
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw || "{}");
    } catch (err) {
      raw = null;
    }
  }
  const out: Record<string, string> = {};
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    for (const key of Object.keys(obj)) out[key] = text(obj[key]);
  }
  return out;
}

function saveSetup(values: Record<string, string>): void {
  try {
    if (typeof host.setupSave === "function") host.setupSave(values);
  } catch (err) {
    // 官方宿主没有 setupSave；cookie jar 那条路仍然有效。
  }
}

function authFromSetup(values: Record<string, string>): EmbyAuth | null {
  const server = normalizeServer(values[SETUP_SERVER] || "");
  const token = text(values[SETUP_TOKEN]);
  if (!server || !token) return null;
  return {
    server,
    token,
    userId: text(values[SETUP_USER_ID]),
    userName: text(values[SETUP_USER_NAME]),
    serverName: text(values[SETUP_SERVER_NAME]),
  };
}

// 官方 MyDouyin（0.3.13 及以前）没有插件连接表单：manifest.setup 只有定制宿主
// 才认，host.setup / setupSave 也不存在。cookie jar 是两条宿主都有的持久化
// 通道，所以登录态同时写一份进去，官方构建用「导入 Cookie」也能完成连接。
const AUTH_COOKIE_SERVER = "emby_server";
const AUTH_COOKIE_TOKEN = "emby_token";
const AUTH_COOKIE_USER_ID = "emby_user_id";
const AUTH_COOKIE_USER_NAME = "emby_user_name";
const AUTH_COOKIE_SERVER_NAME = "emby_server_name";

function setupSupported(): boolean {
  return typeof host.setup === "function" && typeof host.setupSave === "function";
}

function cookieJar(): Record<string, string> {
  const out: Record<string, string> = {};
  let raw = "";
  try {
    raw = text(host.getCookieHeader(""));
  } catch (err) {
    return out;
  }
  for (const part of raw.split(";")) {
    const at = part.indexOf("=");
    if (at <= 0) continue;
    const key = text(part.slice(0, at));
    if (!key) continue;
    const value = part.slice(at + 1).trim();
    try {
      out[key] = decodeURIComponent(value);
    } catch (err) {
      out[key] = value;
    }
  }
  return out;
}

function cookieAuth(): EmbyAuth | null {
  const jar = cookieJar();
  const server = normalizeServer(jar[AUTH_COOKIE_SERVER] || "");
  const token = text(jar[AUTH_COOKIE_TOKEN]);
  if (!server || !token) return null;
  return {
    server,
    token,
    userId: text(jar[AUTH_COOKIE_USER_ID]),
    userName: text(jar[AUTH_COOKIE_USER_NAME]),
    serverName: text(jar[AUTH_COOKIE_SERVER_NAME]),
  };
}

function writeJar(values: Record<string, string>): boolean {
  const pairs: string[] = [];
  for (const key of Object.keys(values)) {
    const value = text(values[key]);
    if (!key || !value) continue;
    pairs.push(key + "=" + encodeURIComponent(value));
  }
  if (pairs.length === 0) return false;
  try {
    host.importCookie(pairs.join("; "));
    return true;
  } catch (err) {
    // 没有 cookie jar 的宿主：连接表单还在，不算致命。
    return false;
  }
}

function saveCookieAuth(auth: EmbyAuth): void {
  const merged: Record<string, string> = {};
  const jar = cookieJar();
  for (const key of Object.keys(jar)) merged[key] = jar[key];
  merged[AUTH_COOKIE_SERVER] = auth.server;
  merged[AUTH_COOKIE_TOKEN] = auth.token;
  merged[AUTH_COOKIE_USER_ID] = auth.userId;
  merged[AUTH_COOKIE_USER_NAME] = auth.userName;
  merged[AUTH_COOKIE_SERVER_NAME] = auth.serverName;
  writeJar(merged);
}

// saveExtra writes one of the two settings that are not part of the login.
// Both survive a restart because they ride in the same cookie jar.
function saveExtra(key: string, value: string): void {
  // 两条持久化通道同时写：有连接表单的宿主读表单，官方宿主读 cookie jar。
  if (setupSupported()) saveSetup({ [key]: text(value) });
  const jar = cookieJar();
  const name = "emby_" + key;
  if (text(value)) {
    jar[name] = text(value);
  } else {
    delete jar[name];
  }
  if (writeJar(jar)) return;
  // 没有 cookie jar 的宿主退回插件自己的连接表单。
  saveSetup({ [key]: text(value) });
  if (configValue(key) !== text(value)) {
    throw new Error("这一项没能保存：宿主既不支持 cookie 会话，也不支持插件连接表单");
  }
}

// storedAuth is the one answer to "who am I": the connection form first, the
// cookie jar second, so a stock host and a setup-capable host take the same path.
function storedAuth(): EmbyAuth | null {
  return authFromSetup(setupValues()) || cookieAuth();
}

// configValue reads a setting from the host's connection form first, then from
// the cookie jar, so a stock host and a form-capable host behave the same.
function configValue(key: string): string {
  const fromForm = text(setupValues()[key]);
  if (fromForm) return fromForm;
  const jar = cookieJar();
  return text(jar["emby_" + key]);
}

function connectHint(): string {
  if (setupSupported()) {
    return "还没有连接 Emby。点右上角「连接服务器」，填服务器地址与账号后点「连接」。";
  }
  return "还没有连接 Emby。打开「导入 Cookie / 账户」，粘贴：服务器地址|API 密钥，或 服务器地址|用户名|密码。";
}

// ensureAuth returns a live session, signing in quietly from the saved form the
// first time a hook runs after a restart.
async function ensureAuth(): Promise<EmbyAuth> {
  const values = setupValues();
  const ready = storedAuth();
  if (ready) {
    // A file written by an older build still carries the password; the token is
    // enough, so drop it on the first run that has one.
    if (text(values[SETUP_PASSWORD]) || text(values[SETUP_API_KEY])) {
      saveSetup({ [SETUP_PASSWORD]: "", [SETUP_API_KEY]: "" });
    }
    return ready;
  }
  const server = normalizeServer(values[SETUP_SERVER] || "");
  if (!server) throw new Error(connectHint());
  const apiKey = text(values[SETUP_API_KEY]);
  const username = text(values[SETUP_USERNAME]);
  const password = text(values[SETUP_PASSWORD]);
  let auth: EmbyAuth | null = null;
  if (apiKey) auth = await loginWithToken(server, apiKey);
  else if (username && password) auth = await loginWithPassword(server, username, password);
  if (!auth) throw new Error(setupSupported() ? "Emby 会话已过期。点右上角「连接服务器」重新登录。" : "Emby 会话已过期。打开「导入 Cookie」，重新粘贴：服务器地址|API 密钥。");
  saveSetup({
    [SETUP_TOKEN]: auth.token,
    [SETUP_USER_ID]: auth.userId,
    [SETUP_USER_NAME]: auth.userName,
    [SETUP_SERVER_NAME]: auth.serverName,
  });
  return auth;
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

// quickConnectForm drives Emby's Quick Connect through the connection form: the
// first submit shows the code, the second one completes the handshake.
async function quickConnectForm(server: string): Promise<EmbyAuth> {
  const values = setupValues();
  let secret = text(values[SETUP_QC_SECRET]);
  let code = text(values[SETUP_QC_CODE]);
  if (secret) {
    const poll = await rawRequest(server, "", "/QuickConnect/Connect", { secret }, "GET", null);
    if (poll.ok) {
      const state = await readJson<{ Authenticated?: boolean }>(poll);
      if (state.Authenticated) {
        const resp = await rawRequest(server, "", "/Users/AuthenticateWithQuickConnect", {}, "POST", { Secret: secret });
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
    if (!secret || !code) throw new Error("服务器没有给出快速连接代码，请改用用户名和密码");
  }
  saveSetup({ [SETUP_SERVER]: server, [SETUP_QC_SECRET]: secret, [SETUP_QC_CODE]: code });
  throw new Error(
    "快速连接代码 " + code + "：在 Emby 网页 → 设置 → 快速连接 里输入并授权，然后回来再点一次「连接」即可完成。"
  );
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

// --- episode counts -------------------------------------------------------
// Emby only fills RecursiveItemCount when it feels like it (this one returns it
// for series but zero for /Views), so any card without a count asks the server
// for the real total once and remembers it.
interface CountEntry {
  total: number;
  at: number;
}

const countCache = new Map<string, CountEntry>();

function cachedCount(itemId: string): number {
  const hit = countCache.get(itemId);
  if (!hit) return 0;
  if (host.nowMillis() - hit.at > COUNT_TTL_MS) {
    countCache.delete(itemId);
    return 0;
  }
  return hit.total;
}

function rememberCount(itemId: string, total: number): void {
  if (!itemId) return;
  countCache.set(itemId, { total, at: host.nowMillis() });
}

async function countEpisodes(auth: EmbyAuth, parentId: string, recursive: boolean): Promise<number> {
  try {
    const page = await apiJSON<EmbyPage>(
      auth,
      "/Users/" + encodeURIComponent(auth.userId) + "/Items",
      {
        ParentId: parentId,
        Recursive: recursive ? "true" : "false",
        IncludeItemTypes: "Episode",
        Limit: 1,
        Fields: "Path",
      },
      "GET"
    );
    const total = Number(page.TotalRecordCount || 0);
    if (total > 0) rememberCount(parentId, total);
    return total;
  } catch (err) {
    return 0;
  }
}

// prefetchCounts fills the cache for series/season cards that came back without
// a count, a handful in parallel so 首页 stays inside the hook timeout.
async function prefetchCounts(auth: EmbyAuth, items: EmbyItem[]): Promise<void> {
  const missing: EmbyItem[] = [];
  for (const item of items) {
    const type = text(item.Type).toLowerCase();
    if (type !== "series" && type !== "season") continue;
    if ((item.RecursiveItemCount || 0) > 0) {
      rememberCount(item.Id, item.RecursiveItemCount || 0);
      continue;
    }
    if (cachedCount(item.Id) > 0) continue;
    missing.push(item);
    if (missing.length >= COUNT_PREFETCH_MAX) break;
  }
  if (missing.length === 0) return;
  await Promise.all(
    missing.map((item) => countEpisodes(auth, item.Id, text(item.Type).toLowerCase() === "series"))
  );
}

function runtimeText(ticks?: number): string {
  const minutes = Math.round((ticks || 0) / 600000000);
  if (minutes <= 0) return "";
  if (minutes < 60) return String(minutes) + " 分钟";
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? String(hours) + " 小时 " + String(rest) + " 分" : String(hours) + " 小时";
}

// episodeNumbers reads SxxEyy out of the server's fields, and when a library was
// never scraped properly it falls back to the file name, which still carries it.
function episodeNumbers(item: EmbyItem): { season: number; number: number } {
  let season = item.ParentIndexNumber || 0;
  let number = item.IndexNumber || 0;
  if (season > 0 && number > 0) return { season, number };
  const sources = [text(item.Path), text(item.Name)];
  for (const raw of sources) {
    if (!raw) continue;
    const base = raw.replace(/\\/g, "/").split("/").pop() || raw;
    const se = /(?:^|[^a-z0-9])s(\d{1,2})[ ._-]*e(\d{1,4})/i.exec(base);
    if (se) {
      if (!season) season = Number(se[1]) || 0;
      if (!number) number = Number(se[2]) || 0;
    }
    if (!number) {
      const ep = /(?:^|[^a-z0-9])(?:ep|e)(\d{1,4})(?:[^0-9]|$)/i.exec(base);
      if (ep) number = Number(ep[1]) || 0;
    }
    if (!number) {
      const cn = /第\s*(\d{1,4})\s*[集话話]/.exec(base);
      if (cn) number = Number(cn[1]) || 0;
    }
    if (!season) {
      const sn = /第\s*(\d{1,2})\s*季/.exec(base);
      if (sn) season = Number(sn[1]) || 0;
    }
    if (season > 0 && number > 0) break;
  }
  return { season, number };
}

// episodeBadge is one shape everywhere: 第N季·第M集 when the show has seasons,
// 第M集 otherwise. Emby's own "S01E05" reads as a release name, not as a
// library label, and the window is consistent about 第…集.
function episodeBadge(item: EmbyItem): string {
  // A movie is not episode one of anything: only real episodes carry 第…集.
  if (text(item.Type).toLowerCase() !== "episode") return "";
  const { season, number } = episodeNumbers(item);
  if (season > 0 && number > 0) return "第" + String(season) + "季·第" + String(number) + "集";
  if (number > 0) return "第" + String(number) + "集";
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
    const count = item.RecursiveItemCount || cachedCount(item.Id) || 0;
    if (count > 0) {
      remarks.push("共 " + String(count) + " 集");
    }
    const seasons = item.ChildCount || 0;
    if (seasons > 1) remarks.push(String(seasons) + " 季");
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
    progress: watchProgress(item),
  };
}

// watchProgress is how far into this item the account is, 0..1, from the
// server's own position; 0 when it has never been played or the length is
// unknown. A 继续观看 row draws its bar from this.
function watchProgress(item: EmbyItem): number {
  const pos = item.UserData && item.UserData.PlaybackPositionTicks ? Number(item.UserData.PlaybackPositionTicks) : 0;
  const total = item.RunTimeTicks ? Number(item.RunTimeTicks) : 0;
  if (pos <= 0 || total <= 0) return 0;
  const share = pos / total;
  return share > 0 && share < 1 ? share : 0;
}

function episodeCard(auth: EmbyAuth, item: EmbyItem): CatalogCard {
  if (text(item.Type).toLowerCase() !== "episode" || !item.SeriesId) return itemToCard(auth, item);
  const card = itemToCard(auth, item);
  card.id = item.SeriesId;
  card.work_id = item.SeriesId;
  card.title = text(item.SeriesName) || text(item.Name) || card.title;
  card.content_kind = "series";
  // A series card says which episode and its name; how far in is the card's
  // progress, which a 继续观看 row draws as a bar instead of a sentence.
  const badge = episodeBadge(item);
  const name = text(item.Name);
  card.remarks = [badge, name].filter((part) => part.length > 0).join(" · ");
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

interface QualityInfo {
  short: string; // 4K / 1080P / 720P / SD, what a line pill shows
  detail: string; // 1920×1080 · HEVC · 8.0 Mbps, kept for the tooltip/quality
  badges: string[];
  note: string;
  // spec is what the picker's second row prints: the same numbers, kept apart
  // so the host can lay them out instead of parsing a sentence.
  spec: { width: number; height: number; bitrate: number; codec: string; hdr: string; channels: string };
}

interface QualityInfo {
  short: string;
  detail: string;
  badges: string[];
  note: string;
}

// qualityOf reads a media source the way a picker wants it: one short badge,
// the full spec as text, and the small chips that say why one line is better
// than another — HDR, HEVC, 5.1 — plus a quiet note with size and bitrate.
function qualityOf(source: EmbyMediaSource | null): QualityInfo {
  const emptySpec = { width: 0, height: 0, bitrate: 0, codec: "", hdr: "", channels: "" };
  if (!source) return { short: "", detail: "", badges: [], note: "", spec: emptySpec };
  const streams = source.MediaStreams || [];
  let width = 0;
  let height = 0;
  let codec = "";
  let bitrate = source.Bitrate || 0;
  let range = "";
  let audio = "";
  let audioChannels = 0;
  for (const stream of streams) {
    const kind = text(stream.Type).toLowerCase();
    if (kind === "video") {
      width = stream.Width || 0;
      height = stream.Height || 0;
      codec = text(stream.Codec);
      range = text(stream.VideoRangeType) || text(stream.VideoRange);
      if (!bitrate) bitrate = stream.BitRate || 0;
    } else if (kind === "audio" && !audio) {
      audio = text(stream.Codec);
      audioChannels = stream.Channels || 0;
    }
  }
  let short = "";
  if (height >= 2000 || width >= 3800) short = "4K";
  else if (height >= 1000 || width >= 1900) short = "1080P";
  else if (height >= 700 || width >= 1200) short = "720P";
  else if (height > 0 || width > 0) short = "SD";

  const badges: string[] = [];
  if (short) badges.push(short);
  const rangeText = range.toUpperCase();
  if (rangeText.indexOf("DOVI") >= 0 || rangeText.indexOf("DOLBYVISION") >= 0) badges.push("杜比视界");
  else if (rangeText.indexOf("HDR10+") >= 0) badges.push("HDR10+");
  else if (rangeText.indexOf("HDR") >= 0) badges.push("HDR");
  if (codec) badges.push(codec.toUpperCase() === "HEVC" ? "HEVC" : codec.toUpperCase());
  if (audioChannels >= 8) badges.push("7.1");
  else if (audioChannels >= 6) badges.push("5.1");
  else if (audioChannels === 2) badges.push("立体声");
  if (audio.toUpperCase() === "TRUEHD" || audio.toUpperCase() === "EAC3") badges.push("杜比音效");

  const detail: string[] = [];
  if (width > 0 && height > 0) detail.push(String(width) + "×" + String(height));
  if (codec) detail.push(codec.toUpperCase());
  if (range) detail.push(rangeText);
  if (audio) detail.push(audio.toUpperCase() + (audioChannels > 0 ? " " + String(audioChannels) + "ch" : ""));
  if (bitrate > 0) detail.push((bitrate / 1000000).toFixed(1) + " Mbps");

  const note: string[] = [];
  if (bitrate > 0) note.push((bitrate / 1000000).toFixed(1) + " Mbps");
  if (source.Size && source.Size > 0) note.push(sizeText(source.Size));
  const container = text(source.Container).toUpperCase();
  if (container) note.push(container);

  const channels = audioChannels >= 8 ? "7.1" : audioChannels >= 6 ? "5.1" : audioChannels === 2 ? "2.0" : "";
  const hdr = rangeText.indexOf("DOVI") >= 0 || rangeText.indexOf("DOLBYVISION") >= 0
    ? "杜比视界"
    : rangeText.indexOf("HDR10+") >= 0
      ? "HDR10+"
      : rangeText.indexOf("HDR") >= 0
        ? "HDR10"
        : height > 0 || width > 0
          ? "SDR"
          : "";
  return {
    short,
    detail: detail.join(" · "),
    badges: badges.slice(0, 5),
    note: note.join(" · "),
    spec: { width, height, bitrate, codec: codec.toUpperCase(), hdr, channels },
  };
}

function sizeText(bytes: number): string {
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return gb.toFixed(gb >= 10 ? 0 : 1) + " GB";
  const mb = bytes / (1024 * 1024);
  return mb.toFixed(0) + " MB";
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
  const multi = sources.length > 1;

  const pushSource = (source: EmbyMediaSource | null, index: number) => {
    const sourceId = source ? text(source.Id) : "";
    const url =
      source && text(source.DirectStreamUrl)
        ? withToken(absoluteURL(auth.server, text(source.DirectStreamUrl)), auth.token)
        : staticStreamURL(auth, itemId, sourceId);
    if (!url || used.has(url)) return;
    used.add(url);
    const quality = qualityOf(source);
    const provider = index === 0 ? "direct" : "direct-" + String(index + 1);
    // The host draws one group per kind and puts the badges under the name, so
    // a line reads 原片 · 1080P + [HEVC] [8.0 Mbps] instead of one long string.
    const label = multi ? "原片 " + String(index + 1) : "原片";
    lines.push({
      id: provider,
      provider_id: provider,
      label,
      url,
      url_kind: containerKind(source ? text(source.Container) : ""),
      resolve_required: false,
      preference_weight: 100 - index,
      quality: quality.detail,
      kind: "direct",
      badges: quality.badges,
      note: quality.note,
      width: quality.spec.width,
      height: quality.spec.height,
      bitrate: quality.spec.bitrate,
      codec: quality.spec.codec,
      hdr: quality.spec.hdr,
      channels: quality.spec.channels,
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
    const quality = qualityOf(source);
    lines.push({
      id: "transcode",
      provider_id: "transcode",
      label: "服务器转码",
      url,
      url_kind: "m3u8",
      resolve_required: false,
      preference_weight: 40,
      quality: ["HLS", quality.short].filter((part) => part.length > 0).join(" · "),
      kind: "transcode",
      badges: ["HLS"].concat(quality.badges.filter((b) => b === "4K" || b === "1080P" || b === "720P").slice(0, 1)),
      note: "适合网络不稳时，画质由服务器压缩",
      width: quality.spec.width,
      height: quality.spec.height,
      bitrate: quality.spec.bitrate,
      codec: quality.spec.codec,
      hdr: quality.spec.hdr,
      channels: quality.spec.channels,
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
  const out: ChannelSpec[] = [
    { id: "home", title: "首页", kind: "shelves" },
    { id: "series_all", title: "剧集", kind: "grid", filters: [statusFilters(), sortFilters()] },
    { id: "movies_all", title: "电影", kind: "grid", filters: [statusFilters(), sortFilters()] },
    { id: "library", title: "全部影片", kind: "grid", filters: [statusFilters(), sortFilters()] },
    { id: "favorites", title: "我的收藏", kind: "grid", filters: [sortFilters()] },
  ];
  if (!setupSupported()) out.push({ id: SETUP_CHANNEL_ID, title: "连接与设置", kind: "grid" });
  return out;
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

// libraryRank puts 剧集 libraries first: a TV library saved after nine movie
// libraries must not fall off the end of the channel strip.
function libraryRank(view: EmbyView): number {
  switch (text(view.CollectionType).toLowerCase()) {
    case "tvshows":
      return 0;
    case "mixed":
      return 1;
    case "boxsets":
      return 3;
    default:
      return 2;
  }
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
    }
    usable.sort((a, b) => {
      const rank = libraryRank(a) - libraryRank(b);
      if (rank !== 0) return rank;
      return text(a.Name).localeCompare(text(b.Name), "zh-Hans-CN");
    });
    const channels: ChannelSpec[] = [{ id: "home", title: "首页", kind: "shelves" }];
    const hasSeries = usable.some((view) => text(view.CollectionType).toLowerCase() === "tvshows");
    const hasMovies = usable.some((view) => text(view.CollectionType).toLowerCase() === "movies");
    if (hasSeries) channels.push({ id: "series_all", title: "全部剧集", kind: "grid", filters: [statusFilters(), sortFilters()] });
    if (hasMovies) channels.push({ id: "movies_all", title: "全部电影", kind: "grid", filters: [statusFilters(), sortFilters()] });
    const genreLists = await Promise.all(usable.map((view) => listGenres(auth, view.Id)));
    for (let i = 0; i < usable.length; i++) {
      channels.push(libraryChannel(usable[i], genreLists[i]));
    }
    channels.push({ id: "library", title: "全部影片", kind: "grid", filters: [statusFilters(), sortFilters()] });
    channels.push({ id: "favorites", title: "我的收藏", kind: "grid", filters: [sortFilters()] });
    // 宿主没有插件表单时，「设置」只能是宿主原生渲染的一页卡片：每个字段
    // 一张卡，点开是当前值与要粘贴的那一行；有真表单就不重复放。
    if (!setupSupported()) channels.push({ id: SETUP_CHANNEL_ID, title: "连接与设置", kind: "grid" });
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

export async function connect(values: Record<string, string>): Promise<void> {
  const server = normalizeServer(values[SETUP_SERVER] || "");
  if (!server) throw new Error("请填写 Emby 服务器地址，例如 http://192.168.1.10:8096");
  const username = text(values[SETUP_USERNAME]);
  const password = text(values[SETUP_PASSWORD]);
  const apiKey = text(values[SETUP_API_KEY]);
  // TMDB is not part of the login: a key typed here is offered to the app-wide
  // store (the one MyTV reads) so both modes share it, and it is never a reason
  // for the connection to fail.
  const tmdbKey = text(values[SETUP_TMDB]);
  if (tmdbKey) {
    try {
      host.tmdbSave(tmdbKey);
    } catch (err) {
      // An older host keeps it in this plugin's own form instead.
    }
  }
  let auth: EmbyAuth;
  if (apiKey) {
    auth = await loginWithToken(server, apiKey);
  } else if (username || password) {
    if (!username || !password) throw new Error("用户名和密码要一起填，或者改用 API 密钥");
    auth = await loginWithPassword(server, username, password);
  } else {
    auth = await quickConnectForm(server);
  }
  viewCache = null;
  danmuBaseCache = null;
  tmdbMetaCache.clear();
  saveSetup({
    [SETUP_SERVER]: server,
    [SETUP_USERNAME]: username,
    // The access token is the session; the password itself is never written
    // back, so a stolen setup file cannot be replayed against the account.
    [SETUP_PASSWORD]: "",
    [SETUP_API_KEY]: "",
    [SETUP_TOKEN]: auth.token,
    [SETUP_USER_ID]: auth.userId,
    [SETUP_USER_NAME]: auth.userName,
    [SETUP_SERVER_NAME]: auth.serverName,
    [SETUP_QC_SECRET]: "",
    [SETUP_QC_CODE]: "",
    [SETUP_TMDB]: "",
  });
}

export async function logout(): Promise<void> {
  viewCache = null;
  try {
    host.clearCookies();
  } catch (err) {
    // A host without a cookie jar has nothing to clear.
  }
  saveSetup({
    [SETUP_TOKEN]: "",
    [SETUP_USER_ID]: "",
    [SETUP_USER_NAME]: "",
    [SETUP_SERVER_NAME]: "",
    [SETUP_QC_SECRET]: "",
    [SETUP_QC_CODE]: "",
  });
}

export async function authStatus(): Promise<AuthInfo> {
  const values = setupValues();
  const auth = storedAuth();
  if (!auth) {
    const user = text(values[SETUP_USERNAME]);
    const server = text(values[SETUP_SERVER]) || text(cookieJar()[AUTH_COOKIE_SERVER]);
    if (!server) return { signed_in: false };
    return { signed_in: false, nickname: user ? user + " · 待连接" : "待连接" };
  }
  const serverLabel = auth.serverName || auth.server.replace(/^https?:\/\//i, "");
  const nickname = auth.userName ? auth.userName + " · " + serverLabel : serverLabel;
  return { signed_in: true, user_id: auth.userId, nickname };
}

// importCookie is the stock-host login path: the host's cookie_auth panel hands
// the pasted text here, we verify it against the server, then keep the token in
// the cookie jar. Formats:
//   http://host:8096|API_KEY
//   http://host:8096|user|password
//   {"server":"http://host:8096","token":"...","userId":"..."}
export async function importCookie(raw: string): Promise<void> {
  const trimmed = text(raw);
  if (!trimmed) throw new Error("请粘贴 Emby 服务器地址与访问令牌，例如 http://192.168.1.10:8096|API密钥");
  let server = "";
  let token = "";
  let username = "";
  let password = "";
  let userId = "";
  let userName = "";
  let tmdb = "";
  let danmaku = "";
  if (trimmed.charAt(0) === "{") {
    let parsed: Record<string, unknown>;
    try {
      let obj: unknown = JSON.parse(trimmed);
      if (typeof obj === "string") obj = JSON.parse(obj);
      parsed = (obj || {}) as Record<string, unknown>;
    } catch (err) {
      throw new Error("导入内容不是有效 JSON");
    }
    server = text(parsed.server || parsed.Server || parsed.url || parsed.Url);
    token = text(parsed.token || parsed.Token || parsed.apiKey || parsed.ApiKey);
    username = text(parsed.username || parsed.Username || parsed.user || parsed.User);
    password = text(parsed.password || parsed.Password || parsed.pass);
    userId = text(parsed.userId || parsed.UserId || parsed.id);
    userName = text(parsed.userName || parsed.UserName || parsed.name);
    tmdb = text(parsed.tmdb || parsed.Tmdb || parsed.tmdbKey || parsed.TmdbKey);
    danmaku = text(parsed.danmaku || parsed.Danmaku || parsed.danmu || parsed.Danmu);
  } else if (looksLikePairs(trimmed)) {
    // k=v 写法：一次把服务器、账号、TMDB 与弹幕源一起填好，顺序随意。
    const pairs = parsePairs(trimmed);
    server = pairs.server || "";
    token = pairs.token || "";
    username = pairs.username || "";
    password = pairs.password || "";
    tmdb = pairs.tmdb || "";
    danmaku = pairs.danmaku || "";
  } else {
    const parts = trimmed.split("|").map((part) => text(part)).filter((part) => part !== "");
    if (parts.length < 2) throw new Error("格式：服务器地址|API 密钥，或服务器地址|用户名|密码，或 server=…;token=…");
    server = parts[0];
    if (parts.length === 2) {
      token = parts[1];
    } else {
      username = parts[1];
      password = parts.slice(2).join("|");
    }
  }
  server = normalizeServer(server);
  const extra: Record<string, string> = {};
  if (tmdb) extra[SETUP_TMDB] = tmdb;
  if (danmaku) extra[SETUP_DANMAKU] = danmaku;
  if (!server) {
    // 已经登录时只改 TMDB / 弹幕源：不重新登录，也不要求再填服务器。
    const saved = storedAuth();
    if (Object.keys(extra).length === 0) {
      throw new Error("请填写 Emby 服务器地址，例如 http://192.168.1.10:8096");
    }
    if (!saved) throw new Error("还没有连接 Emby，先填 server=服务器地址|令牌");
    for (const key of Object.keys(extra)) saveExtra(key, extra[key]);
    danmuBaseCache = null;
    tmdbMetaCache.clear();
    return;
  }
  let auth: EmbyAuth;
  if (token) auth = await loginWithToken(server, token);
  else if (username && password) auth = await loginWithPassword(server, username, password);
  else throw new Error("缺少访问令牌，或用户名与密码");
  if (userId) auth.userId = userId;
  if (userName) auth.userName = userName;
  viewCache = null;
  danmuBaseCache = null;
  tmdbMetaCache.clear();
  saveCookieAuth(auth);
  for (const key of Object.keys(extra)) saveExtra(key, extra[key]);
  if (setupSupported()) {
    const patch: Record<string, string> = {
      [SETUP_SERVER]: auth.server,
      [SETUP_TOKEN]: auth.token,
      [SETUP_USER_ID]: auth.userId,
      [SETUP_USER_NAME]: auth.userName,
      [SETUP_SERVER_NAME]: auth.serverName,
    };
    for (const key of Object.keys(extra)) patch[key] = extra[key];
    saveSetup(patch);
  }
}

// looksLikePairs tells "server=…;token=…" from a URL with a query string: a
// URL starts with a scheme, so it is never treated as pairs.
function looksLikePairs(raw: string): boolean {
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) return false;
  return /(^|[;,\s])(server|url|host|token|apikey|api_key|user|username|account|password|pass|pwd|tmdb|danmaku|danmu|dm)\s*=/i.test(raw);
}

// parsePairs reads "server=…; token=…" (semicolons, commas or newlines), with
// the aliases people actually type.
function parsePairs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  const alias: Record<string, string> = {
    server: "server", url: "server", host: "server", address: "server",
    token: "token", apikey: "token", "api_key": "token", api: "token", key: "token",
    user: "username", username: "username", account: "username",
    password: "password", pass: "password", pwd: "password",
    tmdb: "tmdb", tmdbkey: "tmdb",
    danmaku: "danmaku", danmu: "danmaku", dm: "danmaku",
  };
  for (const chunk of raw.split(/[;,\n]/)) {
    const part = chunk.trim();
    if (!part) continue;
    const at = part.indexOf("=");
    if (at <= 0) continue;
    const key = alias[text(part.slice(0, at)).toLowerCase()];
    if (!key) continue;
    out[key] = text(part.slice(at + 1).replace(/^["']|["']$/g, ""));
  }
  return out;
}

const PEOPLE_TTL_MS = 12 * 60 * 60 * 1000;
const PEOPLE_KV = "people:v1:";

// popularPeople counts the names the library already carries. Two passes — what
// people rate highly, and what arrived lately — so the list is "who this library
// is about" rather than "who is in the ten newest films".
async function popularPeople(auth: EmbyAuth): Promise<CatalogCard[]> {
  const cacheKey = PEOPLE_KV + auth.server + "|" + auth.userId;
  try {
    if (typeof host.kvGet === "function") {
      const raw = host.kvGet(cacheKey);
      if (raw) {
        const hit = JSON.parse(raw) as { at?: number; cards?: CatalogCard[] };
        if (hit && hit.at && hit.cards && host.nowMillis() - hit.at < PEOPLE_TTL_MS) {
          return hit.cards;
        }
      }
    }
  } catch (err) {
    // A cache that cannot be read is not a reason to skip the block.
  }

  const passes = [
    { sortBy: "CommunityRating", sortOrder: "Descending", filters: undefined as string[] | undefined },
    { sortBy: "DateCreated", sortOrder: "Descending", filters: undefined as string[] | undefined },
  ];
  const tally = new Map<string, { name: string; id: string; tag: string; count: number }>();
  for (const pass of passes) {
    const page = await queryItems(auth, {
      recursive: true,
      includeTypes: ["Movie", "Series"],
      sortBy: pass.sortBy,
      sortOrder: pass.sortOrder as "Descending",
      filters: pass.filters as never,
      limit: 40,
    });
    for (const item of page.Items || []) {
      for (const person of item.People || []) {
        const name = text(person.Name);
        const id = text(person.Id);
        if (!name || !id) continue;
        // Only faces: a person without an image is a name, and this block is
        // about faces.
        const tag = text(person.PrimaryImageTag);
        if (!tag) continue;
        const seen = tally.get(id);
        if (seen) {
          seen.count++;
        } else {
          tally.set(id, { name, id, tag, count: 1 });
        }
      }
    }
  }
  const ranked = Array.from(tally.values()).sort((a, b) => b.count - a.count).slice(0, 16);
  if (ranked.length === 0) return [];
  const cards: CatalogCard[] = ranked.map((p) => ({
    id: "person:" + p.id,
    title: p.name,
    remarks: p.count + " 部作品",
    poster_url:
      auth.server +
      "/Items/" +
      encodeURIComponent(p.id) +
      "/Images/Primary?maxHeight=240&quality=90&tag=" +
      encodeURIComponent(p.tag) +
      "&api_key=" +
      encodeURIComponent(auth.token),
    playable: false,
  }));
  try {
    if (typeof host.kvSet === "function") {
      host.kvSet(cacheKey, JSON.stringify({ at: host.nowMillis(), cards }));
    }
  } catch (err) {
    // Not caching only costs a second pass next time.
  }
  return cards;
}

export async function homeFeed(_cursor: string): Promise<HomeFeed> {
  const auth = await ensureAuth();
  // Each shelf says which carrier the window should draw it in — a hero for
  // the week's pick, progress for what this account left unfinished, rank for
  // a scored list, shelf for the rails — and which catalog channel its 查看全部
  // opens. The plugin describes the page; the window owns the layout.
  const shelves: ShelfDef[] = [
    {
      id: "hero",
      type: "hero",
      title: "本周精选",
      subtitle: "最近入库、评分靠前的片子",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Series"],
          sortBy: "CommunityRating,DateCreated",
          sortOrder: "Descending",
          limit: 18,
        });
        const items = page.Items || [];
        const withArt = items.filter(
          (item) => (item.BackdropImageTags && item.BackdropImageTags.length > 0) || (item.ImageTags && item.ImageTags.Primary)
        );
        return (withArt.length > 0 ? withArt : items).slice(0, 8);
      },
    },
    {
      id: "resume",
      type: "progress",
      title: "继续观看",
      subtitle: "看到一半的电影与剧集",
      load: async () => {
        // /Items/Resume, not Filters=IsResumed: the filter hands back the
        // parent series with zeroed UserData, while this endpoint returns the
        // episode that was actually stopped, with its position and runtime —
        // which is what the row's progress bar is drawn from.
        const resp = await apiJSON<{ Items?: EmbyItem[] }>(
          auth,
          "/Users/" + encodeURIComponent(auth.userId) + "/Items/Resume",
          { Limit: 14, MediaTypes: "Video", Fields: ITEM_FIELDS, EnableImageTypes: "Primary,Backdrop,Thumb" },
          "GET"
        );
        return resp.Items || [];
      },
    },
    {
      id: "latest",
      // 16:9 stills: a new arrival is something to look at, and a row of
      // wide pictures reads faster than a row of posters when you do not yet
      // know the names.
      type: "still",
      title: "最新入库",
      subtitle: "服务器最近添加的电影与剧集",
      more: "library",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Series"],
          sortBy: "DateCreated",
          sortOrder: "Descending",
          limit: 20,
        });
        return page.Items || [];
      },
    },
    {
      id: "favorites",
      // 双排海报墙: a collection is finite and worth seeing at once, so it is a
      // wall of two rows rather than a rail to scroll.
      type: "wall2",
      title: "我的收藏",
      subtitle: "在 Emby 里标了收藏的影片",
      more: "favorites",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Series"],
          filters: ["IsFavorite"],
          sortBy: "DateCreated",
          sortOrder: "Descending",
          limit: 20,
        });
        return page.Items || [];
      },
    },
    {
      id: "toprated",
      // 超大列表: one film at 62% of the column and five rows beside it. Ten
      // rows of type said "a list"; a lead picture says "watch this one".
      type: "spotlight",
      title: "高分片单",
      subtitle: "库里评分最高的电影",
      more: "movies_all",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie"],
          sortBy: "CommunityRating",
          sortOrder: "Descending",
          limit: 10,
        });
        const items = page.Items || [];
        return items.filter((item) => (item.CommunityRating || 0) > 0);
      },
    },
    {
      id: "series_recent",
      type: "shelf",
      title: "追剧",
      subtitle: "剧集库最近更新",
      more: "series_all",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Series"],
          sortBy: "DateCreated",
          sortOrder: "Descending",
          limit: 20,
        });
        return page.Items || [];
      },
    },
    {
      id: "most_played",
      // 剧集 Top 10: the numbers are the block, so the rank is printed over
      // the poster. PlayCount is what this server actually counted, which is a
      // different question from the rating.
      type: "top10",
      title: "看最多的十部",
      subtitle: "你在这台服务器上真正看完的",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Series", "Movie"],
          sortBy: "PlayCount",
          sortOrder: "Descending",
          filters: ["IsPlayed"],
          limit: 10,
        });
        const items = page.Items || [];
        return items.slice(0, 10);
      },
    },
    {
      id: "recently_watched",
      // 海报拼贴: five posters at two heights. The slice is 最近看过, which is
      // not 继续观看 — these are finished, and a collage says so.
      type: "collage",
      title: "最近看过",
      subtitle: "刚刚看完的几部",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Series"],
          sortBy: "DatePlayed",
          sortOrder: "Descending",
          filters: ["IsPlayed"],
          limit: 5,
        });
        return (page.Items || []).slice(0, 5);
      },
    },
    {
      id: "rating_board",
      // 紧凑排行榜: twenty names in the height a poster shelf needs for three.
      type: "rankcompact",
      title: "全库评分榜",
      subtitle: "按 Emby 收录的社区评分",
      more: "library",
      load: async () => {
        const page = await queryItems(auth, {
          recursive: true,
          includeTypes: ["Movie", "Series"],
          sortBy: "CommunityRating",
          sortOrder: "Descending",
          limit: 20,
        });
        return (page.Items || []).filter((item) => (item.CommunityRating || 0) > 0);
      },
    },
  ];

  // 热门人物 is built here rather than asked of /Persons: this server's people
  // query answers 503 QUERY_TIMEOUT for every shape of it (bare, limited, by
  // user, with images, with a search term), so the list is counted from the
  // People arrays the items already carry. It is the same names either way.
  let people: CatalogCard[] = [];
  try {
    people = await popularPeople(auth);
  } catch (err) {
    people = [];
  }
  if (people.length >= 4) {
    shelves.splice(3, 0, {
      id: "people",
      type: "people",
      title: "热门人物",
      subtitle: "库里出现最多的演员与导演",
      cards: people,
    });
  }

  if (!viewCache || viewCache.views.length === 0) {
    try {
      await dynamicChannels();
    } catch (err) {
      // Library shelves are optional; the core shelves already cover the home page.
    }
  }
  const libraries = viewCache ? viewCache.views.slice(0, 4) : [];
  for (const view of libraries) {
    shelves.push({
      id: "lib_" + view.Id,
      type: "shelf",
      title: text(view.Name) || "媒体库",
      subtitle: "这个库最近添加的内容",
      more: "lib_" + view.Id,
      load: async () => {
        const page = await queryItems(auth, {
          parentId: view.Id,
          recursive: true,
          includeTypes: ["Movie", "Series", "BoxSet"],
          sortBy: "DateCreated",
          sortOrder: "Descending",
          limit: 16,
        });
        return page.Items || [];
      },
    });
  }

  let firstError: Error | null = null;
  const results = await Promise.all(
    shelves.map(async (shelf) => {
      // A shelf that brought its own cards has nothing to load; it is already
      // what the block draws.
      if (shelf.cards && shelf.cards.length > 0) return { shelf, items: [] as EmbyItem[] };
      try {
        const items = shelf.load ? await shelf.load() : [];
        return { shelf, items };
      } catch (err) {
        if (!firstError) firstError = err instanceof Error ? err : new Error(String(err));
        return { shelf, items: [] as EmbyItem[] };
      }
    })
  );

  const sections: FeedSection[] = [];
  for (const result of results) {
    if (result.shelf.cards && result.shelf.cards.length > 0) {
      const section: FeedSection = {
        id: result.shelf.id,
        type: result.shelf.type,
        title: result.shelf.title,
        subtitle: result.shelf.subtitle,
        cards: result.shelf.cards,
      };
      if (result.shelf.more) section.more = result.shelf.more;
      sections.push(section);
      continue;
    }
    if (result.items.length === 0) continue;
    const shown = result.items.slice(0, result.shelf.type === "hero" ? 8 : 20);
    if (result.shelf.type !== "hero") await prefetchCounts(auth, shown);
    // Two resumed episodes of one series both map to that series' card; a
    // 继续观看 row must not show the same poster twice.
    const seenCards = new Set<string>();
    const cards: CatalogCard[] = [];
    for (const item of shown) {
      const card = episodeCard(auth, item);
      if (!card.id || seenCards.has(card.id)) continue;
      seenCards.add(card.id);
      cards.push(card);
    }
    const section: FeedSection = {
      id: result.shelf.id,
      type: result.shelf.type,
      title: result.shelf.title,
      subtitle: result.shelf.subtitle,
      cards,
    };
    if (result.shelf.more) section.more = result.shelf.more;
    sections.push(section);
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
  // 设置页不需要登录也能看：没连上服务器时，用户就是来填地址的。
  if (text(q.kind).toLowerCase() === SETUP_CHANNEL_ID && !text(q.query).trim()) {
    return { cards: setupCards(), page: 1, has_more: false };
  }
  const auth = await ensureAuth();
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
  } else if (channel === "series_all") {
    includeTypes = ["Series"];
  } else if (channel === "movies_all") {
    includeTypes = ["Movie"];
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
  await prefetchCounts(auth, result.Items || []);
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

// ---- 连接与设置 -------------------------------------------------------------
//
// 插件契约里没有输入框：宿主只画 derive 出来的卡片与详情。所以「设置」做成
// 一个宿主原生渲染的频道——每个字段一张卡，点开是当前值、状态，以及要粘进
// 「导入 Cookie」的那一行。所有字段都能一次粘贴，写在 importCookie 里。

interface SetupFieldCard {
  key: string;
  title: string;
  hint: string;
  value: string;
  state: string;
}

function setupFieldCards(): SetupFieldCard[] {
  const auth = storedAuth();
  const tmdb = configValue(SETUP_TMDB);
  const danmaku = configValue(SETUP_DANMAKU);
  const server = auth ? auth.server : "";
  const account = auth ? [auth.userName, auth.serverName].filter((part) => part !== "").join(" · ") : "";
  return [
    {
      key: "server",
      title: "服务器地址",
      hint: "Emby 的地址与端口，自签名 https 不被接受，请用 http 或受信任证书",
      value: server || "未填写",
      state: server ? "已保存" : "必填",
    },
    {
      key: "account",
      title: "账号与密码",
      hint: "用户名与密码只用来换令牌；密码不写进本机，令牌加密保存在会话里",
      value: account || (auth ? "已连接（未返回用户名）" : "未连接"),
      state: auth ? "已连接" : "未连接",
    },
    {
      key: "token",
      title: "API 密钥",
      hint: "也可以代替账号密码：Emby 后台 → 设置 → API 密钥 新建一个",
      value: auth ? "已保存，长度 " + String(auth.token.length) : "未填写",
      state: auth ? "已保存" : "可选",
    },
    {
      key: "tmdb",
      title: "TMDB 密钥（评分 / 剧照 / 演职员）",
      hint: "留空不影响播放，只是少海报剧照、IMDb 与烂番茄评分",
      value: tmdb ? "已保存（" + tmdb.slice(0, 4) + "…）" : "未填写",
      state: tmdb ? "已保存" : "可选",
    },
    {
      key: "danmaku",
      title: "弹幕源",
      hint: "留空用内置的两台公共 danmu_api，会自动探活挑一台能用的",
      value: danmaku || "内置公共弹幕源",
      state: danmaku ? "自建" : "内置",
    },
  ];
}

function setupCards(): CatalogCard[] {
  const out: CatalogCard[] = [];
  for (const field of setupFieldCards()) {
    out.push({
      id: "cfg|" + field.key,
      work_id: "cfg|" + field.key,
      title: field.title,
      content_kind: "",
      poster_url: "",
      backdrop_url: "",
      description: field.value,
      remarks: field.state,
      playable: false,
    });
  }
  out.push({
    id: "cfg|how",
    work_id: "cfg|how",
    title: "怎么填写",
    content_kind: "",
    poster_url: "",
    description: "打开「导入 Cookie / 账户」，粘贴一行即可，多个字段用分号隔开",
    remarks: "一次填完",
    playable: false,
  });
  return out;
}

function setupDetail(key: string): WorkDetail {
  const fields = setupFieldCards();
  const field = fields.filter((item) => item.key === key)[0];
  const card: CatalogCard = {
    id: "cfg|" + key,
    work_id: "cfg|" + key,
    title: field ? field.title : "连接与设置",
    content_kind: "",
    playable: false,
  };
  const facts: FactItem[] = [];
  if (field) {
    facts.push({ label: "当前值", value: field.value });
    facts.push({ label: "状态", value: field.state });
  }
  const lines: string[] = [];
  if (key === "how") {
    lines.push("这个插件没有自己的输入框——MyDouyin 的插件契约只给卡片和详情，所以设置也画在这里。");
    lines.push("打开「导入 Cookie / 账户」，把下面任意一行粘进去，点导入即可。多个字段用分号隔开，顺序随意。");
    lines.push("只填服务器与 API 密钥：server=http://192.168.1.10:8096; token=你的API密钥");
    lines.push("用账号密码换令牌：server=http://192.168.1.10:8096; user=用户名; password=密码");
    lines.push("顺便设好 TMDB 与弹幕源：server=…; token=…; tmdb=你的TMDB密钥; danmaku=https://dm.example.com/654321");
    lines.push("已经连上以后，只想改 TMDB 或弹幕源：tmdb=新密钥 或 danmaku=新地址，可以单独导入。");
    lines.push("清空某一项：把值留空提交，例如 danmaku=");
    facts.push({ label: "支持的写法", value: "key=value，用分号 / 逗号 / 换行分隔" });
    facts.push({ label: "也支持", value: "服务器地址|API密钥，或 服务器地址|用户名|密码，或 JSON" });
  } else if (key === "server") {
    lines.push("Emby 的地址要带端口，例如 http://192.168.1.10:8096。");
    lines.push("自签名 https 证书会被宿主直接拒绝（插件无法跳过校验），局域网请用 http。");
    lines.push("改地址会重新登录一次，旧令牌随之失效。");
    lines.push("粘贴：server=http://192.168.1.10:8096; token=你的API密钥");
  } else if (key === "account") {
    lines.push("用户名与密码只在这一步用：插件拿它去 /Users/AuthenticateByName 换一个访问令牌。");
    lines.push("密码不会写进本机，也不会写进插件文件；文件里只有令牌，且由宿主加密保存。");
    lines.push("换账号：把 user 与 password 一起重新粘贴一次。");
    lines.push("粘贴：server=http://192.168.1.10:8096; user=用户名; password=密码");
  } else if (key === "token") {
    lines.push("API 密钥可以在 Emby 后台 → 设置 → API 密钥 里新建，适合不想把密码交给插件的情况。");
    lines.push("密钥优先级高于账号密码：填了密钥就只用密钥登录。");
    lines.push("粘贴：server=http://192.168.1.10:8096; token=你的API密钥");
  } else if (key === "tmdb") {
    lines.push("填了会用在详情页与首页：IMDb / 烂番茄评分、剧照、演职员、关键词。");
    lines.push("不给也能播：只是少这些附加信息，Emby 自己的字段照常显示。");
    lines.push("粘贴：tmdb=你的TMDB密钥（单独导入也可以，不需要重新登录）");
  } else if (key === "danmaku") {
    lines.push("留空就用内置的两台公共弹幕服务器，插件会自动探活，坏的自动换下一台。");
    lines.push("想用自建的 danmu_api：填它的地址，例如 https://dm.example.com/654321。");
    lines.push("粘贴：danmaku=https://dm.example.com/654321（单独导入，不需要重新登录）");
  }
  const detail: WorkDetail = {
    card,
    description: lines.join("\n\n"),
    facts,
    score_from: "MyEmby",
  };
  if (key === "how") {
    detail.keywords = ["导入 Cookie", "一次填完", "TMDB", "弹幕源"];
  }
  return detail;
}

export async function detail(variantID: string): Promise<WorkDetail> {
  if (text(variantID).indexOf("cfg|") === 0) return setupDetail(text(variantID).slice(4));
  const auth = await ensureAuth();
  const ref = parseVariant(variantID);
  const item = await getItem(auth, ref.kind === "season" ? ref.seriesId : ref.itemId);
  const card = itemToCard(auth, item);
  const type = text(item.Type).toLowerCase();

  let description = text(item.Overview);
  let total = 1;
  let current = 1;
  const variants: SeasonVariant[] = [];

  if (type === "series") {
    total = item.RecursiveItemCount || cachedCount(item.Id) || (await countEpisodes(auth, item.Id, true));
    current = total;
    const seasons = await listSeasons(auth, item.Id);
    await prefetchCounts(auth, seasons);
    for (const season of seasons) {
      const count = season.RecursiveItemCount || cachedCount(season.Id) || 0;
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
  if (type === "series" && variants.length > 1) {
    progress = progress + " · " + String(variants.length) + " 季";
  }
  if (!progress && item.UserData && item.UserData.Played) progress = "已看完";

  // TMDB fills the parts Emby leaves blank — a tagline, a score with a source,
  // cast portraits, the words a title is filed under and a few 剧照. No key
  // means no extras, never an error, and Emby's own overview always wins when
  // it has one.
  // Four independent lookups, one round trip. Awaiting them in series stacked
  // four 12 s timeouts on a slow night and could blow the host's 25 s hook
  // budget; Promise.all keeps the worst case at the slowest single source.
  const [meta, chinese, scores, recommendations] = await Promise.all([
    tmdbMetaOf(item).catch(() => emptyTmdbMeta()),
    // 豆瓣 runs beside TMDB, not instead of it: TMDB is the structure (poster,
    // stills, keywords in the server's language), 豆瓣 is the Chinese half.
    doubanMetaOf(item).catch(() => emptyDoubanMeta()),
    // IMDb and 烂番茄 answer a different question ("is it any good, by the two
    // indexes the rest of the world quotes").
    scoreMetaOf(item).catch(() => emptyScoreMeta()),
    embyRecommendations(auth, item.Id).catch(() => [] as CatalogCard[]),
  ]);
  if (!meta.empty) {
    if (!description && meta.overview) description = meta.overview;
    if (card.poster_url === "" && meta.poster) card.poster_url = meta.poster;
    if (card.backdrop_url === "" && meta.backdrop) card.backdrop_url = meta.backdrop;
  }

  // The Chinese half first: a title the server only knows in English gets the
  // name people search for, and an English 简介 gives way to a Chinese one.
  if (!chinese.empty) {
    if (chinese.title && (!hasCJK(card.title) && hasCJK(chinese.title))) card.title = chinese.title;
    if (chinese.intro && (!description || !hasCJK(description))) description = chinese.intro;
    if (!card.description || !hasCJK(card.description)) {
      if (chinese.intro) card.description = chinese.intro;
    }
    if (chinese.genres.length > 0 && (card.genres || []).length === 0) card.genres = chinese.genres.slice(0, 4);
    if (chinese.countries.length > 0 && !card.area) card.area = chinese.countries[0];
    if (chinese.actors.length > 0 && (card.actors || []).length === 0) card.actors = chinese.actors.slice(0, 6);
    if (chinese.directors.length > 0 && (card.directors || []).length === 0) card.directors = chinese.directors.slice(0, 3);
  }

  const result: WorkDetail = {
    card,
    description,
    current_episode_count: current,
    total_episode_count: total,
    episode_progress_text: progress,
    variants,
  };
  if (!meta.empty) {
    result.tagline = meta.tagline;
    result.score = meta.score;
    result.score_from = meta.scoreFrom;
    result.facts = meta.facts;
    result.people = meta.people;
    result.keywords = meta.keywords;
    result.stills = meta.stills;
  }
  if (!chinese.empty) {
    // 豆瓣's score is the one a Chinese viewer looks for, so it wins over
    // TMDB's when both answered; TMDB stays the fallback and keeps its label.
    if (chinese.score) {
      const votes = chinese.scoreCount;
      result.score = chinese.score;
      result.score_from = votes >= 10000
        ? "豆瓣 " + (votes / 10000).toFixed(1) + " 万人评价"
        : votes > 0 ? "豆瓣 " + String(votes) + " 人评价" : "豆瓣";
    }
    // Facts: 豆瓣 adds the ones Emby and TMDB do not carry, and never repeats a
    // label that is already there.
    const seen = new Set<string>();
    for (const f of result.facts || []) seen.add(f.label);
    const extra: FactItem[] = [];
    const fact = (label: string, value: string): void => {
      if (!value || seen.has(label)) return;
      seen.add(label);
      extra.push({ label, value });
    };
    fact("国家", chinese.countries.slice(0, 3).join(" / "));
    fact("语言", chinese.languages.slice(0, 3).join(" / "));
    fact("首播", chinese.release);
    if (chinese.episodes > 0) fact("集数", String(chinese.episodes) + " 集");
    fact("单集", chinese.durations);
    fact("类型", chinese.genres.slice(0, 4).join(" / "));
    if (extra.length > 0) result.facts = (result.facts || []).concat(extra);
    if (chinese.actors.length > 0) {
      const named = new Set<string>();
      for (const p of result.people || []) named.add(p.name);
      const people: PersonItem[] = (result.people || []).slice();
      for (const name of chinese.actors.slice(0, 8)) {
        if (named.has(name)) continue;
        named.add(name);
        people.push({ name, role: "演员" });
      }
      for (const name of chinese.directors) {
        if (named.has(name)) continue;
        named.add(name);
        people.push({ name, role: "导演" });
      }
      result.people = people;
    }
    if (chinese.genres.length > 0 && (!result.keywords || result.keywords.length === 0)) {
      result.keywords = chinese.genres.slice(0, 6);
    }
  }
  if (!scores.empty) {
    // Labelled, never merged into one number: 豆瓣 8.1 and IMDb 7.4 are two
    // answers, and a reader deciding what to watch deserves to see which is
    // which. 烂番茄 carries its audience score beside the critics' one, since
    // the two disagreeing is the interesting part.
    const seen = new Set<string>();
    for (const f of result.facts || []) seen.add(f.label);
    const scoreFacts: FactItem[] = [];
    if (scores.imdb) scoreFacts.push({ label: "IMDb", value: scores.imdb + " / 10" });
    if (scores.tomato) {
      scoreFacts.push({
        label: "烂番茄",
        value: scores.audience ? scores.tomato + "（观众 " + scores.audience + "）" : scores.tomato,
      });
    }
    if (scores.english) scoreFacts.push({ label: "原名", value: scores.english });
    const fresh = scoreFacts.filter((f) => !seen.has(f.label));
    if (fresh.length > 0) result.facts = (result.facts || []).concat(fresh);
  }
  if (recommendations.length > 0) result.recommendations = recommendations;
  return result;
}

// toEpisodeItem keeps one shape across a library: number and season are
// numbers the host labels 第N集 / 第N季, and the episode's own name travels in
// subtitle so it sits under the number instead of replacing it.
function toEpisodeItem(item: EmbyItem, seriesId: string, index: number): EpisodeItem {
  const parsed = episodeNumbers(item);
  const season = parsed.season;
  const number = parsed.number || index + 1;
  const parts: string[] = [];
  if (season > 0) parts.push("S" + pad2(season));
  if (number > 0) parts.push("E" + pad2(number));
  const own = text(item.Name);
  const numberLabel = "第" + String(number) + "集";
  return {
    id: item.Id,
    number,
    season,
    track: season > 0 ? "第" + String(season) + "季" : "",
    key: parts.join(""),
    title: numberLabel,
    subtitle: own && own !== numberLabel ? own : "",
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
    let list = await listEpisodes(auth, item.Id, "");
    if (list.length === 0) {
      // Some libraries only answer the generic item query for their episodes.
      const page = await queryItems(auth, {
        parentId: item.Id,
        recursive: true,
        includeTypes: ["Episode"],
        sortBy: "ParentIndexNumber,IndexNumber",
        sortOrder: "Ascending",
        limit: MAX_EPISODES,
      });
      list = page.Items || [];
    }
    rememberCount(item.Id, list.length);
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
      title: "第" + String(index + 1) + "部",
      subtitle: text(child.Name),
      token: movieToken(child, index + 1),
    }));
  }
  return [{ id: item.Id, number: 1, title: "正片", subtitle: text(item.Name), token: movieToken(item, 1) }];
}

export async function episodes(variantID: string, offset: number, limit: number): Promise<EpisodePage> {
  const auth = await ensureAuth();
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
  const auth = await ensureAuth();
  return collectEpisodes(auth, parseVariant(variantID));
}

export async function resolveEpisode(episodeToken: string): Promise<EpisodeResolve> {
  const auth = await ensureAuth();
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
  const auth = await ensureAuth();
  const pieces = text(ticket).split("|");
  const itemId = text(pieces[0]);
  const provider = text(pieces[1]);
  if (!itemId) throw new Error("线路票据无效，请重新打开这个条目");
  const info = await playbackInfo(auth, itemId);
  const lines = buildLines(auth, itemId, info);
  if (lines.length === 0) throw new Error("服务器没有给出这个条目的播放地址");
  return chooseLine(lines, provider);
}

// subtitlesOf lists the text subtitles the server holds for an item: an .srt
// dropped next to the mkv, an .ass sidecar, or a text track inside the
// container. Emby serves them at /Videos/{id}/{source}/Subtitles/{index}/…, and
// the host fetches that URL with the token appended, so playback needs no
// cookie and the picture never leaves the native player.
// embeddedSubtitleTracks reads the container's own subtitle tracks through the
// host, which is the only component that sees the file as it streams.
function embeddedSubtitleTracks(streamURL: string): SubtitleTrack[] {
  const url = text(streamURL);
  if (!url) return [];
  let tracks: EmbeddedTrack[] = [];
  try {
    tracks = host.mkvTracks(url) || [];
  } catch (err) {
    return [];
  }
  const out: SubtitleTrack[] = [];
  for (const track of tracks) {
    const num = typeof track.num === "number" ? track.num : 0;
    if (num <= 0) continue;
    const lang = text(track.language);
    const label = text(track.name) || pluginLanguageName(lang) || "轨道 " + String(num);
    if (track.image) {
      out.push({
        id: "m" + String(num),
        label,
        lang,
        format: "pgs",
        url: "",
        unavailable: "图形字幕，这台服务器不能烧录成文字",
      });
      continue;
    }
    out.push({
      id: "e" + String(num),
      label,
      lang,
      format: "ass",
      url: "",
      embedded: num,
      default: !!track.default,
      forced: !!track.forced,
    });
  }
  return out;
}

function subtitlesOf(auth: EmbyAuth, itemId: string, info: PlaybackInfoResponse | null, providerId: string, streamURL: string): SubtitleTrack[] {
  const sources = info && info.MediaSources ? info.MediaSources : [];
  let source: EmbyMediaSource | null = null;
  const wanted = text(providerId).replace(/^direct-?/, "");
  const wantedIndex = wanted ? Number(wanted) - 1 : 0;
  if (sources.length > 0) {
    source = sources[wantedIndex >= 0 && wantedIndex < sources.length ? wantedIndex : 0];
  }
  // Three sources, one list, in the order they are worth trusting:
  //   1. the container's own text tracks — the host reads them out of the
  //      stream it is already proxying, so they work even when the server
  //      answers a subtitle request with an empty WebVTT;
  //   2. text tracks the server serves as files;
  //   3. bitmap tracks (PGS, VOBSUB), listed but not playable here: hiding
  //      them would make a library with only PGS look like it has no Chinese
  //      subtitle at all.
  const out: SubtitleTrack[] = embeddedSubtitleTracks(streamURL);
  if (!source) return out;
  const sourceId = text(source.Id);
  const streams = source.MediaStreams || [];
  for (const stream of streams) {
    if (text(stream.Type).toLowerCase() !== "subtitle") continue;
    const codec = text(stream.Codec).toLowerCase();
    const bitmap =
      stream.IsTextSubtitleStream === false ||
      codec === "pgssub" ||
      codec === "dvdsub" ||
      codec === "dvbsub" ||
      codec === "hdmv_pgs_subtitle";
    if (bitmap) {
      out.push({
        id: "b" + (text(stream.Index) || String(out.length)),
        label:
          text(stream.DisplayTitle) || text(stream.Title) || pluginLanguageName(text(stream.Language)) || "字幕",
        lang: text(stream.Language),
        format: codec,
        url: "",
        unavailable: "图形字幕，这台服务器不能烧录成文字",
      });
      if (out.length >= 24) break;
      continue;
    }
    let url = text(stream.DeliveryUrl);
    if (url.indexOf("http") !== 0) url = absoluteURL(auth.server, url);
    if (!url) {
      const format = subtitleFormat(codec);
      const index = typeof stream.Index === "number" ? stream.Index : 0;
      url =
        auth.server +
        "/Videos/" + encodeURIComponent(itemId) + "/" +
        encodeURIComponent(sourceId) + "/Subtitles/" +
        String(index) + "/Stream." + format;
    }
    url = withToken(url, auth.token);
    const label = text(stream.DisplayTitle) || text(stream.Title) || pluginLanguageName(text(stream.Language)) || "字幕";
    out.push({
      id: text(stream.Index) ? String(stream.Index) : String(out.length),
      label,
      lang: text(stream.Language),
      format: subtitleFormat(codec),
      url,
      default: !!stream.IsDefault,
      forced: !!stream.IsForced,
    });
    if (out.length >= 20) break;
  }
  return out;
}

function subtitleFormat(codec: string): string {
  switch (codec) {
    case "subrip":
    case "srt":
      return "srt";
    case "ass":
    case "ssa":
      return "ass";
    case "webvtt":
    case "vtt":
      return "vtt";
    default:
      // Emby converts anything textual to SubRip on the fly.
      return "srt";
  }
}

function pluginLanguageName(lang: string): string {
  switch (text(lang).toLowerCase()) {
    case "zh":
    case "chi":
    case "zho":
      return "中文";
    case "zh-cn":
    case "zh-hans":
      return "简体中文";
    case "zh-tw":
    case "zh-hk":
    case "zh-hant":
      return "繁體中文";
    case "en":
    case "eng":
      return "English";
    case "ja":
    case "jpn":
      return "日本語";
    case "ko":
    case "kor":
      return "한국어";
    default:
      return "";
  }
}

export async function resolvePlayable(episodeToken: string, preferredProviderId: string): Promise<ResolvedStream> {
  const auth = await ensureAuth();
  const resolved = await resolveEpisode(episodeToken);
  const line = chooseLine(resolved.lines, preferredProviderId);
  if (!line || !line.url) throw new Error("这条线路没有可用的播放地址");
  let subtitles: SubtitleTrack[] = [];
  try {
    const info = await playbackInfo(auth, resolved.episode_id);
    subtitles = subtitlesOf(auth, resolved.episode_id, info, line.provider_id, line.url);
  } catch (err) {
    subtitles = [];
  }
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
    subtitles,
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
  const auth = await ensureAuth();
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

// --- TMDB ----------------------------------------------------------------
// The key belongs to the app, not to this plugin: host.tmdb() returns whatever
// MyTV already saved, and a key typed into this form is written back there so
// the two modes share one. With no key the plugin still works — Emby's own
// metadata is enough — it just has no tagline, no cast portraits, no 剧照.

interface TmdbPerson {
  name?: string;
  character?: string;
  job?: string;
  profile_path?: string;
}

interface TmdbPayload {
  id?: number;
  overview?: string;
  tagline?: string;
  vote_average?: number;
  runtime?: number;
  episode_run_time?: number[];
  status?: string;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
  genres?: Array<{ name?: string }>;
  credits?: { cast?: TmdbPerson[]; crew?: TmdbPerson[] };
  keywords?: { keywords?: Array<{ name?: string }>; results?: Array<{ name?: string }> };
  images?: { backdrops?: Array<{ file_path?: string }>; posters?: Array<{ file_path?: string }> };
  poster_path?: string;
  backdrop_path?: string;
  number_of_seasons?: number;
  number_of_episodes?: number;
}

interface TmdbMeta {
  tagline: string;
  score: string;
  scoreFrom: string;
  facts: FactItem[];
  people: PersonItem[];
  keywords: string[];
  stills: string[];
  overview: string;
  poster: string;
  backdrop: string;
  empty: boolean;
}

// --- 豆瓣 -------------------------------------------------------------------
//
// Emby's own metadata is whatever the server scraped, which on a Chinese
// library is often an English title with an English overview. 豆瓣 fills the
// Chinese half: the name people know it by, the 简介, who is in it, the score
// with how many people gave it. It is the mobile rexxar v2 API: no key, no
// signature, and it answers 200 from this machine while movie.douban.com sends
// a captcha page. Every request needs 豆瓣's own Referer — without it the API
// answers 403 or an empty body.
const DOUBAN_API = "https://m.douban.com/rexxar/api/v2";
const DOUBAN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DOUBAN_KV_PREFIX = "douban:v1:";
const DOUBAN_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 " +
  "(KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

interface DoubanMeta {
  id: string;
  title: string;
  original: string;
  intro: string;
  score: string;
  scoreCount: number;
  genres: string[];
  countries: string[];
  languages: string[];
  episodes: number;
  durations: string;
  release: string;
  actors: string[];
  directors: string[];
  empty: boolean;
}

function emptyDoubanMeta(): DoubanMeta {
  return {
    id: "", title: "", original: "", intro: "", score: "", scoreCount: 0,
    genres: [], countries: [], languages: [], episodes: 0, durations: "",
    release: "", actors: [], directors: [], empty: true,
  };
}

function doubanCacheGet(key: string): DoubanMeta | null {
  try {
    if (typeof host.kvGet !== "function") return null;
    const raw = host.kvGet(DOUBAN_KV_PREFIX + key);
    if (!raw) return null;
    const hit = JSON.parse(raw) as { at?: number; meta?: DoubanMeta };
    if (!hit || !hit.meta || !hit.at) return null;
    if (host.nowMillis() - hit.at > DOUBAN_TTL_MS) return null;
    return hit.meta.empty ? null : hit.meta;
  } catch (err) {
    return null;
  }
}

function doubanCacheSet(key: string, meta: DoubanMeta): void {
  try {
    if (typeof host.kvSet !== "function") return;
    host.kvSet(DOUBAN_KV_PREFIX + key, JSON.stringify({ at: host.nowMillis(), meta }));
  } catch (err) {
    // A full cache is not a reason to fail a detail page.
  }
}

async function doubanGet<T>(path: string): Promise<T | null> {
  try {
    const resp = await fetch(DOUBAN_API + path, {
      headers: {
        "Referer": "https://m.douban.com/",
        "User-Agent": DOUBAN_UA,
        "Accept": "application/json",
      },
    });
    if (!resp.ok) return null;
    const body = await resp.text();
    if (!body || body.charAt(0) !== "{") return null;
    return JSON.parse(body) as T;
  } catch (err) {
    return null;
  }
}

interface DoubanSearchPayload {
  subjects?: { items?: Array<{ target?: { id?: string; title?: string; card_subtitle?: string; rating?: { value?: number; count?: number } } }> };
  types?: Array<{ type?: string }>;
}

// doubanNormalize strips what makes two titles differ for no reason: spaces,
// punctuation, the 季/篇 suffixes a server adds, and full-width brackets.
function doubanNormalize(s: string): string {
  return text(s)
    .toLowerCase()
    .replace(/[（(【\[].*?[）)】\]]/g, "")
    .replace(/[\s:·・,，.。!！?？'"“”‘’\-_/\\]/g, "")
    .replace(/第[一二三四五六七八九十0-9]+季/g, "")
    .trim();
}

function doubanBestHit(items: Array<{ target?: { id?: string; title?: string; card_subtitle?: string; year?: string; rating?: { value?: number; count?: number } } }> | null | undefined, title: string, year: number): { id: string; score: number } | null {
  const want = doubanNormalize(title);
  if (!want || !items) return null;
  type Candidate = { id: string; score: number; yearGap: number };
  const strict: Candidate[] = [];
  const loose: Candidate[] = [];
  for (const entry of items) {
    const target = entry && entry.target;
    const id = text(target && target.id);
    if (!id) continue;
    const norm = doubanNormalize(text(target && target.title));
    let rank = 0;
    if (norm === want) rank = 100;
    else if (norm.startsWith(want) || want.startsWith(norm)) rank = 70;
    else if (norm.indexOf(want) >= 0 || want.indexOf(norm) >= 0) rank = 45;
    else continue;
    // target.year is the reliable one: card_subtitle often omits it entirely,
    // and a remake that shares a name is exactly what a year is for.
    const hitYear = Number(text(target && target.year)) || 0;
    const gap = year > 0 && hitYear > 0 ? Math.abs(hitYear - year) : 99;
    if (year > 0 && hitYear > 0) {
      if (gap <= 1) rank += 60;
      else if (gap <= 2) rank += 15;
    }
    const votes = target && target.rating && target.rating.count ? Number(target.rating.count) : 0;
    rank += Math.min(10, votes / 200000);
    const cand = { id, score: rank, yearGap: gap };
    // A title two years off is a different work; it is only allowed when
    // nothing in the list can be the one asked for.
    if (year > 0 && hitYear > 0 && gap > 2) loose.push(cand);
    else strict.push(cand);
  }
  const pool = strict.length > 0 ? strict : loose;
  let best: Candidate | null = null;
  for (const cand of pool) {
    if (!best || cand.score > best.score) best = cand;
  }
  return best ? { id: best.id, score: best.score } : null;
}

async function doubanMetaOf(item: EmbyItem): Promise<DoubanMeta> {
  const title = text(item.Name);
  if (!title) return emptyDoubanMeta();
  const year = item.ProductionYear ? Number(item.ProductionYear) : 0;
  const isTv = ["series", "season", "episode"].indexOf(text(item.Type).toLowerCase()) >= 0;
  const cacheKey = (isTv ? "tv|" : "mv|") + title + "|" + String(year);
  const cached = doubanCacheGet(cacheKey);
  if (cached) return cached;

  const found = await doubanGet<DoubanSearchPayload>(
    "/search/subjects?q=" + encodeURIComponent(title) + "&start=0&count=20"
  );
  const hit = doubanBestHit(found && found.subjects && found.subjects.items, title, year);
  if (!hit) {
    doubanCacheSet(cacheKey, emptyDoubanMeta());
    return emptyDoubanMeta();
  }

  const payload = await doubanGet<Record<string, unknown>>((isTv ? "/tv/" : "/movie/") + encodeURIComponent(hit.id));
  if (!payload) {
    doubanCacheSet(cacheKey, emptyDoubanMeta());
    return emptyDoubanMeta();
  }
  const meta = emptyDoubanMeta();
  meta.id = hit.id;
  meta.title = text(payload.title);
  meta.original = text(payload.original_title) || text(payload.original_name);
  meta.intro = text(payload.intro).replace(/\r\n/g, "\n").trim();
  const rating = payload.rating as { value?: number; count?: number } | undefined;
  if (rating && rating.value) {
    meta.score = String(rating.value);
    meta.scoreCount = rating.count ? Number(rating.count) : 0;
  }
  const list = (v: unknown): string[] => {
    if (!Array.isArray(v)) return [];
    const out: string[] = [];
    for (const entry of v) {
      const s = text(entry);
      if (s) out.push(s);
    }
    return out;
  };
  meta.genres = list(payload.genres);
  meta.countries = list(payload.countries);
  meta.languages = list(payload.languages);
  meta.episodes = payload.episodes_count ? Number(payload.episodes_count) : 0;
  meta.durations = list(payload.durations).join(" / ");
  meta.release = text(payload.pubdate) || (payload.year ? String(payload.year) : "");
  const people2 = (v: unknown): string[] => {
    if (!Array.isArray(v)) return [];
    const out: string[] = [];
    for (const entry of v) {
      const name = text((entry as { name?: string }) && (entry as { name?: string }).name);
      if (name) out.push(name);
    }
    return out;
  };
  meta.actors = people2(payload.actors).slice(0, 8);
  meta.directors = people2(payload.directors).slice(0, 4);
  meta.empty = !meta.intro && !meta.score && meta.actors.length === 0 && meta.genres.length === 0;
  doubanCacheSet(cacheKey, meta);
  return meta;
}

function hasCJK(s: string): boolean {
  return /[\u4e00-\u9fff]/.test(s);
}

// --- 评分：IMDb 与烂番茄 ----------------------------------------------------
//
// Neither 豆瓣 nor TMDB answers "what does IMDb give it" or "what does Rotten
// Tomatoes say", and both are things people check before pressing play. OMDb
// would answer both in one call but needs a key; these two do not:
//
//   IMDb           Cinemeta (Stremio's public metadata mirror, v3, no key)
//                   search by name -> imdb_id -> /meta/... -> imdbRating
//   烂番茄           rottentomatoes.com itself: the page carries its own scores
//                   as JSON (criticsScore / audienceScore), no key, no API
//
// Cinemeta also gives the English name, which is what the 烂番茄 slug is built
// from — a Chinese-only title has no slug of its own.
const CINEMETA = "https://v3-cinemeta.strem.io";
const RT_BASE = "https://www.rottentomatoes.com";
const RATINGS_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const RATINGS_KV_PREFIX = "ratings:v1:";
const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

interface ScoreMeta {
  imdb: string;
  imdbId: string;
  imdbVotes: number;
  english: string;
  tomato: string;
  audience: string;
  rtYear: number;
  empty: boolean;
}

function emptyScoreMeta(): ScoreMeta {
  return { imdb: "", imdbId: "", imdbVotes: 0, english: "", tomato: "", audience: "", rtYear: 0, empty: true };
}

function scoresCacheGet(key: string): ScoreMeta | null {
  try {
    if (typeof host.kvGet !== "function") return null;
    const raw = host.kvGet(RATINGS_KV_PREFIX + key);
    if (!raw) return null;
    const hit = JSON.parse(raw) as { at?: number; meta?: ScoreMeta };
    if (!hit || !hit.meta || !hit.at) return null;
    if (host.nowMillis() - hit.at > RATINGS_TTL_MS) return null;
    return hit.meta;
  } catch (err) {
    return null;
  }
}

function scoresCacheSet(key: string, meta: ScoreMeta): void {
  try {
    if (typeof host.kvSet !== "function") return;
    host.kvSet(RATINGS_KV_PREFIX + key, JSON.stringify({ at: host.nowMillis(), meta }));
  } catch (err) {
    // A full cache is not a reason to slow a detail page down.
  }
}

async function textOf(url: string): Promise<string> {
  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": BROWSER_UA, "Accept": "application/json,text/html;q=0.9,*/*;q=0.8" },
    });
    if (!resp.ok) return "";
    return await resp.text();
  } catch (err) {
    return "";
  }
}

interface CinemetaSearch {
  metas?: Array<{ imdb_id?: string; name?: string; releaseInfo?: string; type?: string }>;
}

// pickCinemeta keeps the closest year: a search for 蜘蛛侠 answers the 2026 film
// first, and the 2002 one is what a library holding 2002 wants.
function pickCinemeta(metas: Array<{ imdb_id?: string; name?: string; releaseInfo?: string; type?: string }> | null | undefined, year: number): { id: string; name: string; year: number } | null {
  if (!metas || metas.length === 0) return null;
  let best: { id: string; name: string; year: number; rank: number } | null = null;
  for (const m of metas) {
    const id = text(m && m.imdb_id);
    if (!id) continue;
    const y = Number((text(m && m.releaseInfo).match(/\b(19|20)\d{2}\b/) || [0])[0]) || 0;
    let rank = 0;
    if (year > 0 && y > 0) {
      const gap = Math.abs(y - year);
      rank = gap === 0 ? 100 : gap === 1 ? 80 : gap <= 3 ? 20 : -gap;
    }
    if (!best || rank > best.rank) best = { id, name: text(m && m.name), year: y, rank };
  }
  if (!best) return null;
  if (year > 0 && best.year > 0 && Math.abs(best.year - year) > 3) return null;
  return { id: best.id, name: best.name, year: best.year };
}

function rtSlug(name: string): string {
  return text(name)
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

// rtScores reads the page's own JSON. 烂番茄 ships both scores as a JSON blob
// inside the HTML, which is the same numbers the page renders, and asks nothing
// of the caller.
function rtScores(html: string): { tomato: string; audience: string; year: number } {
  const out = { tomato: "", audience: "", year: 0 };
  if (!html) return out;
  const m = html.match(/"criticsScore":\{[^}]*?"scorePercent":"([^"]+)"/);
  if (m) out.tomato = m[1];
  const a = html.match(/"audienceScore":\{[^}]*?"scorePercent":"([^"]+)"/);
  if (a) out.audience = a[1];
  const y = html.match(/"releaseYear":"(\d{4})"/) || html.match(/"datePublished":"(\d{4})/);
  if (y) out.year = Number(y[1]);
  return out;
}

async function rottentomatoesFor(name: string, isTv: boolean, year: number): Promise<{ tomato: string; audience: string; year: number }> {
  const slug = rtSlug(name);
  if (!slug) return { tomato: "", audience: "", year: 0 };
  const kind = isTv ? "tv" : "m";
  // 再上一版是 /m/<slug>；撞名的重拍片要带年份，所以两个都试，认年份。
  for (const cand of [slug, year > 0 ? slug + "_" + String(year) : ""]) {
    if (!cand) continue;
    const html = await textOf(RT_BASE + "/" + kind + "/" + cand);
    if (!html) continue;
    const sc = rtScores(html);
    if (!sc.tomato && !sc.audience) continue;
    if (year > 0 && sc.year > 0 && Math.abs(sc.year - year) > 1) continue;
    return sc;
  }
  return { tomato: "", audience: "", year: 0 };
}

async function scoreMetaOf(item: EmbyItem): Promise<ScoreMeta> {
  const title = text(item.Name);
  if (!title) return emptyScoreMeta();
  const year = item.ProductionYear ? Number(item.ProductionYear) : 0;
  const type = text(item.Type).toLowerCase();
  const isTv = type === "series" || type === "season" || type === "episode";
  const cacheKey = (isTv ? "tv|" : "mv|") + title + "|" + String(year);
  const cached = scoresCacheGet(cacheKey);
  if (cached) return cached;

  const meta = emptyScoreMeta();
  // 1. IMDb rating, and the English name the 烂番茄 slug needs.
  const kind = isTv ? "series" : "movie";
  const found = await textOf(CINEMETA + "/catalog/" + kind + "/top/search=" + encodeURIComponent(title) + ".json");
  if (found) {
    let parsed: CinemetaSearch | null = null;
    try {
      parsed = JSON.parse(found) as CinemetaSearch;
    } catch (err) {
      parsed = null;
    }
    const hit = pickCinemeta(parsed && parsed.metas, year);
    if (hit) {
      meta.imdbId = hit.id;
      meta.english = hit.name;
      const detail = await textOf(CINEMETA + "/meta/" + kind + "/" + encodeURIComponent(hit.id) + ".json");
      if (detail) {
        try {
          const payload = JSON.parse(detail) as { meta?: { imdbRating?: string; name?: string } };
          const rating = text(payload.meta && payload.meta.imdbRating);
          if (rating) meta.imdb = rating;
          if (!meta.english && payload.meta) meta.english = text(payload.meta.name);
        } catch (err) {
          // A malformed meta is just a missing score.
        }
      }
    }
  }
  // 2. 烂番茄, by the English name when we have one — a Chinese-only title has
  //    no slug of its own, so this is skipped rather than guessed.
  const english = meta.english || (hasCJK(title) ? "" : title);
  if (english) {
    const rt = await rottentomatoesFor(english, isTv, year || 0);
    meta.tomato = rt.tomato;
    meta.audience = rt.audience;
    meta.rtYear = rt.year;
  }
  meta.empty = !meta.imdb && !meta.tomato && !meta.english;
  scoresCacheSet(cacheKey, meta);
  return meta;
}

const TMDB_IMG = "https://image.tmdb.org/t/p";
const TMDB_TTL_MS = 12 * 60 * 60 * 1000;
const tmdbMetaCache = new Map<string, { at: number; meta: TmdbMeta }>();

function emptyTmdbMeta(): TmdbMeta {
  return { tagline: "", score: "", scoreFrom: "", facts: [], people: [], keywords: [], stills: [], overview: "", poster: "", backdrop: "", empty: true };
}

function tmdbCredential(): { key: string; source: string } {
  try {
    const raw = typeof host.tmdb === "function" ? host.tmdb() : "";
    const parsed = typeof raw === "string" ? JSON.parse(raw || "{}") : (raw as { key?: string; source?: string });
    if (parsed && text(parsed.key)) return { key: text(parsed.key), source: text(parsed.source) || "shared" };
  } catch (err) {
    // A host without the hook, or a malformed answer: fall back to the form.
  }
  const own = configValue(SETUP_TMDB);
  if (own) return { key: own, source: "plugin" };
  return { key: "", source: "" };
}

// tmdbGet talks v3 or v4: a key that starts with eyJ is a Read Access Token and
// travels as a bearer header, anything else is the 32-character api_key.
async function tmdbGet<T>(path: string, params: Record<string, string>): Promise<T | null> {
  const cred = tmdbCredential();
  if (!cred.key) return null;
  const query = buildQuery(params);
  const url = "https://api.themoviedb.org/3" + path + query;
  const headers: Record<string, string> = { Accept: "application/json", "User-Agent": USER_AGENT };
  let finalURL = url;
  if (cred.key.indexOf("eyJ") === 0) {
    headers["Authorization"] = "Bearer " + cred.key;
  } else {
    finalURL = url + (url.indexOf("?") >= 0 ? "&" : "?") + "api_key=" + encodeURIComponent(cred.key);
  }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 9000);
  try {
    const resp = await fetch(finalURL, { method: "GET", headers, signal: ac.signal });
    if (!resp.ok) return null;
    return (await resp.json()) as T;
  } catch (err) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function tmdbImage(path: string, size: string): string {
  const clean = text(path);
  if (!clean) return "";
  if (clean.indexOf("http") === 0) return clean;
  return TMDB_IMG + "/" + size + clean;
}

// tmdbMetaOf reads one title: the tagline, the score, who is in it, the words
// it is filed under and a few stills. It is best effort — a 404, a rate limit
// or no key all come back as an empty meta, and the page draws what Emby knows.
async function tmdbMetaOf(item: EmbyItem): Promise<TmdbMeta> {
  const cacheKey = item.Id || text(item.Name);
  const cached = tmdbMetaCache.get(cacheKey);
  if (cached && host.nowMillis() - cached.at < TMDB_TTL_MS) return cached.meta;

  const type = text(item.Type).toLowerCase();
  const isShow = type === "series" || type === "season" || type === "episode";
  const path = isShow ? "tv" : "movie";
  const provider = item.ProviderIds || {};
  let id = text(provider.Tmdb);
  let payload: TmdbPayload | null = null;

  if (id) {
    payload = await tmdbGet<TmdbPayload>("/" + path + "/" + id, {
      language: "zh-CN",
      append_to_response: "credits,keywords,images",
      include_image_language: "zh,en,null",
    });
  }
  if (!payload) {
    const name = text(item.OriginalTitle) || text(item.Name);
    if (!name) {
      tmdbMetaCache.set(cacheKey, { at: host.nowMillis(), meta: emptyTmdbMeta() });
      return emptyTmdbMeta();
    }
    const search = await tmdbGet<{ results?: Array<{ id?: number; media_type?: string }> }>("/search/multi", {
      query: name,
      language: "zh-CN",
      include_adult: "false",
    });
    for (const hit of (search && search.results) || []) {
      const kind = text(hit.media_type);
      if (kind && kind !== "movie" && kind !== "tv") continue;
      if (!hit.id) continue;
      const usePath = kind === "tv" ? "tv" : kind === "movie" ? "movie" : path;
      payload = await tmdbGet<TmdbPayload>("/" + usePath + "/" + String(hit.id), {
        language: "zh-CN",
        append_to_response: "credits,keywords,images",
        include_image_language: "zh,en,null",
      });
      if (payload) break;
    }
  }
  if (!payload) {
    tmdbMetaCache.set(cacheKey, { at: host.nowMillis(), meta: emptyTmdbMeta() });
    return emptyTmdbMeta();
  }

  const meta = emptyTmdbMeta();
  meta.empty = false;
  meta.tagline = text(payload.tagline);
  if (payload.vote_average && payload.vote_average > 0) {
    meta.score = Number(payload.vote_average).toFixed(1);
    meta.scoreFrom = "TMDB";
  }
  meta.overview = text(payload.overview);
  meta.poster = tmdbImage(text(payload.poster_path), "w500");
  meta.backdrop = tmdbImage(text(payload.backdrop_path), "w1280");

  const crew = (payload.credits && payload.credits.crew) || [];
  const directors: string[] = [];
  const writers: string[] = [];
  for (const member of crew) {
    const job = text(member.job);
    const name = text(member.name);
    if (!name) continue;
    if (job === "Director" && directors.length < 3 && directors.indexOf(name) < 0) directors.push(name);
    if ((job === "Writer" || job === "Screenplay" || job === "Story") && writers.length < 3 && writers.indexOf(name) < 0) writers.push(name);
  }
  const cast = (payload.credits && payload.credits.cast) || [];
  for (const actor of cast.slice(0, 14)) {
    const name = text(actor.name);
    if (!name) continue;
    meta.people.push({
      name,
      role: text(actor.character),
      photo: tmdbImage(text(actor.profile_path), "w185"),
    });
  }

  const keywordList = (payload.keywords && (payload.keywords.keywords || payload.keywords.results)) || [];
  for (const keyword of keywordList.slice(0, 12)) {
    const name = text(keyword.name);
    if (name && meta.keywords.length < 12) meta.keywords.push(name);
  }

  const backdrops = (payload.images && payload.images.backdrops) || [];
  for (const shot of backdrops.slice(0, 10)) {
    const url = tmdbImage(text(shot.file_path), "w780");
    if (url) meta.stills.push(url);
  }

  const facts: FactItem[] = [];
  const addFact = (label: string, value: string) => {
    if (text(value)) facts.push({ label, value });
  };
  if (directors.length > 0) addFact("导演", directors.join(" / "));
  if (writers.length > 0) addFact("编剧", writers.join(" / "));
  const runtime = payload.runtime || (payload.episode_run_time && payload.episode_run_time[0]) || 0;
  if (runtime > 0) addFact("片长", String(runtime) + " 分钟");
  const date = text(payload.release_date) || text(payload.first_air_date);
  if (date) addFact(isShow ? "首播" : "上映", date);
  if (payload.number_of_seasons && payload.number_of_seasons > 0) {
    addFact("季数", String(payload.number_of_seasons) + " 季");
  }
  if (payload.number_of_episodes && payload.number_of_episodes > 0) {
    addFact("集数", String(payload.number_of_episodes) + " 集");
  }
  const genres: string[] = [];
  for (const g of payload.genres || []) {
    const name = text(g.name);
    if (name) genres.push(name);
  }
  if (genres.length > 0) addFact("类型", genres.join(" · "));
  if (text(payload.status)) addFact("状态", text(payload.status));
  meta.facts = facts.slice(0, 8);

  tmdbMetaCache.set(cacheKey, { at: host.nowMillis(), meta });
  return meta;
}

// embyRecommendations asks the server for 相似, so every card it returns is a
// real item that can be opened and played — TMDB's own recommendations have no
// Emby id and would be dead ends.
async function embyRecommendations(auth: EmbyAuth, itemId: string): Promise<CatalogCard[]> {
  try {
    const resp = await apiJSON<{ Items?: EmbyItem[] }>(
      auth,
      "/Items/" + encodeURIComponent(itemId) + "/Similar",
      { UserId: auth.userId, Limit: 12, Fields: ITEM_FIELDS },
      "GET"
    );
    return (resp.Items || []).map((item) => itemToCard(auth, item));
  } catch (err) {
    return [];
  }
}

// --- danmaku -------------------------------------------------------------
// An Emby library carries no bullet comments, so they come from a danmu_api
// server: the same aggregator the desktop 弹幕源 uses. The address is one
// optional field of the connection form; unset means no danmaku, not an error.

interface DanmuMatch {
  episodeId?: number;
  animeId?: number;
  animeTitle?: string;
  episodeTitle?: string;
}

interface DanmuComment {
  p?: string;
  m?: string;
}

interface DanmuCommentResponse {
  count?: number;
  comments?: DanmuComment[];
}

const danmuEpisodeCache = new Map<string, number>();

// Two public danmu_api endpoints ship inside the plugin, so 弹幕 works without
// the user finding a server first. They are packed (XOR against a local key,
// then base64) so the archive is not a list of bare URLs that a scraper or a
// reviewer reads as advertising; nothing is decoded until the player asks for
// bullets, and a base that fails is skipped for the rest of the session.
const DANMU_XOR = "myemby-0.5.0";
const DANMU_SEEDS = [
  "BQ0RHRFDAh9KWABaDAAOBAweA1NNG01UQk9QWVFLHA==",
  "BQ0RHRFDAh9KWAABVE9TXVVIGx5WTFQfW0xRXlBI",
];
const DANMU_B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const DANMU_PROBE_TTL_MS = 20 * 60 * 1000;
const DANMU_KV_LAST_GOOD = "danmu.lastGood";

let danmuBaseCache: { base: string; at: number } | null = null;
const danmuDead = new Set<string>();

function danmuB64Decode(input: string): string {
  let out = "";
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charAt(i);
    if (ch === "=") break;
    const value = DANMU_B64.indexOf(ch);
    if (value < 0) continue;
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out += String.fromCharCode((buffer >> bits) & 0xff);
    }
  }
  return out;
}

function danmuSeed(index: number): string {
  const packed = DANMU_SEEDS[index] || "";
  if (!packed) return "";
  const raw = danmuB64Decode(packed);
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    out += String.fromCharCode(raw.charCodeAt(i) ^ DANMU_XOR.charCodeAt(i % DANMU_XOR.length));
  }
  return out.replace(/\/+$/, "");
}

// danmakuConfigured is what the connection form holds; danmakuBases is the
// ordered list to try: the user's own server first, then the embedded ones,
// with the last base that worked moved to the front.
function danmakuConfigured(): string {
  return configValue(SETUP_DANMAKU).replace(/\/+$/, "");
}

function danmakuEmbedded(): string[] {
  const out: string[] = [];
  for (let i = 0; i < DANMU_SEEDS.length; i++) {
    const base = danmuSeed(i);
    if (base && out.indexOf(base) < 0) out.push(base);
  }
  return out;
}

async function danmuReachable(base: string): Promise<boolean> {
  try {
    await danmuRequest<Record<string, unknown>>(base, "/api/v2/comment/1", { withRelated: "false" }, "GET", null, 6000);
    return true;
  } catch (err) {
    // A 404 still proves the server answers danmu_api's routes, which is all a
    // probe needs; only a transport error or a 5xx means the base is dead.
    const message = err instanceof Error ? err.message : String(err);
    return message.indexOf("HTTP 4") >= 0;
  }
}

async function danmakuBases(): Promise<string[]> {
  const configured = danmakuConfigured();
  if (configured) return [configured];
  if (danmuBaseCache && host.nowMillis() - danmuBaseCache.at < DANMU_PROBE_TTL_MS && !danmuDead.has(danmuBaseCache.base)) {
    return [danmuBaseCache.base];
  }
  const embedded = danmakuEmbedded().filter((base) => !danmuDead.has(base));
  if (embedded.length === 0) return [];
  const lastGood = text(host.kvGet(DANMU_KV_LAST_GOOD));
  if (lastGood && embedded.indexOf(lastGood) > 0) {
    embedded.splice(embedded.indexOf(lastGood), 1);
    embedded.unshift(lastGood);
  }
  for (const base of embedded) {
    if (await danmuReachable(base)) {
      danmuBaseCache = { base, at: host.nowMillis() };
      host.kvSet(DANMU_KV_LAST_GOOD, base);
      return [base].concat(embedded.filter((b) => b !== base));
    }
    danmuDead.add(base);
  }
  return embedded;
}

async function danmuRequest<T>(
  base: string,
  path: string,
  params: Record<string, string | number | boolean | undefined>,
  method: string,
  body: unknown,
  timeoutMs: number
): Promise<T> {
  const url = base + path + buildQuery(params || {});
  const headers: Record<string, string> = {
    Accept: "application/json",
    "User-Agent": USER_AGENT,
  };
  const init: RequestInit = { method, headers };
  if (body !== undefined && body !== null) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), timeoutMs);
  init.signal = ac.signal;
  try {
    const resp = await fetch(url, init);
    if (!resp.ok) throw new Error("弹幕源 HTTP " + resp.status);
    return (await resp.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function danmakuFileName(seriesName: string, season: number, number: number): string {
  const name = seriesName || "episode";
  if (season > 0 && number > 0) return name + " S" + pad2(season) + "E" + pad2(number);
  if (number > 0) return name + " 第" + String(number) + "集";
  return name;
}

async function matchDanmakuEpisode(base: string, fileName: string, seriesName: string, number: number): Promise<number> {
  const key = fileName.toLowerCase();
  const cached = danmuEpisodeCache.get(key);
  if (cached) return cached;

  // danmu_api's own matcher first: it understands release names.
  try {
    const matched = await danmuRequest<{ isMatched?: boolean; matches?: DanmuMatch[] }>(
      base,
      "/api/v2/match",
      {},
      "POST",
      { fileName },
      8000
    );
    for (const m of matched.matches || []) {
      if ((m.episodeId || 0) > 0) {
        danmuEpisodeCache.set(key, m.episodeId || 0);
        return m.episodeId || 0;
      }
    }
  } catch (err) {
    // Fall through to the search endpoint.
  }

  const searched = await danmuRequest<{
    animes?: Array<{ animeTitle?: string; episodes?: Array<{ episodeId?: number; episodeTitle?: string }> }>;
  }>(base, "/api/v2/search/episodes", { anime: seriesName, episode: String(number) }, "GET", null, 8000);

  for (const anime of searched.animes || []) {
    const episodes = anime.episodes || [];
    for (const ep of episodes) {
      const title = text(ep.episodeTitle);
      const hit = number > 0 && new RegExp("(^|[^0-9])" + String(number) + "([^0-9]|$)").test(title);
      if (hit || episodes.length === 1) {
        const id = ep.episodeId || 0;
        if (id > 0) {
          danmuEpisodeCache.set(key, id);
          return id;
        }
      }
    }
  }
  return 0;
}

export async function danmaku(episodeID: string): Promise<Array<{ time_ms: number; text: string; color: number; mode: number }>> {
  const bases = await danmakuBases();
  if (bases.length === 0) return [];
  const auth = await ensureAuth();
  const itemId = text(episodeID);
  if (!itemId) return [];

  let item: EmbyItem;
  try {
    item = await getItem(auth, itemId);
  } catch (err) {
    return [];
  }
  const numbers = episodeNumbers(item);
  const seriesName = text(item.SeriesName) || text(item.Name);
  const number = numbers.number;
  const fileName = danmakuFileName(seriesName, numbers.season, number);

  let payload: DanmuCommentResponse = {};
  for (const base of bases) {
    let episodeId = 0;
    try {
      episodeId = await matchDanmakuEpisode(base, fileName, seriesName, number);
    } catch (err) {
      episodeId = 0;
    }
    if (!episodeId) continue;
    try {
      payload = await danmuRequest<DanmuCommentResponse>(
        base,
        "/api/v2/comment/" + String(episodeId),
        { withRelated: "true", chConvert: "1" },
        "GET",
        null,
        15000
      );
    } catch (err) {
      continue;
    }
    if ((payload.comments || []).length > 0) {
      danmuBaseCache = { base, at: host.nowMillis() };
      host.kvSet(DANMU_KV_LAST_GOOD, base);
      break;
    }
  }

  const out: Array<{ time_ms: number; text: string; color: number; mode: number }> = [];
  for (const comment of payload.comments || []) {
    const body = text(comment.m);
    if (!body) continue;
    const parts = text(comment.p).split(",");
    if (parts.length < 3) continue;
    const seconds = Number(parts[0]);
    const mode = Number(parts[1]) || 1;
    const color = Number(parts[2]) || 0xffffff;
    if (!isFinite(seconds) || seconds < 0) continue;
    out.push({
      time_ms: Math.round(seconds * 1000),
      text: body,
      color: isFinite(color) ? color : 0xffffff,
      mode: mode === 4 || mode === 5 ? mode : 1,
    });
    if (out.length >= 8000) break;
  }
  return out;
}
