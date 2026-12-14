export {};

declare global {
	const host: {
		config(): { baseUrl: string; proxyUrl: string; direct: boolean; hevcAudioProbe?: boolean };
		hmacSHA256Hex(secret: string, message: string): string;
		sha256Hex(message: string): string;
		md5Hex(message: string): string;
		randomHex(numBytes?: number): string;
		nowMillis(): number;
		kvGet(key: string): string | undefined;
		kvSet(key: string, value: string | null | undefined): void;
		// setup reads the connection form the host keeps for this plugin:
		// the values the user submitted through manifest.setup, plus whatever
		// the plugin added with setupSave. An empty string clears a key.
		setup(): Record<string, string> | string;
		setupSave(values: Record<string, string>): void;
		// tmdb is the app-wide TMDB credential (the one MyTV uses), so a plugin
		// does not make the user paste a second key. source is "shared",
		// "plugin" or "".
		tmdb(): { key: string; source: string } | string;
		tmdbSave(key: string): void;
		// mkvTracks lists the audio/embedded-subtitle tracks of an MKV the player
		// is currently proxying. image=true marks bitmap codecs (PGS/VobSub),
		// which no server can turn into text — grey them out, do not offer them.
		// Empty for anything that is not an active MKV proxy route.
		mkvTracks(streamUrl: string): EmbeddedTrack[];
		// mkvCues returns the cues parsed so far for trackNum. Only segments
		// already streamed are covered, so poll during playback instead of
		// expecting the whole file up front.
		mkvCues(streamUrl: string, trackNum: number): EmbeddedCue[];
		getCookieHeader(rawUrl: string): string;
		importCookie(rawCookie: string, targetUrl?: string): void;
		clearCookies(): void;
	};
}

export interface EmbeddedTrack {
	num: number;
	codec: string;
	name?: string;
	language?: string;
	forced?: boolean;
	default?: boolean;
	image?: boolean;
}

export interface EmbeddedCue {
	startMillis: number;
	endMillis: number;
	text: string;
}

export interface FilterOption {
	value: string;
	label: string;
}

export interface FilterGroup {
	key: string;
	label: string;
	options: FilterOption[];
}

export interface ChannelSpec {
	id: string;
	title: string;
	kind: "shelves" | "grid" | "short_feed";
	filters?: FilterGroup[];
}

export interface SetupField {
	key: string;
	label: string;
	placeholder?: string;
	hint?: string;
	kind?: "text" | "password";
	required?: boolean;
	/** Sealed at rest (DPAPI on Windows); never stored in clear text. */
	secret?: boolean;
}

export interface SetupSpec {
	title?: string;
	hint?: string;
	submitLabel?: string;
	fields: SetupField[];
	/** Derived keys the plugin writes itself that must also be sealed. */
	secretKeys?: string[];
}

export interface CatalogCard {
	id: string;
	work_id?: string;
	title: string;
	content_kind?: string;
	year?: number;
	area?: string;
	language?: string;
	genres?: string[];
	actors?: string[];
	directors?: string[];
	poster_url?: string;
	backdrop_url?: string;
	remarks?: string;
	description?: string;
	heat_value?: number;
	score?: string;
	playable?: boolean;
	/** How much of this title has been watched, 0..1; a 继续观看 row draws it. */
	progress?: number;
}

export interface FeedSection {
	id: string;
	/** hero | shelf | list | rank | progress | grid — the layout the host draws. */
	type?: string;
	title: string;
	subtitle?: string;
	cards: CatalogCard[];
	/** Catalog channel the section's 查看全部 opens. */
	more?: string;
}

export interface HomeFeed {
	sections: FeedSection[];
	next_cursor?: string;
	has_more?: boolean;
}

export interface BrowseQuery {
	query?: string;
	kind?: string;
	genre?: string;
	area?: string;
	year?: string;
	sort?: string;
	page?: number;
	limit?: number;
	filters?: Record<string, string>;
}

export interface BrowsePage {
	cards: CatalogCard[];
	page: number;
	has_more: boolean;
}

export interface Suggestion {
	label: string;
	subtitle?: string;
	variant_id?: string;
	playable?: boolean;
}

export interface PlaybackEntry {
	episode_id: string;
	token: string;
	display_name?: string;
	episode_number?: number;
	provider_id?: string;
	play_from?: string;
	resolve_required?: boolean;
}

export interface ShortDramaItem {
	card: CatalogCard;
	playback_entry: PlaybackEntry;
}

export interface ShortDramaFeed {
	items: ShortDramaItem[];
	next_cursor?: string;
	has_more?: boolean;
}

export interface CalendarDay {
	day: string;
	label: string;
	cards: CatalogCard[];
}

export interface SeasonVariant {
	id: string;
	title: string;
	season?: string;
	remarks?: string;
}

export interface PersonItem {
	name: string;
	role?: string;
	photo?: string;
}

export interface FactItem {
	label: string;
	value: string;
}

export interface WorkDetail {
	card: CatalogCard;
	description?: string;
	current_episode_count?: number;
	total_episode_count?: number;
	episode_progress_text?: string;
	variants?: SeasonVariant[];

