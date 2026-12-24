'use client'

import { DERIVED, formatClaim } from '@/lib/claims'
import { serializeJsonLd } from '@/lib/serialize-json-ld'

// Server-rendered <script> elements are serialized twice into the delivered
// HTML (once as real DOM, once inside the RSC flight payload for hydration).
// Marking this module 'use client' keeps the schema markup out of the flight
// payload so every page emits each JSON-LD block exactly once. The components
// are still server-side rendered into the static HTML; crawlers see one copy.

const PERSON_SAME_AS = [
  'https://github.com/ahmed-3m',
  'https://www.linkedin.com/in/ahmed-3m/',
  'https://huggingface.co/ahmed-3m',
  'https://wandb.ai/ahmed-mu-0593',
  // Official institutional record of the thesis (JKU university library).
  'https://epub.jku.at/obvulihs/content/titleinfo/14374221',
  // Own ORCID (JKU affiliation, verified 2026-09-11). The previously linked
  // Scholar profile (s5Aqlw4AAAAJ) is a different Ahmed Mohammed (SINTEF
  // Digital, Norway) — removed after live verification.
  'https://orcid.org/0009-0004-8934-1270',
  // TODO(owner): link own Google Scholar profile here once created.
  // TODO(owner): re-enable with new X account
  // 'https://x.com/Ahmed_mo_93',
] as const

export function PersonSchema() {
  const personSchema = {
    '@context': 'https://schema.org',
    '@id': 'https://ahmed-3m.github.io/#person',
    '@type': 'Person',
    name: 'Ahmed Mohammed',
    alternateName: 'Ahmed 3M',
    givenName: 'Ahmed',
    familyName: 'Mohammed',
    jobTitle: 'AI/ML Engineer',
    description: `AI/ML Engineer building AI systems end to end: computer vision, industrial ML, anomaly detection, diffusion models, LLM products, and deterministic agent tooling. Builder of Sihem (LLM assistant in invitation-only beta) and mergeproof (checks AI-written pull requests against configured deterministic merge requirements without calling an LLM; passing those checks does not guarantee defect-free code). M.Sc. Artificial Intelligence (thesis submitted Jul 2026, degree completed 25 Sep 2026; thesis graded 1) from Johannes Kepler University Linz, supervised by Prof. Sepp Hochreiter. Achieved ${formatClaim('thesis.mean', 'en', 'full')} on a within-CIFAR airplane-vs-rest binary OOD split (single ID class; not comparable to multi-class CIFAR-10 OOD benchmarks) and ${formatClaim('inkjet.baseline', 'en', 'full')} on the public FTI_Zer0P industrial benchmark.`,
    url: 'https://ahmed-3m.github.io',
    image: 'https://ahmed-3m.github.io/headshot.jpg',
    email: 'ahmed.mo.0595@gmail.com',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Linz',
      addressRegion: 'Upper Austria',
      addressCountry: 'AT',
    },
    sameAs: [...PERSON_SAME_AS],
    knowsAbout: [
      'Artificial Intelligence',
      'Machine Learning',
      'Deep Learning',
      'Computer Vision',
      'Anomaly Detection',
      'Diffusion Models',
      'Conditional Diffusion Models',
      'Out-of-Distribution Detection',
      'YOLO Object Detection',
      'PyTorch',
      'LLM Applications',
      'AI Coding Agents',
      'Agent Tooling',
      'Industrial Quality Control',
      'Defect Detection',
      'Brain-Computer Interfaces',
      'EEG Signal Classification',
      'Generative Models',
    ],
    alumniOf: [
      {
        '@type': 'CollegeOrUniversity',
        name: 'Johannes Kepler University Linz',
        url: 'https://www.jku.at',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Linz',
          addressCountry: 'AT',
        },
      },
      {
        '@type': 'CollegeOrUniversity',
        name: 'Eastern Mediterranean University',
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Famagusta',
          addressCountry: 'CY',
        },
      },
    ],
    hasCredential: [
      {
        '@type': 'EducationalOccupationalCredential',
        credentialCategory: 'degree',
        name: 'Master of Science in Artificial Intelligence (degree completed 25 Sep 2026)',
        educationalLevel: "Master's Degree",
        description: 'Studied Oct 2020 – Sep 2026; thesis graded 1; Defensio and degree conferral on 25 September 2026.',
        recognizedBy: {
          '@type': 'CollegeOrUniversity',
          name: 'Johannes Kepler University Linz',
        },
        // dateCreated is the submission window, not conferral — the degree was conferred 25 Sep 2026 (validFrom).
        dateCreated: '2026-07',
        validFrom: '2026-09-25',
      },
      {
        '@type': 'EducationalOccupationalCredential',
        credentialCategory: 'degree',
        name: 'Bachelor of Science in Mechatronics Engineering',
        educationalLevel: "Bachelor's Degree",
        recognizedBy: {
          '@type': 'CollegeOrUniversity',
          name: 'Eastern Mediterranean University',
        },
        dateCreated: '2018-01',
      },
    ],
    hasOccupation: {
      '@type': 'Occupation',
      name: 'AI/ML Engineer',
      occupationalCategory: '15-1299.08',
      skills: 'PyTorch, YOLO, Diffusion Models, Computer Vision, Deep Learning, OOD Detection, Industrial Defect Detection, LLM Products, Agent Tooling, TypeScript',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'ahmed.mo.0595@gmail.com',
      contactType: 'professional inquiry',
      availableLanguage: ['English', 'Arabic', 'German', 'Turkish'],
    },
    makesOffer: {
      '@type': 'Offer',
      itemOffered: {
        '@type': 'Service',
        name: 'AI/ML Engineering & Consulting',
        description: 'AI systems end to end: computer vision and anomaly detection, diffusion model research, LLM products and integrations, deterministic agent tooling, and production ML engineering for industrial and software engineering applications.',
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(personSchema) }}
    />
  );
}

