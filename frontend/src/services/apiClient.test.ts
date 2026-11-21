import { afterEach, describe, expect, it, vi } from 'vitest';
/**
 * Two honesty-critical decisions live in apiClient and are decided at module
 * load, so they cannot be caught by typecheck or by reading a component:
 *
 * 1. The API base is relative by default. A hardcoded `localhost` or deployment
 *    host in a shipped bundle is the same bug in reverse - it only works on the
 *    machine that built it.
 * 2. Mock data is opt-in. If the flag drifted to "on", every failed call would be
 *    masked by fixtures and the product would look healthy while nothing worked.
 */
const ORIGIN = 'https://app.teyrano.test';

async function loadClient(env: { apiUrl?: string; useMock?: string } = {}) {
  vi.resetModules();
  vi.unstubAllEnvs();
  if (env.apiUrl !== undefined) vi.stubEnv('VITE_API_URL', env.apiUrl);
  if (env.useMock !== undefined) vi.stubEnv('VITE_USE_MOCK', env.useMock);
  return import('./apiClient');
}

/** Minimal fetch double; records every call so tests can assert the real URL. */
interface RecordedCall {
  url: string;
  method: string;
  body?: BodyInit | null;
  credentials?: RequestCredentials;
  headers: Record<string, string>;
}

function stubFetch(handler: (call: RecordedCall) => unknown) {
  const calls: RecordedCall[] = [];
  const fetchMock = vi.fn(async (input: unknown, initArg: unknown = {}) => {
    const init = (initArg ?? {}) as RequestInit;
    const call: RecordedCall = {
      url: String(input),
      method: init.method ?? 'GET',
      body: init.body,
      credentials: init.credentials,
      headers: (init.headers ?? {}) as Record<string, string>,
    };
    calls.push(call);
    return handler(call);
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, calls };
}

/** The single request a test expected to make, or a loud failure. */
function onlyCall(calls: RecordedCall[]): RecordedCall {
  const call = calls[0];
  if (!call) throw new Error('no request was made');
  return call;
}

const json = (body: unknown, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => body,
  blob: async () => new Blob([JSON.stringify(body)]),
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
  localStorage.clear();
});

describe('API base URL', () => {
  it('resolves a relative default against the page it is served from', async () => {
    const { API_BASE_URL } = await loadClient({ apiUrl: '' });

    expect(API_BASE_URL).toBe(`${ORIGIN}/api/v1`);
  });

  it('uses an absolute override as given', async () => {
    const { API_BASE_URL } = await loadClient({ apiUrl: 'https://api.teyrano.io/api/v1' });

    expect(API_BASE_URL).toBe('https://api.teyrano.io/api/v1');
  });
});

describe('mock flag', () => {
  it('is off unless it is explicitly switched on', async () => {
    expect((await loadClient({ useMock: '' })).IS_MOCK).toBe(false);
    expect((await loadClient({ useMock: 'false' })).IS_MOCK).toBe(false);
  });

  it('only accepts the exact value "true"', async () => {
    expect((await loadClient({ useMock: 'true' })).IS_MOCK).toBe(true);
    expect((await loadClient({ useMock: '1' })).IS_MOCK).toBe(false);
  });
});

