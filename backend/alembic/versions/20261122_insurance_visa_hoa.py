"""Comprehensive Cross-Border Home Insurance, Golden Visa Qualification, and HOA Maintenance Accounts (S63, S64, S65).

Revision ID: 20261122_insurance_visa_hoa
Revises: 20261122_mortgage_snagging_tax
Create Date: 2026-11-22
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261122_insurance_visa_hoa"
down_revision: Union[str, Sequence[str], None] = "20261122_mortgage_snagging_tax"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. property_insurance_policies (S63)
    if not _has_table(bind, "property_insurance_policies"):
        op.create_table(
            "property_insurance_policies",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("property_id", sa.String(length=64), nullable=False),
            sa.Column("policy_type", sa.String(length=48), nullable=False, server_default="comprehensive_package"),
            sa.Column("underwriter_name", sa.String(length=128), nullable=False, server_default="First American Title / AXA Gulf Partner"),
            sa.Column("policy_number", sa.String(length=64), nullable=False, server_default=""),
            sa.Column("coverage_amount_usd", sa.Float(), nullable=False, server_default="500000.0"),
            sa.Column("deductible_amount_usd", sa.Float(), nullable=False, server_default="1500.0"),
            sa.Column("annual_premium_usd", sa.Float(), nullable=False, server_default="850.0"),
            sa.Column("title_defect_indemnity_active", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("natural_hazard_coverage", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("landlord_liability_active", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("status", sa.String(length=32), nullable=False, server_default="quote_requested"),
            sa.Column("binder_document_url", sa.String(length=255), nullable=False, server_default=""),
            sa.Column("effective_date", sa.String(length=32), nullable=True),
            sa.Column("expiry_date", sa.String(length=32), nullable=True),
            sa.Column("notes", sa.String(length=255), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_property_insurance_policies_deal_room_id",
            "property_insurance_policies",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_property_insurance_policies_property_id",
            "property_insurance_policies",
            ["property_id"],
        )

    # 2. golden_visa_qualifications (S64)
    if not _has_table(bind, "golden_visa_qualifications"):
        op.create_table(
            "golden_visa_qualifications",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("property_id", sa.String(length=64), nullable=False),
            sa.Column(
                "buyer_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("jurisdiction", sa.String(length=32), nullable=False, server_default="uae_golden_visa"),
            sa.Column("qualifying_threshold_usd", sa.Float(), nullable=False, server_default="545000.0"),
            sa.Column("property_equity_value_usd", sa.Float(), nullable=False, server_default="600000.0"),
            sa.Column("mortgage_encumbrance_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("unencumbered_equity_ratio", sa.Float(), nullable=False, server_default="100.0"),
            sa.Column("fema_compliance_status", sa.String(length=32), nullable=False, server_default="compliant"),
            sa.Column("qualification_status", sa.String(length=32), nullable=False, server_default="eligible"),
            sa.Column("family_dependents_included", sa.Integer(), nullable=False, server_default="2"),
            sa.Column("authority_reference_number", sa.String(length=64), nullable=False, server_default=""),
            sa.Column("notes", sa.String(length=255), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_golden_visa_qualifications_deal_room_id",
            "golden_visa_qualifications",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_golden_visa_qualifications_buyer_id",
            "golden_visa_qualifications",
            ["buyer_id"],
        )

    # 3. hoa_maintenance_accounts (S65)
    if not _has_table(bind, "hoa_maintenance_accounts"):
        op.create_table(
            "hoa_maintenance_accounts",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("property_id", sa.String(length=64), nullable=False),
            sa.Column("community_name", sa.String(length=128), nullable=False, server_default="Downtown Dubai Community / RERA Mollak"),
            sa.Column("management_company", sa.String(length=128), nullable=False, server_default="Emaar Community Management / Approved OA"),
            sa.Column("regulatory_authority", sa.String(length=48), nullable=False, server_default="mollak_rera"),
            sa.Column("annual_service_charge_sqft", sa.Float(), nullable=False, server_default="18.5"),
            sa.Column("total_area_sqft", sa.Float(), nullable=False, server_default="1250.0"),
            sa.Column("currency", sa.String(length=8), nullable=False, server_default="AED"),
            sa.Column("general_fund_amount", sa.Float(), nullable=False, server_default="18500.0"),
            sa.Column("sinking_reserve_fund_amount", sa.Float(), nullable=False, server_default="4625.0"),
            sa.Column("total_annual_charge", sa.Float(), nullable=False, server_default="23125.0"),
            sa.Column("payment_frequency", sa.String(length=24), nullable=False, server_default="quarterly"),
            sa.Column("last_cleared_invoice_date", sa.String(length=32), nullable=True),
            sa.Column("next_due_date", sa.String(length=32), nullable=True),
            sa.Column("clearance_status", sa.String(length=32), nullable=False, server_default="no_dues_cleared"),
            sa.Column("escrow_autopay_authorized", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("notes", sa.String(length=255), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_hoa_maintenance_accounts_deal_room_id",
            "hoa_maintenance_accounts",
            ["deal_room_id"],
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "hoa_maintenance_accounts"):
        op.drop_table("hoa_maintenance_accounts")
    if _has_table(bind, "golden_visa_qualifications"):
        op.drop_table("golden_visa_qualifications")
    if _has_table(bind, "property_insurance_policies"):
        op.drop_table("property_insurance_policies")