export function WebsiteSchema() {
  const websiteSchema = {
    '@context': 'https://schema.org',
    '@id': 'https://ahmed-3m.github.io/#website',
    '@type': 'WebSite',
    name: 'Ahmed Mohammed — AI/ML Engineer',
    url: 'https://ahmed-3m.github.io',
    description: `Portfolio of Ahmed Mohammed — AI/ML Engineer building AI systems end to end: computer vision, industrial ML, diffusion models, OOD detection, LLM products, and agent tooling. Builder of Sihem and mergeproof. ${formatClaim('thesis.mean', 'en', 'metric')} on a within-CIFAR airplane-vs-rest binary OOD split (single ID class, 3-seed mean); ${formatClaim('inkjet.baseline', 'en', 'metric')} on public FTI_Zer0P (5-fold CV). M.Sc. AI (thesis submitted Jul 2026, degree completed 25 Sep 2026, graded 1) from JKU Linz.`,
    author: {
      '@type': 'Person',
      name: 'Ahmed Mohammed',
      url: 'https://ahmed-3m.github.io',
    },
    inLanguage: 'en',
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(websiteSchema) }}
    />
  );
}

export function ProjectsSchema() {
  const projectsSchema = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Ahmed Mohammed — AI/ML Projects',
    description: 'Featured AI/ML projects and research by Ahmed Mohammed',
    numberOfItems: 5,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        item: {
          '@type': 'SoftwareApplication',
          name: 'OOD Detection Framework',
          description: `Novel use of conditional diffusion models as generative classifiers for out-of-distribution detection. Achieved ${formatClaim('thesis.mean', 'en', 'full')} on a within-CIFAR airplane-vs-rest binary split (single ID class; not comparable to multi-class CIFAR-10 OOD benchmarks), improving over non-separated baseline (${formatClaim('thesis.baseline', 'en')}) by ${DERIVED.separationGainPp} percentage points via class-conditional separation loss with low seed standard deviation. Master's Thesis at JKU Linz (graded 1), 2026.`,
          applicationCategory: 'DeveloperApplication',
          url: 'https://github.com/ahmed-3m/DiffusionOOD',
          author: { '@type': 'Person', name: 'Ahmed Mohammed' },
        },
      },
      {
        '@type': 'ListItem',
        position: 2,
        item: {
          '@type': 'SoftwareApplication',
          name: 'InkjetOOD — Industrial Defect Detection (FTI_Zer0P)',
          description: `YOLO + conditional diffusion pipeline for industrial defect detection on inkjet-printed building components, evaluated on the public FTI_Zer0P dataset under strict 5-fold cross-validation (${formatClaim('inkjet.baseline', 'en', 'metric')} baseline; separation loss showed no statistically significant gain after Holm correction). Part of the Zer0P project with PROFACTOR GmbH.`,
          applicationCategory: 'BusinessApplication',
          url: 'https://github.com/ahmed-3m/InkjetOOD',
          author: { '@type': 'Person', name: 'Ahmed Mohammed' },
        },
      },
      {
        '@type': 'ListItem',
        position: 3,
        item: {
          '@type': 'SoftwareApplication',
          name: 'Sihem — AI Mentor Assistant',
          description: 'Proactive personal-mentor assistant on Telegram and PWA with a deterministic generators→arbiter→composer decision engine, pgvector RAG memory, and multi-provider LLM routing with failover. In invitation-only beta at @sihem_ai_bot (tech2b incubator, Linz).',
          applicationCategory: 'BusinessApplication',
          url: 'https://t.me/sihem_ai_bot',
          author: { '@type': 'Person', name: 'Ahmed Mohammed' },
        },
      },
      {
        '@type': 'ListItem',
        position: 4,
        item: {
          '@type': 'SoftwareApplication',
          name: 'mergeproof — AI-Agent PR Merge Gate',
          description: 'Checks AI-written pull requests against configured deterministic merge requirements without calling an LLM. Passing those checks does not guarantee defect-free code. Zero dependencies, MIT, npm package @ahmed-3m/mergeproof.',
          applicationCategory: 'DeveloperApplication',
          url: 'https://github.com/ahmed-3m/mergeproof',
          author: { '@type': 'Person', name: 'Ahmed Mohammed' },
          featureList: 'deterministic merge gate, zero LLM calls, verdicts MERGE/RETRY/HUMAN, trust ledger from past outcomes',
        },
      },
      {
        '@type': 'ListItem',
        position: 5,
        item: {
          '@type': 'SoftwareApplication',
          name: 'EEG Signal Classification — Brain-Computer Interface',
          description: `Deep learning architectures (LSTM, Bi-LSTM, CNN+GRU, CNN-LSTM) for EEG motor imagery classification on the PhysioNet dataset; the best test accuracy was ${formatClaim('eeg.testAccuracy', 'en')}, from a Bi-LSTM telling real (not imagined) left- and right-fist movements apart. Karunya Institute of Technology and Sciences, 2023.`,
          url: 'https://github.com/ahmed-3m/Motor-Imagery-classification',
          author: { '@type': 'Person', name: 'Ahmed Mohammed' },
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(projectsSchema) }}
    />
  );
}

