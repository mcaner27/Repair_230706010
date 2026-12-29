const { test, expect } = require('@playwright/test');
const { API, as, loginAs, deleteRequestsOfDevice } = require('../helpers');

const SERVICE_EMPLOYEE = as('SERVICE_EMPLOYEE', 1); // Ayşe Demir
const TECHNICIAN = as('TECHNICIAN', 3); // Emre Yılmaz
const CUSTOMER = as('CUSTOMER', 1); // Ali Kara
const serial = `SN-REQ-${Date.now()}`;

test.afterAll(() => deleteRequestsOfDevice(serial));

const numbers = (scope) => scope.getByRole('link', { name: /^SR-\d+$/ }).allTextContents();

test('TC-30 FR-02, FR-08: the screens list exactly what the API returns', async ({ page, request }) => {
  const read = async (path) => (await request.get(API + path, { headers: SERVICE_EMPLOYEE })).json();
  await loginAs(page, /Servis Görevlisi/, 'Ayşe Demir');

  await test.step('FR-02 AC4: only NEW requests, oldest first, with device and fault description', async () => {
    const expected = await read('/requests?status=NEW&sort=oldest');
    await page.goto('/service/new-requests');
    await expect(page.locator('tbody tr')).toHaveCount(expected.length);
    expect(await numbers(page.locator('tbody'))).toEqual(expected.map((r) => r.requestNo));
    for (const [i, r] of expected.entries()) {
      await expect(page.locator('tbody tr').nth(i)).toContainText(r.device.model);
      await expect(page.locator('tbody tr').nth(i)).toContainText(r.faultDescription);
    }
  });

  await test.step('FR-02 AC1: only technicians can be chosen', async () => {
    const technicians = await read('/users?role=TECHNICIAN');
    await page.getByRole('button', { name: 'Teknisyen Ata' }).first().click();
    const choices = page.getByRole('dialog').getByRole('radio');
    await expect(choices).toHaveCount(technicians.length);
    for (const t of technicians) await expect(page.getByRole('dialog').getByRole('radio', { name: t.fullName })).toBeVisible();
    await page.getByRole('button', { name: 'Vazgeç' }).click();
  });

  await test.step('FR-08: open requests of a technician and quotations waiting for a decision', async () => {
    await page.goto('/dashboard');
    await page.getByLabel('Teknisyen Seçin').selectOption('3');
    const tables = page.locator('table');
    const open = await read('/reports/open-requests?technicianId=3');
    const pending = await read('/reports/pending-quotations');
    await expect(tables.nth(0).locator('tbody tr')).toHaveCount(open.length);
    expect(await numbers(tables.nth(0))).toEqual(open.map((r) => r.requestNo));
    expect(await numbers(tables.nth(1))).toEqual(pending.map((q) => q.requestNo));
    for (const table of [tables.nth(0), tables.nth(1)]) {
      for (const column of ['Müşteri', 'Cihaz', 'Teklif Tutarı', 'Teklif Tarihi']) {
        await expect(table.getByRole('columnheader', { name: column })).toBeVisible();
      }
    }
  });
});

test('TC-31 FR-01, FR-05, FR-07, FR-09: required fields and roles are checked on the screens', async ({ page }) => {
  const sent = [];
  page.on('request', (r) => { if (r.method() === 'POST') sent.push(r.url()); });

  await test.step('FR-01 AC2: no request without a fault description', async () => {
    await loginAs(page, /Müşteri/, 'Ali Kara');
    await page.goto('/customer/new');
    await page.getByRole('radio', { name: /Telefon/ }).click();
    await page.getByRole('button', { name: 'İleri' }).click();
    await page.fill('#wizard-brand', 'Test');
    await page.fill('#wizard-model', 'Model');
    await page.fill('#wizard-serial', serial);
    await page.getByRole('button', { name: 'İleri' }).click();
    await page.fill('#wizard-fault', '   ');
    await page.getByRole('button', { name: 'İleri' }).click();
    await expect(page.getByText('Arıza açıklaması boş olamaz.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Talebi Oluştur' })).toHaveCount(0);
  });

  await test.step('FR-09 AC4: a customer cannot open the report', async () => {
    await expect(page.getByRole('link', { name: 'Raporlar' })).toHaveCount(0);
    await page.goto('/reports');
    await expect(page.getByRole('heading', { name: 'Talep Raporları' })).toHaveCount(0);
  });

  await test.step('FR-05 AC4: the customer sees all five quotation fields before deciding', async () => {
    await loginAs(page, /Müşteri/, 'Deniz Arslan');
    await page.goto('/requests/4');
    for (const value of [/650,00/, /1\.450,00/, /2\.100,00/, /3 gün/, /16\.12\.2026/]) {
      await expect(page.getByText(value).first()).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Teklifi Kabul Et' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Reddet/ })).toBeVisible();
  });

  await test.step('FR-07 AC2: no delivery without the name of the person who receives the device', async () => {
    await loginAs(page, /Servis Görevlisi/, 'Ayşe Demir');
    await page.goto('/requests/9');
    await page.getByRole('button', { name: 'Teslim Et' }).first().click();
    await page.fill('#delivery-received-by', '  ');
    await page.getByRole('button', { name: 'Teslimatı Onayla' }).click();
    await expect(page.getByText('Teslim alan kişinin adı zorunludur.', { exact: true })).toBeVisible();
  });

  expect(sent, 'nothing was sent to the API').toHaveLength(0);
});

