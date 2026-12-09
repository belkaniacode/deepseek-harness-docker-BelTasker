import { createHash, randomUUID } from 'node:crypto';
import { realpath } from 'node:fs/promises';
import { basename, isAbsolute, normalize, parse, sep } from 'node:path';
import { parseSkillFile, skillImportFilename, skillImportLimits, originalSkillMaxBytes, validSkillDocument } from './skill-import.js';

export const statuses = ['todo', 'in_progress', 'blocked', 'done', 'error'];
export const maxCards = 300;
const maxTitle = 160;
const maxDescription = 4000;
const maxNote = 2000;
// The cap counts the lead agent and its active DSH subagents together.
export const agentLimits = Object.freeze({ min: 1, max: 40, default: 5 });
const validMaxAgents = value => Number.isInteger(value) && value >= agentLimits.min && value <= agentLimits.max;
const cardKinds = ['task', 'research'];
const skillIdPattern = /^[a-f0-9]{32}$/;
export const skillLimits = Object.freeze({ count: 50, name: 80, instructions: 4000 });
export const imageLimits = Object.freeze({ count: 4, each: 4 * 1024 * 1024, total: 8 * 1024 * 1024, profile: 64 * 1024 * 1024, name: 180 });
const imageTypes = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const idPattern = /^[a-f0-9]{12}$/;
const keyPattern = /^[a-f0-9]{64}$/;
// Exact rational ranks let a reorder publish atomically in one card write.
const rankLimit = 1024;
const rankPattern = /^-?(?:0|[1-9][0-9]{0,1023})\/[1-9][0-9]{0,1023}$/;
const rankUnit = 1n << 48n;

function laneRank(card) {
  if (card.laneRank !== undefined) return card.laneRank.split('/').map(BigInt);
  const time = card.status === 'done' ? -(card.completedAt ?? card.updatedAt) : card.createdAt;
  return [BigInt(time) * rankUnit + BigInt(`0x${card.id}`), 1n];
}

function compareLane(a, b) {
  const [an, ad] = laneRank(a);
  const [bn, bd] = laneRank(b);
  const diff = an * bd - bn * ad;
  return diff < 0n ? -1 : diff > 0n ? 1 : a.id.localeCompare(b.id);
}

function rankBetween(before, after) {
  if (!before && !after) return '0/1';
  const [an, ad] = before ? laneRank(before) : laneRank(after);
  let n, d;
  if (!before) [n, d] = [an / ad - 1n, 1n];
  else if (!after) [n, d] = [an / ad + 1n, 1n];
  else {
    const [bn, bd] = laneRank(after);
    // The mediant strictly falls in the interval without a precision loss.
    if (an * bd >= bn * ad) return;
    [n, d] = [an + bn, ad + bd];
  }
  let a = n < 0n ? -n : n;
  let b = d;
  while (b !== 0n) [a, b] = [b, a % b];
  const num = String(n / a);
  const den = String(d / a);
  return num.replace('-', '').length <= rankLimit && den.length <= rankLimit ? `${num}/${den}` : undefined;
}
const text = (value, limit, required = false) => typeof value === 'string'
  && value.length <= limit && (!required || Boolean(value.trim()));
const fail = (code, message) => ({ ok: false, code, message });
const success = (value) => ({ ok: true, ...value });
const safeInteger = (value) => Number.isSafeInteger(value) && value > 0;
const digest = value => createHash('sha256').update(value).digest('hex');
const turnOutcome = new Map([['completed', 'unfinished'], ['aborted', 'aborted'], ['blocked', 'blocked'], ['error', 'error'], ['max-tokens', 'max_tokens'], ['interrupted', 'interrupted'], ['forked', 'forked']]);
const runReasons = new Set([...turnOutcome.values(), 'prompt_rejected', 'discarded', 'not_delivered']);
const errorReasons = new Set(['error', 'max_tokens', 'prompt_rejected', 'not_delivered', 'unfinished']);
const failedStatus = reason => errorReasons.has(reason) ? 'error' : 'blocked';
export const runRequestPrefix = 'dsh-kanban:';
export const runRecoveryDelay = 30_000;
const activeRun = run => run?.phase === 'queued' || run?.phase === 'running';
const safeOffset = value => Number.isSafeInteger(value) && value >= 0;
const canClearReservation = (card, actor, now) => card.run?.phase === 'queued'
  && now - card.updatedAt >= runRecoveryDelay && typeof actor.canRecover === 'function' && actor.canRecover(card);
const nowEligible = (card, actor, now) => card.owner === actor.sessionId && canClearReservation(card, actor, now);

const base64Bytes = data => data.length / 4 * 3 - (data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0);
const cardImageBytes = images => images?.reduce((bytes, image) => bytes + image.bytes, 0) ?? 0;
const imageKey = card => `${card.projectKey}-${card.id}`;
const validName = name => name === undefined || (text(name, imageLimits.name, true) && !/[\x00-\x1F\x7F]/.test(name));

function canonicalBase64(data) {
  if (typeof data !== 'string' || data.length === 0 || data.length % 4 !== 0) return false;
  const padding = data.endsWith('==') ? 2 : data.endsWith('=') ? 1 : 0;
  const last = data.length - padding - 1;
  if (data.indexOf('=') !== (padding ? last + 1 : -1) || /[^A-Za-z0-9+/=]/.test(data)) return false;
  return padding === 0 || (alphabet.indexOf(data[last]) & (padding === 2 ? 15 : 3)) === 0;
}

