import { beforeEach, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { resetMockStore } from '@/api/mockServer';
import { setSessionUser } from '@/api/sessionStore';
import { NewRequestsQueuePage } from '@/pages/NewRequestsQueuePage';
import { renderWithProviders } from '@/test/testUtils';

beforeEach(() => {
  resetMockStore();
  setSessionUser({ id: 1, fullName: 'Ayşe Demir', role: 'SERVICE_EMPLOYEE' });
});

it('TC-29 FR-02 AC4: the review list shows number, device and fault description, oldest first', async () => {
  renderWithProviders(<NewRequestsQueuePage />, { initialEntries: ['/service/new-requests'] });

  const links = await screen.findAllByRole('link', { name: /^SR-\d{5}$/ });
  expect(links.map((link) => link.textContent)).toEqual(['SR-00001', 'SR-00012']);
  expect(screen.getByText('Samsung Galaxy S23')).toBeInTheDocument();
  expect(screen.getByText(/Ekran titriyor ve alt yarıda dokunmatik tepki vermiyor/)).toBeInTheDocument();
});
