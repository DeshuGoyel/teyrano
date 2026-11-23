"""tourism permit + mortgage refinancing desks (S69, S70)

Revision ID: 20261123_desks_s69_s70
Revises: 3648f1044b12
Create Date: 2026-11-23
"""
from alembic import op
import sqlalchemy as sa

revision = "20261123_desks_s69_s70"
down_revision = "20261123_poa_offplan_gains"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "tourism_permit_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "deal_room_id",
            sa.String(36),
            sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("permit_number", sa.String(100), nullable=True),
        sa.Column("operator_name", sa.String(200), nullable=True),
        sa.Column("qr_code_url", sa.String(500), nullable=True),
        sa.Column("expiry_date", sa.Date(), nullable=True),
        sa.Column("compliance_status", sa.String(30), nullable=False, server_default="not_started"),
        sa.Column("tourism_fee_amount", sa.Numeric(14, 2), nullable=True),
        sa.Column("tourism_fee_currency", sa.String(3), nullable=True),
        sa.Column("fee_source_citation", sa.String(500), nullable=True),
        sa.Column("notes", sa.String(1000), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint(
            "compliance_status IN ('not_started', 'applied', 'active', 'expired', 'revoked')",
            name="ck_tourism_permit_status",
        ),
    )
    op.create_index(
        "ix_tourism_permit_records_deal_room_id",
        "tourism_permit_records",
        ["deal_room_id"],
        unique=True,
    )
    op.create_index(
        "ix_tourism_permit_records_compliance_status",
        "tourism_permit_records",
        ["compliance_status"],
    )

    op.create_table(
        "mortgage_refinancing_records",
        sa.Column("id", sa.String(36), primary_key=True),
        sa.Column(
            "deal_room_id",
            sa.String(36),
            sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("currency", sa.String(3), nullable=False, server_default="USD"),
        sa.Column("existing_loan_balance", sa.Numeric(16, 2), nullable=True),
        sa.Column("current_property_valuation", sa.Numeric(16, 2), nullable=True),
        sa.Column("maximum_ltv_pct", sa.Numeric(5, 2), nullable=True),
        sa.Column("ltv_source_citation", sa.String(500), nullable=True),
        sa.Column("refinance_offer_bank", sa.String(200), nullable=True),
        sa.Column("tenor_years", sa.String(20), nullable=True),
        sa.Column("interest_rate_pct", sa.Numeric(5, 2), nullable=True),
        sa.Column("rate_source_citation", sa.String(500), nullable=True),
        sa.Column("refinance_status", sa.String(30), nullable=False, server_default="not_started"),
        sa.Column("notes", sa.String(1000), nullable=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("updated_at", sa.DateTime(), nullable=False),
        sa.CheckConstraint(
            "refinance_status IN ('not_started', 'exploring', 'offer_received', 'in_progress', 'completed', 'abandoned')",
            name="ck_mortgage_refi_status",
        ),
        sa.CheckConstraint(
            "maximum_ltv_pct IS NULL OR (maximum_ltv_pct >= 0 AND maximum_ltv_pct <= 100)",
            name="ck_mortgage_refi_ltv_range",
        ),
    )
    op.create_index(
        "ix_mortgage_refinancing_records_deal_room_id",
        "mortgage_refinancing_records",
        ["deal_room_id"],
        unique=True,
    )
    op.create_index(
        "ix_mortgage_refinancing_records_refinance_status",
        "mortgage_refinancing_records",
        ["refinance_status"],
    )


def downgrade() -> None:
    op.drop_table("mortgage_refinancing_records")
    op.drop_table("tourism_permit_records")
