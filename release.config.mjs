/**
 * semantic-release (.forgejo/workflows/main.yml): one version for every deliverable, from the commits since
 * the last one (Conventional Commits).
 * - Forgejo: the image of the cluster (registry.xuty.dev/bia), the tag and the release, with the notes.
 * - GitHub: the tag arrives through the mirror and .github/workflows/main.yml publishes that version to npm
 *   (@litline/bia) and Docker Hub (xutyxd/bia, xutyxd/bia-docs). Versions are never created there: the mirror
 *   deletes from GitHub any tag that Forgejo does not have.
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
                // The version goes in the bundles (footer, OpenAPI), so it is built again once it is known. The
                // image is pushed before the tag exists: if it fails there is no version anywhere.
                prepareCmd: [
                    'node scripts/sync-version.mjs ${nextRelease.version} package.json src/package/package.json src/openapi/definition.json',
                    'npm run build',
                    'node scripts/docker-build.mjs bia ${nextRelease.version} ${nextRelease.channel || ""}',
                ].join(' && '),
            },
        ],
        './scripts/forgejo-release.mjs',
    ],
};
