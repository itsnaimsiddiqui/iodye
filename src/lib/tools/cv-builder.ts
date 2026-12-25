import { buildDocxFromBlocks, DocumentBlock } from './office-converter';

/* -------------------------------------------------------------------------- */
/*                                 Core Types                                 */
/* -------------------------------------------------------------------------- */

export type CvCategoryId =
  | 'corporate'
  | 'resume'
  | 'wedding-biodata'
  | 'academic'
  | 'fresher'
  | 'creative';

export type CvIndustryId =
  | 'law-firm'
  | 'software-tech'
  | 'finance-banking'
  | 'healthcare-medical'
  | 'management-consulting'
  | 'marketing-media'
  | 'architecture-engineering'
  | 'education-academia'
  | 'design-creative'
  | 'sales-bd'
  | 'hr-operations'
  | 'general';

export type CvTemplateId =
  | 'executive-classic'
  | 'modern-sidebar'
  | 'minimal-ats'
  | 'accent-header'
  | 'royal-biodata'
  | 'academic-serif';

export type CvFontPairing = 'sans' | 'serif' | 'editorial' | 'technical';
export type CvPageSize = 'A4' | 'LETTER';
export type CvDensity = 'compact' | 'balanced' | 'spacious';
export type PhotoShape = 'circle' | 'rounded' | 'portrait' | 'hidden';
export type BiodataMotif = 'ornamental' | 'bismillah' | 'auspicious' | 'minimal';

export type CareerSectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'languages'
  | 'references'
  | 'custom';

export type BiodataSectionKey =
  | 'personal'
  | 'educationCareer'
  | 'family'
  | 'partnerPreferences'
  | 'guardianContact'
  | 'custom';

export interface ExperienceItem {
  id: string;
  role: string;
  organization: string;
  location: string;
  startDate: string;
  endDate: string;
  current?: boolean;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  location: string;
  startDate: string;
  endDate: string;
  grade?: string;
  details?: string;
}

export interface ProjectItem {
  id: string;
  name: string;
  roleOrContext: string;
  date: string;
  link?: string;
  highlights: string[];
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  credentialId?: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  proficiency: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  title: string;
  organization: string;
  contact: string;
}

export interface CustomFieldPair {
  id: string;
  label: string;
  value: string;
}

export interface CustomSection {
  id: string;
  title: string;
  items: CustomFieldPair[];
}

export interface BiodataDetails {
  motif: BiodataMotif;
  customHeaderLine: string;
  personalFields: CustomFieldPair[];
  educationCareerFields: CustomFieldPair[];
  familyFields: CustomFieldPair[];
  partnerPreferenceFields: CustomFieldPair[];
  guardianContactFields: CustomFieldPair[];
  aboutMe: string;
}

export interface CvDesignConfig {
  template: CvTemplateId;
  accentColor: string;
  paperTint: 'white' | 'ivory' | 'warm-gray';
  fontPairing: CvFontPairing;
  pageSize: CvPageSize;
  density: CvDensity;
  photoShape: PhotoShape;
}

export interface CvDocument {
  version: 1;
  category: CvCategoryId;
  industry: CvIndustryId;
  design: CvDesignConfig;
  personal: {
    fullName: string;
    headline: string;
    email: string;
    phone: string;
    location: string;
    website: string;
    linkedin: string;
    photoDataUrl?: string;
    summary: string;
  };
  sectionTitles: Record<CareerSectionKey, string>;
  sectionOrder: CareerSectionKey[];
  hiddenSections: CareerSectionKey[];
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  languages: LanguageItem[];
  references: ReferenceItem[];
  customSections: CustomSection[];
  biodata: BiodataDetails;
  biodataSectionOrder: BiodataSectionKey[];
  hiddenBiodataSections: BiodataSectionKey[];
}

/* -------------------------------------------------------------------------- */
/*                     Catalogs: Categories, Industries, Themes               */
/* -------------------------------------------------------------------------- */

export interface CategoryMeta {
  id: CvCategoryId;
  name: string;
  shortName: string;
  description: string;
  recommendedTemplate: CvTemplateId;
  recommendedAccent: string;
  isBiodata: boolean;
  badge: string;
}

export const CV_CATEGORIES: CategoryMeta[] = [
  {
    id: 'corporate',
    name: 'Corporate & Executive CV',
    shortName: 'Corporate CV',
    description:
      'Formal, ATS-ready curriculum vitae tailored for corporate leadership, law firms, banks, and enterprise roles.',
    recommendedTemplate: 'executive-classic',
    recommendedAccent: '#1e3a5f',
    isBiodata: false,
    badge: 'ATS Standard',
  },
  {
    id: 'resume',
    name: 'Modern Career Resume',
    shortName: 'Modern Resume',
    description:
      'Focused, high-impact 1-to-2 page resume built to highlight measurable achievements, projects, and technical depth.',
    recommendedTemplate: 'modern-sidebar',
    recommendedAccent: '#026fc3',
    isBiodata: false,
    badge: '1-Page Impact',
  },
  {
    id: 'wedding-biodata',
    name: 'Wedding / Marriage Biodata',
    shortName: 'Wedding Biodata',
    description:
      'Elegant matrimonial biodata with personal profile, family background, education & career, partner preferences, and decorative frame.',
    recommendedTemplate: 'royal-biodata',
    recommendedAccent: '#8b2635',
    isBiodata: true,
    badge: 'Matrimonial',
  },
  {
    id: 'academic',
    name: 'Academic & Research CV',
    shortName: 'Academic CV',
    description:
      'Scholarly curriculum vitae for professors, PhD/Masters candidates, researchers, grants, and peer-reviewed publications.',
    recommendedTemplate: 'academic-serif',
    recommendedAccent: '#334155',
    isBiodata: false,
    badge: 'Scholarly',
  },
  {
    id: 'fresher',
    name: 'Fresh Graduate & Internship CV',
    shortName: 'Fresh Graduate',
    description:
      'Education-first layout emphasizing academic projects, internships, leadership, honors, and core skills.',
    recommendedTemplate: 'minimal-ats',
    recommendedAccent: '#0f766e',
    isBiodata: false,
    badge: 'Entry Level',
  },
  {
    id: 'creative',
    name: 'Creative & Portfolio Resume',
    shortName: 'Creative CV',
    description:
      'Expressive editorial header layout for designers, architects, marketers, and brand builders.',
    recommendedTemplate: 'accent-header',
    recommendedAccent: '#4f46e5',
    isBiodata: false,
    badge: 'Visual Brand',
  },
];

export interface IndustryMeta {
  id: CvIndustryId;
  name: string;
  shortName: string;
  description: string;
  recommendedTemplate: CvTemplateId;
  recommendedAccent: string;
  sectionLabels: Partial<Record<CareerSectionKey, string>>;
  atsKeywords: string[];
  actionVerbs: string[];
  bulletTemplates: string[];
}

