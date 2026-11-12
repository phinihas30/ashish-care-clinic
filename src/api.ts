import type { Appointment, NewAppointment } from './types';

async function request<T extends object>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (!(typeof FormData !== 'undefined' && init?.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  const response = await fetch(`/api${path}`, {
    ...init,
    headers,
  });
  const result = await response.json() as T | { error?: string };
  if (!response.ok) {
    throw new Error('error' in result && result.error ? result.error : 'The local appointment server returned an error.');
  }
  return result as T;
}

export const getAppointments = () => request<Appointment[]>('/appointments');

export const createAppointment = (appointment: NewAppointment) =>
  request<Appointment>('/appointments', {
    method: 'POST',
    body: JSON.stringify(appointment),
  });

export const uploadPaymentProof = (appointmentId: string, file: File) => {
  const body = new FormData();
  body.append('paymentProof', file, file.name);
  return request<Appointment>(`/appointments/${appointmentId}/payment-proof`, {
    method: 'POST',
    body,
  });
};

export const approvePaymentProof = (appointmentId: string) =>
  request<Appointment>(`/appointments/${appointmentId}/approve-payment-proof`, { method: 'POST' });

export const rejectPayment = (appointmentId: string) =>
  request<Appointment>(`/appointments/${appointmentId}/reject-payment`, { method: 'POST' });

export const confirmAppointment = (appointmentId: string) =>
  request<Appointment>(`/appointments/${appointmentId}/confirm`, { method: 'POST' });
