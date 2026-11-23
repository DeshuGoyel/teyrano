"""Cross-Border Succession Will, Tenancy Lease Ledger, and Tax Residency Relief (S72, S73, S74).

Revision ID: 20261123_will_tenancy_trc
Revises: 20261123_poa_offplan_gains
Create Date: 2026-11-23
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261123_will_tenancy_trc"
down_revision: Union[str, Sequence[str], None] = "20261123_poa_offplan_gains"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. succession_will_records (S72)
    if not _has_table(bind, "succession_will_records"):
        op.create_table(
            "succession_will_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "testator_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("jurisdiction", sa.String(length=50), nullable=False, server_default="ae_difc"),
            sa.Column("will_type", sa.String(length=100), nullable=False, server_default="difc_property_will"),
            sa.Column("will_registration_number", sa.String(length=100), nullable=True),
            sa.Column("testator_full_name", sa.String(length=255), nullable=False, server_default="Testator Name"),
            sa.Column("executor_name", sa.String(length=255), nullable=False, server_default="Primary Nominated Executor"),
            sa.Column("executor_contact", sa.String(length=255), nullable=True),
            sa.Column("beneficiaries_summary", sa.Text(), nullable=True),
            sa.Column("probate_registry", sa.String(length=100), nullable=False, server_default="DIFC Wills & Probate Registry"),
            sa.Column("witness_count", sa.Integer(), nullable=False, server_default="2"),
            sa.Column("notarized", sa.Boolean(), nullable=False, server_default=sa.text("0")),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="drafting"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Teyrano is a technology platform, NOT a law firm, estate planner, or probate court. "
                    "Succession and will registration records are managed for cross-border transaction coordination. "
                    "Formal probate recognition and property inheritance execution remain subject to official courts and land departments. "
                    "Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index("ix_succession_will_records_deal_room_id", "succession_will_records", ["deal_room_id"])

    # 2. tenancy_lease_records (S73)
    if not _has_table(bind, "tenancy_lease_records"):
        op.create_table(
            "tenancy_lease_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "landlord_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("tenant_name", sa.String(length=255), nullable=False, server_default="Primary Tenant"),
            sa.Column("tenant_email", sa.String(length=255), nullable=True),
            sa.Column("tenant_phone", sa.String(length=50), nullable=True),
            sa.Column("lease_start_date", sa.String(length=30), nullable=False, server_default="2027-01-01"),
            sa.Column("lease_end_date", sa.String(length=30), nullable=False, server_default="2027-12-31"),
            sa.Column("annual_rent_usd", sa.Float(), nullable=False, server_default="42000.0"),
            sa.Column("security_deposit_usd", sa.Float(), nullable=False, server_default="4200.0"),
            sa.Column("payment_frequency", sa.String(length=50), nullable=False, server_default="quarterly"),
            sa.Column("ejari_certificate_number", sa.String(length=100), nullable=True),
            sa.Column("rent_collection_status", sa.String(length=50), nullable=False, server_default="active"),
            sa.Column("smart_cheques_count", sa.Integer(), nullable=False, server_default="4"),
            sa.Column("maintenance_deduction_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Tenancy contracts, Ejari registrations, and rent ledger records reflect lease agreement disclosures. "
                    "Teyrano is a technology platform, NOT a property management firm or real estate brokerage. "
                    "Rental remittances must be conducted between landlord and tenant bank accounts directly. "
                    "Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index("ix_tenancy_lease_records_deal_room_id", "tenancy_lease_records", ["deal_room_id"])

    # 3. tax_residency_records (S74)
    if not _has_table(bind, "tax_residency_records"):
        op.create_table(
            "tax_residency_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "applicant_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("fiscal_year", sa.String(length=20), nullable=False, server_default="2026-2027"),
            sa.Column("origin_country", sa.String(length=10), nullable=False, server_default="IN"),
            sa.Column("target_tax_country", sa.String(length=10), nullable=False, server_default="AE"),
            sa.Column("trc_certificate_number", sa.String(length=100), nullable=True),
            sa.Column("form_10f_filing_number", sa.String(length=100), nullable=True),
            sa.Column("form_10f_status", sa.String(length=50), nullable=False, server_default="verified"),
            sa.Column("uae_fta_approval_number", sa.String(length=100), nullable=True),
            sa.Column("dtaa_treaty_article", sa.String(length=100), nullable=False, server_default="Article 13 - Capital Gains & Immovable Property"),
            sa.Column("statutory_withholding_rate_pct", sa.Float(), nullable=False, server_default="20.0"),
            sa.Column("dtaa_relief_rate_pct", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("net_tax_saved_usd", sa.Float(), nullable=False, server_default="30000.0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="approved"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Tax Residency Certificate (TRC) validation and Form 10F filings represent treaty compliance coordination. "
                    "Teyrano is a technology platform, NOT a chartered tax adviser or government tax authority. "
                    "DTAA treaty relief and withholding tax credits are subject to final assessment by relevant tax authorities. "
                    "Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index("ix_tax_residency_records_deal_room_id", "tax_residency_records", ["deal_room_id"])


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "tax_residency_records"):
        op.drop_table("tax_residency_records")
    if _has_table(bind, "tenancy_lease_records"):
        op.drop_table("tenancy_lease_records")
    if _has_table(bind, "succession_will_records"):
        op.drop_table("succession_will_records")
