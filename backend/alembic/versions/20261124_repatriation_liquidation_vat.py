"""Refinance Repatriation Clearance, Project Liquidation, and Commercial VAT Desks (S77, S78, S79).

Revision ID: 20261124_repatriation_liquidation_vat
Revises: 20261123_noc_revocation_partition
Create Date: 2026-11-24
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261124_repatriation_liquidation_vat"
down_revision: Union[str, Sequence[str], None] = "20261123_noc_revocation_partition"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. refinance_repatriation_records (S77)
    if not _has_table(bind, "refinance_repatriation_records"):
        op.create_table(
            "refinance_repatriation_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column(
                "applicant_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("remittance_type", sa.String(length=50), nullable=False, server_default="outward_repatriation"),
            sa.Column("source_country", sa.String(length=10), nullable=False, server_default="AE"),
            sa.Column("destination_country", sa.String(length=10), nullable=False, server_default="IN"),
            sa.Column("repatriation_amount_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("authorized_dealer_bank", sa.String(length=100), nullable=False),
            sa.Column("rbi_lrs_clearance_ref", sa.String(length=100), nullable=True),
            sa.Column("fema_15cb_cert_number", sa.String(length=100), nullable=True),
            sa.Column("central_bank_approval_number", sa.String(length=100), nullable=True),
            sa.Column("tax_withholding_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("funds_credited", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="application_draft"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT an authorized dealer foreign exchange bank, chartered accountant, or central bank depository. Cross-border capital repatriations, RBI LRS / FEMA 15CA/15CB filings, and UAE Central Bank outward remittance clearances are handled directly through authorized dealer category banks. Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 2. project_liquidation_records (S78)
    if not _has_table(bind, "project_liquidation_records"):
        op.create_table(
            "project_liquidation_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column(
                "investor_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("project_name", sa.String(length=150), nullable=False),
            sa.Column("developer_name", sa.String(length=100), nullable=False),
            sa.Column("rera_project_number", sa.String(length=50), nullable=False),
            sa.Column("cancellation_order_ref", sa.String(length=100), nullable=True),
            sa.Column(
                "liquidation_committee",
                sa.String(length=150),
                nullable=False,
                server_default="Dubai Special Judicial Committee for Cancelled Projects",
            ),
            sa.Column("court_appointed_liquidator", sa.String(length=150), nullable=True),
            sa.Column("total_invested_amount_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("approved_claim_amount_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("liquidation_dividend_pct", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("claim_registration_number", sa.String(length=100), nullable=True),
            sa.Column("payout_status", sa.String(length=50), nullable=False, server_default="claim_lodged"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT a judicial liquidation committee, bankruptcy court, or insolvency practitioner. Project cancellation orders, creditor claim adjudications, and liquidation fund dividends are governed exclusively by competent Real Estate Courts and statutory Special Judicial Committees. Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 3. commercial_vat_records (S79)
    if not _has_table(bind, "commercial_vat_records"):
        op.create_table(
            "commercial_vat_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column("property_classification", sa.String(length=50), nullable=False, server_default="commercial_office"),
            sa.Column("seller_fta_trn", sa.String(length=20), nullable=False),
            sa.Column("buyer_fta_trn", sa.String(length=20), nullable=True),
            sa.Column("taxable_consideration_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("vat_rate_pct", sa.Float(), nullable=False, server_default="5.0"),
            sa.Column("statutory_vat_amount_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("input_tax_recoverable", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("reverse_charge_applicable", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("fta_tax_invoice_number", sa.String(length=100), nullable=True),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="assessment_pending"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT a registered tax agency or FTA tax agent. Commercial property VAT calculations, tax invoice issuances, and reverse charge declarations are governed by UAE Federal Decree-Law No. (8) of 2017 on Value Added Tax. Transacting parties must file formal tax declarations with the Federal Tax Authority (FTA). Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "commercial_vat_records"):
        op.drop_table("commercial_vat_records")
    if _has_table(bind, "project_liquidation_records"):
        op.drop_table("project_liquidation_records")
    if _has_table(bind, "refinance_repatriation_records"):
        op.drop_table("refinance_repatriation_records")
