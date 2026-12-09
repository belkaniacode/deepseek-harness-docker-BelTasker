// Read only the optional name scalar. Other frontmatter is inert; never resolve
// YAML tags, aliases, references, paths, or commands from an uploaded document.
export const skillImportLimits = Object.freeze({ count: 50, each: 64 * 1024, total: 50 * 64 * 1024, filename: 180 });

// Keep tabs and Markdown line breaks; reject non-text controls and invalid Unicode.
export const validSkillDocument = value => typeof value === 'string'
  && value.isWellFormed() && !/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/u.test(value);

const validFilename = name => typeof name === 'string' && name.length > 3 && name.length <= skillImportLimits.filename
  && name.toLowerCase().endsWith('.md') && !/[/\\\x00-\x1f\x7f]/u.test(name) && name.isWellFormed();
const fail = code => ({ code });

export function skillImportFilename(file) {
  const name = file?.name;
  return typeof name === 'string' ? name.slice(0, skillImportLimits.filename).toWellFormed().replace(/[\x00-\x1f\x7f]/gu, '�') : '';
}

function nameScalar(value) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.startsWith('#')) return '';
  if (trimmed.startsWith("'")) {
    const match = /^'((?:[^']|'')*)'(?:[ \t]+#.*)?$/u.exec(trimmed);
    return match?.[1].replaceAll("''", "'");
  }
  if (trimmed.startsWith('"')) {
    const match = /^("(?:[^"\\]|\\.)*")(?:[ \t]+#.*)?$/u.exec(trimmed);
    if (!match) return;
    try { return JSON.parse(match[1]); } catch { return; }
  }
  const plain = trimmed.split(/[ \t]+#/u, 1)[0].trimEnd();
  // Accept a single plain string, not a YAML collection, tag, alias, or block scalar.
  if (/^[!&*{}\[\]|>@`%'"?,:#]|^-(?:\s|$)|:[ \t]/u.test(plain)) return;
  return plain;
}

export const originalSkillMaxBytes = 128 * 1024;

export function parseSkillFile(file, maxBytes = skillImportLimits.each) {
  if (!file || typeof file !== 'object' || Array.isArray(file) || !validFilename(file.name) || typeof file.text !== 'string') {
    return fail('BAD_SKILL_FILE');
  }
  if (Buffer.byteLength(file.text, 'utf8') > maxBytes) return fail('SKILL_FILE_TOO_LARGE');
  if (!validSkillDocument(file.text)) return fail('BAD_SKILL_FILE');
  // A BOM is an encoding marker, not part of the actual instructions.
  const source = file.text.replace(/^\ufeff/u, '');
  const fallback = file.name.slice(0, -3).trim();
  const opening = /^---[ \t]*\r?(?:\n|$)/u.exec(source);
  if (!opening) return { name: fallback, instructions: source };
  const rest = source.slice(opening[0].length);
  const closing = /^(?:---|\.\.\.)[ \t]*\r?(?:\n|$)/mu.exec(rest);
  if (!closing) return fail('BAD_SKILL_FRONTMATTER');
  const header = rest.slice(0, closing.index);
  const names = Array.from(header.matchAll(/^name[ \t]*:[ \t]*([^\r\n]*)/gmu));
  if (names.length > 1) return fail('BAD_SKILL_FRONTMATTER');
  const name = names.length ? nameScalar(names[0][1]) : fallback;
  if (name === undefined) return fail('BAD_SKILL_FRONTMATTER');
  return { name: name.trim(), instructions: rest.slice(closing.index + closing[0].length) };
}
