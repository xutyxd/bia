import { Flow, FlowNode } from '@package';

import { IFlowForm } from '../interfaces/flow-form.interface';

const DEFAULT_GROUP = 'default';

/** Methods in the order they are preferred as the main button, when a form offers several */
const PREFERRED_GROUPS = ['password', 'profile', 'code', 'totp', 'lookup_secret', 'webauthn', 'passkey'];

/** Buttons that run a function of the script of Kratos (passkeys, security keys) instead of submitting */
export const isTrigger = (node: FlowNode) => node.type === 'input' && !!node.onclickTrigger;

const isButton = ({ type, inputType }: FlowNode) => type === 'input' && ['submit', 'button'].includes(inputType ?? '');

/** `method` sends the form with one method, any other submit is a secondary action (go back, resend the code) */
export const isMainSubmit = (node: FlowNode) => isButton(node) && !isTrigger(node) && node.name === 'method';

const isProvider = (node: FlowNode) => isButton(node) && ['provider', 'link', 'unlink'].includes(node.name ?? '');

const rank = ({ group }: FlowNode) => {
    const index = PREFERRED_GROUPS.indexOf(group);

    return index === -1 ? PREFERRED_GROUPS.length : index;
};

/** Buttons that take something away: drawn in the color of errors */
export const isDestructive = ({ name }: FlowNode) => /unlink|disable|remove/.test(name ?? '');

function toForm(group: string, nodes: FlowNode[]): IFlowForm {
    const mains = nodes.filter(isMainSubmit).sort((a, b) => rank(a) - rank(b));
    const alternatives = [...mains.slice(1), ...nodes.filter(isTrigger)];
    const secondary = nodes.filter(
        (node) => isButton(node) && !isMainSubmit(node) && !isTrigger(node) && !isProvider(node),
    );
    // Settings of some methods have no `method` button (backup codes, unlink the app): their first action is the main one
    const primary = mains[0] ?? (alternatives.length ? undefined : secondary.shift());

    return {
        group,
        fields: nodes.filter((node) => !isButton(node)),
        primary: primary ? [primary] : [],
        alternatives,
        providers: nodes.filter(isProvider),
        secondary,
    };
}

/** Form of any flow but settings */
export function flowForm({ nodes }: Flow): IFlowForm {
    return toForm(DEFAULT_GROUP, nodes);
}

/**
 * Settings has one form per group (profile, password...), so the required fields of one do not block the others.
 * Nodes of the default group (csrf) go in all of them.
 */
export function settingsForms({ nodes }: Flow): IFlowForm[] {
    const groups = [...new Set(nodes.map(({ group }) => group))].filter((group) => group !== DEFAULT_GROUP);

    return groups.map((group) =>
        toForm(
            group,
            nodes.filter((node) => [DEFAULT_GROUP, group].includes(node.group)),
        ),
    );
}

/** Step of the registration in two steps of Kratos: traits first (1), then the credentials (2) */
export function registrationStep({ nodes }: Flow): 1 | 2 | undefined {
    if (nodes.some(({ name }) => name === 'screen')) {
        return 2;
    }

    const profile = nodes.some((node) => isMainSubmit(node) && node.group === 'profile');

    return profile ? 1 : undefined;
}
