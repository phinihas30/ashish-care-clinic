export type Doctor = {
  id: string;
  name: string;
  title: string;
  qualification: string;
  specialization: string;
  experience: string;
  fee: number | null;
  languages: string[];
  rating: number | null;
  reviews: number | null;
  verified: boolean;
  image: string;
  availability: string[];
  about: string;
  registration: string;
  location: string;
};

export type Appointment = {
  id: string;
  doctorId: string;
  doctorName: string;
  consultationType: 'In-person consultation';
  date: string;
  time: string;
  patientName: string;
  phone: string;
  email: string;
  city: string;
  status: 'Awaiting payment' | 'Awaiting payment verification' | 'Awaiting doctor confirmation' | 'Confirmed';
  paymentStatus: 'Pending' | 'Proof submitted' | 'Rejected' | 'Proof approved';
  amount: number;
  createdAt: string;
  confirmedAt?: string;
  paymentProofMimeType: string | null;
  paymentProofUploadedAt: string | null;
  paymentProofApprovedAt?: string;
  paymentReviewNote?: string;
};

export type NewAppointment = Pick<
  Appointment,
  'doctorId' | 'consultationType' | 'date' | 'time' | 'patientName' | 'phone' | 'email' | 'city'
>;

export type ServiceItem = {
  title: string;
  description: string;
  icon: string;
};

