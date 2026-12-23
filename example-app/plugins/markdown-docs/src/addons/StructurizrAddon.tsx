import React from 'react';
import { useCodeBlocks } from './dom';

type ElementType = 'person' | 'softwareSystem' | 'container' | 'component';

interface StructurizrElement {
  id: string;
  name: string;
  description?: string;
  type: ElementType;
  parent?: string;
}

interface RawRelationship {
  source: string;
  target: string;
  description?: string;
  technology?: string;
  scope?: string;
}

interface StructurizrView {
  type: string;
  target?: string;
  key: string;
  description?: string;
  title?: string;
  includes: string[];
  excludes: string[];
}

interface StructurizrModel {
  elements: Map<string, StructurizrElement>;
  relationships: RawRelationship[];
  views: StructurizrView[];
}

interface ResolvedRelationship {
  source: string;
  target: string;
  description?: string;
  technology?: string;
}

interface Block {
  kind: string;
  id?: string;
}

interface DrawNode {
  element: StructurizrElement;
  x: number;
  y: number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const NODE_WIDTH = 190;
const NODE_HEIGHT = 64;
const GAP_X = 80;
const GAP_Y = 36;
const MARGIN_X = 40;
const MARGIN_Y = 54;

const ELEMENT_COLORS: Record<
  ElementType,
  { fill: string; stroke: string; rx: number }
> = {
  person: { fill: '#fff7ed', stroke: '#c2410c', rx: 30 },
  softwareSystem: { fill: '#eff6ff', stroke: '#1d4ed8', rx: 12 },
  container: { fill: '#ecfdf5', stroke: '#047857', rx: 8 },
  component: { fill: '#f5f3ff', stroke: '#6d28d9', rx: 8 },
};

const VIEW_TYPES = new Set([
  'systemLandscape',
  'landscape',
  'systemContext',
  'container',
  'component',
]);

const ELEMENT_TYPES: Record<string, ElementType> = {
  person: 'person',
  softwareSystem: 'softwareSystem',
  container: 'container',
  component: 'component',
};

let diagramCounter = 0;

function stripComment(line: string): string {
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index - 1] !== '\\') {
      quoted = !quoted;
    } else if (!quoted) {
      if (char === '/' && line[index + 1] === '/') {
        return line.slice(0, index);
      }
      if (char === '#') {
        return line.slice(0, index);
      }
    }
  }
  return line;
}

function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = '';
  const push = () => {
    if (current !== '') {
      tokens.push(current);
      current = '';
    }
  };

  for (let index = 0; index < input.length; index += 1) {
    const char = input[index];
    if (char === '"') {
      push();
      let value = '';
      index += 1;
      while (index < input.length && input[index] !== '"') {
        if (input[index] === '\\' && index + 1 < input.length) {
          index += 1;
          value += input[index];
        } else {
          value += input[index];
        }
        index += 1;
      }
      tokens.push(value);
    } else if (/\s/.test(char) || char === ',') {
      push();
    } else {
      current += char;
    }
  }
  push();
  return tokens;
}

function unquote(input: string): string {
  const trimmed = input.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"');
  }
  return trimmed;
}

function parentOf(id: string): string | undefined {
  const index = id.lastIndexOf('.');
  return index > 0 ? id.slice(0, index) : undefined;
}

function isDescendantOrSelf(id: string, ancestorId: string): boolean {
  return id === ancestorId || id.startsWith(`${ancestorId}.`);
}

