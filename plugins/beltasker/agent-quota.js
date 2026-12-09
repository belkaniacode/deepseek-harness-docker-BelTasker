// DSH admission counts local executing turns, not allocated session handles.
// A rejected pre-step never enters the model loop. This does not control
// out-of-process providers or programs started outside the DSH agent loop.
export function createAgentQuota({ agents, subagents, cardsOf, turnOf, activeGoalOf = () => undefined }) {
  const admitted = new Map();
  const live = agent => !!agent && agents.get(agent.id) === agent;
  const current = ({ agent, turn }) => live(agent) && agent.status === 'running' && turnOf(agent) === turn;

  function ancestry(agent) {
    if (!live(agent)) return [];
    if (agent.session?.header?.origin !== 'subagent') return [agent.id];
    const runtime = subagents();
    let root;
    try { root = runtime?.rootOf(agent); } catch { return [agent.id]; }
    if (!live(root) || root === agent) return [agent.id];
    const ids = new Set([agent.id, root.id]);
    // The verified runtime root survives a cold resume without resident
    // intermediate creators. Include intermediate live parents when present.
    let child = agent;
    while (child.session?.header?.origin === 'subagent') {
      const parent = agents.get(child.session.header.parentSession);
      if (!live(parent) || ids.has(parent.id)) break;
      try { if (runtime.rootOf(parent) !== root) break; } catch { break; }
      ids.add(parent.id);
      child = parent;
    }
    return [...ids];
  }

  // On hot reload, conservatively count already open local turns until they
  // close. Never cancel existing work to enforce a newly loaded limit.
  for (const agent of agents.list?.() ?? []) {
    const turn = turnOf(agent);
    if (Number.isSafeInteger(turn) && agent.status === 'running') admitted.set(agent, { agent, turn, seeded: true });
  }

  function activeDescendants(ownerId, exclude) {
    let count = 0;
    for (const [agent, entry] of admitted) {
      if (!current(entry)) { admitted.delete(agent); continue; }
      if (agent === exclude || agent.id === ownerId) continue;
      if (ancestry(agent).includes(ownerId)) count++;
    }
    return count;
  }

  function applies(card, owner) {
    return card.run?.phase === 'running' && (turnOf(owner) === card.run.turn
      || (card.run.goalId !== undefined && activeGoalOf(owner) === card.run.goalId));
  }

  function admit(agent, turn) {
    if (!live(agent) || turnOf(agent) !== turn) return false;
    const entry = admitted.get(agent);
    if (entry?.turn === turn && !entry.seeded) return true;
    for (const ownerId of ancestry(agent)) {
      const owner = agents.get(ownerId);
      if (!owner) continue;
      for (const card of cardsOf(ownerId)) {
        if (!applies(card, owner)) continue;
        // Reserve one place for the lead even between goal turns. Do not start
        // a new lead turn on top of more children than its cap can accommodate.
        const allowed = card.maxAgents - 1;
        const active = activeDescendants(ownerId, agent);
        if (owner === agent ? active > allowed : active >= allowed) return false;
      }
    }
    // Check and reserve in one synchronous operation, including parallel
    // pre-steps from different creators or workflow jobs in the same tree.
    admitted.set(agent, { agent, turn });
    return true;
  }

  function end(agent, turn) {
    const entry = admitted.get(agent);
    if (entry && (turn === undefined || entry.turn === turn)) admitted.delete(agent);
  }

  function count(card) {
    if (card.status !== 'in_progress' || card.run?.phase !== 'running') return undefined;
    const owner = agents.get(card.run.sessionId);
    if (!owner || !applies(card, owner)) return undefined;
    const lead = admitted.get(owner);
    return Number(lead?.turn === card.run.turn && current(lead)) + activeDescendants(owner.id);
  }

  return { admit, end, count };
}
