import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetMockStore } from '@/api/mockServer';
import { getSessionUser, setSessionUser } from '@/api/sessionStore';
import { tr } from '@/i18n/tr';
import { LoginPage } from '@/pages/LoginPage';
import { renderWithProviders } from '@/test/testUtils';

describe('LoginPage role selection', () => {
  beforeEach(() => {
    resetMockStore();
    setSessionUser(null);
  });

  it('renders three role cards and loads matching users when a role is selected', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { initialEntries: ['/login'] });

    const customerBtn = screen.getByRole('button', { name: new RegExp(tr.roles.CUSTOMER) });
    const serviceBtn = screen.getByRole('button', { name: new RegExp(tr.roles.SERVICE_EMPLOYEE) });
    const techBtn = screen.getByRole('button', { name: new RegExp(tr.roles.TECHNICIAN) });

    expect(customerBtn).toHaveAttribute('aria-pressed', 'false');
    expect(serviceBtn).toHaveAttribute('aria-pressed', 'false');
    expect(techBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(techBtn);
    expect(techBtn).toHaveAttribute('aria-pressed', 'true');

    expect(await screen.findByText('Emre Yılmaz')).toBeInTheDocument();
    expect(screen.getByText('Zeynep Kaya')).toBeInTheDocument();
    expect(screen.getByText('Mert Aydın')).toBeInTheDocument();

    await user.click(serviceBtn);
    expect(serviceBtn).toHaveAttribute('aria-pressed', 'true');
    expect(techBtn).toHaveAttribute('aria-pressed', 'false');

    expect(await screen.findByText('Ayşe Demir')).toBeInTheDocument();
    expect(screen.getByText('Burak Şahin')).toBeInTheDocument();
  });

  it('stores the chosen user in session when clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { initialEntries: ['/login'] });

    await user.click(screen.getByRole('button', { name: new RegExp(tr.roles.TECHNICIAN) }));
    const emreButton = await screen.findByRole('button', { name: /Emre Yılmaz/ });
    await user.click(emreButton);

    expect(getSessionUser()).toEqual({
      id: 3,
      fullName: 'Emre Yılmaz',
      role: 'TECHNICIAN',
    });
  });
});
