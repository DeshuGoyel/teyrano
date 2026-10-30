-- ============================================================================
-- !! LEGACY / NOT THE DEPLOYED SCHEMA — DO NOT APPLY IN PRODUCTION !!
--
-- This is an early parallel design and does NOT match the live Alembic schema
-- (real tables are created by alembic 001..007: users(email/password_hash/
-- is_admin), memberships, listings, offers, escrow_holds, leads, chunks, ...).
-- Loading these CREATE TABLEs would build conflicting tables, and the RLS
-- policies below require the app to run `SET LOCAL app.current_workspace_id`
-- on every connection — which the Python app never does, so enabling them
-- would make queries return 0 rows and break the app. Kept for reference only.
-- See docs/DEPLOYMENT.md → "About schema_postgres_rls.sql".
-- ============================================================================

-- ============================================================================
-- AURELIA / TEYRANO PROPERTY OS — POSTGRESQL + PGVECTOR + ROW LEVEL SECURITY (RLS)
-- Production Multi-Tenant Schema & Cryptographic Evidence Vault
-- ============================================================================

-- Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean Namespace Setup
SET client_encoding = 'UTF8';
SET timezone = 'UTC';

-- ============================================================================
-- 1. Core Identity & Multi-Role Authentication
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'buyer', -- buyer, seller, agent, builder, lawyer, banker, admin
    nationality VARCHAR(10) DEFAULT 'IN',     -- IN, AE, GB, US, SG
    phone VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    is_verified BOOLEAN DEFAULT FALSE,
    kyc_status VARCHAR(50) DEFAULT 'unverified', -- unverified, pending, verified, rejected
    kyc_document_type VARCHAR(50),               -- digilocker_aadhaar, uae_pass, passport
    kyc_document_hash VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workspaces (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    owner_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tier VARCHAR(50) DEFAULT 'founding50', -- founding50, pro, enterprise
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workspace_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL DEFAULT 'member', -- owner, admin, agent, viewer
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(workspace_id, user_id)
);

-- ============================================================================
-- 2. Property Passport & Master Properties
-- ============================================================================
CREATE TABLE IF NOT EXISTS properties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    description TEXT,
    property_type VARCHAR(50) NOT NULL, -- apartment, villa, penthouse, commercial_office, land
    status VARCHAR(50) DEFAULT 'active', -- draft, active, under_offer, sold, archived
    price NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR', -- INR, AED, USD, GBP, EUR
    bedrooms INT DEFAULT 2,
    bathrooms INT DEFAULT 2,
    built_up_area_sqft NUMERIC(10, 2) NOT NULL,
    carpet_area_sqft NUMERIC(10, 2),
    address VARCHAR(255) NOT NULL,
    locality VARCHAR(100) NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100),
    country VARCHAR(10) NOT NULL DEFAULT 'IN',
    latitude NUMERIC(10, 7),
    longitude NUMERIC(10, 7),
    rera_number VARCHAR(100),
    dld_permit_number VARCHAR(100),
    is_foreign_eligible BOOLEAN DEFAULT TRUE,
    images JSONB DEFAULT '[]'::jsonb,
    virtual_tour_url VARCHAR(500),
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 3. The 7-Badge Evidence Vault & Paralegal Verification Ledger
-- ============================================================================
CREATE TABLE IF NOT EXISTS property_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    
    -- 7 Verification Gates
    check_1_title_deed BOOLEAN DEFAULT FALSE,
    check_1_source VARCHAR(100) DEFAULT 'Sub-Registrar Index-II / IGR',
    check_1_doc_url VARCHAR(500),
    check_1_verified_at TIMESTAMPTZ,
    
    check_2_rera_dld_sanction BOOLEAN DEFAULT FALSE,
    check_2_source VARCHAR(100) DEFAULT 'State RERA / Dubai Land Department',
    check_2_doc_url VARCHAR(500),
    check_2_verified_at TIMESTAMPTZ,
    
    check_3_non_encumbrance BOOLEAN DEFAULT FALSE,
    check_3_source VARCHAR(100) DEFAULT '30-Year Encumbrance Certificate (CERSAI)',
    check_3_doc_url VARCHAR(500),
    check_3_verified_at TIMESTAMPTZ,
    
    check_4_municipal_tax_clear BOOLEAN DEFAULT FALSE,
    check_4_source VARCHAR(100) DEFAULT 'MCGM / BBMP / Dubai Municipality Tax Ledger',
    check_4_doc_url VARCHAR(500),
    check_4_verified_at TIMESTAMPTZ,
    
    check_5_physical_survey BOOLEAN DEFAULT FALSE,
    check_5_source VARCHAR(100) DEFAULT 'Teyrano Accredited Engineer Inspection',
    check_5_doc_url VARCHAR(500),
    check_5_verified_at TIMESTAMPTZ,
    
    check_6_owner_kyc BOOLEAN DEFAULT FALSE,
    check_6_source VARCHAR(100) DEFAULT 'DigiLocker / UAE Pass Cryptographic e-KYC',
    check_6_doc_url VARCHAR(500),
    check_6_verified_at TIMESTAMPTZ,
    
    check_7_escrow_eligible BOOLEAN DEFAULT FALSE,
    check_7_source VARCHAR(100) DEFAULT 'Licensed Trustee / Banking Partner Escrow Desk',
    check_7_doc_url VARCHAR(500),
    check_7_verified_at TIMESTAMPTZ,
    
    overall_score INT DEFAULT 0, -- 0 to 7 badges passed
    auditor_notes TEXT,
    audited_by UUID REFERENCES users(id),
    verification_hash VARCHAR(64), -- SHA-256 seal of verified state
    qr_verification_code VARCHAR(255),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 4. Deals, Offers & Stage-Gated Smart Escrow Accounts