function checkImages(input) {
  if (!Array.isArray(input)) return fail('BAD_IMAGES', 'Expected a list of images.');
  if (input.length > imageLimits.count) return fail('IMAGE_LIMIT', 'Too many images on one card.');
  const images = [];
  let bytes = 0;
  for (const image of input) {
    if (!image || typeof image !== 'object' || Array.isArray(image) || !imageTypes.has(image.mediaType)
      || typeof image.data !== 'string' || !validName(image.name)) return fail('BAD_IMAGES', 'Expected a PNG, JPEG, WebP or GIF image.');
    if (image.data.length > Math.ceil(imageLimits.each / 3) * 4 || base64Bytes(image.data) > imageLimits.each) {
      return fail('IMAGE_LIMIT', 'An image exceeds the per-image byte limit.');
    }
    if (!canonicalBase64(image.data)) return fail('BAD_IMAGES', 'Invalid image encoding.');
    bytes += base64Bytes(image.data);
    if (bytes > imageLimits.total) return fail('IMAGE_LIMIT', 'Images exceed the total byte limit for this card.');
    const { mediaType, data, name } = image;
    images.push({ mediaType, data, ...(name !== undefined ? { name } : {}) });
  }
  return success({ images, bytes });
}

const imageMetadata = images => images.map(({ mediaType, data, name }) => ({ mediaType, bytes: base64Bytes(data), ...(name !== undefined ? { name } : {}) }));

function checkImageMetadata(images) {
  return Array.isArray(images) && images.length > 0 && images.length <= imageLimits.count
    && images.every(image => image && imageTypes.has(image.mediaType) && validName(image.name)
      && safeInteger(image.bytes) && image.bytes <= imageLimits.each && !Object.hasOwn(image, 'data'))
    && cardImageBytes(images) <= imageLimits.total;
}

function checkImageRecord(value) {
  const checked = checkImages(value);
  if (!checked.ok || !checked.images.length) throw new Error('Invalid stored kanban images');
  return checked.images;
}

function checkRun(card) {
  const run = card.run;
  if (run === undefined) return true;
  if (!run || !text(run.requestId, 128, true) || !text(run.sessionId, 256, true)
    || (run.turn !== undefined && !safeInteger(run.turn)) || (run.goalId !== undefined && !text(run.goalId, 128, true))
    || (run.todoPriority !== undefined && run.todoPriority !== true)
    || (run.fromSeq !== undefined && !safeOffset(run.fromSeq))) return false;
  // Accept pre-1.2 persisted failures in the old blocked lane while restoring.
  if (run.phase === 'failed') return (card.status === 'blocked' || card.status === 'error') && card.owner === null && runReasons.has(run.reason);
  return activeRun(run) && card.status === 'in_progress' && card.owner === run.sessionId && run.reason === undefined
    && (run.phase !== 'queued' || (run.turn === undefined && run.goalId === undefined));
}

export function domainForProfile(name, spec = domainSpec) {
  return typeof name === 'string' && name ? { ...spec, name: `${spec.name}_${digest(name).slice(0, 16)}` } : spec;
}

function normalizeCard(card) {
  if (card.maxAgents === undefined) card = { ...card, maxAgents: agentLimits.default };
  if (card.kind === undefined) card = { ...card, kind: 'task' };
  if (card.status === 'done' && card.completedAt === undefined) return { ...card, completedAt: card.updatedAt };
  return card.status === 'blocked' && card.run?.phase === 'failed' && errorReasons.has(card.run.reason)
    ? { ...card, status: 'error' } : card;
}

function checkCard(card) {
  if (!card || typeof card.id !== 'string' || typeof card.projectKey !== 'string'
    || !idPattern.test(card.id) || !keyPattern.test(card.projectKey)
    || !text(card.title, maxTitle, true) || !text(card.description, maxDescription)
    || !text(card.note, maxNote) || !statuses.includes(card.status)
    || !safeInteger(card.revision) || !safeInteger(card.createdAt) || !safeInteger(card.updatedAt)
    || (card.kind !== undefined && !cardKinds.includes(card.kind))
    || (card.maxAgents !== undefined && !validMaxAgents(card.maxAgents))
    || (card.skillId !== undefined && (typeof card.skillId !== 'string' || !skillIdPattern.test(card.skillId)))
    || (card.kind === 'research' && card.status === 'done' && !card.note.trim())
    || (card.reviewedAt !== undefined && (card.kind !== 'research' || card.status !== 'done' || !safeInteger(card.reviewedAt)))
    || (card.completedAt !== undefined && (card.status !== 'done' || !safeInteger(card.completedAt)))
    || (card.laneRank !== undefined && (typeof card.laneRank !== 'string' || !rankPattern.test(card.laneRank)))
    || !(card.owner === null || text(card.owner, 256, true))
    || !['user', 'agent'].includes(card.updatedBy) || !checkRun(card)
    || (card.images !== undefined && !checkImageMetadata(card.images))) throw new Error('Invalid stored kanban card');
  return card;
}

// StorageDomain.open calls the schema's parse method when restoring records.
export const domainSpec = {
  name: 'local_project_kanban', version: 1,
  tables: { cards: { valueSchema: { parse: checkCard } } },
};

export const imageDomainSpec = {
  name: 'local_project_kanban_images', version: 1, layout: 'per-record', invalidRecords: 'backup-and-skip',
  tables: { images: { valueSchema: { parse: checkImageRecord } } },
};

const validSkillName = value => text(value, skillLimits.name, true) && !/[\x00-\x1f\x7f]/.test(value.trim());
const validInstructions = value => text(value, skillLimits.instructions, true) && !value.includes('\0');
const validImportedInstructions = value => validSkillDocument(value) && Boolean(value.trim())
  && Buffer.byteLength(value, 'utf8') <= skillImportLimits.each;
