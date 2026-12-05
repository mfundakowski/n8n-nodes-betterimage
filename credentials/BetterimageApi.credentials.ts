import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class BetterimageApi implements ICredentialType {
	name = 'betterimageApi';

	displayName = 'betterimage.io API';

	icon: Icon = { light: 'file:betterimage.svg', dark: 'file:betterimage.dark.svg' };

	documentationUrl = 'https://betterimage.io/api';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			placeholder: 'bi_...',
			description:
				'Create a key under Account settings > API on betterimage.io. The free tier renders 25 watermarked images a month.',
		},
		{
			displayName: 'Base URL',
			name: 'baseUrl',
			type: 'string',
			default: 'https://betterimage.io',
			description: 'Leave as is unless you were given a different server',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/$/, "")}}',
			url: '/api/v1/usage',
		},
	};
}
