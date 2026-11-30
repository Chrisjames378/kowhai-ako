import type { CurriculumModule } from '../types/homeschool';

export const NZ_CURRICULUM_MODULES: CurriculumModule[] = [
  {
    id: 'mod_maths_financial_aotearoa',
    title: 'Number, Algebra & Financial Literacy in Aotearoa',
    subject: 'Maths',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Master ratios, percentages, GST calculations, Kiwisaver compound interest, and linear equations using real NZ economic data.',
    estimatedHours: 25,
    prerequisites: [],
    starterPrompts: [
      'How do I calculate 15% NZ GST included in a $230 retail price?',
      'Walk me through KiwiSaver compound interest over 10 years step by step.',
    ],
  },
  {
    id: 'mod_maths_geometry_matariki',
    title: 'Geometry, Measurement & Matariki Astronomy',
    subject: 'Maths',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Explore trigonometry, spatial geometry, and navigation angles linked to traditional Māori celestial navigation.',
    estimatedHours: 20,
    prerequisites: ['mod_maths_financial_aotearoa'],
    starterPrompts: [
      'How can I use trigonometry to estimate a star compass bearing at dawn?',
      'Help me solve a right-angled triangle problem using SOHCAHTOA.',
    ],
  },
  {
    id: 'mod_english_critical_aotearoa',
    title: 'Critical Reading & Aotearoa Voices',
    subject: 'English',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Analyse short stories, poetry, and journalism by New Zealand authors, focusing on perspective, bias, and persuasive writing.',
    estimatedHours: 22,
    prerequisites: [],
    starterPrompts: [
      'How do I spot persuasive bias in an NZ opinion editorial?',
      'Guide me to analyse tone and imagery in a Patricia Grace short story.',
    ],
  },
  {
    id: 'mod_english_digital_storytelling',
    title: 'Digital Storytelling & Media Literacy',
    subject: 'English',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Plan, script, and produce a multimedia essay or podcast investigating a local community issue.',
    estimatedHours: 18,
    prerequisites: ['mod_english_critical_aotearoa'],
    starterPrompts: [
      'Help me structure a 5-minute podcast script about local river restoration.',
      'What makes a strong opening hook for a community documentary essay?',
    ],
  },
  {
    id: 'mod_science_kaitiakitanga',
    title: 'Ecosystems, Kaitiakitanga & Conservation',
    subject: 'Science',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Investigate native NZ biodiversity, predator-free initiatives, water quality testing, and ecological interdependence.',
    estimatedHours: 24,
    prerequisites: [],
    starterPrompts: [
      'What water quality indicators show whether a local stream is healthy?',
      'How do predator-free sanctuaries restore native bird food webs?',
    ],
  },
  {
    id: 'mod_science_forces_renewable',
    title: 'Forces, Motion & Renewable Energy in NZ',
    subject: 'Science',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Study physics principles through NZ hydro, geothermal, and wind power generation alongside transport mechanics.',
    estimatedHours: 20,
    prerequisites: [],
    starterPrompts: [
      'How does gravitational potential energy turn turbines in a Waikato hydro dam?',
      'Help me calculate acceleration and net force on a downhill mountain bike.',
    ],
  },
  {
    id: 'mod_social_te_tiriti',
    title: 'Te Tiriti o Waitangi & Aotearoa Histories',
    subject: 'Social Sciences',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Examine the signing of Te Tiriti, key historical turning points, and how local history shapes modern New Zealand communities.',
    estimatedHours: 20,
    prerequisites: [],
    starterPrompts: [
      'Help me compare kāwanatanga and tino rangatiratanga in Te Tiriti.',
      'How can I research the history of my own rohe or town?',
    ],
  },
  {
    id: 'mod_te_reo_korero_tikanga',
    title: 'Te Reo Māori: Kōrero & Tikanga',
    subject: 'Te Reo Māori',
    nzAlignment: 'Te Mātaiaho Phase 4 (Years 9–10)',
    description:
      'Build conversational fluency, mihimihi structure, pronunciation, and understanding of marae protocols.',
    estimatedHours: 20,
    prerequisites: [],
    starterPrompts: [
      'Help me practise building my own pepeha and mihimihi step by step.',
      'Explain the tikanga behind pōwhiri welcoming protocols on a marae.',
    ],
  },
  {
    id: 'mod_digital_web_ai',
    title: 'Web Development & AI Fundamentals',
    subject: 'Digital & Trades',
    nzAlignment: 'NCEA Level 1 / Foundational Prep',
    description:
      'Build responsive web interfaces, understand data privacy, and apply ethical AI prompting for real-world projects.',
    estimatedHours: 30,
    prerequisites: [],
    starterPrompts: [
      'How should I structure responsive CSS Grid layouts for mobile and desktop?',
      'What are the key NZ Privacy Act principles when building a web app?',
    ],
  },
  {
    id: 'mod_trades_horticulture_agri',
    title: 'Practical Workshop, Horticulture & Agribusiness',
    subject: 'Digital & Trades',
    nzAlignment: 'NCEA Level 1 / Foundational Prep',
    description:
      'Hands-on primary industry skills: soil science, sustainable food production, basic CAD design, and workshop safety.',
    estimatedHours: 30,
    prerequisites: [],
    starterPrompts: [
      'How do soil pH and drainage affect winter brassica growth in NZ?',
      'Walk me through designing a raised garden bed with accurate timber measurements.',
    ],
  },
  {
    id: 'mod_maths_ncea_corequisite',
    title: 'NCEA / NZCE Literacy & Numeracy Co-requisite Prep',
    subject: 'Maths',
    nzAlignment: 'Senior Pathways (16+ / Te Kura)',
    description:
      'Targeted preparation for the mandatory reading, writing, and numeracy standards required for senior qualifications.',
    estimatedHours: 25,
    prerequisites: ['mod_maths_financial_aotearoa', 'mod_english_critical_aotearoa'],
    starterPrompts: [
      'Give me a practice NZ Numeracy co-requisite scenario using bus timetables and budgets.',
      'How do I check that a formal email meets NCEA Literacy writing clarity?',
    ],
  },
];

export function curriculumToCsv(): string {
  const header = 'title,subject,nz_alignment,description,estimated_hours';
  const rows = NZ_CURRICULUM_MODULES.map((m) =>
    [
      `"${m.title.replace(/"/g, '""')}"`,
      `"${m.subject}"`,
      `"${m.nzAlignment.replace(/"/g, '""')}"`,
      `"${m.description.replace(/"/g, '""')}"`,
      m.estimatedHours,
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