export const CV_INDUSTRIES: IndustryMeta[] = [
  {
    id: 'law-firm',
    name: 'Law Firm & Legal Practice',
    shortName: 'Law Firm',
    description:
      'Tailored for advocates, barristers, corporate counsel, litigation associates, and paralegals.',
    recommendedTemplate: 'academic-serif',
    recommendedAccent: '#7c2d12',
    sectionLabels: {
      summary: 'Legal Profile',
      experience: 'Legal Experience & Clerkships',
      projects: 'Representative Matters & Cases',
      certifications: 'Bar Admissions & Court Enrollments',
      skills: 'Practice Areas & Legal Expertise',
    },
    atsKeywords: [
      'Litigation',
      'Due Diligence',
      'Contract Drafting',
      'Corporate M&A',
      'Arbitration',
      'Regulatory Compliance',
      'Legal Research',
      'Brief Writing',
      'Client Counseling',
      'Cross-Border Transactions',
    ],
    actionVerbs: [
      'Litigated',
      'Counseled',
      'Drafted',
      'Negotiated',
      'Arbitrated',
      'Represented',
      'Advised',
      'Structured',
    ],
    bulletTemplates: [
      'Drafted and negotiated cross-border commercial and M&A agreements valued at $25M+, cutting closing turnaround by 20%.',
      'Represented corporate and institutional clients in high-stakes commercial arbitration and appellate proceedings.',
      'Conducted multi-jurisdictional legal due diligence and authored comprehensive risk-mitigation memoranda for senior partners.',
    ],
  },
  {
    id: 'software-tech',
    name: 'Software Engineering & Tech',
    shortName: 'Software & Tech',
    description:
      'Engineered for full-stack, backend, frontend, AI/ML, DevOps, and cloud architects.',
    recommendedTemplate: 'modern-sidebar',
    recommendedAccent: '#026fc3',
    sectionLabels: {
      summary: 'Engineering Summary',
      experience: 'Engineering Experience',
      projects: 'Key Systems & Open Source',
      skills: 'Technical Stack',
      certifications: 'Cloud & Technical Certifications',
    },
    atsKeywords: [
      'TypeScript',
      'React',
      'Node.js',
      'System Architecture',
      'CI/CD',
      'PostgreSQL',
      'Cloud Infrastructure',
      'REST APIs',
      'Performance Optimization',
      'Automated Testing',
    ],
    actionVerbs: [
      'Architected',
      'Engineered',
      'Optimized',
      'Scaled',
      'Automated',
      'Migrated',
      'Shipped',
      'Reduced',
    ],
    bulletTemplates: [
      'Architected high-throughput API microservices handling 2M+ daily requests at 99.98% uptime and 42% lower p95 latency.',
      'Led TypeScript & Next.js frontend modernization, lifting Lighthouse performance scores from 68 to 98.',
      'Automated CI/CD deployment pipelines and unit test coverage (92%), reducing production rollbacks by 60%.',
    ],
  },
  {
    id: 'finance-banking',
    name: 'Finance, Banking & Accounting',
    shortName: 'Finance & Banking',
    description:
      'Built for investment bankers, financial analysts, chartered accountants, auditors, and risk officers.',
    recommendedTemplate: 'executive-classic',
    recommendedAccent: '#1e3a5f',
    sectionLabels: {
      summary: 'Executive Financial Profile',
      experience: 'Finance & Advisory Experience',
      projects: 'Selected Transactions & Deals',
      certifications: 'Professional Licenses & Credentials',
      skills: 'Financial Modeling & Domain Skills',
    },
    atsKeywords: [
      'Financial Modeling',
      'DCF Valuation',
      'IFRS',
      'Risk Management',
      'Portfolio Analysis',
      'FP&A',
      'Audit',
      'Capital Markets',
      'Treasury',
      'Regulatory Reporting',
    ],
    actionVerbs: [
      'Valued',
      'Forecasted',
      'Audited',
      'Structured',
      'Underwrote',
      'Reconciled',
      'Modeled',
      'Delivered',
    ],
    bulletTemplates: [
      'Built 3-statement and DCF valuation models supporting $140M in corporate debt refinancing and strategic acquisitions.',
      'Identified $1.8M in annual working-capital efficiencies through automated variance reporting and treasury controls.',
      'Led statutory audit and IFRS compliance reviews across 12 subsidiary entities with zero material audit findings.',
    ],
  },
  {
    id: 'healthcare-medical',
    name: 'Healthcare & Medical',
    shortName: 'Healthcare',
    description:
      'Structured for physicians, surgeons, dentists, nurses, pharmacists, and clinical researchers.',
    recommendedTemplate: 'executive-classic',
    recommendedAccent: '#0f766e',
    sectionLabels: {
      summary: 'Clinical Profile',
      experience: 'Clinical & Hospital Experience',
      projects: 'Clinical Research & Publications',
      certifications: 'Medical Licenses & Board Certifications',
      skills: 'Clinical Competencies & Procedures',
    },
    atsKeywords: [
      'Patient Care',
      'Clinical Diagnosis',
      'EMR/EHR',
      'Evidence-Based Medicine',
      'Quality Improvement',
      'Multidisciplinary Care',
      'Triage',
      'Infection Control',
    ],
    actionVerbs: [
      'Diagnosed',
      'Administered',
      'Supervised',
      'Triaged',
      'Coordinated',
      'Implemented',
      'Published',
    ],
    bulletTemplates: [
      'Managed inpatient and outpatient care for 35+ patients daily while maintaining a 98% patient satisfaction rating.',
      'Implemented evidence-based sepsis screening protocol that reduced ICU escalation times by 28%.',
      'Co-authored peer-reviewed clinical outcomes study presented at the annual regional medical symposium.',
    ],
  },
  {
    id: 'management-consulting',
    name: 'Management & Strategy Consulting',
    shortName: 'Consulting & Mgmt',
    description:
      'Designed for strategy consultants, product leaders, operations directors, and C-suite executives.',
    recommendedTemplate: 'executive-classic',
    recommendedAccent: '#0f172a',
    sectionLabels: {
      summary: 'Executive Summary',
      experience: 'Leadership & Consulting Experience',
      projects: 'Flagship Transformation Engagements',
      skills: 'Strategic & Operational Capabilities',
    },
    atsKeywords: [
      'P&L Ownership',
      'Go-to-Market Strategy',
      'Digital Transformation',
      'Stakeholder Alignment',
      'KPI Frameworks',
      'Operational Excellence',
      'Change Management',
      'Executive Advisory',
    ],
    actionVerbs: [
      'Spearheaded',
      'Transformed',
      'Orchestrated',
      'Turned around',
      'Directed',
      'Negotiated',
      'Accelerated',
    ],
    bulletTemplates: [
      'Spearheaded enterprise turnaround across 4 regional units, expanding EBITDA margin by 640 bps within 12 months.',
      'Advised C-suite leadership on pricing architecture and market expansion, unlocking $18M in net-new annual revenue.',
      'Directed cross-functional program of 45 specialists delivering ERP migration ahead of schedule and 11% under budget.',
    ],
  },
  {
    id: 'marketing-media',
    name: 'Marketing, Growth & Media',
    shortName: 'Marketing & Growth',
    description:
      'Tailored for growth marketers, SEO strategists, brand managers, PR leads, and content directors.',
    recommendedTemplate: 'accent-header',
    recommendedAccent: '#7c3aed',
    sectionLabels: {
      summary: 'Brand & Growth Profile',
      experience: 'Marketing & Campaign Experience',
      projects: 'Signature Campaigns & Case Studies',
      skills: 'Growth Channels & Martech Stack',
    },
    atsKeywords: [
      'SEO/SEM',
      'Performance Marketing',
      'Conversion Rate Optimization',
      'Brand Positioning',
      'Lifecycle CRM',
      'Attribution Analytics',
      'Content Strategy',
      'ROAS',
    ],
    actionVerbs: [
      'Scaled',
      'Launched',
      'Converted',
      'Positioned',
      'Grew',
      'Optimized',
      'Orchestrated',
    ],
    bulletTemplates: [
      'Scaled organic SEO traffic from 45K to 310K monthly sessions in 10 months, lowering blended CAC by 38%.',
      'Launched omnichannel product go-to-market campaign generating 4.8x ROAS across paid search and social.',
      'Redesigned lifecycle email & onboarding funnel, boosting trial-to-paid conversion rate by 24%.',
    ],
  },
  {
    id: 'architecture-engineering',
    name: 'Architecture & Civil Engineering',
    shortName: 'Architecture & Eng',
    description:
      'Built for architects, structural engineers, MEP leads, urban planners, and construction managers.',
    recommendedTemplate: 'minimal-ats',
    recommendedAccent: '#334155',
    sectionLabels: {
      summary: 'Engineering & Design Profile',
      experience: 'Project & Site Experience',
      projects: 'Signature Built & Design Projects',
      certifications: 'Professional Licensure & Safety',
      skills: 'CAD/BIM Software & Technical Standards',
    },
    atsKeywords: [
      'AutoCAD',
      'Revit BIM',
      'Structural Analysis',
      'Site Supervision',
      'BOQ Estimation',
      'LEED Sustainability',
      'Building Codes',
      'Project Scheduling',
    ],
    actionVerbs: [
      'Designed',
      'Supervised',
      'Engineered',
      'Certified',
      'Delivered',
      'Coordinated',
      'Inspected',
    ],
    bulletTemplates: [
      'Led architectural BIM coordination in Revit for a 22-story mixed-use tower ($48M), eliminating 140+ clash issues pre-construction.',
      'Supervised structural QA/QC and contractor schedules across 3 commercial sites with zero lost-time safety incidents.',
    ],
  },
  {
    id: 'education-academia',
    name: 'Education, Teaching & Academia',
    shortName: 'Academia',
    description:
      'Ideal for university faculty, school teachers, instructional designers, and research fellows.',
    recommendedTemplate: 'academic-serif',
    recommendedAccent: '#1d4ed8',
    sectionLabels: {
      summary: 'Research & Teaching Statement',
      experience: 'Academic & Teaching Appointments',
      projects: 'Publications, Grants & Presentations',
      certifications: 'Fellowships, Awards & Teaching Credentials',
      skills: 'Research Methodologies & Academic Tools',
    },
    atsKeywords: [
      'Curriculum Design',
      'Peer-Reviewed Publications',
      'Grant Writing',
      'Quantitative Research',
      'Mentorship',
      'Higher Education',
      'Assessment Design',
    ],
    actionVerbs: [
      'Published',
      'Instructed',
      'Mentored',
      'Authored',
      'Secured',
      'Designed',
      'Presented',
    ],
    bulletTemplates: [
      'Authored 6 peer-reviewed journal articles in Q1 international venues and secured $220K in competitive research grants.',
      'Designed and taught undergraduate & graduate seminars for 180+ students with 4.9/5.0 teaching evaluations.',
    ],
  },
  {
    id: 'design-creative',
    name: 'Product Design, UX & Creative',
    shortName: 'Design & UX',
    description:
      'Crafted for UX/UI designers, product designers, creative directors, and motion artists.',
    recommendedTemplate: 'accent-header',
    recommendedAccent: '#4f46e5',
    sectionLabels: {
      summary: 'Design Philosophy',
      experience: 'Design Experience',
      projects: 'Selected Case Studies',
      skills: 'Design Craft & Tools',
    },
    atsKeywords: [
      'Design Systems',
      'Figma',
      'User Research',
      'Interaction Design',
      'WCAG Accessibility',
      'Prototyping',
      'Information Architecture',
      'Usability Testing',
    ],
    actionVerbs: [
      'Crafted',
      'Redesigned',
      'Prototyped',
      'Unified',
      'Validated',
      'Elevated',
      'Facilitated',
    ],
    bulletTemplates: [
      'Built a multi-brand Figma design system adopted by 18 product squads, cutting UI handoff cycles by 45%.',
      'Redesigned checkout and onboarding flows validated through 30+ usability sessions, lifting completion by 19%.',
    ],
  },
  {
    id: 'sales-bd',
    name: 'Sales & Business Development',
    shortName: 'Sales & BD',
    description:
      'Optimized for enterprise account executives, SDR leads, partnerships, and revenue directors.',
    recommendedTemplate: 'modern-sidebar',
    recommendedAccent: '#0369a1',
    sectionLabels: {
      summary: 'Revenue & Commercial Profile',
      experience: 'Sales & Partnership Experience',
      projects: 'Key Enterprise Wins & Partnerships',
      skills: 'Sales Methodologies & CRM Stack',
    },
    atsKeywords: [
      'Enterprise SaaS',
      'Quota Attainment',
      'Pipeline Management',
      'Strategic Partnerships',
      'MEDDIC',
      'Salesforce',
      'Account Expansion',
      'Contract Negotiation',
    ],
    actionVerbs: [
      'Closed',
      'Exceeded',
      'Expanded',
      'Negotiated',
      'Prospected',
      'Retained',
      'Generated',
    ],
    bulletTemplates: [
      'Exceeded annual quota for 7 consecutive quarters (134% average attainment), closing $4.2M in net-new ARR.',
      'Expanded strategic enterprise accounts by 48% Net Revenue Retention through executive QBRs and multi-year renewals.',
    ],
  },
  {
    id: 'hr-operations',
    name: 'HR & People Operations',
    shortName: 'HR & People',
    description:
      'Designed for HR business partners, talent acquisition leads, L&D managers, and operations heads.',
    recommendedTemplate: 'minimal-ats',
    recommendedAccent: '#047857',
    sectionLabels: {
      summary: 'People Leadership Profile',
      experience: 'HR & Talent Experience',
      projects: 'People Programs & Policy Initiatives',
      skills: 'HRIS, Compliance & Talent Capabilities',
    },
    atsKeywords: [
      'Talent Acquisition',
      'Employee Retention',
      'Performance Management',
      'Compensation & Benefits',
      'HRIS',
      'Labor Law Compliance',
      'Organizational Design',
    ],
    actionVerbs: [
      'Recruited',
      'Retained',
      'Standardized',
      'Onboarded',
      'Resolved',
      'Implemented',
      'Partnered',
    ],
    bulletTemplates: [
      'Led full-cycle hiring for 85+ engineering and commercial roles, reducing average time-to-fill from 54 to 29 days.',
      'Redesigned onboarding and manager coaching programs, reducing first-year voluntary attrition by 31%.',
    ],
  },
  {
    id: 'general',
    name: 'General & Multi-Industry',
    shortName: 'General',
    description:
      'Versatile, recruiter-approved structure suitable for any profession, administrative role, or career pivot.',
    recommendedTemplate: 'executive-classic',
    recommendedAccent: '#0f172a',
    sectionLabels: {},
    atsKeywords: [
      'Project Management',
      'Cross-Functional Collaboration',
      'Process Improvement',
      'Communication',
      'Problem Solving',
      'Stakeholder Management',
    ],
    actionVerbs: [
      'Managed',
      'Delivered',
      'Improved',
      'Coordinated',
      'Streamlined',
      'Achieved',
      'Supported',
    ],
    bulletTemplates: [
      'Streamlined weekly reporting workflows across 3 departments, saving 12+ hours per week and improving data accuracy.',
      'Coordinated end-to-end project delivery for 15+ client deliverables with 99% on-time completion.',
    ],
  },
];

export interface TemplateMeta {
  id: CvTemplateId;
  name: string;
  tagline: string;
  bestFor: string;
  atsScoreBonus: number;
}

export const CV_TEMPLATES: TemplateMeta[] = [
  {
    id: 'executive-classic',
    name: 'Executive Classic',
    tagline: 'Single-column corporate authority with refined section dividers.',
    bestFor: 'Corporate, Banking, Law, Leadership',
    atsScoreBonus: 10,
  },
  {
    id: 'modern-sidebar',
    name: 'Modern Split Sidebar',
    tagline: 'Two-column studio layout with tinted contact & skills rail.',
    bestFor: 'Tech, Product, Sales, Modern Resumes',
    atsScoreBonus: 8,
  },
  {
    id: 'minimal-ats',
    name: 'Minimalist ATS Clean',
    tagline: 'Ultra-clean, recruiter-first layout built for 100% ATS parsing.',
    bestFor: 'ATS Portals, Graduates, Consulting',
    atsScoreBonus: 10,
  },
  {
    id: 'accent-header',
    name: 'Bold Accent Header',
    tagline: 'Distinctive top banner header with portrait framing and structured body.',
    bestFor: 'Creative, Marketing, Design, Modern CVs',
    atsScoreBonus: 7,
  },
  {
    id: 'royal-biodata',
    name: 'Royal Biodata Frame',
    tagline: 'Ornamental double border, cultural motif crest & clean matrimonial grid.',
    bestFor: 'Wedding & Marriage Biodata',
    atsScoreBonus: 8,
  },
  {
    id: 'academic-serif',
    name: 'Legal & Academic Serif',
    tagline: 'Formal scholarly typography with balanced margins and timeless poise.',
    bestFor: 'Law Firms, Barristers, Academia, PhD',
    atsScoreBonus: 10,
  },
];

