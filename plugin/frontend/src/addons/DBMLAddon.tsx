import React from 'react';
import { useCodeBlocks } from './dom';
import { loadDbmlParser } from './optionalModules';

const CARD_STYLE =
  'border:1px solid #d0d7de;border-radius:6px;padding:0.5rem 0.75rem;min-width:180px;background:#fff;';

function renderTable(table: any): HTMLElement {
  const card = document.createElement('div');
  card.style.cssText = CARD_STYLE;

  const title = document.createElement('strong');
  title.textContent = table?.name ?? 'Table';
  card.appendChild(title);

  const list = document.createElement('ul');
  list.style.cssText = 'margin:0.25rem 0 0 1rem;padding:0;font-size:0.9em;';
  const fields: any[] = Array.isArray(table?.fields) ? table.fields : [];
  for (const field of fields) {
    const item = document.createElement('li');
    const typeName = field?.type?.type_name ?? field?.type ?? '';
    item.textContent = `${field?.name ?? ''} : ${typeName}${
      field?.pk ? ' (PK)' : ''
    }`;
    list.appendChild(item);
  }
  card.appendChild(list);
  return card;
}

export function DBMLAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['dbml'],
    'dbml',
    async (code, wrapper) => {
      const Parser = await loadDbmlParser();
      const database: any = Parser.parse(code, 'dbml');
      const schemas: any[] = Array.isArray(database?.schemas)
        ? database.schemas
        : [];

      const grid = document.createElement('div');
      grid.style.cssText =
        'display:flex;flex-wrap:wrap;gap:0.75rem;align-items:flex-start;';

      let tableCount = 0;
      for (const schema of schemas) {
        const tables: any[] = Array.isArray(schema?.tables)
          ? schema.tables
          : [];
        for (const table of tables) {
          grid.appendChild(renderTable(table));
          tableCount += 1;
        }
      }

      if (tableCount === 0) {
        throw new Error('No tables found in this DBML block');
      }
      wrapper.appendChild(grid);

      const refs = schemas.flatMap(schema =>
        Array.isArray(schema?.refs) ? schema.refs : [],
      );
      if (refs.length > 0) {
        const list = document.createElement('ul');
        list.style.cssText =
          'margin:0.75rem 0 0;padding-left:1.25rem;font-size:0.85em;';
        for (const ref of refs) {
          const endpoints: any[] = Array.isArray(ref?.endpoints)
            ? ref.endpoints
            : [];
          const text = endpoints
            .map(
              end =>
                `${end?.tableName ?? ''}(${(end?.fieldNames ?? []).join(
                  ', ',
                )})`,
            )
            .join(' — ');
          const item = document.createElement('li');
          item.textContent = `Relation: ${text}`;
          list.appendChild(item);
        }
        wrapper.appendChild(list);
      }
    },
  );

  return null;
}

export default DBMLAddon;
