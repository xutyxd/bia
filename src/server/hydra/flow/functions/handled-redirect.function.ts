import { ResponseError } from '@ory/hydra-client-fetch';

/**
 * Hydra answers 410 with `{ redirect_to }` when the request was already accepted or rejected
 * (the user went back in the browser): following it continues the flow.
 */
export async function handledRedirect(error: unknown): Promise<string | undefined> {
    if (!(error instanceof ResponseError) || error.response.status !== 410) {
        return undefined;
    }

    const body = await error.response
        .clone()
        .json()
        .catch(() => undefined);

    return typeof body?.redirect_to === 'string' ? body.redirect_to : undefined;
}
