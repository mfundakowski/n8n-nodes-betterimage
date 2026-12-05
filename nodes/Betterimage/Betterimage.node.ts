import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type IHttpRequestOptions,
	type ILoadOptionsFunctions,
	type INodeExecutionData,
	type INodePropertyOptions,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';

import { SIZES, signedImage, type CardSize, type Fields } from './signing';

const CREDENTIAL = 'betterimageApi';

const SIZE_OPTIONS: INodePropertyOptions[] = [
	{ name: "Template's Own Size", value: '' },
	{ name: 'Link Preview (1200x630)', value: 'og' },
	{ name: 'YouTube Thumbnail (1280x720)', value: 'youtube' },
	{ name: 'Square (1080x1080)', value: 'square' },
	{ name: 'Portrait (1080x1350)', value: 'portrait' },
	{ name: 'Story (1080x1920)', value: 'story' },
	{ name: 'Pinterest Pin (1000x1500)', value: 'pinterest' },
];

export class Betterimage implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'betterimage.io',
		name: 'betterimage',
		icon: { light: 'file:betterimage.svg', dark: 'file:betterimage.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description:
			'Render social cards and OG images from your betterimage.io templates, or build signed og:image URLs',
		defaults: { name: 'betterimage.io' },
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: CREDENTIAL, required: true }],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Render Image',
						value: 'render',
						action: 'Render an image from a template',
						description:
							'Render a saved template with new text and pictures and return the PNG. Spends one image of the monthly quota.',
					},
					{
						name: 'Create Signed URL',
						value: 'signedUrl',
						action: 'Create a signed image URL',
						description:
							'Build an image URL for an og:image tag. Nothing is rendered now: the image is drawn when the URL is first fetched.',
					},
					{
						name: 'List Templates',
						value: 'listTemplates',
						action: 'List saved templates',
						description: 'Your saved templates with the fields each one takes',
					},
					{
						name: 'Get Usage',
						value: 'getUsage',
						action: 'Get plan and usage',
						description: "The plan and this month's image quota",
					},
				],
				default: 'render',
			},
			{
				displayName: 'Template Name or ID',
				name: 'template',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getTemplates' },
				required: true,
				default: '',
				description:
					'The saved template to fill in. Design and save templates in the betterimage.io editor. Choose from the list, or specify an ID using an <a href="https://docs.n8n.io/code/expressions/">expression</a>.',
				displayOptions: { show: { operation: ['render', 'signedUrl'] } },
			},
			{
				displayName: 'Fields',
				name: 'fields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				description:
					'What changes on this image. Fields left out keep the template text; layout, fonts and colours never change.',
				displayOptions: { show: { operation: ['render', 'signedUrl'] } },
				options: [
					{
						displayName: 'Author',
						name: 'author',
						type: 'string',
						default: '',
						description: 'Author or byline',
					},
					{
						displayName: 'Background Image URL',
						name: 'background_url',
						type: 'string',
						default: '',
						description: 'Background photo, on a template whose background is a photo',
					},
					{
						displayName: 'Badge',
						name: 'badge',
						type: 'string',
						default: '',
						description: 'Product cards only: a corner sticker such as "SALE"',
					},
					{
						displayName: 'Description',
						name: 'description',
						type: 'string',
						default: '',
						description: 'The line under the headline',
					},
					{
						displayName: 'Footer',
						name: 'footer',
						type: 'string',
						default: '',
						description: 'Footer text, for example a domain',
					},
					{
						displayName: 'Image URL',
						name: 'image_url',
						type: 'string',
						default: '',
						description: 'Picture for the template\'s image slot (PNG, JPEG or WebP, https, up to 5 MB)',
					},
					{
						displayName: 'Logo URL',
						name: 'logo_url',
						type: 'string',
						default: '',
						description: 'The corner logo',
					},
					{
						displayName: 'Price',
						name: 'price',
						type: 'string',
						default: '',
						description: 'Product cards only, for example "$29"',
					},
					{
						displayName: 'Price Note',
						name: 'price_note',
						type: 'string',
						default: '',
						description: 'Product cards only: small print beside the price',
					},
					{
						displayName: 'Price Was',
						name: 'price_was',
						type: 'string',
						default: '',
						description: 'Product cards only: the former price, struck through',
					},
					{
						displayName: 'Rating',
						name: 'rating',
						type: 'number',
						default: 5,
						typeOptions: { minValue: 1, maxValue: 5 },
						description: 'Star rating from 1 to 5, on templates that show one',
					},
					{
						displayName: 'Second Image URL',
						name: 'image2_url',
						type: 'string',
						default: '',
						description: 'Product cards with the window-and-phone frame only: the phone\'s screenshot',
					},
					{
						displayName: 'Tag',
						name: 'tag',
						type: 'string',
						default: '',
						description: 'The small label above the headline',
					},
					{
						displayName: 'Title',
						name: 'title',
						type: 'string',
						default: '',
						description: 'The headline',
					},
				],
			},
			{
				displayName: 'Options',
				name: 'options',
				type: 'collection',
				placeholder: 'Add Option',
				default: {},
				displayOptions: { show: { operation: ['render', 'signedUrl'] } },
				options: [
					{
						displayName: 'Put Output File in Field',
						name: 'binaryPropertyName',
						type: 'string',
						default: 'data',
						description: 'The binary field the PNG is written to (Render Image only)',
					},
					{
						displayName: 'Retina (2x)',
						name: 'scale',
						type: 'boolean',
						default: false,
						description:
							'Whether to render at twice the pixel size for high-DPI screens. Still counts as one image.',
					},
					{
						displayName: 'Size',
						name: 'size',
						type: 'options',
						options: SIZE_OPTIONS,
						default: '',
						description: 'Output canvas. Layouts restack on square and vertical sizes.',
					},
				],
			},
		],
	};

	methods = {
		loadOptions: {
			async getTemplates(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
				const credentials = await this.getCredentials(CREDENTIAL);
				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					CREDENTIAL,
					{
						method: 'GET',
						url: `${baseUrl(credentials.baseUrl)}/api/v1/templates`,
						json: true,
					},
				)) as { templates: Array<{ slug: string; name: string; kind: string; fields: string[] }> };

				return response.templates.map((template) => ({
					name: template.name,
					value: template.slug,
					description: `${template.kind} template, fields: ${template.fields.join(', ')}`,
				}));
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const results: INodeExecutionData[] = [];
		const credentials = await this.getCredentials(CREDENTIAL);
		const base = baseUrl(credentials.baseUrl);

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;

				if (operation === 'listTemplates' || operation === 'getUsage') {
					const path = operation === 'listTemplates' ? 'templates' : 'usage';
					const response = (await this.helpers.httpRequestWithAuthentication.call(this, CREDENTIAL, {
						method: 'GET',
						url: `${base}/api/v1/${path}`,
						json: true,
					})) as IDataObject;

					const rows =
						operation === 'listTemplates' ? (response.templates as IDataObject[]) : [response];

					for (const row of rows) results.push({ json: row, pairedItem: { item: i } });
					continue;
				}

				const template = this.getNodeParameter('template', i) as string;
				const fields = cleanFields(this.getNodeParameter('fields', i, {}) as IDataObject);
				const options = this.getNodeParameter('options', i, {}) as IDataObject;
				const size = (options.size as CardSize | '' | undefined) || undefined;
				const scale: 1 | 2 = options.scale ? 2 : 1;

				if (size && !(size in SIZES)) {
					throw new NodeOperationError(this.getNode(), `Unknown size "${size}"`, { itemIndex: i });
				}

				if (operation === 'signedUrl') {
					const image = await signedImage({
						apiKey: credentials.apiKey as string,
						baseUrl: base,
						template,
						fields,
						size,
						scale,
					});

					results.push({ json: { template, ...image }, pairedItem: { item: i } });
					continue;
				}

				const body: IDataObject = { template, fields: { ...fields } };
				if (size) (body.fields as IDataObject).size = size;
				if (scale === 2) (body.fields as IDataObject).scale = 2;

				const request: IHttpRequestOptions = {
					method: 'POST',
					url: `${base}/api/v1/images`,
					headers: { 'Content-Type': 'application/json', Accept: 'image/png' },
					body: JSON.stringify(body),
					encoding: 'arraybuffer',
					returnFullResponse: true,
					ignoreHttpStatusErrors: true,
				};

				const response = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					CREDENTIAL,
					request,
				)) as { statusCode: number; headers: IDataObject; body: ArrayBuffer };

				const bytes = Buffer.from(response.body);

				if (response.statusCode >= 400) {
					const apiError = parseError(bytes, response.statusCode);
					throw new NodeOperationError(this.getNode(), String(apiError.message), {
						itemIndex: i,
						description: `HTTP ${response.statusCode}${apiError.code ? `, code ${String(apiError.code)}` : ''}`,
					});
				}

				const binaryPropertyName = (options.binaryPropertyName as string) || 'data';
				const fileName = `${template}${size ? `-${size}` : ''}${scale === 2 ? '@2x' : ''}.png`;
				const binary = await this.helpers.prepareBinaryData(bytes, fileName, 'image/png');

				results.push({
					json: {
						template,
						watermarked: response.headers['x-bi-watermarked'] === 'true',
						quotaRemaining: Number(response.headers['x-bi-quota-remaining'] ?? NaN),
					},
					binary: { [binaryPropertyName]: binary },
					pairedItem: { item: i },
				});
			} catch (error) {
				if (this.continueOnFail()) {
					results.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
					continue;
				}

				// NodeOperationError returns an existing NodeOperationError as is,
				// so the API's own message survives this wrap.
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, { itemIndex: i });
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [results];
	}
}

function baseUrl(value: unknown): string {
	return String(value || 'https://betterimage.io').replace(/\/+$/, '');
}

// The API takes strings for every field except rating; empty strings mean
// "keep the template's text", so they are dropped rather than sent.
function cleanFields(fields: IDataObject): Fields {
	const clean: Fields = {};

	for (const [name, value] of Object.entries(fields)) {
		if (value === undefined || value === null || value === '') continue;
		clean[name] = typeof value === 'number' ? value : String(value);
	}

	return clean;
}

// The API answers errors as JSON ({"code": "...", "error": "..."}); the
// node reads them from the raw bytes because the request asked for binary.
function parseError(bytes: Buffer, status: number): JsonObject {
	try {
		const parsed = JSON.parse(bytes.toString('utf8')) as JsonObject;
		return { ...parsed, message: String(parsed.message ?? parsed.error ?? `HTTP ${status}`) };
	} catch {
		return { message: `HTTP ${status}` };
	}
}
