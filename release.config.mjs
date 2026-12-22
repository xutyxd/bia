/**
 * semantic-release (.github/workflows/main.yml): one version for every deliverable.
 * - npm: @xutyxd/bia, the client of the API (dist/package, from src/package/package.json), with provenance.
 * - Docker Hub: xutyxd/bia (the application, dist/bia) and xutyxd/bia-docs (Redoc + /specification.json).
 * - GitHub: the tag and the release, with the notes of the commits since the last one (the changelog).
 *
 * main releases `latest`; develop releases prereleases on the channel `next` (npm dist-tag and image tag).
 */
export default {
    branches: ['main', { name: 'develop', prerelease: 'next', channel: 'next' }],
    plugins: [
        '@semantic-release/commit-analyzer',
        '@semantic-release/release-notes-generator',
        [
            '@semantic-release/exec',
            {
                // The version goes in the bundles (footer, OpenAPI), so it is built again once it is known
                prepareCmd:
                    'node scripts/sync-version.mjs ${nextRelease.version} package.json src/package/package.json src/openapi/definition.json && npm run build',
                publishCmd: [
                    'node scripts/docker-build.mjs bia ${nextRelease.version} ${nextRelease.channel || ""}',
                    'node scripts/docker-build.mjs bia-docs ${nextRelease.version} ${nextRelease.channel || ""}',
                ].join(' && '),
            },
        ],
        ['@semantic-release/npm', { pkgRoot: 'dist/package' }],
        '@semantic-release/github',
    ],
};
