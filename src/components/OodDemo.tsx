'use client'

import React, { useState, useMemo, useId, useRef, type KeyboardEvent } from 'react'
import { QUALIFIERS, claimParts, formatClaim, formatLocaleNumber, type ClaimId } from '@/lib/claims'
import { useI18n, type TranslationMap } from '@/lib/i18n'
import { languageLocale, type Language } from '@/lib/i18n-config'
import {
  BENCHMARK_DATASETS,
  LAMBDA0_SEED42_HISTOGRAM,
  LAMBDA0_SEED42_META,
  PER_TIMESTEP_ERRORS,
  SCORING_METHODS,
  TIMESTEP_STRATEGIES,
  K_ABLATION_TABLE,
  CIFAR_LAMBDA_SWEEP,
  INKJET_OVERALL_SWEEP,
  INKJET_PER_FEATURE,
  cosineAlphaBar,
  peakScoreGapTimestep,
  type OodDatasetKey,
  type ScoringRuleKey,
  type InkjetLambdaKey,
  type KAblationEntry,
  type TimestepStrategyEntry,
} from '@/lib/ood-explorer-data'

/** A registered figure with its spread and no Arabic isolates, for a `<bdi>` that isolates it. */
const bareClaim = (id: ClaimId, lang: Language) => {
  const p = claimParts(id, lang)
  return p.spread ? `${p.number}${p.unit} ± ${p.spread}${p.unit}` : `${p.number}${p.unit}`
}

/** The lambda = 0 seed-42 run's AUROC, from the data file (not a registered claim). */
const baselineSeed42 = (lang: Language) => formatLocaleNumber(`${LAMBDA0_SEED42_META.auroc.toFixed(2)}%`, lang)

/** Uniform timestep sampling's AUROC (thesis timestep-strategy table), as the table gives it. */
const uniformAuroc = (key: 'cifarAuroc' | 'svhnAuroc', lang: Language) =>
  formatLocaleNumber(`${(TIMESTEP_STRATEGIES.find((s) => s.key === 'uniform')?.[key] ?? NaN).toFixed(2)}%`, lang)

/** Where the score gap peaks, from the per-timestep data. */
const PEAK_T = peakScoreGapTimestep()

type LabTab = 'calibration' | 'timesteps' | 'ablations'

const DATASET_LABELS: Record<OodDatasetKey, TranslationMap> = {
  within_cifar: {
    en: 'Within-CIFAR-10 (Airplane vs 9 Rest)',
    de: 'Within-CIFAR-10 (Flugzeug vs. 9 Rest)',
    fr: 'Within-CIFAR-10 (Avion vs 9 autres)',
    es: 'Within-CIFAR-10 (Avión vs 9 restantes)',
    ar: 'ضمن CIFAR-10 (طائرة مقابل 9 فئات)',
  },
  cifar100: {
    en: 'CIFAR-100 (Near-OOD · 100 classes)',
    de: 'CIFAR-100 (Near-OOD · 100 Klassen)',
    fr: 'CIFAR-100 (Near-OOD · 100 classes)',
    es: 'CIFAR-100 (Near-OOD · 100 clases)',
    ar: 'CIFAR-100 (شذوذ قريب · 100 فئة)',
  },
  places365: {
    en: 'Places365 (Far-OOD · Scenes)',
    de: 'Places365 (Far-OOD · Szenen)',
    fr: 'Places365 (Far-OOD · Scènes)',
    es: 'Places365 (Far-OOD · Escenas)',
    ar: 'Places365 (شذوذ بعيد · مشاهد)',
  },
  fashionmnist: {
    en: 'FashionMNIST (Far-OOD · Greyscale)',
    de: 'FashionMNIST (Far-OOD · Graustufen)',
    fr: 'FashionMNIST (Far-OOD · Niveaux de gris)',
    es: 'FashionMNIST (Far-OOD · Escala de grises)',
    ar: 'FashionMNIST (شذوذ بعيد · رمادي)',
  },
  textures: {
    en: 'Textures / DTD (Far-OOD · 47 classes)',
    de: 'Textures / DTD (Far-OOD · 47 Klassen)',
    fr: 'Textures / DTD (Far-OOD · 47 classes)',
    es: 'Textures / DTD (Far-OOD · 47 clases)',
    ar: 'Textures / DTD (شذوذ بعيد · 47 فئة)',
  },
  svhn: {
    en: 'SVHN (Far-OOD · House Numbers)',
    de: 'SVHN (Far-OOD · Hausnummern)',
    fr: 'SVHN (Far-OOD · Numéros de rue)',
    es: 'SVHN (Far-OOD · Números de calle)',
    ar: 'SVHN (شذوذ بعيد · أرقام المباني)',
  },
}

const STRATEGY_LABELS: Record<TimestepStrategyEntry['key'], { name: TranslationMap; dist: TranslationMap }> = {
  uniform: {
    name: { en: 'Uniform', de: 'Gleichverteilt', fr: 'Uniforme', es: 'Uniforme', ar: 'منتظم' },
    dist: { en: 't ~ U[1, 1000]', de: 't ~ U[1, 1000]', fr: 't ~ U[1, 1000]', es: 't ~ U[1, 1000]', ar: 't ~ U[1, 1000]' },
  },
  stratified: {
    name: { en: 'Stratified', de: 'Stratifiziert', fr: 'Stratifié', es: 'Estratificado', ar: 'طبقي' },
    dist: {
      en: 'K equal bins over [1, 1000]',
      de: 'K gleiche Intervalle über [1, 1000]',
      fr: 'K intervalles égaux sur [1, 1000]',
      es: 'K intervalos iguales en [1, 1000]',
      ar: 'K فئات متساوية على [1, 1000]',
    },
  },
  mid_focus: {
    name: { en: 'Mid-focus', de: 'Mittenfokus', fr: 'Focus médian', es: 'Enfoque medio', ar: 'تركيز أوسط' },
    dist: {
      en: 'N_trunc(μ=300, σ=150)',
      de: 'N_trunc(μ=300, σ=150)',
      fr: 'N_trunc(μ=300, σ=150)',
      es: 'N_trunc(μ=300, σ=150)',
      ar: 'N_trunc(μ=300, σ=150)',
    },
  },
}

// Measured only at K = 10 and K = 50 (thesis Table D.2); the others are scaled from those two.
const RESNET_MULTIPLE_COPY: Record<KAblationEntry['k'], TranslationMap> = {
  1: {
    en: 'Not measured',
    de: 'Nicht gemessen',
    fr: 'Non mesuré',
    es: 'No medido',
    ar: 'غير مقيس',
  },
  5: {
    en: '≈ 34× ResNet-18 (estimate)',
    de: '≈ 34× ResNet-18 (Schätzung)',
    fr: '≈ 34× ResNet-18 (estimation)',
    es: '≈ 34× ResNet-18 (estimación)',
    ar: '\u2066≈ 34× ResNet-18\u2069 (تقدير)',
  },
  10: {
    en: '68.6× ResNet-18 (measured)',
    de: '68,6× ResNet-18 (gemessen)',
    fr: '68,6× ResNet-18 (mesuré)',
    es: '68.6× ResNet-18 (medido)',
    ar: '\u206668.6× ResNet-18\u2069 (مقيس)',
  },
  25: {
    en: '≈ 246× ResNet-18 (estimate)',
    de: '≈ 246× ResNet-18 (Schätzung)',
    fr: '≈ 246× ResNet-18 (estimation)',
    es: '≈ 246× ResNet-18 (estimación)',
    ar: '\u2066≈ 246× ResNet-18\u2069 (تقدير)',
  },
  50: {
    en: '492.4× ResNet-18 (measured, default K)',
    de: '492,4× ResNet-18 (gemessen, Standard-K)',
    fr: '492,4× ResNet-18 (mesuré, K par défaut)',
    es: '492.4× ResNet-18 (medido, K por defecto)',
    ar: '\u2066492.4× ResNet-18\u2069 (مقيس، قيمة K الافتراضية)',
  },
  100: {
    en: '≈ 985× ResNet-18 (estimate, K of the main evaluation)',
    de: '≈ 985× ResNet-18 (Schätzung, K der Hauptauswertung)',
    fr: '≈ 985× ResNet-18 (estimation, K de l’évaluation principale)',
    es: '≈ 985× ResNet-18 (estimación, K de la evaluación principal)',
    ar: '\u2066≈ 985× ResNet-18\u2069 (تقدير، قيمة K في التقييم الأساسي)',
  },
}

const INKJET_FEATURE_LABELS: Record<string, TranslationMap> = {
  Dots: { en: 'Dots', de: 'Punkte (Dots)', fr: 'Points (Dots)', es: 'Puntos (Dots)', ar: 'النقاط (Dots)' },
  'Distance 6': { en: 'Distance 6', de: 'Abstand 6', fr: 'Distance 6', es: 'Distancia 6', ar: 'المسافة 6' },
  'Distance 1': { en: 'Distance 1', de: 'Abstand 1', fr: 'Distance 1', es: 'Distancia 1', ar: 'المسافة 1' },
  'Angle†': { en: 'Angle†', de: 'Winkel†', fr: 'Angle†', es: 'Ángulo†', ar: 'الزاوية†' },
  'Edge 2': { en: 'Edge 2', de: 'Kante 2', fr: 'Bord 2', es: 'Borde 2', ar: 'الحافة 2' },
  'Edge 1': { en: 'Edge 1', de: 'Kante 1', fr: 'Bord 1', es: 'Borde 1', ar: 'الحافة 1' },
  'Edge 4': { en: 'Edge 4', de: 'Kante 4', fr: 'Bord 4', es: 'Borde 4', ar: 'الحافة 4' },
  'Edge 3': { en: 'Edge 3', de: 'Kante 3', fr: 'Bord 3', es: 'Borde 3', ar: 'الحافة 3' },
}

