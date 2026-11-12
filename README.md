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
- No website account, API, payment upload, or payment status tracking

## Run locally

```bash
npm install
npm run dev
```

Then open http://127.0.0.1:4173 in your browser.

## Local appointment workflow

1. Complete the appointment form and review the preferred date, time, and patient details.
2. Scan the supplied payment QR. Before paying, verify the recipient and ₹200 amount in your payment app; do not proceed if they do not match the clinic's instructions.
3. Select **Open WhatsApp to send request & screenshot**. Review the prefilled details, attach the payment screenshot manually, and press Send.
4. The clinic checks its bank/UPI account and confirms the appointment directly in WhatsApp. The selected date and time are requests until the clinic replies.

The website does not save appointment details, receive screenshots, process payments, or display payment/confirmation status. The WhatsApp message is sent only after the patient reviews and sends it. Do not send symptoms or medical records through WhatsApp.

## Enable WhatsApp booking

The clinic WhatsApp number defaults to `+91 93530 14895`. WhatsApp opens a prefilled appointment request; the patient must review it, attach the payment screenshot, and send it. The clinic confirms the appointment time there. The message does not include medical information.

To change the number, set `VITE_WHATSAPP_NUMBER` to the clinic's full international number in digits only (country code included, without `+`, spaces, or punctuation).

## Payment and production limitations

Payment and appointment confirmation happen outside the website through the clinic's payment app and WhatsApp. The QR recipient and amount must be verified by the clinic before use. Verify the displayed medical registration number with the clinic or relevant medical council.

## Production build

```bash
npm run build
```

To preview the production build locally, run:

```bash
npm run preview
```

The booking flow is static and does not require an appointment API. The optional local API tests can be run with:

```bash
npm test
```
