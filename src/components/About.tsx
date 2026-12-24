'use client'
import Image from 'next/image'
import { educationDegrees } from '@/lib/education-copy'
import { useI18n, type TranslationMap } from '@/lib/i18n'
import { portfolioCopy } from '@/lib/portfolio-copy'

const copy = {
  eyebrow: { en: '// About', de: '// Profil', fr: '// Profil', es: '// Perfil', ar: '// نبذة' },
  title: {
    en: 'AI/ML engineer with a mechatronics background.',
    de: 'KI- und ML-Ingenieur mit Mechatronik-Hintergrund.',
    fr: 'Ingénieur IA et ML, de formation mécatronique.',
    es: 'Ingeniero de IA y ML con formación en mecatrónica.',
    ar: 'مهندس ذكاء اصطناعي وتعلّم آلي بخلفية في الميكاترونكس.',
  },
  p1: {
    en: 'I am an AI/ML engineer who holds an M.Sc. in Artificial Intelligence from JKU Linz (graduated September 2026; Defensio 25 Sep 2026), supervised by Prof. Sepp Hochreiter. My thesis was graded 1.',
    de: 'Ich bin AI/ML Engineer und habe mein M.Sc.-Studium in Artificial Intelligence an der JKU Linz abgeschlossen (Abschluss September 2026; Defensio am 25. September 2026), betreut von Prof. Sepp Hochreiter. Meine Masterarbeit wurde mit Note 1 bewertet.',
    fr: "Je suis ingénieur IA/ML et j'ai obtenu un M.Sc. en intelligence artificielle à JKU Linz (diplômé en septembre 2026; Defensio le 25 septembre 2026), sous la supervision du Prof. Sepp Hochreiter. Mon mémoire a obtenu la note 1.",
    es: 'Soy ingeniero de IA/ML y completé un M.Sc. en Inteligencia Artificial en JKU Linz (graduado en septiembre de 2026; Defensio el 25 de septiembre de 2026), bajo la supervisión del Prof. Sepp Hochreiter. Mi tesis obtuvo un 1.',
    ar: 'أنا مهندس ذكاء اصطناعي وتعلم آلي، وحاصل على درجة الماجستير في الذكاء الاصطناعي من JKU Linz (تخرجت في 25 سبتمبر 2026) تحت إشراف البروفيسور سيب هوخرايتر، وحصلت رسالتي على تقدير 1.',
  },
  p2: {
    en: 'In my thesis I added a separation loss to a conditional diffusion model. It made detection of unfamiliar images clearly better on the CIFAR-10 benchmark; on inkjet prints, cross-validation showed no significant gain, and the thesis reports that too. I also build LLM applications, and rule-based checks for pull requests written by AI agents.',
    de: 'In meiner Masterarbeit habe ich ein konditionales Diffusionsmodell um eine Separation Loss ergänzt. Im CIFAR-10-Benchmark verbesserte sie die Erkennung unbekannter Bilder deutlich; auf Inkjet-Drucken zeigte die Kreuzvalidierung keinen signifikanten Gewinn, und auch das steht in der Arbeit. Außerdem entwickle ich LLM-Anwendungen und regelbasierte Prüfungen für Pull Requests, die von KI-Agenten geschrieben wurden.',
    fr: 'Dans mon mémoire, j’ai ajouté une separation loss à un modèle de diffusion conditionnel. Elle a nettement amélioré la détection des images inhabituelles sur le benchmark CIFAR-10 ; sur des impressions jet d’encre, la validation croisée n’a montré aucun gain significatif, et le mémoire le dit aussi. Je développe également des applications LLM et des contrôles à base de règles pour les pull requests écrites par des agents IA.',
    es: 'En mi tesis añadí una separation loss a un modelo de difusión condicional. Mejoró claramente la detección de imágenes desconocidas en el benchmark CIFAR-10; en impresiones inkjet, la validación cruzada no mostró una mejora significativa, y la tesis también lo recoge. Además desarrollo aplicaciones con LLM y comprobaciones basadas en reglas para pull requests escritas por agentes de IA.',
    ar: 'أضفت في رسالتي خسارة فصل إلى نموذج انتشار شرطي. حسّنت كشف الصور غير المألوفة بوضوح على معيار ⁦CIFAR-10⁩، أما على مطبوعات نفث الحبر فلم يُظهر التحقق المتقاطع تحسّنًا ذا دلالة إحصائية، والرسالة تذكر ذلك أيضًا. كما أطوّر تطبيقات قائمة على نماذج اللغة، وفحوصًا قائمة على القواعد لطلبات الدمج التي يكتبها وكلاء الذكاء الاصطناعي.',
  },
  p3: {
    en: 'In my spare time I build Sihem, an LLM planning assistant that was accepted into the tech2b incubator and is in an invitation-only beta, and mergeproof, an open-source tool that checks AI-written pull requests without calling an LLM.',
    de: 'In meiner Freizeit entwickle ich Sihem, einen LLM-Planungsassistenten, der in den tech2b-Inkubator aufgenommen wurde und als Beta mit Einladung läuft, sowie mergeproof, ein Open-Source-Werkzeug, das KI-geschriebene Pull Requests ohne LLM-Aufrufe prüft.',
    fr: 'Sur mon temps libre, je développe Sihem, un assistant de planification LLM accepté dans l’incubateur tech2b et proposé en bêta sur invitation, ainsi que mergeproof, un outil open source qui vérifie les pull requests écrites par IA sans appeler de LLM.',
    es: 'En mi tiempo libre desarrollo Sihem, un asistente de planificación con LLM admitido en la incubadora tech2b y disponible en beta por invitación, y mergeproof, una herramienta de código abierto que comprueba pull requests escritas por IA sin llamar a ningún LLM.',
    ar: 'في وقت فراغي أطوّر Sihem، وهو مساعد تخطيط قائم على نماذج اللغة قُبل في حاضنة tech2b وهو متاح في نسخة تجريبية بدعوة، وmergeproof، وهي أداة مفتوحة المصدر تفحص طلبات الدمج المكتوبة بالذكاء الاصطناعي من دون استدعاء أي نموذج لغة.',
  },
  education: { en: 'Education', de: 'Ausbildung', fr: 'Formation', es: 'Educación', ar: 'التعليم' },
  skills: { en: 'Skills & Stack', de: 'Skills & Stack', fr: 'Compétences & stack', es: 'Habilidades y stack', ar: 'المهارات والتقنيات' },
  languages: { en: 'Languages', de: 'Sprachen', fr: 'Langues', es: 'Idiomas', ar: 'اللغات' },
  location: { en: 'Location', de: 'Standort', fr: 'Lieu', es: 'Ubicación', ar: 'الموقع' },
  locationValue: { en: 'Linz, Austria', de: 'Linz, Österreich', fr: 'Linz, Autriche', es: 'Linz, Austria', ar: 'لينتس، النمسا' },
  workAuth: { en: 'Work permit', de: 'Arbeitserlaubnis', fr: 'Permis de travail', es: 'Permiso de trabajo', ar: 'تصريح العمل' },
  workAuthValue: {
    en: 'Eligible for the Rot-Weiß-Rot Karte (Austria)',
    de: 'Berechtigt für die Rot-Weiß-Rot-Karte (Österreich)',
    fr: 'Éligible à la Rot-Weiß-Rot Karte (Autriche)',
    es: 'Elegible para la Rot-Weiß-Rot Karte (Austria)',
    ar: 'مؤهل لبطاقة Rot-Weiß-Rot Karte (النمسا)',
  },
  supervisor: { en: 'Supervisor', de: 'Betreuer', fr: 'Superviseur', es: 'Supervisor', ar: 'المشرف' },
  current: { en: 'Current work', de: 'Aktuell', fr: 'Travail actuel', es: 'Trabajo actual', ar: 'العمل الحالي' },
  openTo: { en: 'Open to', de: 'Offen für', fr: 'Ouvert à', es: 'Abierto a', ar: 'متاح لـ' },
  roles: {
    en: 'AI/ML roles · research collaborations',
    de: 'KI-/ML-Stellen · Forschungskooperationen',
    fr: 'Postes IA/ML · collaborations de recherche',
    es: 'Roles de IA/ML · colaboraciones de investigación',
    ar: 'وظائف الذكاء الاصطناعي · تعاونات بحثية',
  },
  currentWork: { en: 'Sihem — LLM side project (tech2b incubator)', de: 'Sihem — LLM-Nebenprojekt (tech2b-Inkubator)', fr: 'Sihem — projet LLM personnel (incubateur tech2b)', es: 'Sihem — proyecto LLM personal (incubadora tech2b)', ar: 'Sihem — مشروع LLM جانبي (حاضنة tech2b)' },
  school1: { en: 'Johannes Kepler University Linz', de: 'Johannes Kepler Universität Linz', fr: 'Université Johannes Kepler de Linz', es: 'Universidad Johannes Kepler de Linz', ar: 'جامعة يوهانس كيبلر لينتس' },
  school2: {
    en: 'Eastern Mediterranean University, Famagusta, Cyprus',
    de: 'Eastern Mediterranean University, Famagusta, Zypern',
    fr: 'Eastern Mediterranean University, Famagouste, Chypre',
    es: 'Eastern Mediterranean University, Famagusta, Chipre',
    ar: 'جامعة شرق البحر المتوسط، فاماغوستا، قبرص',
  },
  desc1: { en: 'Thesis (grade 1): using diffusion models to detect unfamiliar images.', de: 'Masterarbeit (Note 1): Erkennung unbekannter Bilder mit Diffusionsmodellen.', fr: 'Mémoire (note 1) : détecter les images inconnues à l’aide de modèles de diffusion.', es: 'Tesis (nota 1): detección de imágenes desconocidas con modelos de difusión.', ar: 'الرسالة (تقدير 1): كشف الصور غير المألوفة باستخدام نماذج الانتشار.' },
  mastersDates: { en: 'Oct 2020 to Sep 2026', de: 'Okt. 2020 bis Sept. 2026', fr: 'Oct. 2020 à sept. 2026', es: 'Oct. 2020 a sept. 2026', ar: 'أكتوبر 2020 إلى سبتمبر 2026' },
  bachelorsDates: { en: 'Feb 2015 to Jan 2018', de: 'Feb. 2015 bis Jan. 2018', fr: 'Févr. 2015 à janv. 2018', es: 'Feb. 2015 a ene. 2018', ar: 'فبراير 2015 إلى يناير 2018' },
  desc2: {
    en: 'Capstone project (grade A): SCARA robot for tracking moving objects.',
    de: 'Abschlussprojekt (Note A): SCARA-Roboter zur Verfolgung bewegter Objekte.',
    fr: 'Projet de fin d’études (note A) : robot SCARA pour le suivi d’objets en mouvement.',
    es: 'Proyecto de fin de grado (calificación A): robot SCARA para el seguimiento de objetos en movimiento.',
    ar: 'مشروع التخرج (التقدير: A): روبوت SCARA لتتبّع الأجسام المتحركة.',
  },
} satisfies Record<string, TranslationMap>

