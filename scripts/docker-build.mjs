/**
 * Builds the image of the application (bia) or of its docs (bia-docs) from what `npm run build` left, and pushes
 * it to Docker Hub (xutyxd/<name>) for amd64 and arm64.
 *   node scripts/docker-build.mjs bia [version] [channel]
 *   PUSH=false node scripts/docker-build.mjs bia-docs      only builds it, for this machine (docker images)
 *
 * Tags: the version, and `latest` (releases of main) or the channel (`next`, releases of develop).
 * Without version, the one of package.json.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const IMAGES = {
    bia: { dockerfile: 'Dockerfile' },
    'bia-docs': { dockerfile: 'Dockerfile.docs' },
};
const REPOSITORY = process.env.DOCKER_REPOSITORY ?? 'xutyxd';
const PLATFORMS = process.env.DOCKER_PLATFORMS ?? 'linux/amd64,linux/arm64';

const [name, version = JSON.parse(readFileSync('package.json', 'utf8')).version, channel] = process.argv.slice(2);
const image = IMAGES[name];

if (!image) {
    console.error(`Usage: node scripts/docker-build.mjs <${Object.keys(IMAGES).join('|')}> [version] [channel]`);
    process.exit(1);
}

const push = process.env.PUSH !== 'false';
const tags = [version, channel || 'latest'].map((tag) => `${REPOSITORY}/${name}:${tag}`);

const args = [
    'buildx',
    'build',
    '--file',
    image.dockerfile,
    '--build-arg',
    `VERSION=${version}`,
    ...tags.flatMap((tag) => ['--tag', tag]),
    // Several platforms can only be pushed: a local build is for this machine
    ...(push ? ['--platform', PLATFORMS, '--push'] : ['--load']),
    '.',
];

console.log(`docker ${args.join(' ')}`);
execFileSync('docker', args, { stdio: 'inherit' });
