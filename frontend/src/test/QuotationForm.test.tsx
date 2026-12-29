import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuotationForm } from '@/components/technician/QuotationForm';
import { tr } from '@/i18n/tr';
import { renderWithProviders } from '@/test/testUtils';

describe('QuotationForm', () => {
  it('calculates the live total amount in Turkish currency format as labour and parts costs change', async () => {
    const user = userEvent.setup();
    renderWithProviders(<QuotationForm requestId={3} />);

    const totalEl = screen.getByTestId('quotation-live-total');
    expect(totalEl).toHaveTextContent('0,00 ₺');

    const labourInput = screen.getByLabelText(tr.technician.labourCostLabel);
    const partsInput = screen.getByLabelText(tr.technician.partsCostLabel);

    await user.clear(labourInput);
    await user.type(labourInput, '650');
    expect(totalEl).toHaveTextContent('650,00 ₺');

    await user.clear(partsInput);
    await user.type(partsInput, '1450');
    expect(totalEl).toHaveTextContent('2.100,00 ₺');

    await user.clear(labourInput);
    await user.type(labourInput, '125.5');
    await user.clear(partsInput);
    await user.type(partsInput, '74.5');
    expect(totalEl).toHaveTextContent('200,00 ₺');
  });

  it('prevents submitting a zero-total quotation and shows Turkish validation error', async () => {
    const user = userEvent.setup();
    const onSubmitSpy = vi.fn();

    renderWithProviders(
      <QuotationForm requestId={3} onSubmitOverride={onSubmitSpy} />
    );

    await user.click(screen.getByRole('button', { name: tr.technician.quotationSubmitBtn }));

    expect(await screen.findByText(tr.validation.totalMustBePositive)).toBeInTheDocument();
    expect(onSubmitSpy).not.toHaveBeenCalled();
  });

  it('submits valid quotation payload with calculated numeric values', async () => {
    const user = userEvent.setup();
    const onSubmitSpy = vi.fn();

    renderWithProviders(
      <QuotationForm requestId={3} onSubmitOverride={onSubmitSpy} />
    );

    const labourInput = screen.getByLabelText(tr.technician.labourCostLabel);
    const partsInput = screen.getByLabelText(tr.technician.partsCostLabel);
    const daysInput = screen.getByLabelText(tr.technician.estimatedDaysLabel);

    await user.clear(labourInput);
    await user.type(labourInput, '650');
    await user.clear(partsInput);
    await user.type(partsInput, '1450');
    await user.clear(daysInput);
    await user.type(daysInput, '3');

    await user.click(screen.getByRole('button', { name: tr.technician.quotationSubmitBtn }));

    expect(onSubmitSpy).toHaveBeenCalledTimes(1);
    expect(onSubmitSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        labourCost: 650,
        partsCost: 1450,
        estimatedDays: 3,
      })
    );
  });
});
