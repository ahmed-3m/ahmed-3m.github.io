'use client'
import { claimParts, formatClaim } from '@/lib/claims'
import { useI18n, type TranslationMap } from '@/lib/i18n'

/** The thesis's baseline and separated means, and their 3-seed spreads, in one language. */
const thesisFigures = (lang: 'en' | 'de' | 'fr' | 'es' | 'ar') => ({
  from: formatClaim('thesis.baseline', lang, 'value'),
  to: formatClaim('thesis.mean', lang, 'value'),
  sdFrom: claimParts('thesis.baseline', lang).spread,
  sdTo: claimParts('thesis.mean', lang).spread,
})
const [EN, DE, FR, ES, AR] = (['en', 'de', 'fr', 'es', 'ar'] as const).map(thesisFigures)

const copy = {
  eyebrow: { en: '// Experience', de: '// Erfahrung', fr: '// Expérience', es: '// Experiencia', ar: '// الخبرة' },
  title: { en: "Experience & independent work.", de: 'Erfahrung und eigene Projekte.', fr: "Expérience et projets personnels.", es: 'Experiencia y proyectos propios.', ar: 'الخبرة والمشاريع المستقلة.' },
  may2026ToPresent: { en: 'May 2026\nPresent', de: 'Mai 2026\nHeute', fr: 'Mai 2026\nAujourd’hui', es: 'May. 2026\nActualidad', ar: 'مايو 2026\nحتى الآن' },
} satisfies Record<string, TranslationMap>

