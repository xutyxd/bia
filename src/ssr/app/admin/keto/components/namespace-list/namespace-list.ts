import { Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

import { LlButton } from '@litline/design/button';
import { LL_CARD } from '@litline/design/card';
import { LlTag } from '@litline/design/tag';

import { KetoNamespacesService } from '../../services/keto-namespaces.service';
import { Loading } from '@common/components/loading/loading';

/** The model of permissions: namespaces, what each relation accepts and the permissions they compute */
@Component({
    selector: 'app-namespace-list',
    imports: [LlTag, Loading, LlButton, ...LL_CARD, TranslocoPipe],
    templateUrl: './namespace-list.html',
    styleUrl: './namespace-list.scss',
})
export class NamespaceList {
    protected readonly ketoNamespacesService = inject(KetoNamespacesService);
}