export interface ColorPaletteOption {
  name: string;
  hex: string;
}

export const COLOR_PALETTES: ColorPaletteOption[] = [
  { name: 'Executive Navy', hex: '#1e3a5f' },
  { name: 'iodye Blue', hex: '#026fc3' },
  { name: 'Legal Burgundy', hex: '#7c2d12' },
  { name: 'Wedding Crimson', hex: '#8b2635' },
  { name: 'Royal Gold', hex: '#926c15' },
  { name: 'Forest Emerald', hex: '#0f766e' },
  { name: 'Modern Indigo', hex: '#4f46e5' },
  { name: 'Pure Charcoal', hex: '#1e293b' },
];

export const DEFAULT_CAREER_SECTION_TITLES: Record<CareerSectionKey, string> = {
  summary: 'Professional Summary',
  experience: 'Work Experience',
  education: 'Education',
  skills: 'Core Skills',
  projects: 'Key Projects',
  certifications: 'Certifications & Awards',
  languages: 'Languages',
  references: 'References',
  custom: 'Additional Information',
};

export const DEFAULT_CAREER_SECTION_ORDER: CareerSectionKey[] = [
  'summary',
  'experience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
  'references',
  'custom',
];

export const DEFAULT_BIODATA_SECTION_ORDER: BiodataSectionKey[] = [
  'personal',
  'educationCareer',
  'family',
  'partnerPreferences',
  'guardianContact',
  'custom',
];

export const BIODATA_SECTION_LABELS: Record<BiodataSectionKey, string> = {
  personal: 'Personal Details',
  educationCareer: 'Education & Profession',
  family: 'Family Background',
  partnerPreferences: 'Partner Preferences',
  guardianContact: 'Contact & Guardian Details',
  custom: 'Additional Notes',
};

export function getCategoryMeta(id: CvCategoryId): CategoryMeta {
  return CV_CATEGORIES.find((c) => c.id === id) || CV_CATEGORIES[0];
}

export function getIndustryMeta(id: CvIndustryId): IndustryMeta {
  return CV_INDUSTRIES.find((i) => i.id === id) || CV_INDUSTRIES[CV_INDUSTRIES.length - 1];
}

export function getSectionTitlesForIndustry(industryId: CvIndustryId): Record<CareerSectionKey, string> {
  const meta = getIndustryMeta(industryId);
  return {
    ...DEFAULT_CAREER_SECTION_TITLES,
    ...meta.sectionLabels,
  };
}

/* -------------------------------------------------------------------------- */
/*                     Rich Sample Document Generators                        */
/* -------------------------------------------------------------------------- */

function makeDefaultBiodata(): BiodataDetails {
  return {
    motif: 'ornamental',
    customHeaderLine: 'MARRIAGE BIODATA',
    aboutMe:
      'Family-oriented, ambitious, and grounded individual who values mutual respect, continuous learning, travel, and balancing a fulfilling career with warm family traditions.',
    personalFields: [
      { id: 'p-1', label: 'Full Name', value: 'Arafat Rahman Chowdhury' },
      { id: 'p-2', label: 'Date of Birth & Age', value: '14 October 1996 (29 Years)' },
      { id: 'p-3', label: 'Height', value: '5\' 10" (178 cm)' },
      { id: 'p-4', label: 'Blood Group', value: 'O+ (Positive)' },
      { id: 'p-5', label: 'Religion / Faith', value: 'Islam (Sunni)' },
      { id: 'p-6', label: 'Marital Status', value: 'Never Married' },
      { id: 'p-7', label: 'Nationality', value: 'Bangladeshi' },
      { id: 'p-8', label: 'Present Address', value: 'Dhanmondi, Dhaka, Bangladesh' },
      { id: 'p-9', label: 'Permanent / Hometown', value: 'Sylhet Sadar, Sylhet' },
      { id: 'p-10', label: 'Hobbies & Interests', value: 'Reading, Photography, Badminton, Travel' },
    ],
    educationCareerFields: [
      { id: 'ec-1', label: 'Highest Education', value: 'M.Sc. in Computer Science, University of Dhaka' },
      { id: 'ec-2', label: 'Undergraduate', value: 'B.Sc. in Software Engineering (CGPA 3.84/4.00)' },
      { id: 'ec-3', label: 'Current Profession', value: 'Senior Software Architect' },
      { id: 'ec-4', label: 'Organization', value: 'Global FinTech Systems Ltd.' },
      { id: 'ec-5', label: 'Work Location', value: 'Dhaka (Hybrid / Remote International)' },
    ],
    familyFields: [
      { id: 'f-1', label: "Father's Name", value: 'Md. Mahbubur Rahman Chowdhury' },
      { id: 'f-2', label: "Father's Occupation", value: 'Retired Senior Bank Executive (Sonali Bank)' },
      { id: 'f-3', label: "Mother's Name", value: 'Mrs. Farhana Yasmin' },
      { id: 'f-4', label: "Mother's Occupation", value: 'Homemaker & Former College Lecturer' },
      { id: 'f-5', label: 'Siblings', value: '1 Younger Sister (MBBS Doctor, Married)' },
      { id: 'f-6', label: 'Family Type & Values', value: 'Nuclear, Educated, Moderate & Family-Oriented' },
    ],
    partnerPreferenceFields: [
      { id: 'pp-1', label: 'Preferred Age', value: '23 – 27 Years' },
      { id: 'pp-2', label: 'Education', value: 'Graduate / Postgraduate from a reputed institution' },
      { id: 'pp-3', label: 'Profession', value: 'Open to career-oriented or homemaker' },
      { id: 'pp-4', label: 'Qualities', value: 'Kind-hearted, respectful, educated, and family-minded' },
    ],
    guardianContactFields: [
      { id: 'gc-1', label: 'Contact Person', value: 'Md. Mahbubur Rahman Chowdhury (Father)' },
      { id: 'gc-2', label: 'Phone / WhatsApp', value: '+880 1711-000000' },
      { id: 'gc-3', label: 'Email', value: 'family.chowdhury@example.com' },
      { id: 'gc-4', label: 'Residence', value: 'Road 9/A, Dhanmondi, Dhaka-1209' },
    ],
  };
}

