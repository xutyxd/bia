import { Flow, FlowNode } from '../src/package';

export function getFlowNode(overrides: Partial<FlowNode> = {}): FlowNode {
    return { type: 'input', group: 'default', inputType: 'text', name: 'identifier', messages: [], ...overrides };
}

export function getFlow(overrides: Partial<Flow> = {}): Flow {
    return {
        id: 'flow-id',
        action: 'http://kratos/self-service/login?flow=flow-id',
        method: 'POST',
        messages: [],
        nodes: [],
        ...overrides,
    };
}
