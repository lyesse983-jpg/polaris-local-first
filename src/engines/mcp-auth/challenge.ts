export type McpAuthorizationChallenge = {
  scheme: 'Bearer';
  resourceMetadataUrl?: string;
  scope?: string;
};

export class McpHttpError extends Error {
  readonly status: number;
  readonly responseBody: string;
  readonly wwwAuthenticate: string | null;
  readonly authorizationChallenge: McpAuthorizationChallenge | null;

  constructor(args: {
    message: string;
    status: number;
    responseBody: string;
    wwwAuthenticate: string | null;
    authorizationChallenge: McpAuthorizationChallenge | null;
  }) {
    super(args.message);
    this.name = 'McpHttpError';
    this.status = args.status;
    this.responseBody = args.responseBody;
    this.wwwAuthenticate = args.wwwAuthenticate;
    this.authorizationChallenge = args.authorizationChallenge;
  }
}

function readBearerParameter(value: string, name: string) {
  const pattern = new RegExp(`(?:^|[,\\s])${name}\\s*=\\s*(?:"((?:\\\\.|[^"])*)"|([^,\\s]+))`, 'i');
  const match = value.match(pattern);
  const raw = match?.[1] ?? match?.[2];
  return raw?.replace(/\\([\\"])/g, '$1');
}

export function parseMcpAuthorizationChallenge(
  wwwAuthenticate: string | null,
  responseBody = ''
): McpAuthorizationChallenge | null {
  const bearer = wwwAuthenticate?.match(/(?:^|,)\s*Bearer\b([^]*)/i);
  let resourceMetadataUrl = bearer ? readBearerParameter(bearer[1] ?? '', 'resource_metadata') : undefined;
  let scope = bearer ? readBearerParameter(bearer[1] ?? '', 'scope') : undefined;

  if (!resourceMetadataUrl && responseBody) {
    try {
      const parsed = JSON.parse(responseBody) as Record<string, unknown>;
      if (typeof parsed.resource_metadata === 'string') {
        resourceMetadataUrl = parsed.resource_metadata;
      }
      if (!scope && typeof parsed.scope === 'string') {
        scope = parsed.scope;
      }
    } catch {
      // Keep non-JSON error bodies in the ordinary HTTP error message.
    }
  }

  if (!bearer && !resourceMetadataUrl) return null;
  return {
    scheme: 'Bearer',
    ...(resourceMetadataUrl ? { resourceMetadataUrl } : {}),
    ...(scope ? { scope } : {})
  };
}


