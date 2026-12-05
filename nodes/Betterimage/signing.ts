// Signed image URLs, the same algorithm as the @betterimage/cards package,
// kept here so the node has no runtime dependencies. The server signs
// `<keyId>/<template>?<name=value&...>` with the fields raw (not URL
// encoded), empty ones dropped, sorted by UTF-8 bytes; `s` is the
// lowercase hex HMAC-SHA256 of that string keyed with the key's secret.

import { createHmac } from 'crypto';

export const SIZES = {
	og: { width: 1200, height: 630 },
	youtube: { width: 1280, height: 720 },
	square: { width: 1080, height: 1080 },
	portrait: { width: 1080, height: 1350 },
	story: { width: 1080, height: 1920 },
	pinterest: { width: 1000, height: 1500 },
} as const;

export type CardSize = keyof typeof SIZES;

export type Fields = Record<string, string | number | undefined | null>;

export interface SignedImage {
	url: string;
	width: number;
	height: number;
	metaTags: string;
}

export function parseApiKey(apiKey: string): { keyId: string; secret: string } {
	const parts = apiKey.trim().split('_');

	if (parts.length !== 3 || parts[0] !== 'bi' || !parts[1] || !parts[2]) {
		throw new Error(
			'Not a betterimage.io API key: expected bi_<keyId>_<secret>. Create one at https://betterimage.io/users/settings/api',
		);
	}

	return { keyId: parts[1], secret: parts[2] };
}

export function normalizeFields(fields: Fields): Array<[string, string]> {
	return Object.entries(fields)
		.filter(([, value]) => value !== undefined && value !== null && value !== '')
		.map(([name, value]) => [name, String(value)] as [string, string])
		.sort(([a], [b]) => compareBytes(a, b));
}

export function canonicalString(keyId: string, template: string, fields: Fields): string {
	const query = normalizeFields(fields)
		.map(([name, value]) => `${name}=${value}`)
		.join('&');

	return `${keyId}/${template}?${query}`;
}

export function sign(secret: string, canonical: string): string {
	return createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');
}

export async function signedImage(options: {
	apiKey: string;
	baseUrl: string;
	template: string;
	fields: Fields;
	size?: CardSize;
	scale?: 1 | 2;
}): Promise<SignedImage> {
	const { keyId, secret } = parseApiKey(options.apiKey);
	const template = options.template.trim();

	if (!template) {
		throw new Error('A template slug is required (List Templates shows them).');
	}

	// size and scale are signed like any other field, so the URL cannot be
	// edited afterwards to render a different canvas on the account's quota.
	const fields: Fields = { ...options.fields };
	if (options.size) fields.size = options.size;
	if (options.scale && options.scale !== 1) fields.scale = options.scale;

	const signature = sign(secret, canonicalString(keyId, template, fields));

	// URLSearchParams uses the form encoding the server decodes with, so a
	// literal plus in the text survives as %2B instead of becoming a space.
	const query = new URLSearchParams(normalizeFields(fields));
	query.set('s', signature);

	const base = options.baseUrl.replace(/\/+$/, '');
	const url = `${base}/api/v1/i/${encodeURIComponent(keyId)}/${encodeURIComponent(template)}.png?${query.toString()}`;

	const size = SIZES[options.size ?? 'og'];
	const scale = options.scale ?? 1;
	const width = size.width * scale;
	const height = size.height * scale;

	const metaTags = [
		`<meta property="og:image" content="${escapeAttribute(url)}" />`,
		`<meta property="og:image:width" content="${width}" />`,
		`<meta property="og:image:height" content="${height}" />`,
		'<meta name="twitter:card" content="summary_large_image" />',
		`<meta name="twitter:image" content="${escapeAttribute(url)}" />`,
	].join('\n');

	return { url, width, height, metaTags };
}

// The server sorts field names by UTF-8 bytes, not by locale.
function compareBytes(a: string, b: string): number {
	return Buffer.compare(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function escapeAttribute(value: string): string {
	return value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');
}
