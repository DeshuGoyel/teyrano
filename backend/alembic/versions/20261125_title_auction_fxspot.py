"""Title Insurance Indemnity, Distressed Liquidation Auction, and Escrow FX Spot Fixing Desks (S89, S90, S91)

Revision ID: 20261125_title_auction_fxspot
Revises: 20261124_probate_delay_familyoffice
Create Date: 2026-11-25 11:52:00
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '20261125_title_auction_fxspot'
down_revision: Union[str, None] = '20261124_probate_delay_familyoffice'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Title Insurance Indemnity Records (S89)
    op.create_table(
        'title_insurance_indemnity_records',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('deal_room_id', sa.String(length=36), sa.ForeignKey('deal_rooms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('applicant_user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('underwriter_name', sa.String(length=150), nullable=False, server_default='First American Title Insurance Co.'),
        sa.Column('policy_jurisdiction', sa.String(length=50), nullable=False, server_default='ae_difc_dld'),
        sa.Column('insured_property_value_usd', sa.Float(), nullable=False, server_default='850000.0'),
        sa.Column('one_time_premium_usd', sa.Float(), nullable=False, server_default='3400.0'),
        sa.Column('survey_defect_rider_included', sa.Boolean(), nullable=False, server_default=sa.text('1')),
        sa.Column('unknown_heir_claim_covered', sa.Boolean(), nullable=False, server_default=sa.text('1')),
        sa.Column('policy_binder_reference', sa.String(length=100), nullable=True),
        sa.Column('commitment_schedule_b_cleared', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('indemnity_policy_issued', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='underwriting_review'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('statutory_disclaimer', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_title_insurance_indemnity_records_deal_room_id', 'title_insurance_indemnity_records', ['deal_room_id'])

    # 2. Distressed Liquidation Auction Records (S90)
    op.create_table(
        'distressed_liquidation_auction_records',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('deal_room_id', sa.String(length=36), sa.ForeignKey('deal_rooms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('applicant_user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('liquidation_reason', sa.String(length=100), nullable=False, server_default='expat_repatriation_deadline'),
        sa.Column('auction_platform_partner', sa.String(length=150), nullable=False, server_default='Emirates Auction & DLD Liquidation Desk'),
        sa.Column('market_valuation_usd', sa.Float(), nullable=False, server_default='900000.0'),
        sa.Column('distressed_reserve_price_usd', sa.Float(), nullable=False, server_default='720000.0'),
        sa.Column('auction_window_days', sa.Integer(), nullable=False, server_default='14'),
        sa.Column('outstanding_mortgage_payoff_usd', sa.Float(), nullable=False, server_default='320000.0'),
        sa.Column('bank_liability_noc_reference', sa.String(length=100), nullable=True),
        sa.Column('sub_registrar_expedite_slot', sa.String(length=100), nullable=True),
        sa.Column('bank_debt_noc_cleared', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('auction_reserve_met', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='reserve_appraisal'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('statutory_disclaimer', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_distressed_liquidation_auction_records_deal_room_id', 'distressed_liquidation_auction_records', ['deal_room_id'])

    # 3. Escrow FX Spot Fixing Records (S91)
    op.create_table(
        'escrow_fx_spot_fixing_records',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('deal_room_id', sa.String(length=36), sa.ForeignKey('deal_rooms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('applicant_user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('source_currency', sa.String(length=10), nullable=False, server_default='INR'),
        sa.Column('settlement_currency', sa.String(length=10), nullable=False, server_default='AED'),
        sa.Column('fx_counterparty_bank', sa.String(length=150), nullable=False, server_default='Standard Chartered Cross-Border FX Desk'),
        sa.Column('escrow_notional_source_amount', sa.Float(), nullable=False, server_default='75000000.0'),
        sa.Column('spot_fixing_rate', sa.Float(), nullable=False, server_default='22.95'),
        sa.Column('locked_settlement_amount', sa.Float(), nullable=False, server_default='3267973.86'),
        sa.Column('variance_reserve_buffer_pct', sa.Float(), nullable=False, server_default='1.5'),
        sa.Column('fx_deal_ticket_reference', sa.String(length=100), nullable=True),
        sa.Column('lrs_swift_mt103_ref', sa.String(length=100), nullable=True),
        sa.Column('spot_rate_locked', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('swift_settlement_dispatched', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='quote_requested'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('statutory_disclaimer', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_escrow_fx_spot_fixing_records_deal_room_id', 'escrow_fx_spot_fixing_records', ['deal_room_id'])


def downgrade() -> None:
    op.drop_table('escrow_fx_spot_fixing_records')
    op.drop_table('distressed_liquidation_auction_records')
    op.drop_table('title_insurance_indemnity_records')