export function createSampleDocument(
  category: CvCategoryId = 'corporate',
  industry: CvIndustryId = 'management-consulting'
): CvDocument {
  const catMeta = getCategoryMeta(category);
  const indMeta = getIndustryMeta(industry);

  // Wedding / Marriage Biodata Preset
  if (category === 'wedding-biodata') {
    const biodata = makeDefaultBiodata();
    return {
      version: 1,
      category: 'wedding-biodata',
      industry: 'general',
      design: {
        template: 'royal-biodata',
        accentColor: '#8b2635',
        paperTint: 'ivory',
        fontPairing: 'editorial',
        pageSize: 'A4',
        density: 'balanced',
        photoShape: 'portrait',
      },
      personal: {
        fullName: 'Arafat Rahman Chowdhury',
        headline: 'Senior Software Architect • Dhaka, Bangladesh',
        email: 'family.chowdhury@example.com',
        phone: '+880 1711-000000',
        location: 'Dhanmondi, Dhaka',
        website: '',
        linkedin: '',
        summary: biodata.aboutMe,
      },
      sectionTitles: getSectionTitlesForIndustry('general'),
      sectionOrder: [...DEFAULT_CAREER_SECTION_ORDER],
      hiddenSections: ['references', 'custom'],
      experience: [],
      education: [],
      skills: [],
      projects: [],
      certifications: [],
      languages: [],
      references: [],
      customSections: [],
      biodata,
      biodataSectionOrder: [...DEFAULT_BIODATA_SECTION_ORDER],
      hiddenBiodataSections: ['custom'],
    };
  }

  // Law Firm & Legal Preset
  if (industry === 'law-firm') {
    return {
      version: 1,
      category,
      industry: 'law-firm',
      design: {
        template: category === 'creative' ? 'accent-header' : 'academic-serif',
        accentColor: indMeta.recommendedAccent,
        paperTint: 'white',
        fontPairing: 'editorial',
        pageSize: 'A4',
        density: 'balanced',
        photoShape: 'hidden',
      },
      personal: {
        fullName: 'Barrister Nadia Sultana Karim, LL.M.',
        headline: 'Senior Corporate & Commercial Litigation Associate',
        email: 'nadia.karim@example-chambers.com',
        phone: '+44 20 7946 0192',
        location: 'London, UK / Dhaka, BD',
        website: 'nadiakarim-law.example',
        linkedin: 'linkedin.com/in/nadiakarim-legal',
        summary:
          'Senior Corporate & Dispute Resolution Counsel with 7+ years advising multinational corporations, financial institutions, and founders on cross-border M&A, commercial arbitration, and regulatory compliance across English and South Asian jurisdictions.',
      },
      sectionTitles: getSectionTitlesForIndustry('law-firm'),
      sectionOrder: [
        'summary',
        'experience',
        'projects',
        'education',
        'certifications',
        'skills',
        'languages',
        'references',
        'custom',
      ],
      hiddenSections: ['custom'],
      experience: [
        {
          id: 'exp-1',
          role: 'Senior Associate — Corporate M&A & Arbitration',
          organization: 'Sterling, Vance & Partners LLP',
          location: 'London, UK',
          startDate: 'Jan 2022',
          endDate: 'Present',
          current: true,
          bullets: [
            'Drafted and negotiated cross-border share purchase, shareholders, and financing agreements exceeding $180M in aggregate deal value.',
            'Represented infrastructure and banking clients in SIAC and ICC commercial arbitrations, achieving favorable awards in 4 consecutive matters.',
            'Led a team of 5 junior associates conducting multi-jurisdictional legal due diligence and regulatory clearance filings.',
          ],
        },
        {
          id: 'exp-2',
          role: 'Associate — Commercial Litigation & Corporate Advisory',
          organization: 'Chambers of Justice M. H. Rahman & Associates',
          location: 'Dhaka, Bangladesh',
          startDate: 'Mar 2019',
          endDate: 'Dec 2021',
          bullets: [
            'Appeared before High Court Division benches in company matters, writ petitions, and commercial injunction hearings.',
            'Advised 18+ fintech and telecom enterprises on central bank licensing, data governance, and commercial contracts.',
            'Authored appellate briefs and statutory interpretation opinions adopted in 3 reported commercial precedents.',
          ],
        },
      ],
      projects: [
        {
          id: 'proj-1',
          name: 'Cross-Border Energy Infrastructure Joint Venture ($95M)',
          roleOrContext: 'Lead Drafting Counsel',
          date: '2024',
          highlights: [
            'Structured joint venture governance, EPC risk allocation, and sovereign guarantee clauses across 3 jurisdictions.',
          ],
        },
        {
          id: 'proj-2',
          name: 'International Telecom Licensing Arbitration (SIAC)',
          roleOrContext: 'Co-Counsel for Claimant',
          date: '2023',
          highlights: [
            'Prepared witness statements, quantum submissions, and cross-examination outlines resulting in a $14.2M settlement.',
          ],
        },
      ],
      education: [
        {
          id: 'edu-1',
          degree: 'LL.M. in International Commercial Law (Distinction)',
          institution: 'University College London (UCL)',
          location: 'London, UK',
          startDate: '2018',
          endDate: '2019',
          grade: 'Distinction',
          details: 'Dissertation: Cross-Border Enforcement of Emergency Arbitral Awards.',
        },
        {
          id: 'edu-2',
          degree: 'LL.B. (Hons) — First Class',
          institution: 'University of London',
          location: 'London, UK',
          startDate: '2014',
          endDate: '2017',
          grade: 'First Class Honours',
        },
      ],
      certifications: [
        {
          id: 'cert-1',
          title: 'Called to the Bar of England and Wales',
          issuer: 'The Honourable Society of Lincoln’s Inn',
          date: '2018',
        },
        {
          id: 'cert-2',
          title: 'Advocate, Supreme Court (High Court Division)',
          issuer: 'Bangladesh Bar Council',
          date: '2020',
        },
      ],
      skills: [
        {
          id: 'sk-1',
          category: 'Practice Areas',
          items: [
            'Corporate M&A',
            'Commercial Arbitration (ICC / SIAC)',
            'Banking & Project Finance',
            'Regulatory Compliance',
            'Contract Drafting',
          ],
        },
        {
          id: 'sk-2',
          category: 'Legal Tools & Research',
          items: ['Westlaw', 'LexisNexis', 'Relativity eDiscovery', 'Legal Due Diligence'],
        },
      ],
      languages: [
        { id: 'lang-1', name: 'English', proficiency: 'Native / Legal Fluency' },
        { id: 'lang-2', name: 'Bengali', proficiency: 'Native' },
      ],
      references: [
        {
          id: 'ref-1',
          name: 'Available upon request',
          title: 'Senior Partner & Academic Referees',
          organization: 'Sterling, Vance & Partners LLP',
          contact: 'Provided confidentially during final interview stage',
        },
      ],
      customSections: [],
      biodata: makeDefaultBiodata(),
      biodataSectionOrder: [...DEFAULT_BIODATA_SECTION_ORDER],
      hiddenBiodataSections: ['custom'],
    };
  }

  // Software Engineering & Tech Preset
  if (industry === 'software-tech') {
    return {
      version: 1,
      category,
      industry: 'software-tech',
      design: {
        template: category === 'corporate' ? 'executive-classic' : 'modern-sidebar',
        accentColor: indMeta.recommendedAccent,
        paperTint: 'white',
        fontPairing: 'technical',
        pageSize: 'A4',
        density: 'balanced',
        photoShape: 'hidden',
      },
      personal: {
        fullName: 'Tanvir Ahmed Siddiqui',
        headline: 'Senior Full-Stack & Distributed Systems Engineer',
        email: 'tanvir.dev@example.com',
        phone: '+1 (415) 555-0194',
        location: 'San Francisco, CA (Remote)',
        website: 'github.com/tanvir-dev',
        linkedin: 'linkedin.com/in/tanvir-engineer',
        summary:
          'Product-minded Senior Software Engineer with 6+ years building low-latency web platforms, TypeScript/Next.js applications, and distributed cloud APIs serving 3M+ monthly active users.',
      },
      sectionTitles: getSectionTitlesForIndustry('software-tech'),
      sectionOrder: [
        'summary',
        'experience',
        'projects',
        'skills',
        'education',
        'certifications',
        'languages',
        'references',
        'custom',
      ],
      hiddenSections: ['references', 'custom'],
      experience: [
        {
          id: 'exp-1',
          role: 'Senior Software Engineer',
          organization: 'CloudScale Payments Inc.',
          location: 'San Francisco, CA',
          startDate: 'May 2022',
          endDate: 'Present',
          current: true,
          bullets: [
            'Architected event-driven settlement APIs in TypeScript & Go handling 2.4M daily transactions at 99.99% availability.',
            'Cut dashboard p95 page load from 1.9s to 340ms by implementing edge caching on Cloudflare Workers and React Server Components.',
            'Mentored 6 engineers and introduced automated Vitest/Playwright suites, reducing production regressions by 58%.',
          ],
        },
        {
          id: 'exp-2',
          role: 'Full-Stack Engineer',
          organization: 'NovaGrid Analytics',
          location: 'Remote',
          startDate: 'Jul 2019',
          endDate: 'Apr 2022',
          bullets: [
            'Built real-time collaborative analytics workspace in React, PostgreSQL, and WebSockets adopted by 400+ B2B teams.',
            'Engineered client-side WebAssembly CSV/PDF export pipeline, reducing backend compute costs by $4,200/month.',
          ],
        },
      ],
      projects: [
        {
          id: 'proj-1',
          name: 'EdgeKV Studio (Open Source)',
          roleOrContext: 'Creator • 1.8k GitHub Stars',
          date: '2024',
          link: 'github.com/tanvir-dev/edgekv',
          highlights: [
            'Zero-dependency browser workbench for inspecting Cloudflare KV/D1 snapshots locally with sub-10ms filtering.',
          ],
        },
      ],
      education: [
        {
          id: 'edu-1',
          degree: 'B.Sc. in Computer Science & Engineering',
          institution: 'Bangladesh University of Engineering and Technology (BUET)',
          location: 'Dhaka',
          startDate: '2015',
          endDate: '2019',
          grade: 'CGPA 3.82 / 4.00',
        },
      ],
      certifications: [
        {
          id: 'cert-1',
          title: 'AWS Certified Solutions Architect – Professional',
          issuer: 'Amazon Web Services',
          date: '2023',
        },
      ],
      skills: [
        {
          id: 'sk-1',
          category: 'Languages & Frameworks',
          items: ['TypeScript', 'React 19', 'Next.js', 'Node.js', 'Go', 'Python'],
        },
        {
          id: 'sk-2',
          category: 'Infrastructure & Data',
          items: ['PostgreSQL', 'Redis', 'Cloudflare Workers', 'Docker', 'Kubernetes', 'CI/CD'],
        },
      ],
      languages: [
        { id: 'lang-1', name: 'English', proficiency: 'Fluent' },
        { id: 'lang-2', name: 'Bengali', proficiency: 'Native' },
      ],
      references: [],
      customSections: [],
      biodata: makeDefaultBiodata(),
      biodataSectionOrder: [...DEFAULT_BIODATA_SECTION_ORDER],
      hiddenBiodataSections: ['custom'],
    };
  }

  // Academic & Research Preset
  if (category === 'academic' || industry === 'education-academia') {
    return {
      version: 1,
      category: category === 'academic' ? 'academic' : category,
      industry: 'education-academia',
      design: {
        template: 'academic-serif',
        accentColor: '#1e3a5f',
        paperTint: 'white',
        fontPairing: 'serif',
        pageSize: 'A4',
        density: 'balanced',
        photoShape: 'hidden',
      },
      personal: {
        fullName: 'Dr. Farzana Hossain, Ph.D.',
        headline: 'Assistant Professor of Applied Data Science & Public Policy',
        email: 'f.hossain@university.example.edu',
        phone: '+1 (617) 555-0182',
        location: 'Boston, MA',
        website: 'scholar.google.com/example',
        linkedin: 'orcid.org/0000-0002-1825-0097',
        summary:
          'Interdisciplinary researcher specializing in interpretable machine learning for urban climate resilience and healthcare equity. Author of 14 peer-reviewed publications and Principal Investigator on $680K in externally funded research.',
      },
      sectionTitles: getSectionTitlesForIndustry('education-academia'),
      sectionOrder: [
        'summary',
        'education',
        'experience',
        'projects',
        'certifications',
        'skills',
        'languages',
        'references',
        'custom',
      ],
      hiddenSections: ['custom'],
      experience: [
        {
          id: 'exp-1',
          role: 'Assistant Professor (Tenure Track)',
          organization: 'Department of Data & Policy Studies, Atlantic State University',
          location: 'Boston, MA',
          startDate: 'Sep 2022',
          endDate: 'Present',
          current: true,
          bullets: [
            'Lead a 7-member research lab investigating causal inference models for municipal flood early-warning systems.',
            'Teach graduate Statistical Learning and undergraduate Quantitative Methods (mean evaluation 4.88/5.0).',
          ],
        },
        {
          id: 'exp-2',
          role: 'Postdoctoral Research Fellow',
          organization: 'Center for Computational Social Science',
          location: 'Cambridge, MA',
          startDate: 'Aug 2020',
          endDate: 'Aug 2022',
          bullets: [
            'Co-authored 5 Q1 journal papers on geospatial risk modeling across South Asian coastal megacities.',
          ],
        },
      ],
      projects: [
        {
          id: 'proj-1',
          name: 'Hossain, F. et al. (2024). Interpretable Spatio-Temporal Risk Graphs for Urban Resilience.',
          roleOrContext: 'Nature Computational Science (Q1, IF 16.0)',
          date: '2024',
          highlights: [
            'Demonstrated 31% higher early-detection accuracy using open satellite telemetry across 18 coastal cities.',
          ],
        },
      ],
      education: [
        {
          id: 'edu-1',
          degree: 'Ph.D. in Data Science & Public Policy',
          institution: 'University of Toronto',
          location: 'Toronto, Canada',
          startDate: '2016',
          endDate: '2020',
          details: 'Thesis: Transparent Predictive Systems for High-Stakes Public Resource Allocation.',
        },
        {
          id: 'edu-2',
          degree: 'M.Sc. in Statistics (Summa Cum Laude)',
          institution: 'University of Dhaka',
          location: 'Dhaka, Bangladesh',
          startDate: '2014',
          endDate: '2015',
        },
      ],
      certifications: [
        {
          id: 'cert-1',
          title: 'NSF Early Career Research Grant ($420,000, PI)',
          issuer: 'National Science Foundation',
          date: '2023',
        },
      ],
      skills: [
        {
          id: 'sk-1',
          category: 'Research & Statistical Tools',
          items: ['Python', 'R', 'PyTorch', 'Causal Inference', 'GIS', 'LaTeX'],
        },
      ],
      languages: [
        { id: 'lang-1', name: 'English', proficiency: 'Academic Fluency' },
        { id: 'lang-2', name: 'Bengali', proficiency: 'Native' },
      ],
      references: [
        {
          id: 'ref-1',
          name: 'Prof. David Lin, Ph.D.',
          title: 'Chair, Department of Statistical Sciences',
          organization: 'University of Toronto',
          contact: 'd.lin@university.example.edu',
        },
      ],
      customSections: [],
      biodata: makeDefaultBiodata(),
      biodataSectionOrder: [...DEFAULT_BIODATA_SECTION_ORDER],
      hiddenBiodataSections: ['custom'],
    };
  }

  // Fresh Graduate Preset
  if (category === 'fresher') {
    return {
      version: 1,
      category: 'fresher',
      industry,
      design: {
        template: 'minimal-ats',
        accentColor: indMeta.recommendedAccent,
        paperTint: 'white',
        fontPairing: 'sans',
        pageSize: 'A4',
        density: 'balanced',
        photoShape: 'hidden',
      },
      personal: {
        fullName: 'Rafiul Islam Chowdhury',
        headline: `${indMeta.shortName} Graduate & Junior Associate Candidate`,
        email: 'rafiul.grad@example.com',
        phone: '+880 1812-000000',
        location: 'Dhaka, Bangladesh',
        website: 'portfolio.rafiul.example',
        linkedin: 'linkedin.com/in/rafiul-grad',
        summary: `High-achieving university graduate with strong analytical foundations, hands-on internship exposure in ${indMeta.name}, and a proven track record of delivering structured team projects on deadline.`,
      },
      sectionTitles: getSectionTitlesForIndustry(industry),
      sectionOrder: [
        'summary',
        'education',
        'projects',
        'experience',
        'skills',
        'certifications',
        'languages',
        'references',
        'custom',
      ],
      hiddenSections: ['references', 'custom'],
      experience: [
        {
          id: 'exp-1',
          role: 'Summer Intern',
          organization: 'Apex Advisory & Operations Group',
          location: 'Dhaka',
          startDate: 'Jun 2025',
          endDate: 'Sep 2025',
          bullets: [
            indMeta.bulletTemplates[0] ||
              'Supported client research and reporting workflows, cutting weekly preparation time by 25%.',
            'Presented final capstone recommendations to 4 department heads, earning an offer for extended consultancy.',
          ],
        },
      ],
      projects: [
        {
          id: 'proj-1',
          name: 'Final-Year Capstone Research & Implementation',
          roleOrContext: 'Team Lead (4 Members)',
          date: '2025',
          highlights: [
            'Designed end-to-end solution awarded Best Capstone Project out of 42 graduating teams.',
          ],
        },
      ],
      education: [
        {
          id: 'edu-1',
          degree: 'Bachelor of Business / Science (Honours)',
          institution: 'North South University',
          location: 'Dhaka, Bangladesh',
          startDate: '2022',
          endDate: '2026',
          grade: 'CGPA 3.89 / 4.00 (Magna Cum Laude)',
          details: 'Dean’s List for 6 consecutive semesters; Vice President of Career & Case Club.',
        },
      ],
      certifications: [
        {
          id: 'cert-1',
          title: 'National Case Competition — 1st Runner-Up',
          issuer: 'National Business & Strategy Summit',
          date: '2025',
        },
      ],
      skills: [
        {
          id: 'sk-1',
          category: 'Core Competencies',
          items: indMeta.atsKeywords.slice(0, 6),
        },
      ],
      languages: [
        { id: 'lang-1', name: 'English', proficiency: 'Fluent (IELTS 8.0)' },
        { id: 'lang-2', name: 'Bengali', proficiency: 'Native' },
      ],
      references: [],
      customSections: [],
      biodata: makeDefaultBiodata(),
      biodataSectionOrder: [...DEFAULT_BIODATA_SECTION_ORDER],
      hiddenBiodataSections: ['custom'],
    };
  }

  // Default Corporate / Modern / Creative Preset dynamically tailored to chosen Industry!
  return {
    version: 1,
    category,
    industry,
    design: {
      template:
        category === 'creative'
          ? 'accent-header'
          : category === 'resume'
          ? 'modern-sidebar'
          : indMeta.recommendedTemplate || catMeta.recommendedTemplate,
      accentColor: indMeta.recommendedAccent || catMeta.recommendedAccent,
      paperTint: 'white',
      fontPairing: category === 'corporate' ? 'editorial' : 'sans',
      pageSize: 'A4',
      density: 'balanced',
      photoShape: category === 'creative' ? 'circle' : 'hidden',
    },
    personal: {
      fullName: 'Sadia Afrin Rahman',
      headline: `Senior ${indMeta.shortName} Specialist & Team Lead`,
      email: 'sadia.rahman@example.com',
      phone: '+1 (212) 555-0148',
      location: 'New York, NY / Hybrid',
      website: 'sadiarahman.example',
      linkedin: 'linkedin.com/in/sadia-rahman',
      summary: `Results-driven ${indMeta.name} professional with 8+ years leading high-visibility initiatives, cross-functional teams, and executive client relationships. Recognized for combining strategic rigor with measurable commercial execution.`,
    },
    sectionTitles: getSectionTitlesForIndustry(industry),
    sectionOrder: [...DEFAULT_CAREER_SECTION_ORDER],
    hiddenSections: ['custom'],
    experience: [
      {
        id: 'exp-1',
        role: `Senior Manager — ${indMeta.shortName}`,
        organization: 'Meridian Global Partners',
        location: 'New York, NY',
        startDate: 'Mar 2022',
        endDate: 'Present',
        current: true,
        bullets: [
          indMeta.bulletTemplates[0] ||
            'Spearheaded multi-market expansion initiatives driving $12M in annual revenue growth.',
          indMeta.bulletTemplates[1] ||
            'Streamlined operational workflows across 4 teams, improving turnaround efficiency by 34%.',
          'Mentored a team of 8 specialists and presented quarterly performance roadmaps to executive leadership.',
        ],
      },
      {
        id: 'exp-2',
        role: `${indMeta.shortName} Specialist`,
        organization: 'Veritas Enterprise Group',
        location: 'London, UK',
        startDate: 'Jun 2018',
        endDate: 'Feb 2022',
        bullets: [
          indMeta.bulletTemplates[2] ||
            'Delivered 20+ client engagements ahead of schedule with 97% stakeholder satisfaction.',
          'Standardized reporting templates and quality review checklists adopted firm-wide.',
        ],
      },
    ],
    projects: [
      {
        id: 'proj-1',
        name: `Enterprise ${indMeta.shortName} Modernization Program`,
        roleOrContext: 'Program Lead',
        date: '2024',
        highlights: [
          'Unified legacy operations into a transparent KPI framework, cutting recurring bottlenecks by 41%.',
        ],
      },
    ],
    education: [
      {
        id: 'edu-1',
        degree: 'Master of Business Administration (MBA) — Strategy & Finance',
        institution: 'London Business School',
        location: 'London, UK',
        startDate: '2016',
        endDate: '2018',
        grade: 'Distinction',
      },
      {
        id: 'edu-2',
        degree: 'Bachelor of Arts / Science (Honours)',
        institution: 'University of Dhaka',
        location: 'Dhaka, Bangladesh',
        startDate: '2012',
        endDate: '2016',
        grade: 'First Class',
      },
    ],
    certifications: [
      {
        id: 'cert-1',
        title: `Certified ${indMeta.shortName} Professional Credential`,
        issuer: 'International Institute of Excellence',
        date: '2023',
      },
    ],
    skills: [
      {
        id: 'sk-1',
        category: 'Core Domain Expertise',
        items: indMeta.atsKeywords.slice(0, 5),
      },
      {
        id: 'sk-2',
        category: 'Leadership & Operations',
        items: indMeta.atsKeywords.slice(5, 9).length
          ? indMeta.atsKeywords.slice(5, 9)
          : ['Stakeholder Management', 'Executive Reporting', 'Team Leadership'],
      },
    ],
    languages: [
      { id: 'lang-1', name: 'English', proficiency: 'Full Professional Fluency' },
      { id: 'lang-2', name: 'Bengali', proficiency: 'Native' },
    ],
    references: [
      {
        id: 'ref-1',
        name: 'Available upon request',
        title: 'Executive & Client References',
        organization: 'Meridian Global Partners',
        contact: 'Provided upon shortlist',
      },
    ],
    customSections: [],
    biodata: makeDefaultBiodata(),
    biodataSectionOrder: [...DEFAULT_BIODATA_SECTION_ORDER],
    hiddenBiodataSections: ['custom'],
  };
}

