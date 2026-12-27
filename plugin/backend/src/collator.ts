import { Readable } from 'node:stream';
import { AuthService, UrlReaderService, LoggerService } from '@backstage/backend-plugin-api';
import { catalogEntityReadPermission } from '@backstage/plugin-catalog-common/alpha';
import type { Permission } from '@backstage/plugin-permission-common';
import { IndexableDocument } from '@backstage/plugin-search-common';
import { DocumentCollatorFactory } from '@backstage/plugin-search-common';
import { localSource, listMarkdownFiles, readSourceFile } from './service/local';
import { isNotebookPath, notebookToMarkdown } from './service/notebook';
import { resolveSourceUrl, isFileUrl, isMarkdownPath } from './service/router';

export type MarkdownDocsCollatorOptions = {
  catalog: any;
  urlReader: UrlReaderService;
  auth: AuthService;
  logger: LoggerService;
};

export class MarkdownDocsCollatorFactory implements DocumentCollatorFactory {
  type = 'markdown-docs';
  visibilityPermission: Permission = catalogEntityReadPermission;
  private catalog: any;
  private urlReader: UrlReaderService;
  private auth: AuthService;
  private logger: LoggerService;

  constructor(options: MarkdownDocsCollatorOptions) {
    this.catalog = options.catalog;
    this.urlReader = options.urlReader;
    this.auth = options.auth;
    this.logger = options.logger;
  }

  async getCollator(): Promise<Readable> {
    return Readable.from(this.execute());
  }

  private async *execute(): AsyncGenerator<IndexableDocument> {
    const creds = await this.auth.getOwnServiceCredentials();
    let cursor: string | undefined;
    const batchSize = 100;
    do {
      const response = await this.catalog.queryEntities(
        cursor ? { cursor, limit: batchSize } : { limit: batchSize },
        { credentials: creds },
      );
      cursor = response.pageInfo?.nextCursor;
      for (const entity of response.items ?? []) {
        const sourceUrl = resolveSourceUrl(entity);
        if (!sourceUrl) continue;
        const entityRef = `${entity.kind}:${entity.metadata?.namespace ?? 'default'}/${entity.metadata?.name}`;
        const ns = entity.metadata?.namespace ?? 'default';
        const kind = entity.kind;
        const name = entity.metadata?.name;
        const locationBase = `/catalog/${ns}/${kind.toLowerCase()}/${name}`;

        const local = localSource(sourceUrl);
        let files: string[] = [];
        let all: any[] = [];
        if (local) {
          files = local.file ? [local.file] : await listMarkdownFiles(local.root);
        } else if (isFileUrl(sourceUrl)) {
          files = [sourceUrl.split('/').pop()?.split('?')[0] ?? 'README.md'];
        } else {
          const tree = await this.urlReader.readTree(sourceUrl);
          all = await tree.files();
          files = all.map((f: any) => f.path).filter((p: string) => isMarkdownPath(p)).sort();
        }

        for (const filePath of files) {
          if (!isMarkdownPath(filePath)) continue;
          try {
            let text = '';
            let rawPath = filePath;
            if (local) {
              const target = local.file ?? filePath;
              rawPath = target;
              const buf = await readSourceFile(local.root, target);
              if (!buf) continue;
              text = buf.toString('utf8');
            } else if (isFileUrl(sourceUrl)) {
              rawPath = sourceUrl;
              const res = await this.urlReader.readUrl(sourceUrl);
              const buf = await res.buffer();
              text = buf.toString('utf8');
            } else {
              const target = all.find((f: any) => f.path === filePath);
              if (!target) continue;
              const buf = await target.content();
              text = buf.toString('utf8');
            }
            if (isNotebookPath(rawPath)) {
              text = notebookToMarkdown(text);
            }
            yield {
              title: filePath.split('/').pop() ?? filePath,
              text,
              location: `${locationBase}?path=${encodeURIComponent(filePath)}`,
              authorization: {
                resourceRef: entityRef,
              },
            } as IndexableDocument;
          } catch (err) {
            this.logger.debug(`Failed to index ${entityRef}/${filePath}`, err as any);
          }
        }
      }
    } while (cursor);
  }
}