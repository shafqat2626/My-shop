import { ColumnDefinition, TableRecord } from '../types/database';

type TokenType =
  | 'NUMBER'
  | 'STRING'
  | 'IDENT'
  | 'BRACKET_IDENT'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'COMMA'
  | 'EOF';

interface Token {
  type: TokenType;
  value: string;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const src = input.trim().startsWith('=') ? input.trim().slice(1) : input.trim();

  while (i < src.length) {
    const ch = src[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Bracketed column name: [Unit Price]
    if (ch === '[') {
      let j = i + 1;
      let val = '';
      while (j < src.length && src[j] !== ']') {
        val += src[j];
        j++;
      }
      tokens.push({ type: 'BRACKET_IDENT', value: val.trim() });
      i = j + 1;
      continue;
    }

    // String literal "..." or '...'
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let j = i + 1;
      let val = '';
      while (j < src.length && src[j] !== quote) {
        if (src[j] === '\\' && j + 1 < src.length) {
          val += src[j + 1];
          j += 2;
        } else {
          val += src[j];
          j++;
        }
      }
      tokens.push({ type: 'STRING', value: val });
      i = j + 1;
      continue;
    }

    // Number literal
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(src[i + 1] ?? ''))) {
      let j = i;
      let numStr = '';
      while (j < src.length && /[0-9.]/.test(src[j])) {
        numStr += src[j];
        j++;
      }
      tokens.push({ type: 'NUMBER', value: numStr });
      i = j;
      continue;
    }

    // Two-character comparison operators
    const two = src.slice(i, i + 2);
    if (two === '>=' || two === '<=' || two === '!=' || two === '<>' || two === '==') {
      tokens.push({ type: 'OP', value: two });
      i += 2;
      continue;
    }

    // Single-character operators
    if ('+-*/%><='.includes(ch)) {
      tokens.push({ type: 'OP', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'COMMA', value: ',' });
      i++;
      continue;
    }

    // Identifier
    if (/[A-Za-z_]/.test(ch)) {
      let j = i;
      let ident = '';
      while (j < src.length && /[A-Za-z0-9_ ]/.test(src[j])) {
        // Stop before trailing space if followed by operator/paren/comma
        if (src[j] === ' ') {
          const rest = src.slice(j).trimStart();
          if (
            rest.length === 0 ||
            '+-*/%><=(),'.includes(rest[0])
          ) {
            break;
          }
        }
        ident += src[j];
        j++;
      }
      tokens.push({ type: 'IDENT', value: ident.trim() });
      i = j;
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  tokens.push({ type: 'EOF', value: '' });
  return tokens;
}

export interface FormulaContext {
  columns: ColumnDefinition[];
  records: TableRecord[];
  currentRecord: TableRecord;
  visitedColumns?: Set<string>;
}

function toNumber(v: unknown): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v === null || v === undefined || v === '') return 0;
  const cleaned = String(v).replace(/[$,%\s,]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function isTruthy(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v === null || v === undefined) return false;
  const s = String(v).trim().toLowerCase();
  return s !== '' && s !== 'false' && s !== '0';
}

