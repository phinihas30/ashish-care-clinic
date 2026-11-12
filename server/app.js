import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { z } from 'zod';

const clinicDoctor = {
  id: 'dr-sujatha',
  name: 'Dr. Sujatha',
  fee: 200,
};

const allowedTimes = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
];

const createAppointmentSchema = z.object({
  doctorId: z.literal(clinicDoctor.id),
  consultationType: z.literal('In-person consultation'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
    const parsedDate = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === value;
  }),
  time: z.enum(allowedTimes),
  patientName: z.string().trim().min(2).max(100),
  phone: z.string().transform((value) => value.replace(/\D/g, '')).refine((value) => /^\d{10}$/.test(value)),
  email: z.string().trim().email().or(z.literal('')).optional(),
  city: z.string().trim().min(2).max(100),
});

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultDataFile = path.resolve(serverDirectory, '..', 'server-data', 'appointments.json');
const defaultPaymentProofDirectory = path.resolve(serverDirectory, '..', 'server-data', 'payment-proofs');
const proofExtensions = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const paymentProofUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, parts: 1 },
});

const hasValidImageSignature = (mimeType, buffer) => {
  if (mimeType === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  }
  return false;
};

export function createApp({
  dataFile = defaultDataFile,
  paymentProofDirectory = defaultPaymentProofDirectory,
} = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  const readAppointments = () => {
    mkdirSync(path.dirname(dataFile), { recursive: true });
    try {
      const store = JSON.parse(readFileSync(dataFile, 'utf8'));
      if (!Array.isArray(store.appointments)) {
        throw new Error('Appointment data file has an invalid format.');
      }
      return store.appointments;
    } catch (error) {
      if (error.code === 'ENOENT') {
        writeFileSync(dataFile, JSON.stringify({ appointments: [] }, null, 2));
        return [];
      }
      throw error;
    }
  };

  const writeAppointments = (appointments) => {
    const temporaryFile = `${dataFile}.${process.pid}.tmp`;
    writeFileSync(temporaryFile, JSON.stringify({ appointments }, null, 2));
    renameSync(temporaryFile, dataFile);
  };

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok', mode: 'local-demo' });
  });

  app.get('/api/appointments', (_request, response, next) => {
    try {
      response.json(readAppointments());
    } catch (error) {
      next(error);
    }
  });

  app.get('/api/appointments/:id', (request, response, next) => {
    try {
      const appointment = readAppointments().find((item) => item.id === request.params.id);
      if (!appointment) {
        return response.status(404).json({ error: 'Appointment not found.' });
      }
      return response.json(appointment);
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/appointments', (request, response, next) => {
    try {
      const result = createAppointmentSchema.safeParse(request.body);
      if (!result.success) {
        return response.status(400).json({ error: 'Please provide valid appointment details.' });
      }

      const input = result.data;
      const appointment = {
        id: `APT-${randomUUID().slice(0, 8).toUpperCase()}`,
        doctorId: clinicDoctor.id,
        doctorName: clinicDoctor.name,
        consultationType: input.consultationType,
        date: input.date,
        time: input.time,
        patientName: input.patientName,
        phone: input.phone,
        email: input.email || 'not provided',
        city: input.city,
        status: 'Awaiting payment',
        paymentStatus: 'Pending',
        paymentProofMimeType: null,
        paymentProofUploadedAt: null,
        amount: clinicDoctor.fee,
        createdAt: new Date().toISOString(),
      };

      const appointments = readAppointments();
      appointments.unshift(appointment);
      writeAppointments(appointments);
      return response.status(201).json(appointment);
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/appointments/:id/payment-proof', paymentProofUpload.single('paymentProof'), (request, response, next) => {
    try {
      const appointments = readAppointments();
      const appointment = appointments.find((item) => item.id === request.params.id);
      if (!appointment) {
        return response.status(404).json({ error: 'Appointment not found.' });
      }
      if (!request.file || !hasValidImageSignature(request.file.mimetype, request.file.buffer)) {
        return response.status(400).json({ error: 'Upload a valid PNG, JPEG, or WebP payment screenshot.' });
      }
      if (appointment.status !== 'Awaiting payment' || !['Pending', 'Rejected'].includes(appointment.paymentStatus)) {
        return response.status(409).json({ error: 'This appointment is not awaiting a payment screenshot.' });
      }

      const previousMimeType = appointment.paymentProofMimeType;
      const extension = proofExtensions[request.file.mimetype];
      mkdirSync(paymentProofDirectory, { recursive: true });
      writeFileSync(path.join(paymentProofDirectory, `${appointment.id}.${extension}`), request.file.buffer);

      appointment.paymentStatus = 'Proof submitted';
      appointment.status = 'Awaiting payment verification';
      appointment.paymentProofMimeType = request.file.mimetype;
      appointment.paymentProofUploadedAt = new Date().toISOString();
      delete appointment.paymentReviewNote;
      writeAppointments(appointments);
      if (previousMimeType && previousMimeType !== request.file.mimetype) {
        const previousExtension = proofExtensions[previousMimeType];
        if (previousExtension) {
          const previousProof = path.join(paymentProofDirectory, `${appointment.id}.${previousExtension}`);
          if (existsSync(previousProof)) {
            unlinkSync(previousProof);
          }
        }
      }
      return response.json(appointment);
    } catch (error) {
      return next(error);
    }
  });

  app.get('/api/appointments/:id/payment-proof', (request, response, next) => {
    try {
      const appointment = readAppointments().find((item) => item.id === request.params.id);
      const extension = appointment && proofExtensions[appointment.paymentProofMimeType];
      if (!appointment || !extension) {
        return response.status(404).json({ error: 'Payment screenshot not found.' });
      }
      const proofPath = path.join(paymentProofDirectory, `${appointment.id}.${extension}`);
      if (!existsSync(proofPath)) {
        return response.status(404).json({ error: 'Payment screenshot not found.' });
      }
      return response
        .type(appointment.paymentProofMimeType)
        .set('Cache-Control', 'no-store')
        .send(readFileSync(proofPath));
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/appointments/:id/approve-payment-proof', (request, response, next) => {
    try {
      const appointments = readAppointments();
      const appointment = appointments.find((item) => item.id === request.params.id);
      if (!appointment) {
        return response.status(404).json({ error: 'Appointment not found.' });
      }
      if (appointment.paymentStatus !== 'Proof submitted') {
        return response.status(409).json({ error: 'Review a submitted payment screenshot before approving it.' });
      }

      appointment.paymentStatus = 'Proof approved';
      appointment.status = 'Awaiting doctor confirmation';
      appointment.paymentProofApprovedAt = new Date().toISOString();
      delete appointment.paymentReviewNote;
      writeAppointments(appointments);
      return response.json(appointment);
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/appointments/:id/reject-payment', (request, response, next) => {
    try {
      const appointments = readAppointments();
      const appointment = appointments.find((item) => item.id === request.params.id);
      if (!appointment) {
        return response.status(404).json({ error: 'Appointment not found.' });
      }
      if (appointment.paymentStatus !== 'Proof submitted') {
        return response.status(409).json({ error: 'Only a submitted payment screenshot can be rejected.' });
      }

      appointment.paymentStatus = 'Rejected';
      appointment.status = 'Awaiting payment';
      appointment.paymentReviewNote = 'Please upload a clearer screenshot or contact the clinic.';
      writeAppointments(appointments);
      return response.json(appointment);
    } catch (error) {
      return next(error);
    }
  });

  app.post('/api/appointments/:id/confirm', (request, response, next) => {
    try {
      const appointments = readAppointments();
      const appointment = appointments.find((item) => item.id === request.params.id);
      if (!appointment) {
        return response.status(404).json({ error: 'Appointment not found.' });
      }
      if (appointment.paymentStatus !== 'Proof approved') {
        return response.status(409).json({ error: 'Approve the payment screenshot before confirming this appointment.' });
      }
      if (appointment.status !== 'Awaiting doctor confirmation') {
        return response.status(409).json({ error: 'This appointment is not awaiting doctor confirmation.' });
      }

      appointment.status = 'Confirmed';
      appointment.confirmedAt = new Date().toISOString();
      writeAppointments(appointments);
      return response.json(appointment);
    } catch (error) {
      return next(error);
    }
  });

  app.use((error, _request, response, _next) => {
    if (error instanceof multer.MulterError && error.code === 'LIMIT_FILE_SIZE') {
      return response.status(413).json({ error: 'Payment screenshot must be 5 MB or smaller.' });
    }
    if (error instanceof multer.MulterError) {
      return response.status(400).json({ error: 'Upload one payment screenshot at a time.' });
    }
    if (error.type === 'entity.parse.failed') {
      return response.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    console.error('Local appointment API error:', error);
    return response.status(500).json({ error: 'The local appointment server encountered an error.' });
  });

  return app;
}