	tagline?: string;
	score?: string;
	/** Where score came from: "TMDB", "Emby"… */
	score_from?: string;
	facts?: FactItem[];
	people?: PersonItem[];
	keywords?: string[];
	stills?: string[];
	recommendations?: CatalogCard[];
}

export interface EpisodeItem {
	id: string;
	number: number;
	track?: string;
	key?: string;
	title: string;
	token: string;
	playback_count?: number;
	/** Season the episode belongs to; the host groups by it when it is set. */
	season?: number;
	/** The episode's own name, drawn under 第N集 instead of replacing it. */
	subtitle?: string;
}

export interface EpisodePage {
	episodes: EpisodeItem[];
	offset: number;
	limit: number;
	total_count: number;
	has_more: boolean;
}

export interface LineOption {
	id: string;
	provider_id: string;
	label: string;
	url: string;
	url_kind: string;
	resolve_required?: boolean;
	preference_weight?: number;
	quality?: string;
	/** direct | transcode — the host groups the picker by this. */
	kind?: string;
	/** Small spec chips: 4K, HDR, HEVC, 5.1. */
	badges?: string[];
	/** Secondary line: bitrate, size, container. */
	note?: string;
	/** The line's spec, five fields and no more: the picker's second row. */
	width?: number;
	height?: number;
	bitrate?: number;
	codec?: string;
	hdr?: string;
	channels?: string;
}

export interface SubtitleTrack {
	id: string;
	label: string;
	lang?: string;
	format?: string;
	url: string;
	headers?: Record<string, string>;
	default?: boolean;
	forced?: boolean;
	/** A text track inside the container, by track number: the host reads its
	 * cues from the stream it is proxying (host.mkvCues). */
	embedded?: number;
	/** Listed but not playable, with the reason to print beside it. */
	unavailable?: string;
}

/** A subtitle track found in the container, as host.mkvTracks reports it. */
export interface EmbeddedTrack {
	num: number;
	codec: string;
	name?: string;
	language?: string;
	forced?: boolean;
	default?: boolean;
	/** Bitmap (PGS, VOBSUB): the host cannot turn it into text. */
	image?: boolean;
}

/** One cue of an embedded track, as host.mkvCues reports it. */
export interface EmbeddedCue {
	start_ms: number;
	end_ms: number;
	text: string;
}

export interface EpisodeResolve {
	episode_id: string;
	episode_token: string;
	display_name?: string;
	episode_number?: number;
	prev_episode_token?: string;
	next_episode_token?: string;
	lines: LineOption[];
}

export interface ResolvedStream {
	stream_url: string;
	/** Stream media kind, e.g. "m3u8", "mp4", "live", "live_audio", "live_hls", "audio", "mp3", "aac". */
	url_kind: string;
	is_live?: boolean;
	provider_id?: string;
	label?: string;
	headers?: Record<string, string>;
	sniff_container_magic?: boolean;
	episode_id?: string;
	episode_token?: string;
	display_name?: string;
	next_episode_token?: string;
	lines?: LineOption[];
	/** Subtitles the server holds for this item; the host fetches and draws them. */
	subtitles?: SubtitleTrack[];
}

export interface DanmakuItem {
	time_ms: number;
	text: string;
	color: number;
	mode: number;
}

export interface AISearchResult {
	answer: string;
	cards: CatalogCard[];
}

export interface AuthInfo {
	signed_in: boolean;
	is_guest?: boolean;
	user_id?: string;
	nickname?: string;
	quota_used?: number;
	quota_max?: number;
}

export interface PluginHooks {
	connect?(values: Record<string, string>): Promise<void> | void;
	channels?(): Promise<ChannelSpec[]> | ChannelSpec[];
	homeFeed?(cursor: string): Promise<HomeFeed>;
	browseCatalog?(q: BrowseQuery): Promise<BrowsePage>;
	suggest?(prefix: string): Promise<Suggestion[]>;
	shortDramaFeed?(sort: string, cursor: string, limit: number): Promise<ShortDramaFeed>;
	watchCalendar?(kind: string): Promise<CalendarDay[]>;
	detail?(variantId: string): Promise<WorkDetail>;
	episodes?(variantId: string, offset: number, limit: number): Promise<EpisodePage>;
	allEpisodes?(variantId: string): Promise<EpisodeItem[]>;
	resolveEpisode?(episodeToken: string): Promise<EpisodeResolve>;
	resolveLine?(ticket: string): Promise<LineOption>;
	resolvePlayable?(episodeToken: string, preferredProviderId: string): Promise<ResolvedStream>;
	danmaku?(episodeId: string, emitBatch?: (batch: DanmakuItem[]) => boolean | void): Promise<DanmakuItem[]>;
	aiSearch?(prompt: string, emitDelta?: (chunk: string) => void): Promise<AISearchResult>;
	authStatus?(): Promise<AuthInfo>;
	importCookie?(raw: string): Promise<void> | void;
	/**
	 * connect runs the connection form the host renders from manifest.setup.
	 * Throw to show the message in the form; the host writes the submitted
	 * values only when this resolves. Read them back with host.setup() and
	 * keep derived secrets (a token) with host.setupSave().
	 */
	connect?(values: Record<string, string>): Promise<void> | void;
	logout?(): Promise<void> | void;
}
