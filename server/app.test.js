import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createApp } from './app.js';

test('doctor must review an uploaded payment proof before confirming an appointment', async () => {
  const temporaryDirectory = mkdtempSync(path.join(os.tmpdir(), 'ashish-care-api-'));
  const server = createApp({
    dataFile: path.join(temporaryDirectory, 'appointments.json'),
    paymentProofDirectory: path.join(temporaryDirectory, 'payment-proofs'),
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  const apiUrl = `http://127.0.0.1:${address.port}/api`;
  const pngBytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);

  const submitProof = (id, bytes) => {
    const formData = new FormData();
    formData.append('paymentProof', new Blob([bytes], { type: 'image/png' }), 'proof.png');
    return fetch(`${apiUrl}/appointments/${id}/payment-proof`, { method: 'POST', body: formData });
  };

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
    assert.equal(created.status, 'Awaiting payment');

    const earlyConfirmResponse = await fetch(`${apiUrl}/appointments/${created.id}/confirm`, { method: 'POST' });
    assert.equal(earlyConfirmResponse.status, 409);

    const invalidProofResponse = await submitProof(created.id, Buffer.from('not an image'));
    assert.equal(invalidProofResponse.status, 400);

    const proofResponse = await submitProof(created.id, pngBytes);
    const submitted = await proofResponse.json();
    assert.equal(submitted.paymentStatus, 'Proof submitted');
    assert.equal(submitted.status, 'Awaiting payment verification');

    const proofImageResponse = await fetch(`${apiUrl}/appointments/${created.id}/payment-proof`);
    assert.equal(proofImageResponse.headers.get('content-type'), 'image/png');
    assert.deepEqual(Buffer.from(await proofImageResponse.arrayBuffer()), pngBytes);

    const rejectResponse = await fetch(`${apiUrl}/appointments/${created.id}/reject-payment`, { method: 'POST' });
    const rejected = await rejectResponse.json();
    assert.equal(rejected.paymentStatus, 'Rejected');
    assert.equal(rejected.status, 'Awaiting payment');

    const replacementProofResponse = await submitProof(created.id, pngBytes);
    assert.equal(replacementProofResponse.status, 200);

    const approvalResponse = await fetch(`${apiUrl}/appointments/${created.id}/approve-payment-proof`, { method: 'POST' });
    const approved = await approvalResponse.json();
    assert.equal(approved.paymentStatus, 'Proof approved');
    assert.equal(approved.status, 'Awaiting doctor confirmation');

    const confirmResponse = await fetch(`${apiUrl}/appointments/${created.id}/confirm`, { method: 'POST' });
    const confirmed = await confirmResponse.json();
    assert.equal(confirmed.status, 'Confirmed');

    const persistedResponse = await fetch(`${apiUrl}/appointments/${created.id}`);
    const persisted = await persistedResponse.json();
    assert.equal(persisted.status, 'Confirmed');
    assert.equal(persisted.paymentStatus, 'Proof approved');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});