export function ResearchSchema() {
  const researchSchema = {
    '@context': 'https://schema.org',
    // 'Thesis' is a schema.org hosted-extension type; core crawlers only
    // understand ScholarlyArticle, so the node is double-typed.
    '@type': ['Thesis', 'ScholarlyArticle'],
    headline: 'Conditional Diffusion Models as Generative Classifiers for Out-of-Distribution Detection in Inkjet Print Quality Control',
    name: 'Conditional Diffusion Models as Generative Classifiers for Out-of-Distribution Detection in Inkjet Print Quality Control',
    abstract: `This thesis treats conditional diffusion models as generative classifiers where class-conditional reconstruction error serves as the OOD signal. We develop a binary conditional diffusion model for CIFAR-10 OOD detection (within-CIFAR airplane-vs-rest split, single ID class; not comparable to multi-class CIFAR-10 OOD benchmarks) and introduce a class-conditional separation loss that improves both performance and stability. The separation loss achieves a ${formatClaim('thesis.mean', 'en', 'full')}, showing a ${formatClaim('thesis.gainPp', 'en')} gain and much lower seed standard deviation over the baseline (${formatClaim('thesis.baseline', 'en')}). We further evaluate the public InkjetOOD pipeline on the public FTI_Zer0P dataset under strict 5-fold cross-validation, reaching ${formatClaim('inkjet.baseline', 'en', 'metric')} and characterizing its boundary conditions.`,
    url: 'https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf',
    // The JKU university library record is the authoritative bibliographic entry.
    sameAs: ['https://epub.jku.at/obvulihs/content/titleinfo/14374221'],
    datePublished: '2026-07',
    inSupportOf: "Master's Degree in Artificial Intelligence",
    author: {
      '@type': 'Person',
      name: 'Ahmed Mohammed',
      url: 'https://ahmed-3m.github.io',
      email: 'ahmed.mo.0595@gmail.com',
      affiliation: {
        '@type': 'CollegeOrUniversity',
        name: 'Johannes Kepler University Linz',
        url: 'https://www.jku.at',
      },
    },
    contributor: [
      {
        '@type': 'Person',
        name: 'Sepp Hochreiter',
        jobTitle: 'Professor',
        affiliation: {
          '@type': 'CollegeOrUniversity',
          name: 'Johannes Kepler University Linz',
        },
      },
      {
        '@type': 'Person',
        name: 'Claus Hofmann',
        jobTitle: 'Research Assistant',
        affiliation: {
          '@type': 'CollegeOrUniversity',
          name: 'Johannes Kepler University Linz',
        },
      },
    ],
    about: [
      'Out-of-Distribution Detection',
      'Conditional Diffusion Models',
      'Generative Classifiers',
      'CIFAR-10',
      'Class-Conditional Separation Loss',
      'Industrial Quality Control',
      'Computer Vision',
    ],
    keywords: 'diffusion models, OOD detection, generative classifiers, CIFAR-10, separation loss, industrial quality control',
    educationalLevel: "Master's Thesis",
    inLanguage: 'en',
    publisher: {
      '@type': 'CollegeOrUniversity',
      name: 'Johannes Kepler University Linz',
      url: 'https://www.jku.at',
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(researchSchema) }}
    />
  );
}

