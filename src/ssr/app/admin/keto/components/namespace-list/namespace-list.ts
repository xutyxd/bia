import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { S84Badge } from '@xutyxd/shell-84/badge';
import { S84Button } from '@xutyxd/shell-84/button';
import { S84_CARD } from '@xutyxd/shell-84/card';

import { KetoNamespacesService } from '../../services/keto-namespaces.service';

/** The model of permissions: namespaces, what each relation accepts and the permissions they compute */
@Component({
    selector: 'app-namespace-list',
    imports: [S84Badge, S84Button, ...S84_CARD, TranslocoPipe],
    templateUrl: './namespace-list.html',
    styleUrl: './namespace-list.scss',
})
export class NamespaceList {
    protected readonly ketoNamespacesService = inject(KetoNamespacesService);
}