// Mirrors the SKILLS section of public/cv.pdf, plus tools the site’s own projects use.
const skillCategories: { title: TranslationMap; skills: (string | TranslationMap)[] }[] = [
  {
    title: { en: 'Deep Learning', de: 'Deep Learning', fr: 'Deep Learning', es: 'Deep Learning', ar: 'التعلم العميق' },
    skills: [
      'PyTorch',
      'PyTorch Lightning',
      { en: 'Diffusion models (DDPM, UNet)', de: 'Diffusionsmodelle (DDPM, UNet)', fr: 'Modèles de diffusion (DDPM, UNet)', es: 'Modelos de difusión (DDPM, UNet)', ar: 'نماذج الانتشار (DDPM, UNet)' },
      'CNNs',
      'Transformers',
      'LSTM',
    ],
  },
  {
    title: { en: 'Computer Vision', de: 'Computer Vision', fr: 'Vision par ordinateur', es: 'Visión artificial', ar: 'الرؤية الحاسوبية' },
    skills: [
      { en: 'OOD detection', de: 'OOD-Erkennung', fr: 'Détection OOD', es: 'Detección OOD', ar: 'كشف OOD' },
      { en: 'Object detection (YOLOv8)', de: 'Objekterkennung (YOLOv8)', fr: 'Détection d’objets (YOLOv8)', es: 'Detección de objetos (YOLOv8)', ar: 'كشف الأجسام (YOLOv8)' },
      { en: 'Defect inspection', de: 'Fehlerprüfung', fr: 'Inspection des défauts', es: 'Inspección de defectos', ar: 'فحص العيوب' },
      { en: 'Image classification', de: 'Bildklassifikation', fr: 'Classification d’images', es: 'Clasificación de imágenes', ar: 'تصنيف الصور' },
      'Roboflow',
    ],
  },
  {
    title: { en: 'Research & MLOps', de: 'Forschung & MLOps', fr: 'Recherche & MLOps', es: 'Investigación y MLOps', ar: 'البحث وعمليات تعلم الآلة' },
    skills: [
      'Hydra',
      'Hugging Face Diffusers',
      'Weights & Biases',
      'scikit-learn',
      'MNE',
      { en: 'Cross-validation', de: 'Kreuzvalidierung', fr: 'Validation croisée', es: 'Validación cruzada', ar: 'التحقق المتقاطع' },
      { en: 'Ablation studies', de: 'Ablationsstudien', fr: 'Études d’ablation', es: 'Estudios de ablación', ar: 'دراسات الاستئصال' },
    ],
  },
  {
    title: { en: 'LLMs & Agents', de: 'LLMs & Agenten', fr: 'LLM & agents', es: 'LLM y agentes', ar: 'نماذج اللغة والوكلاء' },
    skills: [
      'OpenAI API',
      { en: 'Multi-provider routing', de: 'Routing über mehrere Anbieter', fr: 'Routage multi-fournisseurs', es: 'Enrutamiento entre proveedores', ar: 'التوجيه بين عدة مزودين' },
      { en: 'pgvector retrieval', de: 'Abruf mit pgvector', fr: 'Recherche avec pgvector', es: 'Recuperación con pgvector', ar: 'الاسترجاع باستخدام pgvector' },
      { en: 'Deterministic checks', de: 'Deterministische Prüfungen', fr: 'Vérifications déterministes', es: 'Comprobaciones deterministas', ar: 'فحوصات حتمية' },
    ],
  },
  {
    title: { en: 'Software', de: 'Software', fr: 'Logiciel', es: 'Software', ar: 'البرمجيات' },
    skills: [
      'Python',
      'TypeScript',
      'React',
      'C/C++',
      'SQL',
      'PostgreSQL',
      'Supabase',
      'Docker',
      'Git',
      'Linux',
      'GitHub Actions',
      'MATLAB',
      'LabVIEW',
      'Arduino',
    ],
  },
]

