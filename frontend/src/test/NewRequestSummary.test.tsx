import { beforeEach, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { api } from '@/api';
import { resetMockStore } from '@/api/mockServer';
import { setSessionUser } from '@/api/sessionStore';
import { tr } from '@/i18n/tr';
import { NewRequestPage } from '@/pages/NewRequestPage';
import { renderWithProviders } from '@/test/testUtils';

beforeEach(() => {
  vi.restoreAllMocks();
  resetMockStore();
  setSessionUser({ id: 1, fullName: 'Ali Kara', role: 'CUSTOMER' });
});

it('TC24_FR01_requestIsCreatedOnlyAfterTheSummaryIsConfirmed', async () => {
  const createRequest = vi.spyOn(api, 'createRequest');
  const user = userEvent.setup();
  renderWithProviders(<NewRequestPage />, { initialEntries: ['/customer/new'] });
  const next = () => user.click(screen.getByRole('button', { name: tr.common.next }));

  await user.click(screen.getByRole('radio', { name: tr.deviceTypes.PHONE }));
  await next();
  await user.type(await screen.findByLabelText(tr.customer.wizard.brandLabel), 'Samsung');
  await user.type(screen.getByLabelText(tr.customer.wizard.modelLabel), 'Galaxy S24');
  await user.type(screen.getByLabelText(tr.customer.wizard.serialLabel), 'SN-TC24');
  await next();
  await user.type(await screen.findByLabelText(tr.customer.wizard.faultLabel), 'Screen is broken');
  const nextButton = screen.getByRole('button', { name: tr.common.next });
  await user.click(nextButton);

  // The summary waits for the customer; nothing has been sent yet.
  const submit = await screen.findByRole('button', { name: tr.customer.wizard.submitButton });
  // If React reuses the "next" element as the submit button, a real browser submits the form
  // with the same click. jsdom does not show that, so the element itself is checked.
  expect(submit).not.toBe(nextButton);
  expect(createRequest).not.toHaveBeenCalled();

  await user.click(submit);
  expect(await screen.findByText(tr.customer.wizard.successTitle)).toBeInTheDocument();
  expect(createRequest).toHaveBeenCalledTimes(1);
});
