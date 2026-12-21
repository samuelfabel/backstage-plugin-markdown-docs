import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import {
  MAX_SNIPPET_BYTES,
  createLocalSnippetReader,
  createTreeSnippetReader,
  expandSnippets,
} from 'backstage-plugin-markdown-docs-backend';

describe('snippet includes', () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'markdown-docs-snippets-'));
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  async function write(relativePath: string, content: string | Buffer) {
    const target = path.join(root, relativePath);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, content);
  }

  async function expand(markdown: string, docPath = 'guide.md') {
    return expandSnippets(
      markdown,
      createLocalSnippetReader(root, docPath),
    );
  }

  it('includes a file relative to the markdown file with a language fence', async () => {
    await write('guides/code.ts', 'export const answer = 42;\n');
    await write('guides/setup.md', '# Setup\n');

    const result = await expand(
      ['# Guide', '', '--8<-- "code.ts"', '', 'After.'].join('\n'),
      'guides/setup.md',
    );

    expect(result).toContain('```ts\nexport const answer = 42;\n```');
    expect(result).toContain('After.');
  });

  it('includes a file from the source root with a leading slash', async () => {
    await write('shared/values.py', 'print("ok")\n');

    const result = await expand('--8<-- "/shared/values.py"');

    expect(result).toContain('```python\nprint("ok")\n```');
  });

  it('includes a line range', async () => {
    await write('lines.ts', ['one', 'two', 'three', 'four', ''].join('\n'));

    const range = await expand('--8<-- "lines.ts:2:3"');
    expect(range).toContain('```ts\ntwo\nthree\n```');
    expect(range).not.toContain('one');
    expect(range).not.toContain('four');
  });

  it('includes a named section without its marker lines', async () => {
    await write(
      'sections.ts',
      [
        '// --8<-- [start:demo]',
        'const keep = 1;',
        '// --8<-- [end:demo]',
        'const drop = 2;',
        '',
      ].join('\n'),
    );

    const result = await expand('--8<-- "sections.ts:demo"');

    expect(result).toContain('```ts\nconst keep = 1;\n```');
    expect(result).not.toContain('const drop');
    expect(result).not.toContain('[start:demo]');
    expect(result).not.toContain('[end:demo]');
  });

  it('shows errors for bad line ranges and missing sections', async () => {
    await write('lines.ts', 'one\ntwo\n');

    expect(await expand('--8<-- "lines.ts:3:1"')).toContain(
      'Snippet line end is before start.',
    );
    expect(await expand('--8<-- "lines.ts:5:6"')).toContain(
      'Snippet line range is outside the file.',
    );
    expect(await expand('--8<-- "lines.ts:nope"')).toContain(
      'Section &quot;nope&quot; not found.',
    );
  });

  it('blocks path traversal and keeps the rest of the document', async () => {
    await write('../outside.ts', 'const secret = 1;\n');

    const result = await expand(
      ['--8<-- "../outside.ts"', '', 'After.'].join('\n'),
    );

    expect(result).toContain('markdown-docs-snippet-error');
    expect(result).toContain('Path leaves the documentation source.');
    expect(result).not.toContain('const secret');
    expect(result).toContain('After.');
  });

  it('shows an error for a missing file', async () => {
    const result = await expand('--8<-- "missing.ts"');

    expect(result).toContain('markdown-docs-snippet-error');
    expect(result).toContain('missing.ts');
    expect(result).toContain('File not found.');
  });

  it('rejects binary and too large files', async () => {
    await write('binary.bin', Buffer.from([65, 0, 66]));
    await write('large.txt', 'a'.repeat(MAX_SNIPPET_BYTES + 1));

    const result = await expand(
      ['--8<-- "binary.bin"', '', '--8<-- "large.txt"'].join('\n'),
    );

    expect(result).toContain('File looks binary.');
    expect(result).toContain('File is too large');
  });

  it('does not expand directives in code fences or in included Markdown', async () => {
    await write('code.ts', 'export const answer = 42;\n');
    await write('notes.md', '--8<-- "code.ts"\n');

    const result = await expand(
      [
        '```markdown',
        '--8<-- "code.ts"',
        '```',
        '',
        '--8<-- "notes.md"',
      ].join('\n'),
    );

    expect(result).not.toContain('export const answer');
    expect(result.match(/--8<-- "code.ts"/g)).toHaveLength(2);
  });

  it('reads the included file again when it changes', async () => {
    await write('code.ts', 'export const answer = 1;\n');
    const first = await expand('--8<-- "code.ts"');
    await write('code.ts', 'export const answer = 2;\n');
    const second = await expand('--8<-- "code.ts"');

    expect(first).toContain('answer = 1');
    expect(second).toContain('answer = 2');
  });

  it('reads files from a remote file tree', async () => {
    const files = [
      {
        path: 'docs/code.py',
        content: async () => Buffer.from('print("remote")\n'),
      },
      {
        path: 'shared/data.json',
        content: async () => Buffer.from('{"ok": true}\n'),
      },
    ];

    const result = await expandSnippets(
      ['--8<-- "code.py"', '', '--8<-- "/shared/data.json"'].join('\n'),
      createTreeSnippetReader(files, 'docs/guide.md'),
    );

    expect(result).toContain('```python\nprint("remote")\n```');
    expect(result).toContain('```json\n{"ok": true}\n```');
  });
});
