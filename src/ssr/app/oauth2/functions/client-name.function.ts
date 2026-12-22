import { OAuth2FlowClient } from '@package';

/** How to call the application that asks: its name, or its id when it has none */
export function clientName(client: OAuth2FlowClient): string {
    return client.clientName || client.clientId;
}
