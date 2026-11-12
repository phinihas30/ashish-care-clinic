import type { Doctor, ServiceItem } from '../types';

export const services: ServiceItem[] = [
  {
    title: 'In-person visits',
    description: 'Meet your local general physician face to face at Ashish Care in Humnabad.',
    icon: 'stethoscope',
  },
  {
    title: 'WhatsApp requests',
    description: 'Send a preferred date and time to the clinic using a prefilled WhatsApp message.',
    icon: 'brain',
  },
  {
    title: 'Clinic confirmation',
    description: 'Confirm the appointment time before travelling. The consultation fee is ₹200.',
    icon: 'shield',
  },
  {
    title: 'Appointment requests',
    description: 'Send your preferred appointment time to the clinic and wait for confirmation on WhatsApp.',
    icon: 'calendar',
  },
];

export const specializations = [
  'General Physician',
];

export const doctors: Doctor[] = [
  {
    id: 'dr-sujatha',
    name: 'Dr. Sujatha',
    title: 'MBBS · General Physician',
    qualification: 'MBBS (General Physician)',
    specialization: 'General Physician',
    experience: '4 years',
    fee: 200,
    languages: [],
    rating: null,
    reviews: null,
    verified: false,
    image: '/images/dr-sujatha.jpeg',
    availability: ['By appointment'],
    about:
      'Dr. Sujatha is an MBBS general physician with 4 years of experience at Namma Clinic, Government Hospital. At Ashish Care, patients can request an in-person visit for general health concerns and confirm appointment availability with the clinic.',
    registration: 'To be confirmed',
    location: 'Near TMC Garden, behind Old Degree College, Shivnagar Colony, Humnabad',
  },
];

export const faqs = [
  {
    question: 'Can I book a consultation without creating an account?',
    answer:
      'Yes. You can request an appointment without an account. The clinic must confirm your preferred time before the visit is booked.',
  },
  {
    question: 'Are Dr. Sujatha’s credentials listed?',
    answer:
      'Dr. Sujatha is listed as MBBS (General Physician). Please contact the clinic for her medical registration details.',
  },
  {
    question: 'How do I confirm an appointment?',
    answer:
      'Submit the booking form, pay using the clinic QR, then send the payment screenshot to the clinic through WhatsApp. The clinic will check the payment and confirm your appointment in WhatsApp.',
  },
  {
    question: 'How much is a consultation?',
    answer:
      'The consultation fee is ₹200. Before paying with the PhonePe QR, check that the recipient shown in the app is the clinic’s intended account.',
  },
  {
    question: 'Can I send symptoms or medical records through WhatsApp?',
    answer:
      'Please do not send sensitive medical details or records over WhatsApp. Share them directly with the doctor during your visit.',
  },
];

export const timeSlots = [
  '09:00 AM',
  '10:00 AM',
  '11:00 AM',
  '12:00 PM',
  '02:00 PM',
  '03:00 PM',
  '04:00 PM',
  '05:00 PM',
];