/* -------------------------------------------------------------------------- */
/*                     Real-Time ATS & Readiness Analyzer                     */
/* -------------------------------------------------------------------------- */

export interface ReadinessCheckItem {
  id: string;
  label: string;
  passed: boolean;
  tip: string;
  weight: number;
}

export interface ReadinessReport {
  score: number;
  tier: 'Excellent' | 'Strong' | 'Good' | 'Needs Polish';
  wordCount: number;
  matchedIndustryKeywords: string[];
  missingIndustryKeywords: string[];
  checks: ReadinessCheckItem[];
}

export function analyzeCvReadiness(doc: CvDocument): ReadinessReport {
  const isBiodata = doc.category === 'wedding-biodata';
  const plainText = generatePlainText(doc);
  const words = plainText.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  if (isBiodata) {
    const personalFilled = doc.biodata.personalFields.filter((f) => f.value.trim().length > 0).length;
    const eduFilled = doc.biodata.educationCareerFields.filter((f) => f.value.trim().length > 0).length;
    const familyFilled = doc.biodata.familyFields.filter((f) => f.value.trim().length > 0).length;
    const contactFilled = doc.biodata.guardianContactFields.filter((f) => f.value.trim().length > 0).length;
    const hasPhoto = Boolean(doc.personal.photoDataUrl && doc.design.photoShape !== 'hidden');
    const hasAbout = doc.biodata.aboutMe.trim().length >= 30;

    const checks: ReadinessCheckItem[] = [
      {
        id: 'bd-name',
        label: 'Full Name & Personal Profile',
        passed: doc.personal.fullName.trim().length > 2 && personalFilled >= 5,
        tip: 'Include at least 5 personal fields (DOB/Age, Height, Religion, Hometown, Marital Status).',
        weight: 25,
      },
      {
        id: 'bd-edu',
        label: 'Education & Profession Details',
        passed: eduFilled >= 3,
        tip: 'Add highest degree, institution, and current profession or career details.',
        weight: 20,
      },
      {
        id: 'bd-family',
        label: 'Complete Family Background',
        passed: familyFilled >= 4,
        tip: "Add Father's & Mother's details, siblings, and family values for a respectful matrimonial profile.",
        weight: 25,
      },
      {
        id: 'bd-contact',
        label: 'Guardian / Family Contact',
        passed: contactFilled >= 2,
        tip: 'Include a guardian contact name and phone/WhatsApp number.',
        weight: 15,
      },
      {
        id: 'bd-about',
        label: 'Warm Personal Introduction',
        passed: hasAbout,
        tip: 'Write 2–3 polite sentences describing personality, values, and lifestyle.',
        weight: 10,
      },
      {
        id: 'bd-photo',
        label: 'Portrait Photo Added',
        passed: hasPhoto,
        tip: 'Upload a clear, well-lit portrait photo (processed 100% locally on your device).',
        weight: 5,
      },
    ];

    const score = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
    const tier =
      score >= 90 ? 'Excellent' : score >= 75 ? 'Strong' : score >= 55 ? 'Good' : 'Needs Polish';

    return {
      score,
      tier,
      wordCount,
      matchedIndustryKeywords: [],
      missingIndustryKeywords: [],
      checks,
    };
  }

  // Career / Corporate / Industry ATS Analysis
  const industry = getIndustryMeta(doc.industry);
  const lowerText = plainText.toLowerCase();
  const matchedKeywords = industry.atsKeywords.filter((kw) =>
    lowerText.includes(kw.toLowerCase())
  );
  const missingKeywords = industry.atsKeywords.filter(
    (kw) => !lowerText.includes(kw.toLowerCase())
  );

  const allBullets = [
    ...doc.experience.flatMap((e) => e.bullets),
    ...doc.projects.flatMap((p) => p.highlights),
  ].filter((b) => b.trim().length > 0);

  const quantifiedBullets = allBullets.filter((b) => /\d+%|\$\d|\d+\+|\d+[kKmMbB]\b|\d+\s*(years|months|days|hours|clients|teams|users|projects|matters)/i.test(b));

  const hasContact =
    doc.personal.fullName.trim().length > 2 &&
    doc.personal.email.includes('@') &&
    doc.personal.phone.trim().length >= 6;
  const hasGoodSummary =
    doc.personal.summary.trim().length >= 60 && doc.personal.summary.trim().length <= 550;
  const hasExperienceOrProjects = doc.experience.length > 0 || doc.projects.length > 0;
  const hasEducation = doc.education.length > 0;
  const hasSkills = doc.skills.some((g) => g.items.length >= 2);
  const hasMetrics = quantifiedBullets.length >= 2;
  const hasIndustryMatch =
    industry.atsKeywords.length === 0 || matchedKeywords.length >= Math.min(3, industry.atsKeywords.length);
  const healthyLength = wordCount >= 140 && wordCount <= 950;

  const checks: ReadinessCheckItem[] = [
    {
      id: 'contact',
      label: 'Complete Contact Header',
      passed: hasContact,
      tip: 'Include full name, valid email address, and phone number.',
      weight: 15,
    },
    {
      id: 'summary',
      label: 'Focused Executive Summary',
      passed: hasGoodSummary,
      tip: 'Aim for a crisp 2–4 sentence summary (60–550 characters) tailored to your target role.',
      weight: 15,
    },
    {
      id: 'experience',
      label: 'Experience / Projects Present',
      passed: hasExperienceOrProjects,
      tip: 'Add work roles, internships, representative matters, or key projects.',
      weight: 15,
    },
    {
      id: 'metrics',
      label: 'Quantified Achievements (Numbers / %)',
      passed: hasMetrics,
      tip: 'Include metrics like "$25M+", "34% faster", or "120+ clients" in at least 2 bullet points.',
      weight: 20,
    },
    {
      id: 'keywords',
      label: `${industry.shortName} ATS Keywords`,
      passed: hasIndustryMatch,
      tip: `Naturally weave at least 3 ${industry.shortName} keywords into your skills or bullets.`,
      weight: 15,
    },
    {
      id: 'education',
      label: 'Education & Credentials',
      passed: hasEducation,
      tip: 'List your highest academic degree and institution.',
      weight: 10,
    },
    {
      id: 'skills',
      label: 'Structured Core Skills',
      passed: hasSkills,
      tip: 'Group relevant domain and technical skills cleanly for fast recruiter scanning.',
      weight: 5,
    },
    {
      id: 'length',
      label: 'Optimal Scannable Length',
      passed: healthyLength,
      tip: 'Keep between 140 and 950 words for ideal 1–2 page ATS scannability.',
      weight: 5,
    },
  ];

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
  const tier =
    score >= 90 ? 'Excellent' : score >= 75 ? 'Strong' : score >= 55 ? 'Good' : 'Needs Polish';

  return {
    score,
    tier,
    wordCount,
    matchedIndustryKeywords: matchedKeywords,
    missingIndustryKeywords: missingKeywords,
    checks,
  };
}

