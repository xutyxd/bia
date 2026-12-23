import { Routes } from '@angular/router';

import { adminGuard } from './guards/admin.guard';
import { firstScreenGuard } from './guards/permission.guard';

/** One section per product of Ory: /admin/kratos, /admin/hydra and /admin/keto */
export const ADMIN_ROUTES: Routes = [
    {
        path: '',
        loadComponent: () => import('./components/admin-layout/admin-layout').then((c) => c.AdminLayout),
        canActivate: [adminGuard({ denied: '/forbidden' })],
        children: [
            {
                path: '',
                pathMatch: 'full',
                canActivate: [firstScreenGuard()],
                children: [],
            },
            {
                path: 'kratos',
                loadChildren: () => import('./kratos/kratos.routes').then((r) => r.KRATOS_ROUTES),
            },
            {
                path: 'hydra',
                loadChildren: () => import('./hydra/hydra.routes').then((r) => r.HYDRA_ROUTES),
            },
            {
                path: 'keto',
                loadChildren: () => import('./keto/keto.routes').then((r) => r.KETO_ROUTES),
            },
        ],
    },
];
