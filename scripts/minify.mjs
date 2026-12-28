import { readFile, writeFile } from 'node:fs/promises'
import { glob } from 'glob'
import { transform } from 'esbuild'

// Minifies the hand-written scripts in the build folder, which can be given as an
// argument. They share top-level names (code-popup.js uses copy.js), which esbuild
// leaves alone as long as it is not told to bundle or to use a module format.
const files = await glob('assets/js/*.js', {
  cwd: process.argv[2] ?? '_site',
  ignore: '**/*.min.js',
  absolute: true,
})

await Promise.all(files.map(async (file) => {
  const { code } = await transform(await readFile(file, 'utf-8'), { minify: true, sourcefile: file })
  await writeFile(file, code)
}))
