from fastapi import APIRouter
from app.core.config import settings
from app.api.v1 import publication_review, listing_requests, owner_intake, notifications
from app.api.v1 import (
    auth,
    google_auth,
    workspaces,
    documents,
    youtube,
    chat,
    memory,
    tasks,
    reports,
    webhooks,
    admin,
    privacy,
    # Property OS Routers
    properties,
    property_photos,
    listings,
    crm,
    deals,
    agent_profiles,
    ai_agent,
    search_engine,
    payments,
    verifications,
    wallet,
    fx_rates,
    imports,
    markets,
    saved_homes,
    calculator,
    property_briefs,
    payment_plans,
    registry,
    viewings,
    moderation,
    attestation,
    closing_signatures,
    possession_handover,
    asset_management,
    repatriation,
    succession,
    passport,
    admin_tax_rules,
    tourism_permit,
    mortgage_refinancing,
    dtaa,
    escrow_split,
    poa_video_kyc,
    utility_billing,
    title_anomaly,
    currency_hedging,
    tenancy_registration,
    mortgage_preapproval,
    handover_snagging,
    municipal_tax,
    property_insurance,
    golden_visa,
    hoa_maintenance,
    cross_border_poa,
    offplan_construction,
    seller_repatriation,
    ml_avm,
    ml_yield,
    ml_gentrification,
    succession_will,
    tenancy_lease,
    tax_residency,
    resale_noc,
    poa_revocation,
    ownership_partition,
    refinance_repatriation,
    project_liquidation,
    commercial_vat,
    leasehold_conversion,
    golden_visa_clearance,
    remote_poa,
    fractional_trust,
    defect_warranty,
    rental_tax_remittance,
    dual_citizen_probate,
    delayed_handover_compensation,
    family_office_governance,
    title_insurance_indemnity,
    distressed_liquidation_auction,
    escrow_fx_spot_fixing,
)

api_router = APIRouter()
api_router.include_router(publication_review.router)
api_router.include_router(listing_requests.router)
api_router.include_router(owner_intake.router)
api_router.include_router(notifications.router)

# R1 refocus: these imports stay unconditional (services and tests import them the
# same way), but ROUTE REGISTRATION is gated. With a module off, its URLs fall to
# main.py's catch-all and answer the structured 404; /docs never lists them.
_LAB_ROUTERS = {
    "youtube": [youtube.router],
    "knowledge": [documents.router, chat.router],
    "memory": [memory.router],
    "tasks": [tasks.router],
    "reports": [reports.router],
    "automations": [webhooks.router],
}
_enabled_labs = set(settings.LABS_MODULES)

# Register core Teyrano sub-routers
api_router.include_router(auth.router)
api_router.include_router(google_auth.router)
api_router.include_router(workspaces.router)
api_router.include_router(admin.router)
# Privacy self-service: data export + account deletion (S21)
api_router.include_router(privacy.router)

