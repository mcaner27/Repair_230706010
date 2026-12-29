const { execFileSync } = require('node:child_process');

const API = 'http://localhost:8080/api';
const as = (role, id) => ({ 'X-User-Role': role, 'X-User-Id': String(id) });

/** Opens the login page as a new visitor and signs in with a role and a name. */
async function loginAs(page, role, name) {
  await page.goto('/login');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.goto('/login');
  await page.getByRole('button', { name: role }).first().click();
  await page.getByLabel('Kullanıcı').selectOption({ label: name });
  await page.getByRole('button', { name: 'Giriş Yap' }).click();
  await page.waitForURL((url) => !url.pathname.includes('login'));
}

/** The API never deletes records, so a test removes its own request and device with SQL. */
function deleteRequestsOfDevice(serial) {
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
}

module.exports = { API, as, loginAs, deleteRequestsOfDevice };
