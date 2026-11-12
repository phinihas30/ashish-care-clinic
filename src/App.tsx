import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowRight,
  BadgeCheck,
  Brain,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CreditCard,
  HeartPulse,
  MapPin,
  Menu,
  MessageSquareText,
  Phone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';
import { approvePaymentProof, confirmAppointment, createAppointment, getAppointments, rejectPayment, uploadPaymentProof } from './api';
import { doctors, faqs, services, specializations, timeSlots } from './data/mockData';
import type { Appointment, Doctor, NewAppointment } from './types';

const clinicContactNumber = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');
const whatsappNumber = clinicContactNumber.startsWith('91') ? clinicContactNumber : `91${clinicContactNumber}`;
const clinicPhoneLabel = clinicContactNumber
  ? `+91 ${clinicContactNumber.slice(-10, -5)} ${clinicContactNumber.slice(-5)}`
  : '';
const clinicPhoneLink = clinicContactNumber ? `tel:+${clinicContactNumber}` : undefined;
const clinicAddress = doctors[0].location;
const clinicMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(clinicAddress)}`;
const whatsappBookingUrl = (message: string) =>
  clinicContactNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}` : undefined;
const appointmentSchema = z.object({
  fullName: z.string().min(2, 'Please enter your full name'),
  age: z.string().min(1, 'Age or date of birth is required'),
  gender: z.string().min(1, 'Gender is required'),
  mobile: z.string().min(10, 'Enter a valid mobile number'),
  email: z.string().optional().or(z.literal('')),
  city: z.string().min(2, 'City is required'),
});

type BookingFormValues = z.infer<typeof appointmentSchema>;

type BookingPageProps = {
  onCreateAppointment: (appointment: NewAppointment) => Promise<Appointment>;
};

function App() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isLoadingAppointments, setIsLoadingAppointments] = useState(true);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const refresh = async (initialLoad = false) => {
      try {
        const latestAppointments = await getAppointments();
        if (isMounted) {
          setAppointments(latestAppointments);
          setApiError(null);
        }
      } catch (error) {
        if (isMounted) {
          setApiError(error instanceof Error ? error.message : 'Could not load appointments.');
        }
      } finally {
        if (initialLoad && isMounted) {
          setIsLoadingAppointments(false);
        }
      }
    };

    void refresh(true);
    const intervalId = window.setInterval(() => void refresh(), 5000);
    return () => {
      isMounted = false;
      window.clearInterval(intervalId);
    };
  }, []);

  const handleCreateAppointment = async (appointment: NewAppointment) => {
    try {
      const created = await createAppointment(appointment);
      setAppointments((current) => [created, ...current]);
      setApiError(null);
      return created;
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not save this appointment.');
      throw error;
    }
  };

  const handleAppointmentAction = async (id: string, action: 'approve-proof' | 'reject-payment' | 'confirm') => {
    try {
      const updated = action === 'approve-proof'
        ? await approvePaymentProof(id)
        : action === 'reject-payment'
          ? await rejectPayment(id)
          : await confirmAppointment(id);
      setAppointments((current) => current.map((item) => item.id === updated.id ? updated : item));
      setApiError(null);
      return updated;
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not update this appointment.');
      throw error;
    }
  };

  const handlePaymentProofUpload = async (id: string, file: File) => {
    try {
      const updated = await uploadPaymentProof(id, file);
      setAppointments((current) => current.map((item) => item.id === updated.id ? updated : item));
      setApiError(null);
      return updated;
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'Could not upload the payment screenshot.');
      throw error;
    }
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-800">
        <Header />
        {apiError && (
          <div role="alert" className="mx-auto mt-4 max-w-7xl rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            {apiError}
          </div>
        )}
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/doctors" element={<FindDoctorsPage />} />
          <Route path="/doctors/:doctorId" element={<DoctorProfilePage />} />
          <Route path="/book/:doctorId?" element={<BookingPage onCreateAppointment={handleCreateAppointment} />} />
          <Route path="/dashboard" element={<DashboardPage appointments={appointments} isLoading={isLoadingAppointments} onConfirmAppointment={(id) => handleAppointmentAction(id, 'confirm')} onApprovePaymentProof={(id) => handleAppointmentAction(id, 'approve-proof')} onRejectPayment={(id) => handleAppointmentAction(id, 'reject-payment')} />} />
          <Route path="/confirmation/:bookingId" element={<ConfirmationPage appointments={appointments} isLoading={isLoadingAppointments} onUploadPaymentProof={handlePaymentProofUpload} />} />
        </Routes>
        <Footer />
      </div>
    </BrowserRouter>
  );
}

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const navItems = [
    { label: 'Home', to: '/' },
    { label: 'Dr. Sujatha', to: '/doctors' },
    { label: 'How It Works', to: '/#how-it-works' },
    { label: 'Our Care', to: '/#specializations' },
    { label: 'Contact', to: '/#contact' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md">
            <HeartPulse className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight text-slate-900">Ashish Care</p>
            <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-slate-500">Family Clinic</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `text-sm font-medium transition ${isActive ? 'text-cyan-700' : 'text-slate-600 hover:text-slate-900'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link to="/dashboard" className="rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
            Doctor Dashboard
          </Link>
          <Link to="/book" className="rounded-full bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cyan-500">
            Book Consultation
          </Link>
        </div>

        <button
          type="button"
          aria-label="Toggle menu"
          onClick={() => setIsMenuOpen((value) => !value)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 text-slate-700 md:hidden"
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} className="text-sm font-medium text-slate-700" onClick={() => setIsMenuOpen(false)}>
                {item.label}
              </NavLink>
            ))}
            <Link to="/dashboard" className="mt-2 rounded-full border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700" onClick={() => setIsMenuOpen(false)}>
              Doctor Dashboard
            </Link>
            <Link to="/book" className="rounded-full bg-cyan-600 px-4 py-2.5 text-center text-sm font-semibold text-white" onClick={() => setIsMenuOpen(false)}>
              Book Consultation
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