function parseStructurizr(code: string): StructurizrModel {
  const model: StructurizrModel = {
    elements: new Map(),
    relationships: [],
    views: [],
  };
  const stack: Block[] = [];
  let viewCounter = 0;

  const currentElementScope = (): string | undefined => {
    for (let index = stack.length - 1; index >= 0; index -= 1) {
      if (stack[index].kind === 'element') return stack[index].id;
    }
    return undefined;
  };

  const currentView = (): StructurizrView | undefined => {
    for (let index = stack.length - 1; index >= 0; index -= 1) {
      if (stack[index].kind === 'view') {
        const key = stack[index].id;
        return model.views.find(view => view.key === key);
      }
    }
    return undefined;
  };

  for (const rawLine of code.split(/\r?\n/)) {
    let line = stripComment(rawLine).trim();
    if (line === '') continue;

    if (line.startsWith('}')) {
      if (stack.length === 0) {
        throw new Error('Structurizr DSL has an unexpected closing brace');
      }
      stack.pop();
      line = line.slice(1).trim();
      if (line === '') continue;
    }

    let hadBrace = false;
    const braceIndex = (() => {
      let quoted = false;
      for (let index = 0; index < line.length; index += 1) {
        const char = line[index];
        if (char === '"' && line[index - 1] !== '\\') quoted = !quoted;
        else if (!quoted && char === '{') return index;
      }
      return -1;
    })();
    if (braceIndex >= 0) {
      hadBrace = true;
      line = line.slice(0, braceIndex).trim();
    }
    if (line === '') {
      if (hadBrace) stack.push({ kind: 'ignored' });
      continue;
    }

    const tokens = tokenize(line);
    if (tokens.length === 0) continue;
    const keyword = tokens[0];

    if (keyword.startsWith('!')) continue;

    if (keyword === 'workspace') {
      if (hadBrace) stack.push({ kind: 'workspace' });
      continue;
    }
    if (keyword === 'model') {
      if (hadBrace) stack.push({ kind: 'model' });
      continue;
    }
    if (keyword === 'views') {
      if (hadBrace) stack.push({ kind: 'views' });
      continue;
    }
    if (
      [
        'styles',
        'themes',
        'branding',
        'docs',
        'decisions',
        'properties',
        'configuration',
        'terminology',
        'extensions',
        'group',
      ].includes(keyword) &&
      !/^[A-Za-z_][\w.-]*\s*=/.test(line)
    ) {
      if (hadBrace) stack.push({ kind: 'ignored' });
      continue;
    }

    if (VIEW_TYPES.has(keyword)) {
      viewCounter += 1;
      let type = keyword;
      if (type === 'landscape') type = 'systemLandscape';
      const needsTarget = type !== 'systemLandscape';
      let target: string | undefined;
      let key = '';
      let description: string | undefined;

      if (needsTarget) {
        target = tokens[1];
        if (!target) {
          throw new Error(`Structurizr view ${type} needs an element`);
        }
        key = tokens[2] || `${type}-${target}`;
        description = tokens[3];
      } else {
        key = tokens[1] || `systemLandscape-${viewCounter}`;
        description = tokens[2];
      }

      const view: StructurizrView = {
        type,
        target,
        key,
        description,
        includes: [],
        excludes: [],
      };
      model.views.push(view);
      if (hadBrace) stack.push({ kind: 'view', id: view.key });
      continue;
    }

    const view = currentView();
    if (view && keyword === 'include') {
      view.includes.push(...tokens.slice(1));
      continue;
    }
    if (view && keyword === 'exclude') {
      view.excludes.push(...tokens.slice(1));
      continue;
    }
    if (view && keyword === 'title') {
      view.title = unquote(line.slice('title'.length));
      continue;
    }
    if (view && ['autoLayout', 'animation'].includes(keyword)) {
      continue;
    }

    const declaration = /^([A-Za-z_][\w.-]*)\s*=\s*([A-Za-z_][\w]*)\b([\s\S]*)$/.exec(
      line,
    );
    if (declaration && !line.includes('->')) {
      const [, localId, rawType, rest] = declaration;
      const type = ELEMENT_TYPES[rawType];
      if (!type) {
        throw new Error(`Unsupported Structurizr element type: ${rawType}`);
      }
      const restTokens = tokenize(rest);
      if (restTokens.length === 0) {
        throw new Error(`Structurizr element ${localId} needs a name`);
      }
      const parent = currentElementScope();
      const fullId = parent ? `${parent}.${localId}` : localId;
      if (model.elements.has(fullId)) {
        throw new Error(`Duplicate Structurizr element: ${fullId}`);
      }
      model.elements.set(fullId, {
        id: fullId,
        name: restTokens[0],
        description: restTokens[1],
        type,
        parent,
      });
      if (hadBrace) stack.push({ kind: 'element', id: fullId });
      continue;
    }

    if (line.includes('->')) {
      const arrow = line.indexOf('->');
      let left = line.slice(0, arrow).trim();
      const right = line.slice(arrow + 2).trim();
      const assignment = /^[A-Za-z_][\w.-]*\s*=\s*([\s\S]+)$/.exec(left);
      if (assignment) left = assignment[1].trim();

      const sources = left
        .split(',')
        .map(part => part.trim())
        .filter(Boolean);
      const rightTokens = tokenize(right);
      const target = rightTokens[0];
      if (sources.length === 0 || !target) {
        throw new Error('Structurizr relationship needs a source and target');
      }
      const description = rightTokens[1];
      const technology = rightTokens[2];
      const scope = currentElementScope();
      for (const source of sources) {
        model.relationships.push({
          source,
          target,
          description,
          technology,
          scope,
        });
      }
      continue;
    }

    if (hadBrace) {
      stack.push({ kind: 'ignored' });
    }
  }

  if (stack.length > 0) {
    throw new Error('Structurizr DSL has an unclosed block');
  }
  if (model.elements.size === 0) {
    throw new Error('Structurizr DSL has no elements');
  }

  if (model.views.length === 0) {
    model.views.push({
      type: 'systemLandscape',
      key: 'systemLandscape-1',
      includes: ['*'],
      excludes: [],
    });
  }

  return model;
}

