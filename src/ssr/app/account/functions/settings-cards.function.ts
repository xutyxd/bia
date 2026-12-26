import { Flow } from '@package';

import { settingsForms } from '../../self-service/functions/flow-forms.function';
import { IFlowForm } from '../../self-service/interfaces/flow-form.interface';

/** Tab of the account where each group of settings goes */
export type SettingsTab = 'security' | 'profile' | 'passkeys';

export interface ISettingsCard {
    form: IFlowForm;
    tab: SettingsTab;
    /** State of the method, when it has one: armed, off, how many keys... */
    state?: { key: string; color: 'success' | 'neutral'; count?: number };
    /** Some node of the group has a message: the user just submitted it */
    touched: boolean;
}

/** The rest go in the one of security */
const TABS: Record<string, SettingsTab> = { profile: 'profile', passkey: 'passkeys' };

/** Nodes that are there only when the method is already set up. Off is not wrong, so it has no color */
function state(form: IFlowForm): ISettingsCard['state'] {
    const nodes = [...form.fields, ...form.primary, ...form.alternatives, ...form.secondary, ...form.providers];
    const named = (name: string) => nodes.filter((node) => node.name === name);

    switch (form.group) {
        case 'totp':
            return named('totp_unlink').length
                ? { key: 'armed', color: 'success' }
                : { key: 'off', color: 'neutral' };
        case 'lookup_secret':
            return named('lookup_secret_disable').length || named('lookup_secret_reveal').length
                ? { key: 'armed', color: 'success' }
                : { key: 'off', color: 'neutral' };
        case 'webauthn':
        case 'passkey': {
            const count = named(`${form.group}_remove`).length;

            return { key: 'keys', color: count ? 'success' : 'neutral', count };
        }
        case 'oidc': {
            const count = named('unlink').length;

            return { key: 'linked', color: count ? 'success' : 'neutral', count };
        }
        default:
            return undefined;
    }
}

/** One card per group of the settings flow, with what the account shows about it */
export function settingsCards(flow: Flow): ISettingsCard[] {
    return settingsForms(flow).map((form) => {
        const nodes = flow.nodes.filter(({ group }) => group === form.group);

        return {
            form,
            tab: TABS[form.group] ?? 'security',
            state: state(form),
            touched: nodes.some(({ messages }) => messages.length > 0),
        };
    });
}
