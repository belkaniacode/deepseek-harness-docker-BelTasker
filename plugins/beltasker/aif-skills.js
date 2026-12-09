// DSH-specific adaptations of workflow concepts from AI Factory 2.23.0.
// Provenance and differences: see README.md. No upstream scripts or resources are loaded.
export const aifSkills = Object.freeze([
  Object.freeze({
    id: '0da12092bc785f8ca0d5f17e1821b099',
    name: 'kanban-grounded',
    description: 'Investigate questions with verifiable evidence, identify uncertainty, and distinguish findings from assumptions.',
    instructions: `Use this workflow for an evidence-based answer.
1. Restate the exact question, the relevant scope and any version or time assumptions. If scope materially affects the answer, ask for clarification instead of deciding silently.
2. Prefer the actual implementation, test results or primary documentation. For claims that can change, verify the current version or state if the necessary source is available. Record enough detail for a reader to locate each decisive source.
3. Distinguish direct observations, reasoned inferences and unresolved points. Probe important counterexamples when practical. If a necessary source is missing, name it and explain what would resolve the question; don't turn missing evidence into a negative finding.
4. Return the answer first, then the evidence, its limitations and a practical next step. Do not edit files or change settings merely to collect evidence. Stay within the user's task and permissions.`,
  }),
  Object.freeze({
    id: 'cd18bcee73c85d56b4a1f7673a7af4ce',
    name: 'kanban-best-practices',
    description: 'Apply a maintainability checklist to ordinary coding and code review: naming, structure, errors and tests.',
    instructions: `Adapt the following checklist to the existing codebase and the user's request. Read adjacent code and follow its deliberate conventions before recommending new patterns.
1. Use meaningful names and keep responsibilities focused. Make boundaries, inputs and outputs easy to follow. Preserve compatibility unless the user asks to change it.
2. Validate untrusted data at the appropriate boundary. Keep useful failure information without exposing secrets. Don't hide failures or add broad abstractions for a single local case.
3. Cover the requested behavior, the regression and relevant boundary cases. Prefer tests of observable behavior, with deterministic fixtures. Run focused checks before broader checks where both are available.
4. In a review, put evidenced defects and test gaps before preferences. When implementing, keep edits proportional, leave unrelated code unchanged, and summarize the checks that ran and any residual uncertainty. This checklist does not authorize actions beyond the user's request.`,
  }),
]);
