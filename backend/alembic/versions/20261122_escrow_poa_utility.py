"""Escrow milestone split, PoA video KYC, and utility billing desks (S54, S55, S56).

Revision ID: 20261122_escrow_poa_utility
Revises: 20261122_dtaa_relief
Create Date: 2026-11-22
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261122_escrow_poa_utility"
down_revision: Union[str, Sequence[str], None] = "20261122_dtaa_relief"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. escrow_milestone_splits (S54)
    if not _has_table(bind, "escrow_milestone_splits"):
        op.create_table(
            "escrow_milestone_splits",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id"),
                unique=True,
                nullable=False,
            ),
            sa.Column(
                "property_id",
                sa.String(length=36),
                sa.ForeignKey("properties.id"),
                nullable=False,
            ),
            sa.Column("licensed_escrow_partner", sa.String(length=255), nullable=False),
            sa.Column("escrow_account_reference", sa.String(length=128), nullable=False),
            sa.Column("buyer_deposit_currency", sa.String(length=10), nullable=False),
            sa.Column("total_deposit_amount", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("seller_proceeds_currency", sa.String(length=10), nullable=False),
            sa.Column("total_seller_proceeds", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("tds_withholding_amount", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("status", sa.String(length=32), nullable=False, server_default="active"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_escrow_splits_deal_room", "escrow_milestone_splits", ["deal_room_id"])
        op.create_index("ix_escrow_splits_property", "escrow_milestone_splits", ["property_id"])

    # 2. escrow_disbursal_items (S54)
    if not _has_table(bind, "escrow_disbursal_items"):
        op.create_table(
            "escrow_disbursal_items",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "split_record_id",
                sa.String(length=36),
                sa.ForeignKey("escrow_milestone_splits.id"),
                nullable=False,
            ),
            sa.Column("milestone_code", sa.String(length=64), nullable=False),
            sa.Column("milestone_name", sa.String(length=255), nullable=False),
            sa.Column("percentage", sa.Float(), nullable=False),
            sa.Column("amount_fc", sa.Float(), nullable=False),
            sa.Column("amount_local", sa.Float(), nullable=False),
            sa.Column("trigger_condition", sa.Text(), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False, server_default="pending"),
            sa.Column("partner_transaction_ref", sa.String(length=128), nullable=True),
            sa.Column("released_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_escrow_items_split", "escrow_disbursal_items", ["split_record_id"])

    # 3. poa_video_kyc_records (S55)
    if not _has_table(bind, "poa_video_kyc_records"):
        op.create_table(
            "poa_video_kyc_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "attestation_workflow_id",
                sa.String(length=64),
                unique=True,
                nullable=False,
            ),
            sa.Column("deal_room_id", sa.String(length=36), nullable=True),
            sa.Column(
                "user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id"),
                nullable=False,
            ),
            sa.Column("status", sa.String(length=32), nullable=False, server_default="pending"),
            sa.Column("session_reference", sa.String(length=128), nullable=False),
            sa.Column("liveliness_score", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("id_face_match_confidence", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("geo_hash", sa.String(length=64), nullable=False),
            sa.Column("video_checksum_sha256", sa.String(length=64), nullable=False),
            sa.Column("notary_accreditation_number", sa.String(length=128), nullable=True),
            sa.Column("notary_timestamp", sa.DateTime(timezone=True), nullable=True),
            sa.Column("statutory_seal", sa.String(length=128), nullable=False, server_default="NOTARY_CONSULAR_SEAL_V1"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_poa_video_kyc_workflow", "poa_video_kyc_records", ["attestation_workflow_id"])

    # 4. property_utility_accounts (S56)
    if not _has_table(bind, "property_utility_accounts"):
        op.create_table(
            "property_utility_accounts",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id"),
                nullable=False,
            ),
            sa.Column(
                "property_id",
                sa.String(length=36),
                sa.ForeignKey("properties.id"),
                nullable=False,
            ),
            sa.Column(
                "owner_id",
                sa.String(length=36),
                sa.ForeignKey("users.id"),
                nullable=False,
            ),
            sa.Column("utility_type", sa.String(length=64), nullable=False),
            sa.Column("provider_name", sa.String(length=255), nullable=False),
            sa.Column("account_consumer_number", sa.String(length=128), nullable=False),
            sa.Column("billing_cycle", sa.String(length=32), nullable=False, server_default="monthly"),
            sa.Column("mandate_bank", sa.String(length=128), nullable=True),
            sa.Column("mandate_status", sa.String(length=32), nullable=False, server_default="active"),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_utility_acc_room", "property_utility_accounts", ["deal_room_id"])
        op.create_index("ix_utility_acc_property", "property_utility_accounts", ["property_id"])

    # 5. property_utility_bills (S56)
    if not _has_table(bind, "property_utility_bills"):
        op.create_table(
            "property_utility_bills",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "account_id",
                sa.String(length=36),
                sa.ForeignKey("property_utility_accounts.id"),
                nullable=False,
            ),
            sa.Column("bill_period", sa.String(length=64), nullable=False),
            sa.Column("amount_local", sa.Float(), nullable=False),
            sa.Column("currency_local", sa.String(length=10), nullable=False, server_default="INR"),
            sa.Column("amount_converted", sa.Float(), nullable=True),
            sa.Column("currency_converted", sa.String(length=10), nullable=True),
            sa.Column("due_date", sa.String(length=32), nullable=False),
            sa.Column("status", sa.String(length=32), nullable=False, server_default="unpaid"),
            sa.Column("payment_clearance_ref", sa.String(length=128), nullable=True),
            sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
            sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
            sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        )
        op.create_index("ix_utility_bills_account", "property_utility_bills", ["account_id"])


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "property_utility_bills"):
        op.drop_table("property_utility_bills")
    if _has_table(bind, "property_utility_accounts"):
        op.drop_table("property_utility_accounts")
    if _has_table(bind, "poa_video_kyc_records"):
        op.drop_table("poa_video_kyc_records")
    if _has_table(bind, "escrow_disbursal_items"):
        op.drop_table("escrow_disbursal_items")
    if _has_table(bind, "escrow_milestone_splits"):
        op.drop_table("escrow_milestone_splits")
