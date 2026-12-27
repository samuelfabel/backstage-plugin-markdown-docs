import fs from 'fs/promises';
import http from 'http';
import os from 'os';
import path from 'path';
import express from 'express';
import { createRouter } from 'backstage-plugin-markdown-docs-backend';

describe('docs content notebooks', () => {
  let root: string;
  let server: http.Server;
  let baseUrl: string;

  const pngBytes = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0x00, 0xfe,
  ]);

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'markdown-docs-notebook-'));
    await fs.mkdir(path.join(root, 'docs'), { recursive: true });
    await fs.writeFile(
      path.join(root, 'docs', 'demo.ipynb'),
      JSON.stringify({
        cells: [
          {
            cell_type: 'markdown',
            source: ['# Demo\n', '\n', 'First **cell**.\n'],
          },
          {
            cell_type: 'code',
            source: 'print("hidden code")',
          },
          {
            cell_type: 'markdown',
            source:
              'Inline math and an image.\n\n![Logo](attachment:logo.png)\n\n![Bad SVG](attachment:bad.svg)\n\n![Bad HTML](attachment:bad.html)\n',
            attachments: {
              'logo.png': {
                'image/png': pngBytes.toString('base64'),
              },
              'bad.svg': {
                'image/svg+xml': Buffer.from('<svg onload="alert(1)"/>').toString(
                  'base64',
                ),
              },
              'bad.html': {
                'text/html': Buffer.from('<script>alert(1)</script>').toString(
                  'base64',
                ),
              },
            },
          },
        ],
        metadata: {},
        nbformat: 4,
        nbformat_minor: 5,
      }),
    );

    const app = express();
    app.use(
      await createRouter({
        catalog: {
          getEntityByRef: async () => ({
            apiVersion: 'backstage.io/v1alpha1',
            kind: 'Component',
            metadata: {
              name: 'demo',
              annotations: { 'markdown-docs/source': root },
            },
          }),
        } as any,
        urlReader: {} as any,
        logger: { error: jest.fn() } as any,
        auth: { getOwnServiceCredentials: async () => ({}) } as any,
      }),
    );

    server = http.createServer(app);
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
    const address = server.address();
    if (!address || typeof address === 'string') {
      throw new Error('Server did not bind to a port');
    }
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  afterEach(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await fs.rm(root, { recursive: true, force: true });
  });

  it('lists notebook files in the tree', async () => {
    const res = await fetch(
      `${baseUrl}/tree?entityRef=component%3Adefault%2Fdemo`,
    );

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.files).toContain('docs/demo.ipynb');
  });

  it('serves notebook Markdown cells and cell attachments as Markdown', async () => {
    const res = await fetch(
      `${baseUrl}/content?entityRef=component%3Adefault%2Fdemo&path=docs%2Fdemo.ipynb`,
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/markdown');
    const text = await res.text();
    expect(text).toContain('# Demo');
    expect(text).toContain('First **cell**.');
    expect(text).not.toContain('hidden code');
    expect(text).toContain(
      `![Logo](data:image/png;base64,${pngBytes.toString('base64')})`,
    );
    expect(text).toContain('![Bad SVG](attachment:bad.svg)');
    expect(text).toContain('![Bad HTML](attachment:bad.html)');
    expect(text).not.toContain('data:image/svg+xml');
    expect(text).not.toContain('data:text/html');
  });
});
