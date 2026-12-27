import express, { Router, Request, Response } from 'express';
import { AuthService } from '@backstage/backend-plugin-api';
import { CatalogService } from '@backstage/plugin-catalog-node';
import { UrlReaderService } from '@backstage/backend-plugin-api';
import { LoggerService } from '@backstage/backend-plugin-api';
import { listMarkdownFiles, localSource, readSourceFile } from './local';
import { isNotebookPath, notebookToMarkdown } from './notebook';
import {
  createLocalBinaryReader,
  createLocalSnippetReader,
  createTreeBinaryReader,
  createTreeSnippetReader,
  expandSnippets,
  unsupportedSnippetReader,
} from './snippets';

export type RouterDeps = {
  catalog: CatalogService;
  urlReader: UrlReaderService;
  logger: LoggerService;
  auth: AuthService;
};

function getQueryParam(req: Request, name: string): string | undefined {
  const v = req.query[name];
  if (Array.isArray(v)) return v[0] as string;
  if (typeof v === 'string') return v;
  return undefined;
}

function stripPrefix(value: string, prefix: string): string {
  return value.startsWith(prefix) ? value.slice(prefix.length) : value;
}

const SOURCE_ANNOTATION = 'markdown-docs/source';
const TECHDOCS_REF = 'backstage.io/techdocs-ref';
const SOURCE_LOCATION = 'backstage.io/source-location';

const PROVIDER_PREFIXES = ['github:', 'gitlab:', 'bitbucket:'];

export function resolveSourceUrl(entity: any): string | undefined {
  const annotations = (entity?.metadata?.annotations ?? {}) as Record<string, string>;

  const explicit = annotations[SOURCE_ANNOTATION];
  if (explicit) return explicit;

  const techdocsRef = annotations[TECHDOCS_REF];
  const sourceLocation = annotations[SOURCE_LOCATION];

  if (techdocsRef) {
    if (PROVIDER_PREFIXES.some(p => techdocsRef.startsWith(p))) {
      return stripPrefix(techdocsRef, techdocsRef.split(':')[0] + ':');
    }
    if (techdocsRef.startsWith('dir:')) {
      if (!sourceLocation) return undefined;
      const base = stripPrefix(sourceLocation, 'url:');
      const sub = techdocsRef
        .slice('dir:'.length)
        .replace(/^\.\/?/, '')
        .replace(/^\.+/, '')
        .replace(/^\/+/, '');
      if (!sub) return base;
      const sep = base.includes('?') ? '&' : '?';
      return `${base}${sep}path=/${sub}`;
    }
    if (techdocsRef.includes('://')) return techdocsRef;
  }

  if (sourceLocation) return stripPrefix(sourceLocation, 'url:');

  return undefined;
}

export function isFileUrl(url: string): boolean {
  return /\.(md|mdx|ipynb)$/i.test(url.split('?')[0]);
}

export function isMarkdownPath(path: string): boolean {
  return /\.(md|mdx|ipynb)$/i.test(path);
}

function sourceText(filePath: string, buf: Buffer): string {
  const raw = buf.toString('utf8');
  return isNotebookPath(filePath) ? notebookToMarkdown(raw) : raw;
}

export async function createRouter(deps: RouterDeps): Promise<Router> {
  const { catalog, urlReader, logger, auth } = deps;
  const router = Router();
  router.use(express.json());

  async function getEntity(entityRef: string) {
    const creds = await auth.getOwnServiceCredentials();
    return catalog.getEntityByRef(entityRef, { credentials: creds });
  }

  router.get('/tree', async (req: Request, res: Response) => {
    const entityRef = getQueryParam(req, 'entityRef');
    if (!entityRef) {
      res.status(400).json({ error: 'entityRef is required' });
      return;
    }
    try {
      const entity = await getEntity(entityRef);
      if (!entity) {
        res.status(404).json({ error: 'Entity not found' });
        return;
      }
      const sourceUrl = resolveSourceUrl(entity);
      if (!sourceUrl) {
        res.status(404).json({ error: 'No documentation source found for entity' });
        return;
      }

      const local = localSource(sourceUrl);
      if (local) {
        const files = local.file ? [local.file] : await listMarkdownFiles(local.root);
        res.json({ files });
        return;
      }

      if (isFileUrl(sourceUrl)) {
        const name = sourceUrl.split('/').pop()?.split('?')[0] ?? 'README.md';
        res.json({ files: [name] });
        return;
      }

      const tree = await urlReader.readTree(sourceUrl);
      const files = await tree.files();
      const mdFiles = files
        .map(f => f.path)
        .filter(isMarkdownPath)
        .sort();
      res.json({ files: mdFiles.length > 0 ? mdFiles : files.map(f => f.path).sort() });
    } catch (err: any) {
      logger.error('Failed to load docs tree', { err });
      res.status(500).json({ error: err?.message ?? 'Failed to load docs tree' });
    }
  });

  router.get('/content', async (req: Request, res: Response) => {
    const entityRef = getQueryParam(req, 'entityRef');
    const requestedPath = getQueryParam(req, 'path') ?? '';
    if (!entityRef) {
      res.status(400).json({ error: 'entityRef is required' });
      return;
    }
    try {
      const entity = await getEntity(entityRef);
      if (!entity) {
        res.status(404).json({ error: 'Entity not found' });
        return;
      }
      const sourceUrl = resolveSourceUrl(entity);
      if (!sourceUrl) {
        res.status(404).json({ error: 'No documentation source found for entity' });
        return;
      }

      const local = localSource(sourceUrl);
      if (local) {
        const filePath = local.file ?? requestedPath;
        const buf = await readSourceFile(local.root, filePath);
        if (!buf) {
          res.status(404).json({ error: `File not found: ${requestedPath}` });
          return;
        }
        if (!isMarkdownPath(filePath)) {
          res.send(buf);
          return;
        }
        const text = await expandSnippets(
          sourceText(filePath, buf),
          createLocalSnippetReader(local.root, filePath),
          {
            docPath: filePath,
            readBinary: createLocalBinaryReader(local.root),
          },
        );
        res.type('text/markdown').send(text);
        return;
      }

      if (isFileUrl(sourceUrl)) {
        const response = await urlReader.readUrl(sourceUrl);
        const buf = await response.buffer();
        const text = await expandSnippets(
          sourceText(sourceUrl, buf),
          unsupportedSnippetReader,
        );
        res.type('text/markdown').send(text);
        return;
      }

      const tree = await urlReader.readTree(sourceUrl);
      const files = await tree.files();
      const target = files.find(f => f.path === requestedPath);
      if (!target) {
        res.status(404).json({ error: `File not found: ${requestedPath}` });
        return;
      }
      const buf = await target.content();
      if (!isMarkdownPath(requestedPath)) {
        res.send(buf);
        return;
      }
      const text = await expandSnippets(
        sourceText(requestedPath, buf),
        createTreeSnippetReader(files, requestedPath),
        {
          docPath: requestedPath,
          readBinary: createTreeBinaryReader(files),
        },
      );
      res.type('text/markdown').send(text);
    } catch (err: any) {
      logger.error('Failed to load docs content', { err });
      res.status(500).json({ error: err?.message ?? 'Failed to load docs content' });
    }
  });

  return router;
}