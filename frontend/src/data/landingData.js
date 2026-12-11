export const HOSPITAL_DEPARTMENTS = [
  {
    id: 'general-medicine',
    code: 'GM',
    name: 'General Medicine',
    icon: 'bi-heart-pulse',
    description:
      'Primary adult consultations, routine health checkups, fever management, and chronic care follow-ups.',
    avgConsultationMins: 10,
  },
  {
    id: 'dermatology',
    code: 'DE',
    name: 'Dermatology',
    icon: 'bi-droplet',
    description:
      'Clinical skin, hair, and nail diagnostics along with specialized outpatient dermatological care.',
    avgConsultationMins: 12,
  },
  {
    id: 'orthopaedics',
    code: 'OR',
    name: 'Orthopaedics',
    icon: 'bi-bandaid',
    description:
      'Bone, joint, spine, and sports injury evaluations with dedicated outpatient consultation queues.',
    avgConsultationMins: 15,
  },
  {
    id: 'paediatrics',
    code: 'PA',
    name: 'Paediatrics',
    icon: 'bi-emoji-smile',
    description:
      'Dedicated child and infant care, growth checkups, and immunization consultations for families.',
    avgConsultationMins: 12,
  },
  {
    id: 'dental',
    code: 'DN',
    name: 'Dental',
    icon: 'bi-shield-plus',
    description:
      'Preventive oral checkups, dental hygiene procedures, and outpatient dental consultations.',
    avgConsultationMins: 15,
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Register or Visit Reception',
    description:
      'Register online in seconds, or get checked in at the hospital reception desk for walk-in visits.',
    icon: 'bi-person-plus',
  },
  {
    step: '02',
    title: 'Select a Department',
    description:
      'Choose from five specialized units. Every department runs its own independent queue.',
    icon: 'bi-hospital',
  },
  {
    step: '03',
    title: 'Generate Virtual Token',
    description:
      'Receive a unique daily department token (like GM-014) with duplicate-booking protection.',
    icon: 'bi-ticket-perforated',
  },
  {
    step: '04',
    title: 'Track Live Wait Time',
    description:
      'Watch your queue position and dynamically calculated wait time update automatically.',
    icon: 'bi-clock-history',
  },
];

export const PLATFORM_FEATURES = [
  {
    title: 'Virtual Token Booking',
    description:
      'Generate digital outpatient tokens online or at the reception desk without standing in physical lines.',
    icon: 'bi-ticket-perforated',
  },
  {
    title: 'Real-Time Queue Tracking',
    description:
      'Track your live queue position and currently serving token across every department in real time.',
    icon: 'bi-broadcast',
  },
  {
    title: 'Estimated Waiting Time',
    description:
      'Dynamic waiting time estimates calculated from patients ahead and each department’s consultation pace.',
    icon: 'bi-clock-history',
  },
  {
    title: 'Smart Queue Notifications',
    description:
      'Instant Socket.IO updates refresh your screen when doctors call the next patient, complete, or pause queues.',
    icon: 'bi-bell',
  },
  {
    title: 'Hospital Department Management',
    description:
      'Maintain independent queues, doctor assignments, and consultation benchmarks for every department.',
    icon: 'bi-hospital',
  },
  {
    title: 'Digital Queue Management',
    description:
      'Coordinated consoles for Receptionists, Doctors, and Administrators with atomic concurrency protection.',
    icon: 'bi-diagram-3',
  },
];