const copy = {
  separationEquationLabel: {
    en: 'Eq. 3.23 (separation loss):',
    de: 'Gl. 3.23 (Separationsverlust):',
    fr: 'Éq. 3.23 (perte de séparation) :',
    es: 'Ec. 3.23 (pérdida de separación):',
    ar: 'المعادلة 3.23 (خسارة الفصل):',
  },
  scoreEquationLabel: {
    en: 'Eq. 3.3 (OOD score):',
    de: 'Gl. 3.3 (OOD-Score):',
    fr: 'Éq. 3.3 (score OOD) :',
    es: 'Ec. 3.3 (puntuación OOD):',
    ar: 'المعادلة 3.3 (درجة OOD):',
  },
  meanErrorDifference: {
    en: 'Mean error difference',
    de: 'Mittlere Fehlerdifferenz',
    fr: "Différence moyenne d’erreur",
    es: 'Diferencia media del error',
    ar: 'متوسط فرق الخطأ',
  },
  eyebrow: {
    en: '// INTERACTIVE THESIS LAB · JKU LINZ (GRADE 1)',
    de: '// INTERAKTIVES THESIS-LABOR · JKU LINZ (NOTE 1)',
    fr: '// LABORATOIRE INTERACTIF DE THÈSE · JKU LINZ (NOTE 1)',
    es: '// LABORATORIO INTERACTIVO DE TESIS · JKU LINZ (NOTA 1)',
    ar: '// مختبر الأطروحة التفاعلي · جامعة JKU لينتس (الدرجة 1)',
  },
  title: {
    en: 'Conditional Diffusion as a Generative Classifier: Interactive Evidence Explorer',
    de: 'Konditionale Diffusion als generativer Klassifikator: Interaktiver Evidenz-Explorer',
    fr: 'Diffusion conditionnelle comme classificateur génératif : Explorateur interactif',
    es: 'Difusión condicional como clasificador generativo: Explorador interactivo de evidencia',
    ar: 'الانتشار الشرطي كمصنّف توليدي: مستكشف الأدلة التفاعلي',
  },
  subtitle: {
    en: 'Built from 48-bin histograms of the published PyTorch score tensors (seed42_*.pt) and the ablation JSON artefacts on Hugging Face (ahmed-3m/DiffusionOOD). Explore how the class-conditional separation loss (Eq. 3.23), contrastive noise-error scoring (Eq. 3.3), Monte Carlo trial budget K, and industrial transfer behave.',
    de: 'Aus Histogrammen mit 48 Bins der veröffentlichten PyTorch-Score-Tensoren (seed42_*.pt) und Ablations-Artefakten auf Hugging Face (ahmed-3m/DiffusionOOD) erstellt. Erkunden Sie Separation Loss (Gl. 3.23), kontrastives Scoring (Gl. 3.3), Monte-Carlo-Budget K und den Industrietransfer.',
    fr: 'Construit à partir d’histogrammes à 48 bins des tenseurs de scores PyTorch publiés (seed42_*.pt) et des artefacts JSON sur Hugging Face (ahmed-3m/DiffusionOOD). Explorez la perte de séparation (Éq. 3.23), le score contrastif (Éq. 3.3), le budget Monte Carlo K et le transfert industriel.',
    es: 'Construido a partir de histogramas de 48 intervalos de los tensores de puntuación de PyTorch publicados (seed42_*.pt) y artefactos JSON en Hugging Face (ahmed-3m/DiffusionOOD). Explore la pérdida de separación (Ec. 3.23), el puntaje contrastivo (Ec. 3.3), el presupuesto Monte Carlo K y la transferencia industrial.',
    ar: 'مبني من مدرجات تكرارية ذات 48 فئة لموترات النتائج المنشورة (\u2066seed42_*.pt\u2069) وملفات JSON لدراسات الاستئصال على Hugging Face (\u2066ahmed-3m/DiffusionOOD\u2069). استكشف دالة الفصل الشرطية (معادلة 3.23)، التقييم التبايني (معادلة 3.3)، ميزانية مونت كارلو K، والنقل الصناعي.',
  },
  tabCalibration: {
    en: '1. Score Distributions & Threshold (τ)',
    de: '1. Score-Verteilungen & Schwelle (τ)',
    fr: '1. Distributions des scores & Seuil (τ)',
    es: '1. Distribuciones de score y Umbral (τ)',
    ar: '1. توزيعات الدرجات وعتبة القرار (τ)',
  },
  tabTimesteps: {
    en: '2. Per-Timestep Denoising (t) & Scoring Rules',
    de: '2. Pro-Zeitschritt-Denoising (t) & Scoring',
    fr: '2. Débruitage par pas (t) & Règles de score',
    es: '2. Denoising por paso (t) y Reglas de score',
    ar: '2. إزالة الضوضاء عبر الزمن (t) وطرق التقييم',
  },
  tabsAria: {
    en: 'Interactive Thesis Explorer Tabs',
    de: 'Interaktive Thesis-Explorer-Tabs',
    fr: "Onglets de l'explorateur interactif de la thèse",
    es: 'Pestañas del explorador interactivo de la tesis',
    ar: 'تبويبات مستكشف الأطروحة التفاعلي',
  },
  tabAblations: {
    en: '3. Separation Loss (λ), MC Trials (K) & Inkjet QC',
    de: '3. Separation Loss (λ), MC-Trials (K) & Inkjet QC',
    fr: '3. Perte de séparation (λ), Essais MC (K) & Inkjet QC',
    es: '3. Pérdida de separación (λ), Ensayos MC (K) e Inkjet QC',
    ar: '3. خسارة الفصل (λ)، تجارب مونت كارلو (K) وجودة الطباعة',
  },
  regimeHeading: {
    en: 'Training Objective Regime (Eq. 3.24: L = L_diffusion + λ · L_sep)',
    de: 'Trainingsziel-Regime (Gl. 3.24: L = L_diffusion + λ · L_sep)',
    fr: "Régime d'objectif d'entraînement (Éq. 3.24 : L = L_diffusion + λ · L_sep)",
    es: 'Régimen del objetivo de entrenamiento (Ec. 3.24: L = L_diffusion + λ · L_sep)',
    ar: 'نظام هدف التدريب (معادلة 3.24: L = L_diffusion + λ · L_sep)',
  },
  regimeSep: {
    en: `λ = 0.01 · With Separation Loss (${formatClaim('thesis.seed42', 'en', 'value')} seed-42, plotted here) · best mean at λ = 0.02: ${formatClaim('thesis.mean', 'en')} 3-seed`,
    de: `λ = 0,01 · Mit Separation Loss (${formatClaim('thesis.seed42', 'de', 'value')} Seed-42, hier gezeigt) · bestes Mittel bei λ = 0,02: ${formatClaim('thesis.mean', 'de')} 3-Seeds`,
    fr: `λ = 0,01 · Avec Separation Loss (${formatClaim('thesis.seed42', 'fr', 'value')} seed-42, affiché ici) · meilleure moyenne à λ = 0,02 : ${formatClaim('thesis.mean', 'fr')} 3 graines`,
    es: `λ = 0.01 · Con Separation Loss (${formatClaim('thesis.seed42', 'es', 'value')} seed-42, en el gráfico) · mejor media con λ = 0.02: ${formatClaim('thesis.mean', 'es')} 3 semillas`,
    ar: `λ = 0.01 · مع خسارة الفصل (${formatClaim('thesis.seed42', 'ar', 'value')} لبذرة 42، المعروضة هنا) · أفضل متوسط عند λ = 0.02: ${formatClaim('thesis.mean', 'ar')} لـ 3 بذور`,
  },
  regimeBase: {
    en: `λ = 0.00 · Baseline No Sep. Loss (${formatClaim('thesis.baseline', 'en')} 3-seed · ${baselineSeed42('en')} seed-42)`,
    de: `λ = 0,00 · Baseline ohne Sep. Loss (${formatClaim('thesis.baseline', 'de')} 3-Seeds · ${baselineSeed42('de')} Seed-42)`,
    fr: `λ = 0,00 · Baseline sans Sep. Loss (${formatClaim('thesis.baseline', 'fr')} 3 graines · ${baselineSeed42('fr')} seed-42)`,
    es: `λ = 0.00 · Baseline sin Sep. Loss (${formatClaim('thesis.baseline', 'es')} 3 semillas · ${baselineSeed42('es')} seed-42)`,
    ar: `λ = 0.00 · خط الأساس بدون فصل (${formatClaim('thesis.baseline', 'ar')} لـ 3 بذور · \u2066${baselineSeed42('ar')}\u2069 لبذرة 42)`,
  },
  datasetHeading: {
    en: 'Evaluation Benchmark (Seed 42 Raw Score Tensors, λ = 0.01, K = 50 · Table 6.1 prints λ = 0.02, K = 100)',
    de: 'Evaluations-Benchmark (Seed-42 Raw-Score-Tensoren, λ = 0,01, K = 50 · Tabelle 6.1 nennt λ = 0,02, K = 100)',
    fr: "Benchmark d'évaluation (Tenseurs bruts Seed 42, λ = 0,01, K = 50 · le tableau 6.1 indique λ = 0,02, K = 100)",
    es: 'Benchmark de evaluación (Tensores crudos Seed 42, λ = 0.01, K = 50 · la Tabla 6.1 indica λ = 0.02, K = 100)',
    ar: 'معيار التقييم (موترات النتائج الخام للبذرة 42، \u2066λ = 0.01\u2069، \u2066K = 50\u2069 · يذكر الجدول 6.1 القيمتين \u2066λ = 0.02\u2069 و\u2066K = 100\u2069)',
  },
  thresholdHeading: {
    en: 'Decision Threshold τ on s_OOD(x) = ê₀(x) − ê₁(x)',
    de: 'Entscheidungsschwelle τ auf s_OOD(x) = ê₀(x) − ê₁(x)',
    fr: 'Seuil de décision τ sur s_OOD(x) = ê₀(x) − ê₁(x)',
    es: 'Umbral de decisión τ sobre s_OOD(x) = ê₀(x) − ê₁(x)',
    ar: 'عتبة القرار τ على الدرجة s_OOD(x) = ê₀(x) − ê₁(x)',
  },
  presetTpr95: {
    en: 'Calibrate @ TPR = 95% (Fig. 6.8)',
    de: 'Kalibrieren @ TPR = 95 % (Abb. 6.8)',
    fr: 'Calibrer @ TPR = 95 % (Fig. 6.8)',
    es: 'Calibrar @ TPR = 95% (Fig. 6.8)',
    ar: 'معايرة عند TPR = 95% (شكل 6.8)',
  },
  presetYouden: {
    en: "Max Youden's J (Eq. 3.10)",
    de: 'Max. Youden-J (Gl. 3.10)',
    fr: 'Max J de Youden (Éq. 3.10)',
    es: 'Máx. J de Youden (Ec. 3.10)',
    ar: 'أقصى معامل Youden J (معادلة 3.10)',
  },
  presetZero: {
    en: 'Zero Boundary (τ = 0 · ê₀ = ê₁)',
    de: 'Nullgrenze (τ = 0 · ê₀ = ê₁)',
    fr: 'Frontière zéro (τ = 0 · ê₀ = ê₁)',
    es: 'Frontera cero (τ = 0 · ê₀ = ê₁)',
    ar: 'الحد الصفري (τ = 0 · ê₀ = ê₁)',
  },
  kpiAurocLabel: {
    en: 'AUROC (Seed 42)',
    de: 'AUROC (Seed 42)',
    fr: 'AUROC (Seed 42)',
    es: 'AUROC (Seed 42)',
    ar: 'AUROC (بذرة 42)',
  },
  kpiThreeSeed: {
    en: '3-seed',
    de: '3-Seeds',
    fr: '3 graines',
    es: '3 semillas',
    ar: 'متوسط 3 بذور',
  },
  kpiTprLabel: {
    en: 'Live TPR(τ) · Sensitivity',
    de: 'Live TPR(τ) · Sensitivität',
    fr: 'TPR(τ) en direct · Sensibilité',
    es: 'TPR(τ) en vivo · Sensibilidad',
    ar: 'TPR(τ) المباشر · الحساسية',
  },
  kpiFprLabel: {
    en: 'Live FPR(τ) · False Alarms',
    de: 'Live FPR(τ) · Fehlalarme',
    fr: 'FPR(τ) en direct · Faux positifs',
    es: 'FPR(τ) en vivo · Falsas alarmas',
    ar: 'FPR(τ) المباشر · إنذارات خاطئة',
  },
  kpiAirplanes: {
    en: 'Airplanes',
    de: 'Flugzeuge',
    fr: 'Avions',
    es: 'Aviones',
    ar: 'طائرات',
  },
  kpiYoudenLabel: {
    en: "Youden's J(τ) = TPR − FPR",
    de: 'Youden-J(τ) = TPR − FPR',
    fr: 'J de Youden(τ) = TPR − FPR',
    es: 'J de Youden(τ) = TPR − FPR',
    ar: 'معامل Youden J(τ) = TPR − FPR',
  },
  kpiBalAcc: {
    en: 'Balanced Acc',
    de: 'Ausgewogene Genauigkeit',
    fr: 'Exactitude équilibrée',
    es: 'Exactitud balanceada',
    ar: 'الدقة المتوازنة',
  },
  histTitle: {
    en: 'Empirical Score Distribution s_OOD(x) = ê₀(x) − ê₁(x) (48 bins from .pt tensors)',
    de: 'Empirische Score-Verteilung s_OOD(x) = ê₀(x) − ê₁(x) (48 Bins aus .pt-Tensoren)',
    fr: 'Distribution empirique s_OOD(x) = ê₀(x) − ê₁(x) (48 classes depuis tenseurs .pt)',
    es: 'Distribución empírica s_OOD(x) = ê₀(x) − ê₁(x) (48 bins de tensores .pt)',
    ar: 'التوزيع التجريبي للدرجات s_OOD(x) = ê₀(x) − ê₁(x) (من ملفات .pt الحقيقية)',
  },
  histAriaLabel: {
    en: 'Empirical OOD Score Histogram',
    de: 'Empirisches OOD-Score-Histogramm',
    fr: 'Histogramme empirique des scores OOD',
    es: 'Histograma empírico de puntuaciones OOD',
    ar: 'المدرج التكراري التجريبي لدرجات OOD',
  },
  histLegendId: {
    en: 'ID: CIFAR-10 Airplane',
    de: 'ID: CIFAR-10 Flugzeug',
    fr: 'ID : CIFAR-10 Avion',
    es: 'ID: CIFAR-10 Avión',
    ar: 'ID: طائرات CIFAR-10',
  },
  histLegendOod: {
    en: 'OOD Cohort',
    de: 'OOD-Kohorte',
    fr: 'Cohorte OOD',
    es: 'Cohorte OOD',
    ar: 'مجموعة OOD',
  },
  histLegendTau: {
    en: 'Threshold τ',
    de: 'Schwelle τ',
    fr: 'Seuil τ',
    es: 'Umbral τ',
    ar: 'العتبة τ',
  },
  rocTitle: {
    en: 'Empirical ROC Curve & Live Operating Point (FPR(τ), TPR(τ))',
    de: 'Empirische ROC-Kurve & Live-Arbeitspunkt (FPR(τ), TPR(τ))',
    fr: 'Courbe ROC empirique & Point de fonctionnement (FPR(τ), TPR(τ))',
    es: 'Curva ROC empírica y Punto de operación en vivo (FPR(τ), TPR(τ))',
    ar: 'منحنى ROC التجريبي ونقطة التشغيل الحية (FPR(τ), TPR(τ))',
  },
  rocAriaLabel: {
    en: 'Empirical ROC Curve',
    de: 'Empirische ROC-Kurve',
    fr: 'Courbe ROC empirique',
    es: 'Curva ROC empírica',
    ar: 'منحنى ROC التجريبي',
  },
  rocXAxis: {
    en: 'False Positive Rate (FPR)',
    de: 'Falsch-Positiv-Rate (FPR)',
    fr: 'Taux de faux positifs (FPR)',
    es: 'Tasa de falsos positivos (FPR)',
    ar: 'معدل الإيجابية الكاذبة (FPR)',
  },
  rocYAxis: {
    en: 'True Positive Rate (TPR)',
    de: 'Richtig-Positiv-Rate (TPR)',
    fr: 'Taux de vrais positifs (TPR)',
    es: 'Tasa de verdaderos positivos (TPR)',
    ar: 'معدل الإيجابية الحقيقية (TPR)',
  },
  operatingPointLabel: {
    en: 'Operating Point',
    de: 'Arbeitspunkt',
    fr: 'Point de fonctionnement',
    es: 'Punto de operación',
    ar: 'نقطة التشغيل',
  },
  benchmarkFprLabel: {
    en: 'Benchmark FPR@95%TPR',
    de: 'Benchmark FPR@95%TPR',
    fr: 'Référence FPR@95%TPR',
    es: 'Referencia FPR@95%TPR',
    ar: 'معيار FPR@95%TPR',
  },
  timestepHeading: {
    en: 'Diffusion Timestep Explorer t ∈ [50, 950] (Thesis Fig. 6.7 · per_timestep JSON)',
    de: 'Diffusions-Zeitschritt-Explorer t ∈ [50, 950] (Abb. 6.7 · per_timestep JSON)',
    fr: 'Explorateur de pas de diffusion t ∈ [50, 950] (Fig. 6.7 · JSON per_timestep)',
    es: 'Explorador de paso de difusión t ∈ [50, 950] (Fig. 6.7 · JSON per_timestep)',
    ar: 'مستكشف خطوات زمن الانتشار t ∈ [50, 950] (شكل 6.7 · بيانات per_timestep)',
  },
  timestepSignalLabel: {
    en: 'Signal',
    de: 'Signal',
    fr: 'Signal',
    es: 'Señal',
    ar: 'الإشارة',
  },
  cosineScheduleLabel: {
    en: 'Eq. 3.25 Cosine Schedule · s = 0.008',
    de: 'Gl. 3.25 Kosinus-Zeitplan · s = 0,008',
    fr: 'Éq. 3.25 Calendrier cosinus · s = 0,008',
    es: 'Ec. 3.25 Planificación coseno · s = 0.008',
    ar: 'معادلة 3.25 جدول جيب التمام · s = 0.008',
  },
  timestepAriaLabel: {
    en: 'Per-timestep reconstruction error curves',
    de: 'Rekonstruktionsfehler-Kurven pro Zeitschritt',
    fr: 'Courbes d’erreur de reconstruction par pas de temps',
    es: 'Curvas de error de reconstrucción por paso de tiempo',
    ar: 'منحنيات خطأ إعادة البناء لكل خطوة زمنية',
  },
  timestepAxisLow: {
    en: 't = 50 (Low noise)',
    de: 't = 50 (Geringes Rauschen)',
    fr: 't = 50 (Faible bruit)',
    es: 't = 50 (Ruido bajo)',
    ar: '\u2066t = 50\u2069 (ضوضاء منخفضة)',
  },
  timestepAxisMid: {
    en: 't = 500 (Mid noise)',
    de: 't = 500 (Mittleres Rauschen)',
    fr: 't = 500 (Bruit moyen)',
    es: 't = 500 (Ruido medio)',
    ar: '\u2066t = 500\u2069 (ضوضاء متوسطة)',
  },
  timestepAxisHigh: {
    en: 't = 950 (Near-pure Gaussian)',
    de: 't = 950 (Nahezu reines Gauß-Rauschen)',
    fr: 't = 950 (Bruit gaussien quasi pur)',
    es: 't = 950 (Ruido gaussiano casi puro)',
    ar: '\u2066t = 950\u2069 (ضوضاء غاوسية شبه خالصة)',
  },
  timestepPeakNote: {
    en: `The score ê₀ − ê₁ separates OOD from ID images most at t = ${PEAK_T}. The raw error gap is widest at t = ${PER_TIMESTEP_ERRORS[0].t}.`,
    de: `Der Score ê₀ − ê₁ trennt OOD- und ID-Bilder am stärksten bei t = ${PEAK_T}. Der reine Fehlerabstand ist bei t = ${PER_TIMESTEP_ERRORS[0].t} am größten.`,
    fr: `Le score ê₀ − ê₁ sépare le mieux les images OOD et ID à t = ${PEAK_T}. L’écart d’erreur brut est le plus grand à t = ${PER_TIMESTEP_ERRORS[0].t}.`,
    es: `La puntuación ê₀ − ê₁ separa mejor las imágenes OOD e ID en t = ${PEAK_T}. La diferencia de error bruta es mayor en t = ${PER_TIMESTEP_ERRORS[0].t}.`,
    ar: `أكبر فصل بين صور OOD وصور ID بالدرجة \u2066ê₀ − ê₁\u2069 يكون عند \u2066t = ${PEAK_T}\u2069، أما أكبر فارق في الخطأ الخام فعند \u2066t = ${PER_TIMESTEP_ERRORS[0].t}\u2069.`,
  },
  idMseLabel: {
    en: 'ID (Airplane) MSE',
    de: 'ID (Flugzeug) MSE',
    fr: 'MSE ID (Avion)',
    es: 'MSE ID (Avión)',
    ar: 'خطأ MSE للداخل (طائرة)',
  },
  oodMseLabel: {
    en: 'OOD Cohort MSE',
    de: 'OOD-Kohorte MSE',
    fr: 'MSE Cohorte OOD',
    es: 'MSE Cohorte OOD',
    ar: 'خطأ MSE للخارج OOD',
  },
  manifoldMismatchLabel: {
    en: 'Manifold Mismatch Δ_OOD(t) (Eq. 3.15)',
    de: 'Manifold-Diskrepanz Δ_OOD(t) (Gl. 3.15)',
    fr: 'Écart de variété Δ_OOD(t) (Éq. 3.15)',
    es: 'Desajuste de variedad Δ_OOD(t) (Ec. 3.15)',
    ar: 'تباين المتشعب Δ_OOD(t) (معادلة 3.15)',
  },
  uniformSummaryNote: {
    en: `Uniform t ~ U[1,1000] achieves ${uniformAuroc('cifarAuroc', 'en')} CIFAR / ${uniformAuroc('svhnAuroc', 'en')} SVHN`,
    de: `Gleichverteilt t ~ U[1,1000] erreicht ${uniformAuroc('cifarAuroc', 'de')} CIFAR / ${uniformAuroc('svhnAuroc', 'de')} SVHN`,
    fr: `Uniforme t ~ U[1,1000] atteint ${uniformAuroc('cifarAuroc', 'fr')} CIFAR / ${uniformAuroc('svhnAuroc', 'fr')} SVHN`,
    es: `Uniforme t ~ U[1,1000] alcanza ${uniformAuroc('cifarAuroc', 'es')} CIFAR / ${uniformAuroc('svhnAuroc', 'es')} SVHN`,
    ar: `التوزيع المنتظم t ~ U[1,1000] يحقق ${uniformAuroc('cifarAuroc', 'ar')} على CIFAR و${uniformAuroc('svhnAuroc', 'ar')} على SVHN`,
  },
  scoringHeading: {
    en: 'Why Contrastive Scoring Is Essential (Table 6.5 & D.3 · Seed 42, λ = 0.01, K = 50)',
    de: 'Warum kontrastives Scoring essenziell ist (Tabelle 6.5 & D.3 · Seed 42, λ = 0,01, K = 50)',
    fr: 'Pourquoi le score contrastif est essentiel (Tableau 6.5 & D.3 · Seed 42, λ = 0,01, K = 50)',
    es: 'Por qué el puntaje contrastivo es esencial (Tabla 6.5 y D.3 · Seed 42, λ = 0.01, K = 50)',
    ar: 'لماذا يعد التقييم التبايني ضرورياً (جدول 6.5 و D.3 · بذرة 42، λ = 0.01، K = 50)',
  },
  scoreDiffLabel: {
    en: 'Difference: ê₀ − ê₁ (Default)',
    de: 'Differenz: ê₀ − ê₁ (Standard)',
    fr: 'Différence : ê₀ − ê₁ (Défaut)',
    es: 'Diferencia: ê₀ − ê₁ (Predeterminado)',
    ar: 'الفرق: ê₀ − ê₁ (الافتراضي)',
  },
  scoreRatioLabel: {
    en: 'Ratio: ê₀ / ê₁',
    de: 'Verhältnis: ê₀ / ê₁',
    fr: 'Ratio : ê₀ / ê₁',
    es: 'Cociente: ê₀ / ê₁',
    ar: 'النسبة: ê₀ / ê₁',
  },
  scoreIdOnlyLabel: {
    en: 'ID-Only: ê₀ (No Contrast)',
    de: 'Nur ID: ê₀ (Ohne Kontrast)',
    fr: 'ID seul : ê₀ (Sans contraste)',
    es: 'Solo ID: ê₀ (Sin contraste)',
    ar: 'الداخلي فقط: ê₀ (دون تباين)',
  },
  withinCifarAurocLabel: {
    en: 'Within-CIFAR AUROC',
    de: 'Within-CIFAR AUROC',
    fr: 'AUROC Within-CIFAR',
    es: 'AUROC Within-CIFAR',
    ar: 'AUROC ضمن CIFAR',
  },
  externalSvhnAurocLabel: {
    en: 'External SVHN AUROC',
    de: 'Externe SVHN AUROC',
    fr: 'AUROC externe SVHN',
    es: 'AUROC externa SVHN',
    ar: 'AUROC الخارجي على SVHN',
  },
  collapseAlertText: {
    en: 'Collapse alert (Table D.3): Using ID reconstruction error ê₀(x) alone collapses to 20.23% AUROC on SVHN (worse than random) because smooth SVHN digits have lower raw reconstruction error than textured airplanes.',
    de: 'Kollaps-Warnung (Tabelle D.3): Die Nutzung des reinen ID-Rekonstruktionsfehlers ê₀(x) bricht auf SVHN auf 20,23 % AUROC ein (schlechter als Zufall), da glatte SVHN-Ziffern geringere Rohfehler als texturierte Flugzeuge haben.',
    fr: "Alerte d'effondrement (Tableau D.3) : utiliser l'erreur de reconstruction ID ê₀(x) seule chute à 20,23 % d'AUROC sur SVHN (pire que le hasard), car les chiffres lisses de SVHN ont une erreur brute plus faible que les avions texturés.",
    es: 'Alerta de colapso (Tabla D.3): usar solo el error de reconstrucción ID ê₀(x) cae al 20.23% de AUROC en SVHN (peor que el azar) porque los dígitos lisos de SVHN tienen menor error bruto que los aviones con textura.',
    ar: 'تحذير الانهيار (جدول D.3): استخدام خطأ إعادة بناء الفئة الداخلية ê₀(x) وحده ينهار إلى 20.23% AUROC على SVHN (أسوأ من العشوائي) لأن أرقام SVHN الملساء لها خطأ خام أقل من صور الطائرات ذات التفاصيل.',
  },
  contrastiveNoteText: {
    en: 'Contrastive scoring (comparing c=0 vs c=1 on the same noisy sample x_t) cancels raw image-complexity bias and isolates class-manifold fit.',
    de: 'Kontrastives Scoring (Vergleich c=0 vs. c=1 auf derselben verrauschten Probe x_t) neutralisiert Bildkomplexitäts-Bias und isoliert die Klassenzugehörigkeit.',
    fr: 'Le score contrastif (comparer c=0 vs c=1 sur le même échantillon bruité x_t) annule le biais de complexité brute et isole l’ajustement à la variété de classe.',
    es: 'El puntaje contrastivo (comparar c=0 vs c=1 en la misma muestra con ruido x_t) cancela el sesgo de complejidad y aísla el ajuste a la variedad de clase.',
    ar: 'التقييم التبايني (مقارنة c=0 مقابل c=1 على العينة نفسها x_t) يلغي تحيّز تعقيد الصورة الخام ويعزل مدى تطابق الصنف.',
  },
  samplingHeading: {
    en: 'Timestep Sampling Strategy Ablation (Table 6.4 · K = 50, λ = 0.01)',
    de: 'Ablation der Zeitschritt-Sampling-Strategie (Tabelle 6.4 · K = 50, λ = 0,01)',
    fr: "Ablation de la stratégie d'échantillonnage des pas (Tableau 6.4 · K = 50, λ = 0,01)",
    es: 'Ablación de la estrategia de muestreo de pasos (Tabla 6.4 · K = 50, λ = 0.01)',
    ar: 'دراسة استبدال استراتيجية اختيار الخطوات الزمنية (جدول 6.4 · K = 50، λ = 0.01)',
  },
  lambdaSweepHeading: {
    en: 'Separation Loss Weight Sweep λ ∈ {0.0 … 0.1} (Table 6.6 & Fig. 6.6)',
    de: 'Separation-Loss-Gewichts-Sweep λ ∈ {0,0 … 0,1} (Tabelle 6.6 & Abb. 6.6)',
    fr: 'Balayage du poids λ ∈ {0,0 … 0,1} (Tableau 6.6 & Fig. 6.6)',
    es: 'Barrido del peso λ ∈ {0.0 … 0.1} (Tabla 6.6 y Fig. 6.6)',
    ar: 'مسح معامل خسارة الفصل λ ∈ {0.0 … 0.1} (جدول 6.6 وشكل 6.6)',
  },
  lambdaSweepNote: {
    en: 'For λ > 0, each run’s value is its best validation score during training (K = 15). The λ = 0 runs were scored separately after training.',
    de: 'Bei λ > 0 ist der Wert jedes Laufs sein bester Validierungswert während des Trainings (K = 15). Die Läufe mit λ = 0 wurden nach dem Training separat ausgewertet.',
    fr: 'Pour λ > 0, la valeur de chaque essai est son meilleur score de validation pendant l’entraînement (K = 15). Les essais avec λ = 0 ont été évalués séparément après l’entraînement.',
    es: 'Para λ > 0, el valor de cada ejecución es su mejor puntuación de validación durante el entrenamiento (K = 15). Las ejecuciones con λ = 0 se evaluaron aparte después del entrenamiento.',
    ar: 'عند \u2066λ > 0\u2069، قيمة كل تجربة هي أفضل نتيجة تحقق أثناء التدريب (\u2066K = 15\u2069). أما تجارب \u2066λ = 0\u2069 فقُيّمت على حدة بعد التدريب.',
  },
  seed42Paren: {
    en: '(seed 42)',
    de: '(Seed 42)',
    fr: '(seed 42)',
    es: '(seed 42)',
    ar: '(بذرة 42)',
  },
  seedRunsLabel: {
    en: 'Seed runs (42 / 123 / 456):',
    de: 'Seed-Läufe (42 / 123 / 456):',
    fr: 'Exécutions (graines 42 / 123 / 456) :',
    es: 'Ejecuciones (semillas 42 / 123 / 456):',
    ar: 'تجارب البذور (42 / 123 / 456):',
  },
  bestEpochLabel: {
    en: 'Best Convergence Epoch (seed 42):',
    de: 'Beste Konvergenz-Epoche (Seed 42):',
    fr: 'Meilleure époque de convergence (seed 42) :',
    es: 'Mejor época de convergencia (seed 42):',
    ar: 'أفضل حقبة تقارب (بذرة 42):',
  },
  epochPrefix: {
    en: 'Epoch',
    de: 'Epoche',
    fr: 'Époque',
    es: 'Época',
    ar: 'الحقبة',
  },
  svhnExternalLabel: {
    en: 'SVHN External AUROC (seed 42):',
    de: 'Externe SVHN AUROC (Seed 42):',
    fr: 'AUROC externe SVHN (seed 42) :',
    es: 'AUROC externa SVHN (seed 42):',
    ar: 'AUROC الخارجي على SVHN (بذرة 42):',
  },
  artefactNote: {
    en: '† (artefact)',
    de: '† (Artefakt)',
    fr: '† (artéfact)',
    es: '† (artefacto)',
    ar: '† (أثر غير حقيقي)',
  },
  kSweepHeading: {
    en: 'Monte Carlo Timestep Trials K ∈ {1 … 100} Frontier (Table 6.3 & Fig. 6.3)',
    de: 'Monte-Carlo-Zeitschritt-Budget K ∈ {1 … 100} (Tabelle 6.3 & Abb. 6.3)',
    fr: "Frontière d'essais Monte Carlo K ∈ {1 … 100} (Tableau 6.3 & Fig. 6.3)",
    es: 'Frontera de ensayos Monte Carlo K ∈ {1 … 100} (Tabla 6.3 y Fig. 6.3)',
    ar: 'منحنى تجارب مونت كارلو K ∈ {1 … 100} (جدول 6.3 وشكل 6.3)',
  },
  kWithinCifarLabel: {
    en: 'Within-CIFAR AUROC (λ=0.01, seed 42):',
    de: 'Within-CIFAR AUROC (λ=0,01, Seed 42):',
    fr: 'AUROC Within-CIFAR (λ=0,01, seed 42) :',
    es: 'AUROC Within-CIFAR (λ=0.01, seed 42):',
    ar: 'AUROC ضمن CIFAR (λ=0.01، بذرة 42):',
  },
  rtxTimeLabel: {
    en: 'RTX 2080 Ti Time (per 10K images):',
    de: 'RTX 2080 Ti Laufzeit (pro 10.000 Bilder):',
    fr: 'Temps RTX 2080 Ti (pour 10 000 images) :',
    es: 'Tiempo RTX 2080 Ti (por 10.000 imágenes):',
    ar: 'زمن RTX 2080 Ti (لكل 10 آلاف صورة):',
  },
  msPerImg: {
    en: 'ms / img',
    de: 'ms / Bild',
    fr: 'ms / img',
    es: 'ms / img',
    ar: 'مللي ثانية / صورة',
  },
  costVsResnetLabel: {
    en: 'Cost vs. ResNet-18 Forward Pass:',
    de: 'Kosten vs. ResNet-18 Forward-Pass:',
    fr: 'Coût vs passage avant ResNet-18 :',
    es: 'Costo frente a pasada directa ResNet-18:',
    ar: 'التكلفة مقارنة بتمريرة ResNet-18:',
  },
  kSpeedup: {
    en: '5× faster than K = 50',
    de: '5× schneller als K = 50',
    fr: '5× plus rapide que K = 50',
    es: '5× más rápido que K = 50',
    ar: 'أسرع 5 مرات من \u2066K = 50\u2069',
  },
  timingNote: {
    en: 'The ResNet-18 comparison was timed in a separate run on 2,000 images (K = 10 and K = 50 only), so it does not follow from the seconds above.',
    de: 'Der ResNet-18-Vergleich stammt aus einer eigenen Messung mit 2.000 Bildern (nur K = 10 und K = 50) und lässt sich nicht aus den Sekunden oben ableiten.',
    fr: 'La comparaison avec ResNet-18 vient d’une mesure séparée sur 2 000 images (K = 10 et K = 50 seulement) ; elle ne se déduit pas des secondes ci-dessus.',
    es: 'La comparación con ResNet-18 procede de otra medición con 2.000 imágenes (solo K = 10 y K = 50), así que no se deduce de los segundos de arriba.',
    ar: 'جاءت المقارنة مع ResNet-18 من قياس منفصل على 2,000 صورة (عند \u2066K = 10\u2069 و\u2066K = 50\u2069 فقط)، لذلك لا تُستنتج من الثواني أعلاه.',
  },
  inkjetHeading: {
    en: 'Cross-Domain Boundary Condition: Inkjet Print QC (Tables 6.7–6.9 · 5-Fold Stratified CV)',
    de: 'Cross-Domain-Randbedingung: Inkjet-Qualitätskontrolle (Tab. 6.7–6.9 · 5-Fold-CV)',
    fr: 'Condition aux limites inter-domaines : Contrôle qualité Inkjet (Tab. 6.7–6.9 · CV 5 plis)',
    es: 'Condición de frontera entre dominios: Control de calidad Inkjet (Tab. 6.7–6.9 · CV 5-fold)',
    ar: 'شروط الحدود عبر المجالات: فحص جودة الطباعة النفاثة (جداول 6.7–6.9 · تحقق من 5 طيات)',
  },
  inkjetSubheading: {
    en: 'Public FTI_Zer0P Dataset · 573 Source-Image Groups · 6,408 YOLO Crops (128×128) · Multi-Head AdaGN CDM',
    de: 'Öffentlicher FTI_Zer0P-Datensatz · 573 Quellbild-Gruppen · 6.408 YOLO-Ausschnitte (128×128) · Multi-Head AdaGN CDM',
    fr: 'Jeu public FTI_Zer0P · 573 groupes d’images sources · 6 408 recadrages YOLO (128×128) · Multi-Head AdaGN CDM',
    es: 'Conjunto público FTI_Zer0P · 573 grupos de imagen fuente · 6.408 recortes YOLO (128×128) · Multi-Head AdaGN CDM',
    ar: 'مجموعة بيانات FTI_Zer0P العامة · 573 مجموعة صور مصدرية · 6,408 قصاصة YOLO (128×128) · Multi-Head AdaGN CDM',
  },
  inkjetLambdaPrefix: {
    en: 'Inkjet',
    de: 'Inkjet',
    fr: 'Inkjet',
    es: 'Inkjet',
    ar: 'طباعة نفاثة',
  },
  inkjetCvMeanLabel: {
    en: '5-Fold CV Mean AUROC:',
    de: '5-Fold-CV Mittel-AUROC:',
    fr: 'AUROC moyenne CV 5 plis :',
    es: 'AUROC media CV 5-fold:',
    ar: 'متوسط AUROC للتحقق الخماسي:',
  },
  inkjetAccuracyLabel: {
    en: 'Accuracy:',
    de: 'Genauigkeit:',
    fr: 'Exactitude :',
    es: 'Exactitud:',
    ar: 'الدقة:',
  },
  inkjetHolmLabel: {
    en: 'Holm-Adjusted p vs λ=0:',
    de: 'Holm-korrigierter p-Wert vs. λ=0:',
    fr: 'p ajusté (Holm) vs λ=0 :',
    es: 'p ajustado (Holm) vs λ=0:',
    ar: 'قيمة p المصححة بـ Holm مقابل λ=0:',
  },
  inkjetBaseline: {
    en: 'Baseline',
    de: 'Baseline',
    fr: 'Référence',
    es: 'Referencia',
    ar: 'خط الأساس',
  },
  inkjetNotSig: {
    en: '(not significant)',
    de: '(nicht signifikant)',
    fr: '(non significatif)',
    es: '(no significativo)',
    ar: '(غير دال إحصائيًا)',
  },
  inkjetBadPerFold: {
    en: '(<5 BAD/fold)',
    de: '(<5 BAD/Fold)',
    fr: '(<5 BAD/pli)',
    es: '(<5 BAD/pliegue)',
    ar: '(<5 عينات معيبة/طية)',
  },
} satisfies Record<string, TranslationMap>