function resolveReference(
  model: StructurizrModel,
  reference: string,
  scope?: string,
): string {
  if (model.elements.has(reference)) return reference;
  let current = scope;
  while (current) {
    const candidate = `${current}.${reference}`;
    if (model.elements.has(candidate)) return candidate;
    current = parentOf(current);
  }
  const matches = Array.from(model.elements.keys()).filter(
    id => id === reference || id.endsWith(`.${reference}`),
  );
  if (matches.length === 1) return matches[0];
  throw new Error(`Unknown Structurizr element: ${reference}`);
}

function resolveRelationships(model: StructurizrModel): ResolvedRelationship[] {
  return model.relationships.map(relationship => ({
    source: resolveReference(model, relationship.source, relationship.scope),
    target: resolveReference(model, relationship.target, relationship.scope),
    description: relationship.description,
    technology: relationship.technology,
  }));
}

function topLevelAncestor(model: StructurizrModel, id: string): string {
  let current = id;
  while (true) {
    const element = model.elements.get(current);
    if (!element?.parent) return current;
    current = element.parent;
  }
}

interface ViewDiagram {
  visible: Set<string>;
  boundaryId?: string;
  relationships: ResolvedRelationship[];
}

function buildViewDiagram(
  model: StructurizrModel,
  view: StructurizrView,
  resolvedRelationships: ResolvedRelationship[],
): ViewDiagram {
  const visible = new Set<string>();
  let boundaryId: string | undefined;

  if (view.type === 'systemLandscape') {
    for (const element of model.elements.values()) {
      if (!element.parent) visible.add(element.id);
    }
  } else {
    const targetId = resolveReference(model, view.target ?? '');
    const targetElement = model.elements.get(targetId);
    if (!targetElement) {
      throw new Error(`Unknown Structurizr view target: ${view.target}`);
    }

    if (view.type === 'systemContext') {
      visible.add(targetId);
      for (const relationship of resolvedRelationships) {
        const inScope = isDescendantOrSelf(relationship.source, targetId)
          ? 'source'
          : isDescendantOrSelf(relationship.target, targetId)
            ? 'target'
            : null;
        if (!inScope) continue;
        const other =
          inScope === 'source' ? relationship.target : relationship.source;
        if (isDescendantOrSelf(other, targetId)) continue;
        visible.add(topLevelAncestor(model, other));
      }
    } else if (view.type === 'container') {
      boundaryId = targetId;
      for (const element of model.elements.values()) {
        if (element.parent === targetId && element.type === 'container') {
          visible.add(element.id);
        }
      }
      for (const relationship of resolvedRelationships) {
        const sourceInside = isDescendantOrSelf(relationship.source, targetId);
        const targetInside = isDescendantOrSelf(relationship.target, targetId);
        if (sourceInside === targetInside) continue;
        const outside = sourceInside ? relationship.target : relationship.source;
        if (outside !== targetId) visible.add(outside);
      }
    } else if (view.type === 'component') {
      boundaryId = targetId;
      for (const element of model.elements.values()) {
        if (element.parent === targetId && element.type === 'component') {
          visible.add(element.id);
        }
      }
      for (const relationship of resolvedRelationships) {
        const sourceInside = isDescendantOrSelf(relationship.source, targetId);
        const targetInside = isDescendantOrSelf(relationship.target, targetId);
        if (sourceInside === targetInside) continue;
        const outside = sourceInside ? relationship.target : relationship.source;
        if (outside !== targetId) visible.add(outside);
      }
    } else {
      for (const element of model.elements.values()) {
        if (!element.parent) visible.add(element.id);
      }
      if (view.type !== 'systemLandscape') visible.add(targetId);
    }
  }

  for (const pattern of view.includes) {
    if (pattern === '*' || pattern.includes('==')) continue;
    try {
      visible.add(resolveReference(model, pattern));
    } catch {
      // Include patterns that are not element ids are ignored.
    }
  }

  for (const pattern of view.excludes) {
    if (pattern === '*') {
      visible.clear();
      continue;
    }
    const typeMatch = /^element\.type==(.+)$/.exec(pattern);
    if (typeMatch) {
      for (const element of model.elements.values()) {
        if (element.type === typeMatch[1]) visible.delete(element.id);
      }
      continue;
    }
    if (pattern.includes('==')) continue;
    try {
      const excluded = resolveReference(model, pattern);
      for (const id of Array.from(visible)) {
        if (isDescendantOrSelf(id, excluded)) visible.delete(id);
      }
    } catch {
      // Exclude patterns that are not element ids are ignored.
    }
  }

  const mapped = new Map<string, ResolvedRelationship>();
  for (const relationship of resolvedRelationships) {
    let source = relationship.source;
    let target = relationship.target;
    while (!visible.has(source)) {
      const parent = parentOf(source);
      if (!parent) break;
      source = parent;
    }
    while (!visible.has(target)) {
      const parent = parentOf(target);
      if (!parent) break;
      target = parent;
    }
    if (!visible.has(source) || !visible.has(target)) continue;
    if (source === target) continue;
    if (source === boundaryId || target === boundaryId) continue;

    const key = `${source}->${target}`;
    const existing = mapped.get(key);
    if (existing) {
      if (
        relationship.description &&
        relationship.description !== existing.description
      ) {
        existing.description = existing.description
          ? `${existing.description} / ${relationship.description}`
          : relationship.description;
      }
      if (relationship.technology && !existing.technology) {
        existing.technology = relationship.technology;
      }
    } else {
      mapped.set(key, {
        source,
        target,
        description: relationship.description,
        technology: relationship.technology,
      });
    }
  }

  return {
    visible,
    boundaryId,
    relationships: Array.from(mapped.values()),
  };
}

