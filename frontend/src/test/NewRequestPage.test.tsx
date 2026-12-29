import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetMockStore } from '@/api/mockServer';
import { setSessionUser } from '@/api/sessionStore';
import { tr } from '@/i18n/tr';
import { NewRequestPage } from '@/pages/NewRequestPage';
import { renderWithProviders } from '@/test/testUtils';

describe('NewRequestPage multi-step form validation', () => {
  beforeEach(() => {
    resetMockStore();
    setSessionUser({ id: 1, fullName: 'Ali Kara', role: 'CUSTOMER' });
  });

  it('validates device type selection, device details, serial ASCII rule, and fault description', async () => {
    const user = userEvent.setup();
    renderWithProviders(<NewRequestPage />, { initialEntries: ['/customer/new'] });

    const nextButton = () => screen.getByRole('button', { name: tr.common.next });

    // Step 1: Cannot proceed without selecting a device type
    await user.click(nextButton());
    expect(await screen.findByText(tr.validation.deviceTypeRequired)).toBeInTheDocument();

    // Select PHONE and proceed to Step 2
    await user.click(screen.getByRole('radio', { name: tr.deviceTypes.PHONE }));
    await user.click(nextButton());

    // Step 2: Brand, Model, and Serial Number are required
    expect(await screen.findByLabelText(tr.customer.wizard.brandLabel)).toBeInTheDocument();
    await user.click(nextButton());

    expect(await screen.findByText(tr.validation.brandRequired)).toBeInTheDocument();
    expect(screen.getByText(tr.validation.modelRequired)).toBeInTheDocument();
    expect(screen.getByText(tr.validation.serialRequired)).toBeInTheDocument();

    // Reject Turkish characters in serial number (per api_contract.md 5.2)
    await user.type(screen.getByLabelText(tr.customer.wizard.brandLabel), 'Samsung');
    await user.type(screen.getByLabelText(tr.customer.wizard.modelLabel), 'Galaxy S24');
    await user.type(screen.getByLabelText(tr.customer.wizard.serialLabel), 'SN-ÇĞŞ-001');
    await user.click(nextButton());

    expect(await screen.findByText(tr.validation.serialNoTurkishChars)).toBeInTheDocument();

    // Fix serial number and advance to Step 3
    const serialInput = screen.getByLabelText(tr.customer.wizard.serialLabel);
    await user.clear(serialInput);
    await user.type(serialInput, 'SN-SAM-S24-9999');
    await user.click(nextButton());

    // Step 3: Fault description is required
    expect(await screen.findByLabelText(tr.customer.wizard.faultLabel)).toBeInTheDocument();
    await user.click(nextButton());
    expect(await screen.findByText(tr.validation.faultRequired)).toBeInTheDocument();
  });
});