-- ============================================================================
CREATE TABLE IF NOT EXISTS deals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    buyer_id UUID REFERENCES users(id),
    agent_id UUID REFERENCES users(id),
    seller_id UUID REFERENCES users(id),
    
    stage INT DEFAULT 1, -- 1: Find, 2: Visit, 3: Offer, 4: Checks, 5: Closing, 6: Move in
    status VARCHAR(50) DEFAULT 'active', -- active, under_escrow, completed, cancelled, refunded
    agreed_price NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    
    deposit_amount NUMERIC(15, 2) DEFAULT 0,
    deposit_status VARCHAR(50) DEFAULT 'pending', -- pending, locked_in_escrow, released, refunded
    deposit_transaction_ref VARCHAR(100),
    
    co_broke_split_pct NUMERIC(5, 2) DEFAULT 50.00,
    partner_agent_name VARCHAR(255),
    partner_agent_agency VARCHAR(255),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS escrow_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    escrow_partner VARCHAR(100) NOT NULL DEFAULT 'Licensed Bank Escrow (ICICI/Emirates NBD)',
    amount NUMERIC(15, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status VARCHAR(50) NOT NULL DEFAULT 'initiated', -- initiated, locked, condition_satisfied, released, disputed, refunded
    source_payment_gateway VARCHAR(50), -- razorpay, stripe, bank_wire
    gateway_order_id VARCHAR(100),
    gateway_payment_id VARCHAR(100),
    release_condition_check1_passed BOOLEAN DEFAULT FALSE,
    release_condition_check2_passed BOOLEAN DEFAULT FALSE,
    release_condition_both_parties_signed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    released_at TIMESTAMPTZ
);