/* -------------------------------------------------------------------------- */
/*                    Exporters: Plain Text, DOCX, HTML, JSON                 */
/* -------------------------------------------------------------------------- */

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sanitizeFilename(name: string, fallback = 'document'): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || fallback;
}

export function generatePlainText(doc: CvDocument): string {
  const lines: string[] = [];

  if (doc.category === 'wedding-biodata') {
    lines.push(doc.biodata.customHeaderLine || 'MARRIAGE BIODATA');
    lines.push(doc.personal.fullName);
    if (doc.personal.headline) lines.push(doc.personal.headline);
    lines.push('');

    if (doc.biodata.aboutMe.trim()) {
      lines.push('ABOUT ME');
      lines.push(doc.biodata.aboutMe.trim());
      lines.push('');
    }

    const pushPairs = (title: string, pairs: CustomFieldPair[]) => {
      const valid = pairs.filter((p) => p.label.trim() || p.value.trim());
      if (valid.length === 0) return;
      lines.push(title.toUpperCase());
      for (const pair of valid) {
        lines.push(`${pair.label}: ${pair.value}`);
      }
      lines.push('');
    };

    for (const sec of doc.biodataSectionOrder) {
      if (doc.hiddenBiodataSections.includes(sec)) continue;
      if (sec === 'personal') pushPairs(BIODATA_SECTION_LABELS.personal, doc.biodata.personalFields);
      else if (sec === 'educationCareer')
        pushPairs(BIODATA_SECTION_LABELS.educationCareer, doc.biodata.educationCareerFields);
      else if (sec === 'family') pushPairs(BIODATA_SECTION_LABELS.family, doc.biodata.familyFields);
      else if (sec === 'partnerPreferences')
        pushPairs(BIODATA_SECTION_LABELS.partnerPreferences, doc.biodata.partnerPreferenceFields);
      else if (sec === 'guardianContact')
        pushPairs(BIODATA_SECTION_LABELS.guardianContact, doc.biodata.guardianContactFields);
      else if (sec === 'custom') {
        for (const cs of doc.customSections) {
          pushPairs(cs.title, cs.items);
        }
      }
    }

    return lines.join('\n').trim();
  }

  // Career CV / Resume Plain Text
  lines.push(doc.personal.fullName);
  if (doc.personal.headline) lines.push(doc.personal.headline);
  const contacts = [
    doc.personal.email,
    doc.personal.phone,
    doc.personal.location,
    doc.personal.website,
    doc.personal.linkedin,
  ].filter((v) => v && v.trim().length > 0);
  if (contacts.length > 0) lines.push(contacts.join(' | '));
  lines.push('');

  for (const sec of doc.sectionOrder) {
    if (doc.hiddenSections.includes(sec)) continue;
    const title = (doc.sectionTitles[sec] || DEFAULT_CAREER_SECTION_TITLES[sec]).toUpperCase();

    if (sec === 'summary' && doc.personal.summary.trim()) {
      lines.push(title);
      lines.push(doc.personal.summary.trim());
      lines.push('');
    } else if (sec === 'experience' && doc.experience.length > 0) {
      lines.push(title);
      for (const exp of doc.experience) {
        lines.push(
          `${exp.role} — ${exp.organization}${exp.location ? `, ${exp.location}` : ''} (${exp.startDate} – ${exp.current ? 'Present' : exp.endDate})`
        );
        for (const b of exp.bullets.filter((x) => x.trim())) {
          lines.push(`• ${b.trim()}`);
        }
      }
      lines.push('');
    } else if (sec === 'education' && doc.education.length > 0) {
      lines.push(title);
      for (const edu of doc.education) {
        lines.push(
          `${edu.degree} — ${edu.institution}${edu.location ? `, ${edu.location}` : ''} (${edu.startDate} – ${edu.endDate})`
        );
        if (edu.grade) lines.push(`  Grade: ${edu.grade}`);
        if (edu.details) lines.push(`  ${edu.details}`);
      }
      lines.push('');
    } else if (sec === 'skills' && doc.skills.length > 0) {
      lines.push(title);
      for (const group of doc.skills) {
        if (group.items.length > 0) {
          lines.push(`${group.category}: ${group.items.join(', ')}`);
        }
      }
      lines.push('');
    } else if (sec === 'projects' && doc.projects.length > 0) {
      lines.push(title);
      for (const proj of doc.projects) {
        lines.push(
          `${proj.name}${proj.roleOrContext ? ` — ${proj.roleOrContext}` : ''}${proj.date ? ` (${proj.date})` : ''}`
        );
        for (const h of proj.highlights.filter((x) => x.trim())) {
          lines.push(`• ${h.trim()}`);
        }
      }
      lines.push('');
    } else if (sec === 'certifications' && doc.certifications.length > 0) {
      lines.push(title);
      for (const cert of doc.certifications) {
        lines.push(
          `${cert.title} — ${cert.issuer}${cert.date ? ` (${cert.date})` : ''}${cert.credentialId ? ` [ID: ${cert.credentialId}]` : ''}`
        );
      }
      lines.push('');
    } else if (sec === 'languages' && doc.languages.length > 0) {
      lines.push(title);
      lines.push(doc.languages.map((l) => `${l.name} (${l.proficiency})`).join(' | '));
      lines.push('');
    } else if (sec === 'references' && doc.references.length > 0) {
      lines.push(title);
      for (const ref of doc.references) {
        lines.push(`${ref.name} — ${ref.title}, ${ref.organization} (${ref.contact})`);
      }
      lines.push('');
    } else if (sec === 'custom' && doc.customSections.length > 0) {
      for (const cs of doc.customSections) {
        lines.push(cs.title.toUpperCase());
        for (const item of cs.items) {
          lines.push(item.label ? `${item.label}: ${item.value}` : item.value);
        }
        lines.push('');
      }
    }
  }

  return lines.join('\n').trim();
}

export function buildCvDocumentBlocks(doc: CvDocument): DocumentBlock[] {
  const blocks: DocumentBlock[] = [];

  if (doc.category === 'wedding-biodata') {
    if (doc.biodata.customHeaderLine) {
      blocks.push({ type: 'heading', level: 2, text: doc.biodata.customHeaderLine });
    }
    blocks.push({ type: 'heading', level: 1, text: doc.personal.fullName || 'Marriage Biodata' });
    if (doc.personal.headline) {
      blocks.push({ type: 'paragraph', text: doc.personal.headline });
    }
    if (doc.biodata.aboutMe.trim()) {
      blocks.push({ type: 'heading', level: 2, text: 'About Me' });
      blocks.push({ type: 'paragraph', text: doc.biodata.aboutMe.trim() });
    }

    const pushBiodataTable = (title: string, fields: CustomFieldPair[]) => {
      const valid = fields.filter((f) => f.label.trim() || f.value.trim());
      if (valid.length === 0) return;
      blocks.push({ type: 'heading', level: 2, text: title });
      blocks.push({
        type: 'table',
        rows: [
          ['Field', 'Details'],
          ...valid.map((f) => [f.label || '—', f.value || '—']),
        ],
      });
    };

    for (const sec of doc.biodataSectionOrder) {
      if (doc.hiddenBiodataSections.includes(sec)) continue;
      if (sec === 'personal')
        pushBiodataTable(BIODATA_SECTION_LABELS.personal, doc.biodata.personalFields);
      else if (sec === 'educationCareer')
        pushBiodataTable(BIODATA_SECTION_LABELS.educationCareer, doc.biodata.educationCareerFields);
      else if (sec === 'family')
        pushBiodataTable(BIODATA_SECTION_LABELS.family, doc.biodata.familyFields);
      else if (sec === 'partnerPreferences')
        pushBiodataTable(
          BIODATA_SECTION_LABELS.partnerPreferences,
          doc.biodata.partnerPreferenceFields
        );
      else if (sec === 'guardianContact')
        pushBiodataTable(
          BIODATA_SECTION_LABELS.guardianContact,
          doc.biodata.guardianContactFields
        );
      else if (sec === 'custom') {
        for (const cs of doc.customSections) {
          pushBiodataTable(cs.title, cs.items);
        }
      }
    }

    return blocks;
  }

  // Career CV / Resume Blocks
  blocks.push({ type: 'heading', level: 1, text: doc.personal.fullName || 'Curriculum Vitae' });
  if (doc.personal.headline) {
    blocks.push({ type: 'paragraph', text: doc.personal.headline });
  }
  const contacts = [
    doc.personal.email,
    doc.personal.phone,
    doc.personal.location,
    doc.personal.website,
    doc.personal.linkedin,
  ].filter((v) => v && v.trim().length > 0);
  if (contacts.length > 0) {
    blocks.push({ type: 'paragraph', text: contacts.join('  •  ') });
  }

  for (const sec of doc.sectionOrder) {
    if (doc.hiddenSections.includes(sec)) continue;
    const title = doc.sectionTitles[sec] || DEFAULT_CAREER_SECTION_TITLES[sec];

    if (sec === 'summary' && doc.personal.summary.trim()) {
      blocks.push({ type: 'heading', level: 2, text: title });
      blocks.push({ type: 'paragraph', text: doc.personal.summary.trim() });
    } else if (sec === 'experience' && doc.experience.length > 0) {
      blocks.push({ type: 'heading', level: 2, text: title });
      for (const exp of doc.experience) {
        blocks.push({
          type: 'heading',
          level: 3,
          text: `${exp.role} — ${exp.organization} (${exp.startDate} – ${exp.current ? 'Present' : exp.endDate})`,
        });
        if (exp.location) {
          blocks.push({ type: 'paragraph', text: exp.location });
        }
        for (const b of exp.bullets.filter((x) => x.trim())) {
          blocks.push({ type: 'list-item', text: b.trim() });
        }
      }
    } else if (sec === 'education' && doc.education.length > 0) {
      blocks.push({ type: 'heading', level: 2, text: title });
      for (const edu of doc.education) {
        blocks.push({
          type: 'heading',
          level: 3,
          text: `${edu.degree} — ${edu.institution} (${edu.startDate} – ${edu.endDate})`,
        });
        const meta = [edu.location, edu.grade, edu.details].filter(Boolean).join(' • ');
        if (meta) blocks.push({ type: 'paragraph', text: meta });
      }
    } else if (sec === 'skills' && doc.skills.length > 0) {
      blocks.push({ type: 'heading', level: 2, text: title });
      for (const group of doc.skills) {
        if (group.items.length > 0) {
          blocks.push({ type: 'paragraph', text: `${group.category}: ${group.items.join(', ')}` });
        }
      }
    } else if (sec === 'projects' && doc.projects.length > 0) {
      blocks.push({ type: 'heading', level: 2, text: title });
      for (const proj of doc.projects) {
        blocks.push({
          type: 'heading',
          level: 3,
          text: `${proj.name}${proj.roleOrContext ? ` — ${proj.roleOrContext}` : ''}${proj.date ? ` (${proj.date})` : ''}`,
        });
        if (proj.link) blocks.push({ type: 'paragraph', text: proj.link });
        for (const h of proj.highlights.filter((x) => x.trim())) {
          blocks.push({ type: 'list-item', text: h.trim() });
        }
      }
    } else if (sec === 'certifications' && doc.certifications.length > 0) {
      blocks.push({ type: 'heading', level: 2, text: title });
      for (const cert of doc.certifications) {
        blocks.push({
          type: 'list-item',
          text: `${cert.title} — ${cert.issuer}${cert.date ? ` (${cert.date})` : ''}${cert.credentialId ? ` • ID: ${cert.credentialId}` : ''}`,
        });
      }
    } else if (sec === 'languages' && doc.languages.length > 0) {
      blocks.push({ type: 'heading', level: 2, text: title });
      blocks.push({
        type: 'paragraph',
        text: doc.languages.map((l) => `${l.name} (${l.proficiency})`).join('  •  '),
      });
    } else if (sec === 'references' && doc.references.length > 0) {
      blocks.push({ type: 'heading', level: 2, text: title });
      for (const ref of doc.references) {
        blocks.push({
          type: 'paragraph',
          text: `${ref.name} — ${ref.title}, ${ref.organization} (${ref.contact})`,
        });
      }
    } else if (sec === 'custom' && doc.customSections.length > 0) {
      for (const cs of doc.customSections) {
        blocks.push({ type: 'heading', level: 2, text: cs.title });
        for (const item of cs.items) {
          blocks.push({
            type: 'list-item',
            text: item.label ? `${item.label}: ${item.value}` : item.value,
          });
        }
      }
    }
  }

  return blocks;
}

