import { readFile } from 'node:fs/promises';

import { inject, injectable } from 'inversify';

import { CommonTokens, IEnvironmentService } from '../../../crosscutting/common';

import { parseOpl } from '../functions/parse-opl.function';
import { INamespaceService } from '../interfaces';

/** Reads the same file Keto loads: in the cluster, the ConfigMap keto-namespaces mounted in this pod too */
@injectable()
export class NamespaceService implements INamespaceService {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'ketoNamespacesFile'>,
    ) {}

    public async list() {
        const file = this.environment.ketoNamespacesFile;

        // Without it the screens ask for names as free text
        return file ? parseOpl(await readFile(file, 'utf8')) : [];
    }
}
