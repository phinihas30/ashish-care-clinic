import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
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

const toAppointmentRequest = (appointment) => ({
  id: appointment.id,
  doctorId: appointment.doctorId,
  doctorName: appointment.doctorName,
  consultationType: appointment.consultationType,
  date: appointment.date,
  time: appointment.time,
  patientName: appointment.patientName,
  phone: appointment.phone,
  email: appointment.email,
  city: appointment.city,
  amount: appointment.amount,
  createdAt: appointment.createdAt,
});

const serverDirectory = path.dirname(fileURLToPath(import.meta.url));
const defaultDataFile = path.resolve(serverDirectory, '..', 'server-data', 'appointments.json');

export function createApp({ dataFile = defaultDataFile } = {}) {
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
      response.json(readAppointments().map(toAppointmentRequest));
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
      return response.json(toAppointmentRequest(appointment));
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
        amount: clinicDoctor.fee,
        createdAt: new Date().toISOString(),
      };

      const appointments = readAppointments();
      appointments.unshift(appointment);
      writeAppointments(appointments);
      return response.status(201).json(toAppointmentRequest(appointment));
    } catch (error) {
      return next(error);
    }
  });

  app.use((error, _request, response, _next) => {
    if (error.type === 'entity.parse.failed') {
      return response.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    console.error('Local appointment API error:', error);
    return response.status(500).json({ error: 'The local appointment server encountered an error.' });
  });

  return app;
}