export default function About() {
  const { t } = useI18n()

  const education = [
    { degree: t(educationDegrees.masters), school: t(copy.school1), date: t(copy.mastersDates), desc: t(copy.desc1) },
    { degree: t(educationDegrees.bachelors), school: t(copy.school2), date: t(copy.bachelorsDates), desc: t(copy.desc2) },
  ]

  const infoRows = [
    { label: t(copy.location), value: t(copy.locationValue), accent: false },
    { label: t(copy.workAuth), value: t(copy.workAuthValue), accent: false },
    { label: t(copy.supervisor), value: 'Prof. Sepp Hochreiter', accent: false },
    { label: t(copy.current), value: t(copy.currentWork), accent: true },
    { label: t(copy.openTo), value: t(copy.roles), accent: false },
  ]

  const languages: { name: TranslationMap; level: string }[] = [
    {
      name: { en: 'Arabic', de: 'Arabisch', fr: 'Arabe', es: 'Árabe', ar: 'العربية' },
      level: t({ en: 'Native', de: 'Muttersprache', fr: 'Natif', es: 'Nativo', ar: 'اللغة الأم' }),
    },
    {
      name: { en: 'English', de: 'Englisch', fr: 'Anglais', es: 'Inglés', ar: 'الإنجليزية' },
      level: t({
        en: 'B2 (CEFR)',
        de: 'B2 (GER)',
        fr: 'B2 (CECR)',
        es: 'B2 (MCER)',
        ar: '\u2066B2 (CEFR)\u2069',
      }),
    },
    {
      name: { en: 'German', de: 'Deutsch', fr: 'Allemand', es: 'Alemán', ar: 'الألمانية' },
      level: t({
        en: 'B1 (CEFR, ÖIF certified) · actively improving',
        de: 'B1 (GER, ÖIF-zertifiziert) · aktiv im Ausbau',
        fr: 'B1 (CECR, certifié ÖIF) · en progression active',
        es: 'B1 (MCER, certificado ÖIF) · en mejora continua',
        ar: '\u2066B1 (CEFR، ÖIF)\u2069 · قيد التطوير المستمر',
      }),
    },
    {
      name: { en: 'Turkish', de: 'Türkisch', fr: 'Turc', es: 'Turco', ar: 'التركية' },
      level: t({
        en: 'Professional working proficiency',
        de: 'Fließend im beruflichen Umfeld',
        fr: 'Maîtrise professionnelle',
        es: 'Competencia profesional',
        ar: 'إتقان مهني',
      }),
    },
  ]

  return (
    <section id="about" className="cd-section">
      <div className="cd-container">
        <div className="cd-section-eyebrow">{t(copy.eyebrow)}</div>
        <div className="cd-about-bio-row">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 24, flexWrap: 'wrap' }}>
              <Image
                src="/headshot.jpg"
                alt="Ahmed Mohammed"
                width={120}
                height={120}
                style={{
                  width: 120,
                  height: 120,
                  borderRadius: '50%',
                  objectFit: 'cover',
                  border: `2px solid var(--cd-b1)`,
                  boxShadow: '0 0 24px var(--cd-accent-dim)',
                  flexShrink: 0,
                }}
              />
              <h2 className="cd-section-title" style={{ marginBottom: 0 }}>{t(copy.title)}</h2>
            </div>
            <div className="cd-about-text" data-speakable>
              <p>{t(copy.p1)}</p>
              <p>{t(portfolioCopy.background)}</p>
              <p>{t(copy.p2)}</p>
              <p>{t(copy.p3)}</p>
            </div>
          </div>

          <div className="cd-about-side">
            {infoRows.map(row => (
              <div key={row.label} className="cd-info-row">
                <div className="cd-info-label">{row.label}</div>
                <div className={`cd-info-val${row.accent ? ' accent' : ''}`}>{row.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="cd-about-band">
          <div className="cd-band-eyebrow">{t(copy.education)}</div>
          <div className="cd-education-grid">
            {education.map(edu => (
              <div key={edu.degree} className="cd-education-card">
                <div className="cd-edu-header">
                  <div className="cd-edu-degree">{edu.degree}</div>
                  <div className="cd-edu-date">{edu.date}</div>
                </div>
                <div className="cd-edu-institution">{edu.school}</div>
                <div className="cd-edu-description">{edu.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="cd-about-band">
          <div className="cd-band-eyebrow">{t(copy.skills)}</div>
          <div className="cd-skills-grid">
            {skillCategories.map((cat, i) => (
              <div key={cat.title.en} className="cd-skill-category" style={i === skillCategories.length - 1 ? { gridColumn: '1 / -1' } : undefined}>
                <div className="cd-skill-cat-name">{t(cat.title)}</div>
                <div className="cd-chips" style={{ marginTop: 0 }}>
                  {cat.skills.map(skill => <span key={typeof skill === 'string' ? skill : skill.en} dir="auto" className="cd-chip">{typeof skill === 'string' ? skill : t(skill)}</span>)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="cd-about-band">
          <div className="cd-band-eyebrow">{t(copy.languages)}</div>
          <div className="cd-lang-row">
            {languages.map(lang => (
              <div key={lang.name.en} className="cd-lang-card">
                <div className="cd-lang-name">{t(lang.name)}</div>
                <div className="cd-lang-level">{lang.level}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
