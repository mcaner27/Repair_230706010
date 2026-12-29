import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { RequestStatus } from '@/types/api';

const EXPECTED_LABELS: Array<[RequestStatus, string]> = [
  ['NEW', 'Yeni'],
  ['ASSIGNED', 'Teknisyene Atandı'],
  ['UNDER_INSPECTION', 'İnceleniyor'],
  ['QUOTED', 'Teklif Verildi'],
  ['APPROVED', 'Teklif Onaylandı'],
  ['IN_REPAIR', 'Onarımda'],
  ['REPAIRED', 'Onarım Tamamlandı'],
  ['DELIVERED', 'Teslim Edildi'],
  ['CLOSED', 'Kapatıldı (Teklif Reddedildi)'],
];

describe('StatusBadge', () => {
  it.each(EXPECTED_LABELS)(
    'renders the Turkish label and data-status attribute for %s',
    (status, expectedText) => {
      const { container } = render(
        <MotionConfig reducedMotion="always">
          <StatusBadge status={status} />
        </MotionConfig>
      );

      expect(screen.getByText(expectedText)).toBeInTheDocument();
      const badge = container.querySelector(`[data-status="${status}"]`);
      expect(badge).not.toBeNull();
    }
  );

  it('applies distinct color classes for different statuses', () => {
    const { container: newContainer } = render(
      <MotionConfig reducedMotion="always">
        <StatusBadge status="NEW" />
      </MotionConfig>
    );
    const { container: closedContainer } = render(
      <MotionConfig reducedMotion="always">
        <StatusBadge status="CLOSED" />
      </MotionConfig>
    );

    const newBadge = newContainer.querySelector('[data-status="NEW"]');
    const closedBadge = closedContainer.querySelector('[data-status="CLOSED"]');

    expect(newBadge?.className).toContain('indigo');
    expect(closedBadge?.className).toContain('rose');
  });
});
