# Ashish Care Family Clinic

A local family clinic site for in-person general physician consultations with Dr. Sujatha, MBBS, at Ashish Care in Humnabad. Built with Vite, React, TypeScript and Tailwind CSS.

## Features

- Family clinic homepage with contact details and directions
- Single-doctor profile and discovery page
- Multi-step in-person appointment request flow
- Form validation with React Hook Form and Zod
- WhatsApp click-to-chat request with a prefilled message
- ₹200 consultation fee with the clinic's supplied payment QR
- Supplied Dr. Sujatha portrait
- Local Node.js API with appointment requests persisted on disk
- Manual payment screenshot sharing and clinic confirmation through WhatsApp

## Run locally

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:4173 in your browser. This starts the Vite website and the API server together. The API health check is at http://127.0.0.1:4174/api/health.

## Local appointment workflow

1. Submit the appointment request. The API saves the request on this computer in `server-data/appointments.json`.
2. Scan the supplied payment QR. Before paying, verify the recipient and ₹200 amount in your payment app; do not proceed if they do not match the clinic's instructions.
3. Open WhatsApp from the request page, attach the payment screenshot in the chat, and press Send. The website does not accept or store the screenshot or show payment status.
4. The clinic checks its bank/UPI account and confirms the appointment directly in WhatsApp. The selected date and time are requests until the clinic replies.

The website does not process or verify payments. Both local servers bind to `127.0.0.1`; do not expose them to the internet or use them with real patient information.

## Enable WhatsApp booking

The supplied clinic contact is configured as `+91 93530 14895` in `.env.local`. WhatsApp opens a prefilled appointment request; the patient must review and send it, and the clinic must confirm the appointment time. The consultation fee is ₹200. The message does not include medical information.

For another environment, copy `.env.example` to `.env.local` and set `VITE_WHATSAPP_NUMBER` to the clinic's full international number in digits only (country code included, without `+`, spaces, or punctuation). Restart Vite after changing the value.

## Payment and production limitations

Payment and appointment confirmation happen outside the website through the clinic's payment app and WhatsApp. Before a public launch, deploy a secured API, production database, HTTPS, patient-data protections, and live appointment availability. Medical registration details should be confirmed with the clinic.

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
