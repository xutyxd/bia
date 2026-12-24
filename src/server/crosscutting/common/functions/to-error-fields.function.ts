/** `fetch failed` says nothing: the reason is in the causes */
function causes(error: Error) {
    const found: string[] = [];
    let { cause } = error;

    while (cause instanceof Error && found.length < 5) {
        found.push(cause.message || (cause as NodeJS.ErrnoException).code || cause.name);
        cause = cause.cause;
    }

    return found.join(': ') || undefined;
}

/** Without the query: Ory receives there challenges and tokens */
function withoutQuery(url: string) {
    return url.split('?')[0];
}

/** What is worth keeping of something thrown. The errors of the Ory SDKs carry the response */
export function toErrorFields(error: unknown): Record<string, unknown> {
    if (!(error instanceof Error)) {
        return { error_message: typeof error === 'string' ? error : JSON.stringify(error) };
    }

    const response = 'response' in error && error.response instanceof Response ? error.response : undefined;

    return {
        error_name: error.name,
        error_message: error.message,
        error_cause: causes(error),
        error_stack: error.stack,
        ...(response && { upstream_status: response.status, upstream_url: withoutQuery(response.url) }),
    };
}
