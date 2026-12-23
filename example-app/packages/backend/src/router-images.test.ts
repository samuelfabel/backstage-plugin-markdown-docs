import fs from 'fs/promises';
import http from 'http';
import os from 'os';
import path from 'path';
import express from 'express';
import { createRouter } from 'backstage-plugin-markdown-docs-backend';

describe('docs content images', () => {
  let root: string;
  let server: http.Server;
  let baseUrl: string;

  const pngBytes = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0xff, 0x00, 0xfe,
  ]);

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'markdown-docs-images-'));
    await fs.mkdir(path.join(root, 'docs', 'images'), { recursive: true });
    await fs.writeFile(path.join(root, 'docs', 'guide.md'), '# Guide\n');
    await fs.writeFile(path.join(root, 'docs', 'images', 'logo.png'), pngBytes);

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

  it('serves a local image as raw bytes', async () => {
    const res = await fetch(
      `${baseUrl}/content?entityRef=component%3Adefault%2Fdemo&path=docs%2Fimages%2Flogo.png`,
    );

    expect(res.status).toBe(200);
    const body = Buffer.from(await res.arrayBuffer());
    expect(body.equals(pngBytes)).toBe(true);
  });

  it('still serves Markdown as text', async () => {
    const res = await fetch(
      `${baseUrl}/content?entityRef=component%3Adefault%2Fdemo&path=docs%2Fguide.md`,
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/markdown');
    expect(await res.text()).toBe('# Guide\n');
  });

  it('transcludes Markdown and embeds local images from /content', async () => {
    await fs.writeFile(
      path.join(root, 'docs', 'partial.md'),
      '## Partial\n\n![Logo](images/logo.png)\n',
    );
    await fs.writeFile(
      path.join(root, 'docs', 'guide.md'),
      '--8<-- "partial.md" | markdown | b64\n',
    );

    const res = await fetch(
      `${baseUrl}/content?entityRef=component%3Adefault%2Fdemo&path=docs%2Fguide.md`,
    );

    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/markdown');
    const text = await res.text();
    expect(text).toContain('## Partial');
    expect(text).toContain(
      `![Logo](data:image/png;base64,${pngBytes.toString('base64')})`,
    );
    expect(text).not.toContain('```markdown');
  });
});
