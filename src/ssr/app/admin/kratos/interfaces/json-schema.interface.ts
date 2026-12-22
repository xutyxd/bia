/** Part of JSON Schema used by the identity schemas of Kratos */
export interface IJSONSchema {
    type?: string;
    title?: string;
    format?: string;
    pattern?: string;
    minLength?: number;
    maxLength?: number;
    required?: string[];
    properties?: Record<string, IJSONSchema>;
}