function layoutNodes(
  nodes: StructurizrElement[],
  relationships: ResolvedRelationship[],
): Map<string, DrawNode> {
  const ids = nodes.map(node => node.id);
  const idSet = new Set(ids);
  const predecessors = new Map<string, string[]>();
  for (const id of ids) predecessors.set(id, []);
  for (const relationship of relationships) {
    if (
      idSet.has(relationship.source) &&
      idSet.has(relationship.target) &&
      relationship.source !== relationship.target
    ) {
      predecessors.get(relationship.target)?.push(relationship.source);
    }
  }

  const layers = new Map<string, number>();
  const remaining = new Set(ids);
  while (remaining.size > 0) {
    const ready = ids.filter(
      id =>
        remaining.has(id) &&
        (predecessors.get(id) ?? []).every(pred => !remaining.has(pred)),
    );
    const batch = ready.length > 0 ? ready : [ids.find(id => remaining.has(id))!];
    for (const id of batch) {
      if (!remaining.has(id)) continue;
      let layer = 0;
      for (const pred of predecessors.get(id) ?? []) {
        const predLayer = layers.get(pred);
        if (predLayer !== undefined) layer = Math.max(layer, predLayer + 1);
      }
      layers.set(id, layer);
      remaining.delete(id);
    }
  }

  const byLayer = new Map<number, string[]>();
  for (const id of ids) {
    const layer = layers.get(id) ?? 0;
    const list = byLayer.get(layer) ?? [];
    list.push(id);
    byLayer.set(layer, list);
  }
  const maxRows = Math.max(
    1,
    ...Array.from(byLayer.values()).map(list => list.length),
  );
  const maxLayerHeight =
    maxRows * NODE_HEIGHT + Math.max(0, maxRows - 1) * GAP_Y;

  const positions = new Map<string, DrawNode>();
  for (const [layer, layerIds] of byLayer) {
    const totalHeight =
      layerIds.length * NODE_HEIGHT +
      Math.max(0, layerIds.length - 1) * GAP_Y;
    const startY = MARGIN_Y + (maxLayerHeight - totalHeight) / 2;
    layerIds.forEach((id, row) => {
      const element = nodes.find(node => node.id === id)!;
      positions.set(id, {
        element,
        x: MARGIN_X + layer * (NODE_WIDTH + GAP_X),
        y: startY + row * (NODE_HEIGHT + GAP_Y),
      });
    });
  }
  return positions;
}

