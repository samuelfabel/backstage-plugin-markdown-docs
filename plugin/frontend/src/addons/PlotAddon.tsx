import React from 'react';
import { useCodeBlocks } from './dom';
import { sanitizeAddonElement } from './sanitize';
import { loadPlot } from './optionalModules';
import type { PlotApi } from './optional';

type JsonRecord = Record<string, unknown>;
type PlotFunction = (...args: unknown[]) => unknown;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCsv(text: string): JsonRecord[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field);
      field = '';
      if (row.some(cell => cell.trim() !== '')) rows.push(row);
      row = [];
    } else {
      field += char;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some(cell => cell.trim() !== '')) rows.push(row);
  }

  if (rows.length === 0) return [];
  const headers = rows[0].map(header => header.trim());
  return rows.slice(1).map(cells => {
    const item: JsonRecord = {};
    headers.forEach((header, index) => {
      const raw = (cells[index] ?? '').trim();
      if (raw !== '' && /^-?\d+(\.\d+)?$/.test(raw)) {
        item[header] = Number(raw);
      } else {
        item[header] = raw;
      }
    });
    return item;
  });
}

function normalizeData(value: unknown): unknown {
  if (isRecord(value) && typeof value.csv === 'string') {
    return parseCsv(value.csv);
  }
  return value;
}

function getPlotFunction(api: PlotApi, name: string): PlotFunction {
  const candidate = api[name];
  if (typeof candidate !== 'function') {
    throw new Error(`Unknown Plot function: ${name}`);
  }
  return candidate as PlotFunction;
}

function applyTransform(
  name: string,
  argument: unknown,
  options: JsonRecord,
  fn: PlotFunction,
): JsonRecord {
  let result: unknown;
  if (name === 'filter') {
    result = fn(argument, options);
  } else if (isRecord(argument)) {
    result = fn(argument, options);
  } else if (argument === undefined || argument === null || argument === true) {
    result = fn(options);
  } else {
    result = fn(argument, options);
  }
  if (!isRecord(result)) {
    throw new Error(`Plot transform "${name}" returned an invalid value`);
  }
  return result;
}

function buildMark(
  api: PlotApi,
  entry: unknown,
  index: number,
  dataMap: Map<string, unknown>,
  defaultData: unknown,
): unknown {
  if (!isRecord(entry)) {
    throw new Error(`Plot mark ${index + 1} must be an object`);
  }
  const markName = entry.mark;
  if (typeof markName !== 'string' || markName.trim() === '') {
    throw new Error(`Plot mark ${index + 1} needs a "mark" name`);
  }
  const markFn = getPlotFunction(api, markName);

  let data: unknown;
  if (entry.data === undefined) {
    data = defaultData;
  } else if (typeof entry.data === 'string') {
    if (!dataMap.has(entry.data)) {
      throw new Error(`Unknown Plot data set: ${entry.data}`);
    }
    data = dataMap.get(entry.data);
  } else {
    data = normalizeData(entry.data);
  }
  if (data === undefined) {
    throw new Error(`Plot mark "${markName}" needs data`);
  }

  let options: JsonRecord = {};
  for (const [key, value] of Object.entries(entry)) {
    if (key !== 'mark' && key !== 'data' && key !== 'transform') {
      options[key] = value;
    }
  }

  const transforms = entry.transform;
  if (transforms !== undefined) {
    const list = Array.isArray(transforms) ? transforms : [transforms];
    for (const transform of list) {
      if (!isRecord(transform)) {
        throw new Error(
          `Plot transforms for mark "${markName}" must be objects`,
        );
      }
      for (const [name, argument] of Object.entries(transform)) {
        if (name === 'plot') {
          throw new Error(`Unknown Plot transform: ${name}`);
        }
        const fn = getPlotFunction(api, name);
        options = applyTransform(name, argument, options, fn);
      }
    }
  }

  return markFn(data, options);
}

export function buildPlotOptions(
  api: PlotApi,
  input: unknown,
  doc: Document,
): Record<string, unknown> {
  if (!isRecord(input)) {
    throw new Error('Plot JSON must be an object');
  }

  const options: JsonRecord = { ...input };
  const rawData = options.data;
  delete options.data;
  delete options.marks;

  let defaultData: unknown;
  const dataMap = new Map<string, unknown>();
  if (Array.isArray(rawData)) {
    defaultData = rawData;
  } else if (isRecord(rawData)) {
    if (typeof rawData.csv === 'string') {
      defaultData = parseCsv(rawData.csv);
    } else {
      for (const [key, value] of Object.entries(rawData)) {
        dataMap.set(key, normalizeData(value));
      }
    }
  } else if (rawData !== undefined) {
    throw new Error('Plot "data" must be an array or an object');
  }

  if (!Array.isArray(input.marks) || input.marks.length === 0) {
    throw new Error('Plot JSON needs a non-empty "marks" array');
  }

  const marks = input.marks.map((entry, index) =>
    buildMark(api, entry, index, dataMap, defaultData),
  );

  return { ...options, document: doc, marks };
}

export function PlotAddon({
  containerRef,
  content,
}: {
  containerRef?: React.RefObject<HTMLElement>;
  content?: string;
}) {
  useCodeBlocks(
    containerRef,
    content,
    ['plot', 'observable-plot'],
    'plot',
    async (code, wrapper) => {
      const input = JSON.parse(code);
      const api = await loadPlot();
      const options = buildPlotOptions(api, input, document);
      const chart = api.plot(options);
      if (!chart) {
        throw new Error('Observable Plot returned no chart');
      }
      wrapper.textContent = '';
      if (chart instanceof HTMLElement || chart instanceof SVGElement) {
        sanitizeAddonElement(chart);
        chart.style.maxWidth = '100%';
      }
      wrapper.appendChild(chart);
    },
  );

  return null;
}

export default PlotAddon;