const skillMetadata = ({ id, name }) => ({ id, name });
// Ignore insignificant outer whitespace for retry detection, but store the body unchanged.
const skillFingerprint = ({ name, instructions }) => digest(JSON.stringify([name.trim(), instructions.trim()]));

function checkSkill(skill) {
  if (!skill || typeof skill.id !== 'string' || !skillIdPattern.test(skill.id) || !validSkillName(skill.name)
    || !(skill.imported === true ? validImportedInstructions(skill.instructions)
      : skill.imported === undefined && validInstructions(skill.instructions))) throw new Error('Invalid stored Kanban skill');
  return skill;
}

function checkBundledSkill(skill) {
  if (!skill || typeof skill.id !== 'string' || !skillIdPattern.test(skill.id) || !validSkillName(skill.name)
    || (skill.source !== undefined && skill.source !== 'ai-factory-original')
    || !(skill.source === 'ai-factory-original'
      ? validSkillDocument(skill.instructions) && Boolean(skill.instructions.trim()) && Buffer.byteLength(skill.instructions, 'utf8') <= originalSkillMaxBytes
      : validImportedInstructions(skill.instructions))) throw new Error('Invalid bundled Kanban skill');
  return skill;
}

export const skillDomainSpec = {
  name: 'local_project_kanban_skills', version: 1, layout: 'per-record', invalidRecords: 'backup-and-skip',
  tables: { skills: { valueSchema: { parse: checkSkill } } },
};

function keyPath(path) {
  const normalized = normalize(path);
  const root = parse(normalized).root;
  return normalized.length > root.length && normalized.endsWith(sep) ? normalized.slice(0, -1) : normalized;
}

/** A DSH project is the original folder of the root Session, not its mutable working directory. */
export function projectResolver({ agents, sessionPersistence, workspaceRegistry }) {
  return async (sessionId, directHeader, signal) => {
    const headerFor = async (id) => agents.get(id)?.session?.header
      ?? (await sessionPersistence.stat(id, { signal }))?.header;
    let header = directHeader ?? await headerFor(sessionId);
    if (!header) return;
    let original = header.cwd;
    const seen = new Set([sessionId]);
    while (header.parentSession && seen.size < 64 && !seen.has(header.parentSession)) {
      signal?.throwIfAborted();
      seen.add(header.parentSession);
      header = await headerFor(header.parentSession);
      if (!header) break;
      if (header.cwd) original = header.cwd;
    }
    const dir = original;
    if (typeof dir !== 'string' || !isAbsolute(dir)) return;
    const canonical = await realpath(dir).catch(() => dir);
    signal?.throwIfAborted();
    const path = keyPath(canonical);
    const workspace = workspaceRegistry.list().find(entry => keyPath(entry.path) === path);
    return { key: digest(path), path, title: workspace?.title || basename(path) || path };
  };
}

export class KanbanBoard {
  #pending = Promise.resolve();
  #projects = new Map();
  #runsBySession = new Map();
  #stopping = new Set();
  #bundledSkills = new Map();
  #imageBytes = 0;

  constructor(table, { now = Date.now, newId = () => randomUUID().replaceAll('-', '').slice(0, 12), newRequestId = randomUUID,
    imageTable, validateImage, skillTable, bundledSkills = [] } = {}) {
    this.table = table;
    this.imageTable = imageTable;
    this.validateImage = validateImage;
    this.skillTable = skillTable;
    for (const entry of bundledSkills) {
      const skill = checkBundledSkill(entry);
      if (this.#bundledSkills.has(skill.id)) throw new Error('Duplicate bundled Kanban skill ID');
      this.#bundledSkills.set(skill.id, skill);
    }
    this.now = now;
    this.newId = newId;
    this.newRequestId = newRequestId;
    for (const [, card] of table.entries()) this.#remember(normalizeCard(card));
  }

  settled() { return this.#pending; }

  pruneOrphanImages() {
    if (!this.imageTable) return Promise.resolve();
    const referenced = new Set([...this.#projects.values()].flatMap(cards => [...cards.values()].filter(card => card.images).map(imageKey)));
    const orphans = [...this.imageTable.keys()].filter(key => !referenced.has(key));
    return orphans.length ? this.imageTable.deleteMany(orphans) : Promise.resolve();
  }

  #images(card) {
    if (!card.images) return success({ images: [] });
    const images = this.imageTable?.get(imageKey(card));
    if (!images || images.length !== card.images.length || !imageMetadata(images).every((item, index) => {
      const stored = card.images[index];
      return item.mediaType === stored.mediaType && item.name === stored.name && item.bytes === stored.bytes;
    })) return fail('IMAGE_UNAVAILABLE', 'The stored images could not be loaded.');
    return success({ images });
  }

  #enqueue(operation) {
    const result = this.#pending.then(operation);
    this.#pending = result.then(() => {}, () => {});
    return result;
  }

  #remember(card, current) {
    const key = `${card.projectKey}-${card.id}`;
    if (card.images !== current?.images) this.#imageBytes += cardImageBytes(card.images) - cardImageBytes(current?.images);
    if (activeRun(current?.run)) {
      if (!activeRun(card.run) || card.run.requestId !== current.run.requestId) this.#stopping.delete(current.run.requestId);
      const entries = this.#runsBySession.get(current.run.sessionId);
      entries?.delete(key);
      if (entries?.size === 0) this.#runsBySession.delete(current.run.sessionId);
    }
    if (activeRun(card.run)) {
      let entries = this.#runsBySession.get(card.run.sessionId);
      if (!entries) this.#runsBySession.set(card.run.sessionId, entries = new Map());
      entries.set(key, card);
    }
    this.#project(card.projectKey).set(card.id, card);
  }

  async #save(card, current) {
    if (current?.status !== card.status) {
      const lane = this.#lane(card.projectKey, card.status);
      if (lane.length) {
        card.laneRank = card.status === 'done' ? rankBetween(undefined, lane[0]) : rankBetween(lane.at(-1), undefined);
        if (card.laneRank === undefined) throw new Error('Kanban lane rank could not accommodate a new card.');
      } else delete card.laneRank;
    }
    if (card.status === 'done') {
      if (current?.status === 'done') card.completedAt = current.completedAt ?? current.updatedAt;
      else {
        // Writes are serialized. Break same-millisecond ties in completion order.
        const done = this.#projects.get(card.projectKey)?.values() ?? [];
        let stamp = card.updatedAt;
        for (const other of done) if (other.status === 'done') stamp = Math.max(stamp, other.completedAt + 1);
        card.completedAt = stamp;
      }
    } else delete card.completedAt;
    if (card.kind !== 'research' || card.status !== 'done' || card.note !== current?.note) delete card.reviewedAt;
    await this.table.put(`${card.projectKey}-${card.id}`, checkCard(card));
    this.#remember(card, current);
    return success({ card });
  }

