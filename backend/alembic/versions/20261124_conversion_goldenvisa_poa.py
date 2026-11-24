"""Leasehold Conversion, Golden Visa Clearance, and Remote PoA Desks (S80, S81, S82).

Revision ID: 20261124_conversion_goldenvisa_poa
Revises: 20261124_repatriation_liquidation_vat
Create Date: 2026-11-24
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261124_conversion_goldenvisa_poa"
down_revision: Union[str, Sequence[str], None] = "20261124_repatriation_liquidation_vat"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. leasehold_conversion_records (S80)
    if not _has_table(bind, "leasehold_conversion_records"):
        op.create_table(
            "leasehold_conversion_records",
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
            sa.Column("jurisdiction", sa.String(length=50), nullable=False, server_default="dubai_dld"),
            sa.Column("current_tenure", sa.String(length=50), nullable=False, server_default="leasehold_99yr"),
            sa.Column("target_tenure", sa.String(length=50), nullable=False, server_default="absolute_freehold"),
            sa.Column("conversion_authority", sa.String(length=100), nullable=False, server_default="Dubai Land Department"),
            sa.Column("application_reference", sa.String(length=100), nullable=True),
            sa.Column("land_premium_fee_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("statutory_surcharge_pct", sa.Float(), nullable=False, server_default="1.0"),
            sa.Column("title_deed_number", sa.String(length=100), nullable=True),
            sa.Column("freehold_deed_issued", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="draft"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT a land registry, municipal development authority, or deed conveyance lawyer. Leasehold enfranchisement, statutory land premium computations, and freehold conversion deeds are adjudicated and issued strictly by the competent land department or municipal authority. Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 2. golden_visa_clearance_records (S81)
    if not _has_table(bind, "golden_visa_clearance_records"):
        op.create_table(
            "golden_visa_clearance_records",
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
            sa.Column("jurisdiction", sa.String(length=50), nullable=False, server_default="uae_dubai"),
            sa.Column("qualifying_property_value_aed", sa.Float(), nullable=False, server_default="2000000.0"),
            sa.Column("mortgage_equity_paid_aed", sa.Float(), nullable=False, server_default="2000000.0"),
            sa.Column("investment_threshold_aed", sa.Float(), nullable=False, server_default="2000000.0"),
            sa.Column("is_eligible", sa.Boolean(), nullable=False, server_default="1"),
            sa.Column("dld_certificate_reference", sa.String(length=100), nullable=True),
            sa.Column("gdrfa_application_number", sa.String(length=100), nullable=True),
            sa.Column("medical_insurance_cleared", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("dependent_quota_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="pre_screening"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT an immigration consultancy, government agency, or visa issuance authority. 10-Year Real Estate Golden Visa pre-clearances, property equity verifications, and residence permits are evaluated and approved exclusively by the General Directorate of Residency and Foreigners Affairs (GDRFA) and the Federal Authority for Identity, Citizenship, Customs and Port Security (ICP). Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 3. remote_poa_records (S82)
    if not _has_table(bind, "remote_poa_records"):
        op.create_table(
            "remote_poa_records",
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
            sa.Column("principal_name", sa.String(length=150), nullable=False),
            sa.Column("attorney_name", sa.String(length=150), nullable=False),
            sa.Column("poa_scope", sa.String(length=50), nullable=False, server_default="specific_purchase"),
            sa.Column("notarization_jurisdiction", sa.String(length=50), nullable=False, server_default="uae_digital_notary"),
            sa.Column("notary_public_reference", sa.String(length=100), nullable=True),
            sa.Column("apostille_sticker_number", sa.String(length=100), nullable=True),
            sa.Column("mofa_digital_stamp_id", sa.String(length=100), nullable=True),
            sa.Column("video_session_scheduled", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("notarization_completed", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="draft"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default="Teyrano is a technology platform, NOT a law firm, notary public, or consular attestation mission. Cross-border digital powers of attorney, remote video notarizations, MEA apostille certifications, and MoFA electronic attestations are executed directly by certified notaries and sovereign foreign affairs ministries. Teyrano NEVER holds customer funds.",
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "remote_poa_records"):
        op.drop_table("remote_poa_records")
    if _has_table(bind, "golden_visa_clearance_records"):
        op.drop_table("golden_visa_clearance_records")
    if _has_table(bind, "leasehold_conversion_records"):
        op.drop_table("leasehold_conversion_records")