export function exportCvToDocxBytes(doc: CvDocument): Uint8Array {
  return buildDocxFromBlocks(buildCvDocumentBlocks(doc));
}

export function getFontStacks(pairing: CvFontPairing): { heading: string; body: string } {
  switch (pairing) {
    case 'serif':
      return {
        heading: 'Georgia, "Times New Roman", Cambria, serif',
        body: 'Georgia, "Times New Roman", Cambria, serif',
      };
    case 'editorial':
      return {
        heading: 'Georgia, Cambria, "Times New Roman", serif',
        body: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      };
    case 'technical':
      return {
        heading: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        body: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      };
    case 'sans':
    default:
      return {
        heading: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        body: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      };
  }
}

export function getPaperBackgroundHex(tint: CvDesignConfig['paperTint']): string {
  if (tint === 'ivory') return '#fffdf7';
  if (tint === 'warm-gray') return '#f8fafc';
  return '#ffffff';
}

export function getMotifBadgeText(motif: BiodataMotif): string {
  switch (motif) {
    case 'bismillah':
      return 'بِسْمِ ٱللَّٰهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
    case 'auspicious':
      return '✦ Shubho Bibaho • Auspicious Union ✦';
    case 'ornamental':
      return '❖  ✦  ❖';
    case 'minimal':
    default:
      return '';
  }
}

/**
 * Generates a self-contained, zero-dependency, print-ready HTML document
 * used for both Vector PDF export (via print dialog) and standalone .html download.
 */