# Register Property OS Real Estate Operating System sub-routers
api_router.include_router(properties.router)
api_router.include_router(property_photos.router)
api_router.include_router(listings.router)
api_router.include_router(crm.router)
api_router.include_router(deals.router)
api_router.include_router(agent_profiles.router)
api_router.include_router(ai_agent.router)
api_router.include_router(search_engine.router)
api_router.include_router(payments.router)
api_router.include_router(verifications.router)
api_router.include_router(wallet.router)
api_router.include_router(fx_rates.router)
# Consent-only listing intake: the owner pushes a file, we record where it came from (S25)
api_router.include_router(imports.router)
# Public market map: aggregate ACTIVE inventory per market at a curated city center (S04)
api_router.include_router(markets.router)
# Buyer saved listings / wishlist (S07)
api_router.include_router(saved_homes.router)
# Buyer Calculators (Rent-vs-Buy)
api_router.include_router(calculator.router)
# Property Briefs & Shared Assumptions
api_router.include_router(property_briefs.router)
api_router.include_router(payment_plans.router)
# Registry price observations: what a registry actually showed, never an estimate
api_router.include_router(registry.router)
# Human-gated Viewing Requests
api_router.include_router(viewings.router)
# Listing Trust & Moderation Queue
api_router.include_router(moderation.router)
# Remote Special PoA & Embassy Attestation Tracker (S43)
api_router.include_router(attestation.router)
# Digital Closing Signatures, Statutory e-Stamp & Remote Notary (S45)
api_router.include_router(closing_signatures.router)
# Post-Closing Possession Handover & Utility Transition Desk (S46)
api_router.include_router(possession_handover.router)
# Post-Closing Rental Yield & NRI Asset Management Desk (S47)
api_router.include_router(asset_management.router)
# Capital Gains Tax & Repatriation Desk (S48)
api_router.include_router(repatriation.router)
# Cross-Border Estate Succession & Will Registration Desk (S49)
api_router.include_router(succession.router)
# Cross-Border Digital Property Passport & Master Transaction Dossier (S50)
api_router.include_router(passport.router)
# Tax Treaty (DTAA) & Foreign Tax Credit Optimizer (S51)
api_router.include_router(dtaa.router)
# Escrow Milestone Split & Partner Disbursals (S54)
api_router.include_router(escrow_split.router)
# Automated Digital PoA Video KYC (S55)
api_router.include_router(poa_video_kyc.router)
# Post-Possession NRI Utility & Municipality Tax Auto-Debit Desk (S56)
api_router.include_router(utility_billing.router)
# AI-Assisted Sourced Title Encumbrance Anomaly Detector & OCR Clause Scanner (S57)
api_router.include_router(title_anomaly.router)
# Cross-Border Currency Hedging & Forward Rate Lock Advisory Desk (S58)
api_router.include_router(currency_hedging.router)
# Digital Tenant Onboarding & Municipal Tenancy Registration (S59)
api_router.include_router(tenancy_registration.router)
# Cross-Border Mortgage Eligibility & Bank Underwriting Pre-Approval Desk (S60)
api_router.include_router(mortgage_preapproval.router)
# Handover Snagging Audit & Builder Defect Liability Manager (S61)
api_router.include_router(handover_snagging.router)
# Municipal Property Tax & Form 15CA/CB Filing Dossier (S62)
api_router.include_router(municipal_tax.router)
# Property & Title Insurance Protection Desk (S63)
api_router.include_router(property_insurance.router)
# Golden Visa & Real Estate Residency Qualification Desk (S64)
api_router.include_router(golden_visa.router)
# Multi-Currency HOA Maintenance & Community Sinking Fund Desk (S65)
api_router.include_router(hoa_maintenance.router)
# Cross-Border Power of Attorney (PoA) & Embassy Attestation Desk (S66)
api_router.include_router(cross_border_poa.router)
# Expat Off-Plan Milestone Construction Tracker & Oqood / Escrow Inspection Desk (S67)
api_router.include_router(offplan_construction.router)
# Cross-Border Seller Capital Gains & Repatriation Clearance Desk (S68)
api_router.include_router(seller_repatriation.router)
# Real-Time Automated Valuation Model (AVM) & Isolation Forest Registry Anomaly API
api_router.include_router(ml_avm.router)
# Cross-Border Inheritance & Succession Will Desk (S72)
api_router.include_router(succession_will.router)
# Tenant Management & Smart Rent Ledger Desk (S73)
api_router.include_router(tenancy_lease.router)
# Cross-Border Dual Tax Residency Certificate (TRC) & DTAA Relief Desk (S74)
api_router.include_router(tax_residency.router)
# Secondary Market Property Resale NOC & Clearance Desk (S71)
api_router.include_router(resale_noc.router)
# Overseas Power of Attorney Revocation & Registry Cancellation Desk (S75)
api_router.include_router(poa_revocation.router)
# Cross-Border Joint Ownership Partition & Separation Desk (S76)
api_router.include_router(ownership_partition.router)
# NRI Refinance Repatriation Clearance Desk (S77)
api_router.include_router(refinance_repatriation.router)
# Off-Plan Project Cancellation Liquidation Desk (S78)
api_router.include_router(project_liquidation.router)
# Commercial Property VAT & Reverse Charge Desk (S79)
api_router.include_router(commercial_vat.router)
# Leasehold-to-Freehold Enfranchisement Desk (S80)
api_router.include_router(leasehold_conversion.router)
# Golden Visa Real Estate Investment Desk (S81)
api_router.include_router(golden_visa_clearance.router)
# Cross-Border Remote PoA & Apostille Desk (S82)
api_router.include_router(remote_poa.router)
# Cross-Border Rental Yield & Capital Appreciation ML Engine
api_router.include_router(ml_yield.router)
# Cross-Border Neighborhood Gentrification & Rental Growth Forecasting ML Engine (S92)
api_router.include_router(ml_gentrification.router)
# Cross-Border Fractional Ownership & Co-Investment Trust Desk (S83)
api_router.include_router(fractional_trust.router)
# Construction Defect Latent Warranty & Contractor Retention Escrow Desk (S84)
api_router.include_router(defect_warranty.router)
# Non-Resident Direct Rental Income Remittance & Withholding Tax Clearance Desk (S85)
api_router.include_router(rental_tax_remittance.router)
# Dual-Citizen Estate Stamp Duty & Cross-Border Succession Probate Fast-Track Desk (S86)
api_router.include_router(dual_citizen_probate.router)
# Off-Plan Developer Delayed Handover Statutory Compensation & Liquidated Damages Escrow Desk (S87)
api_router.include_router(delayed_handover_compensation.router)
# High-Net-Worth Cross-Border Family Office Real Estate Holding Trust Governance Desk (S88)
api_router.include_router(family_office_governance.router)
# Cross-Border Real Estate Title Insurance Defect Indemnity & Underwriting Desk (S89)
api_router.include_router(title_insurance_indemnity.router)
# Expat Distressed Property Fire-Sale Auction & Sub-Registrar NOC Expedited Liquidation Desk (S90)
api_router.include_router(distressed_liquidation_auction.router)
# High-Value International Escrow FX Multi-Currency Spot Fixing & Hedging Desk (S91)
api_router.include_router(escrow_fx_spot_fixing.router)

# Versioned jurisdiction tax rules — admin editor (S06)
api_router.include_router(admin_tax_rules.router)

# Holiday Home & Short-Term Tourism Permit Desk (S69)
api_router.include_router(tourism_permit.router)
# Cross-Border Mortgage Refinancing & Equity Release Desk (S70)
api_router.include_router(mortgage_refinancing.router)

# Labs routers last, in name order, so the enabled surface is deterministic.
for _module in sorted(_LAB_ROUTERS):
    if _module in _enabled_labs:
        for _lab_router in _LAB_ROUTERS[_module]:
            api_router.include_router(_lab_router)
