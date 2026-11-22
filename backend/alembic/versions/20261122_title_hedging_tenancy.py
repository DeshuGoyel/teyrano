"""Title encumbrance anomaly reports, currency forward rate locks, and digital tenancy registrations (S57, S58, S59).

Revision ID: 20261122_title_hedging_tenancy
Revises: 20261122_escrow_poa_utility
Create Date: 2026-11-22
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261122_title_hedging_tenancy"
down_revision: Union[str, Sequence[str], None] = "20261122_escrow_poa_utility"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. title_encumbrance_anomaly_reports (S57)
    if not _has_table(bind, "title_encumbrance_anomaly_reports"):
        op.create_table(
            "title_encumbrance_anomaly_reports",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                unique=True,
                nullable=False,
            ),
            sa.Column(
                "property_id",
                sa.String(length=36),
                sa.ForeignKey("properties.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("document_reference", sa.String(length=128), nullable=False),
            sa.Column("ec_form_type", sa.String(length=64), nullable=False, server_default="EC_FORM_15"),
            sa.Column("search_period_years", sa.Integer(), nullable=False, server_default="13"),
            sa.Column("total_entries_scanned", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("anomalies_detected_count", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("risk_score", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("status", sa.String(length=64), nullable=False, server_default="clean"),
            sa.Column("findings_json", sa.Text(), nullable=False, server_default="[]"),
            sa.Column("scanned_at", sa.DateTime(), nullable=True),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_title_anomaly_deal_room",
            "title_encumbrance_anomaly_reports",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_title_anomaly_property",
            "title_encumbrance_anomaly_reports",
            ["property_id"],
        )

    # 2. currency_forward_rate_locks (S58)
    if not _has_table(bind, "currency_forward_rate_locks"):
        op.create_table(
            "currency_forward_rate_locks",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                unique=True,
                nullable=False,
            ),
            sa.Column(
                "property_id",
                sa.String(length=36),
                sa.ForeignKey("properties.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("ad_bank_partner", sa.String(length=255), nullable=False, server_default="Standard Chartered / Emirates NBD AD-Cat-I"),
            sa.Column("base_currency", sa.String(length=10), nullable=False, server_default="AED"),
            sa.Column("target_currency", sa.String(length=10), nullable=False, server_default="INR"),
            sa.Column("spot_fx_rate", sa.Float(), nullable=False, server_default="22.85"),
            sa.Column("forward_fx_rate", sa.Float(), nullable=False, server_default="23.10"),
            sa.Column("hedged_amount_base", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("target_payout_amount", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("tenor_days", sa.Integer(), nullable=False, server_default="60"),
            sa.Column("margin_bps", sa.Float(), nullable=False, server_default="35.0"),
            sa.Column("expiry_date", sa.String(length=32), nullable=False),
            sa.Column("lock_status", sa.String(length=64), nullable=False, server_default="indicative_quote"),
            sa.Column("mandate_ref", sa.String(length=128), nullable=False),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("locked_at", sa.DateTime(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_currency_hedging_deal_room",
            "currency_forward_rate_locks",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_currency_hedging_user",
            "currency_forward_rate_locks",
            ["user_id"],
        )

    # 3. digital_tenancy_registrations (S59)
    if not _has_table(bind, "digital_tenancy_registrations"):
        op.create_table(
            "digital_tenancy_registrations",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                unique=True,
                nullable=False,
            ),
            sa.Column(
                "property_id",
                sa.String(length=36),
                sa.ForeignKey("properties.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "landlord_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("tenant_name", sa.String(length=255), nullable=False),
            sa.Column("tenant_national_id_or_passport", sa.String(length=128), nullable=False),
            sa.Column("tenant_email", sa.String(length=255), nullable=False),
            sa.Column("tenant_phone", sa.String(length=64), nullable=False),
            sa.Column("lease_start_date", sa.String(length=32), nullable=False),
            sa.Column("lease_end_date", sa.String(length=32), nullable=False),
            sa.Column("annual_rent_amount", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("security_deposit_amount", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("currency", sa.String(length=10), nullable=False, server_default="AED"),
            sa.Column("ejari_or_municipal_system", sa.String(length=128), nullable=False, server_default="DUBAI_REST_E_EJARI"),
            sa.Column("municipal_contract_number", sa.String(length=128), nullable=True),
            sa.Column("registration_status", sa.String(length=64), nullable=False, server_default="draft"),
            sa.Column("deposit_custody_status", sa.String(length=64), nullable=False, server_default="pending"),
            sa.Column("certificate_ref", sa.String(length=128), nullable=True),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("registered_at", sa.DateTime(), nullable=True),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_tenancy_deal_room",
            "digital_tenancy_registrations",
            ["deal_room_id"],
        )
        op.create_index(
            "ix_tenancy_landlord",
            "digital_tenancy_registrations",
            ["landlord_user_id"],
        )


def downgrade() -> None:
    op.drop_table("digital_tenancy_registrations")
    op.drop_table("currency_forward_rate_locks")
    op.drop_table("title_encumbrance_anomaly_reports")