export function WebPageSchema() {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': 'https://ahmed-3m.github.io/#webpage',
    url: 'https://ahmed-3m.github.io/',
    name: 'Ahmed Mohammed — AI/ML Engineer',
    isPartOf: { '@id': 'https://ahmed-3m.github.io/#website' },
    about: { '@id': 'https://ahmed-3m.github.io/#person' },
    speakable: {
      '@type': 'SpeakableSpecification',
      cssSelector: ['[data-speakable]'],
    },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: 'https://ahmed-3m.github.io/og-image.png',
    },
    significantLink: [
      'https://ahmed-3m.github.io/Mohammed_Ahmed_Thesis_Diffusion_OOD_Detection.pdf',
      'https://ahmed-3m.github.io/Diffusion-Based%20Multi-class%20Defect%20Detection.pdf',
      'https://ahmed-3m.github.io/about/',
      'https://ahmed-3m.github.io/research/',
      'https://ahmed-3m.github.io/case-studies/diffusion-ood/',
      'https://ahmed-3m.github.io/case-studies/inkjet-ood/',
      'https://ahmed-3m.github.io/case-studies/sihem/',
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function ProfilePageSchema({
  dateModified,
}: {
  /** Full ISO-8601 datetime with timezone (e.g. '2026-11-25T00:00:00Z'). */
  dateModified: string
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': 'https://ahmed-3m.github.io/about/#profilepage',
    url: 'https://ahmed-3m.github.io/about/',
    name: 'About Ahmed Mohammed',
    isPartOf: { '@id': 'https://ahmed-3m.github.io/#website' },
    // Google's ProfilePage validator requires a full ISO-8601 datetime with
    // timezone, not a bare YYYY-MM-DD date. Passed in as a deterministic prop
    // from the Server Component so hydration never drifts and content-dates
    // stays out of the client bundle.
    dateModified,
    mainEntity: {
      '@type': 'Person',
      '@id': 'https://ahmed-3m.github.io/#person',
      name: 'Ahmed Mohammed',
      alternateName: 'Ahmed 3M',
      identifier: 'ahmed-3m',
      url: 'https://ahmed-3m.github.io',
      image: 'https://ahmed-3m.github.io/headshot.jpg',
      jobTitle: 'AI/ML Engineer',
      description:
        'AI/ML Engineer in Linz, Austria — computer vision, industrial ML, diffusion models, out-of-distribution detection, LLM products (Sihem), and deterministic agent tooling (mergeproof).',
      sameAs: [...PERSON_SAME_AS],
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  )
}

export function BreadcrumbSchema({
  items,
}: {
  items: Array<{ name: string; url: string }>;
}) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}
