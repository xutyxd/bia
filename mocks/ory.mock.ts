import { Identity, Message, ResponseError, Session, UiContainer } from '@ory/kratos-client-fetch';

export const IDENTITY_ID = '9f1c0b3e-6d1c-4f0e-9d57-0c3b8a6f2f10';
export const SESSION_ID = '2c7a6a52-1a3f-4f5e-8f0c-5f2e7a1c9b11';
export const FLOW_ID = '602bdef6-3e42-4adc-8079-c559ab223539';

export function getKratosIdentity(overrides: Partial<Identity> = {}): Identity {
    return {
        id: IDENTITY_ID,
        schema_id: 'default',
        schema_url: 'http://kratos/schemas/default',
        state: 'active',
        traits: { email: 'ada@example.com', username: 'ada' },
        created_at: new Date('2026-01-01T10:00:00Z'),
        updated_at: new Date('2026-01-02T10:00:00Z'),
        ...overrides,
    };
}

export function getKratosSession(overrides: Partial<Session> = {}): Session {
    return {
        id: SESSION_ID,
        active: true,
        identity: getKratosIdentity(),
        authenticated_at: new Date('2026-01-01T10:00:00Z'),
        expires_at: new Date('2026-01-02T10:00:00Z'),
        ...overrides,
    };
}

export function getKratosFlow(ui: Partial<UiContainer> = {}) {
    return {
        id: FLOW_ID,
        ui: { action: 'http://kratos/self-service/login', method: 'POST', nodes: [], ...ui },
    };
}

/** Error thrown by the Kratos client when the answer is not ok */
export function getOryError(status: number, error: { reason?: string; message?: string } = {}) {
    return new ResponseError(new Response(JSON.stringify({ error }), { status }));
}

/** What the `*Raw` methods of the Kratos client return */
export function getRawResponse<T>(data: T, nextPageToken?: string) {
    const headers = new Headers();

    if (nextPageToken) {
        headers.set('link', `</admin/any?page_token=${nextPageToken}>; rel="next"`);
    }

    return { raw: new Response(null, { headers }), value: async () => data };
}

export function getKratosMessage(overrides: Partial<Message> = {}): Message {
    return {
        id: 'message',
        recipient: 'ada@example.com',
        subject: 'Welcome',
        body: 'Hello',
        status: 'sent',
        type: 'email',
        template_type: 'verification_code_valid',
        send_count: 1,
        created_at: new Date('2026-01-01T10:00:00Z'),
        updated_at: new Date('2026-01-01T10:00:00Z'),
        ...overrides,
    };
}
