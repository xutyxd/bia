import { Routes } from '@angular/router';

export const KETO_ROUTES: Routes = [
    {
        path: '',
        pathMatch: 'full',
        redirectTo: 'relation-tuples',
    },
    {
        path: 'relation-tuples',
        loadComponent: () => import('./components/tuple-list/tuple-list').then((c) => c.TupleList),
    },
    {
        path: 'check',
        loadComponent: () => import('./components/check-page/check-page').then((c) => c.CheckPage),
    },
    {
        path: 'expand',
        loadComponent: () => import('./components/expand-page/expand-page').then((c) => c.ExpandPage),
    },
    {
        path: 'namespaces',
        loadComponent: () => import('./components/namespace-list/namespace-list').then((c) => c.NamespaceList),
    },
];
