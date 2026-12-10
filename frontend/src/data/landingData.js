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
      'Patients can register online in seconds, while walk-in visitors are quickly registered at the hospital reception desk.',
    icon: 'bi-person-plus',
  },
  {
    step: '02',
    title: 'Select a Department',
    description:
      'Choose from five specialized hospital departments. Each department operates its own independent, isolated queue.',
    icon: 'bi-hospital',
  },
  {
    step: '03',
    title: 'Generate Virtual Token',
    description:
      'Receive a unique daily department token (such as GM-014) safely without duplicate active tokens for the same visit.',
    icon: 'bi-ticket-perforated',
  },
  {
    step: '04',
    title: 'Track Position & Wait Time',
    description:
      'Monitor your live queue position and dynamically calculated estimated wait time before entering the consultation room.',
    icon: 'bi-clock-history',
  },
];

export const PLATFORM_FEATURES = [
  {
    title: 'Independent Department Queues',
    description:
      'General Medicine, Dermatology, Orthopaedics, Paediatrics, and Dental each run separate queues so delays in one unit never stall another.',
    icon: 'bi-diagram-3',
  },
  {
    title: 'Online & Walk-In Token Support',
    description:
      'Supports both self-service online tokens from patients and receptionist-issued tokens for walk-in visitors in one unified queue.',
    icon: 'bi-people',
  },
  {
    title: 'Dynamic Wait-Time Estimates',
    description:
      'Wait times adjust automatically based on patients ahead in the queue and each department’s average consultation duration.',
    icon: 'bi-speedometer2',
  },
  {
    title: 'Safe Concurrent Token Handling',
    description:
      'Engineered to prevent duplicate active tokens per patient per day and keep sequential numbering accurate under simultaneous requests.',
    icon: 'bi-shield-check',
  },
  {
    title: 'Dedicated Doctor Console',
    description:
      'Assigned doctors can call the next patient, skip absent tokens, mark consultations complete, or pause and resume queue flow.',
    icon: 'bi-clipboard2-pulse',
  },
  {
    title: 'Admin Oversight & Reports',
    description:
      'Hospital administrators manage departments, create staff accounts, assign doctors, and monitor live queues and operational summaries.',
    icon: 'bi-bar-chart-line',
  },
];
