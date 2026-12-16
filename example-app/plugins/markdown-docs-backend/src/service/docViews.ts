import { getPool } from './db';

/** One recorded reading of a documentation page. */
export type DocView = {
  id: string;
  entityRef: string;
  path: string;
  viewedAt: string;
};

type DocViewRow = {
  id: string;
  entity_ref: string;
  path: string;
  viewed_at: Date;
};

const COLUMNS = 'id, entity_ref, path, viewed_at';

function toDocView(row: DocViewRow): DocView {
  return {
    id: row.id,
    entityRef: row.entity_ref,
    path: row.path,
    viewedAt: row.viewed_at.toISOString(),
  };
}

/** Saves one page view and returns the stored record. */
export async function recordDocView(entityRef: string, pagePath: string): Promise<DocView> {
  const { rows } = await getPool().query<DocViewRow>(
    `insert into doc_views (entity_ref, path) values ($1, $2) returning ${COLUMNS}`,
    [entityRef, pagePath],
  );
  return toDocView(rows[0]);
}

/** Loads the most recent page views of one entity, newest first. */
export async function listDocViews(entityRef: string, limit = 20): Promise<DocView[]> {
  const { rows } = await getPool().query<DocViewRow>(
    `select ${COLUMNS} from doc_views
      where entity_ref = $1
      order by viewed_at desc, id desc
      limit $2`,
    [entityRef, limit],
  );
  return rows.map(toDocView);
}