export function buildStandaloneDocumentHtml(doc: CvDocument): string {
  const fonts = getFontStacks(doc.design.fontPairing);
  const accent = doc.design.accentColor || '#1e3a5f';
  const paperBg = getPaperBackgroundHex(doc.design.paperTint);
  const pageRuleSize = doc.design.pageSize === 'LETTER' ? 'letter' : 'A4';
  const pageWidthMm = doc.design.pageSize === 'LETTER' ? '215.9mm' : '210mm';
  const pageMinHeightMm = doc.design.pageSize === 'LETTER' ? '279.4mm' : '297mm';

  const pad =
    doc.design.density === 'compact'
      ? '12mm 14mm'
      : doc.design.density === 'spacious'
      ? '18mm 20mm'
      : '15mm 17mm';
  const baseFontSize =
    doc.design.density === 'compact'
      ? '10pt'
      : doc.design.density === 'spacious'
      ? '11pt'
      : '10.4pt';

  const photoHtml =
    doc.personal.photoDataUrl && doc.design.photoShape !== 'hidden'
      ? `<img src="${escapeHtml(doc.personal.photoDataUrl)}" alt="${escapeHtml(doc.personal.fullName)}" class="photo photo-${doc.design.photoShape}" />`
      : '';

  const contactsList = [
    doc.personal.email,
    doc.personal.phone,
    doc.personal.location,
    doc.personal.website,
    doc.personal.linkedin,
  ].filter((v) => v && v.trim().length > 0);

  const renderBiodataBody = (): string => {
    const motifText = getMotifBadgeText(doc.biodata.motif);
    const isRoyal = doc.design.template === 'royal-biodata';

    const renderPairSection = (title: string, pairs: CustomFieldPair[]) => {
      const valid = pairs.filter((p) => p.label.trim() || p.value.trim());
      if (valid.length === 0) return '';
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          <table class="bd-table">
            <tbody>
              ${valid
                .map(
                  (p) => `
                <tr>
                  <td class="bd-label">${escapeHtml(p.label)}</td>
                  <td class="bd-colon">:</td>
                  <td class="bd-val">${escapeHtml(p.value)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </section>`;
    };

    const sectionsHtml = doc.biodataSectionOrder
      .filter((sec) => !doc.hiddenBiodataSections.includes(sec))
      .map((sec) => {
        if (sec === 'personal')
          return renderPairSection(BIODATA_SECTION_LABELS.personal, doc.biodata.personalFields);
        if (sec === 'educationCareer')
          return renderPairSection(
            BIODATA_SECTION_LABELS.educationCareer,
            doc.biodata.educationCareerFields
          );
        if (sec === 'family')
          return renderPairSection(BIODATA_SECTION_LABELS.family, doc.biodata.familyFields);
        if (sec === 'partnerPreferences')
          return renderPairSection(
            BIODATA_SECTION_LABELS.partnerPreferences,
            doc.biodata.partnerPreferenceFields
          );
        if (sec === 'guardianContact')
          return renderPairSection(
            BIODATA_SECTION_LABELS.guardianContact,
            doc.biodata.guardianContactFields
          );
        if (sec === 'custom') {
          return doc.customSections.map((cs) => renderPairSection(cs.title, cs.items)).join('');
        }
        return '';
      })
      .join('');

    return `
      <div class="sheet ${isRoyal ? 'royal-frame' : ''}">
        <div class="${isRoyal ? 'royal-inner' : ''}">
          <header class="bd-header">
            ${motifText ? `<div class="bd-motif">${escapeHtml(motifText)}</div>` : ''}
            ${
              doc.biodata.customHeaderLine
                ? `<div class="bd-kicker">${escapeHtml(doc.biodata.customHeaderLine)}</div>`
                : ''
            }
            <div class="bd-top-row ${photoHtml ? 'has-photo' : ''}">
              <div class="bd-id">
                <h1 class="name">${escapeHtml(doc.personal.fullName || 'Full Name')}</h1>
                ${
                  doc.personal.headline
                    ? `<div class="headline">${escapeHtml(doc.personal.headline)}</div>`
                    : ''
                }
                ${
                  doc.biodata.aboutMe.trim()
                    ? `<p class="summary">${escapeHtml(doc.biodata.aboutMe.trim())}</p>`
                    : ''
                }
              </div>
              ${photoHtml}
            </div>
          </header>
          ${sectionsHtml}
        </div>
      </div>`;
  };

  const renderCareerSection = (sec: CareerSectionKey): string => {
    if (doc.hiddenSections.includes(sec)) return '';
    const title = doc.sectionTitles[sec] || DEFAULT_CAREER_SECTION_TITLES[sec];

    if (sec === 'summary' && doc.personal.summary.trim()) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          <p class="summary">${escapeHtml(doc.personal.summary.trim())}</p>
        </section>`;
    }
    if (sec === 'experience' && doc.experience.length > 0) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          ${doc.experience
            .map(
              (exp) => `
            <div class="entry">
              <div class="entry-head">
                <div>
                  <div class="entry-title">${escapeHtml(exp.role)}</div>
                  <div class="entry-sub">${escapeHtml(exp.organization)}${exp.location ? ` • ${escapeHtml(exp.location)}` : ''}</div>
                </div>
                <div class="entry-date">${escapeHtml(exp.startDate)} – ${escapeHtml(exp.current ? 'Present' : exp.endDate)}</div>
              </div>
              ${
                exp.bullets.filter((b) => b.trim()).length > 0
                  ? `<ul class="bullets">${exp.bullets
                      .filter((b) => b.trim())
                      .map((b) => `<li>${escapeHtml(b.trim())}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`
            )
            .join('')}
        </section>`;
    }
    if (sec === 'education' && doc.education.length > 0) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          ${doc.education
            .map(
              (edu) => `
            <div class="entry">
              <div class="entry-head">
                <div>
                  <div class="entry-title">${escapeHtml(edu.degree)}</div>
                  <div class="entry-sub">${escapeHtml(edu.institution)}${edu.location ? ` • ${escapeHtml(edu.location)}` : ''}${edu.grade ? ` • ${escapeHtml(edu.grade)}` : ''}</div>
                </div>
                <div class="entry-date">${escapeHtml(edu.startDate)} – ${escapeHtml(edu.endDate)}</div>
              </div>
              ${edu.details ? `<p class="entry-note">${escapeHtml(edu.details)}</p>` : ''}
            </div>`
            )
            .join('')}
        </section>`;
    }
    if (sec === 'projects' && doc.projects.length > 0) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          ${doc.projects
            .map(
              (proj) => `
            <div class="entry">
              <div class="entry-head">
                <div>
                  <div class="entry-title">${escapeHtml(proj.name)}</div>
                  <div class="entry-sub">${escapeHtml(proj.roleOrContext)}${proj.link ? ` • ${escapeHtml(proj.link)}` : ''}</div>
                </div>
                ${proj.date ? `<div class="entry-date">${escapeHtml(proj.date)}</div>` : ''}
              </div>
              ${
                proj.highlights.filter((h) => h.trim()).length > 0
                  ? `<ul class="bullets">${proj.highlights
                      .filter((h) => h.trim())
                      .map((h) => `<li>${escapeHtml(h.trim())}</li>`)
                      .join('')}</ul>`
                  : ''
              }
            </div>`
            )
            .join('')}
        </section>`;
    }
    if (sec === 'skills' && doc.skills.length > 0) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          <div class="skills-wrap">
            ${doc.skills
              .filter((g) => g.items.length > 0)
              .map(
                (g) => `
              <div class="skill-row">
                <strong>${escapeHtml(g.category)}:</strong> ${escapeHtml(g.items.join(' • '))}
              </div>`
              )
              .join('')}
          </div>
        </section>`;
    }
    if (sec === 'certifications' && doc.certifications.length > 0) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          <ul class="bullets">
            ${doc.certifications
              .map(
                (c) =>
                  `<li><strong>${escapeHtml(c.title)}</strong> — ${escapeHtml(c.issuer)}${c.date ? ` (${escapeHtml(c.date)})` : ''}${c.credentialId ? ` • ID: ${escapeHtml(c.credentialId)}` : ''}</li>`
              )
              .join('')}
          </ul>
        </section>`;
    }
    if (sec === 'languages' && doc.languages.length > 0) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          <div class="inline-list">
            ${doc.languages
              .map(
                (l) =>
                  `<span class="pill"><strong>${escapeHtml(l.name)}</strong> — ${escapeHtml(l.proficiency)}</span>`
              )
              .join('')}
          </div>
        </section>`;
    }
    if (sec === 'references' && doc.references.length > 0) {
      return `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          <div class="ref-grid">
            ${doc.references
              .map(
                (r) => `
              <div class="ref-card">
                <div class="entry-title">${escapeHtml(r.name)}</div>
                <div class="entry-sub">${escapeHtml(r.title)} • ${escapeHtml(r.organization)}</div>
                <div class="entry-note">${escapeHtml(r.contact)}</div>
              </div>`
              )
              .join('')}
          </div>
        </section>`;
    }
    if (sec === 'custom' && doc.customSections.length > 0) {
      return doc.customSections
        .map(
          (cs) => `
        <section class="sec">
          <h2 class="sec-title">${escapeHtml(cs.title)}</h2>
          <ul class="bullets">
            ${cs.items
              .filter((i) => i.label.trim() || i.value.trim())
              .map(
                (i) =>
                  `<li>${i.label ? `<strong>${escapeHtml(i.label)}:</strong> ` : ''}${escapeHtml(i.value)}</li>`
              )
              .join('')}
          </ul>
        </section>`
        )
        .join('');
    }

    return '';
  };

  const renderCareerBody = (): string => {
    const tpl = doc.design.template;

    if (tpl === 'modern-sidebar') {
      const sidebarKeys: CareerSectionKey[] = ['skills', 'languages', 'certifications'];
      const mainKeys = doc.sectionOrder.filter((s) => !sidebarKeys.includes(s));
      const sideKeys = doc.sectionOrder.filter((s) => sidebarKeys.includes(s));

      return `
        <div class="sheet sidebar-layout">
          <aside class="sidebar">
            ${photoHtml ? `<div class="side-photo">${photoHtml}</div>` : ''}
            <h1 class="side-name">${escapeHtml(doc.personal.fullName)}</h1>
            ${doc.personal.headline ? `<div class="side-headline">${escapeHtml(doc.personal.headline)}</div>` : ''}
            <div class="side-contacts">
              ${contactsList.map((c) => `<div>${escapeHtml(c)}</div>`).join('')}
            </div>
            ${sideKeys.map(renderCareerSection).join('')}
          </aside>
          <main class="main-col">
            ${mainKeys.map(renderCareerSection).join('')}
          </main>
        </div>`;
    }

    if (tpl === 'accent-header') {
      return `
        <div class="sheet accent-layout">
          <header class="accent-banner">
            <div class="accent-banner-inner">
              <div>
                <h1 class="name banner-name">${escapeHtml(doc.personal.fullName)}</h1>
                ${doc.personal.headline ? `<div class="headline banner-headline">${escapeHtml(doc.personal.headline)}</div>` : ''}
                <div class="contacts banner-contacts">${contactsList.map(escapeHtml).join('  •  ')}</div>
              </div>
              ${photoHtml}
            </div>
          </header>
          <div class="accent-body">
            ${doc.sectionOrder.map(renderCareerSection).join('')}
          </div>
        </div>`;
    }

    const isAcademic = tpl === 'academic-serif';
    return `
      <div class="sheet ${isAcademic ? 'academic-layout' : 'classic-layout'}">
        <header class="top-header ${isAcademic ? 'centered' : ''}">
          <div class="header-text">
            <h1 class="name">${escapeHtml(doc.personal.fullName)}</h1>
            ${doc.personal.headline ? `<div class="headline">${escapeHtml(doc.personal.headline)}</div>` : ''}
            <div class="contacts">${contactsList.map(escapeHtml).join('  •  ')}</div>
          </div>
          ${photoHtml}
        </header>
        ${doc.sectionOrder.map(renderCareerSection).join('')}
      </div>`;
  };

  const bodyMarkup = doc.category === 'wedding-biodata' ? renderBiodataBody() : renderCareerBody();

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(doc.personal.fullName || 'CV Document')}</title>
<style>
  @page {
    size: ${pageRuleSize};
    margin: 0;
  }
  * {
    box-sizing: border-box;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  html, body {
    margin: 0;
    padding: 0;
    background: #eef2f7;
    color: #0f172a;
    font-family: ${fonts.body};
    font-size: ${baseFontSize};
    line-height: 1.48;
  }
  @media print {
    html, body { background: ${paperBg}; }
    .sheet { box-shadow: none !important; margin: 0 !important; width: 100% !important; min-height: auto !important; }
  }
  .sheet {
    width: ${pageWidthMm};
    min-height: ${pageMinHeightMm};
    margin: 0 auto;
    background: ${paperBg};
    padding: ${pad};
    position: relative;
  }
  .name {
    margin: 0;
    font-family: ${fonts.heading};
    font-size: 21pt;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: -0.02em;
    line-height: 1.18;
  }
  .headline {
    margin-top: 3pt;
    font-size: 10.8pt;
    font-weight: 500;
    color: ${accent};
  }
  .contacts {
    margin-top: 6pt;
    font-size: 9pt;
    color: #475569;
  }
  .top-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 14pt;
    padding-bottom: 10pt;
    margin-bottom: 12pt;
    border-bottom: 1.8pt solid ${accent};
  }
  .top-header.centered {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .photo {
    object-fit: cover;
    border: 2pt solid ${accent}33;
    flex-shrink: 0;
  }
  .photo-circle { width: 72pt; height: 72pt; border-radius: 9999px; }
  .photo-rounded { width: 72pt; height: 72pt; border-radius: 10pt; }
  .photo-portrait { width: 78pt; height: 98pt; border-radius: 6pt; }
  .sec {
    margin-bottom: 11pt;
    break-inside: avoid-page;
  }
  .sec-title {
    margin: 0 0 6pt 0;
    font-family: ${fonts.heading};
    font-size: 10.2pt;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: ${accent};
    border-bottom: 0.8pt solid ${accent}40;
    padding-bottom: 2.5pt;
  }
  .summary {
    margin: 4pt 0 0 0;
    color: #334155;
  }
  .entry {
    margin-bottom: 8pt;
    break-inside: avoid;
  }
  .entry-head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 10pt;
  }
  .entry-title {
    font-weight: 700;
    color: #0f172a;
    font-size: 10.4pt;
  }
  .entry-sub {
    font-size: 9.4pt;
    color: #475569;
    font-weight: 500;
  }
  .entry-date {
    font-size: 8.8pt;
    color: #64748b;
    font-weight: 600;
    white-space: nowrap;
  }
  .entry-note {
    margin: 2pt 0 0 0;
    font-size: 9.2pt;
    color: #475569;
  }
  .bullets {
    margin: 3.5pt 0 0 0;
    padding-left: 14pt;
    color: #1e293b;
  }
  .bullets li {
    margin-bottom: 2.5pt;
  }
  .skills-wrap { display: flex; flex-direction: column; gap: 3pt; }
  .skill-row { font-size: 9.5pt; color: #1e293b; }
  .inline-list { display: flex; flex-wrap: wrap; gap: 6pt; }
  .pill {
    font-size: 9pt;
    padding: 2pt 7pt;
    border-radius: 4pt;
    background: ${accent}12;
    border: 0.6pt solid ${accent}30;
    color: #1e293b;
  }
  .ref-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8pt; }
  .ref-card { padding: 6pt 8pt; border-left: 2pt solid ${accent}50; background: #f8fafc; }

  /* Sidebar Layout */
  .sidebar-layout {
    padding: 0;
    display: grid;
    grid-template-columns: 32% 68%;
  }
  .sidebar {
    background: ${accent}10;
    border-right: 1pt solid ${accent}25;
    padding: 16mm 11mm;
  }
  .side-photo { margin-bottom: 10pt; }
  .side-name {
    margin: 0;
    font-family: ${fonts.heading};
    font-size: 16.5pt;
    line-height: 1.2;
    color: #0f172a;
  }
  .side-headline {
    margin-top: 4pt;
    font-size: 9.4pt;
    font-weight: 600;
    color: ${accent};
  }
  .side-contacts {
    margin: 10pt 0 14pt 0;
    padding-bottom: 10pt;
    border-bottom: 0.8pt solid ${accent}30;
    font-size: 8.5pt;
    color: #334155;
    display: flex;
    flex-direction: column;
    gap: 3pt;
    word-break: break-word;
  }
  .main-col { padding: 16mm 14mm; }

  /* Accent Banner Layout */
  .accent-layout { padding: 0; }
  .accent-banner {
    background: ${accent};
    color: #ffffff;
    padding: 14mm 17mm;
  }
  .accent-banner-inner {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 14pt;
  }
  .banner-name { color: #ffffff; }
  .banner-headline { color: rgba(255,255,255,0.9); }
  .banner-contacts { color: rgba(255,255,255,0.82); }
  .accent-body { padding: 12mm 17mm 15mm 17mm; }

  /* Royal Wedding Biodata Layout */
  .royal-frame { padding: 9mm; }
  .royal-inner {
    border: 2pt solid ${accent};
    outline: 0.75pt solid ${accent}70;
    outline-offset: 3.5pt;
    padding: 11mm 13mm;
    min-height: calc(${pageMinHeightMm} - 18mm);
  }
  .bd-header {
    text-align: center;
    margin-bottom: 12pt;
    padding-bottom: 10pt;
    border-bottom: 1pt solid ${accent}40;
  }
  .bd-motif {
    font-size: 12pt;
    color: ${accent};
    margin-bottom: 4pt;
    letter-spacing: 0.04em;
  }
  .bd-kicker {
    font-size: 9.5pt;
    font-weight: 700;
    letter-spacing: 0.22em;
    color: ${accent};
    text-transform: uppercase;
    margin-bottom: 8pt;
  }
  .bd-top-row {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 14pt;
    text-align: center;
  }
  .bd-top-row.has-photo {
    justify-content: space-between;
    text-align: left;
  }
  .bd-id { flex: 1; }
  .bd-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9.8pt;
  }
  .bd-table tr { border-bottom: 0.5pt solid #e2e8f0; }
  .bd-table tr:last-child { border-bottom: none; }
  .bd-table td { padding: 3.8pt 2pt; vertical-align: top; }
  .bd-label { width: 35%; font-weight: 600; color: #334155; }
  .bd-colon { width: 3%; color: #94a3b8; text-align: center; }
  .bd-val { width: 62%; color: #0f172a; }
</style>
</head>
<body>
${bodyMarkup}
</body>
</html>`;
}

export function serializeCvToJson(doc: CvDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseCvFromJson(raw: string): CvDocument | null {
  try {
    const parsed = JSON.parse(raw) as Partial<CvDocument>;
    if (!parsed || typeof parsed !== 'object') return null;
    if (!parsed.personal || typeof parsed.personal.fullName !== 'string') return null;
    const base = createSampleDocument(
      parsed.category || 'corporate',
      parsed.industry || 'general'
    );
    return {
      ...base,
      ...parsed,
      version: 1,
      design: { ...base.design, ...(parsed.design || {}) },
      personal: { ...base.personal, ...(parsed.personal || {}) },
      sectionTitles: { ...base.sectionTitles, ...(parsed.sectionTitles || {}) },
      biodata: { ...base.biodata, ...(parsed.biodata || {}) },
    };
  } catch {
    return null;
  }
}

export function createUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
