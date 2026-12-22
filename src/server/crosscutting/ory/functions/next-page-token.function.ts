/** Ory paginates with the `Link` header: `</admin/identities?page_token=abc>; rel="next"` */
export function nextPageToken(response: Pick<Response, 'headers'>) {
    const links = response.headers.get('link')?.split(',') || [];
    const next = links.find((link) => link.includes('rel="next"'));
    const [, url] = next?.match(/<([^>]+)>/) || [];

    if (!url) {
        return undefined;
    }

    // Link is relative, base is only needed to parse it
    return new URL(url, 'http://ory').searchParams.get('page_token') || undefined;
}
