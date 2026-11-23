"""Cross-Border PoA Embassy Attestation, Expat Off-Plan Milestone Construction Tracker, and Seller Capital Gains Repatriation (S66, S67, S68).

Revision ID: 20261123_poa_offplan_gains
Revises: 20261122_insurance_visa_hoa
Create Date: 2026-11-23
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = "20261123_poa_offplan_gains"
down_revision: Union[str, Sequence[str], None] = "20261122_insurance_visa_hoa"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def _has_table(bind, table_name: str) -> bool:
    inspector = sa.inspect(bind)
    return table_name in inspector.get_table_names()


def upgrade() -> None:
    bind = op.get_bind()

    # 1. cross_border_poa_records (S66)
    if not _has_table(bind, "cross_border_poa_records"):
        op.create_table(
            "cross_border_poa_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "principal_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("attorney_name", sa.String(length=255), nullable=False, server_default="Nominated Conveyancing Attorney"),
            sa.Column("attorney_id_ref", sa.String(length=100), nullable=False, server_default="ID-PENDING"),
            sa.Column("poa_scope", sa.String(length=100), nullable=False, server_default="property_purchase"),
            sa.Column("origin_country", sa.String(length=10), nullable=False, server_default="IN"),
            sa.Column("target_jurisdiction", sa.String(length=50), nullable=False, server_default="dubai_dld"),
            sa.Column("draft_document_url", sa.String(length=500), nullable=True),
            sa.Column("notary_status", sa.String(length=50), nullable=False, server_default="pending"),
            sa.Column("apostille_ref", sa.String(length=100), nullable=True),
            sa.Column("mofa_attestation_status", sa.String(length=50), nullable=False, server_default="pending"),
            sa.Column("mofa_attestation_number", sa.String(length=100), nullable=True),
            sa.Column("consular_stamp_verified", sa.Boolean(), nullable=False, server_default=sa.text("0")),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="drafting"),
            sa.Column("expiry_date", sa.String(length=30), nullable=True),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Teyrano is a technology platform, NOT a legal notary, law firm, or embassy consular service. "
                    "Power of Attorney validity requires independent notarization, Apostille / MOFA attestation, "
                    "and formal acceptance by the jurisdictional land registry. Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_cross_border_poa_records_deal_room_id",
            "cross_border_poa_records",
            ["deal_room_id"],
        )

    # 2. offplan_construction_milestone_records (S67)
    if not _has_table(bind, "offplan_construction_milestone_records"):
        op.create_table(
            "offplan_construction_milestone_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column("project_name", sa.String(length=255), nullable=False, server_default="Burj Crown Residences"),
            sa.Column("developer_name", sa.String(length=255), nullable=False, server_default="Emaar Properties PJSC"),
            sa.Column("rera_project_number", sa.String(length=100), nullable=False, server_default="RERA-PRJ-2026-904"),
            sa.Column("escrow_account_number", sa.String(length=100), nullable=False, server_default="ESC-DLD-99210-441"),
            sa.Column("escrow_bank_name", sa.String(length=255), nullable=False, server_default="Emirates NBD Escrow Trust"),
            sa.Column("oqood_registration_number", sa.String(length=100), nullable=False, server_default="OQOOD-2026-DXB-771"),
            sa.Column("construction_stage", sa.String(length=100), nullable=False, server_default="superstructure_structure"),
            sa.Column("completion_percentage", sa.Float(), nullable=False, server_default=sa.text("45.0")),
            sa.Column("inspection_authority", sa.String(length=100), nullable=False, server_default="rera_dld_audit"),
            sa.Column("last_inspection_date", sa.String(length=30), nullable=True, server_default="2026-11-15"),
            sa.Column("developer_disbursement_authorized", sa.Boolean(), nullable=False, server_default=sa.text("0")),
            sa.Column("disbursement_amount_usd", sa.Float(), nullable=False, server_default=sa.text("65000.0")),
            sa.Column("liquidated_damages_risk_flag", sa.Boolean(), nullable=False, server_default=sa.text("0")),
            sa.Column("status", sa.String(length=50), nullable=False, server_default="on_schedule"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Construction progress and escrow disbursements reflect third-party engineering audits and statutory "
                    "RERA/DLD escrow disclosures. Teyrano is a technology platform, NOT a project engineer or escrow holder. "
                    "Funds are held exclusively in licensed project escrow accounts. Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_offplan_construction_milestone_records_deal_room_id",
            "offplan_construction_milestone_records",
            ["deal_room_id"],
        )

    # 3. seller_repatriation_clearance_records (S68)
    if not _has_table(bind, "seller_repatriation_clearance_records"):
        op.create_table(
            "seller_repatriation_clearance_records",
            sa.Column("id", sa.String(length=36), primary_key=True),
            sa.Column(
                "deal_room_id",
                sa.String(length=36),
                sa.ForeignKey("deal_rooms.id", ondelete="CASCADE"),
                nullable=False,
            ),
            sa.Column(
                "seller_user_id",
                sa.String(length=36),
                sa.ForeignKey("users.id", ondelete="SET NULL"),
                nullable=True,
            ),
            sa.Column("gross_sale_proceeds_usd", sa.Float(), nullable=False, server_default=sa.text("750000.0")),
            sa.Column("original_purchase_cost_usd", sa.Float(), nullable=False, server_default=sa.text("500000.0")),
            sa.Column("indexed_cost_of_acquisition_usd", sa.Float(), nullable=False, server_default=sa.text("550000.0")),
            sa.Column("capital_gains_usd", sa.Float(), nullable=False, server_default=sa.text("200000.0")),
            sa.Column("withholding_tax_tds_usd", sa.Float(), nullable=False, server_default=sa.text("40000.0")),
            sa.Column("dtaa_tax_rate_percent", sa.Float(), nullable=False, server_default=sa.text("20.0")),
            sa.Column("form_15ca_acknowledgment_number", sa.String(length=100), nullable=True),
            sa.Column("form_15cb_udin_number", sa.String(length=100), nullable=True),
            sa.Column("chartered_accountant_name", sa.String(length=255), nullable=True, server_default="Deloitte & Touche / Ernst Partner"),
            sa.Column("net_repatriable_amount_usd", sa.Float(), nullable=False, server_default=sa.text("710000.0")),
            sa.Column("destination_bank_country", sa.String(length=10), nullable=False, server_default="AE"),
            sa.Column("clearance_status", sa.String(length=50), nullable=False, server_default="assessment_pending"),
            sa.Column("notes", sa.Text(), nullable=True),
            sa.Column(
                "statutory_disclaimer",
                sa.Text(),
                nullable=False,
                server_default=(
                    "Cross-border capital gains calculations and 15CA/CB repatriation certificates represent estimates for "
                    "repatriation clearance. Teyrano is a technology platform, NOT a chartered accountancy firm or tax authority. "
                    "Remittances must be processed directly through authorized AD Category-I dealer banks. Teyrano NEVER holds customer funds."
                ),
            ),
            sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
            sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        )
        op.create_index(
            "ix_seller_repatriation_clearance_records_deal_room_id",
            "seller_repatriation_clearance_records",
            ["deal_room_id"],
        )


def downgrade() -> None:
    bind = op.get_bind()
    if _has_table(bind, "seller_repatriation_clearance_records"):
        op.drop_table("seller_repatriation_clearance_records")
    if _has_table(bind, "offplan_construction_milestone_records"):
        op.drop_table("offplan_construction_milestone_records")
    if _has_table(bind, "cross_border_poa_records"):
        op.drop_table("cross_border_poa_records")
