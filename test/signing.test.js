// Runs against the build: `npm run build && npm test`.
// The expected signature was computed by the server's own code
// (Og.ApiKeys.canonical_string/3 and sign/2) for the same inputs.
const test = require('node:test');
const assert = require('node:assert/strict');
const {
	canonicalString,
	parseApiKey,
	sign,
	signedImage,
} = require('../dist/nodes/Betterimage/signing.js');

const FIELDS = { title: 'C++ tips & tricks: zażółć', size: 'square', description: 'a+b' };

test('canonical string matches the server', () => {
	assert.equal(
		canonicalString('k1', 'blog-card', FIELDS),
		'k1/blog-card?description=a+b&size=square&title=C++ tips & tricks: zażółć',
	);
});

test('signature matches the server', () => {
	const canonical = canonicalString('k1', 'blog-card', FIELDS);
	assert.equal(
		sign('s3cret', canonical),
		'6885785ecb7fb40fc1565e9f505b22c71b506f03bdc197e122b9d9a84bc4d28a',
	);
});

test('signed URL encodes the plus sign and carries the signature', async () => {
	const image = await signedImage({
		apiKey: 'bi_k1_s3cret',
		baseUrl: 'https://betterimage.io/',
		template: 'blog-card',
		fields: { title: FIELDS.title, description: FIELDS.description, tag: '' },
		size: 'square',
	});

	const url = new URL(image.url);
	assert.equal(url.pathname, '/api/v1/i/k1/blog-card.png');
	assert.equal(url.searchParams.get('description'), 'a+b');
	assert.ok(image.url.includes('description=a%2Bb'));
	assert.equal(url.searchParams.has('tag'), false);
	assert.equal(url.searchParams.get('s'), '6885785ecb7fb40fc1565e9f505b22c71b506f03bdc197e122b9d9a84bc4d28a');
	assert.equal(image.width, 1080);
	assert.equal(image.height, 1080);
	assert.match(image.metaTags, /og:image:width" content="1080"/);
});

test('2x doubles the declared size', async () => {
	const image = await signedImage({
		apiKey: 'bi_k1_s3cret',
		baseUrl: 'https://betterimage.io',
		template: 'blog-card',
		fields: { title: 'x' },
		scale: 2,
	});
	assert.equal(image.width, 2400);
	assert.equal(new URL(image.url).searchParams.get('scale'), '2');
});

test('rejects keys that are not betterimage.io keys', () => {
	assert.throws(() => parseApiKey('sk_live_123'), /bi_<keyId>_<secret>/);
});
