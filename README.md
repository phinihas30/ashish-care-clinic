# Ashish Care Family Clinic

A local family clinic site for in-person general physician consultations with Dr. Sujatha, MBBS, at Ashish Care in Humnabad. Built with Vite, React, TypeScript and Tailwind CSS.

## Features

- Family clinic homepage with contact details and directions
- Single-doctor profile and discovery page
- Multi-step in-person appointment request flow
- Form validation with React Hook Form and Zod
- WhatsApp click-to-chat request with a prefilled message
- ₹200 consultation fee with the supplied PhonePe QR
- Supplied Dr. Sujatha portrait
- Local Node.js API with appointments persisted on disk
- Payment screenshot upload, doctor proof review, and appointment confirmation

## Run locally

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:4173 in your browser. This starts the Vite website and the API server together. The API health check is at http://127.0.0.1:4174/api/health.

## Local appointment workflow

1. Submit an appointment; the API stores it in `server-data/appointments.json` with status **Awaiting payment**.
2. The patient scans the supplied PhonePe QR and uploads a PNG, JPEG, or WebP screenshot (up to 5 MB). The screenshot is stored in `server-data/payment-proofs`.
3. In **Doctor Dashboard**, the clinic reviews the screenshot and checks its bank/UPI account before approving or rejecting the proof. A screenshot by itself does not prove that funds settled.
4. After the proof is approved, the doctor can confirm the appointment. The patient's page refreshes its status from the API.

The supplied QR visibly names the recipient as **Phiniyas H**. Confirm that this is Ashish Care's authorized payment recipient before using the QR; patients should verify the recipient name and ₹200 amount in PhonePe before authorizing. No payment provider is connected to the website.

The doctor dashboard has no login in this local demo. Both servers bind to `127.0.0.1`; do not expose them to the internet or use them with real patient information.

## Enable WhatsApp booking

The supplied clinic contact is configured as `+91 93530 14895` in `.env.local`. WhatsApp opens a prefilled appointment request; the patient must review and send it, and the clinic must confirm the appointment time. The consultation fee is ₹200. The message does not include medical information.

For another environment, copy `.env.example` to `.env.local` and set `VITE_WHATSAPP_NUMBER` to the clinic's full international number in digits only (country code included, without `+`, spaces, or punctuation). Restart Vite after changing the value.

## Payment and production limitations

Payment screenshot approval is a local, manual review workflow—not payment-provider verification. Before a public launch, add doctor authentication, a production database, HTTPS, protected screenshot storage, patient-data protections, and live appointment availability. For real online payment verification, integrate a payment provider with server-side order creation and signed webhook verification. Medical registration details should be confirmed with the clinic.

## Production build

```bash
npm run build
```

To preview the production build locally with the appointment API, run:

```bash
npm run preview
```

This starts both local servers. A static-only website host cannot handle `/api` requests; a public deployment needs a separately hosted API and a proxy from `/api` to that API.

## Backend tests

```bash
npm test
```