  #revise(current, patch, kind = 'agent') {
    const card = { ...current, ...patch, revision: current.revision + 1, updatedAt: this.now(), updatedBy: kind };
    if (card.run === undefined) delete card.run;
    return this.#save(card, current);
  }

  #failRun(current, reason, kind = 'agent', status = failedStatus(reason)) {
    const run = current.run ?? { requestId: this.newRequestId(), sessionId: current.owner };
    return this.#revise(current, { status, owner: null, run: { ...run, phase: 'failed', reason } }, kind);
  }

  #canStop(card, actor) {
    const { run } = card;
    if (card.status !== 'in_progress' || (run !== undefined && !activeRun(run))) return false;
    if (run?.phase === 'running' && this.observedCards(run.sessionId).some(other => other !== card && other.run.phase === 'running'
      && (other.run.turn === run.turn || (run.goalId !== undefined && other.run.goalId === run.goalId)))) return false;
    return actor.canStop?.(card) === true || canClearReservation(card, actor, this.now());
  }

  #activeAgentCount(card, actor) {
    const count = actor.agentCount?.(card);
    return safeOffset(count) ? { activeAgents: count } : {};
  }

  #display(card, actor) {
    const agents = this.#activeAgentCount(card, actor);
    if (card.status !== 'in_progress') return { ...card, ...agents };
    const stopping = this.#stopping.has(card.run?.requestId);
    const stoppable = !stopping && this.#canStop(card, actor);
    if (!activeRun(card.run)) return { ...card, ...agents, ...(stoppable ? { stoppable, restartable: true } : {}) };
    const recoverable = !stopping && nowEligible(card, actor, this.now());
    return { ...card, ...agents, run: { ...card.run, stoppable, ...(stopping ? { stopping } : {}), ...(recoverable ? { recoverable } : {}) } };
  }

  observedSessions() { return [...this.#runsBySession.keys()]; }

  observedCards(sessionId) { return [...(this.#runsBySession.get(sessionId)?.values() ?? [])]; }

  admits(sessionId, turn, requestId) {
    return this.#enqueue(() => this.observedCards(sessionId).some(({ run }) =>
      run.phase === 'running' && run.requestId === requestId && run.turn === turn));
  }

  observe(sessionId, event) {
    return this.#enqueue(async () => {
      for (const current of this.observedCards(sessionId)) {
        const { run } = current;
        if (event.type === 'claimed') {
          if ((run.phase === 'queued' && run.requestId === event.requestId)
            || (run.phase === 'running' && run.goalId !== undefined && run.goalId === event.goalId && run.turn !== event.turn)) {
            await this.#revise(current, { run: { ...run, phase: 'running', turn: event.turn,
              ...(safeOffset(event.fromSeq) ? { fromSeq: event.fromSeq } : {}) } });
          }
        } else if (event.type === 'discarded') {
          if (run.phase === 'queued' && run.requestId === event.requestId) await this.#failRun(current, 'discarded');
        } else if (event.type === 'goalCreated') {
          if (run.phase === 'running' && run.turn === event.turn && run.goalId === undefined) {
            await this.#revise(current, { run: { ...run, goalId: event.goalId } });
          }
        } else if (event.type === 'goalChanged' && run.phase === 'running' && run.goalId === event.goalId && run.turn !== event.turn) {
          if (event.phase === 'blocked') await this.#failRun(current, 'blocked');
          else if (event.phase === 'paused' || event.phase === 'cleared') await this.#failRun(current, 'interrupted');
          else if (event.phase === 'complete') await this.#failRun(current, 'unfinished');
        } else if (event.type === 'ended' && run.phase === 'running' && run.turn === event.turn
          && (event.requestId === undefined || event.requestId === run.requestId)) {
          if (event.kind === 'completed' && run.goalId && event.activeGoalId === run.goalId) continue;
          const reason = turnOutcome.get(event.kind);
          if (reason) await this.#failRun(current, reason);
        }
      }
    });
  }

  #lane(key, status) {
    return [...(this.#projects.get(key)?.values() ?? [])].filter(card => card.status === status).sort(compareLane);
  }

  #priorityPending(key) {
    return [...(this.#projects.get(key)?.values() ?? [])].some(card => card.run?.phase === 'queued' && card.run.todoPriority === true);
  }

  #orderToken(lane) {
    return digest(JSON.stringify(lane.map(card => [card.id, card.laneRank ?? null])));
  }

  #ordered(project, actor) {
    const lanes = statuses.map(status => [status, this.#lane(project.key, status)]);
    return {
      cards: lanes.flatMap(([, lane]) => lane.map(card => this.#display(card, actor))),
      orderTokens: Object.fromEntries(lanes.map(([status, lane]) => [status, this.#orderToken(lane)])),
      priorityPending: this.#priorityPending(project.key),
    };
  }

  #skillList() {
    const bundled = Array.from(this.#bundledSkills.values(), skill => ({ ...skillMetadata(skill), source: skill.source ?? 'ai-factory' }));
    const custom = Array.from(this.skillTable?.entries() ?? [], ([, skill]) => skill);
    // Reserve built-in identifiers across releases; a collided custom row cannot shadow one.
    return [...bundled, ...custom.filter(skill => !this.#bundledSkills.has(skill.id)).map(skillMetadata)];
  }

  #resolveSkill(id) {
    const skill = this.#bundledSkills.get(id) ?? this.skillTable?.get(id);
    if (skill) return success({ skill });
    return this.skillTable
      ? fail('SKILL_NOT_FOUND', 'The selected Kanban skill is unavailable. Choose a different skill or clear the selection.')
      : fail('SKILL_UNAVAILABLE', 'Kanban skill storage is unavailable.');
  }

  async #importSkills(files, signal) {
    if (!Array.isArray(files) || files.length === 0) return fail('BAD_INPUT', 'Choose at least one Markdown file.');
    if (files.length > skillImportLimits.count) return fail('IMPORT_LIMIT', `Choose at most ${skillImportLimits.count} Markdown files.`);
    let bytes = 0;
    for (const file of files) {
      if (typeof file?.text === 'string') bytes += Buffer.byteLength(file.text, 'utf8');
      if (bytes > skillImportLimits.total) return fail('IMPORT_LIMIT', 'Markdown files exceed the total byte limit.');
    }
    if (!this.skillTable) return fail('SKILL_UNAVAILABLE', 'Kanban skill storage is unavailable.');

    const existing = new Set([...this.#bundledSkills.values()].map(skillFingerprint));
    let count = 0;
    for (const [, skill] of this.skillTable.entries()) {
      count++;
      existing.add(skillFingerprint(skill));
    }
    const failures = [];
    let imported = 0;
    for (const file of files) {
      signal?.throwIfAborted();
      const name = skillImportFilename(file);
      const parsed = parseSkillFile(file);
      if (parsed.code) { failures.push({ name, code: parsed.code }); continue; }
      if (!validSkillName(parsed.name) || !validImportedInstructions(parsed.instructions)) {
        failures.push({ name, code: 'BAD_SKILL' }); continue;
      }
      const fingerprint = skillFingerprint(parsed);
      if (existing.has(fingerprint)) { failures.push({ name, code: 'SKILL_DUPLICATE' }); continue; }
      if (count >= skillLimits.count) { failures.push({ name, code: 'SKILL_LIMIT' }); continue; }
      const id = randomUUID().replaceAll('-', '');
      if (this.#bundledSkills.has(id) || this.skillTable.get(id) !== undefined) {
        failures.push({ name, code: 'ID_COLLISION' }); continue;
      }
      try {
        await this.skillTable.put(id, checkSkill({ ...parsed, id, imported: true }));
      } catch {
        failures.push({ name, code: 'STORAGE_ERROR' }); continue;
      }
      imported++;
      count++;
      existing.add(fingerprint);
    }
    return success({ skills: this.#skillList(), imported, failures });
  }

  #project(key) {
    let cards = this.#projects.get(key);
    if (!cards) this.#projects.set(key, cards = new Map());
    return cards;
  }

  async execute(project, actor, args, signal) {
    signal?.throwIfAborted();
    if (!project) return fail('NO_PROJECT', 'This session has no project folder.');
    if (!args || typeof args !== 'object' || Array.isArray(args)) return fail('BAD_INPUT', 'Expected a Kanban operation.');
    if (['snapshot', 'list', 'get', 'images'].includes(args.action)) {
      await this.#pending;
      signal?.throwIfAborted();
    }
    if (args.action === 'snapshot') {
      if (actor.kind !== 'user') return fail('BAD_INPUT', 'Use list or get to read cards.');
      return success({ project: { title: project.title, path: project.path }, ...this.#ordered(project, actor), skills: this.#skillList() });
    }
    const cards = this.#projects.get(project.key);
    if (args.action === 'list') {
      if (args.status !== undefined && !statuses.includes(args.status)) return fail('BAD_STATUS', 'Unknown status.');
      const limit = args.limit ?? 30;
      const offset = args.offset ?? 0;
      if (!safeInteger(limit) || limit > 50 || !Number.isSafeInteger(offset) || offset < 0) return fail('BAD_INPUT', 'Use limit 1–50 and a nonnegative offset.');
      const items = args.status === undefined ? [...(cards?.values() ?? [])] : this.#lane(project.key, args.status);
      const result = items.slice(offset, offset + limit).map(card => {
        const { id, title, status, owner, revision, maxAgents } = card;
        return { id, title, status, owner, revision, maxAgents, ...this.#activeAgentCount(card, actor) };
      });
      return success({ cards: result, total: items.length, nextOffset: offset + result.length < items.length ? offset + result.length : null });
    }
    if (args.action === 'get' || args.action === 'images') {
      if (args.action === 'images' && actor.kind !== 'user') return fail('BAD_INPUT', 'Only the user can load card images.');
      const card = typeof args.id === 'string' && cards?.get(args.id);
      if (!card) return fail('NOT_FOUND', 'No card with that ID on this project board.');
      if (args.action === 'get') return success({ card: { ...card, ...this.#activeAgentCount(card, actor) } });
      if (args.revision !== undefined && args.revision !== card.revision) return fail('CONFLICT', 'Another update changed this card. Refresh before retrying.');
      return this.#images(card);
    }
    if (!['create', 'update', 'reorder', 'beginRun', 'rejectRun', 'recoverRun', 'stopRun', 'saveSkill', 'importSkills', 'reviewResearch'].includes(args.action)) return fail('BAD_INPUT', 'Unknown Kanban operation.');
    return this.#enqueue(() => {
      signal?.throwIfAborted();
      return this.#mutate(project, actor, args, signal);
    });
  }

  async #mutate(project, actor, args, signal) {
    const { action, title, description, note, status, id, revision, kind, skillId, maxAgents } = args;
    if (action === 'importSkills') {
      if (actor.kind !== 'user') return fail('BAD_INPUT', 'Only the user can import skills.');
      return this.#importSkills(args.files, signal);
    }
    if (action === 'saveSkill') {
      if (actor.kind !== 'user') return fail('BAD_INPUT', 'Only the user can add skills.');
      const { name, instructions } = args;
      if (!validSkillName(name) || !validInstructions(instructions)) {
        return fail('BAD_SKILL', `Provide a single-line name (up to ${skillLimits.name} characters) and instructions (up to ${skillLimits.instructions} characters).`);
      }
      if (!this.skillTable) return fail('SKILL_UNAVAILABLE', 'Kanban skill storage is unavailable.');
      if ([...this.skillTable.keys()].length >= skillLimits.count) return fail('SKILL_LIMIT', `This profile allows up to ${skillLimits.count} Kanban skills.`);
      const skill = { id: randomUUID().replaceAll('-', ''), name: name.trim(), instructions: instructions.trim() };
      if (this.#bundledSkills.has(skill.id) || this.skillTable.get(skill.id) !== undefined) {
        return fail('ID_COLLISION', 'Could not allocate a unique skill ID. Retry creation.');
      }
      await this.skillTable.put(skill.id, checkSkill(skill));
      return success({ skill: skillMetadata(skill), skills: this.#skillList() });
    }
    if (action === 'reviewResearch') {
      if (actor.kind !== 'user') return fail('BAD_INPUT', 'Only the user can confirm research results.');
      const current = typeof id === 'string' && this.#projects.get(project.key)?.get(id);
      if (!current) return fail('NOT_FOUND', 'No card with that ID on this project board.');
      if (current.revision !== revision) return fail('CONFLICT', 'Another update changed this card. Read the current revision and try again.');
      if (current.kind !== 'research' || current.status !== 'done' || !current.note.trim()) {
        return fail('RESEARCH_REVIEW_UNAVAILABLE', 'Only completed research with a result can be confirmed.');
      }
      return current.reviewedAt === undefined
        ? this.#revise(current, { reviewedAt: this.now() }, actor.kind) : success({ card: current });
    }
    if (action === 'reorder') {
      if (actor.kind !== 'user') return fail('BAD_INPUT', 'Only the user can reorder cards.');
      const { targetId, targetRevision, side, orderToken } = args;
      if (!idPattern.test(typeof id === 'string' ? id : '') || !idPattern.test(typeof targetId === 'string' ? targetId : '')
        || !safeInteger(revision) || !safeInteger(targetRevision) || !['before', 'after'].includes(side)
        || (orderToken !== undefined && (typeof orderToken !== 'string' || !keyPattern.test(orderToken)))) {
        return fail('BAD_INPUT', 'Expected the card, target, revisions, and before or after.');
      }
      const cards = this.#projects.get(project.key);
      const current = cards?.get(id);
      const target = cards?.get(targetId);
      if (!current || !target) return fail('NOT_FOUND', 'No card with that ID on this project board.');
      if (current.revision !== revision || target.revision !== targetRevision || current.status !== target.status) {
        return fail('CONFLICT', 'A card or its status changed. Refresh before reordering.');
      }
      const lane = this.#lane(project.key, current.status);
      if (orderToken !== undefined && orderToken !== this.#orderToken(lane)) {
        return fail('CONFLICT', 'The lane order changed. Refresh before reordering.');
      }
      if (id !== targetId) {
        const remaining = lane.filter(card => card.id !== id);
        const index = remaining.indexOf(target) + (side === 'after' ? 1 : 0);
        if (lane[index] !== current) {
          const laneRank = rankBetween(remaining[index - 1], remaining[index]);
          if (laneRank === undefined) return fail('ORDER_LIMIT', 'Cannot refine this lane position further. Move to a nearby position.');
          // Visual priority does not change the semantic revision held by a running agent.
          await this.#save({ ...current, laneRank }, current);
        }
      }
      return success(this.#ordered(project, actor));
    }
    if (action === 'beginRun' || action === 'rejectRun' || action === 'recoverRun' || action === 'stopRun') {
      if (actor.kind !== 'user') return fail('BAD_INPUT', 'Only the user can launch or stop a board run.');
      const current = typeof id === 'string' && this.#projects.get(project.key)?.get(id);
      if (!current) return fail('NOT_FOUND', 'No card with that ID on this project board.');
      if (action === 'rejectRun') {
        if (current.run?.phase === 'queued' && current.run.sessionId === actor.sessionId && current.run.requestId === args.requestId) {
          return this.#failRun(current, 'prompt_rejected');
        }
        return success({ card: current }); // A late rejection cannot overwrite a claimed or completed attempt.
      }
      if (action === 'beginRun' && (activeRun(current.run) || (current.status === 'in_progress'
        && !(current.run === undefined && this.#canStop(current, actor))))) return fail('RUN_ACTIVE', 'This card is already in progress.');
      if (current.revision !== revision) return fail('CONFLICT', 'Another update changed this card. Read the current revision and try again.');
      if (action === 'recoverRun') {
        return nowEligible(current, actor, this.now()) ? this.#failRun(current, 'not_delivered')
          : fail('RUN_ACTIVE', 'This queued run cannot safely be recovered yet.');
      }
      if (action === 'stopRun') {
        if (this.#stopping.has(current.run?.requestId)) return success({ card: this.#display(current, actor) });
        if (!this.#canStop(current, actor)) return fail('STOP_UNAVAILABLE', 'No matching queued or active work can be stopped safely.');
        // Synchronous host action and recheck share this serialized mutation's turn.
        const stopped = actor.stop?.(current);
        if (stopped === 'pending') {
          this.#stopping.add(current.run.requestId);
          return success({ card: this.#display(current, actor) });
        }
        if (stopped === 'discarded') return this.#failRun(current, 'discarded', 'user');
        if (stopped === 'paused') return this.#failRun(current, 'aborted', 'user');
        if (stopped === 'legacy') return this.#failRun(current, 'interrupted', 'user', 'error');
        if (canClearReservation(current, actor, this.now())) return this.#failRun(current, 'not_delivered', 'user');
        return fail('STOP_UNAVAILABLE', 'The recorded work has changed. Refresh the board.');
      }
      // An old browser could set in_progress without submitting any prompt.
      // Allow retry only after the same idle-owner check used to clear such a card.
      if (!['todo', 'done', 'blocked', 'error', 'in_progress'].includes(current.status)) return fail('RUN_UNAVAILABLE', 'This card cannot be started from its current status.');
      const todoPriority = current.status === 'todo';
      if (todoPriority) {
        if (this.#priorityPending(project.key)) return fail('PRIORITY_PENDING', 'The previous priority task has not started yet.');
        if (this.#lane(project.key, 'todo')[0] !== current) return fail('PRIORITY', 'Only the first task in To do can be started.');
      }
      const attachments = this.#images(current);
      if (!attachments.ok) return attachments;
      let skill;
      if (current.skillId !== undefined) {
        const selected = this.#resolveSkill(current.skillId);
        if (!selected.ok) return selected;
        skill = { name: selected.skill.name, instructions: selected.skill.instructions,
          ...(selected.skill.resourceBase ? { resourceBase: selected.skill.resourceBase } : {}) };
      }
      const requestId = runRequestPrefix + this.newRequestId();
      const run = { phase: 'queued', requestId, sessionId: actor.sessionId, ...(todoPriority ? { todoPriority: true } : {}) };
      if (safeOffset(actor.fromSeq)) run.fromSeq = actor.fromSeq;
      const result = await this.#revise(current, { status: 'in_progress', owner: actor.sessionId, run }, actor.kind);
      return { ...result, requestId, ...(attachments.images.length ? { images: attachments.images } : {}), ...(skill ? { skill } : {}) };
    }
    if (args.images !== undefined && (action !== 'create' || actor.kind !== 'user')) {
      return fail('BAD_IMAGES', 'Only the user can attach images when creating a card.');
    }
    if ((kind !== undefined || skillId !== undefined) && actor.kind !== 'user') {
      return fail('BAD_INPUT', 'Only the user can set a card type or select its skill.');
    }
    if (maxAgents !== undefined) {
      if (actor.kind !== 'user') return fail('BAD_INPUT', 'Only the user can set a card agent limit.');
      if (!validMaxAgents(maxAgents)) return fail('BAD_MAX_AGENTS', `Use an integer from ${agentLimits.min} to ${agentLimits.max}, including the lead agent.`);
    }
    if (kind !== undefined && !cardKinds.includes(kind)) return fail('BAD_KIND', 'Expected a task or research card.');
    if (skillId !== undefined && skillId !== null) {
      if (typeof skillId !== 'string' || !skillIdPattern.test(skillId)) return fail('BAD_SKILL', 'Invalid Kanban skill ID.');
      const selected = this.#resolveSkill(skillId);
      if (!selected.ok) return selected;
    }
    if ((title !== undefined || action === 'create') && !text(title, maxTitle, true)) return fail('BAD_TITLE', `Title must contain 1–${maxTitle} characters.`);
    if (description !== undefined && !text(description, maxDescription)) return fail('BAD_DESCRIPTION', `Description must not exceed ${maxDescription} characters.`);
    if (note !== undefined && !text(note, maxNote)) return fail('BAD_NOTE', `Progress note must not exceed ${maxNote} characters.`);
    if (status !== undefined && !statuses.includes(status)) return fail('BAD_STATUS', 'Unknown status.');
    let card;
    let previous;
    if (action === 'create') {
      if ((this.#projects.get(project.key)?.size ?? 0) >= maxCards) return fail('BOARD_FULL', `This board allows up to ${maxCards} cards.`);
      const now = this.now();
      card = { id: this.newId(), projectKey: project.key, title: title.trim(), description: description?.trim() ?? '',
        note: '', kind: kind ?? 'task', ...(skillId ? { skillId } : {}), status: 'todo', owner: null, revision: 1,
        maxAgents: maxAgents ?? agentLimits.default, createdAt: now, updatedAt: now, updatedBy: actor.kind };
      const others = this.#projects.get(project.key);
      if (others?.has(card.id)) return fail('ID_COLLISION', 'Could not allocate a unique card ID. Retry creation.');
      if (args.images !== undefined) {
        const checked = checkImages(args.images);
        if (!checked.ok) return checked;
        if (checked.images.length) {
          if (!this.imageTable || !this.validateImage) return fail('IMAGE_UNAVAILABLE', 'Image storage is unavailable.');
          // Remove interrupted/failed writes before retrying. Unpublished images never have a card or a read route.
          await this.pruneOrphanImages();
          if (this.#imageBytes + checked.bytes > imageLimits.profile) return fail('IMAGE_QUOTA', 'The profile storage quota for card images is full.');
          for (const { data, mediaType, name } of checked.images) {
            signal?.throwIfAborted();
            const rejected = await this.validateImage({ data: Buffer.from(data, 'base64'), mediaType, name });
            if (rejected) return fail(rejected.code, rejected.message);
          }
          signal?.throwIfAborted();
          card.images = imageMetadata(checked.images);
          // Write the payload first. The card becomes visible only after its metadata also saves successfully.
          const key = imageKey(card);
          await this.imageTable.put(key, checked.images);
          try {
            return await this.#save(card);
          } catch (error) {
            await this.imageTable.delete(key).catch(() => {}); // otherwise prune on retry/startup
            throw error;
          }
        }
      }
    } else {
      const current = typeof id === 'string' && this.#projects.get(project.key)?.get(id);
      if (!current) return fail('NOT_FOUND', 'No card with that ID on this project board.');
      if (actor.kind === 'user' && activeRun(current.run)) return fail('RUN_ACTIVE', 'A task queued or running in an agent session cannot be edited.');
      if (!safeInteger(revision) || current.revision !== revision) return fail('CONFLICT', 'Another update changed this card. Read the current revision and try again.');
      if (maxAgents !== undefined && maxAgents !== current.maxAgents && current.status === 'in_progress') {
        return fail('RUN_ACTIVE', 'Stop the task before changing its agent limit.');
      }
      if (actor.kind === 'agent' && current.status === 'in_progress' && current.owner && current.owner !== actor.sessionId) {
        return fail('CLAIMED', 'Another session is already working on this card.');
      }
      if (actor.kind === 'agent' && activeRun(current.run) && (current.run.phase === 'queued' || current.run.turn !== actor.turn)) {
        return fail('RUN_ACTIVE', 'This card belongs to a different queued or active turn.');
      }
      if (actor.kind === 'user' && status === 'in_progress') return fail('START_REQUIRED', 'Use Run to start this card.');
      const nextStatus = status ?? current.status;
      const nextKind = kind ?? current.kind;
      const nextNote = note?.trim() ?? current.note;
      if (nextKind === 'research' && nextStatus === 'done' && (!nextNote
        || ((current.status !== 'done' || current.kind !== 'research') && !note?.trim()))) {
        return fail('RESEARCH_RESULT_REQUIRED', 'Provide a fresh, nonblank result note before completing research.');
      }
      const nextOwner = nextStatus === 'in_progress' ? (status === 'in_progress' ? actor.sessionId : current.owner) : null;
      let run = status !== undefined && status !== current.status ? undefined : current.run;
      if (actor.kind === 'agent' && status === 'in_progress' && !activeRun(run) && safeInteger(actor.turn)) {
        run = { phase: 'running', requestId: this.newRequestId(), sessionId: actor.sessionId, turn: actor.turn };
        if (safeOffset(actor.fromSeq)) run.fromSeq = actor.fromSeq;
      }
      card = { ...current, title: title?.trim() ?? current.title, description: description?.trim() ?? current.description,
        note: nextNote, kind: nextKind, status: nextStatus, owner: nextOwner, maxAgents: maxAgents ?? current.maxAgents };
      if (skillId === null) delete card.skillId; else if (skillId !== undefined) card.skillId = skillId;
      if (run === undefined) delete card.run; else card.run = run;
      if (card.title === current.title && card.description === current.description && card.note === current.note
        && card.kind === current.kind && card.skillId === current.skillId && card.maxAgents === current.maxAgents
        && card.status === current.status && card.owner === current.owner && card.run === current.run) return success({ card: current });
      card = { ...card, revision: revision + 1, updatedAt: this.now(), updatedBy: actor.kind };
      previous = current;
    }
    return this.#save(card, previous);
  }
}

export const toolParameters = {
  type: 'object', additionalProperties: false, required: ['action'],
  properties: {
    action: { type: 'string', enum: ['list', 'get', 'create', 'update'] },
    id: { type: 'string', description: 'Card ID for get or update.' },
    revision: { type: 'integer', minimum: 1, description: 'Required for update; use the last observed revision.' },
    title: { type: 'string', maxLength: maxTitle, description: 'Required for create; optional for update.' },
    description: { type: 'string', maxLength: maxDescription, description: 'Task requirements for create or update.' },
    status: { type: 'string', enum: statuses, description: 'List filter or new status for update; new cards start in todo.' },
    note: { type: 'string', maxLength: maxNote, description: 'Update only. Latest blocker, progress, or verified result. A research card needs a nonblank result note in the same update that marks it done.' },
    limit: { type: 'integer', minimum: 1, maximum: 50, description: 'List page size (default 30).' },
    offset: { type: 'integer', minimum: 0, description: 'List offset; use nextOffset from the preceding response.' },
  },
};
