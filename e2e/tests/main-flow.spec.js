const { execFileSync } = require('node:child_process');
const { test, expect } = require('@playwright/test');

const API = 'http://localhost:8080/api';
const SERVICE_EMPLOYEE = { 'X-User-Role': 'SERVICE_EMPLOYEE', 'X-User-Id': '1' };
const serial = `SN-E2E-${Date.now()}`;

/** The API never deletes records, so the test removes its own request and device with SQL. */
test.afterAll(() => {
  const requests = `SELECT r.request_id FROM service_request r JOIN device d ON d.device_id = r.device_id
                    WHERE d.serial_number = '${serial}'`;
  const quotations = `SELECT quotation_id FROM quotation WHERE request_id IN (${requests})`;
  const sql = `SET NOCOUNT ON; SET XACT_ABORT ON; BEGIN TRAN;
    DELETE FROM delivery WHERE request_id IN (${requests});
    DELETE FROM repair WHERE quotation_id IN (${quotations});
    DELETE FROM quotation WHERE request_id IN (${requests});
    DELETE FROM service_request WHERE request_id IN (${requests});
    DELETE FROM device WHERE serial_number = '${serial}';
    COMMIT;`;
  execFileSync('sqlcmd', ['-S', 'localhost', '-E', '-C', '-I', '-b', '-d', 'TechnicalServiceDB', '-Q', sql]);
});

test('TC-28 FR-01..FR-07: a request goes from submission to delivery', async ({ page, request }) => {
  const button = (name) => page.getByRole('button', { name });
  let id;
  let requestNo;

  const loginAs = async (role, name) => {
    await page.goto('/login');
    await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
    await page.goto('/login');
    await button(role).first().click();
    await button(name).click();
    await page.waitForURL((url) => !url.pathname.includes('login'));
  };
  const openRequest = async () => {
    await page.goto(`/requests/${id}`);
    await expect(page.getByText(requestNo).first()).toBeVisible();
  };
  const expectStatus = async (status) => {
    await expect.poll(async () => {
      const response = await request.get(`${API}/requests/${id}`, { headers: SERVICE_EMPLOYEE });
      return (await response.json()).status;
    }).toBe(status);
  };

  await test.step('FR-01 customer submits a request after confirming the summary', async () => {
    const submissions = [];
    page.on('request', (r) => {
      if (r.method() === 'POST' && r.url() === `${API}/requests`) submissions.push(r);
    });
    await loginAs(/Müşteri/, /Ali Kara/);
    await page.goto('/customer/new');
    await page.getByRole('radio', { name: /Telefon/ }).click();
    await button('İleri').click();
    await page.fill('#wizard-brand', 'Test');
    await page.fill('#wizard-model', 'Model Ğ1');
    await page.fill('#wizard-serial', serial);
    await button('İleri').click();
    await page.fill('#wizard-fault', 'Ekran çalışmıyor, ığüşöç');
    await button('İleri').click();
    await expect(button('Talebi Oluştur')).toBeVisible();
    await page.waitForTimeout(500);
    expect(submissions, 'nothing is sent before the summary is confirmed (REPAIR-85)').toHaveLength(0);

    const created = page.waitForResponse((r) => r.request().method() === 'POST' && r.url() === `${API}/requests`);
    await button('Talebi Oluştur').click();
    const response = await created;
    expect(response.status()).toBe(201);
    ({ id, requestNo } = await response.json());
    await expectStatus('NEW');
  });

  await test.step('FR-02 service employee assigns a technician', async () => {
    await loginAs(/Servis Görevlisi/, /Ayşe Demir/);
    await openRequest();
    await button('Teknisyen Ata').first().click();
    await page.getByRole('radio', { name: /Emre Yılmaz/ }).click();
    await button('Atamayı Tamamla').click();
    await expectStatus('ASSIGNED');
  });

  await test.step('FR-03 technician records the diagnosis', async () => {
    await loginAs(/Teknisyen/, /Emre Yılmaz/);
    await openRequest();
    await page.fill('#tech-diagnosis', 'Ekran arızalı');
    await button('Teşhisi Kaydet').click();
    await expectStatus('UNDER_INSPECTION');
  });

  await test.step('FR-04 technician sends a quotation and cannot start the repair yet (BR-01)', async () => {
    await page.fill('#quote-labour', '500.50');
    await page.fill('#quote-parts', '1000');
    await page.fill('#quote-days', '2');
    await button('Teklifi Gönder').click();
    await expectStatus('QUOTED');
    await openRequest();
    await expect(button('Onarımı Başlat')).toHaveCount(0);
  });

  await test.step('FR-05 customer accepts the quotation', async () => {
    await loginAs(/Müşteri/, /Ali Kara/);
    await openRequest();
    await expect(page.getByText(/1\.500,50/).first()).toBeVisible();
    await button('Teklifi Kabul Et').click();
    await page.getByRole('alertdialog').getByRole('button').last().click();
    await expectStatus('APPROVED');
  });

  await test.step('FR-06 technician repairs the device', async () => {
    await loginAs(/Teknisyen/, /Emre Yılmaz/);
    await openRequest();
    await button('Onarımı Başlat').click();
    await expectStatus('IN_REPAIR');
    await page.fill('#tech-work-performed', 'Ekran değiştirildi');
    await button('Onarımı Tamamla').click();
    await expectStatus('REPAIRED');
  });

  await test.step('FR-07 service employee delivers the device', async () => {
    await loginAs(/Servis Görevlisi/, /Ayşe Demir/);
    await openRequest();
    await button('Teslim Et').first().click();
    await page.fill('#delivery-received-by', 'Ali Kara');
    await button('Teslimatı Onayla').click();
    await expectStatus('DELIVERED');
  });

  await test.step('Public tracking shows the delivered request', async () => {
    await page.goto('/');
    const fields = page.locator('main input');
    await fields.nth(0).fill(requestNo);
    await fields.nth(1).fill('0532 111 00 01');
    await button('Durumu Sorgula').click();
    await expect(page.getByText('Teslim Edildi').first()).toBeVisible();
  });
});
