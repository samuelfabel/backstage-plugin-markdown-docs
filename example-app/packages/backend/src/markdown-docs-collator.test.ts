import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { TestPipeline } from '@backstage/plugin-search-backend-node';
import { MarkdownDocsCollatorFactory } from 'backstage-plugin-markdown-docs-backend';

describe('MarkdownDocsCollatorFactory', () => {
  let root: string;

  beforeEach(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), 'md-collator-'));
    await fs.writeFile(path.join(root, 'guide.md'), '# Guide\\nHello world\\n');
  });

  afterEach(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it('indexes local markdown files', async () => {
    const factory = new MarkdownDocsCollatorFactory({
      catalog: {
        queryEntities: async () => ({
          items: [
            {
              kind: 'Component',
              metadata: {
                name: 'demo',
                namespace: 'default',
                annotations: { 'markdown-docs/source': root },
              },
            },
          ],
          pageInfo: {},
        }),
      } as any,
      urlReader: {} as any,
      auth: {
        getOwnServiceCredentials: async () => ({}),
      } as any,
      logger: { debug: jest.fn(), child: () => ({ debug: jest.fn() }) } as any,
    });

    const collator = await factory.getCollator();
    const pipeline = TestPipeline.fromCollator(collator);
    const { documents } = await pipeline.execute();

    expect(documents).toHaveLength(1);
    expect(documents[0].title).toBe('guide.md');
    expect(documents[0].text).toContain('Hello world');
  });
});