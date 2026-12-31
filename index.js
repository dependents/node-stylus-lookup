import fs from 'node:fs';
import path from 'node:path';
import { debuglog } from 'node:util';
import { globSync, isDynamicPattern } from 'tinyglobby';

const debug = debuglog('stylus-lookup');

/**
 * Resolves a Stylus dependency path using the compiler's lookup order:
 * 1. Relative to `filename`
 * 2. Relative to the directory containing `filename`
 * 3. As `index.styl` inside a matching subdirectory
 *
 * @param  {string} options.dependency  Import/require name (e.g. `'variables'` or `'partials/reset'`)
 * @param  {string} options.filename    Path to the file containing the import
 * @param  {string} options.directory   Root Stylus directory (reserved; not used in resolution)
 * @return {string} First resolved absolute path, or empty string if not found
 */
export default function lookup(options) {
  return lookupAll(options)[0] ?? '';
}

/**
 * Resolve every file in a Stylus import, in the order Stylus loads them.
 */
export function lookupAll({ dependency, filename, directory } = {}) {
  if (dependency === undefined) throw new Error('dependency is not supplied');
  if (filename === undefined) throw new Error('filename is not supplied');
  if (directory === undefined) throw new Error('directory is not supplied');

  const fileDir = path.dirname(filename);

  debug(`trying to resolve: ${dependency}`);
  debug(`filename: ${filename}`);
  debug(`directory: ${directory}`);

  const pattern = dependency.replaceAll(path.sep, '/');
  if (isDynamicPattern(pattern)) {
    const glob = /\.(?:styl|css)$/iv.test(pattern) ? pattern : `${pattern}.styl`;
    return globSync(glob, {
      cwd: fileDir,
      absolute: true,
      expandDirectories: false,
      followSymbolicLinks: false
    }).map(file => path.normalize(file)).toSorted();
  }

  // Use the file's extension if necessary
  const extension = path.extname(dependency) ? '' : path.extname(filename);

  if (!path.isAbsolute(dependency)) {
    const resolved = path.resolve(filename, dependency) + extension;

    debug(`resolved relative dependency: ${resolved}`);

    if (fs.existsSync(resolved)) return [resolved];

    debug('resolved file does not exist');
  }

  const sameDir = path.resolve(fileDir, dependency) + extension;
  debug(`resolving dependency about the parent file's directory: ${sameDir}`);

  if (fs.existsSync(sameDir)) return [sameDir];

  debug(`resolved file does not exist: ${sameDir}`);

  // Check for dependency/index.styl file
  const indexFile = path.join(path.resolve(fileDir, dependency), 'index.styl');
  debug(`resolving dependency as if it points to an index.styl file: ${indexFile}`);

  if (fs.existsSync(indexFile)) return [indexFile];

  debug(`resolved file does not exist: ${indexFile}`);
  debug('could not resolve the dependency');

  return [];
}
