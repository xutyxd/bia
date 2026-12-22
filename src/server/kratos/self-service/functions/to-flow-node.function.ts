import { UiNode } from '@ory/kratos-client-fetch';

import { FlowNode } from '../../../../package';

import { toFlowMessage } from './to-flow-message.function';

/** Flattens a Kratos UI node, keeping only what a form needs to render it */
export function toFlowNode({ attributes, group, messages, meta }: UiNode): FlowNode {
    const base = {
        group,
        messages: messages.map(toFlowMessage),
        label: meta.label && toFlowMessage(meta.label),
    };

    switch (attributes.node_type) {
        case 'input':
            return {
                ...base,
                type: 'input',
                name: attributes.name,
                inputType: attributes.type,
                value: attributes.value ?? undefined,
                required: attributes.required,
                disabled: attributes.disabled,
                autocomplete: attributes.autocomplete,
                maxLength: attributes.maxlength,
                pattern: attributes.pattern,
                onclickTrigger: attributes.onclickTrigger,
                onloadTrigger: attributes.onloadTrigger,
            };

        case 'text':
            return { ...base, type: 'text', id: attributes.id, text: toFlowMessage(attributes.text) };

        case 'img':
            return {
                ...base,
                type: 'img',
                id: attributes.id,
                src: attributes.src,
                width: attributes.width,
                height: attributes.height,
            };

        case 'a':
            return { ...base, type: 'a', id: attributes.id, href: attributes.href, text: toFlowMessage(attributes.title) };

        case 'script':
            return {
                ...base,
                type: 'script',
                id: attributes.id,
                src: attributes.src,
                integrity: attributes.integrity || undefined,
                crossorigin: attributes.crossorigin || undefined,
                referrerpolicy: attributes.referrerpolicy || undefined,
                nonce: attributes.nonce || undefined,
            };

        default:
            return { ...base, type: 'div', id: attributes.id };
    }
}
