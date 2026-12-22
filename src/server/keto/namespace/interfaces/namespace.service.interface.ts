import { KetoNamespace } from '../../../../package';

export interface INamespaceService {
    list: () => Promise<KetoNamespace[]>;
}
