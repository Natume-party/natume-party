import { build } from 'esbuild';
import { cp, mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import { resolve, relative, sep } from 'node:path';

const output = 'dist';
const { metafile } = await build({
  entryPoints: ['public/js/site.js', 'public/style.css'],
  outdir: output,
  entryNames: 'assets/[name]-[hash]',
  chunkNames: 'assets/[name]-[hash]',
  alias: { three: resolve('public/vendor/three.module.js') },
  bundle: true,
  loader: { '.webp': 'dataurl' },
  splitting: true,
  minify: true,
  target: 'es2022',
  format: 'esm',
  metafile: true,
});
function entry(source) {
  const file = Object.keys(metafile.outputs).find((path) => metafile.outputs[path].entryPoint === source);
  if (!file) throw new Error('构建缺少文件 ' + source);
  return '/' + relative(output, file).split(sep).join('/');
}
const page = await readFile('public/index.html', 'utf8');
const html = page
  .replace('/style.css', entry('public/style.css'))
  .replace('/js/site.js', entry('public/js/site.js'))
  .replace(
    /<script type="importmap">[\s\S]*?<\/script>/,
    `<script>
    if(!location.hash.startsWith('#/')){
      const scene=document.createElement('link');
      scene.rel='modulepreload';
      scene.href='${entry('public/js/main.js')}';
      document.head.append(scene);
    }
  </script>`,
  );
await mkdir(output + '/vendor', { recursive: true });
for (const name of ['favicon.svg', 'apple-touch-icon.png', 'og.jpg', 'vendor/three-LICENSE.txt', 'content']) {
  await cp('public/' + name, output + '/' + name, { recursive: true });
}
await writeFile(output + '/_headers', '/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n');
await writeFile(output + '/index.html', html);
const assets = output + '/assets';
for (const file of await readdir(assets, { withFileTypes: true })) {
  if (!file.isFile() || !/^(?:main|site|guestbook|chunk|style)-[A-Z0-9]{8}\.(?:js|css)$/.test(file.name)) continue;
  const path = assets + '/' + file.name;
  if (!metafile.outputs[path])
    await unlink(path).catch((error) => {
      if (error.code !== 'ENOENT') throw error;
    });
}
