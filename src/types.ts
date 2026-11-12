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

export type ServiceItem = {
  title: string;
  description: string;
  icon: string;
};

