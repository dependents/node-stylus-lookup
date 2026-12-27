import fs from 'node:fs';
import path from 'node:path';
import { debuglog } from 'node:util';

const debug = debuglog('stylus-lookup');

/**
 * Resolves a Stylus dependency path using the compiler's lookup order:
 * 1. Relative to `filename`
 * 2. Relative to the importing directory, then additional paths (last to first)
 * 3. As `index.styl` inside a matching subdirectory in the same search order
 *
 * @param  {string} options.dependency  Import/require name (e.g. `'variables'` or `'partials/reset'`)
 * @param  {string} options.filename    Path to the file containing the import
 * @param  {string} options.directory   Root Stylus directory (reserved; not used in resolution)
 * @param  {string[]} [options.paths]   Additional Stylus include paths
 * @return {string} Resolved absolute path, or empty string if not found
 */
export default function lookup({ dependency, filename, directory, paths = [] } = {}) {
  if (dependency === undefined) throw new Error('dependency is not supplied');
  if (filename === undefined) throw new Error('filename is not supplied');
  if (directory === undefined) throw new Error('directory is not supplied');

  const fileDir = path.dirname(filename);

  debug(`trying to resolve: ${dependency}`);
  debug(`filename: ${filename}`);
  debug(`directory: ${directory}`);

  // Use the file's extension if necessary
  const extension = path.extname(dependency) ? '' : path.extname(filename);

  if (!path.isAbsolute(dependency)) {
    const resolved = path.resolve(filename, dependency) + extension;

    debug(`resolved relative dependency: ${resolved}`);

    if (fs.existsSync(resolved)) return resolved;

    debug('resolved file does not exist');
  }

  const searchDirs = path.isAbsolute(dependency) ? [fileDir] : [fileDir, ...paths.toReversed()];

  for (const dir of searchDirs) {
    const file = path.resolve(dir, dependency) + extension;
    debug(`resolving dependency: ${file}`);

    if (fs.existsSync(file)) return file;
  }

  // Like Stylus, try direct matches in all paths before looking for an index.
  for (const dir of searchDirs) {
    const indexFile = path.resolve(dir, dependency, 'index.styl');
    debug(`resolving dependency as an index.styl file: ${indexFile}`);

    if (fs.existsSync(indexFile)) return indexFile;
  }

  debug('could not resolve the dependency');

  return '';
}
