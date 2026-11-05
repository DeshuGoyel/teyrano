import { describe, expect, it } from 'vitest';
import { provenance, type ProvenanceInput } from './AIAgentChatView';

/**
 * `provenance` decides how every assistant line is labelled, and it is the last gate
 * before a canned paragraph could be read as a model answer (ai-honesty invariant 3).
 * The e2e only exercises the common template path against a mock build, so these pure
 * cases lock the states that a live provider or a legacy row actually produce - above
 * all that an unrecorded (`null`) provenance is shown as *unknown*, never as an AI
 * answer, and that a model answer never invents a provider name it was not given.
 */
const ai = (over: Partial<ProvenanceInput>): ProvenanceInput => ({
  sender: 'ai',
  ...over,
});

describe('provenance label mapper', () => {
  it('renders nothing for a user turn - it is not model output at all', () => {
    expect(provenance({ sender: 'user' })).toBeNull();
  });

  it('names the model when a live provider recorded one', () => {
    const p = provenance(ai({ aiGenerated: true, modelUsed: 'deepseek/deepseek-v4-flash' }));
    expect(p?.label).toContain('Model answer');
    expect(p?.label).toContain('deepseek/deepseek-v4-flash');
    expect(p?.className).toContain('#0E7A55');
  });

  it('does not invent a provider when a model answer has none recorded', () => {
    const p = provenance(ai({ aiGenerated: true, modelUsed: null }));
    expect(p?.label).toContain('Model answer');
    expect(p?.label).toContain('provider not recorded');
  });

  it('labels a template honestly and never as a model answer', () => {
    const p = provenance(ai({ aiGenerated: false }));
    expect(p?.label).toContain('Rule-based reply');
    expect(p?.label).toContain('no model called');
    expect(p?.label).not.toContain('Model answer');
  });

  it('treats an untracked (null) row as unknown - never as an AI answer', () => {
    const p = provenance(ai({ aiGenerated: null }));
    expect(p?.label).toContain('Provenance unknown');
    expect(p?.label).not.toContain('Model answer');
  });

  it('treats a missing (undefined) flag the same as unknown, not as false', () => {
    const p = provenance(ai({}));
    expect(p?.label).toContain('Provenance unknown');
  });
});
