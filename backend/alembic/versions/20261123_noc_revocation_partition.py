"""Developer Resale NOC, Overseas PoA Revocation, and Joint Ownership Partition (S71, S75, S76).

Revision ID: 20261123_noc_revocation_partition
Revises: 20261123_will_tenancy_trc
Create Date: 2026-11-23
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261123_noc_revocation_partition"
down_revision: Union[str, Sequence[str], None] = "20261123_will_tenancy_trc"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. resale_noc_records (S71)
    if not _has_table(bind, "resale_noc_records"):
        op.create_table(
            "resale_noc_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column(
                "seller_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("developer_name", sa.String(length=100), nullable=False),
            sa.Column("developer_project_name", sa.String(length=150), nullable=False),
            sa.Column("title_deed_number", sa.String(length=100), nullable=False),
            sa.Column("noc_application_number", sa.String(length=100), nullable=True),
            sa.Column("outstanding_service_charges_usd", sa.Float(), nullable=False, server_default="0.0"),
            sa.Column("service_charge_cleared", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("noc_fee_usd", sa.Float(), nullable=False, server_default="1500.0"),
            sa.Column("noc_issue_date", sa.String(length=50), nullable=True),
            sa.Column("noc_expiry_date", sa.String(length=50), nullable=True),
            sa.Column("transfer_trustee_office", sa.String(length=150), nullable=True),
            sa.Column("transfer_appointment_date", sa.String(length=50), nullable=True),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="application_submitted"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Teyrano is a technology platform, NOT a master developer, property registrar, or conveyancing trustee office. "
                    "Resale No Objection Certificates (NOC) must be directly applied for and issued by the licensed master developer (e.g. Emaar, Nakheel, Damac). "
                    "Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 2. poa_revocation_records (S75)
    if not _has_table(bind, "poa_revocation_records"):
        op.create_table(
            "poa_revocation_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column(
                "principal_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("attorney_name", sa.String(length=150), nullable=False),
            sa.Column("original_poa_registration_number", sa.String(length=100), nullable=False),
            sa.Column("revocation_reason", sa.String(length=100), nullable=False, server_default="transaction_completed"),
            sa.Column("jurisdiction", sa.String(length=50), nullable=False, server_default="dubai_and_india"),
            sa.Column("notary_revocation_ref", sa.String(length=100), nullable=True),
            sa.Column("embassy_attestation_ref", sa.String(length=100), nullable=True),
            sa.Column("mofa_cancellation_number", sa.String(length=100), nullable=True),
            sa.Column("registry_notice_served", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="drafting"),
            sa.Column("effective_date", sa.String(length=50), nullable=True),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Teyrano is a technology platform, NOT a public notary, diplomatic embassy, or land registration authority. "
                    "Revocation of a Power of Attorney requires formal deed execution, jurisdictional gazette notification, and official cancellation recorded with the competent land registry. "
                    "Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )

    # 3. ownership_partition_records (S76)
    if not _has_table(bind, "ownership_partition_records"):
        op.create_table(
            "ownership_partition_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
                index=True,
            ),
            sa.Column(
                "initiator_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("property_title_ref", sa.String(length=100), nullable=False),
            sa.Column("ownership_structure", sa.String(length=50), nullable=False, server_default="tenancy_in_common"),
            sa.Column("co_owners_count", sa.Integer(), nullable=False, server_default="2"),
            sa.Column("share_distribution_json", sa.Text(), nullable=False, server_default='{"owner_1_pct": 50, "owner_2_pct": 50}'),
            sa.Column("partition_type", sa.String(length=50), nullable=False, server_default="partner_buyout"),
            sa.Column("agreed_buyout_valuation_usd", sa.Float(), nullable=False, server_default="450000.0"),
            sa.Column("buyout_escrow_deposit_usd", sa.Float(), nullable=False, server_default="45000.0"),
            sa.Column("exit_party_name", sa.String(length=150), nullable=False),
            sa.Column("settlement_agreement_ref", sa.String(length=100), nullable=True),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="deliberation"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Teyrano is a technology platform, NOT a family court, legal counsel, or real estate valuation authority. "
                    "Joint property partition agreements and partner buyout terms must be executed by all registered co-owners and validated before the jurisdictional land registry. "
                    "Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "ownership_partition_records"):
        op.drop_table("ownership_partition_records")
    if _has_table(bind, "poa_revocation_records"):
        op.drop_table("poa_revocation_records")
    if _has_table(bind, "resale_noc_records"):
        op.drop_table("resale_noc_records")