/**
 * Interactive 3-tab thesis explorer backed by empirical raw PyTorch score histograms
 * (seed42_*.pt) and ablation JSON artefacts from ahmed-3m/DiffusionOOD.
 */
// The histogram and ROC cards share these, so both render at the same size and line up.
const CHART_CARD_STYLE: React.CSSProperties = {
  display: 'grid',
  gridTemplateRows: 'subgrid',
  gridRow: 'span 3',
  rowGap: 10,
  alignContent: 'start',
  padding: 16,
  borderRadius: 12,
  border: '1px solid var(--cd-border)',
  background: 'var(--cd-bg)',
  minWidth: 0,
}

const CHART_TITLE_STYLE: React.CSSProperties = {
  fontFamily: 'var(--font-mono)',
  fontSize: 11.5,
  fontWeight: 600,
  color: 'var(--cd-fg)',
}

export default function OodDemo({ id, heading: Heading = 'h3' }: { id?: string; heading?: 'h2' | 'h3' }) {
  const { t, lang } = useI18n()
  const baseId = useId()
  const sliderId = useId()
  const timestepSliderId = useId()
  const numberLocale = languageLocale[lang]
  /** Decimal comma and percent spacing for de/fr, as the registered figures use. */
  const num = (raw: string) => formatLocaleNumber(raw, lang)
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([])

  const [activeTab, setActiveTab] = useState<LabTab>('calibration')
  const [regime, setRegime] = useState<'sep' | 'base'>('sep')
  const [datasetKey, setDatasetKey] = useState<OodDatasetKey>('within_cifar')
  const [threshold, setThreshold] = useState<number>(BENCHMARK_DATASETS.within_cifar.tauTpr95)

  // Tab 2 states
  const [timestepIdx, setTimestepIdx] = useState<number>(5) // t = 300 default
  const [scoringKey, setScoringKey] = useState<ScoringRuleKey>('difference')

  // Tab 3 states
  const [selectedLambdaIdx, setSelectedLambdaIdx] = useState<number>(3) // lambda = 0.02
  const [selectedKIdx, setSelectedKIdx] = useState<number>(2) // K = 10 recommended
  const [inkjetLambda, setInkjetLambda] = useState<InkjetLambdaKey>('0.0')

  const tabs: ReadonlyArray<{ id: LabTab; label: TranslationMap }> = [
    { id: 'calibration', label: copy.tabCalibration },
    { id: 'timesteps', label: copy.tabTimesteps },
    { id: 'ablations', label: copy.tabAblations },
  ]

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const count = tabs.length
    const isRtl = lang === 'ar'
    let nextIndex: number | null = null

    if (event.key === 'ArrowRight') {
      nextIndex = isRtl ? (index - 1 + count) % count : (index + 1) % count
    } else if (event.key === 'ArrowLeft') {
      nextIndex = isRtl ? (index + 1) % count : (index - 1 + count) % count
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = count - 1
    }

    if (nextIndex === null) return
    event.preventDefault()
    const nextTab = tabs[nextIndex]
    setActiveTab(nextTab.id)
    tabRefs.current[nextIndex]?.focus()
  }

  const activeMeta = BENCHMARK_DATASETS[datasetKey]
  const activeHist = regime === 'base' ? LAMBDA0_SEED42_HISTOGRAM : activeMeta.histogram

  /** Switches between the separation-loss (lambda=0.01) and baseline (lambda=0.0) regimes. */
  const handleRegimeChange = (next: 'sep' | 'base') => {
    setRegime(next)
    if (next === 'base') {
      setDatasetKey('within_cifar')
      setThreshold(LAMBDA0_SEED42_META.tauTpr95)
    } else {
      setThreshold(BENCHMARK_DATASETS[datasetKey].tauTpr95)
    }
  }

  /** Selects an evaluation benchmark from Table 6.1 and resets tau to its TPR=95% operating point. */
  const handleDatasetChange = (next: OodDatasetKey) => {
    setRegime('sep')
    setDatasetKey(next)
    setThreshold(BENCHMARK_DATASETS[next].tauTpr95)
  }

  // Compute exact empirical TPR, FPR, Youden's J, and image counts from the 48-bin .pt histogram
  const liveDiagnostics = useMemo(() => {
    const { lo, hi, bins, id_pct, ood_pct, n_id, n_ood } = activeHist
    const step = (hi - lo) / bins
    let fpPct = 0
    let tpPct = 0

    for (let i = 0; i < bins; i++) {
      const binStart = lo + i * step
      const binEnd = binStart + step
      if (binStart >= threshold) {
        fpPct += id_pct[i]
        tpPct += ood_pct[i]
      } else if (binEnd > threshold) {
        const frac = (binEnd - threshold) / step
        fpPct += id_pct[i] * frac
        tpPct += ood_pct[i] * frac
      }
    }

    const tpr = Math.min(100, Math.max(0, tpPct))
    const fpr = Math.min(100, Math.max(0, fpPct))
    const tnr = 100 - fpr
    const fnr = 100 - tpr
    const youdenJ = tpr - fpr
    const balAcc = 0.5 * (tpr + tnr)
    const tpCount = Math.round((tpr / 100) * n_ood)
    const fnCount = n_ood - tpCount
    const fpCount = Math.round((fpr / 100) * n_id)
    const tnCount = n_id - fpCount

    return {
      tpr,
      fpr,
      tnr,
      fnr,
      youdenJ,
      balAcc,
      tpCount,
      fnCount,
      fpCount,
      tnCount,
      nId: n_id,
      nOod: n_ood,
    }
  }, [activeHist, threshold])

  const maxHistDensity = useMemo(() => {
    return Math.max(...activeHist.id_pct, ...activeHist.ood_pct, 1)
  }, [activeHist])

  const activeTimestep = PER_TIMESTEP_ERRORS[timestepIdx] ?? PER_TIMESTEP_ERRORS[5]
  const activeScoring = SCORING_METHODS[scoringKey]
  const activeLambda = CIFAR_LAMBDA_SWEEP[selectedLambdaIdx] ?? CIFAR_LAMBDA_SWEEP[3]
  const activeK = K_ABLATION_TABLE[selectedKIdx] ?? K_ABLATION_TABLE[2]
  const activeInkjetOverall = INKJET_OVERALL_SWEEP[inkjetLambda]

  return (
    <section
      id={id}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      style={{
        marginTop: 28,
        marginBottom: 28,
        padding: 'clamp(16px, 3vw, 28px)',
        borderRadius: 16,
        border: '1px solid var(--cd-border)',
        background: 'var(--cd-surface)',
        boxShadow: '0 16px 40px -20px rgba(0, 0, 0, 0.45)',
        maxWidth: '100%',
        minWidth: 0,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 16, marginBottom: 20 }}>
        <div style={{ maxWidth: 780, minWidth: 0, flex: '1 1 280px' }}>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--cd-accent)',
              marginBottom: 6,
            }}
          >
            {t(copy.eyebrow)}
          </div>
          <Heading style={{ fontSize: 'clamp(1.25rem, 2.2vw, 1.6rem)', fontWeight: 700, color: 'var(--cd-fg)', margin: '0 0 8px 0' }}>
            {t(copy.title)}
          </Heading>
          <p style={{ fontSize: 13.5, lineHeight: 1.6, color: 'var(--cd-fg2)', margin: 0 }}>
            {t(copy.subtitle)}
          </p>
        </div>

        {/* Core Thesis Equations Pill Box */}
        <div
          style={{
            padding: '12px 16px',
            borderRadius: 12,
            border: '1px solid var(--cd-border)',
            background: 'var(--cd-bg)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11.5,
            lineHeight: 1.7,
            color: 'var(--cd-fg2)',
            alignSelf: 'flex-start',
            maxWidth: '100%',
            minWidth: 0,
            overflowX: 'auto',
          }}
        >
          <div>
            <strong style={{ color: 'var(--cd-accent)' }}>{t(copy.separationEquationLabel)}</strong>{' '}
            <bdi dir="ltr">L_sep = −‖ε_θ(x_t, t, c=0) − ε_θ(x_t, t, c=1)‖²</bdi>
          </div>
          <div>
            <strong style={{ color: 'var(--cd-success)' }}>{t(copy.scoreEquationLabel)}</strong>{' '}
            <bdi dir="ltr">s_OOD(x) = ê₀(x) − ê₁(x) ≥ τ ⇒ OOD</bdi>
          </div>
        </div>
      </div>

      {/* 3-Tab Navigation */}
      <div
        role="tablist"
        aria-label={t(copy.tabsAria)}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
          gap: 10,
          marginBottom: 24,
        }}
      >
        {tabs.map((tab, index) => {
          const isSelected = activeTab === tab.id
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              style={{
                padding: '11px 14px',
                borderRadius: 10,
                border: isSelected ? '1px solid var(--cd-accent)' : '1px solid var(--cd-border)',
                background: isSelected ? 'var(--cd-accent-dim)' : 'var(--cd-bg)',
                color: isSelected ? 'var(--cd-fg)' : 'var(--cd-fg2)',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                fontWeight: isSelected ? 700 : 500,
                cursor: 'pointer',
                textAlign: 'start',
                transition: 'all 0.15s ease',
              }}
            >
              {t(tab.label)}
            </button>
          )
        })}
      </div>

      {/* =====================================================================
          TAB 1: SCORE DISTRIBUTIONS & THRESHOLD CALIBRATION (Table 6.1 & Fig 6.8)
         ===================================================================== */}
      <div
        role="tabpanel"
        id={`${baseId}-panel-calibration`}
        aria-labelledby={`${baseId}-tab-calibration`}
        tabIndex={0}
        hidden={activeTab !== 'calibration'}
        style={activeTab === 'calibration' ? { display: 'flex', flexDirection: 'column', gap: 20 } : undefined}
      >
        {/* Regime + Dataset Controls */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
            gap: 16,
            padding: 16,
            borderRadius: 12,
            border: '1px solid var(--cd-border)',
            background: 'var(--cd-bg)',
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cd-fg3)', marginBottom: 8 }}>
              {t(copy.regimeHeading)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button
                type="button"
                onClick={() => handleRegimeChange('sep')}
                style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: regime === 'sep' ? '1px solid var(--cd-success)' : '1px solid var(--cd-border)',
                  background: regime === 'sep' ? 'color-mix(in srgb, var(--cd-success) 12%, transparent)' : 'transparent',
                  color: 'var(--cd-fg)',
                  fontSize: 12,
                  fontFamily: 'var(--font-mono)',
                  textAlign: 'start',
                  cursor: 'pointer',
                }}
              >
                ● {t(copy.regimeSep)}
              </button>
              <button
                type="button"
                onClick={() => handleRegimeChange('base')}
                style={{
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: regime === 'base' ? '1px solid var(--cd-warn)' : '1px solid var(--cd-border)',
                  background: regime === 'base' ? 'color-mix(in srgb, var(--cd-warn) 12%, transparent)' : 'transparent',
                  color: 'var(--cd-fg)',
                  fontSize: 12,
                  fontFamily: 'var(--font-mono)',
                  textAlign: 'start',
                  cursor: 'pointer',
                }}
              >
                ○ {t(copy.regimeBase)}
              </button>
            </div>
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cd-fg3)', marginBottom: 8 }}>
              {t(copy.datasetHeading)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 175px), 1fr))', gap: 6 }}>
              {(Object.keys(BENCHMARK_DATASETS) as OodDatasetKey[]).map((key) => {
                const meta = BENCHMARK_DATASETS[key]
                const selected = regime === 'sep' && datasetKey === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleDatasetChange(key)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      border: selected ? '1px solid var(--cd-accent)' : '1px solid var(--cd-border)',
                      background: selected ? 'var(--cd-accent-dim)' : 'transparent',
                      color: 'var(--cd-fg)',
                      fontSize: 11.5,
                      textAlign: 'start',
                      cursor: 'pointer',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {t(DATASET_LABELS[key]).split(' (')[0]}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--cd-accent)' }}>
                      <bdi dir="ltr">{num(`${meta.auroc.toFixed(2)}%`)}</bdi>
                      {key === 'within_cifar' && (
                        <span style={{ fontWeight: 500, color: 'var(--cd-fg3)' }}> ({t(QUALIFIERS.seed42.text)})</span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Threshold Slider & Presets */}
        <div
          style={{
            padding: 16,
            borderRadius: 12,
            border: '1px solid var(--cd-border)',
            background: 'var(--cd-bg)',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <label
              htmlFor={sliderId}
              style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: 'var(--cd-fg)' }}
            >
              {t(copy.thresholdHeading)}:{' '}
              <span style={{ color: 'var(--cd-warn)', fontWeight: 700 }}>
                <bdi dir="ltr">τ = {num(threshold >= 0 ? `+${threshold.toFixed(5)}` : threshold.toFixed(5))}</bdi>
              </span>
            </label>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                onClick={() => setThreshold(regime === 'base' ? LAMBDA0_SEED42_META.tauTpr95 : activeMeta.tauTpr95)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--cd-border)',
                  background: 'var(--cd-surface)',
                  color: 'var(--cd-fg)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                {t(copy.presetTpr95)}
              </button>
              <button
                type="button"
                onClick={() => setThreshold(regime === 'base' ? LAMBDA0_SEED42_META.tauYouden : activeMeta.tauYouden)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--cd-border)',
                  background: 'var(--cd-surface)',
                  color: 'var(--cd-fg)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                {t(copy.presetYouden)}
              </button>
              <button
                type="button"
                onClick={() => setThreshold(0)}
                style={{
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid var(--cd-border)',
                  background: 'var(--cd-surface)',
                  color: 'var(--cd-fg)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                {t(copy.presetZero)}
              </button>
            </div>
          </div>

          <div dir="ltr">
            <input
              id={sliderId}
              type="range"
              min={activeHist.lo}
              max={activeHist.hi}
              step={(activeHist.hi - activeHist.lo) / 300}
              value={threshold}
              onChange={(e) => setThreshold(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--cd-warn)', cursor: 'pointer' }}
            />
          </div>

          {/* Live KPI Strip */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))',
              gap: 10,
              marginTop: 14,
            }}
          >
            <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-fg3)' }}>
                {t(copy.kpiAurocLabel)}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: 'var(--cd-accent)' }}>
                <bdi dir="ltr">{num(`${(regime === 'base' ? LAMBDA0_SEED42_META.auroc : activeMeta.auroc).toFixed(2)}%`)}</bdi>
              </div>
              <div style={{ fontSize: 11, color: 'var(--cd-fg3)' }}>
                {regime === 'base' ? (
                  <>
                    {t(copy.kpiThreeSeed)} (<bdi dir="ltr">λ = 0</bdi>): <bdi dir="ltr">{bareClaim('thesis.baseline', lang)}</bdi>
                  </>
                ) : datasetKey === 'within_cifar' ? (
                  <>
                    {t(copy.kpiThreeSeed)} (<bdi dir="ltr">λ = {num('0.02')}</bdi>): <bdi dir="ltr">{bareClaim('thesis.mean', lang)}</bdi>
                  </>
                ) : (
                  <bdi dir="ltr">AUPRC: {num(`${activeMeta.auprc.toFixed(2)}%`)}</bdi>
                )}
              </div>
            </div>

            <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-fg3)' }}>
                {t(copy.kpiTprLabel)}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: 'var(--cd-success)' }}>
                <bdi dir="ltr">{num(`${liveDiagnostics.tpr.toFixed(1)}%`)}</bdi>
              </div>
              <div style={{ fontSize: 11, color: 'var(--cd-fg3)' }}>
                <bdi dir="ltr">
                  TP: {liveDiagnostics.tpCount.toLocaleString(numberLocale)} / {liveDiagnostics.nOod.toLocaleString(numberLocale)} OOD
                </bdi>
              </div>
            </div>

            <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-fg3)' }}>
                {t(copy.kpiFprLabel)}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: liveDiagnostics.fpr <= 15 ? 'var(--cd-accent)' : 'var(--cd-danger)' }}>
                <bdi dir="ltr">{num(`${liveDiagnostics.fpr.toFixed(1)}%`)}</bdi>
              </div>
              <div style={{ fontSize: 11, color: 'var(--cd-fg3)' }}>
                <bdi dir="ltr">
                  FP: {liveDiagnostics.fpCount.toLocaleString(numberLocale)} / {liveDiagnostics.nId.toLocaleString(numberLocale)}
                </bdi>{' '}
                {t(copy.kpiAirplanes)}
              </div>
            </div>

            <div style={{ padding: '10px 12px', borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-fg3)' }}>
                {t(copy.kpiYoudenLabel)}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 18, fontWeight: 700, color: 'var(--cd-fg)' }}>
                <bdi dir="ltr">{num(`${liveDiagnostics.youdenJ.toFixed(1)}%`)}</bdi>
              </div>
              <div style={{ fontSize: 11, color: 'var(--cd-fg3)' }}>
                {t(copy.kpiBalAcc)}: <bdi dir="ltr">{num(`${liveDiagnostics.balAcc.toFixed(1)}%`)}</bdi>
              </div>
            </div>
          </div>
        </div>

        {/* Side-by-Side Empirical Histogram SVG & ROC Curve SVG */}
        {/* Each card spans three subgrid rows (title, plot, footer), so the plots and footers of both
            cards start at the same height even when one title wraps to more lines than the other. */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: 16 }}>
          {/* 48-Bin Empirical Histogram */}
          <div style={CHART_CARD_STYLE}>
            <div style={CHART_TITLE_STYLE}>
              {t(copy.histTitle)}
            </div>
            <div dir="ltr">
              <svg viewBox="0 0 520 230" style={{ width: '100%', height: 'auto', overflow: 'visible' }} role="img" aria-label={t(copy.histAriaLabel)}>
                {/* Axes */}
                <line x1="40" y1="195" x2="500" y2="195" stroke="var(--cd-border)" strokeWidth="1" />
                <line x1="40" y1="20" x2="40" y2="195" stroke="var(--cd-border)" strokeWidth="1" />

                {/* Histogram Bars */}
                {activeHist.id_pct.map((idVal, idx) => {
                  const oodVal = activeHist.ood_pct[idx] ?? 0
                  const barW = 460 / activeHist.bins
                  const x = 40 + idx * barW
                  const idH = (idVal / maxHistDensity) * 165
                  const oodH = (oodVal / maxHistDensity) * 165
                  return (
                    <g key={idx}>
                      <rect
                        x={x}
                        y={195 - idH}
                        width={Math.max(1.5, barW - 1)}
                        height={idH}
                        fill="var(--cd-accent)"
                        fillOpacity="0.52"
                      />
                      <rect
                        x={x}
                        y={195 - oodH}
                        width={Math.max(1.5, barW - 1)}
                        height={oodH}
                        fill="var(--cd-danger)"
                        fillOpacity="0.48"
                      />
                    </g>
                  )
                })}

                {/* Threshold vertical line */}
                {(() => {
                  const ratio = Math.min(1, Math.max(0, (threshold - activeHist.lo) / (activeHist.hi - activeHist.lo)))
                  const tx = 40 + ratio * 460
                  return (
                    <g>
                      <line x1={tx} y1="16" x2={tx} y2="195" stroke="var(--cd-warn)" strokeWidth="2.5" strokeDasharray="5 4" />
                      <rect x={Math.min(415, Math.max(42, tx - 44))} y="12" width="88" height="18" rx="4" fill="var(--cd-warn)" />
                      <text x={Math.min(459, Math.max(86, tx))} y="24" textAnchor="middle" fill="var(--cd-bg)" fontSize="9.5" fontWeight="700" fontFamily="monospace">
                        τ = {num(threshold.toFixed(4))}
                      </text>
                    </g>
                  )
                })()}

                {/* X-axis labels */}
                <text x="40" y="212" fill="var(--cd-fg3)" fontSize="10" fontFamily="monospace">
                  {num(activeHist.lo.toFixed(4))}
                </text>
                <text x="270" y="212" textAnchor="middle" fill="var(--cd-fg2)" fontSize="10" fontFamily="monospace">
                  s_OOD(x) = ê₀(x) − ê₁(x)
                </text>
                <text x="500" y="212" textAnchor="end" fill="var(--cd-fg3)" fontSize="10" fontFamily="monospace">
                  +{num(activeHist.hi.toFixed(4))}
                </text>
              </svg>
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--cd-fg2)' }}>
              <span>
                <strong style={{ color: 'var(--cd-accent)' }}>■</strong> {t(copy.histLegendId)}{' '}
                <bdi dir="ltr">(N={activeHist.n_id.toLocaleString(numberLocale)})</bdi>
              </span>
              <span>
                <strong style={{ color: 'var(--cd-danger)' }}>■</strong> {t(copy.histLegendOod)}{' '}
                <bdi dir="ltr">(N={activeHist.n_ood.toLocaleString(numberLocale)})</bdi>
              </span>
              <span>
                <strong style={{ color: 'var(--cd-warn)' }}>┆</strong> {t(copy.histLegendTau)}
              </span>
            </div>
          </div>

          {/* Empirical ROC Curve */}
          <div style={CHART_CARD_STYLE}>
            <div style={CHART_TITLE_STYLE}>
              {t(copy.rocTitle)}
            </div>
            <div dir="ltr">
              <svg viewBox="0 0 520 230" style={{ width: '100%', height: 'auto', overflow: 'visible' }} role="img" aria-label={t(copy.rocAriaLabel)}>
                {/* Same frame and plot box as the histogram (x 40-500, y 20-195), so both charts render at one size */}
                <line x1="40" y1="195" x2="500" y2="195" stroke="var(--cd-border)" strokeWidth="1" />
                <line x1="40" y1="20" x2="40" y2="195" stroke="var(--cd-border)" strokeWidth="1" />
                {/* Diagonal chance line */}
                <line x1="40" y1="195" x2="500" y2="20" stroke="var(--cd-border)" strokeWidth="1" strokeDasharray="4 4" />

                {/* Empirical ROC Polyline */}
                <polyline
                  fill="none"
                  stroke="var(--cd-accent)"
                  strokeWidth="2.5"
                  points={activeHist.roc
                    .map(([fpr, tpr]) => `${(40 + fpr * 460).toFixed(1)},${(195 - tpr * 175).toFixed(1)}`)
                    .join(' ')}
                />

                {/* Active operating point */}
                {(() => {
                  const cx = 40 + (liveDiagnostics.fpr / 100) * 460
                  const cy = 195 - (liveDiagnostics.tpr / 100) * 175
                  return (
                    <g>
                      <line x1={cx} y1={cy} x2={cx} y2="195" stroke="var(--cd-warn)" strokeWidth="1" strokeDasharray="3 3" />
                      <line x1="40" y1={cy} x2={cx} y2={cy} stroke="var(--cd-warn)" strokeWidth="1" strokeDasharray="3 3" />
                      <circle cx={cx} cy={cy} r="5.5" fill="var(--cd-warn)" stroke="var(--cd-bg)" strokeWidth="1.5" />
                    </g>
                  )
                })()}

                {/* X-axis labels, laid out like the histogram's */}
                <text x="40" y="212" fill="var(--cd-fg3)" fontSize="10" fontFamily="monospace">
                  0
                </text>
                <text x="270" y="212" textAnchor="middle" fill="var(--cd-fg2)" fontSize="10" fontFamily="monospace">
                  {t(copy.rocXAxis)}
                </text>
                <text x="500" y="212" textAnchor="end" fill="var(--cd-fg3)" fontSize="10" fontFamily="monospace">
                  1
                </text>
                <text x="16" y="107.5" textAnchor="middle" fill="var(--cd-fg2)" fontSize="10" fontFamily="monospace" transform="rotate(-90 16 107.5)">
                  {t(copy.rocYAxis)}
                </text>
              </svg>
            </div>
            <div style={{ fontSize: 11, fontFamily: 'var(--font-mono)', color: 'var(--cd-fg2)' }}>
              {t(copy.operatingPointLabel)}:{' '}
              <bdi dir="ltr">
                <strong>FPR = {num(`${liveDiagnostics.fpr.toFixed(1)}%`)}</strong>, <strong>TPR = {num(`${liveDiagnostics.tpr.toFixed(1)}%`)}</strong>
              </bdi>{' '}
              ({t(copy.benchmarkFprLabel)} ={' '}
              <bdi dir="ltr">{num(`${(regime === 'base' ? LAMBDA0_SEED42_META.fpr95 : activeMeta.fpr95).toFixed(1)}%`)}</bdi>)
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          TAB 2: PER-TIMESTEP ERROR (Fig. 6.7) & CONTRASTIVE SCORING (Table 6.5)
         ===================================================================== */}
      <div
        role="tabpanel"
        id={`${baseId}-panel-timesteps`}
        aria-labelledby={`${baseId}-tab-timesteps`}
        tabIndex={0}
        hidden={activeTab !== 'timesteps'}
        style={activeTab === 'timesteps' ? { display: 'flex', flexDirection: 'column', gap: 20 } : undefined}
      >
        <div style={{ padding: 16, borderRadius: 12, border: '1px solid var(--cd-border)', background: 'var(--cd-bg)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 10 }}>
            <label htmlFor={timestepSliderId} style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600, color: 'var(--cd-fg)' }}>
              {t(copy.timestepHeading)}:{' '}
              <span style={{ color: 'var(--cd-accent)' }}>
                <bdi dir="ltr">t = {activeTimestep.t} / 1000</bdi> ({t(copy.timestepSignalLabel)}{' '}
                <bdi dir="ltr">ᾱ_t = {num(cosineAlphaBar(activeTimestep.t).toFixed(3))}</bdi>)
              </span>
            </label>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cd-fg3)' }}>
              {t(copy.cosineScheduleLabel)}
            </span>
          </div>

          <div dir="ltr">
            <input
              id={timestepSliderId}
              type="range"
              min={0}
              max={PER_TIMESTEP_ERRORS.length - 1}
              step={1}
              value={timestepIdx}
              onChange={(e) => setTimestepIdx(parseInt(e.target.value, 10))}
              style={{ width: '100%', accentColor: 'var(--cd-accent)', cursor: 'pointer', marginBottom: 14 }}
            />
          </div>

          {/* Per-Timestep SVG Curve (Thesis Figure 6.7) */}
          <div dir="ltr">
            <svg viewBox="0 0 600 200" style={{ width: '100%', height: 'auto', overflow: 'visible' }} role="img" aria-label={t(copy.timestepAriaLabel)}>
              <line x1="45" y1="190" x2="575" y2="190" stroke="var(--cd-border)" strokeWidth="1" />
              <line x1="45" y1="15" x2="45" y2="190" stroke="var(--cd-border)" strokeWidth="1" />

              {/* OOD c=0 curve (red) */}
              <polyline
                fill="none"
                stroke="var(--cd-danger)"
                strokeWidth="2.2"
                points={PER_TIMESTEP_ERRORS.map((pt, i) => {
                  const x = 45 + (i / (PER_TIMESTEP_ERRORS.length - 1)) * 530
                  const y = 190 - (pt.oodC0Mean / 0.25) * 170
                  return `${x.toFixed(1)},${y.toFixed(1)}`
                }).join(' ')}
              />
              {/* OOD c=1 curve (warn dashed) */}
              <polyline
                fill="none"
                stroke="var(--cd-warn)"
                strokeWidth="1.8"
                strokeDasharray="4 3"
                points={PER_TIMESTEP_ERRORS.map((pt, i) => {
                  const x = 45 + (i / (PER_TIMESTEP_ERRORS.length - 1)) * 530
                  const y = 190 - (pt.oodC1Mean / 0.25) * 170
                  return `${x.toFixed(1)},${y.toFixed(1)}`
                }).join(' ')}
              />
              {/* ID c=0 curve (accent) */}
              <polyline
                fill="none"
                stroke="var(--cd-accent)"
                strokeWidth="2.2"
                points={PER_TIMESTEP_ERRORS.map((pt, i) => {
                  const x = 45 + (i / (PER_TIMESTEP_ERRORS.length - 1)) * 530
                  const y = 190 - (pt.idC0Mean / 0.25) * 170
                  return `${x.toFixed(1)},${y.toFixed(1)}`
                }).join(' ')}
              />
              {/* ID c=1 curve (success dashed) */}
              <polyline
                fill="none"
                stroke="var(--cd-success)"
                strokeWidth="1.8"
                strokeDasharray="4 3"
                points={PER_TIMESTEP_ERRORS.map((pt, i) => {
                  const x = 45 + (i / (PER_TIMESTEP_ERRORS.length - 1)) * 530
                  const y = 190 - (pt.idC1Mean / 0.25) * 170
                  return `${x.toFixed(1)},${y.toFixed(1)}`
                }).join(' ')}
              />

              {/* Active timestep marker */}
              {(() => {
                const cx = 45 + (timestepIdx / (PER_TIMESTEP_ERRORS.length - 1)) * 530
                return <line x1={cx} y1="15" x2={cx} y2="190" stroke="var(--cd-accent)" strokeWidth="2" strokeDasharray="4 3" />
              })()}
            </svg>
            {/* HTML, not SVG text: it keeps its size on a phone and wraps instead of overlapping. */}
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, paddingInlineStart: '7.5%', paddingInlineEnd: '4%', fontFamily: 'var(--font-mono)', fontSize: 11, lineHeight: 1.4, color: 'var(--cd-fg3)' }}>
              {([[copy.timestepAxisLow, 'start'], [copy.timestepAxisMid, 'center'], [copy.timestepAxisHigh, 'end']] as const).map(([label, align]) => (
                <span key={align} dir="auto" style={{ flex: '1 1 0', minWidth: 0, textAlign: align === 'start' ? 'left' : align === 'end' ? 'right' : 'center' }}>{t(label)}</span>
              ))}
            </div>
          </div>
          <p style={{ fontSize: 12, lineHeight: 1.55, color: 'var(--cd-fg2)', margin: '10px 0 0 0' }}>{t(copy.timestepPeakNote)}</p>

          {/* Live Timestep Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: 10, marginTop: 12 }}>
            <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-accent)' }}>
                {t(copy.idMseLabel)} <bdi dir="ltr">@ t={activeTimestep.t}</bdi>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--cd-fg)', marginTop: 4 }}>
                <bdi dir="ltr">c=0: <strong>{num(activeTimestep.idC0Mean.toFixed(4))}</strong> · c=1: <strong>{num(activeTimestep.idC1Mean.toFixed(4))}</strong></bdi>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cd-success)', marginTop: 2 }}>
                {t(copy.meanErrorDifference)}: <bdi dir="ltr">ê₀ − ê₁ = {(() => {
                  const diff = activeTimestep.idC0Mean - activeTimestep.idC1Mean
                  return num(`${diff >= 0 ? '+' : ''}${diff.toFixed(5)}`)
                })()}</bdi>
              </div>
            </div>

            <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-danger)' }}>
                {t(copy.oodMseLabel)} <bdi dir="ltr">@ t={activeTimestep.t}</bdi>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--cd-fg)', marginTop: 4 }}>
                <bdi dir="ltr">c=0: <strong>{num(activeTimestep.oodC0Mean.toFixed(4))}</strong> · c=1: <strong>{num(activeTimestep.oodC1Mean.toFixed(4))}</strong></bdi>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cd-warn)', marginTop: 2 }}>
                {t(copy.meanErrorDifference)}: <bdi dir="ltr">ê₀ − ê₁ = {(() => {
                  const diff = activeTimestep.oodC0Mean - activeTimestep.oodC1Mean
                  return num(`${diff >= 0 ? '+' : ''}${diff.toFixed(5)}`)
                })()}</bdi>
              </div>
            </div>

            <div style={{ padding: 10, borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-fg3)' }}>
                {t(copy.manifoldMismatchLabel)}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 16, fontWeight: 700, color: 'var(--cd-accent)', marginTop: 4 }}>
                <bdi dir="ltr">+{num((activeTimestep.oodC0Mean - activeTimestep.idC0Mean).toFixed(4))} MSE</bdi>
              </div>
              <div style={{ fontSize: 11, color: 'var(--cd-fg3)' }}>
                {t(copy.uniformSummaryNote)}
              </div>
            </div>
          </div>
        </div>

        {/* Contrastive Scoring Comparison (Table 6.5 & D.3) + Timestep Strategy (Table 6.4) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: 16 }}>
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid var(--cd-border)', background: 'var(--cd-bg)', minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--cd-fg)', marginBottom: 10 }}>
              {t(copy.scoringHeading)}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
              {(
                [
                  { key: 'difference', label: copy.scoreDiffLabel },
                  { key: 'ratio', label: copy.scoreRatioLabel },
                  { key: 'id_error', label: copy.scoreIdOnlyLabel },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setScoringKey(item.key)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: scoringKey === item.key ? '1px solid var(--cd-accent)' : '1px solid var(--cd-border)',
                    background: scoringKey === item.key ? 'var(--cd-accent-dim)' : 'transparent',
                    color: 'var(--cd-fg)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  {t(item.label)}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 155px), 1fr))', gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)', minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-fg3)' }}>
                  {t(copy.withinCifarAurocLabel)}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: activeScoring.cifarAuroc > 90 ? 'var(--cd-success)' : 'var(--cd-warn)' }}>
                  <bdi dir="ltr">{num(`${activeScoring.cifarAuroc.toFixed(2)}%`)}</bdi>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cd-fg3)' }}>
                  <bdi dir="ltr">FPR95: {num(`${activeScoring.cifarFpr95.toFixed(1)}%`)}</bdi>
                </div>
              </div>
              <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)', minWidth: 0 }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5, color: 'var(--cd-fg3)' }}>
                  {t(copy.externalSvhnAurocLabel)}
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 700, color: activeScoring.svhnAuroc > 90 ? 'var(--cd-success)' : 'var(--cd-danger)' }}>
                  <bdi dir="ltr">{num(`${activeScoring.svhnAuroc.toFixed(2)}%`)}</bdi>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--cd-fg3)' }}>
                  <bdi dir="ltr">FPR95: {num(`${activeScoring.svhnFpr95.toFixed(1)}%`)}</bdi>
                </div>
              </div>
            </div>
            <p style={{ fontSize: 12, color: 'var(--cd-fg2)', margin: '10px 0 0 0', lineHeight: 1.55 }}>
              {t(scoringKey === 'id_error' ? copy.collapseAlertText : copy.contrastiveNoteText)}
            </p>
          </div>

          {/* Table 6.4 Timestep Sampling Strategies */}
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid var(--cd-border)', background: 'var(--cd-bg)', minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--cd-fg)', marginBottom: 10 }}>
              {t(copy.samplingHeading)}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {TIMESTEP_STRATEGIES.map((strat) => (
                <div
                  key={strat.key}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    border: '1px solid var(--cd-border)',
                    background: 'var(--cd-surface)',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 8,
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11.5,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ color: 'var(--cd-fg)' }}>{t(STRATEGY_LABELS[strat.key].name)}</strong>
                    <div style={{ fontSize: 10.5, color: 'var(--cd-fg3)' }}>{t(STRATEGY_LABELS[strat.key].dist)}</div>
                  </div>
                  <div style={{ textAlign: 'end' }}>
                    <div style={{ color: 'var(--cd-accent)', fontWeight: 700 }}>
                      <bdi dir="ltr">CIFAR: {formatLocaleNumber(`${strat.cifarAuroc.toFixed(2)}%`, lang)}</bdi>
                    </div>
                    <div style={{ color: 'var(--cd-fg2)', fontSize: 11 }}>
                      <bdi dir="ltr">SVHN: {formatLocaleNumber(`${strat.svhnAuroc.toFixed(2)}%`, lang)}</bdi>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          TAB 3: SEPARATION LOSS (λ), MONTE CARLO (K) & INKJET QC (Tables 6.3, 6.6–6.9)
         ===================================================================== */}
      <div
        role="tabpanel"
        id={`${baseId}-panel-ablations`}
        aria-labelledby={`${baseId}-tab-ablations`}
        tabIndex={0}
        hidden={activeTab !== 'ablations'}
        style={activeTab === 'ablations' ? { display: 'flex', flexDirection: 'column', gap: 20 } : undefined}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 16 }}>
          {/* Separation Loss Lambda Sweep (Table 6.6) */}
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid var(--cd-border)', background: 'var(--cd-bg)', minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--cd-fg)', marginBottom: 10 }}>
              {t(copy.lambdaSweepHeading)}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {CIFAR_LAMBDA_SWEEP.map((row, idx) => (
                <button
                  key={row.lambda}
                  type="button"
                  onClick={() => setSelectedLambdaIdx(idx)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: selectedLambdaIdx === idx ? '1px solid var(--cd-accent)' : '1px solid var(--cd-border)',
                    background: selectedLambdaIdx === idx ? 'var(--cd-accent-dim)' : 'var(--cd-surface)',
                    color: 'var(--cd-fg)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11.5,
                    fontWeight: row.isOptimal ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  <bdi dir="ltr">λ={num(row.lambda)}{row.isOptimal ? ' ★' : ''}</bdi>
                </button>
              ))}
            </div>

            <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                <span>{t(copy.withinCifarAurocLabel)}:</span>
                <strong style={{ color: 'var(--cd-success)' }}>
                  <bdi dir="ltr">
                    {num(`${activeLambda.withinCifarMean.toFixed(2)}%`)}
                    {activeLambda.withinCifarStd !== null ? num(` ± ${activeLambda.withinCifarStd.toFixed(2)}%`) : ''}
                  </bdi>
                  {activeLambda.withinCifarStd === null ? ` ${t(copy.seed42Paren)}` : ` (${t(QUALIFIERS.threeSeeds.text)})`}
                </strong>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5, marginTop: 6, color: 'var(--cd-fg2)' }}>
                <span>{t(copy.seedRunsLabel)}</span>
                <span><bdi dir="ltr">{num(activeLambda.seeds.map((s) => `${s.toFixed(2)}%`).join(' · '))}</bdi></span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5, marginTop: 6, color: 'var(--cd-fg2)' }}>
                <span>{t(copy.bestEpochLabel)}</span>
                <span>{t(copy.epochPrefix)} <bdi dir="ltr">{activeLambda.bestEpochSeed42}</bdi></span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5, marginTop: 6, color: 'var(--cd-fg2)' }}>
                <span>{t(copy.svhnExternalLabel)}</span>
                <span>
                  <bdi dir="ltr">{num(`${activeLambda.svhnAuroc.toFixed(1)}%`)}</bdi>
                  {activeLambda.svhnArtefact ? ` ${t(copy.artefactNote)}` : ''}
                </span>
              </div>
            </div>
            <p style={{ margin: '10px 0 0', fontSize: 11.5, lineHeight: 1.5, color: 'var(--cd-fg3)' }}>
              {t(copy.lambdaSweepNote)}
            </p>
          </div>

          {/* Monte Carlo Trials K Sweep (Table 6.3 & D.2) */}
          <div style={{ padding: 16, borderRadius: 12, border: '1px solid var(--cd-border)', background: 'var(--cd-bg)', minWidth: 0 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--cd-fg)', marginBottom: 10 }}>
              {t(copy.kSweepHeading)}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              {K_ABLATION_TABLE.map((row, idx) => (
                <button
                  key={row.k}
                  type="button"
                  onClick={() => setSelectedKIdx(idx)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: selectedKIdx === idx ? '1px solid var(--cd-accent)' : '1px solid var(--cd-border)',
                    background: selectedKIdx === idx ? 'var(--cd-accent-dim)' : 'var(--cd-surface)',
                    color: 'var(--cd-fg)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11.5,
                    fontWeight: row.recommended ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  <bdi dir="ltr">K={row.k}{row.recommended ? ' ★' : ''}</bdi>
                </button>
              ))}
            </div>

            <div style={{ padding: 12, borderRadius: 8, border: '1px solid var(--cd-border)', background: 'var(--cd-surface)' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                <span>{t(copy.kWithinCifarLabel)}</span>
                <strong style={{ color: 'var(--cd-accent)' }}><bdi dir="ltr">{num(`${activeK.auroc.toFixed(2)}%`)}</bdi></strong>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5, marginTop: 6, color: 'var(--cd-fg2)' }}>
                <span><bdi dir="ltr">FPR@95%TPR</bdi>{lang === 'fr' ? '\u00A0:' : ':'}</span>
                <span><bdi dir="ltr">{num(`${activeK.fpr95.toFixed(1)}%`)}</bdi></span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5, marginTop: 6, color: 'var(--cd-fg2)' }}>
                <span>{t(copy.rtxTimeLabel)}</span>
                <span>
                  <bdi dir="ltr">{num(activeK.timeSeconds10k.toFixed(1))} s</bdi> (<bdi dir="ltr">{num(activeK.msPerSample.toFixed(1))}</bdi> {t(copy.msPerImg)}{activeK.recommended ? ` · ${t(copy.kSpeedup)}` : ''})
                </span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5, marginTop: 6, color: 'var(--cd-fg2)' }}>
                <span>{t(copy.costVsResnetLabel)}</span>
                <span>{t(RESNET_MULTIPLE_COPY[activeK.k])}</span>
              </div>
              <p style={{ fontSize: 11, lineHeight: 1.5, color: 'var(--cd-fg3)', margin: '8px 0 0 0' }}>{t(copy.timingNote)}</p>
            </div>
          </div>
        </div>

        {/* Inkjet Print QC Per-Feature & Lambda Explorer (Tables 6.7, 6.8, 6.9) */}
        <div style={{ padding: 16, borderRadius: 12, border: '1px solid var(--cd-border)', background: 'var(--cd-bg)', minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11.5, fontWeight: 600, color: 'var(--cd-fg)' }}>
                {t(copy.inkjetHeading)}
              </div>
              <div style={{ fontSize: 12, color: 'var(--cd-fg2)', marginTop: 2 }}>
                {t(copy.inkjetSubheading)}
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(['0.0', '0.01', '0.02', '0.05'] as const).map((lKey) => (
                <button
                  key={lKey}
                  type="button"
                  onClick={() => setInkjetLambda(lKey)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    border: inkjetLambda === lKey ? '1px solid var(--cd-accent)' : '1px solid var(--cd-border)',
                    background: inkjetLambda === lKey ? 'var(--cd-accent-dim)' : 'var(--cd-surface)',
                    color: 'var(--cd-fg)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  {t(copy.inkjetLambdaPrefix)} <bdi dir="ltr">λ={num(lKey)}</bdi>
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginBottom: 12, fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--cd-fg2)' }}>
            <span>
              {t(copy.inkjetCvMeanLabel)}{' '}
              <strong style={{ color: 'var(--cd-accent)' }}>
                <bdi dir="ltr">{num(`${activeInkjetOverall.aurocMean.toFixed(4)} ± ${activeInkjetOverall.aurocStd.toFixed(4)}`)}</bdi>
              </strong>
            </span>
            <span>
              {t(copy.inkjetAccuracyLabel)}{' '}
              <strong>
                <bdi dir="ltr">{num(`${(activeInkjetOverall.accMean * 100).toFixed(2)}% ± ${(activeInkjetOverall.accStd * 100).toFixed(2)}%`)}</bdi>
              </strong>
            </span>
            <span>
              {t(copy.inkjetHolmLabel)}{' '}
              <strong>
                {activeInkjetOverall.holmPValue === null ? (
                  t(copy.inkjetBaseline)
                ) : (
                  <>
                    <bdi dir="ltr">p = {num(activeInkjetOverall.holmPValue.toFixed(3))}</bdi> {t(copy.inkjetNotSig)}
                  </>
                )}
              </strong>
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 8 }}>
            {INKJET_PER_FEATURE.map((feat) => {
              const stats = feat.byLambda[inkjetLambda]
              const pct = stats.mean * 100
              const featureLabel = INKJET_FEATURE_LABELS[feat.feature]
                ? t(INKJET_FEATURE_LABELS[feat.feature])
                : feat.feature
              return (
                <div
                  key={feat.feature}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 8,
                    border: '1px solid var(--cd-border)',
                    background: 'var(--cd-surface)',
                    minWidth: 0,
                  }}
                >
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: 11.5 }}>
                    <strong style={{ color: 'var(--cd-fg)' }}>{featureLabel}</strong>
                    <span style={{ color: pct >= 90 ? 'var(--cd-success)' : pct >= 80 ? 'var(--cd-accent)' : 'var(--cd-warn)', fontWeight: 700 }}>
                      <bdi dir="ltr">{num(`${stats.mean.toFixed(4)} ± ${stats.std.toFixed(4)}`)}</bdi>
                    </span>
                  </div>
                  <div style={{ height: 5, borderRadius: 3, background: 'var(--cd-bg)', marginTop: 6, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.max(0, Math.min(100, (stats.mean - 0.5) * 200))}%`,
                        height: '100%',
                        background: pct >= 90 ? 'var(--cd-success)' : pct >= 80 ? 'var(--cd-accent)' : 'var(--cd-warn)',
                      }}
                    />
                  </div>
                  <div style={{ fontSize: 10.5, color: 'var(--cd-fg3)', marginTop: 4, fontFamily: 'var(--font-mono)' }}>
                    <bdi dir="ltr">GOOD:BAD = {num(feat.goodBadRatio)}</bdi>
                    {feat.unreliableNote ? ` ${t(copy.inkjetBadPerFold)}` : ''}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
