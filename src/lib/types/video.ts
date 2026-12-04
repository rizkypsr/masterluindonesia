// Video API (Rust only): masterlu_api/docs/VIDEO_API.md

export interface VideoMenuSub {
	id: number;
	title: string;
	group_count: number;
}

export interface VideoMenuRoot {
	id: number;
	title: string;
	children: VideoMenuSub[];
}

export interface VideoCard {
	id: number;
	title: string | null;
	url: string | null;
	youtube_id: string | null;
	thumbnail: string | null;
	has_subtitles: boolean;
	clip_count: number;
}

export interface VideoCategoryRef {
	id: number;
	title: string;
	parent: { id: number; title: string } | null;
}

export interface VideoGroup {
	id: number;
	title: string | null;
	/** null when only the sub-groups hold videos. */
	video: VideoCard | null;
	children: { id: number; title: string | null; video: VideoCard }[];
}

export interface VideoCategoryDetail {
	category: VideoCategoryRef;
	groups: VideoGroup[];
}

export interface VideoSubtitle {
	timestamp: number;
	timestamp_formatted: string;
	/** Sanitised HTML, lines separated by \n (render with white-space: pre-line). */
	content: string;
	text: string;
}

export interface VideoRelatedChapter {
	type: 'book' | 'topic2' | 'topic3';
	chapter_id: number;
	chapter_title: string | null;
	parent_id: number;
	parent_title: string | null;
}

export interface VideoDetail {
	video: {
		id: number;
		title: string | null;
		synopsis: string | null;
		url: string | null;
		youtube_id: string | null;
		thumbnail: string | null;
		city: string | null;
	};
	parent: { id: number; title: string | null } | null;
	category: VideoCategoryRef | null;
	groups: { id: number; title: string | null }[];
	related_chapters: VideoRelatedChapter[];
	subtitles: VideoSubtitle[];
	clip_groups: { id: number; name: string | null; clips: VideoCard[] }[];
}

export interface ChapterVideo {
	id: number;
	title: string | null;
	synopsis: string | null;
	url: string | null;
	youtube_id: string | null;
	thumbnail: string | null;
	date: string | null;
	seq: number | null;
	has_subtitles: boolean;
	clip_count: number;
}

export interface ChapterVideos {
	chapter: {
		type: 'book' | 'topic2' | 'topic3';
		id: number;
		title: string | null;
		parent: { id: number; title: string | null } | null;
		group_id: number | null;
	};
	videos: ChapterVideo[];
}

/** A video search row, same fields as the old Node POST /search video rows. */
export interface VideoSearchItem {
	id: number;
	header_id: number;
	title: string;
	detail: string;
	full_detail: string;
	timestamp: number;
	timestamp_formatted?: string | null;
	type: string;
	description_wa: string;
	sub_group_name?: string | null;
}
