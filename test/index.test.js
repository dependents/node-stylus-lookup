import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import lookup from '../index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fixtures = (...parts) => path.join(__dirname, 'fixtures', ...parts);

describe('stylus-lookup', () => {
  it('throws if dependency is not supplied', () => {
    expect(() => lookup({
      filename: 'test/fixtures/baz.styl',
      directory: 'test/fixtures'
    })).toThrow(new Error('dependency is not supplied'));
  });

  it('throws if filename is not supplied', () => {
    expect(() => lookup({
      dependency: 'blueprint',
      directory: 'test/fixtures'
    })).toThrow(new Error('filename is not supplied'));
  });

  it('throws if directory is not supplied', () => {
    expect(() => lookup({
      dependency: 'blueprint',
      filename: 'test/fixtures/baz.styl'
    })).toThrow(new Error('directory is not supplied'));
  });

  it('handles index.styl lookup', () => {
    const expected = fixtures('blueprint', 'index.styl');
    const actual = lookup({
      dependency: 'blueprint',
      filename: fixtures('styles.styl'),
      directory: fixtures()
    });

    expect(actual).toBe(expected);
  });

  it('handles .css lookups', () => {
    const expected = fixtures('styles2.css');
    const actual = lookup({
      dependency: 'styles2.css',
      filename: fixtures('styles.styl'),
      directory: fixtures()
    });

    expect(actual).toBe(expected);
  });

  it('handles same directory lookup', () => {
    const expected = fixtures('another.styl');
    const actual = lookup({
      dependency: 'another',
      filename: fixtures('main.styl'),
      directory: fixtures()
    });

    expect(actual).toBe(expected);
  });

  it('handles subdirectory lookup', () => {
    const expected = fixtures('nested', 'foo.styl');
    const actual = lookup({
      dependency: 'nested/foo',
      filename: fixtures('another.styl'),
      directory: fixtures()
    });

    expect(actual).toBe(expected);
  });

  it('handles extensionless lookup', () => {
    const expected = fixtures('another.styl');
    const actual = lookup({
      dependency: 'another',
      filename: fixtures('main.styl'),
      directory: fixtures()
    });

    expect(actual).toBe(expected);
  });

  it('handles extensioned lookup', () => {
    const expected = fixtures('styles.styl');
    const actual = lookup({
      dependency: 'styles.styl',
      filename: fixtures('main.styl'),
      directory: fixtures()
    });

    expect(actual).toBe(expected);
  });

  it('resolves dependency when path.resolve(filename, dependency) exists', () => {
    const expected = fixtures('blueprint', 'index.styl');
    const actual = lookup({
      dependency: 'index.styl',
      filename: fixtures('blueprint'),
      directory: fixtures()
    });

    expect(actual).toBe(expected);
  });

  describe('additional paths', () => {
    const options = {
      filename: fixtures('blueprint', 'example.styl'),
      directory: fixtures(),
      paths: [fixtures(), fixtures('nested')]
    };

    it('searches the last include path first without changing the supplied paths', () => {
      const paths = Object.freeze([...options.paths]);
      expect(lookup({ ...options, paths, dependency: 'another' })).toBe(fixtures('nested', 'another.styl'));
    });

    it('prefers files next to the importer', () => {
      expect(lookup({ ...options, filename: fixtures('main.styl'), dependency: 'another' })).toBe(fixtures('another.styl'));
    });

    it('falls back to earlier paths and respects explicit extensions', () => {
      expect(lookup({ ...options, dependency: 'styles2.css' })).toBe(fixtures('styles2.css'));
    });

    it('prefers a direct file in an include path over a local index', () => {
      expect(lookup({ ...options, filename: fixtures('main.styl'), dependency: 'blueprint' }))
        .toBe(fixtures('nested', 'blueprint.styl'));
    });

    it('finds an index.styl in an include path', () => {
      expect(lookup({ ...options, paths: [fixtures()], dependency: 'blueprint' }))
        .toBe(fixtures('blueprint', 'index.styl'));
    });

    it('keeps absolute imports independent of include paths', () => {
      const dependency = fixtures('another.styl');
      expect(lookup({ ...options, dependency })).toBe(dependency);
    });

    it('returns an empty string after exhausting all paths', () => {
      expect(lookup({ ...options, dependency: 'missing' })).toBe('');
    });
  });

  it('returns empty string for unresolvable dependency', () => {
    const actual = lookup({
      dependency: 'nonexistent',
      filename: fixtures('main.styl'),
      directory: fixtures()
    });

    expect(actual).toBe('');
  });
});