describe('auth sessions', () => {
  it('keeps the refresh token out of persistent browser storage', async () => {
    const { api } = await loadClient();
    stubFetch(() => json({
      access_token: 'short-lived-access',
      refresh_token: 'long-lived-refresh-secret',
      token_type: 'bearer',
      expires_in: 1800,
    }));

    await api.login('member@example.com', 'StrongPass123!');

    expect(localStorage.getItem('teyrano_token')).toBe('short-lived-access');
    expect(localStorage.getItem('teyrano_refresh_token')).toBeNull();
  });

  it('surfaces FastAPI validation messages instead of an unreadable object string', async () => {
    const { api } = await loadClient();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    stubFetch(() => json({
      detail: [{
        type: 'value_error',
        loc: ['body', 'password'],
        msg: 'Value error, Password must combine at least two character types',
      }],
    }, 422));

    await expect(api.register('member@example.com', 'Member', 'weakpassword', {
      accepted_terms: true,
      accepted_privacy_notice: true,
    })).rejects.toThrow(/Password must combine at least two character types/);
    expect(localStorage.getItem('teyrano_token')).toBeNull();
    log.mockRestore();
  });

  it('rotates the refresh token after an expired access response and retries once', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch((call) => {
      if (call.url.endsWith('/auth/login')) return json({
        access_token: 'access-old', refresh_token: 'refresh-old', token_type: 'bearer', expires_in: 1800,
      });
      if (call.url.endsWith('/auth/refresh')) return json({
        access_token: 'access-new', refresh_token: 'refresh-new', token_type: 'bearer', expires_in: 1800,
      });
      if (call.url.endsWith('/privacy/exports') && call.headers.Authorization === 'Bearer access-old') {
        return json({ detail: 'expired' }, 401);
      }
      return json({ id: 'export-1' }, 201);
    });

    await api.login('member@example.com', 'StrongPass123!');
    await expect(api.createExport()).resolves.toEqual({ id: 'export-1' });

    expect(calls).toHaveLength(4);
    expect(calls[1]?.headers.Authorization).toBe('Bearer access-old');
    expect(calls[2]?.url).toBe('/api/v1/auth/refresh');
    // Refresh rides on the HttpOnly cookie: no body, credentials included.
    expect(calls[2]?.body).toBeUndefined();
    expect(calls[2]?.credentials).toBe('include');
    expect(calls[3]?.headers.Authorization).toBe('Bearer access-new');
    expect(localStorage.getItem('teyrano_token')).toBe('access-new');
    expect(localStorage.getItem('teyrano_refresh_token')).toBeNull();
  });

  it('revokes the server session on logout and clears local credentials', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch((call) => call.url.endsWith('/auth/login')
      ? json({ access_token: 'access-live', refresh_token: 'refresh-live', token_type: 'bearer', expires_in: 1800 })
      : json({ message: 'Successfully logged out' }));

    await api.login('member@example.com', 'StrongPass123!');
    await expect(api.logout()).resolves.toBe(true);

    expect(calls).toHaveLength(2);
    expect(calls[1]?.url).toBe('/api/v1/auth/logout');
    expect(calls[1]?.method).toBe('POST');
    expect(calls[1]?.headers.Authorization).toBe('Bearer access-live');
    // Logout relies on the cookie; no token value in the body.
    expect(calls[1]?.body).toBeUndefined();
    expect(calls[1]?.credentials).toBe('include');
    expect(localStorage.getItem('teyrano_token')).toBeNull();
    expect(localStorage.getItem('nexus_token')).toBeNull();
  });

  it('still signs out locally when the server cannot confirm revocation', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch((call) => call.url.endsWith('/auth/login')
      ? json({ access_token: 'access-live', refresh_token: 'refresh-live', token_type: 'bearer', expires_in: 1800 })
      : json({ detail: 'temporarily unavailable' }, 503));
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    await api.login('member@example.com', 'StrongPass123!');
    await expect(api.logout()).resolves.toBe(false);

    expect(calls).toHaveLength(2);
    expect(localStorage.getItem('teyrano_token')).toBeNull();
    error.mockRestore();
  });
});

describe('public listing search', () => {
  it('serializes discovery filters and pagination for the server', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ results: [], total: 0, page: 3, page_size: 20, has_more: false }));

    await api.getListings({
      search: 'Dubai Creek', city: 'Dubai', bedrooms: 2,
      sort_by: 'newest', page: 3, page_size: 20,
    });

    const url = new URL(onlyCall(calls).url, ORIGIN);
    expect(url.pathname).toBe('/api/v1/listings/');
    expect(url.searchParams.get('search')).toBe('Dubai Creek');
    expect(url.searchParams.get('city')).toBe('Dubai');
    expect(url.searchParams.get('bedrooms')).toBe('2');
    expect(url.searchParams.get('sort_by')).toBe('newest');
    expect(url.searchParams.get('page')).toBe('3');
    expect(url.searchParams.get('page_size')).toBe('20');
  });
});

