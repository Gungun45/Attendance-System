export interface SelectOption {
  label: string;
  value: string;
}

export const DEPARTMENTS: SelectOption[] = [
  { label: 'Computer Science', value: 'Computer Science' },
  { label: 'Information Technology', value: 'Information Technology' },
  { label: 'Data Science & AI', value: 'Data Science & AI' },
  { label: 'Electrical Engineering', value: 'Electrical Engineering' },
  { label: 'Mechanical Engineering', value: 'Mechanical Engineering' },
  { label: 'Civil Engineering', value: 'Civil Engineering' },
  { label: 'Business Administration', value: 'Business Administration' },
];

export const COURSES_BY_DEPARTMENT: Record<string, SelectOption[]> = {
  'Computer Science': [
    { label: 'B.Tech Computer Science', value: 'B.Tech Computer Science' },
    { label: 'B.Sc Computer Science', value: 'B.Sc Computer Science' },
    { label: 'M.Tech Computer Science', value: 'M.Tech Computer Science' },
    { label: 'MCA', value: 'MCA' },
  ],
  'Information Technology': [
    {
      label: 'B.Tech Information Technology',
      value: 'B.Tech Information Technology',
    },
    {
      label: 'B.Sc Information Technology',
      value: 'B.Sc Information Technology',
    },
    { label: 'M.Sc Information Systems', value: 'M.Sc Information Systems' },
  ],
  'Data Science & AI': [
    { label: 'B.Tech Data Science', value: 'B.Tech Data Science' },
    {
      label: 'B.Sc Artificial Intelligence',
      value: 'B.Sc Artificial Intelligence',
    },
    { label: 'M.Sc Data Science', value: 'M.Sc Data Science' },
  ],
  'Electrical Engineering': [
    { label: 'B.Tech Electrical Eng.', value: 'B.Tech Electrical Eng.' },
    { label: 'B.Tech Electronics & Comm.', value: 'B.Tech Electronics & Comm.' },
    { label: 'M.Tech Power Systems', value: 'M.Tech Power Systems' },
  ],
  'Mechanical Engineering': [
    { label: 'B.Tech Mechanical Eng.', value: 'B.Tech Mechanical Eng.' },
    { label: 'M.Tech Thermal Eng.', value: 'M.Tech Thermal Eng.' },
  ],
  'Civil Engineering': [
    { label: 'B.Tech Civil Eng.', value: 'B.Tech Civil Eng.' },
    { label: 'M.Tech Structural Eng.', value: 'M.Tech Structural Eng.' },
  ],
  'Business Administration': [
    { label: 'BBA', value: 'BBA' },
    { label: 'MBA', value: 'MBA' },
    { label: 'MBA Business Analytics', value: 'MBA Business Analytics' },
  ],
};

export const APP_INFO = {
  NAME: 'FaceSync',
  TAGLINE: 'Smart Attendance for a Smarter Campus',
  FOOTER_TAGLINE: 'Smarter Campus. Brighter Future.',
  VERSION: '1.0.0',
  PHASE_LABEL: 'Local Mock Mode • Supabase Pending',
} as const;
