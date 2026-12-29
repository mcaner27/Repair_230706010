import { beforeEach, describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetMockStore } from '@/api/mockServer';
import { setSessionUser } from '@/api/sessionStore';
import { tr } from '@/i18n/tr';
import { ReportsPage } from '@/pages/ReportsPage';
import { renderWithProviders } from '@/test/testUtils';

describe('ReportsPage (Contract 7.4)', () => {
  beforeEach(() => {
    resetMockStore();
    setSessionUser({ id: 1, fullName: 'Ayşe Demir', role: 'SERVICE_EMPLOYEE' });
  });

  it('applies combined date range, multi-select status, and deviceType filters and clears them', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReportsPage />, { initialEntries: ['/reports'] });

    // Initial unfiltered load returns all 12 seeded records
    expect(await screen.findByTestId('reports-record-count')).toHaveTextContent('12 kayıt');

    const fromInput = screen.getByLabelText(tr.reports.fromLabel);
    const toInput = screen.getByLabelText(tr.reports.toLabel);
    const deviceSelect = screen.getByLabelText(tr.reports.deviceTypeLabel);

    fireEvent.change(fromInput, { target: { value: '2026-12-01' } });
    fireEvent.change(toInput, { target: { value: '2026-12-08' } });
    await user.selectOptions(deviceSelect, 'PHONE');

    // Multi-select statuses: NEW + QUOTED (matches api_contract.md 7.4 example)
    await user.click(screen.getByRole('checkbox', { name: tr.statuses.NEW }));
    await user.click(screen.getByRole('checkbox', { name: tr.statuses.QUOTED }));

    expect(await screen.findByTestId('reports-record-count')).toHaveTextContent('2 kayıt');
    expect(screen.getByText('SR-00001')).toBeInTheDocument();
    expect(screen.getByText('SR-00005')).toBeInTheDocument();
    expect(screen.queryByText('SR-00004')).not.toBeInTheDocument();

    // Clear filters restores all 12 records
    await user.click(screen.getByRole('button', { name: tr.common.clearFilters }));
    expect(await screen.findByTestId('reports-record-count')).toHaveTextContent('12 kayıt');
  });

  it('displays 0 kayıt and empty state when no requests match', async () => {
    renderWithProviders(<ReportsPage />, { initialEntries: ['/reports'] });
    await screen.findByTestId('reports-record-count');

    fireEvent.change(screen.getByLabelText(tr.reports.fromLabel), {
      target: { value: '2026-10-01' },
    });
    fireEvent.change(screen.getByLabelText(tr.reports.toLabel), {
      target: { value: '2026-10-05' },
    });

    expect(await screen.findByTestId('reports-record-count')).toHaveTextContent('0 kayıt');
    expect(screen.getByText(tr.reports.emptyTitle)).toBeInTheDocument();
  });

  it('renders 400 VALIDATION field errors directly under the corresponding filter field', async () => {
    renderWithProviders(<ReportsPage />, { initialEntries: ['/reports'] });
    await screen.findByTestId('reports-record-count');

    fireEvent.change(screen.getByLabelText(tr.reports.fromLabel), {
      target: { value: '2026-12-15' },
    });
    fireEvent.change(screen.getByLabelText(tr.reports.toLabel), {
      target: { value: '2026-12-01' },
    });

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveAttribute('id', 'report-to-error');
    expect(screen.getByLabelText(tr.reports.toLabel)).toHaveAttribute(
      'aria-describedby',
      'report-to-error'
    );
  });
});