describe('privacy self-service (S21)', () => {
  it('posts the export request to the API with the session bearer token', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ id: 'job-1' }, 201));
    api.setToken('tok-123');

    await api.createExport();

    expect(calls).toHaveLength(1);
    const call = onlyCall(calls);
    expect(call.url).toBe('/api/v1/privacy/exports');
    expect(call.method).toBe('POST');
    expect(call.headers.Authorization).toBe('Bearer tok-123');
  });

  it('sends the deletion acknowledgement exactly as the member set it', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ id: 'req-1' }, 201));

    await api.requestDeletion('hunter2hunter2', true, 'closing my account');

    const body = JSON.parse(String(onlyCall(calls).body));
    expect(body).toEqual({
      password: 'hunter2hunter2',
      acknowledge: true,
      reason: 'closing my account',
    });
    expect(onlyCall(calls).url).toBe('/api/v1/privacy/deletion');
  });

  it('omits an empty reason instead of sending a blank string', async () => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ id: 'req-1' }, 201));

    await api.requestDeletion('hunter2hunter2', true, '');

    expect(JSON.parse(String(onlyCall(calls).body)).reason).toBeUndefined();
  });

  it('propagates the API error in demo mode - privacy calls are never mocked', async () => {
    // The whole point of leaving mockOnly off these methods: with fixtures on,
    // a broken erasure route would still render a success message.
    const { api, IS_MOCK } = await loadClient({ useMock: 'true' });
    expect(IS_MOCK).toBe(true);
    stubFetch(() => json({ detail: 'Account deletion is disabled in this deployment' }, 403));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await expect(api.requestDeletion('hunter2hunter2', true)).rejects.toThrow(
      'Account deletion is disabled in this deployment',
    );

    spy.mockRestore();
  });

  it('surfaces the server reason when a download has expired, and downloads nothing', async () => {
    const { api } = await loadClient();
    stubFetch(() => json({ detail: 'This export is past its retention window' }, 410));
    const createUrl = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL: createUrl });

    await expect(api.downloadExport('job-1', 'teyrano-account-export.json')).rejects.toThrow(
      'This export is past its retention window',
    );

    expect(createUrl).not.toHaveBeenCalled();
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('hands a live export to the browser and revokes the object URL', async () => {
    const { api } = await loadClient();
    api.setToken('tok-123');
    stubFetch(() => json({ rows: 1 }));
    const revoke = vi.fn();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:teyrano/export'),
      revokeObjectURL: revoke,
    });
    // jsdom has no download handling - a real click makes it raise
    // "Not implemented: navigation". The contract under test is that the file is
    // fetched and the object URL is released, not how the browser saves it.
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await api.downloadExport('job-1', 'teyrano-account-export-job-1.json');

    expect(revoke).toHaveBeenCalledWith('blob:teyrano/export');
    expect(HTMLAnchorElement.prototype.click).toHaveBeenCalled();
  });
});


describe('platform-admin agent license review API', () => {
  it('loads the dedicated private queue with the session bearer token', async () => {
    const { api } = await loadClient();
    const queue = [{
      agent_id: 'agent-1',
      display_name: 'Agent One',
      license_number: 'LIC-1',
      license_country: 'IN',
      license_state: null,
    }];
    const { calls } = stubFetch(() => json(queue));
    api.setToken('admin-session');

    await expect(api.getAgentLicenseReviewQueue()).resolves.toEqual(queue);

    expect(onlyCall(calls).url).toBe('/api/v1/agents/admin/license-verification-queue');
    expect(onlyCall(calls).method).toBe('GET');
    expect(onlyCall(calls).headers.Authorization).toBe('Bearer admin-session');
  });

  it.each(['approve', 'revoke'] as const)('submits an explicit %s decision and its evidence', async (decision) => {
    const { api } = await loadClient();
    const { calls } = stubFetch(() => json({ agent_id: 'agent-1', decision }));
    api.setToken('admin-session');

    await api.reviewAgentLicense('agent-1', {
      decision,
      evidence_reference: 'regulator-record-1',
      reason: 'Checked against the regulator record',
    });

    const call = onlyCall(calls);
    expect(call.url).toBe('/api/v1/agents/admin/profiles/agent-1/license-verification');
    expect(call.method).toBe('POST');
    expect(call.headers.Authorization).toBe('Bearer admin-session');
    expect(JSON.parse(String(call.body))).toEqual({
      decision,
      evidence_reference: 'regulator-record-1',
      reason: 'Checked against the regulator record',
    });
  });
});