function svgElement<K extends keyof SVGElementTagNameMap>(
  name: K,
  attributes: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG_NS, name);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  return element;
}

function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength - 1)}…`;
}

function edgeAnchor(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
): { x1: number; y1: number; x2: number; y2: number } {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  const halfW = NODE_WIDTH / 2;
  const halfH = NODE_HEIGHT / 2;
  const tx = Math.abs(ux) < 1e-6 ? Infinity : halfW / Math.abs(ux);
  const ty = Math.abs(uy) < 1e-6 ? Infinity : halfH / Math.abs(uy);
  const sourceDistance = Math.min(tx, ty);
  const targetDistance = Math.min(tx, ty);
  return {
    x1: fromX + ux * sourceDistance,
    y1: fromY + uy * sourceDistance,
    x2: toX - ux * targetDistance,
    y2: toY - uy * targetDistance,
  };
}

function renderViewSvg(
  model: StructurizrModel,
  view: StructurizrView,
  diagram: ViewDiagram,
  counter: number,
  viewIndex: number,
): SVGSVGElement {
  const nodeElements = Array.from(model.elements.values()).filter(
    element => diagram.visible.has(element.id) && element.id !== diagram.boundaryId,
  );
  if (nodeElements.length === 0) {
    throw new Error(`Structurizr view ${view.key} has no elements`);
  }

  const positions = layoutNodes(nodeElements, diagram.relationships);
  const nodeRects = Array.from(positions.values());

  const boundaryElement = diagram.boundaryId
    ? model.elements.get(diagram.boundaryId)
    : undefined;
  const innerRects = diagram.boundaryId
    ? nodeRects.filter(node =>
        isDescendantOrSelf(node.element.id, diagram.boundaryId!),
      )
    : [];

  let minX = Math.min(...nodeRects.map(node => node.x));
  let minY = Math.min(...nodeRects.map(node => node.y));
  let maxX = Math.max(...nodeRects.map(node => node.x + NODE_WIDTH));
  let maxY = Math.max(...nodeRects.map(node => node.y + NODE_HEIGHT));

  let boundaryRect: { x: number; y: number; width: number; height: number } | undefined;
  if (boundaryElement && innerRects.length > 0) {
    const innerMinX = Math.min(...innerRects.map(node => node.x));
    const innerMinY = Math.min(...innerRects.map(node => node.y));
    const innerMaxX = Math.max(...innerRects.map(node => node.x + NODE_WIDTH));
    const innerMaxY = Math.max(
      ...innerRects.map(node => node.y + NODE_HEIGHT),
    );
    boundaryRect = {
      x: innerMinX - 18,
      y: innerMinY - 34,
      width: innerMaxX - innerMinX + 36,
      height: innerMaxY - innerMinY + 34 + 18,
    };
    minX = Math.min(minX, boundaryRect.x);
    minY = Math.min(minY, boundaryRect.y);
    maxX = Math.max(maxX, boundaryRect.x + boundaryRect.width);
    maxY = Math.max(maxY, boundaryRect.y + boundaryRect.height);
  }

  const svg = svgElement('svg', {
    class: 'markdown-docs-structurizr-svg',
    role: 'img',
    'aria-label': `Structurizr view ${view.key}`,
    width: Math.max(260, maxX + MARGIN_X / 2),
    height: Math.max(160, maxY + MARGIN_Y / 2),
    viewBox: `0 0 ${Math.max(260, maxX + MARGIN_X / 2)} ${Math.max(
      160,
      maxY + MARGIN_Y / 2,
    )}`,
  });
  svg.style.maxWidth = '100%';
  svg.style.height = 'auto';
  svg.style.display = 'block';
  svg.style.fontFamily = 'system-ui, sans-serif';

  const defs = svgElement('defs');
  const markerId = `markdown-docs-structurizr-arrow-${counter}-${viewIndex}`;
  const marker = svgElement('marker', {
    id: markerId,
    viewBox: '0 0 10 10',
    refX: 9,
    refY: 5,
    markerWidth: 7,
    markerHeight: 7,
    orient: 'auto-start-reverse',
  });
  marker.appendChild(
    svgElement('path', { d: 'M 0 0 L 10 5 L 0 10 z', fill: '#64748b' }),
  );
  defs.appendChild(marker);
  svg.appendChild(defs);

  if (boundaryElement && boundaryRect) {
    const boundary = svgElement('g', {
      class: 'markdown-docs-structurizr-boundary',
      'data-element-id': boundaryElement.id,
    });
    boundary.appendChild(
      svgElement('rect', {
        x: boundaryRect.x,
        y: boundaryRect.y,
        width: boundaryRect.width,
        height: boundaryRect.height,
        rx: 10,
        fill: '#f8fafc',
        stroke: '#94a3b8',
        'stroke-width': 1.5,
        'stroke-dasharray': '6 4',
      }),
    );
    const label = svgElement('text', {
      x: boundaryRect.x + 12,
      y: boundaryRect.y + 20,
      fill: '#334155',
      'font-size': 12,
      'font-weight': 600,
    });
    label.textContent = boundaryElement.name;
    boundary.appendChild(label);
    svg.appendChild(boundary);
  }

  for (const relationship of diagram.relationships) {
    const source = positions.get(relationship.source);
    const target = positions.get(relationship.target);
    if (!source || !target) continue;

    const startX = source.x + NODE_WIDTH / 2;
    const startY = source.y + NODE_HEIGHT / 2;
    const endX = target.x + NODE_WIDTH / 2;
    const endY = target.y + NODE_HEIGHT / 2;
    const anchor = edgeAnchor(startX, startY, endX, endY);

    const group = svgElement('g', {
      class: 'markdown-docs-structurizr-edge',
      'data-source-id': relationship.source,
      'data-target-id': relationship.target,
    });
    group.appendChild(
      svgElement('line', {
        x1: anchor.x1,
        y1: anchor.y1,
        x2: anchor.x2,
        y2: anchor.y2,
        stroke: '#64748b',
        'stroke-width': 1.5,
        'marker-end': `url(#${markerId})`,
      }),
    );
    if (relationship.description) {
      const text = svgElement('text', {
        x: (anchor.x1 + anchor.x2) / 2,
        y: (anchor.y1 + anchor.y2) / 2 - 6,
        fill: '#334155',
        'font-size': 11,
        'text-anchor': 'middle',
        style:
          'paint-order:stroke;stroke:#ffffff;stroke-width:3px;stroke-linejoin:round;',
      });
      text.textContent = truncate(relationship.description, 34);
      group.appendChild(text);
    }
    svg.appendChild(group);
  }

  for (const node of nodeRects) {
    const { element } = node;
    const colors = ELEMENT_COLORS[element.type];
    const group = svgElement('g', {
      class: 'markdown-docs-structurizr-element',
      'data-element-id': element.id,
      'data-element-type': element.type,
    });
    group.appendChild(
      svgElement('rect', {
        x: node.x,
        y: node.y,
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        rx: colors.rx,
        fill: colors.fill,
        stroke: colors.stroke,
        'stroke-width': 1.5,
      }),
    );
    const title = svgElement('title');
    title.textContent = element.description
      ? `${element.name} — ${element.description}`
      : element.name;
    group.appendChild(title);

    const name = svgElement('text', {
      x: node.x + NODE_WIDTH / 2,
      y: node.y + (element.description ? 27 : NODE_HEIGHT / 2 + 4),
      fill: '#0f172a',
      'font-size': 13,
      'font-weight': 600,
      'text-anchor': 'middle',
    });
    name.textContent = truncate(element.name, 24);
    group.appendChild(name);

    if (element.description) {
      const description = svgElement('text', {
        x: node.x + NODE_WIDTH / 2,
        y: node.y + 46,
        fill: '#475569',
        'font-size': 11,
        'text-anchor': 'middle',
      });
      description.textContent = truncate(element.description, 30);
      group.appendChild(description);
    }
    svg.appendChild(group);
  }

  return svg;
}

export function renderStructurizr(code: string, wrapper: HTMLElement): void {
  const model = parseStructurizr(code);
  const resolvedRelationships = resolveRelationships(model);
  const counter = (diagramCounter += 1);
  const fragment = document.createDocumentFragment();

  model.views.forEach((view, viewIndex) => {
    const diagram = buildViewDiagram(model, view, resolvedRelationships);
    const section = document.createElement('div');
    section.className = 'markdown-docs-structurizr-view';
    section.dataset.viewKey = view.key;
    section.style.marginBottom = '1rem';

    const heading = document.createElement('div');
    heading.className = 'markdown-docs-structurizr-title';
    heading.textContent = view.title || view.description || view.key;
    heading.style.cssText =
      'font-size:0.9em;font-weight:600;color:#334155;margin:0 0 0.25rem;';
    section.appendChild(heading);
    section.appendChild(
      renderViewSvg(model, view, diagram, counter, viewIndex),
    );
    fragment.appendChild(section);
  });

  wrapper.textContent = '';
  wrapper.appendChild(fragment);
}

export function StructurizrAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['structurizr'],
    'structurizr',
    async (code, wrapper) => {
      renderStructurizr(code, wrapper);
    },
  );

  return null;
}

export default StructurizrAddon;
