import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import {
  MAX_SNIPPET_BYTES,
  MAX_SNIPPET_DEPTH,
  createLocalBinaryReader,
  createLocalSnippetReader,
  createTreeBinaryReader,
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
    return expandSnippets(markdown, createLocalSnippetReader(root, docPath), {
      docPath,
      readBinary: createLocalBinaryReader(root),
    });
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

  it('transcludes Markdown as Markdown with converted relative URLs', async () => {
    await write('README.md', '# Home\n');
    await write(
      'guides/partial.md',
      [
        '## Partial',
        '',
        'Read [other](./other.md#part) and ![Logo](images/logo.png).',
        '',
        '<img src="./images/logo.png" alt="Logo">',
        '',
        '--8<-- "code.ts"',
        '',
      ].join('\n'),
    );
    await write('guides/code.ts', 'export const x = 1;\n');

    const result = await expand(
      '--8<-- "guides/partial.md" | markdown',
      'README.md',
    );

    expect(result).toContain('## Partial');
    expect(result).toContain('[other](guides/other.md#part)');
    expect(result).toContain('![Logo](guides/images/logo.png)');
    expect(result).toContain('<img src="guides/images/logo.png" alt="Logo">');
    expect(result).toContain('```ts\nexport const x = 1;\n```');
    expect(result).not.toContain('```markdown');
  });

  it('transcludes a selected section and nested Markdown files', async () => {
    await write(
      'partial.md',
      [
        '// --8<-- [start:part]',
        '## Kept',
        '',
        'Only this.',
        '// --8<-- [end:part]',
        '',
        '## Dropped',
        '',
      ].join('\n'),
    );
    await write(
      'outer.md',
      ['Outer start', '', '--8<-- "inner.md" | markdown', '', 'Outer end', ''].join(
        '\n',
      ),
    );
    await write('inner.md', 'Inner **bold**.\n');

    const selected = await expand('--8<-- "partial.md:part" | markdown');
    expect(selected).toContain('## Kept');
    expect(selected).toContain('Only this.');
    expect(selected).not.toContain('## Dropped');

    const nested = await expand('--8<-- "outer.md" | markdown');
    expect(nested).toContain('Outer start');
    expect(nested).toContain('Inner **bold**.');
    expect(nested).toContain('Outer end');
    expect(nested).not.toContain('```markdown');
  });

  it('shows an error for recursive transclusion and stops at the depth limit', async () => {
    await write('loop-a.md', 'A\n\n--8<-- "loop-b.md" | markdown\n');
    await write('loop-b.md', 'B\n\n--8<-- "loop-a.md" | markdown\n');

    const cycle = await expand('--8<-- "loop-a.md" | markdown');
    expect(cycle).toContain('markdown-docs-snippet-error');
    expect(cycle).toContain('Snippet cycle detected');
    expect(cycle).toContain('loop-a.md');
    expect(cycle).toContain('B');

    const count = MAX_SNIPPET_DEPTH + 1;
    for (let index = 0; index < count; index += 1) {
      const next =
        index === count - 1
          ? 'End.'
          : `--8<-- "deep-${index + 1}.md" | markdown`;
      await write(`deep-${index}.md`, `${next}\n`);
    }
    const deep = await expand('--8<-- "deep-0.md" | markdown');
    expect(deep).toContain(`Snippet nesting is too deep`);
    expect(deep).not.toContain('End.');
  });

  it('strips comments and event attributes with the striphtml filter', async () => {
    await write(
      'raw.md',
      [
        '<!-- hidden comment -->',
        '<span onclick="alert(1)" ONMOUSEOVER=\'x()\'>Safe text</span>',
        '<img src="a.png" onerror=alert(1)>',
        '',
      ].join('\n'),
    );

    const result = await expand('--8<-- "raw.md" | markdown | striphtml');
    expect(result).not.toContain('hidden comment');
    expect(result).not.toContain('onclick');
    expect(result).not.toContain('ONMOUSEOVER');
    expect(result).not.toContain('onerror');
    expect(result).toContain('<span>Safe text</span>');
    expect(result).toContain('<img src="a.png">');

    const missingMarkdown = await expand('--8<-- "raw.md" | striphtml');
    expect(missingMarkdown).toContain('markdown-docs-snippet-error');
    expect(missingMarkdown).toContain('needs the');
    const unknown = await expand('--8<-- "raw.md" | nope');
    expect(unknown).toContain('Unknown snippet filter');
  });

  it('embeds local images as base64 with the b64 filter', async () => {
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02,
    ]);
    const gifBytes = Buffer.from('GIF89a');
    const benignSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>';
    const maliciousSvg = [
      '<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>',
      '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" onload="alert(1)">',
      '<script>alert(2)</script>',
      '<a xlink:href="javascript:alert(3)"><circle cx="5" cy="5" r="4"/></a>',
      '<foreignObject><object data="https://evil.example/x"></object></foreignObject>',
      '<use xlink:href="&xxe;"/>',
      '</svg>',
    ].join('');
    await write('docs/images/logo.png', pngBytes);
    await write('docs/images/dot.gif', gifBytes);
    await write('docs/images/benign.svg', benignSvg);
    await write('docs/images/malicious.svg', maliciousSvg);
    await write(
      'docs/partial.md',
      [
        '![Logo](images/logo.png "Title")',
        '',
        '<img src="images/dot.gif" alt="Dot">',
        '',
        '![Benign SVG](images/benign.svg)',
        '',
        '<img src="images/malicious.svg" alt="Malicious SVG">',
        '',
        '![External](https://example.com/a.png)',
        '',
        '![Missing](images/missing.png)',
        '',
        '![Bad](../../outside.png)',
        '',
      ].join('\n'),
    );

    const result = await expand(
      '--8<-- "partial.md" | markdown | b64',
      'docs/guide.md',
    );

    expect(result).toContain(
      `![Logo](data:image/png;base64,${pngBytes.toString('base64')} "Title")`,
    );
    expect(result).toContain(
      `<img src="data:image/gif;base64,${gifBytes.toString('base64')}" alt="Dot">`,
    );
    expect(result).toContain('![Benign SVG](images/benign.svg)');
    expect(result).toContain(
      '<img src="images/malicious.svg" alt="Malicious SVG">',
    );
    expect(result).not.toContain('data:image/svg+xml');
    expect(result).not.toContain('<svg');
    expect(result).not.toContain('alert(');
    expect(result).not.toContain('&xxe;');
    expect(result).toContain('![External](https://example.com/a.png)');
    expect(result).toContain('![Missing](images/missing.png)');
    expect(result).toContain('![Bad](../../outside.png)');
    expect(result).toContain('markdown-docs-snippet-error');
    expect(result).toContain('Unsupported image type for base64.');
    expect(result).toContain('File not found.');
    expect(result).toContain('Path leaves the documentation source.');
  });

  it('expands drawio and likec4 blocks that point to a file', async () => {
    await write('guides/diagrams/arch.drawio', '<mxGraphModel />\n');
    await write('shared/model.likec4', 'model {\n  docs = system \'Docs\'\n}\n');

    const result = await expand(
      [
        '```drawio file="diagrams/arch.drawio"',
        'ignored body',
        '```',
        '',
        "```likec4 file='/shared/model.likec4' title=\"Model\"",
        'ignored body',
        '```',
      ].join('\n'),
      'guides/guide.md',
    );

    expect(result).toContain('```drawio\n<mxGraphModel />\n```');
    expect(result).toContain(
      "```likec4 title=\"Model\"\nmodel {\n  docs = system 'Docs'\n}\n```",
    );
    expect(result).not.toContain('ignored body');
  });

  it('keeps inline drawio and likec4 blocks unchanged', async () => {
    const markdown = [
      '```drawio',
      '<mxGraphModel />',
      '```',
      '',
      '```likec4',
      'model {}',
      '```',
    ].join('\n');

    expect(await expand(markdown)).toBe(markdown);
  });

  it('shows errors for missing or unsafe diagram files', async () => {
    await write('../outside.drawio', '<mxGraphModel />\n');

    const result = await expand(
      [
        '```drawio file="missing.drawio"',
        '```',
        '',
        '```likec4 file="../outside.likec4"',
        '```',
        '',
        '```likec4 file="missing.likec4"',
        '```',
      ].join('\n'),
    );

    expect(result).toContain('Diagram file not included');
    expect(result).toContain('missing.drawio');
    expect(result).toContain('File not found.');
    expect(result).toContain('Path leaves the documentation source.');
    expect(result).toContain('missing.likec4');
    expect(result).not.toContain('<mxGraphModel />');
  });

  it('transcludes and embeds images from a remote file tree', async () => {
    const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]);
    const files = [
      {
        path: 'docs/partial.md',
        content: async () => Buffer.from('## Remote\n\n![Logo](logo.png)\n'),
      },
      { path: 'docs/logo.png', content: async () => pngBytes },
    ];

    const result = await expandSnippets(
      '--8<-- "partial.md" | markdown | b64',
      createTreeSnippetReader(files, 'docs/guide.md'),
      {
        docPath: 'docs/guide.md',
        readBinary: createTreeBinaryReader(files),
      },
    );

    expect(result).toContain('## Remote');
    expect(result).toContain(
      `![Logo](data:image/png;base64,${pngBytes.toString('base64')})`,
    );
  });
});
