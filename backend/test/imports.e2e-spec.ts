import { readFileSync } from 'node:fs';
import { INestApplication } from '@nestjs/common';
import { App } from 'supertest/types.js';
import { MAX_FILE_BYTES } from '../src/imports/imports.controller.js';
import { GRACE, signIn, type Browser } from './sign-in.js';
import { createTestApp } from './test-app.js';

// Five booked operations from 2026-02-01 to 2026-03-20 that add up to 3434.00,
// and one that is not booked yet.
const fixture = readFileSync('test/fixtures/alior-export.json');

describe('Imports (e2e)', () => {
  let app: INestApplication<App>;
  let ada: Browser;
  const url = '/api/imports';

  const upload = (
    fields: Record<string, string>,
    { user = ada, file = fixture, name = 'bank.har' } = {},
  ) => user.post(url).field(fields).attach('file', file, name);
  const addAccount = async (openingDate: string, currency = 'PLN') => {
    const { body } = await ada
      .post('/api/accounts')
      .send({ name: currency, currency, openingBalance: '100', openingDate })
      .expect(201);
    return body.id as string;
  };
  const accounts = async () => (await ada.get('/api/accounts')).body;
  const transactions = async () => (await ada.get('/api/transactions')).body;
  const imports = async (user = ada) => (await user.get(url)).body;

  /** The fixture with its booked rows changed. */
  const edited = (change: (json: string) => string) =>
    Buffer.from(change(fixture.toString('utf8')));

  beforeEach(async () => {
    ({ app } = await createTestApp());
    ada = await signIn(app);
  });

  afterEach(async () => {
    await app.close();
  });

  it('imports a file, and adds nothing the second time', async () => {
    const accountId = await addAccount('2026-01-01');

    const { body } = await upload({ accountId }, { name: 'wyciąg.har' }).expect(
      201,
    );
    expect(body).toMatchObject({
      accountId,
      bankSchema: 'alior',
      fileName: 'wyciąg.har',
      importedCount: 5,
      duplicateCount: 0,
      skippedCount: 1,
    });
    const again = await upload({ accountId }).expect(201);
    expect(again.body).toMatchObject({ importedCount: 0, duplicateCount: 5 });

    const page = await transactions();
    expect(page.total).toBe(5);
    expect(page.items[0]).toMatchObject({
      title: 'Example Employer',
      amount: '5000.00',
      source: 'import',
      importBatchId: body.id,
    });
    expect(await imports()).toMatchObject({
      total: 2,
      items: [{ id: again.body.id }, { id: body.id }],
    });
    // Nothing is older than the start, so the account stays as it was.
    expect(await accounts()).toMatchObject([
      { openingBalance: '100.00', openingDate: '2026-01-01' },
    ]);
  });

  it('adds only the new operations of an overlapping file', async () => {
    const accountId = await addAccount('2026-01-01');
    await upload({ accountId }).expect(201);

    // One coffee has another id: a different purchase that looks the same.
    const file = edited((json) =>
      json.replaceAll('0000000000000002#', '0000000000000009#'),
    );
    const { body } = await upload({ accountId }, { file }).expect(201);

    expect(body).toMatchObject({ importedCount: 1, duplicateCount: 4 });
  });

  it("keeps today's balance when it reaches back before the start", async () => {
    const accountId = await addAccount('2026-03-18');

    const { body } = await upload({ accountId }).expect(201);

    // 100 before the import, -3334 + 3434 after it.
    expect(await accounts()).toMatchObject([
      { openingBalance: '-3334.00', openingDate: '2026-02-01' },
    ]);

    await ada.delete(`${url}/${body.id}`).expect(204);
    expect(await accounts()).toMatchObject([
      { openingBalance: '100.00', openingDate: '2026-03-18' },
    ]);
    expect((await transactions()).total).toBe(0);
    expect((await imports()).total).toBe(0);
    await ada.delete(`${url}/${body.id}`).expect(404);

    const again = await upload({ accountId }).expect(201);
    expect(again.body.importedCount).toBe(5);
  });

  it('does not move the start past a transaction that remains', async () => {
    const accountId = await addAccount('2026-03-18');
    const { body } = await upload({ accountId }).expect(201);
    await ada
      .post('/api/transactions')
      .send({
        accountId,
        title: 'Cash',
        amount: '-10',
        bookedOn: '2026-03-01',
      })
      .expect(201);

    await ada.delete(`${url}/${body.id}`).expect(204);

    expect(await accounts()).toMatchObject([
      { openingBalance: '100.00', openingDate: '2026-03-01' },
    ]);
  });

  it('creates the first account from the current balance', async () => {
    const { body } = await upload({ currentBalance: '1000' }).expect(201);

    // -2434 + 3434 = 1000
    expect(await accounts()).toMatchObject([
      {
        id: body.accountId,
        name: 'Main',
        currency: 'PLN',
        openingBalance: '-2434.00',
        openingDate: '2026-02-01',
      },
    ]);
    await upload({ currentBalance: '1000' }).expect(400);

    // Undo keeps the account, which still holds what was stated.
    await ada.delete(`${url}/${body.id}`).expect(204);
    const [account] = await accounts();
    expect(account.openingBalance).toBe('1000.00');
    expect(account.openingDate > '2026-03-20').toBe(true);

    await upload({ accountId: body.accountId }).expect(201);
    expect(await accounts()).toMatchObject([
      { openingBalance: '-2434.00', openingDate: '2026-02-01' },
    ]);
  });

  it('refuses what it cannot import, and saves nothing', async () => {
    const euro = await addAccount('2026-01-01', 'EUR');
    const accountId = await addAccount('2026-01-01');

    await upload({}).expect(400);
    await upload({ accountId, currentBalance: '1' }).expect(400);
    await upload({ accountId: euro }).expect(400);
    await ada.post(url).field({ accountId }).expect(400);
    const secret = await upload(
      { accountId },
      { file: Buffer.from('{"log": SECRET') },
    ).expect(400);
    expect(secret.text).not.toContain('SECRET');
    await upload(
      { accountId },
      { file: Buffer.from('{"log":{"entries":[]}}') },
    ).expect(400);
    // Operations of two bank accounts in one file.
    const file = edited((json) =>
      json.replace(`_${'0'.repeat(26)}_`, `_${'1'.repeat(26)}_`),
    );
    await upload({ accountId }, { file }).expect(400);
    await upload(
      { accountId },
      { file: Buffer.alloc(MAX_FILE_BYTES + 1) },
    ).expect(413);

    expect((await transactions()).total).toBe(0);
    expect((await imports()).total).toBe(0);
  });

  it("keeps another user's imports out of reach", async () => {
    const accountId = await addAccount('2026-03-18');
    const { body } = await upload({ accountId }).expect(201);
    const before = [await accounts(), await transactions(), await imports()];
    const grace = await signIn(app, GRACE);

    await upload({ accountId }, { user: grace }).expect(400);
    await grace.delete(`${url}/${body.id}`).expect(404);
    expect((await imports(grace)).total).toBe(0);
    expect([await accounts(), await transactions(), await imports()]).toEqual(
      before,
    );

    // The same file is new to the other user.
    const own = await upload({ currentBalance: '0' }, { user: grace }).expect(
      201,
    );
    expect(own.body.importedCount).toBe(5);
  });
});