const experiences: Array<{
  date: TranslationMap
  role: TranslationMap
  company: string | TranslationMap
  desc: TranslationMap
  badge?: TranslationMap
  active: boolean
  last?: boolean
}> = [
  {
    date: copy.may2026ToPresent,
    role: { en: 'Sihem (Spare-time Project)', de: 'Sihem (Freizeitprojekt)', fr: 'Sihem (projet personnel)', es: 'Sihem (proyecto personal)', ar: 'Sihem (مشروع في وقت الفراغ)' },
    company: {
      en: 'tech2b incubator (admission) · Linz',
      de: 'tech2b-Inkubator (Aufnahme) · Linz',
      fr: 'Incubateur tech2b (admission) · Linz',
      es: 'Incubadora tech2b (admisión) · Linz',
      ar: 'حاضنة tech2b (قبول) · لينتس',
    },
    desc: {
      en: 'Design and run the full cloud stack behind a habits and daily-routine assistant, delivered as a Telegram bot and an installable web app: managed PostgreSQL with row-level security, Deno/TypeScript serverless functions, scheduled jobs, pgvector memory, and GitHub Actions deploys. LLM calls route across several providers with escalation and failover.',
      de: 'Entwerfe und betreibe den gesamten Cloud-Stack eines Assistenten für Gewohnheiten und Tagesroutinen, ausgeliefert als Telegram-Bot und installierbare Web-App: verwaltetes PostgreSQL mit Row-Level Security, Serverless-Funktionen in Deno/TypeScript, geplante Jobs, pgvector-Gedächtnis und Deployments über GitHub Actions. LLM-Aufrufe laufen über mehrere Anbieter mit Eskalation und Failover.',
      fr: "Conception et exploitation de toute la stack cloud d'un assistant pour les habitudes et routines quotidiennes, livré en bot Telegram et en application web installable : PostgreSQL managé avec row-level security, fonctions serverless Deno/TypeScript, tâches planifiées, mémoire pgvector et déploiements GitHub Actions. Les appels LLM passent par plusieurs fournisseurs avec escalade et failover.",
      es: 'Diseño y opero todo el stack en la nube de un asistente de hábitos y rutinas diarias, entregado como bot de Telegram y aplicación web instalable: PostgreSQL gestionado con row-level security, funciones serverless en Deno/TypeScript, tareas programadas, memoria pgvector y despliegues con GitHub Actions. Las llamadas LLM se enrutan entre varios proveedores con escalado y failover.',
      ar: 'أصمم وأشغّل كامل البنية السحابية لمساعد للعادات والروتين اليومي، يُقدَّم كبوت على تيليجرام وتطبيق ويب قابل للتثبيت: PostgreSQL مُدار مع أمان على مستوى الصفوف، ودوال serverless بلغة Deno/TypeScript، ومهام مجدولة، وذاكرة pgvector، ونشر عبر GitHub Actions. تُوجَّه استدعاءات LLM عبر عدة مزودين مع تصعيد وتبديل تلقائي.',
    },
    badge: { en: 'Invitation-only beta · @sihem_ai_bot', de: 'Beta mit Einladung · @sihem_ai_bot', fr: 'Bêta sur invitation · @sihem_ai_bot', es: 'Beta por invitación · @sihem_ai_bot', ar: 'نسخة تجريبية بدعوة · @sihem_ai_bot' },
    active: true,
  },
  {
    date: copy.may2026ToPresent,
    role: { en: 'AI Consultant | LLMs & AI Agents', de: 'KI-Berater | LLMs und KI-Agenten', fr: 'Consultant IA | LLM et agents IA', es: 'Consultor de IA | LLM y agentes de IA', ar: 'مستشار ذكاء اصطناعي | النماذج اللغوية الكبيرة ووكلاء الذكاء الاصطناعي' },
    company: { en: 'Freelance / Self-Employed · Remote', de: 'Freelance / Selbstständig · Remote', fr: 'Indépendant · À distance', es: 'Autónomo · En remoto', ar: 'عمل حر · عن بُعد' },
    desc: {
      en: 'Advise and support small and medium-sized businesses on AI integration, workflow automation, and LLM applications.',
      de: 'Berate und unterstütze kleine und mittlere Unternehmen bei KI-Integration, Workflow-Automatisierung und LLM-Anwendungen.',
      fr: 'Conseil et accompagnement de petites et moyennes entreprises en intégration de l’IA, automatisation des processus et applications LLM.',
      es: 'Asesoro y apoyo a pequeñas y medianas empresas en integración de IA, automatización de flujos de trabajo y aplicaciones basadas en LLM.',
      ar: 'أقدّم المشورة والدعم للشركات الصغيرة والمتوسطة في دمج الذكاء الاصطناعي وأتمتة سير العمل وتطبيقات النماذج اللغوية الكبيرة.',
    },
    active: true,
  },
  {
    date: { en: 'Jul 2026', de: 'Juli 2026', fr: 'Juil. 2026', es: 'Jul. 2026', ar: 'يوليو 2026' },
    role: { en: 'M.Sc. Thesis Research, Machine Vision', de: 'Masterarbeit in maschineller Bildverarbeitung', fr: 'Mémoire de master en vision par ordinateur', es: 'Tesis de máster en visión artificial', ar: 'بحث رسالة ماجستير في الرؤية الحاسوبية' },
    company: {
      en: 'Johannes Kepler University Linz',
      de: 'Johannes Kepler Universität Linz',
      fr: 'Université Johannes Kepler de Linz',
      es: 'Universidad Johannes Kepler de Linz',
      ar: 'جامعة يوهانس كيبلر لينتس',
    },
    desc: {
      en: `Continued the PROFACTOR research at JKU under Prof. Sepp Hochreiter and submitted the thesis in July 2026. On CIFAR-10 airplane-vs-rest, a class-conditional separation loss raised mean AUROC from ${EN.from} to ${EN.to} across three seeds and reduced the standard deviation from ${EN.sdFrom} to ${EN.sdTo} percentage points.`,
      de: `Führte die bei PROFACTOR begonnene Forschung an der JKU unter Prof. Sepp Hochreiter fort und reichte die Masterarbeit im Juli 2026 ein. Bei CIFAR-10 (Flugzeuge gegen alle übrigen Klassen) erhöhte eine klassenkonditionale Separation Loss die mittlere AUROC über drei Läufe von ${DE.from} auf ${DE.to} und senkte die Standardabweichung von ${DE.sdFrom} auf ${DE.sdTo} Prozentpunkte.`,
      fr: `J’ai poursuivi à la JKU les recherches commencées chez PROFACTOR, sous la direction du professeur Sepp Hochreiter, et remis mon mémoire en juillet 2026. Sur CIFAR-10 (avions contre toutes les autres classes), une perte de séparation conditionnée par la classe a fait passer l’AUROC moyenne de ${FR.from} à ${FR.to} sur trois essais et réduit l’écart-type de ${FR.sdFrom} à ${FR.sdTo} point de pourcentage.`,
      es: `Continué en la JKU la investigación iniciada en PROFACTOR, bajo la supervisión del profesor Sepp Hochreiter, y entregué la tesis en julio de 2026. En CIFAR-10 (aviones frente al resto), una pérdida de separación condicionada por clase elevó el AUROC medio de ${ES.from} a ${ES.to} en tres ejecuciones y redujo la desviación estándar de ${ES.sdFrom} a ${ES.sdTo} puntos porcentuales.`,
      ar: `واصلت في جامعة يوهانس كيبلر البحث الذي بدأته في PROFACTOR بإشراف البروفيسور سيب هوخرايتر، وقدّمت الرسالة في يوليو 2026. وفي اختبار CIFAR-10 للطائرات مقابل بقية الفئات، رفعت خسارة الفصل المشروطة بالفئة متوسط AUROC عبر ثلاث تجارب من ${AR.from} إلى ${AR.to} وخفّضت الانحراف المعياري من ${AR.sdFrom} إلى ${AR.sdTo} نقطة مئوية.`,
    },
    badge: { en: 'Thesis graded 1', de: 'Masterarbeit mit Note 1 bewertet', fr: 'Mémoire noté 1', es: 'Tesis calificada con 1', ar: 'الرسالة بتقدير 1' },
    active: false,
  },
  {
    date: { en: 'Apr 2024\nNov 2024', de: 'Apr. 2024\nNov. 2024', fr: 'Avr. 2024\nNov. 2024', es: 'Abr. 2024\nNov. 2024', ar: 'أبريل 2024\nنوفمبر 2024' },
    role: { en: 'Master’s Thesis Researcher (AI/ML)', de: 'Masterand für KI und ML', fr: 'Chercheur en IA et ML dans le cadre du master', es: 'Investigador de tesis de máster en IA y ML', ar: 'باحث رسالة ماجستير في الذكاء الاصطناعي والتعلّم الآلي' },
    company: { en: 'PROFACTOR GmbH · Steyr, Austria (home office)', de: 'PROFACTOR GmbH · Steyr, Österreich (Homeoffice)', fr: 'PROFACTOR GmbH · Steyr, Autriche (télétravail)', es: 'PROFACTOR GmbH · Steyr, Austria (teletrabajo)', ar: 'PROFACTOR GmbH · شتاير، النمسا (من المنزل)' },
    desc: {
      en: 'Research contract on the Zer0P project: built a YOLOv8 visual inspection model that locates printed features on experimental inkjet prints, and annotated the project images in Roboflow. After the contract I continued the same project as my M.Sc. thesis at JKU, adding a conditional diffusion classifier.',
      de: 'Forschungsvertrag im Projekt Zer0P: YOLOv8-Prüfmodell aufgebaut, das Druckmerkmale auf experimentellen Inkjet-Drucken lokalisiert, und die Projektbilder in Roboflow annotiert. Nach dem Vertrag führte ich dasselbe Projekt als Masterarbeit an der JKU fort und ergänzte einen konditionalen Diffusionsklassifikator.',
      fr: 'Contrat de recherche sur le projet Zer0P : j’ai développé un modèle d’inspection visuelle YOLOv8 qui localise les éléments imprimés sur des impressions jet d’encre expérimentales et annoté les images du projet dans Roboflow. Après le contrat, j’ai poursuivi le même projet comme mémoire de master à la JKU, avec un classifieur de diffusion conditionnel.',
      es: 'Contrato de investigación en el proyecto Zer0P: desarrollé un modelo de inspección visual YOLOv8 que localiza los elementos impresos en impresiones experimentales de inyección de tinta y anoté las imágenes del proyecto en Roboflow. Tras el contrato, continué el mismo proyecto como tesis de máster en la JKU, con un clasificador de difusión condicional.',
      ar: 'عقد بحثي ضمن مشروع Zer0P: بنيت نموذج فحص بصري YOLOv8 يحدّد مواقع العناصر المطبوعة على مطبوعات تجريبية بنفث الحبر، وعلّمت صور المشروع في Roboflow. وبعد انتهاء العقد واصلت المشروع نفسه كرسالة ماجستير في JKU وأضفت مصنّف انتشار شرطي.',
    },
    active: false,
  },
  {
    date: { en: 'Aug 2023\nOct 2023', de: 'Aug. 2023\nOkt. 2023', fr: 'Août 2023\nOct. 2023', es: 'Ago. 2023\nOct. 2023', ar: 'أغسطس 2023\nأكتوبر 2023' },
    role: { en: 'Research Intern, Brain-Computer Interfaces', de: 'Forschungspraktikant, Brain-Computer Interfaces', fr: 'Stagiaire de recherche, interfaces cerveau-ordinateur', es: 'Becario de investigación, interfaces cerebro-computadora', ar: 'متدرب بحثي، واجهات الدماغ والحاسوب' },
    company: {
      en: 'Karunya Institute of Technology and Sciences · Coimbatore, India',
      de: 'Karunya Institute of Technology and Sciences · Coimbatore, Indien',
      fr: 'Karunya Institute of Technology and Sciences · Coimbatore, Inde',
      es: 'Karunya Institute of Technology and Sciences · Coimbatore, India',
      ar: 'معهد كارونيا للتكنولوجيا والعلوم · كويمباتور، الهند',
    },
    desc: {
      en: `EEG motor-imagery classification on the PhysioNet dataset: preprocessing and feature engineering in MNE. Compared LSTM, Bi-LSTM, CNN+GRU and CNN-LSTM architectures; the best test accuracy was ${formatClaim('eeg.testAccuracy', 'en')}, from a Bi-LSTM telling real (not imagined) left- and right-fist movements apart.`,
      de: `EEG-Motor-Imagery-Klassifikation auf dem PhysioNet-Datensatz: Vorverarbeitung und Feature Engineering in MNE. Vergleich von LSTM-, Bi-LSTM-, CNN+GRU- und CNN-LSTM-Architekturen; die beste Testgenauigkeit lag bei ${formatClaim('eeg.testAccuracy', 'de')}, erreicht von einem Bi-LSTM bei der Unterscheidung tatsächlich ausgeführter (nicht vorgestellter) Bewegungen der linken und rechten Faust.`,
      fr: `Classification EEG d’imagerie motrice sur le jeu de données PhysioNet : prétraitement et extraction de caractéristiques avec MNE. Comparaison des architectures LSTM, Bi-LSTM, CNN+GRU et CNN-LSTM ; la meilleure exactitude en test est de ${formatClaim('eeg.testAccuracy', 'fr')}, obtenue par un Bi-LSTM distinguant les mouvements réels (non imaginés) du poing gauche et du poing droit.`,
      es: `Clasificación EEG de imaginación motora con el conjunto de datos PhysioNet: preprocesamiento e ingeniería de características en MNE. Comparé arquitecturas LSTM, Bi-LSTM, CNN+GRU y CNN-LSTM; la mejor exactitud en prueba fue del ${formatClaim('eeg.testAccuracy', 'es')}, con un Bi-LSTM que distinguía los movimientos reales (no imaginados) del puño izquierdo y del derecho.`,
      ar: `تصنيف EEG للتخيل الحركي على مجموعة بيانات PhysioNet: معالجة مسبقة واستخراج للخصائص باستخدام MNE. قارنت معماريات LSTM وBi-LSTM وCNN+GRU وCNN-LSTM، وكانت أفضل دقة على بيانات الاختبار ${formatClaim('eeg.testAccuracy', 'ar')}، حققها نموذج Bi-LSTM في التمييز بين الحركات الفعلية (لا المتخيَّلة) للقبضة اليسرى واليمنى.`,
    },
    active: false,
  },
  {
    date: { en: 'Sep 2018\nOct 2020', de: 'Sept. 2018\nOkt. 2020', fr: 'Sept. 2018\nOct. 2020', es: 'Sep. 2018\nOct. 2020', ar: 'سبتمبر 2018\nأكتوبر 2020' },
    role: { en: 'Electronics Technician', de: 'Elektroniker', fr: 'Technicien en électronique', es: 'Técnico de electrónica', ar: 'فني إلكترونيات' },
    company: {
      en: 'Ledzone · Karaköy, Istanbul, Turkey',
      de: 'Ledzone · Karaköy, Istanbul, Türkei',
      fr: 'Ledzone · Karaköy, Istanbul, Turquie',
      es: 'Ledzone · Karaköy, Estambul, Turquía',
      ar: 'Ledzone · كاراكوي، إسطنبول، تركيا',
    },
    desc: {
      en: 'PCB assembly and soldering, LED and motor-driver circuit build-up, reading schematics and layouts, and functional test, fault finding and final inspection with multimeter, oscilloscope and function generator.',
      de: 'Leiterplattenbestückung und Löten, Aufbau von LED- und Motortreiberschaltungen, Lesen von Schaltplänen und Layouts sowie Funktionstest, Fehlersuche und Endprüfung mit Multimeter, Oszilloskop und Funktionsgenerator.',
      fr: "Assemblage et soudure de PCB, montage de circuits LED et de pilotes moteur, lecture de schémas et de layouts, tests fonctionnels, recherche de pannes et contrôle final au multimètre, à l'oscilloscope et au générateur de fonctions.",
      es: 'Montaje y soldadura de PCB, construcción de circuitos LED y de control de motores, lectura de esquemas y layouts, y pruebas funcionales, diagnóstico de fallos e inspección final con multímetro, osciloscopio y generador de funciones.',
      ar: 'تجميع ولحام الدوائر المطبوعة، وبناء دوائر LED ومشغلات المحركات، وقراءة المخططات والتصاميم، والاختبار الوظيفي وتحديد الأعطال والفحص النهائي بالملتيميتر والأوسيلوسكوب ومولد الإشارات.',
    },
    active: false,
    last: true,
  },
]

export default function Experience() {
  const { t } = useI18n()

  return (
    <section id="experience" className="cd-section">
      <div className="cd-container">
        <div className="cd-section-eyebrow">{t(copy.eyebrow)}</div>
        <h2 className="cd-section-title" style={{ marginBottom: 48 }}>{t(copy.title)}</h2>

        <div className="cd-timeline">
          {experiences.map((exp, i) => (
            <div key={i} className="cd-tl-item">
              <div className="cd-tl-date" style={{ whiteSpace: 'pre-line' }}>{t(exp.date)}</div>
              <div className="cd-tl-spine">
                <div className={`cd-tl-dot${exp.active ? '' : ' dim'}`} />
                {!exp.last && <div className="cd-tl-line" />}
              </div>
              <div className="cd-tl-content">
                <div className="cd-tl-role">{t(exp.role)}</div>
                <div className="cd-tl-company">{typeof exp.company === 'string' ? exp.company : t(exp.company)}</div>
                <div className="cd-tl-desc">{t(exp.desc)}</div>
                {exp.badge && <div className="cd-tl-badge">{t(exp.badge)}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
