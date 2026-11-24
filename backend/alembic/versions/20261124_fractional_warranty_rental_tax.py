"""Fractional Trust, Defect Warranty, and Rental Tax Remittance Desks (S83, S84, S85).

Revision ID: 20261124_fractional_warranty_rental_tax
Revises: 20261124_conversion_goldenvisa_poa
Create Date: 2026-11-24
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261124_fractional_warranty_rental_tax"
down_revision: Union[str, Sequence[str], None] = "20261124_conversion_goldenvisa_poa"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. fractional_trust_records (S83)
    if not _has_table(bind, "fractional_trust_records"):
        op.create_table(
            "fractional_trust_records",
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
            sa.Column("spv_name", sa.String(length=150), nullable=False, server_default="Teyrano DIFC SPV Ltd"),
            sa.Column("jurisdiction", sa.String(length=50), nullable=False, server_default="ae_difc"),
            sa.Column("trustee_name", sa.String(length=150), nullable=False, server_default="Apex Fund & Corporate Services Ltd"),
            sa.Column("total_fractions", sa.Integer(), nullable=False, server_default="100"),
            sa.Column("fraction_price_usd", sa.Float(), nullable=False, server_default="6000.0"),
            sa.Column("investor_fraction_count", sa.Integer(), nullable=False, server_default="15"),
            sa.Column("investor_equity_share_pct", sa.Float(), nullable=False, server_default="15.0"),
            sa.Column("trust_deed_reference", sa.String(length=100), nullable=True),
            sa.Column("spv_registration_number", sa.String(length=100), nullable=True),
            sa.Column("trust_deed_sealed", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="structuring"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT a financial investment syndicate manager, corporate trust provider, or broker-dealer. Fractional equity structuring, trust declarations, and SPV share allotments are executed exclusively by licensed corporate trustees and statutory company registrars (DIFC / ROC GIFT City). Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 2. defect_warranty_records (S84)
    if not _has_table(bind, "defect_warranty_records"):
        op.create_table(
            "defect_warranty_records",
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
            sa.Column("contractor_name", sa.String(length=150), nullable=False, server_default="Arabtec Construction LLC"),
            sa.Column("decennial_liability_years", sa.Integer(), nullable=False, server_default="10"),
            sa.Column("statutory_regime", sa.String(length=50), nullable=False, server_default="uae_civil_code_art880"),
            sa.Column("retention_escrow_amount_usd", sa.Float(), nullable=False, server_default="30000.0"),
            sa.Column("retention_pct", sa.Float(), nullable=False, server_default="5.0"),
            sa.Column("defects_liability_end_date", sa.String(length=50), nullable=False, server_default="2027-11-24"),
            sa.Column("snagging_audit_cleared", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("retention_released", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("warranty_certificate_number", sa.String(length=100), nullable=True),
            sa.Column("escrow_retention_release_ref", sa.String(length=100), nullable=True),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="active_liability"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT a structural engineering firm, warranty insurer, or retention escrow depository. Decennial liability assessments and retention fund disbursements are governed exclusively by certified structural auditors and licensed project escrow banks. Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 3. rental_tax_remittance_records (S85)
    if not _has_table(bind, "rental_tax_remittance_records"):
        op.create_table(
            "rental_tax_remittance_records",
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
            sa.Column("landlord_residency", sa.String(length=50), nullable=False, server_default="non_resident_expat"),
            sa.Column("tax_jurisdiction", sa.String(length=50), nullable=False, server_default="in_incometax_sec195"),
            sa.Column("gross_annual_rent_usd", sa.Float(), nullable=False, server_default="36000.0"),
            sa.Column("withholding_tax_rate_pct", sa.Float(), nullable=False, server_default="31.2"),
            sa.Column("statutory_tds_deducted_usd", sa.Float(), nullable=False, server_default="11232.0"),
            sa.Column("net_remittable_rent_usd", sa.Float(), nullable=False, server_default="24768.0"),
            sa.Column("tan_deductor_number", sa.String(length=100), nullable=False, server_default="DELT12345E"),
            sa.Column("form_15cb_cert_number", sa.String(length=100), nullable=True),
            sa.Column("form_15ca_ack_number", sa.String(length=100), nullable=True),
            sa.Column("lower_deduction_cert_197", sa.String(length=100), nullable=True),
            sa.Column("remittance_cleared", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="assessment_pending"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT a chartered accountant, tax withholding agency, or banking institution. Withholding tax deductions under Section 195, lower deduction certificates (Section 197), and Form 15CA/15CB filings are certified directly by qualified tax practitioners and processed via authorized dealer category banks. Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "rental_tax_remittance_records"):
        op.drop_table("rental_tax_remittance_records")
    if _has_table(bind, "defect_warranty_records"):
        op.drop_table("defect_warranty_records")
    if _has_table(bind, "fractional_trust_records"):
        op.drop_table("fractional_trust_records")