describe('Square Yards financial schedule and price benchmark APIs', () => {
  it('posts payment schedule calculation request and parses milestones', async () => {
    const { api } = await loadClient();
    const fakeSchedule = {
      plan_type: 'standard_clp',
      plan_name: 'Standard Construction-Linked Plan (CLP)',
      currency: 'INR',
      total_base_price: 10000000,
      total_statutory_gst: 500000,
      total_milestone_payable: 10500000,
      milestones: [
        {
          milestone_index: 1,
          title: 'Earnest Booking',
          description: 'On booking application',
          percentage: 10.0,
          base_amount: 1000000,
          estimated_gst: 50000,
          total_due: 1050000,
          cumulative_percentage: 10.0,
          cumulative_total: 1050000,
          estimated_timeline_month: 1,
        },
      ],
      statutory_disclaimer: '5% GST applied · Estimate only',
      provenance: ['Government GST Notification No. 03/2019'],
    };
    const { calls } = stubFetch(() => json(fakeSchedule));

    const result = await api.getPaymentSchedule({
      total_price: 10000000,
      currency: 'INR',
      plan_type: 'standard_clp',
      country_code: 'IN',
    });

    const call = onlyCall(calls);
    expect(call.url).toBe('/api/v1/calculator/payment-schedule');
    expect(call.method).toBe('POST');
    expect(result.total_milestone_payable).toBe(10500000);
    expect(result.milestones).toHaveLength(1);
  });

  it('posts submarket registry price benchmark request and parses metrics', async () => {
    const { api } = await loadClient();
    const fakeBenchmark = {
      city: 'Dubai',
      submarket: 'Downtown Dubai',
      currency: 'AED',
      asking_price_total: 3000000,
      built_up_sqft: 1000,
      asking_price_per_sqft: 3000.0,
      submarket_registry_median_sqft: 2650.0,
      premium_vs_registry_pct: 13.2,
      valuation_status: 'premium',
      valuation_summary: 'Asking rate is 13.2% above submarket median',
      historical_trend_3yr: [
        { year: 2022, registry_rate_sqft: 2000, appreciation_yoy_pct: null },
        { year: 2025, registry_rate_sqft: 2650, appreciation_yoy_pct: 7.5 },
      ],
      provenance_note: 'Dubai Land Department (DLD) registered deed median',
    };
    const { calls } = stubFetch(() => json(fakeBenchmark));

    const result = await api.getPriceBenchmark({
      city: 'Dubai',
      submarket: 'Downtown Dubai',
      asking_price: 3000000,
      built_up_sqft: 1000,
      currency: 'AED',
    });

    const call = onlyCall(calls);
    expect(call.url).toBe('/api/v1/calculator/price-benchmark');
    expect(call.method).toBe('POST');
    expect(result.asking_price_per_sqft).toBe(3000.0);
    expect(result.valuation_status).toBe('premium');
    expect(result.provenance_note).toContain('Dubai Land Department');
  });

  it('fetches 15-year chain of title and encumbrance records', async () => {
    const { api } = await loadClient();
    const fakeChain = {
      property_id: 'prop-123',
      property_title: 'Sea Facing Apartment',
      city: 'Mumbai',
      search_period_years: 15,
      chain_continuity_verified: true,
      verdict: 'clear_and_marketable',
      verdict_headline: '15-Year Unbroken Chain of Title — Marketable',
      nodes: [
        {
          node_id: 'n1',
          sequence_order: 1,
          year: 2011,
          registration_date: '2011-03-24',
          deed_type: 'Agreement for Sale',
          grantor_anonymized: 'L**** Realty',
          grantee_anonymized: 'S. R****',
          document_reference: 'BOM-14/1924/2011',
          sub_registrar_office: 'Sub-Registrar Bandra',
          is_encumbered: false,
          verification_status: 'verified',
        },
      ],
      encumbrances: [
        {
          record_id: 'e1',
          financial_institution: 'HDFC Bank',
          charge_nature: 'Equitable Mortgage',
          registered_year: 2017,
          amount: 6200000,
          currency: 'INR',
          satisfaction_status: 'discharged_noc',
          noc_document_ref: 'HDFC/NOC/123',
        },
      ],
      statutory_clearance: {
        property_tax_status: 'Paid up to date',
        society_noc_status: 'CHS NOC on file',
        utility_dues_status: 'Zero dues',
        last_verified_date: '2025-11-12',
      },
      provenance_note: 'Verified against IGR records',
      is_sample: false,
    };
    const { calls } = stubFetch(() => json(fakeChain));

    const result = await api.getTitleChain('prop-123');
    const call = onlyCall(calls);

    expect(call.url).toBe('/api/v1/verifications/prop-123/title-chain');
    expect(call.method).toBe('GET');
    expect(result.chain_continuity_verified).toBe(true);
    expect(result.verdict).toBe('clear_and_marketable');
    expect(result.nodes).toHaveLength(1);
    expect(result.encumbrances[0]?.satisfaction_status).toBe('discharged_noc');
  });

  it('posts cross-border FX remittance plan request and parses savings scenario', async () => {
    const { api } = await loadClient();
    const fakeRemittance = {
      source_currency: 'AED',
      target_currency: 'INR',
      target_amount: 15000000,
      mid_market_rate: 22.6833,
      rate_direction_summary: '1 AED = 22.6833 INR',
      traditional_bank_scenario: {
        channel_name: 'Traditional Commercial Bank Wire',
        exchange_rate_applied: 22.0482,
        estimated_fx_margin_pct: 2.8,
        estimated_wire_fee_source_curr: 128.58,
        total_source_currency_required: 680461.32,
        effective_rate: 22.0439,
        estimated_hidden_markup_amount: 19183.32,
      },
      institutional_desk_scenario: {
        channel_name: 'Institutional Partner Desk',
        exchange_rate_applied: 22.5699,
        estimated_fx_margin_pct: 0.5,
        estimated_wire_fee_source_curr: 0.0,
        total_source_currency_required: 664599.44,
        effective_rate: 22.5699,
        estimated_hidden_markup_amount: 3321.44,
      },
      estimated_savings_source_curr: 15861.88,
      estimated_savings_target_curr: 359796.84,
      savings_percentage: 2.33,
      compliance_checklist: [
        {
          title: 'FEMA Inward Remittance',
          category: 'fema_rbi',
          requirement: 'Inward funds routed via banking channels',
          action_required: 'Obtain FIRC',
          statutory_reference: 'FEMA 1999',
        },
      ],
      statutory_disclaimer: 'Estimate — rates fluctuate',
      non_custodial_escrow_notice: 'Teyrano never holds customer funds',
    };
    const { calls } = stubFetch(() => json(fakeRemittance));

    const result = await api.getFxRemittancePlan({
      source_currency: 'AED',
      target_currency: 'INR',
      target_amount: 15000000,
      buyer_residency_country: 'AE',
      property_country: 'IN',
    });
    const call = onlyCall(calls);

    expect(call.url).toBe('/api/v1/calculator/fx-remittance-plan');
    expect(call.method).toBe('POST');
    expect(result.source_currency).toBe('AED');
    expect(result.target_currency).toBe('INR');
    expect(result.estimated_savings_source_curr).toBe(15861.88);
    expect(result.compliance_checklist).toHaveLength(1);
    expect(result.non_custodial_escrow_notice).toContain('Teyrano never holds customer funds');
  });

  it('fetches jurisdiction consular rules for remote PoA legalization (S43)', async () => {
    const { api } = await loadClient();
    const fakeRule = {
      country_code: 'AE',
      country_name: 'United Arab Emirates',
      consulate_name: 'Consulate General of India, Dubai',
      notary_requirement: 'Dubai Courts Notary Public',
      apostille_or_embassy: 'UAE MoFA + IVS Global',
      hague_apostille_eligible: false,
      adjudication_rule: 'Section 18 within 90 days',
      estimated_timeline_weeks: '2 to 3 weeks',
      statutory_authority_link_label: 'CGI Dubai Services',
    };
    const { calls } = stubFetch(() => json(fakeRule));

    const result = await api.getJurisdictionRule('AE');
    const call = onlyCall(calls);

    expect(call.url).toBe('/api/v1/attestation/rules/AE');
    expect(call.method).toBe('GET');
    expect(result.country_code).toBe('AE');
    expect(result.hague_apostille_eligible).toBe(false);
  });

  it('generates structured Special PoA deed with restrictive covenants (S43)', async () => {
    const { api } = await loadClient();
    const fakeDraft = {
      draft_id: 'POA-S43-1234',
      title: 'Special PoA - Godrej Woodsman',
      deed_text: 'SPECIAL POWER OF ATTORNEY FOR ACQUISITION OF REAL PROPERTY...',
      negative_covenants: [
        'Cannot sell, mortgage, pledge, or encumber the subject property to any party.',
      ],
      statutory_compliance_checklist: ['Print deed on standard A4 executive bond paper.'],
      provenance_note: 'Procedural Guide — Statutory execution requires stamping.',
    };
    const { calls } = stubFetch(() => json(fakeDraft));

    const result = await api.generatePoADraft({
      grantor: {
        full_name: 'Vikramaditya Singhania',
        passport_or_id_number: 'Z8941209',
        nationality: 'Indian',
        residence_address: 'Dubai Marina',
        email: 'grantor@example.com',
        phone_masked: '+971-50-***',
      },
      attorney: {
        full_name: 'Col. Ramesh Singhania',
        passport_or_id_number: 'Aadhaar 8192',
        nationality: 'Indian',
        residence_address: 'Mumbai',
        email: 'attorney@example.com',
        phone_masked: '+91-9820-***',
      },
      property_title: 'Godrej Woodsman',
      property_city: 'Bengaluru',
      property_legal_description: 'Flat 804',
      overseas_jurisdiction: 'AE',
      overseas_city: 'Dubai',
      target_registry_office: 'Sub-Registrar Hebbal',
    });
    const call = onlyCall(calls);

    expect(call.url).toBe('/api/v1/attestation/poa-draft');
    expect(call.method).toBe('POST');
    expect(result.draft_id).toBe('POA-S43-1234');
    expect(result.negative_covenants).toHaveLength(1);
  });
});