-- ============================================================================
-- 5. Broker CRM: Leads, Visits & Automated Telemetry
-- ============================================================================
CREATE TABLE IF NOT EXISTS crm_leads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    agent_id UUID REFERENCES users(id),
    name VARCHAR(255) NOT NULL,
    phone VARCHAR(50) NOT NULL,
    email VARCHAR(255),
    budget NUMERIC(15, 2),
    currency VARCHAR(10) DEFAULT 'INR',
    target_city VARCHAR(100) DEFAULT 'Mumbai',
    lead_score INT DEFAULT 50, -- 0 to 100 AI qualification score
    status INT DEFAULT 0,      -- 0: New, 1: Contacted, 2: Visit Scheduled, 3: Offer, 4: Closed
    last_contact_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS property_visits (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    buyer_id UUID REFERENCES users(id),
    agent_id UUID REFERENCES users(id),
    scheduled_date DATE NOT NULL,
    scheduled_time VARCHAR(20) NOT NULL,
    mode VARCHAR(20) DEFAULT 'video', -- in_person, video
    status VARCHAR(50) DEFAULT 'requested', -- requested, confirmed, completed, cancelled
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 6. Vector Document Ingestion & RAG Knowledge Search
-- ============================================================================
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    property_id UUID REFERENCES properties(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL, -- pdf, docx, txt, registry_certificate
    storage_path VARCHAR(500) NOT NULL,
    sha256_hash VARCHAR(64) NOT NULL,
    status VARCHAR(50) DEFAULT 'processed',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS document_chunks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    document_id UUID NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    chunk_index INT NOT NULL,
    content TEXT NOT NULL,
    embedding VECTOR(1536), -- Compatible with OpenAI text-embedding-3-small and pgvector
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 7. High-Performance Indices
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_properties_workspace ON properties(workspace_id);
CREATE INDEX IF NOT EXISTS idx_properties_city_price ON properties(city, price);
CREATE INDEX IF NOT EXISTS idx_deals_stage ON deals(stage, status);
CREATE INDEX IF NOT EXISTS idx_crm_leads_score ON crm_leads(workspace_id, lead_score DESC);
CREATE INDEX IF NOT EXISTS idx_chunks_doc_id ON document_chunks(document_id);

-- Vector Similarity Search HNSW Index
CREATE INDEX IF NOT EXISTS idx_chunks_embedding_hnsw 
ON document_chunks 
USING hnsw (embedding vector_cosine_ops)
WITH (m = 16, ef_construction = 64);

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
-- Enable RLS on all sensitive multi-tenant tables
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspace_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE escrow_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE crm_leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE property_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_chunks ENABLE ROW LEVEL SECURITY;

-- Dynamic Tenant Context Helper Function:
-- The application sets session context via: SET LOCAL app.current_workspace_id = '...';
CREATE OR REPLACE FUNCTION current_app_workspace() RETURNS UUID AS $$
BEGIN
    RETURN NULLIF(current_setting('app.current_workspace_id', true), '')::UUID;
END;
$$ LANGUAGE plpgsql STABLE;

-- RLS Policy: Properties Isolation
CREATE POLICY properties_tenant_isolation ON properties
    FOR ALL
    USING (
        workspace_id = current_app_workspace() 
        OR status = 'active' -- Public read of active listings
    );

-- RLS Policy: CRM Leads Strict Tenant Isolation
CREATE POLICY crm_leads_tenant_isolation ON crm_leads
    FOR ALL
    USING (workspace_id = current_app_workspace())
    WITH CHECK (workspace_id = current_app_workspace());

-- RLS Policy: Deals & Escrow Strict Tenant Isolation
CREATE POLICY deals_tenant_isolation ON deals
    FOR ALL
    USING (workspace_id = current_app_workspace())
    WITH CHECK (workspace_id = current_app_workspace());

CREATE POLICY escrow_tenant_isolation ON escrow_transactions
    FOR ALL
    USING (workspace_id = current_app_workspace())
    WITH CHECK (workspace_id = current_app_workspace());

-- RLS Policy: Verification Ledger Isolation
CREATE POLICY verification_tenant_isolation ON property_verifications
    FOR ALL
    USING (workspace_id = current_app_workspace() OR overall_score >= 1);

-- RLS Policy: Document Chunks Isolation
CREATE POLICY document_chunks_tenant_isolation ON document_chunks
    FOR ALL
    USING (workspace_id = current_app_workspace());

-- ============================================================================
-- End of PostgreSQL Schema
-- ============================================================================