function HomePage() {
  const whatsappUrl = whatsappBookingUrl(
    'Hello, I would like to request an in-person appointment with Dr. Sujatha, MBBS general physician, at Ashish Care. Please share available appointment times.',
  );

  return (
    <main>
      <section className="bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.14),_transparent_30%),linear-gradient(180deg,#f8fdff_0%,#eef6ff_100%)]">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-20">
          <div className="flex flex-col justify-center">
            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-cyan-200 bg-white px-3 py-1.5 text-sm font-medium text-cyan-700 shadow-sm">
              <Sparkles className="h-4 w-4" />
              Your family doctor in Humnabad
            </div>

            <h1 className="max-w-xl text-4xl font-black tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Caring for your family, close to home.
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
              Meet Dr. Sujatha, MBBS general physician, at Ashish Care. Request an in-person appointment by phone or WhatsApp, then visit us in Shivnagar Colony, Humnabad.
            </p>

            <div className="mt-8 flex flex-col gap-4 sm:flex-row">
              <Link to="/book" className="inline-flex items-center justify-center gap-2 rounded-full bg-cyan-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-500">
                Book an Appointment
                <ArrowRight className="h-4 w-4" />
              </Link>
              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50">
                  <MessageSquareText className="h-4 w-4" />
                  Book on WhatsApp
                </a>
              ) : (
                <Link to="/doctors" className="inline-flex items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3.5 text-base font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50">Meet Dr. Sujatha</Link>
              )}
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-2 gap-5 text-left">
              {[
                { value: 'MBBS', label: 'General physician' },
                { value: 'Humnabad', label: 'Clinic location' },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white/80 p-4 shadow-sm">
                  <div className="text-xl font-extrabold text-slate-900">{stat.value}</div>
                  <div className="mt-1 text-xs text-slate-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="absolute -left-8 top-8 h-32 w-32 rounded-full bg-cyan-200/70 blur-3xl" />
            <div className="absolute -right-4 bottom-12 h-40 w-40 rounded-full bg-blue-200/70 blur-3xl" />
            <div className="relative w-full max-w-xl overflow-hidden rounded-[32px] border border-slate-200 bg-white p-6 shadow-[0_30px_90px_rgba(14,116,144,0.12)]">
              <div className="rounded-[24px] bg-gradient-to-br from-cyan-50 via-blue-50 to-sky-100 p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-cyan-700">Your doctor</p>
                    <p className="mt-1 text-3xl font-black text-slate-900">Ashish Care</p>
                  </div>
                  <div className="rounded-2xl bg-white p-3 shadow-sm">
                    <HeartPulse className="h-7 w-7 text-cyan-600" />
                  </div>
                </div>

                <div className="mt-8 grid gap-4 md:grid-cols-2">
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="rounded-full bg-emerald-100 p-2 text-emerald-600">
                        <CalendarCheck2 className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Booking</p>
                        <p className="font-bold text-slate-800">Request a visit</p>
                      </div>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <div className="flex items-center gap-3">
                      <div className="rounded-full bg-blue-100 p-2 text-blue-600">
                        <MapPin className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm text-slate-500">Consultation</p>
                        <p className="font-bold text-slate-800">In-person visit</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 rounded-2xl bg-white p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-100 font-bold text-cyan-800">DS</div>
                      <div>
                        <p className="font-bold text-slate-900">Dr. Sujatha</p>
                        <p className="text-sm text-slate-500">Dr. Sujatha · MBBS General Physician</p>
                      </div>
                    </div>
                    <div className="rounded-full bg-cyan-50 px-2 py-1 text-xs font-semibold text-cyan-700">By appointment</div>
                  </div>
                  <div className="mt-5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Appointment</p>
                      <p className="mt-1 font-semibold text-slate-800">Request a preferred time</p>
                    </div>
                    <Link to="/book" className="rounded-full bg-cyan-600 px-3 py-2 text-sm font-medium text-white">
                      Book
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Ashish Care</p>
            <h2 className="mt-3 text-3xl font-black text-slate-900">Family doctor care, close to home</h2>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {services.map((service) => (
            <div key={service.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
                {service.icon === 'stethoscope' && <Stethoscope className="h-5 w-5" />}
                {service.icon === 'brain' && <Brain className="h-5 w-5" />}
                {service.icon === 'shield' && <ShieldCheck className="h-5 w-5" />}
                {service.icon === 'calendar' && <CalendarDays className="h-5 w-5" />}
              </div>
              <h3 className="mb-2 text-xl font-bold text-slate-900">{service.title}</h3>
              <p className="text-sm leading-7 text-slate-600">{service.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-slate-900 py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">Your doctor</p>
              <h2 className="mt-3 text-3xl font-black">Meet Dr. Sujatha</h2>
            </div>
            <Link to="/doctors" className="inline-flex items-center gap-2 text-sm font-semibold text-cyan-300 hover:text-cyan-200">
              View profile <ChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 lg:grid-cols-4">
            {doctors.map((doctor) => (
              <DoctorCard key={doctor.id} doctor={doctor} compact />
            ))}
          </div>
        </div>
      </section>

      <section id="specializations" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Our care</p>
          <h2 className="mt-3 text-3xl font-black text-slate-900">General physician consultations</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {specializations.map((specialization) => (
            <div key={specialization} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                <BadgeCheck className="h-5 w-5" />
              </div>
              <p className="text-lg font-bold text-slate-900">{specialization}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="bg-slate-100 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-12 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">How it works</p>
            <h2 className="mt-3 text-3xl font-black text-slate-900">Simple steps to better care</h2>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {[
              { number: '01', title: 'Choose a preferred time', body: 'Request an appointment with Dr. Sujatha for an in-person visit.' },
              { number: '02', title: 'Wait for confirmation', body: 'The clinic confirms your preferred appointment time. The consultation fee is ₹200.' },
              { number: '03', title: 'Visit the clinic', body: 'Meet Dr. Sujatha in person at the confirmed clinic location.' },
            ].map((step) => (
              <div key={step.number} className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
                <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-full bg-cyan-600 text-lg font-bold text-white">
                  {step.number}
                </div>
                <h3 className="text-2xl font-bold text-slate-900">{step.title}</h3>
                <p className="mt-3 text-base leading-7 text-slate-600">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">What to expect</p>
          <h2 className="mt-3 text-3xl font-black text-slate-900">Before you visit the clinic</h2>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {[
            { icon: <MapPin className="h-6 w-6" />, title: 'In-person visits', body: 'Appointments are for a face-to-face clinic visit, not a video consultation.' },
            { icon: <MessageSquareText className="h-6 w-6" />, title: 'WhatsApp requests', body: 'Send a preferred date and time to the clinic using a prefilled WhatsApp message.' },
            { icon: <CalendarCheck2 className="h-6 w-6" />, title: 'Clinic confirmation', body: 'The clinic must confirm your preferred time before you travel. The consultation fee is ₹200.' },
          ].map((item) => (
            <div key={item.title} className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">{item.icon}</div>
              <h3 className="text-xl font-bold text-slate-900">{item.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Frequently asked questions</p>
          <h2 className="mt-3 text-3xl font-black text-slate-900">Everything you need to know</h2>
        </div>

        <div className="space-y-4">
          {faqs.map((faq) => (
            <div key={faq.question} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900">{faq.question}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="contact" className="bg-slate-900 py-20 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-300">Contact</p>
            <h2 className="mt-3 text-3xl font-black">Request an appointment</h2>
            <p className="mt-4 max-w-xl text-base leading-7 text-slate-300">
              Call or message Ashish Care to request a visit with Dr. Sujatha. The WhatsApp message does not include your symptoms or medical records.
            </p>

            <div className="mt-8 space-y-4 text-slate-200">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-cyan-300" />
                <a href={clinicMapUrl} target="_blank" rel="noreferrer" className="underline decoration-cyan-300 underline-offset-4 hover:text-cyan-200">
                  {clinicAddress}
                </a>
              </div>
              {clinicPhoneLink && (
                <div className="flex items-center gap-3">
                  <Phone className="h-5 w-5 text-cyan-300" />
                  <a href={clinicPhoneLink} className="hover:text-cyan-200">{clinicPhoneLabel}</a>
                </div>
              )}
              {clinicPhoneLink && (
                <a href={clinicPhoneLink} className="inline-flex items-center gap-2 rounded-full border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10">
                  <Phone className="h-4 w-4" />
                  Call Ashish Care
                </a>
              )}
              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-400">
                  <MessageSquareText className="h-4 w-4" />
                  Request on WhatsApp
                </a>
              ) : (
                <p className="text-sm text-amber-200">WhatsApp booking needs the clinic number in the local configuration. See the README.</p>
              )}
            </div>
          </div>

          <div className="rounded-3xl bg-white/5 p-6 ring-1 ring-white/10">
            <div className="rounded-2xl bg-white p-6 text-slate-900">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Before you visit</p>
              <h3 className="mt-3 text-2xl font-black">Confirm the clinic details</h3>
              <div className="mt-5 space-y-3">
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-sm text-slate-500">Appointment</p>
                  <p className="mt-1 font-semibold">The clinic must confirm your preferred time. The consultation fee is ₹200.</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-3">
                  <p className="text-sm text-slate-500">Privacy</p>
                  <p className="mt-1 font-semibold">Do not send symptoms or medical records over WhatsApp.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function FindDoctorsPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doctor) => {
      const matchesText =
        doctor.name.toLowerCase().includes(query.toLowerCase()) ||
        doctor.specialization.toLowerCase().includes(query.toLowerCase()) ||
        doctor.location.toLowerCase().includes(query.toLowerCase());

      const matchesFilter = filter === 'All' || doctor.specialization === filter;
      return matchesText && matchesFilter;
    });
  }, [filter, query]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Find a doctor</p>
          <h1 className="mt-3 text-4xl font-black text-slate-900">Meet Dr. Sujatha</h1>
        </div>
        <div className="relative w-full max-w-xl">
          <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by doctor, specialty or city"
            className="w-full rounded-full border border-slate-200 bg-white py-3 pl-12 pr-4 text-sm text-slate-700 shadow-sm outline-none ring-0 placeholder:text-slate-400 focus:border-cyan-400"
          />
        </div>
      </div>

      <div className="mb-8 flex flex-wrap gap-3">
        {['All', ...specializations].map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              item === filter ? 'bg-cyan-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {filteredDoctors.map((doctor) => (
          <DoctorCard key={doctor.id} doctor={doctor} />
        ))}
      </div>

      {filteredDoctors.length === 0 && (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-lg font-semibold text-slate-800">No doctors match your search right now.</p>
          <p className="mt-2 text-sm text-slate-500">Try a different specialty or search keyword.</p>
        </div>
      )}
    </main>
  );
}

function DoctorProfilePage() {
  const { doctorId } = useParams();
  const doctor = doctors.find((item) => item.id === doctorId);
  const whatsappUrl = whatsappBookingUrl(
    'Hello, I would like to request an in-person appointment with Dr. Sujatha, MBBS general physician, at Ashish Care. Please share available appointment times.',
  );

  if (!doctor) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 lg:px-8">
        <p className="text-2xl font-black text-slate-900">Doctor not found</p>
        <Link to="/doctors" className="mt-6 inline-flex items-center gap-2 rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white">
          Back to doctors <ArrowRight className="h-4 w-4" />
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-8 bg-gradient-to-br from-cyan-50 via-white to-sky-50 p-6 lg:grid-cols-[0.85fr_1.15fr] lg:p-10">
          <div className="flex min-h-[280px] items-center justify-center rounded-[26px] bg-gradient-to-br from-cyan-100 to-blue-100 shadow-inner lg:min-h-[420px]">
            {doctor.image ? (
              <img src={doctor.image} alt={doctor.name} className="h-[420px] w-full rounded-[26px] object-cover shadow-lg" />
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-full bg-white text-4xl font-black text-cyan-700 shadow-lg">DS</div>
            )}
          </div>

          <div>
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-cyan-700">
              {doctor.verified ? <BadgeCheck className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
              {doctor.verified ? 'Verified Specialist' : 'Ashish Care · Family Clinic'}
            </div>
            <h1 className="text-4xl font-black text-slate-900">{doctor.name}</h1>
            <p className="mt-2 text-lg font-semibold text-slate-700">{doctor.title}</p>
            <p className="mt-2 text-sm text-slate-500">{doctor.qualification}</p>

            <div className="mt-6 flex flex-wrap gap-4 text-sm text-slate-700">
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm">
                <MapPin className="h-4 w-4 text-cyan-700" />
                {doctor.location}
              </span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 shadow-sm">
                <UserRound className="h-4 w-4 text-cyan-700" />
                {doctor.experience}
              </span>
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-500">Consultation fee</p>
                  <p className="text-xl font-black text-slate-900">{doctor.fee === null ? 'Confirm with clinic' : `₹${doctor.fee}`}</p>
                </div>
                <Link to={`/book/${doctor.id}`} className="rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-500">
                  Book Appointment
                </Link>
              </div>
              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-full border border-emerald-300 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50">
                  <MessageSquareText className="h-4 w-4" />
                  Request on WhatsApp
                </a>
              ) : (
                <p className="mt-4 text-sm text-slate-500">Set the clinic WhatsApp number in local configuration to enable WhatsApp booking.</p>
              )}
              {clinicPhoneLink && (
                <a href={clinicPhoneLink} className="mt-3 inline-flex items-center gap-2 rounded-full border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
                  <Phone className="h-4 w-4" />
                  Call {clinicPhoneLabel}
                </a>
              )}
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">Medical registration</p>
                <p className="mt-2 font-bold text-slate-900">{doctor.registration}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">Clinic address</p>
                <a href={clinicMapUrl} target="_blank" rel="noreferrer" className="mt-2 block font-bold text-cyan-800 hover:underline">{doctor.location}</a>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-8 p-6 lg:grid-cols-[1fr_0.9fr] lg:p-10">
          <div>
            <h2 className="text-2xl font-black text-slate-900">About the doctor</h2>
            <p className="mt-4 text-base leading-8 text-slate-600">{doctor.about}</p>

            <div className="mt-8">
              <h3 className="text-xl font-bold text-slate-900">Appointment availability</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {doctor.availability.map((slot) => (
                  <span key={slot} className="rounded-full bg-cyan-50 px-3 py-2 text-sm font-medium text-cyan-700">
                    {slot}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-sm text-slate-500">Displayed times are preferences only; the clinic must confirm availability.</p>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
            <h3 className="text-xl font-bold text-slate-900">Consultation highlights</h3>
            <ul className="mt-5 space-y-4 text-sm text-slate-700">
              {[
                'In-person clinic appointment request',
                'Appointment time confirmed directly by the clinic',
                'Clinic address and fee confirmed before the visit',
                'No symptoms or medical records are sent through WhatsApp',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}

function BookingPage({ onCreateAppointment }: BookingPageProps) {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const selectedDoctor = doctors.find((doctor) => doctor.id === doctorId) ?? doctors[0];
  const selectedType = 'In-person consultation' as const;
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`;
  });
  const [selectedTime, setSelectedTime] = useState('09:00 AM');
  const [consent, setConsent] = useState({ privacy: false, terms: false, emergency: false });
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const preferredDates = useMemo(() => {
    const today = new Date();
    return [1, 2, 3].map((offset) => {
      const date = new Date(today);
      date.setDate(today.getDate() + offset);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    });
  }, []);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      fullName: '',
      age: '',
      gender: '',
      mobile: '',
      email: '',
      city: '',
    },
  });

  const steps = ['Doctor', 'Visit type', 'Date', 'Time', 'Patient info', 'Consent', 'Review'];

  const nextStep = () => setCurrentStep((value) => Math.min(value + 1, steps.length - 1));
  const previousStep = () => setCurrentStep((value) => Math.max(value - 1, 0));

  const handleSubmitBooking = async (values: BookingFormValues) => {
    if (!consent.privacy || !consent.terms || !consent.emergency) {
      return;
    }

    setSaveError(null);
    setIsSaving(true);
    try {
      const appointment = await onCreateAppointment({
        doctorId: selectedDoctor.id,
        consultationType: selectedType,
        date: selectedDate,
        time: selectedTime,
        patientName: values.fullName,
        phone: values.mobile,
        email: values.email || '',
        city: values.city,
      });
      navigate(`/confirmation/${appointment.id}`);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Could not save your request.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderStep = () => {
    if (currentStep === 0) {
      return (
        <div className="space-y-5">
          <div className="mb-6 flex items-center gap-3 text-slate-800">
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><CalendarCheck2 className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500">Step 1 of 7</p>
              <h2 className="text-2xl font-black">Select doctor</h2>
            </div>
          </div>

          <div className="grid gap-4">
            {doctors.map((doctor) => (
              <button
                key={doctor.id}
                type="button"
                onClick={() => {
                  if (doctor.id !== selectedDoctor.id) {
                    navigate(`/book/${doctor.id}`);
                  }
                  nextStep();
                }}
                className={`rounded-2xl border p-4 text-left transition ${
                  doctor.id === selectedDoctor.id ? 'border-cyan-500 bg-cyan-50' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cyan-100 font-bold text-cyan-800">DS</div>
                  <div>
                    <p className="font-bold text-slate-900">{doctor.name}</p>
                    <p className="text-sm text-slate-500">{doctor.specialization}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-sm text-slate-600">
                  <span>{doctor.experience}</span>
                  <span className="font-semibold text-slate-900">{doctor.fee === null ? 'Fee to be confirmed' : `₹${doctor.fee}`}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (currentStep === 1) {
      return (
        <div>
          <div className="mb-6 flex items-center gap-3 text-slate-800">
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><MapPin className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500">Step 2 of 7</p>
              <h2 className="text-2xl font-black">Choose visit type</h2>
            </div>
          </div>

          <div className="rounded-2xl border border-cyan-500 bg-cyan-50 p-6">
            <div className="flex items-center gap-3">
              <MapPin className="h-6 w-6 text-cyan-700" />
              <div>
                <p className="font-bold text-slate-900">In-person clinic consultation</p>
                <p className="text-sm text-slate-600">The clinic address is listed on the profile. The clinic will confirm your preferred appointment time; the consultation fee is ₹200.</p>
              </div>
            </div>
            <button type="button" onClick={nextStep} className="mt-5 rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-500">
              Continue
            </button>
          </div>
        </div>
      );
    }

    if (currentStep === 2) {
      return (
        <div>
          <div className="mb-6 flex items-center gap-3 text-slate-800">
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><CalendarDays className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500">Step 3 of 7</p>
              <h2 className="text-2xl font-black">Select consultation date</h2>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {preferredDates.map((date) => (
              <button
                key={date}
                type="button"
                onClick={() => {
                  setSelectedDate(date);
                  nextStep();
                }}
                className={`rounded-2xl border p-4 text-left transition ${
                  selectedDate === date ? 'border-cyan-500 bg-cyan-50' : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <p className="font-bold text-slate-900">{new Date(date).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                <p className="mt-1 text-sm text-slate-500">Preferred date — clinic confirmation required</p>
              </button>
            ))}
          </div>
          <p className="mt-4 text-sm text-slate-500">These are requested dates, not live clinic availability.</p>
        </div>
      );
    }

    if (currentStep === 3) {
      return (
        <div>
          <div className="mb-6 flex items-center gap-3 text-slate-800">
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><Clock3 className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500">Step 4 of 7</p>
              <h2 className="text-2xl font-black">Choose a preferred time</h2>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {timeSlots.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  setSelectedTime(slot);
                  nextStep();
                }}
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  selectedTime === slot ? 'border-cyan-500 bg-cyan-50 text-cyan-700' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (currentStep === 4) {
      return (
        <div>
          <div className="mb-6 flex items-center gap-3 text-slate-800">
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><UserRound className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500">Step 5 of 7</p>
              <h2 className="text-2xl font-black">Enter patient information</h2>
            </div>
          </div>

          <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(() => nextStep())}>
            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">Patient full name</label>
              <input {...form.register('fullName')} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-400" placeholder="John Doe" />
              {form.formState.errors.fullName && <p className="mt-2 text-xs text-red-600">{form.formState.errors.fullName.message}</p>}
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Age / DOB</label>
              <input {...form.register('age')} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-400" placeholder="29" />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Gender</label>
              <select {...form.register('gender')} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-400">
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Mobile number</label>
              <input {...form.register('mobile')} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-400" placeholder="9876543210" />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">Email address</label>
              <input {...form.register('email')} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-400" placeholder="name@example.com" />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-medium text-slate-700">City</label>
              <input {...form.register('city')} className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-cyan-400" placeholder="City" />
            </div>
            <p className="md:col-span-2 text-sm text-slate-500">
              This request only collects contact details. Please discuss symptoms and medical history directly with the doctor, not over WhatsApp.
            </p>

            <div className="md:col-span-2 mt-2 flex justify-end">
              <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-500">
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      );
    }

    if (currentStep === 5) {
      return (
        <div>
          <div className="mb-6 flex items-center gap-3 text-slate-800">
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><ShieldCheck className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500">Step 6 of 7</p>
              <h2 className="text-2xl font-black">Consent and privacy</h2>
            </div>
          </div>

          <div className="space-y-4 rounded-3xl bg-slate-50 p-5 ring-1 ring-slate-200">
            {[
              { key: 'privacy', label: 'I understand this local demo saves my appointment details and any payment screenshot on this computer only.', value: consent.privacy },
              { key: 'terms', label: 'I understand my appointment is only confirmed after the clinic contacts me.', value: consent.terms },
              { key: 'emergency', label: 'I understand this booking form is not emergency care; I will contact local emergency services if needed.', value: consent.emergency },
            ].map((item) => (
              <label key={item.key} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                <input
                  type="checkbox"
                  checked={item.value}
                  onChange={(event) => setConsent((current) => ({ ...current, [item.key]: event.target.checked }))}
                  className="mt-1 h-4 w-4 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                />
                <span className="text-sm leading-6 text-slate-700">{item.label}</span>
              </label>
            ))}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={() =>
                consent.privacy && consent.terms && consent.emergency ? nextStep() : window.alert('Please accept all consent items to continue.')
              }
              className="rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-500"
            >
              Review request
            </button>
          </div>
        </div>
      );
    }

    if (currentStep === 6) {
      const preferredDate = new Date(`${selectedDate}T12:00:00`).toLocaleDateString('en-IN', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const whatsappUrl = whatsappBookingUrl(
        `Hello, I would like to request an in-person appointment with Dr. Sujatha at Ashish Care on ${preferredDate} at ${selectedTime}. Please confirm whether this time is available.`,
      );

      return (
        <div>
          <div className="mb-6 flex items-center gap-3 text-slate-800">
            <div className="rounded-xl bg-cyan-50 p-2 text-cyan-700"><CalendarCheck2 className="h-5 w-5" /></div>
            <div>
              <p className="text-sm text-slate-500">Step 7 of 7</p>
              <h2 className="text-2xl font-black">Review appointment request</h2>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <p className="text-sm text-slate-500">Doctor</p>
                <p className="mt-1 font-bold text-slate-900">{selectedDoctor.name}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-slate-500">Fee</p>
                <p className="mt-1 text-lg font-black text-slate-900">{selectedDoctor.fee === null ? 'Confirm with clinic' : `₹${selectedDoctor.fee}`}</p>
              </div>
            </div>

            <div className="mt-5 space-y-3 text-sm text-slate-600">
              <div className="flex items-center justify-between"><span>Consultation type</span><span className="font-semibold text-slate-900">{selectedType}</span></div>
              <div className="flex items-center justify-between"><span>Preferred date</span><span className="font-semibold text-slate-900">{preferredDate}</span></div>
              <div className="flex items-center justify-between"><span>Selected time</span><span className="font-semibold text-slate-900">{selectedTime}</span></div>
              <div className="flex items-center justify-between"><span>Patient</span><span className="font-semibold text-slate-900">{form.getValues('fullName') || 'Patient'}</span></div>
            </div>

            <div className="mt-6 grid gap-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="h-64 w-64 overflow-hidden rounded-xl bg-black shadow-sm sm:h-72 sm:w-72">
                <img
                  src="/images/ashish-care-phonepe-qr.jpeg"
                  alt="PhonePe payment QR; verify the recipient name before paying"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.15em] text-cyan-700">PhonePe payment QR</p>
                <p className="mt-2 text-2xl font-black text-slate-900">{selectedDoctor.fee === null ? 'Confirm with clinic' : `₹${selectedDoctor.fee}`}</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  The QR displays recipient name “Phiniyas H”. Before authorizing payment, verify in PhonePe that this is the clinic’s intended recipient and that the amount is ₹200. After paying, save the receipt screenshot and upload it on the next page.
                </p>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-900">
              The clinic must verify the payment in its account. A screenshot by itself does not prove that the payment settled.
            </div>

            {saveError && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{saveError}</p>}

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              {whatsappUrl ? (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-400">
                  <MessageSquareText className="h-4 w-4" />
                  Request via WhatsApp
                </a>
              ) : (
                <p className="self-center text-sm text-slate-500">Add the clinic number to local configuration to enable WhatsApp.</p>
              )}
              <button
                type="button"
                onClick={form.handleSubmit(handleSubmitBooking)}
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-cyan-500 disabled:cursor-wait disabled:opacity-60"
              >
                {isSaving ? 'Saving request…' : 'Save request & continue'} <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Appointment booking</p>
          <h1 className="mt-2 text-4xl font-black text-slate-900">Book your consultation</h1>
        </div>
        <div className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600">{selectedDoctor.name}</div>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold ${
                index <= currentStep ? 'bg-cyan-600 text-white' : 'bg-slate-200 text-slate-600'
              }`}
            >
              {index + 1}
            </div>
            {index < steps.length - 1 && <div className="h-px w-6 bg-slate-200" />}
          </div>
        ))}
      </div>

      <div className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm lg:p-8">{renderStep()}</div>

      {currentStep > 0 && currentStep < 6 && (
        <div className="mt-6 flex justify-between">
          <button type="button" onClick={previousStep} className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            Back
          </button>
        </div>
      )}
    </main>
  );
}

function ConfirmationPage({
  appointments,
  isLoading,
  onUploadPaymentProof,
}: {
  appointments: Appointment[];
  isLoading: boolean;
  onUploadPaymentProof: (id: string, file: File) => Promise<Appointment>;
}) {
  const { bookingId } = useParams();
  const appointment = appointments.find((item) => item.id === bookingId);
  const [selectedProof, setSelectedProof] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const whatsappUrl = appointment
    ? whatsappBookingUrl(
        `Hello, I submitted a request for an in-person appointment with Dr. Sujatha at Ashish Care on ${new Date(`${appointment.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} at ${appointment.time}. Please confirm availability.`,
      )
    : undefined;

  const handleUploadPaymentProof = async () => {
    if (!appointment || !selectedProof) {
      return;
    }
    setUploadError(null);
    setIsUploading(true);
    try {
      await onUploadPaymentProof(appointment.id, selectedProof);
      setSelectedProof(null);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Could not upload the payment screenshot.');
    } finally {
      setIsUploading(false);
    }
  };

  if (!appointment) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <h1 className="text-3xl font-black text-slate-900">{isLoading ? 'Loading appointment…' : 'Booking not found'}</h1>
        <Link to="/doctors" className="mt-6 inline-flex items-center gap-2 rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white">
          Browse doctors <ArrowRight className="h-4 w-4" />
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-[28px] border border-cyan-100 bg-gradient-to-br from-cyan-50 via-white to-blue-50 shadow-sm">
        <div className="p-8 lg:p-10">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
            <CheckCircle2 className="h-4 w-4" />
            Request saved on this computer
          </div>

          <h1 className="text-4xl font-black text-slate-900">Thank you, {appointment.patientName}.</h1>
          <p className="mt-3 text-lg text-slate-600">
            {appointment.status === 'Confirmed'
              ? 'Dr. Sujatha confirmed your appointment.'
              : appointment.paymentStatus === 'Proof approved'
                ? 'The clinic approved your payment screenshot. Your appointment is awaiting doctor confirmation.'
                : appointment.paymentStatus === 'Proof submitted'
                  ? 'Your payment screenshot was submitted and is waiting for the clinic to review.'
                  : appointment.paymentStatus === 'Rejected'
                    ? 'The clinic could not approve that screenshot. Upload a clearer screenshot or contact the clinic.'
                    : 'Your request is saved. Pay using Ashish Care’s verified payment details, then upload the screenshot for review.'}
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">Booking ID</p>
              <p className="mt-2 text-2xl font-black text-slate-900">{appointment.id}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">Consultation type</p>
              <p className="mt-2 text-2xl font-black text-slate-900">{appointment.consultationType}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">Consultation date</p>
              <p className="mt-2 text-xl font-bold text-slate-900">{new Date(appointment.date).toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}</p>
            </div>
            <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <p className="text-sm text-slate-500">Consultation time</p>
              <p className="mt-2 text-xl font-bold text-slate-900">{appointment.time}</p>
            </div>
          </div>

          <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm text-slate-500">Doctor</p>
            <p className="mt-2 text-2xl font-black text-slate-900">{appointment.doctorName}</p>
            <div className="mt-6 grid gap-3 text-sm text-slate-600 md:grid-cols-2">
              <div className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-cyan-700" /> {new Date(appointment.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
              <div className="flex items-center gap-2"><Clock3 className="h-4 w-4 text-cyan-700" /> {appointment.time}</div>
              <div className="flex items-center gap-2"><MapPin className="h-4 w-4 text-cyan-700" /> {clinicAddress}</div>
              <div className="flex items-center gap-2"><CalendarCheck2 className="h-4 w-4 text-cyan-700" /> Status: {appointment.status}</div>
              <div className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-cyan-700" /> Fee: ₹{appointment.amount}</div>
              <div className="flex items-center gap-2"><CreditCard className="h-4 w-4 text-cyan-700" /> Payment proof: {appointment.paymentStatus}</div>
            </div>
          </div>

          <div className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
            <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="h-56 w-56 overflow-hidden rounded-xl bg-black">
                <img
                  src="/images/ashish-care-phonepe-qr.jpeg"
                  alt="PhonePe payment QR; verify the recipient name before paying"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="font-bold">Pay ₹{appointment.amount} with PhonePe</p>
                <p>The supplied QR shows recipient name “Phiniyas H”. Proceed only if Ashish Care confirms this is the correct recipient. Check the recipient and amount in PhonePe before authorizing.</p>
                <p className="mt-2">The site does not verify bank transactions. The clinic must check its account before approving the screenshot.</p>
              </div>
            </div>
            {(appointment.paymentStatus === 'Pending' || appointment.paymentStatus === 'Rejected') && appointment.status === 'Awaiting payment' && (
              <div className="mt-4 space-y-3">
                {appointment.paymentReviewNote && <p className="font-semibold">{appointment.paymentReviewNote}</p>}
                <label className="block font-semibold" htmlFor="payment-proof">Upload payment screenshot (PNG, JPEG, or WebP; up to 5 MB)</label>
                <input
                  key={appointment.paymentProofUploadedAt ?? appointment.paymentStatus}
                  id="payment-proof"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(event) => {
                    setSelectedProof(event.target.files?.[0] ?? null);
                    setUploadError(null);
                  }}
                  className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-4 file:py-2 file:font-semibold file:text-slate-700"
                />
                <button
                  type="button"
                  onClick={handleUploadPaymentProof}
                  disabled={!selectedProof || isUploading}
                  className="rounded-full bg-cyan-700 px-5 py-3 font-semibold text-white hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isUploading ? 'Uploading screenshot…' : 'Submit screenshot for review'}
                </button>
              </div>
            )}
            {appointment.paymentStatus === 'Proof submitted' && (
              <p className="mt-3 font-semibold">Screenshot uploaded. Waiting for the clinic to review it.</p>
            )}
          </div>
          {uploadError && <p role="alert" className="mt-3 text-sm font-medium text-red-700">{uploadError}</p>}

          <div className="mt-8 flex flex-wrap gap-4">
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noreferrer" className="rounded-full bg-emerald-500 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-400">
                Confirm by WhatsApp
              </a>
            )}
            <Link to="/doctors" className="rounded-full bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-500">
              View Dr. Sujatha
            </Link>
            <Link to="/dashboard" className="rounded-full border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              View dashboard
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}

function DashboardPage({
  appointments,
  isLoading,
  onConfirmAppointment,
  onApprovePaymentProof,
  onRejectPayment,
}: {
  appointments: Appointment[];
  isLoading: boolean;
  onConfirmAppointment: (id: string) => Promise<Appointment>;
  onApprovePaymentProof: (id: string) => Promise<Appointment>;
  onRejectPayment: (id: string) => Promise<Appointment>;
}) {
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const reviewQueue = appointments.filter((item) =>
    item.status === 'Awaiting payment verification' || item.status === 'Awaiting doctor confirmation');
  const recentAppointments = appointments
    .filter((item) => item.status !== 'Awaiting payment verification' && item.status !== 'Awaiting doctor confirmation')
    .slice(0, 5);
  const displayedAppointments = [...reviewQueue, ...recentAppointments];

  const handleAction = async (id: string, action: 'approve-proof' | 'reject-proof' | 'confirm') => {
    setActionError(null);
    setProcessingId(id);
    try {
      if (action === 'approve-proof') {
        await onApprovePaymentProof(id);
      } else if (action === 'reject-proof') {
        await onRejectPayment(id);
      } else {
        await onConfirmAppointment(id);
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not update this appointment.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-700">Local-only doctor dashboard</p>
        <h1 className="mt-2 text-4xl font-black text-slate-900">Dr. Sujatha’s appointment requests</h1>
        <p className="mt-3 max-w-3xl rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          Local testing only; this dashboard has no login. A screenshot is not proof that funds settled—check the clinic’s bank/UPI account before approving. Never expose this server to the internet.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          { label: 'Saved requests', value: appointments.length.toString(), icon: <CalendarCheck2 className="h-5 w-5" /> },
          { label: 'Needs doctor review', value: reviewQueue.length.toString(), icon: <Clock3 className="h-5 w-5" /> },
          { label: 'In-person bookings', value: appointments.length.toString(), icon: <MapPin className="h-5 w-5" /> },
        ].map((card) => (
          <div key={card.label} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="rounded-2xl bg-cyan-50 p-2 text-cyan-700">{card.icon}</div>
              <span className="text-xs uppercase tracking-[0.2em] text-slate-400">Local backend</span>
            </div>
            <p className="mt-5 text-3xl font-black text-slate-900">{card.value}</p>
            <p className="mt-2 text-sm text-slate-500">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-2xl font-black text-slate-900">Review queue and recent consultations</h2>
          <Link to="/doctors" className="text-sm font-semibold text-cyan-700">Manage bookings</Link>
        </div>

        <div className="space-y-4">
          {isLoading ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-500">Loading appointments…</div>
          ) : appointments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-slate-500">
              No appointments yet. Book one to populate the dashboard.
            </div>
          ) : (
            displayedAppointments.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <p className="font-bold text-slate-900">{item.patientName}</p>
                  <p className="text-sm text-slate-500">{item.doctorName} • {item.consultationType}</p>
                  <p className="mt-1 text-sm text-slate-600">₹{item.amount} · Payment proof: {item.paymentStatus}</p>
                  {item.paymentProofMimeType && item.paymentProofUploadedAt && (
                    <a
                      href={`/api/appointments/${item.id}/payment-proof?v=${encodeURIComponent(item.paymentProofUploadedAt)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-block"
                    >
                      <img
                        src={`/api/appointments/${item.id}/payment-proof?v=${encodeURIComponent(item.paymentProofUploadedAt)}`}
                        alt={`Payment screenshot from ${item.patientName}`}
                        className="max-h-56 max-w-full rounded-xl border border-slate-200 object-contain"
                      />
                    </a>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                  <span className="rounded-full bg-white px-2.5 py-1.5">{new Date(item.date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                  <span className="rounded-full bg-white px-2.5 py-1.5">{item.time}</span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1.5 font-medium text-amber-700">{item.status}</span>
                  {item.status === 'Awaiting payment verification' && item.paymentStatus === 'Proof submitted' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleAction(item.id, 'approve-proof')}
                        disabled={processingId === item.id}
                        className="rounded-full bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
                      >
                        {processingId === item.id ? 'Updating…' : 'Approve payment proof'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAction(item.id, 'reject-proof')}
                        disabled={processingId === item.id}
                        className="rounded-full border border-red-300 bg-white px-4 py-2 font-semibold text-red-700 hover:bg-red-50 disabled:cursor-wait disabled:opacity-60"
                      >
                        Reject screenshot
                      </button>
                    </>
                  )}
                  {item.status === 'Awaiting doctor confirmation' && item.paymentStatus === 'Proof approved' && (
                    <button
                      type="button"
                      onClick={() => void handleAction(item.id, 'confirm')}
                      disabled={processingId === item.id}
                      className="rounded-full bg-emerald-600 px-4 py-2 font-semibold text-white hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
                    >
                      {processingId === item.id ? 'Confirming…' : 'Confirm appointment'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
          {actionError && <p role="alert" className="text-sm font-medium text-red-700">{actionError}</p>}
        </div>
      </div>
    </main>
  );
}

function DoctorCard({ doctor, compact = false }: { doctor: Doctor; compact?: boolean }) {
  const cardClass = compact
    ? 'rounded-3xl border border-slate-700/50 bg-slate-900 p-4 text-white shadow-lg shadow-slate-900/20'
    : 'rounded-[28px] border border-slate-200 bg-white p-4 shadow-sm';

  return (
    <div className={cardClass}>
      {doctor.image ? (
        <img src={doctor.image} alt={doctor.name} className="h-64 w-full rounded-2xl object-cover" />
      ) : (
        <div className="flex h-64 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-100 to-blue-100 text-5xl font-black text-cyan-700">DS</div>
      )}

      <div className="mt-5 flex items-center justify-between gap-2">
        <div>
          <p className={`font-black ${compact ? 'text-white' : 'text-slate-900'}`}>{doctor.name}</p>
          <p className={`text-sm ${compact ? 'text-slate-300' : 'text-slate-500'}`}>{doctor.title}</p>
        </div>
        {doctor.rating !== null && (
          <div className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-semibold ${compact ? 'bg-white/10 text-amber-300' : 'bg-amber-100 text-amber-700'}`}>
            <Star className="h-3.5 w-3.5 fill-current" />
            {doctor.rating}
          </div>
        )}
      </div>

      <div className={`mt-4 grid gap-2 text-sm ${compact ? 'text-slate-300' : 'text-slate-600'}`}>
        <div className="flex items-center justify-between"><span>Specialization</span><span className={compact ? 'font-semibold text-white' : 'font-semibold text-slate-900'}>{doctor.specialization}</span></div>
        <div className="flex items-center justify-between"><span>Experience</span><span className={compact ? 'font-semibold text-white' : 'font-semibold text-slate-900'}>{doctor.experience}</span></div>
        <div className="flex items-center justify-between"><span>Fee</span><span className={compact ? 'font-semibold text-white' : 'font-semibold text-slate-900'}>{doctor.fee === null ? 'Confirm with clinic' : `₹${doctor.fee}`}</span></div>
      </div>

      <div className={`mt-5 flex flex-wrap gap-2 ${compact ? 'text-slate-300' : 'text-slate-600'}`}>
        {doctor.languages.map((language) => (
          <span key={language} className={`rounded-full px-2.5 py-1 text-xs ${compact ? 'bg-white/5' : 'bg-slate-100'}`}>
            {language}
          </span>
        ))}
      </div>

      <div className="mt-6 flex gap-3">
        <Link to={`/doctors/${doctor.id}`} className={`flex-1 rounded-full border px-4 py-2.5 text-center text-sm font-semibold ${compact ? 'border-slate-600 text-white hover:bg-white/5' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
          View Profile
        </Link>
        <Link to={`/book/${doctor.id}`} className="flex-1 rounded-full bg-cyan-600 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-cyan-500">
          Book
        </Link>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr] lg:px-8">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-md">
              <HeartPulse className="h-5 w-5" />
            </div>
            <div>
              <p className="text-lg font-extrabold tracking-tight text-slate-900">Ashish Care</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.25em] text-slate-500">Family Clinic</p>
            </div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-7 text-slate-600">
            Request an in-person appointment with Dr. Sujatha and confirm the details directly with the clinic.
          </p>
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">Company</p>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>Dr. Sujatha</li>
            <li>Appointments</li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">Resources</p>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>In-person consultation</li>
            <li>WhatsApp booking</li>
            <li>Clinic confirmation</li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-slate-500">Contact</p>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            <li>{clinicAddress}</li>
            {clinicPhoneLink && <li><a href={clinicPhoneLink} className="hover:text-cyan-700">{clinicPhoneLabel}</a></li>}
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200 py-4 text-center text-sm text-slate-500">
        © 2026 Ashish Care. All rights reserved.
      </div>
    </footer>
  );
}

export default App;