function parseDateValue(v: unknown): Date | null {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : v;
  if (typeof v !== 'string' || !v.trim()) return null;
  const d = new Date(v.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

function normalizeName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findColumn(name: string, columns: ColumnDefinition[]): ColumnDefinition | undefined {
  const exact = columns.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (exact) return exact;
  const norm = normalizeName(name);
  return columns.find((c) => normalizeName(c.name) === norm || c.id === name);
}

export function evaluateFormula(
  expression: string,
  ctx: FormulaContext
): string | number | boolean {
  if (!expression || !expression.trim()) return '';
  const tokens = tokenize(expression);
  let pos = 0;

  const peek = () => tokens[pos] ?? { type: 'EOF', value: '' };
  const consume = () => tokens[pos++];

  const resolveColumnValue = (col: ColumnDefinition, rec: TableRecord): unknown => {
    if (col.type === 'formula' && col.formula) {
      const visited = ctx.visitedColumns ?? new Set<string>();
      if (visited.has(col.id)) return 0;
      const nextVisited = new Set(visited);
      nextVisited.add(col.id);
      return evaluateFormula(col.formula, {
        ...ctx,
        currentRecord: rec,
        visitedColumns: nextVisited,
      });
    }
    return rec.cells[col.id];
  };

  function parseComparison(): unknown {
    let left = parseAdditive();
    while (
      peek().type === 'OP' &&
      ['>', '<', '>=', '<=', '=', '==', '!=', '<>'].includes(peek().value)
    ) {
      const op = consume().value;
      const right = parseAdditive();
      const bothNumbers =
        (typeof left === 'number' || (!Number.isNaN(Number(left)) && left !== '' && typeof left !== 'boolean')) &&
        (typeof right === 'number' || (!Number.isNaN(Number(right)) && right !== '' && typeof right !== 'boolean'));

      if (bothNumbers) {
        const l = toNumber(left);
        const r = toNumber(right);
        if (op === '>') left = l > r;
        else if (op === '<') left = l < r;
        else if (op === '>=') left = l >= r;
        else if (op === '<=') left = l <= r;
        else if (op === '=' || op === '==') left = l === r;
        else left = l !== r;
      } else {
        const l = String(left ?? '').toLowerCase();
        const r = String(right ?? '').toLowerCase();
        if (op === '>') left = l > r;
        else if (op === '<') left = l < r;
        else if (op === '>=') left = l >= r;
        else if (op === '<=') left = l <= r;
        else if (op === '=' || op === '==') left = l === r;
        else left = l !== r;
      }
    }
    return left;
  }

  function parseAdditive(): unknown {
    let left = parseMultiplicative();
    while (peek().type === 'OP' && (peek().value === '+' || peek().value === '-')) {
      const op = consume().value;
      const right = parseMultiplicative();
      if (op === '+') {
        if (typeof left === 'string' && Number.isNaN(Number(left))) {
          left = left + String(right ?? '');
        } else {
          left = toNumber(left) + toNumber(right);
        }
      } else {
        left = toNumber(left) - toNumber(right);
      }
    }
    return left;
  }

  function parseMultiplicative(): unknown {
    let left = parseUnary();
    while (
      peek().type === 'OP' &&
      (peek().value === '*' || peek().value === '/' || peek().value === '%')
    ) {
      const op = consume().value;
      const right = parseUnary();
      if (op === '*') left = toNumber(left) * toNumber(right);
      else if (op === '/') {
        const denom = toNumber(right);
        left = denom === 0 ? 0 : toNumber(left) / denom;
      } else {
        const denom = toNumber(right);
        left = denom === 0 ? 0 : toNumber(left) % denom;
      }
    }
    return left;
  }

  function parseUnary(): unknown {
    if (peek().type === 'OP' && (peek().value === '-' || peek().value === '+')) {
      const op = consume().value;
      const val = parseUnary();
      return op === '-' ? -toNumber(val) : toNumber(val);
    }
    return parsePrimary();
  }

  function parseRawArgColumnName(): string | null {
    // Check if the next argument inside an aggregate function is simply a column name followed by ',' or ')'
    const cur = peek();
    if (
      (cur.type === 'IDENT' || cur.type === 'BRACKET_IDENT') &&
      (tokens[pos + 1]?.type === 'RPAREN' || tokens[pos + 1]?.type === 'COMMA')
    ) {
      return cur.value;
    }
    return null;
  }

  function callFunction(fnName: string): unknown {
    const fn = fnName.toUpperCase();
    const isAggregate = ['SUM', 'AVG', 'MIN', 'MAX', 'COUNT'].includes(fn);

    // Special aggregate handling when passed a column identifier like SUM(Qty)
    if (isAggregate) {
      const argsValues: unknown[] = [];
      let singleColMatch: ColumnDefinition | undefined;

      if (peek().type !== 'RPAREN') {
        const maybeColName = parseRawArgColumnName();
        if (maybeColName && (tokens[pos + 1]?.type === 'RPAREN')) {
          singleColMatch = findColumn(maybeColName, ctx.columns);
          if (singleColMatch) {
            consume(); // consume column ident
          }
        }
      }

      if (singleColMatch) {
        consume(); // ')'
        const values = ctx.records
          .map((r) => resolveColumnValue(singleColMatch!, r))
          .filter((v) => v !== null && v !== undefined && v !== '');
        if (fn === 'COUNT') return values.length;
        const nums = values.map(toNumber);
        if (nums.length === 0) return 0;
        if (fn === 'SUM') return nums.reduce((a, b) => a + b, 0);
        if (fn === 'AVG') return nums.reduce((a, b) => a + b, 0) / nums.length;
        if (fn === 'MIN') return Math.min(...nums);
        if (fn === 'MAX') return Math.max(...nums);
      }

      // Otherwise evaluate scalar arguments
      if (peek().type !== 'RPAREN') {
        argsValues.push(parseComparison());
        while (peek().type === 'COMMA') {
          consume();
          argsValues.push(parseComparison());
        }
      }
      if (peek().type === 'RPAREN') consume();

      if (fn === 'COUNT') {
        return argsValues.filter((v) => v !== null && v !== undefined && v !== '').length;
      }
      const nums = argsValues.map(toNumber);
      if (nums.length === 0) return 0;
      if (fn === 'SUM') return nums.reduce((a, b) => a + b, 0);
      if (fn === 'AVG') return nums.reduce((a, b) => a + b, 0) / nums.length;
      if (fn === 'MIN') return Math.min(...nums);
      if (fn === 'MAX') return Math.max(...nums);
    }

    // Scalar / Conditional functions
    const args: unknown[] = [];
    if (peek().type !== 'RPAREN') {
      args.push(parseComparison());
      while (peek().type === 'COMMA') {
        consume();
        args.push(parseComparison());
      }
    }
    if (peek().type === 'RPAREN') consume();

    switch (fn) {
      case 'IF': {
        const cond = isTruthy(args[0]);
        return cond ? (args[1] ?? '') : (args[2] ?? '');
      }
      case 'CONCAT':
        return args.map((a) => (a === null || a === undefined ? '' : String(a))).join('');
      case 'ROUND': {
        const num = toNumber(args[0]);
        const dec = args[1] !== undefined ? Math.max(0, Math.min(6, Math.trunc(toNumber(args[1])))) : 0;
        const factor = 10 ** dec;
        return Math.round(num * factor) / factor;
      }
      case 'TODAY':
        return new Date().toISOString().slice(0, 10);
      case 'DATEDIFF': {
        const d1 = parseDateValue(args[0]);
        const d2 = parseDateValue(args[1]);
        if (!d1 || !d2) return 0;
        const msPerDay = 1000 * 60 * 60 * 24;
        return Math.round((d1.getTime() - d2.getTime()) / msPerDay);
      }
      case 'AND':
        return args.every(isTruthy);
      case 'OR':
        return args.some(isTruthy);
      case 'NOT':
        return !isTruthy(args[0]);
      case 'ABS':
        return Math.abs(toNumber(args[0]));
      case 'UPPER':
        return String(args[0] ?? '').toUpperCase();
      case 'LOWER':
        return String(args[0] ?? '').toLowerCase();
      default:
        throw new Error(`Unknown function ${fnName}()`);
    }
  }

  function parsePrimary(): unknown {
    const tok = peek();
    if (tok.type === 'NUMBER') {
      consume();
      return Number(tok.value);
    }
    if (tok.type === 'STRING') {
      consume();
      return tok.value;
    }
    if (tok.type === 'LPAREN') {
      consume();
      const val = parseComparison();
      if (peek().type === 'RPAREN') consume();
      return val;
    }
    if (tok.type === 'BRACKET_IDENT') {
      consume();
      const col = findColumn(tok.value, ctx.columns);
      if (!col) return 0;
      return resolveColumnValue(col, ctx.currentRecord) ?? 0;
    }
    if (tok.type === 'IDENT') {
      consume();
      if (peek().type === 'LPAREN') {
        consume(); // '('
        return callFunction(tok.value);
      }
      const upper = tok.value.toUpperCase();
      if (upper === 'TRUE') return true;
      if (upper === 'FALSE') return false;
      const col = findColumn(tok.value, ctx.columns);
      if (!col) return 0;
      return resolveColumnValue(col, ctx.currentRecord) ?? 0;
    }
    return 0;
  }

  try {
    const result = parseComparison();
    if (typeof result === 'number') {
      return Number.isFinite(result) ? Number(result.toFixed(4)) : 0;
    }
    if (typeof result === 'boolean') return result;
    return result === null || result === undefined ? '' : String(result);
  } catch (err) {
    return `#ERR: ${err instanceof Error ? err.message : 'Invalid formula'}`;
  }
}

export function formatCellDisplay(
  value: unknown,
  col: ColumnDefinition
): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'string' && value.startsWith('#ERR:')) return value;

  switch (col.type) {
    case 'currency': {
      const sym = col.currencySymbol ?? '$';
      const n = toNumber(value);
      return `${sym}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    }
    case 'percentage': {
      const n = toNumber(value);
      return `${n}%`;
    }
    case 'number': {
      const n = Number(value);
      return Number.isFinite(n) ? n.toLocaleString() : String(value);
    }
    case 'checkbox':
      return value ? 'Yes' : 'No';
    case 'multiselect':
      return Array.isArray(value) ? value.join(', ') : String(value);
    case 'location':
      if (typeof value === 'object' && value !== null && 'lat' in value && 'lng' in value) {
        const loc = value as { lat: number; lng: number; label?: string };
        return loc.label ? `${loc.label} (${loc.lat.toFixed(3)}, ${loc.lng.toFixed(3)})` : `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
      }
      return String(value);
    case 'formula':
      if (typeof value === 'number') {
        return Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 2 });
      }
      return String(value);
    default:
      return String(value);
  }
}

export const SUPPORTED_FORMULA_FUNCTIONS = [
  { name: 'SUM(col)', desc: 'Sum across column or values' },
  { name: 'AVG(col)', desc: 'Average across column or values' },
  { name: 'MIN(col)', desc: 'Minimum value' },
  { name: 'MAX(col)', desc: 'Maximum value' },
  { name: 'COUNT(col)', desc: 'Count non-empty entries' },
  { name: 'IF(cond, a, b)', desc: 'Conditional branch' },
  { name: 'CONCAT(a, b)', desc: 'Join text strings' },
  { name: 'ROUND(val, n)', desc: 'Round to n decimals' },
  { name: 'TODAY()', desc: 'Current YYYY-MM-DD date' },
  { name: 'DATEDIFF(d1, d2)', desc: 'Days between two dates' },
];
