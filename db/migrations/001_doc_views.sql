-- Documentation page views recorded by the markdown-docs backend.
create table if not exists doc_views (
  id bigserial primary key,
  entity_ref text not null,
  path text not null,
  viewed_at timestamptz not null default now()
);

create index if not exists doc_views_entity_ref_viewed_at_idx
  on doc_views (entity_ref, viewed_at desc);
