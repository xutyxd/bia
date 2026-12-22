import { FlowNode } from '@package';

/** Nodes of a Kratos form, sorted by what they are on the screen */
export interface IFlowForm {
    group: string;
    /** Inputs, texts, images and scripts, in the order Kratos sends them */
    fields: FlowNode[];
    /** Submit of the preferred method: the one the browser uses when the user presses Enter */
    primary: FlowNode[];
    /** Other ways to complete the form: another method, a passkey or a security key */
    alternatives: FlowNode[];
    /** Social sign in, one per provider (OIDC) */
    providers: FlowNode[];
    /** Small actions: resend the code, go back, show the codes again... */
    secondary: FlowNode[];
}