test('TC-32 FR-05, BR-02: a rejected quotation closes the request for good', async ({ page, request }) => {
  const post = (path, headers, data) => request.post(API + path, { headers, data });
  const created = await post('/requests', CUSTOMER, {
    faultDescription: 'Ekran açılmıyor',
    device: { deviceType: 'PHONE', brand: 'Test', model: 'Model', serialNumber: serial },
  });
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  await post(`/requests/${id}/assignment`, SERVICE_EMPLOYEE, { technicianId: 3 });
  await post(`/requests/${id}/examination`, TECHNICIAN, { diagnosis: 'Ekran arızalı' });
  await post(`/requests/${id}/quotation`, TECHNICIAN, {
    labourCost: 100, partsCost: 0, estimatedDays: 1, validUntil: '2099-12-31',
  });

  await loginAs(page, /Müşteri/, 'Ali Kara');
  await page.goto(`/requests/${id}`);
  await page.getByRole('button', { name: /Reddet/ }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: /Reddet/ }).click();
  await expect(page.getByText('Kapatıldı (Teklif Reddedildi)').first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Teklifi Kabul Et' })).toHaveCount(0);

  const detail = await (await request.get(`${API}/requests/${id}`, { headers: CUSTOMER })).json();
  expect(detail.status).toBe('CLOSED');
  expect(detail.quotation.decision).toBe('REJECTED');
  expect(detail.quotation.decidedAt).toBeTruthy();

  const again = await post(`/requests/${id}/quotation/decision`, CUSTOMER, { decision: 'ACCEPTED' });
  expect([again.status(), (await again.json()).code]).toEqual([409, 'BR-05']);
  const repair = await post(`/requests/${id}/repair`, TECHNICIAN);
  expect([repair.status(), (await repair.json()).code]).toEqual([409, 'BR-01']);
});

test('TC-33 FR-09, FR-10: the report page combines the filters and counts the rows', async ({ page }) => {
  await loginAs(page, /Teknisyen/, 'Emre Yılmaz');
  await page.goto('/reports');
  const count = page.getByTestId('reports-record-count');
  const rows = page.locator('tbody tr');
  const expectRows = async (n) => {
    await expect(count).toHaveText(`${n} kayıt`);
    await expect(rows).toHaveCount(n);
  };

  await page.fill('#report-from', '2026-11-20');
  await page.fill('#report-to', '2026-11-30');
  await page.locator('label', { hasText: 'Teslim Edildi' }).click(); // the checkbox itself is visually hidden
  await page.locator('#report-device-type').selectOption('APPLIANCE');
  await expectRows(1);
  await expect(rows.first()).toContainText('SR-00010');

  await page.fill('#report-from', '1990-01-01');
  await page.fill('#report-to', '1990-01-01');
  await expectRows(0);

  await page.fill('#report-from', '2026-12-02');
  await page.fill('#report-to', '2026-12-01');
  await expect(page.locator('#report-to')).toHaveAttribute('aria-invalid', 'true');
});

test('TC-34 T-20: a failed request shows an error and can be repeated', async ({ page }) => {
  await loginAs(page, /Servis Görevlisi/, 'Ayşe Demir');
  await page.route('**/api/requests?**', (route) => route.abort());
  await page.goto('/service/new-requests');
  await expect(page.getByRole('button', { name: 'Tekrar Dene' })).toBeVisible({ timeout: 20_000 });
  await page.unroute('**/api/requests?**');
  await page.getByRole('button', { name: 'Tekrar Dene' }).click();
  await expect(page.locator('tbody tr').first()).toBeVisible();
});
