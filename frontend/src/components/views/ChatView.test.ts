import { describe, expect, it } from 'vitest';
import { assistantProvenance, type AssistantProvenanceInput } from './ChatView';

/**
 * The member chat is the product's main AI surface, so `assistantProvenance` is the
 * gate that decides whether a bubble admits it was not written by a model
 * (ai-honesty invariant 3). No e2e reaches these states against a real session, so
 * these pure cases lock the contract: a fallback says "not AI-generated" and names
 * the provider that was unavailable, an untracked row reads as *unknown* and never
 * as a verified answer, and a genuine model answer carries no warning at all.
 */
const assistant = (over: Partial<AssistantProvenanceInput>): AssistantProvenanceInput => ({
  role: 'assistant',
  ...over,
});

describe('assistantProvenance label gate', () => {
  it('renders nothing for a user turn - it is not model output', () => {
    expect(assistantProvenance({ role: 'user' })).toBeNull();
  });

  it('renders nothing for a genuine model answer - there is nothing to warn about', () => {
    expect(assistantProvenance(assistant({ aiGenerated: true }))).toBeNull();
  });

  it('flags a template reply as not AI-generated', () => {
    const note = assistantProvenance(assistant({ aiGenerated: false }));
    expect(note?.kind).toBe('fallback');
    expect(note?.label).toContain('Not AI-generated');
  });

  it('names the provider that was unavailable instead of hiding the fallback', () => {
    const note = assistantProvenance(
      assistant({ aiGenerated: false, modelProvider: 'novita' }),
    );
    expect(note?.label).toContain('novita');
    expect(note?.label).toContain('unavailable');
  });

  it('treats an untracked (null) row as unknown - never as a verified answer', () => {
    const note = assistantProvenance(assistant({ aiGenerated: null }));
    expect(note?.kind).toBe('unrecorded');
    expect(note?.label).toContain('Provenance not recorded');
  });

  it('treats a missing (undefined) flag the same as unknown, not as a real answer', () => {
    const note = assistantProvenance(assistant({}));
    expect(note?.kind).toBe('unrecorded');
  });
});
