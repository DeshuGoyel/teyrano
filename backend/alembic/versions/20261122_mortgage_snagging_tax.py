"""Cross-border mortgage eligibility, handover snagging audit, and municipal tax filing records (S60, S61, S62).

Revision ID: 20261122_mortgage_snagging_tax
Revises: 20261122_title_hedging_tenancy
Create Date: 2026-11-22
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261122_mortgage_snagging_tax"
down_revision: Union[str, Sequence[str], None] = "20261122_title_hedging_tenancy"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. mortgage_pre_approvals (S60)
    if not _has_table(bind, "mortgage_pre_approvals"):
        op.create_table(
            "mortgage_pre_approvals",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "buyer_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("jurisdiction", sa.String(length=10), nullable=False, server_default="in"),
            sa.Column("employment_type", sa.String(length=32), nullable=False, server_default="expat_nri"),
            sa.Column("annual_income_usd", sa.Float(), nullable=False, server_default="120000.0"),
            sa.Column("existing_emi_usd", sa.Float(), nullable=False, server_default="1500.0"),
            sa.Column("property_value_usd", sa.Float(), nullable=False, server_default="500000.0"),
            sa.Column("requested_loan_amount_usd", sa.Float(), nullable=False, server_default="350000.0"),
            sa.Column("max_eligible_loan_amount_usd", sa.Float(), nullable=False, server_default="375000.0"),
            sa.Column("indicative_ltv_pct", sa.Float(), nullable=False, server_default="70.0"),
            sa.Column("foir_pct", sa.Float(), nullable=False, server_default="42.5"),
            sa.Column("indicative_interest_rate_pct", sa.Float(), nullable=False, server_default="8.45"),
            sa.Column("eligible_tenor_months", sa.Integer(), nullable=False, server_default="240"),
            sa.Column("pre_approval_status", sa.String(length=32), nullable=False, server_default="indicative_eligible"),
            sa.Column("partner_bank_name", sa.String(length=128), nullable=False, server_default="Emirates NBD / ICICI NRI Home Finance"),
            sa.Column("dossier_reference", sa.String(length=64), nullable=False, server_default=""),
            sa.Column("notes", sa.String(length=255), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_mortgage_pre_approvals_deal_room_id",
            "mortgage_pre_approvals",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_mortgage_pre_approvals_buyer_id",
            "mortgage_pre_approvals",
            ["buyer_id"],
        )

    # 2. handover_snagging_reports (S61)
    if not _has_table(bind, "handover_snagging_reports"):
        op.create_table(
            "handover_snagging_reports",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("property_id", sa.String(length=64), nullable=False),
            sa.Column("inspector_role", sa.String(length=48), nullable=False, server_default="rics_certified_partner"),
            sa.Column("snags_total_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("snags_resolved_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("critical_snags_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("major_snags_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("minor_snags_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("snags_data", sa.JSON(), nullable=False),
            sa.Column("inspection_date", sa.String(length=32), nullable=True),
            sa.Column("rectification_deadline", sa.String(length=32), nullable=True),
            sa.Column("rera_defect_liability_active", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("status", sa.String(length=32), nullable=False, server_default="pending_inspection"),
            sa.Column("contractor_signoff", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("buyer_signoff", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_handover_snagging_reports_deal_room_id",
            "handover_snagging_reports",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_handover_snagging_reports_property_id",
            "handover_snagging_reports",
            ["property_id"],
        )

    # 3. municipal_tax_filings (S62)
    if not _has_table(bind, "municipal_tax_filings"):
        op.create_table(
            "municipal_tax_filings",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("property_id", sa.String(length=64), nullable=False),
            sa.Column("tax_authority", sa.String(length=64), nullable=False, server_default="bbmp_property_tax"),
            sa.Column("assessment_year", sa.String(length=32), nullable=False, server_default="2026-2027"),
            sa.Column("annual_tax_due", sa.Float(), nullable=False, server_default="450.0"),
            sa.Column("currency", sa.String(length=10), nullable=False, server_default="USD"),
            sa.Column("challan_reference_no", sa.String(length=64), nullable=False, server_default=""),
            sa.Column("payment_status", sa.String(length=32), nullable=False, server_default="pending"),
            sa.Column("ca_form_15cb_required", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("ca_form_15cb_status", sa.String(length=32), nullable=False, server_default="not_started"),
            sa.Column("ca_membership_no", sa.String(length=64), nullable=False, server_default=""),
            sa.Column("dossier_url", sa.String(length=255), nullable=False, server_default=""),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_municipal_tax_filings_deal_room_id",
            "municipal_tax_filings",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_municipal_tax_filings_property_id",
            "municipal_tax_filings",
            ["property_id"],
        )


def downgrade() -> None:
    op.drop_table("municipal_tax_filings")
    op.drop_table("handover_snagging_reports")
    op.drop_table("mortgage_pre_approvals")
