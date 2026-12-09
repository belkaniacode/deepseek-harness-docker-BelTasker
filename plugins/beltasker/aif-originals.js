import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { open, realpath } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { parseSkillFile, originalSkillMaxBytes } from './skill-import.js';

import { catalog } from './aif-manifest.js';

const legacyIds = {
  'aif-grounded': '439f1ecf9e574fa09d6e47d072baf207',
  'aif-best-practices': 'cb5a6816214f4716a5bd0a5d43513c66',
};

async function readPinnedFile(path, digest) {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    const max = originalSkillMaxBytes;
    if (!stat.isFile() || stat.size === 0 || stat.size > max) throw new Error('Invalid original skill file');
    const buffer = Buffer.alloc(max + 1);
    let used = 0;
    while (used < buffer.length) {
      const { bytesRead } = await handle.read(buffer, used, buffer.length - used, used);
      if (!bytesRead) break;
      used += bytesRead;
    }
    const bytes = buffer.subarray(0, used);
    if (used > max || createHash('sha256').update(bytes).digest('hex') !== digest) {
      throw new Error('Original skill checksum mismatch');
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } finally {
    await handle.close();
  }
}

export async function loadOriginalSkills(directory) {
  if (!directory) return [];
  if (typeof directory !== 'string' || !isAbsolute(directory)) throw new Error('Expected an absolute AI Factory skill directory');
  const root = await realpath(directory);
  return Promise.all(catalog.map(async ([name, sha256, description]) => {
    const path = join(root, name);
    if (await realpath(path) !== path) throw new Error('Unexpected skill directory link');
    const text = await readPinnedFile(join(path, 'SKILL.md'), sha256);
    const parsed = parseSkillFile({ name: `${name}.md`, text }, originalSkillMaxBytes);
    if (parsed.name !== name || !parsed.instructions?.trim()) throw new Error('Invalid original skill document');
    const id = legacyIds[name] ?? createHash('sha256').update(`ai-factory-2x:${name}`).digest('hex').slice(0, 32);
    return { id, name, description, instructions: parsed.instructions, source: 'ai-factory-original', resourceBase: { kind: 'directory', path } };
  }));
}
