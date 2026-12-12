// Keep the native Hugo CLI and Go Modules reproducible on the Mac and in CI.
// The local cache is disposable. No administrator access or global install.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const cache = resolve('.cache');
const tools = join(cache, 'tools');
const platform = `${process.platform}-${process.arch}`;
const hugo = '0.172.1';
const go = '1.27.5';
const checksums = {
  'darwin-arm64': {
    hugo: '58ff71b740d8ae13c20c20e7626268c3d8c5bcd90fa6bd77efbdef7df2e31e1c',
    go: 'fc3e42ad253316ca380b8c79650e5949a2070035240bcba14020400eef19d2b0',
  },
  'linux-x64': {
    hugo: '13d36715c8ec7a9996fa7a7e37cc16e21d7199f044aabb4a8a3cc139d860f37f',
    go: '174b28eaedab04ef98bf14ee72d24122d14f66fcde618c76028b61d9f88fff91',
  },
};

function ensureTool(name, version, url) {
  const directory = join(tools, `${name}-${version}-${platform}`);
  const bin = name === 'go' ? join(directory, 'go', 'bin') : directory;
  if (existsSync(join(bin, name))) return bin;

  const installed = spawnSync(name, ['version'], { encoding: 'utf8' });
  if (installed.status === 0 && (installed.stdout.includes(version) || !checksums[platform])) return '';
  if (!checksums[platform]) throw new Error(`Please install ${name} ${version} on ${platform}.`);

  mkdirSync(tools, { recursive: true });
  const temp = mkdtempSync(join(tools, 'install-'));
  const archive = join(temp, 'archive');
  const unpack = join(temp, 'bin');
  try {
    console.log(`Installing ${name} ${version} for ${platform} in .cache/tools`);
    execFileSync('curl', ['-fsSL', '--retry', '3', '--max-time', '300', '-o', archive, url], { stdio: 'inherit' });
    const digest = createHash('sha256').update(readFileSync(archive)).digest('hex');
    if (digest !== checksums[platform][name]) throw new Error(`Checksum mismatch for ${url}`);
    mkdirSync(unpack);
    if (url.endsWith('.pkg')) {
      const pkg = join(temp, 'pkg');
      execFileSync('pkgutil', ['--expand-full', archive, pkg]);
      copyFileSync(join(pkg, 'Payload', 'hugo'), join(unpack, 'hugo'));
    } else {
      execFileSync('tar', ['-xzf', archive, '-C', unpack, name]);
    }
    renameSync(unpack, directory);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
  return bin;
}

const target = process.platform === 'darwin' ? 'darwin-arm64' : 'linux-amd64';
const hugoPackage = target === 'darwin-arm64' ? 'darwin-universal.pkg' : 'linux-amd64.tar.gz';
const hugoBin = ensureTool('hugo', hugo, `https://github.com/gohugoio/hugo/releases/download/v${hugo}/hugo_${hugo}_${hugoPackage}`);
const goBin = ensureTool('go', go, `https://go.dev/dl/go${go}.${target}.tar.gz`);

if (existsSync('.env')) process.loadEnvFile('.env');
const env = {
  ...process.env,
  PATH: [hugoBin, goBin, process.env.PATH].filter(Boolean).join(':'),
  HUGO_CACHEDIR: join(cache, 'hugo'),
  GOPATH: join(cache, 'gopath'),
  GOCACHE: join(cache, 'go-build'),
};
const args = process.argv.slice(2);
const giscus = {
  REPO: env.PUBLIC_GISCUS_REPO,
  REPOID: env.PUBLIC_GISCUS_REPO_ID,
  CATEGORY: env.PUBLIC_GISCUS_CATEGORY,
  CATEGORYID: env.PUBLIC_GISCUS_CATEGORY_ID,
};
if (!args.includes('server') && Object.values(giscus).every(Boolean)) {
  env.HUGO_PARAMS_COMMENTS_ENABLE = 'true';
  for (const [key, value] of Object.entries(giscus)) {
    env[`HUGO_PARAMS_COMMENTS_GISCUS_${key}`] = value;
  }
}
if (env.PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN && !args.includes('server')) {
  env.HUGO_CLOUDFLARE_ANALYTICS_TOKEN = env.PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN;
}
const result = spawnSync('hugo', args, { stdio: 'inherit', env });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
