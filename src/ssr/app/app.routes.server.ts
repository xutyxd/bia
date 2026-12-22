import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
    {
        // Only redirects, depending on the session
        path: '',
        renderMode: RenderMode.Client,
    },
    {
        // Private screens: nothing to gain from rendering them in the server
        path: 'admin/**',
        renderMode: RenderMode.Client,
    },
    {
        // Self service screens work without JavaScript
        path: '**',
        renderMode: RenderMode.Server,
    },
];
