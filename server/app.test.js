import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from './app.js';

test('appointment requests are saved without payment or confirmation status', async () => {
  const temporaryDirectory = mkdtempSync(path.join(os.tmpdir(), 'ashish-care-api-'));
  const dataFile = path.join(temporaryDirectory, 'appointments.json');
  writeFileSync(dataFile, JSON.stringify({
    appointments: [{
      id: 'legacy',
      doctorId: 'dr-sujatha',
      doctorName: 'Dr. Sujatha',
      consultationType: 'In-person consultation',
      date: '2026-11-14',
      time: '11:00 AM',
      patientName: 'Legacy Patient',
      phone: '9353014895',
      email: '',
      city: 'Humnabad',
      amount: 200,
      createdAt: '2026-11-12T00:00:00.000Z',
      status: 'Confirmed',
      paymentStatus: 'Proof approved',
      paymentProofMimeType: 'image/png',
    }],
  }));
  const server = createApp({ dataFile }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const apiUrl = `http://127.0.0.1:${address.port}/api`;

  try {
    const invalidResponse = await fetch(`${apiUrl}/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doctorId: 'dr-sujatha',
        consultationType: 'In-person consultation',
        date: '2026-11-14',
        time: '11:00 AM',
        patientName: 'Test Patient',
        phone: '123',
        email: '',
        city: 'Humnabad',
      }),
    });
    assert.equal(invalidResponse.status, 400);

    const createResponse = await fetch(`${apiUrl}/appointments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        doctorId: 'dr-sujatha',
        consultationType: 'In-person consultation',
        date: '2026-11-14',
        time: '11:00 AM',
        patientName: 'Test Patient',
        phone: '93530 14895',
        email: '',
        city: 'Humnabad',
        amount: 1,
      }),
    });
    assert.equal(createResponse.status, 201);
    const created = await createResponse.json();
    assert.equal(created.amount, 200);
    assert.equal(created.phone, '9353014895');
    assert.equal('status' in created, false);
    assert.equal('paymentStatus' in created, false);

    const listResponse = await fetch(`${apiUrl}/appointments`);
    const appointments = await listResponse.json();
    assert.equal(appointments.length, 2);
    assert.equal('paymentStatus' in appointments[0], false);
    assert.equal('paymentProofMimeType' in appointments[0], false);

    const detailResponse = await fetch(`${apiUrl}/appointments/legacy`);
    const legacyAppointment = await detailResponse.json();
    assert.equal('status' in legacyAppointment, false);
    assert.equal('paymentStatus' in legacyAppointment, false);

    const removedUploadResponse = await fetch(`${apiUrl}/appointments/${created.id}/payment-proof`, {
      method: 'POST',
    });
    assert.equal(removedUploadResponse.status, 404);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
