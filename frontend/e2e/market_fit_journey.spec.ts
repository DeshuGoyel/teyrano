import { expect, Page, Route, test } from '@playwright/test';

const WS = { id: 'ws-00000000-0000-0000-0000-000000000001', name: 'Buyer Workspace', role: 'viewer' };
const USER = { id: 'user-00000000-0000-0000-0000-000000000001', email: 'buyer@teyrano.example', name: 'Buyer Test', role: 'viewer' };

const DEAL_ROOM = {
  id: 'room-00000000-0000-0000-0000-000000000001',
  listing_id: 'list-00000000-0000-0000-0000-000000000001',
  buyer_id: 'user-00000000-0000-0000-0000-000000000001',
  seller_id: 'user-00000000-0000-0000-0000-000000000002',
  current_stage: 'closing',
  agreed_price: 850000,
  currency: 'USD',
  earnest_money_amount: 85000,
  earnest_money_status: 'completed',
  escrow_partner: 'Apex Fund & Corporate Services Ltd',
  escrow_reference: 'ESC-2026-DIFC-9901',
  is_active: true,
  created_at: '2026-11-25T10:00:00Z',
  updated_at: '2026-11-25T10:00:00Z',
};

const DEAL_ROOM_DETAIL = {
  ...DEAL_ROOM,
  participants: [
    {
      id: 'part-1',
      user_id: 'user-00000000-0000-0000-0000-000000000001',
      role: 'buyer',
      is_active: true,
      user: { id: 'user-00000000-0000-0000-0000-000000000001', name: 'Buyer Test', email: 'buyer@teyrano.example' },
    },
  ],
  milestones: [
    { id: 'm-1', title: 'Earnest Money Deposit', stage: 'deposit', status: 'completed' },
    { id: 'm-2', title: 'Closing Deeds & Notary', stage: 'closing', status: 'in_progress' },
  ],
  documents: [],
  messages: [],
};

async function installDealRoomMocks(page: Page) {
  await page.route('**/api/**', async (route: Route) => {
    const url = route.request().url();
    if (url.includes('/users/me') || url.includes('/auth/me')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(USER) });
    }
    if (url.includes('/workspaces/current')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WS) });
    }
    if (url.includes('/workspaces')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([WS]) });
    }
    if (url.includes('/notifications') || url.includes('/offers') || url.includes('/conveyancing')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([]) });
    }
    if (url.endsWith('/deals/rooms') || url.endsWith('/deals/rooms/')) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([DEAL_ROOM]) });
    }
    if (url.endsWith(`/deals/rooms/${DEAL_ROOM.id}`) || url.endsWith(`/deals/rooms/${DEAL_ROOM.id}/`)) {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(DEAL_ROOM_DETAIL) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(null) });
  });
}

test.describe('Market-Fit Guided Buyer Journey & 360px Mobile Polish', () => {
  test('Guided Stage Navigator filters irrelevant desks and jumps to stage desk at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await installDealRoomMocks(page);
    await page.addInitScript(() => {
      localStorage.setItem('teyrano_token', 'test-market-fit-token');
      localStorage.setItem('teyrano_current_workspace_id', 'ws-00000000-0000-0000-0000-000000000001');
    });

    await page.goto('/app.html#/deal-room');
    await page.waitForLoadState('networkidle');

    const journeyBar = page.getByTestId('guided-buyer-journey-bar');
    await expect(journeyBar).toBeVisible();
    await expect(journeyBar.getByText('Guided Stage: Closing')).toBeVisible();

    // Initially all 14 desks are visible
    await expect(page.getByTestId('tab-succession')).toBeAttached();

    // Toggle to Focus Current Stage
    const toggleBtn = page.getByTestId('toggle-guided-journey-btn');
    await expect(toggleBtn).toBeVisible();
    await toggleBtn.click();

    await expect(toggleBtn).toHaveText('Show All 14 Desks');
    await expect(page.getByTestId('tab-succession')).not.toBeAttached();
    await expect(page.getByTestId('tab-closing')).toBeAttached();

    // Jump to recommended desk for closing stage (specialist desks collapsed while in guided mode)
    const jumpBtn = page.getByTestId('jump-recommended-desk-btn');
    await jumpBtn.click();
    await expect(page.getByTestId('family-office-governance-card')).not.toBeVisible();

    // Expand specialist desks directly via toggle button
    const specToggle = page.getByTestId('toggle-specialist-desks-btn');
    await specToggle.click();
    await expect(page.getByTestId('family-office-governance-card')).toBeVisible();

    // Restore all 14 desks
    await toggleBtn.click();
    await expect(page.getByTestId('tab-succession')).toBeAttached();
  });
});
