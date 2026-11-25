"""Dual Citizen Probate, Delayed Handover Compensation, and Family Office Governance Desks (S86, S87, S88)

Revision ID: 20261124_probate_delay_familyoffice
Revises: 20261124_fractional_warranty_rental_tax
Create Date: 2026-11-24 17:08:00
"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

revision: str = '20261124_probate_delay_familyoffice'
down_revision: Union[str, None] = '20261124_fractional_warranty_rental_tax'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Dual Citizen Probate Records (S86)
    op.create_table(
        'dual_citizen_probate_records',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('deal_room_id', sa.String(length=36), sa.ForeignKey('deal_rooms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('applicant_user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('primary_citizenship', sa.String(length=50), nullable=False, server_default='in_india'),
        sa.Column('secondary_citizenship', sa.String(length=50), nullable=False, server_default='ae_uae'),
        sa.Column('probate_jurisdiction', sa.String(length=50), nullable=False, server_default='difc_wills_court'),
        sa.Column('estate_gross_value_usd', sa.Float(), nullable=False, server_default='850000.0'),
        sa.Column('estimated_stamp_duty_usd', sa.Float(), nullable=False, server_default='17000.0'),
        sa.Column('applicable_treaty', sa.String(length=100), nullable=False, server_default='India-UAE Bilateral Investment Treaty & Judicial Enforcement Protocol'),
        sa.Column('probate_grant_reference', sa.String(length=100), nullable=True),
        sa.Column('testamentary_executor_name', sa.String(length=150), nullable=False, server_default='Emirates Trustee & Fiduciary Corp'),
        sa.Column('apostilled_death_cert_ref', sa.String(length=100), nullable=True),
        sa.Column('letters_of_administration_issued', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('statutory_stamp_duty_cleared', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='dossier_compilation'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('statutory_disclaimer', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_dual_citizen_probate_records_deal_room_id', 'dual_citizen_probate_records', ['deal_room_id'])

    # 2. Delayed Handover Compensation Records (S87)
    op.create_table(
        'delayed_handover_compensation_records',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('deal_room_id', sa.String(length=36), sa.ForeignKey('deal_rooms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('applicant_user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('contractual_completion_date', sa.String(length=50), nullable=False, server_default='2025-12-31'),
        sa.Column('projected_actual_handover_date', sa.String(length=50), nullable=False, server_default='2026-11-24'),
        sa.Column('delay_months', sa.Integer(), nullable=False, server_default='11'),
        sa.Column('statutory_penal_rate_annual_pct', sa.Float(), nullable=False, server_default='9.0'),
        sa.Column('purchase_price_base_usd', sa.Float(), nullable=False, server_default='500000.0'),
        sa.Column('accumulated_compensation_usd', sa.Float(), nullable=False, server_default='41250.0'),
        sa.Column('rera_notice_reference', sa.String(length=100), nullable=False, server_default='RERA-COMP-DXB-2026-881'),
        sa.Column('escrow_retention_depository_bank', sa.String(length=150), nullable=False, server_default='Mashreq Bank Escrow Div'),
        sa.Column('developer_settlement_acknowledged', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('compensation_disbursed_to_buyer', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='claim_lodged'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('statutory_disclaimer', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_delayed_handover_compensation_records_deal_room_id', 'delayed_handover_compensation_records', ['deal_room_id'])

    # 3. Family Office Governance Records (S88)
    op.create_table(
        'family_office_governance_records',
        sa.Column('id', sa.String(length=36), primary_key=True),
        sa.Column('deal_room_id', sa.String(length=36), sa.ForeignKey('deal_rooms.id', ondelete='CASCADE'), nullable=False),
        sa.Column('applicant_user_id', sa.String(length=36), sa.ForeignKey('users.id', ondelete='SET NULL'), nullable=True),
        sa.Column('family_office_name', sa.String(length=150), nullable=False, server_default='Al Zahrani & Singhania Global Heritage SFO'),
        sa.Column('holding_jurisdiction', sa.String(length=50), nullable=False, server_default='difc_family_office'),
        sa.Column('statutory_license_number', sa.String(length=100), nullable=False, server_default='FO-REG-DIFC-2026-119'),
        sa.Column('portfolio_properties_count', sa.Integer(), nullable=False, server_default='6'),
        sa.Column('aggregate_holding_equity_usd', sa.Float(), nullable=False, server_default='12500000.0'),
        sa.Column('cross_border_beneficiaries_count', sa.Integer(), nullable=False, server_default='4'),
        sa.Column('charter_document_ref', sa.String(length=100), nullable=True),
        sa.Column('supervisory_council_chair', sa.String(length=150), nullable=False, server_default='Karan Singhania'),
        sa.Column('statutory_audit_firm', sa.String(length=150), nullable=False, server_default='PricewaterhouseCoopers ME'),
        sa.Column('governance_charter_ratified', sa.Boolean(), nullable=False, server_default=sa.text('0')),
        sa.Column('kyc_fatca_crs_cleared', sa.Boolean(), nullable=False, server_default=sa.text('1')),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='charter_drafting'),
        sa.Column('notes', sa.Text(), nullable=True),
        sa.Column('statutory_disclaimer', sa.Text(), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
    )
    op.create_index('ix_family_office_governance_records_deal_room_id', 'family_office_governance_records', ['deal_room_id'])


def downgrade() -> None:
    op.drop_table('family_office_governance_records')
    op.drop_table('delayed_handover_compensation_records')
    op.drop_table('dual_citizen_probate_records')
