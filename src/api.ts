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
  const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
  if (!contentType.includes('application/json') && !contentType.includes('+json')) {
    const reason = response.status === 404
      ? 'The appointment API endpoint was not found'
      : 'The appointment API returned a non-JSON response';
    throw new Error(`${reason} (HTTP ${response.status}). Make sure the API server is running and connected to this website.`);
  }

  let result: unknown;
  try {
    result = await response.json();
  } catch {
    throw new Error('The appointment API returned invalid JSON. Please try again or contact the clinic.');
  }

  if (!response.ok) {
    const apiError = result !== null && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
      ? result.error
      : null;
    throw new Error(apiError ?? 'The appointment server returned an error.');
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
