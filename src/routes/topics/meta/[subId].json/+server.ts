// Title, topic and category of one Ensiklopedia sub-category, written at build time as
// /topics/meta/<id>.json (one small file per sub-category). The answer page's load fetches it with
// SvelteKit's `fetch`, so the prerendered page carries it inline and hydration shows the same title;
// on a later visit the browser fetches the static file. The API has no endpoint for one sub-category.
// Outside /topics/detail/ on purpose: a folder named like a page (2574/ next to 2574.html) makes the
// host add a trailing slash and loop.
import { error, json } from '@sveltejs/kit';
import { listTopicSubCategories } from '#lib/api/topics.js';
import type { EntryGenerator, RequestHandler } from './$types';

export const prerender = true;

export const entries: EntryGenerator = async () => [...(await listTopicSubCategories()).keys()].map((id) => ({ subId: String(id) }));

export const GET: RequestHandler = async ({ params }) => {
	const meta = (await listTopicSubCategories()).get(Number(params.subId));
	if (!meta) error(404, 'Not found');
	return json(meta);
};
