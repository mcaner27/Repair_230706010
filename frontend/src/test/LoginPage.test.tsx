import { beforeEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetMockStore } from '@/api/mockServer';
import { getSessionUser, setSessionUser } from '@/api/sessionStore';
import { tr } from '@/i18n/tr';
import { LoginPage } from '@/pages/LoginPage';
import { renderWithProviders } from '@/test/testUtils';

const roleTab = (role: keyof typeof tr.roles) => screen.getByRole('button', { name: tr.roles[role] });

describe('LoginPage', () => {
  beforeEach(() => {
    resetMockStore();
    setSessionUser(null);
  });

  it('shows three roles and loads the matching users when a role is selected', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { initialEntries: ['/login'] });

    expect(roleTab('CUSTOMER')).toHaveAttribute('aria-pressed', 'true');
    expect(roleTab('SERVICE_EMPLOYEE')).toHaveAttribute('aria-pressed', 'false');
    expect(roleTab('TECHNICIAN')).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByRole('option', { name: 'Ali Kara' })).toBeInTheDocument();

    await user.click(roleTab('TECHNICIAN'));
    expect(roleTab('TECHNICIAN')).toHaveAttribute('aria-pressed', 'true');
    expect(roleTab('CUSTOMER')).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByRole('option', { name: 'Emre Yılmaz' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Zeynep Kaya' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Mert Aydın' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: 'Ali Kara' })).not.toBeInTheDocument();

    await user.click(roleTab('SERVICE_EMPLOYEE'));
    expect(roleTab('TECHNICIAN')).toHaveAttribute('aria-pressed', 'false');
    expect(await screen.findByRole('option', { name: 'Ayşe Demir' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Burak Şahin' })).toBeInTheDocument();
  });

  it('stores the chosen user in the session on submit', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { initialEntries: ['/login'] });

    await user.click(roleTab('TECHNICIAN'));
    await screen.findByRole('option', { name: 'Emre Yılmaz' });
    await user.selectOptions(screen.getByLabelText(tr.login.userLabel), 'Emre Yılmaz');
    expect(getSessionUser()).toBeNull();
    await user.click(screen.getByRole('button', { name: tr.login.submitButton }));

    expect(getSessionUser()).toEqual({ id: 3, fullName: 'Emre Yılmaz', role: 'TECHNICIAN' });
  });

  it('asks for a user when none is selected, also after the role changes', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginPage />, { initialEntries: ['/login'] });

    await screen.findByRole('option', { name: 'Ali Kara' });
    await user.selectOptions(screen.getByLabelText(tr.login.userLabel), 'Ali Kara');
    await user.click(roleTab('TECHNICIAN'));
    await screen.findByRole('option', { name: 'Emre Yılmaz' });
    await user.click(screen.getByRole('button', { name: tr.login.submitButton }));

    expect(screen.getByRole('alert')).toHaveTextContent('Bir kullanıcı seçin.');
    expect(getSessionUser()).toBeNull();
  });
});
