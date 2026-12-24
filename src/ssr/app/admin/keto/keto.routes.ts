import { Routes } from '@angular/router';

import { firstScreenGuard, permissionGuard } from '../guards/permission.guard';

export const KETO_ROUTES: Routes = [
    {
        path: '',
        pathMatch: 'full',
        canActivate: [firstScreenGuard('keto')],
        children: [],
    },
    {
        path: 'graph',
        canActivate: [permissionGuard('tuples:view')],
        loadComponent: () => import('./components/graph-page/graph-page').then((c) => c.GraphPage),
    },
    {
        path: 'relation-tuples',
        canActivate: [permissionGuard('tuples:view')],
        loadComponent: () => import('./components/tuple-list/tuple-list').then((c) => c.TupleList),
    },
    {
        path: 'check',
        canActivate: [permissionGuard('tuples:view')],
        loadComponent: () => import('./components/check-page/check-page').then((c) => c.CheckPage),
    },
    {
        path: 'expand',
        canActivate: [permissionGuard('tuples:view')],
        loadComponent: () => import('./components/expand-page/expand-page').then((c) => c.ExpandPage),
    },
    {
        path: 'namespaces',
        canActivate: [permissionGuard('tuples:view')],
        loadComponent: () => import('./components/namespace-list/namespace-list').then((c) => c.NamespaceList),
    },
];
