import { Flow } from '@package';

import { settingsForms } from '../../self-service/functions/flow-forms.function';
import { IFlowForm } from '../../self-service/interfaces/flow-form.interface';

/** Tab of the console where each group of settings goes */
export type SettingsTab = 'security' | 'profile' | 'passkeys';

export interface ISettingsCard {
    form: IFlowForm;
    /** Silkscreen code of the card (`MFA-01`) */
    code: string;
    tab: SettingsTab;
    /** State of the method, when it has one: armed, off, how many keys... */
    state?: { key: string; color: 'primary' | 'secondary' | 'tertiary' | 'neutral'; count?: number };
    /** Some node of the group has a message: the user just submitted it */
    touched: boolean;
}

const CARDS: Record<string, { code: string; tab: SettingsTab }> = {
    profile: { code: 'ID-01', tab: 'profile' },
    password: { code: 'KEY-02', tab: 'security' },
    totp: { code: 'MFA-01', tab: 'security' },
    lookup_secret: { code: 'REC-02', tab: 'security' },
    webauthn: { code: 'KEY-03', tab: 'security' },
    oidc: { code: 'SSO-01', tab: 'security' },
    passkey: { code: 'PSK-01', tab: 'passkeys' },
};

/** Nodes that are there only when the method is already set up */
function state(form: IFlowForm): ISettingsCard['state'] {
    const nodes = [...form.fields, ...form.primary, ...form.alternatives, ...form.secondary, ...form.providers];
    const named = (name: string) => nodes.filter((node) => node.name === name);

    switch (form.group) {
        case 'totp':
            return named('totp_unlink').length
                ? { key: 'armed', color: 'primary' }
                : { key: 'off', color: 'neutral' };
        case 'lookup_secret':
            return named('lookup_secret_disable').length || named('lookup_secret_reveal').length
                ? { key: 'armed', color: 'primary' }
                : { key: 'off', color: 'neutral' };
        case 'webauthn':
        case 'passkey': {
            const count = named(`${form.group}_remove`).length;

            return { key: 'keys', color: count ? 'secondary' : 'neutral', count };
        }
        case 'oidc': {
            const count = named('unlink').length;

            return { key: 'linked', color: count ? 'secondary' : 'neutral', count };
        }
        default:
            return undefined;
    }
}

/** One card per group of the settings flow, with what the console shows about it */
export function settingsCards(flow: Flow): ISettingsCard[] {
    return settingsForms(flow).map((form) => {
        const card = CARDS[form.group] ?? { code: 'SYS-00', tab: 'security' as const };
        const nodes = flow.nodes.filter(({ group }) => group === form.group);

        return {
            form,
            ...card,
            state: state(form),
            touched: nodes.some(({ messages }) => messages.length > 0),
        };
    });
}
