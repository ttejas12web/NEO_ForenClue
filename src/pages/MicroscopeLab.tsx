import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import {
  CompoundLabRoom3D,
  LabCameraPreset,
  WallProjectSummary,
} from '@/components/laboratory/CompoundLabRoom3D';
import { MicroscopePartId } from '@/components/laboratory/Microscope3D';
import {
  Microscope,
  Settings2,
  Lightbulb,
  Move,
  Search,
  Info,
  X,
  BookOpen,
  CheckCircle2,
  FileText,
  Droplets,
  Ruler,
  Power,
  Sliders,
  Award,
  ChevronRight,
  ChevronLeft,
  FlaskConical,
  Cpu,
  Check,
  AlertTriangle,
  ArrowLeft,
  LayoutGrid,
  Maximize2,
  Volume2,
  VolumeX,
  Play,
  FolderOpen,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '@/lib/utils';
import { SEO } from '@/components/layout/SEO';
import diatomsImg from '@/assets/images/diatoms_microscope_slide_1787768186208.jpg';
import hairImg from '@/assets/images/human_hair_microscope_slide_1787768458808.jpg';
import plantEpidermisImg from '@/assets/images/plant_epidermis_microscope_1785090601160.jpg';
import syntheticFiberImg from '@/assets/images/synthetic_fiber_microscope_1785090621165.jpg';
import pollenGrainsImg from '@/assets/images/pollen_grains_microscope_1785090638783.jpg';
import bloodStainsImg from '@/assets/images/blood_stains_microscope_1785090877110.jpg';

interface SampleItem {
  id: string;
  name: string;
  category: string;
  recommendedMag: string;
  mountingMedium: string;
  refractiveIndex: string;
  specimenSizeMicrons: string;
  forensicNote: string;
  url: string;
}

const SAMPLES: SampleItem[] = [
  {
    id: 's4',
    name: 'Pollen Grains (Sporopollenin Exine Sculpturing)',
    category: 'Forensic Palynology',
    recommendedMag: '400x – 1000x (40x – 100x Oil Objective)',
    mountingMedium: 'Glycerin Jelly (Erdtman Acetolysis Prep)',
    refractiveIndex: 'n_medium = 1.470 | n_exine = 1.530',
    specimenSizeMicrons: '28.0 – 36.0 µm Equatorial Diameter',
    forensicNote:
      'Acid-resistant sporopollenin exine walls preserve taxon-specific apertures (tricolporate furrows/pores) and echinate/reticulate sculpturing. Links suspect footwear, vehicle air filters, and burial soil to localized biogeographical floral zones.',
    url: pollenGrainsImg,
  },
  {
    id: 's-hair',
    name: 'Human Hair Shaft (Cuticle, Cortex & Medulla)',
    category: 'Forensic Trichology',
    recommendedMag: '100x – 400x (10x – 40x Objective)',
    mountingMedium: 'Permount Synthetic Resin',
    refractiveIndex: 'n_medium = 1.525 | n_keratin = 1.548',
    specimenSizeMicrons: '65.0 – 85.0 µm Shaft Diameter (MI < 0.33)',
    forensicNote:
      'Microscopic examination evaluates flattened imbricate cuticle scales, cortical pigment granules, and the Medullary Index (MI = d_medulla / D_shaft < 0.33 for humans vs. > 0.50 for animals) alongside anagen/telogen root staging.',
    url: hairImg,
  },
  {
    id: 's-diatoms',
    name: 'Diatom Silica Frustules (Drowning Diagnosis)',
    category: 'Forensic Limnology',
    recommendedMag: '400x – 1000x (40x – 100x Oil Objective)',
    mountingMedium: 'Naphrax High-RI Diatom Mountant',
    refractiveIndex: 'n_medium = 1.730 | n_silica = 1.430',
    specimenSizeMicrons: '15.0 – 45.0 µm Valve Length',
    forensicNote:
      'Centric and pennate diatom frustules (Bacillariophyceae) recovered via nitric acid (HNO3) digestion of closed femur bone marrow confirm ante-mortem drowning over post-mortem submersion.',
    url: diatomsImg,
  },
  {
    id: 's1',
    name: 'Red Blood Cells (Human Erythrocytes)',
    category: 'Forensic Serology',
    recommendedMag: '400x – 1000x (40x – 100x Oil Objective)',
    mountingMedium: 'Wright-Giemsa Stained Dry/Oil Mount',
    refractiveIndex: 'n_oil = 1.515',
    specimenSizeMicrons: '7.2 – 7.8 µm Biconcave Disc Diameter',
    forensicNote:
      'Non-nucleated biconcave discs (~7.5 µm) differentiate mammalian erythrocytes from nucleated avian/reptilian red blood cells and confirm cellular integrity prior to serological typing.',
    url: 'https://images.unsplash.com/photo-1576086213369-97a306d36557?auto=format&fit=crop&q=80&w=800',
  },
  {
    id: 's2',
    name: 'Plant Epidermis & Stomatal Guard Cells',
    category: 'Forensic Botany',
    recommendedMag: '100x – 400x (10x – 40x Objective)',
    mountingMedium: 'Aqueous Glycerol (50% v/v)',
    refractiveIndex: 'n_medium = 1.398',
    specimenSizeMicrons: '22.0 – 38.0 µm Stomatal Complex',
    forensicNote:
      'Guard cell morphology, subsidiary cell arrangement, and stomatal index values identify endemic flora transferred onto suspect clothing or recovered from gastrointestinal contents.',
    url: plantEpidermisImg,
  },
  {
    id: 's3',
    name: 'Synthetic Polymer Fiber (Trilobal Cross-Section)',
    category: 'Trace Evidence',
    recommendedMag: '100x – 400x (10x – 40x Objective)',
    mountingMedium: 'Xylene-Free Mounting Medium',
    refractiveIndex: 'n_medium = 1.515 | n_polymer = 1.535–1.580',
    specimenSizeMicrons: '18.0 – 28.0 µm Filament Diameter',
    forensicNote:
      'Uniform extrusion profile, trilobal cross-sectional geometry, and TiO2 delustrant granule distribution establish primary or secondary textile transfer.',
    url: syntheticFiberImg,
  },
  {
    id: 's5',
    name: 'Dried Bloodstain Crust & Fibrin Meshwork',
    category: 'Forensic Serology',
    recommendedMag: '100x – 400x (10x – 40x Objective)',
    mountingMedium: 'Isotonic Saline / Direct Mount',
    refractiveIndex: 'n_medium = 1.334',
    specimenSizeMicrons: 'Fibrin Strands 0.5 – 2.0 µm',
    forensicNote:
      'Fibrin meshwork and desiccated cellular aggregate morphology evaluated for coagulation aging, environmental weathering, and DNA extraction suitability.',
    url: bloodStainsImg,
  },
];

interface ObjectiveSpec {
  mag: number;
  totalMag: number;
  name: string;
  colorCode: string;
  ringHex: string;
  na: number;
  workingDistanceMm: number;
  fovMm: number;
  dofMicrons: number;
  abbeLimitMicrons: number;
  graticuleScaleMicronsPerDiv: number;
  requiresOil: boolean;
}

const OBJECTIVE_SPECS: Record<number, ObjectiveSpec> = {
  4: {
    mag: 4,
    totalMag: 40,
    name: '4x Plan Achromat (Scanning)',
    colorCode: 'Red Band',
    ringHex: '#ef4444',
    na: 0.1,
    workingDistanceMm: 18.5,
    fovMm: 5.0,
    dofMicrons: 55.0,
    abbeLimitMicrons: 3.36,
    graticuleScaleMicronsPerDiv: 25.0,
    requiresOil: false,
  },
  10: {
    mag: 10,
    totalMag: 100,
    name: '10x Plan Achromat (Low Power)',
    colorCode: 'Yellow Band',
    ringHex: '#eab308',
    na: 0.25,
    workingDistanceMm: 10.6,
    fovMm: 2.0,
    dofMicrons: 8.8,
    abbeLimitMicrons: 1.34,
    graticuleScaleMicronsPerDiv: 10.0,
    requiresOil: false,
  },
  40: {
    mag: 40,
    totalMag: 400,
    name: '40x Plan Fluorite (High-Dry)',
    colorCode: 'Blue Band',
    ringHex: '#3b82f6',
    na: 0.65,
    workingDistanceMm: 0.6,
    fovMm: 0.5,
    dofMicrons: 1.28,
    abbeLimitMicrons: 0.52,
    graticuleScaleMicronsPerDiv: 2.5,
    requiresOil: false,
  },
  100: {
    mag: 100,
    totalMag: 1000,
    name: '100x Plan Apochromat (Oil)',
    colorCode: 'White/Black Band',
    ringHex: '#f8fafc',
    na: 1.25,
    workingDistanceMm: 0.13,
    fovMm: 0.2,
    dofMicrons: 0.35,
    abbeLimitMicrons: 0.27,
    graticuleScaleMicronsPerDiv: 1.0,
    requiresOil: true,
  },
};

const OBJECTIVES = [4, 10, 40, 100];

// ==================== PHASE 1: 8 COMPOUND MICROSCOPE PARTS FAMILIARIZATION CATALOG ====================
interface MicroscopePartSpec {
  id: MicroscopePartId;
  partNumber: number;
  code: string;
  name: string;
  shortName: string;
  category: string;
  positionOnInstrument: string;
  animationDescription: string;
  descriptionBullets: string[];
  physicsFormula: string;
  voiceScript: string;
  cameraPreset: LabCameraPreset;
}

const MICROSCOPE_PARTS: MicroscopePartSpec[] = [
  {
    id: 'ocular-head',
    partNumber: 1,
    code: 'SUBSYSTEM 01 • OPT-OCU',
    name: 'Siedentopf Binocular Head & 10x Widefield Oculars',
    shortName: '10x Binocular Oculars',
    category: 'Secondary Magnification & Reticle Plane',
    positionOnInstrument: 'Upper inclined 30° viewing assembly atop the 160 mm optical tube',
    animationDescription: '360° Siedentopf interpupillary head rotation & diopter ring oscillation',
    descriptionBullets: [
      'Magnifies the primary real intermediate image by 10x (Total Mag = M_obj × 10x)',
      'Houses the calibrated Ocular Micrometer Graticule at the front focal diaphragm',
      '30° ergonomic inclination with 55–75 mm interpupillary adjustment',
    ],
    physicsFormula: 'M_total = M_objective × M_ocular (10x)  |  Field Number FN = 20 mm',
    voiceScript:
      'कभी सोचा है? एक छोटा सा pollen grain या hair fiber किसी crime scene का पूरा सच कैसे बता देता है? सबसे ऊपर है Part 1: Siedentopf Binocular Head और 10x Widefield Oculars। ये eyepiece lens नीचे से बनने वाली primary image को दस गुना, यानी 10 times magnify करता है। और इसके अंदर लगा है एक calibrated Ocular Micrometer Graticule—यानी एक microscopic ruler, जिससे forensic experts हर trace evidence को sub-micron precision के साथ मापते हैं।',
    cameraPreset: 'part-ocular-head',
  },
  {
    id: 'revolving-nosepiece',
    partNumber: 2,
    code: 'SUBSYSTEM 02 • MEC-TUR',
    name: 'Quadruple Parfocal Revolving Nosepiece Turret',
    shortName: 'Revolving Nosepiece',
    category: 'Precision Parfocal Turret Mechanism',
    positionOnInstrument: 'Rotating knurled chrome ring directly beneath the upper arm',
    animationDescription: 'Precision ball-bearing indexed turret rotation across optical click-stops',
    descriptionBullets: [
      'Holds 4 DIN-standard objectives on a precision ball-bearing indexed turret',
      'Maintains optical axis concentricity (parcentricity) within ±15 µm across click-stops',
      'Knurled grip ring prevents finger oils from contacting objective lenses',
    ],
    physicsFormula: 'Parfocal Distance = 45.00 mm (DIN 58887)  |  Parcentric Tolerance ≤ 15 µm',
    voiceScript:
      'अब देखो Part 2: Quadruple Parfocal Revolving Nosepiece। ये एक precision ball-bearing turret है जिसमें चारों objective lenses लगे होते हैं। जब भी magnification बदलना हो, हमेशा इसकी knurled outer ring को घुमाओ—ताकि lens barrel पर कभी उंगलियों के निशान न लगें और आपका optical axis बिल्कुल lock रहे।',
    cameraPreset: 'part-revolving-nosepiece',
  },
  {
    id: 'objective-lenses',
    partNumber: 3,
    code: 'SUBSYSTEM 03 • OPT-OBJ',
    name: 'DIN Parfocal Objective Lenses (4x, 10x, 40x, 100x Oil)',
    shortName: '4x–100x Objectives',
    category: 'Primary Diffraction-Limited Imaging Optics',
    positionOnInstrument: 'Threaded into the 4 ports of the revolving nosepiece above the stage',
    animationDescription: 'Spring-loaded front lens mount & numerical aperture light cone collection',
    descriptionBullets: [
      '4x Red (NA 0.10) Scanning & 10x Yellow (NA 0.25) Low-Power dry objectives',
      '40x Blue (NA 0.65) High-Dry spring-loaded fluorite lens for optical sectioning',
      '100x White (NA 1.25) Oil-Immersion apochromat resolving down to 0.27 µm',
    ],
    physicsFormula: 'd_Abbe = (0.61 × λ) / NA  |  NA = n × sin(θ)',
    voiceScript:
      'ये है compound microscope का असली दिल—Part 3: DIN Parfocal Objective Lenses। यहाँ चार lenses हैं: 4x Red scanning lens, 10x Yellow low-power lens, 40x Blue high-dry lens, और 100x White Oil-Immersion objective। इन्हीं के Numerical Aperture से तय होती है Ernst Abbe diffraction limit—यानी वो सबसे बारीक detail जो कोर्ट में एक पक्का forensic सबूत बनती है।',
    cameraPreset: 'part-objective-lenses',
  },
  {
    id: 'mechanical-stage',
    partNumber: 4,
    code: 'SUBSYSTEM 04 • MEC-STG',
    name: 'Coaxial X-Y Mechanical Stage & Vernier Translation Drive',
    shortName: 'X-Y Mechanical Stage',
    category: 'Coaxial Rack-and-Pinion Specimen Translation',
    positionOnInstrument: 'Central anodized black platform with right-hand drop coaxial knobs',
    animationDescription: 'Live X-Y rack-and-pinion carrier translation & vernier knob rotation',
    descriptionBullets: [
      'Hard-coated anodized platform with spring-loaded L-arm specimen slide clip',
      'Right-hand drop coaxial knobs translate the slide smoothly along X and Y axes',
      '0.1 mm Vernier scale coordinates allow forensic analysts to relocate exact trace particles',
    ],
    physicsFormula: 'X-Y Travel Range = 76 mm × 50 mm  |  Vernier Precision = 0.10 mm',
    voiceScript:
      'Part 4: Coaxial X-Y Mechanical Stage। Forensic experts सबसे पहले specimen slide को इस anodized platform के spring clip में lock करते हैं। दाईं तरफ लगे coaxial vernier knobs को घुमाकर आप slide को X और Y coordinates पर millimeter के दसवें हिस्से की सटीकता से move कर सकते हैं, ताकि pollen cluster ठीक light path के center में आ जाए।',
    cameraPreset: 'part-mechanical-stage',
  },
  {
    id: 'abbe-condenser',
    partNumber: 5,
    code: 'SUBSYSTEM 05 • OPT-CND',
    name: 'Substage Abbe Condenser (NA 1.25) & Aperture Iris Diaphragm',
    shortName: 'Abbe Condenser & Iris',
    category: 'Köhler Illumination Cone & Coherence Control',
    positionOnInstrument: 'Suspended directly beneath the mechanical stage aperture',
    animationDescription: 'Vertical rack elevation & brass aperture iris lever sweep',
    descriptionBullets: [
      'Two-lens Abbe condenser concentrates light from the base onto the specimen plane',
      'Vertical rack-and-pinion height control aligns the field diaphragm for Köhler illumination',
      'Brass aperture iris lever adjusts coherence factor (optimal at 70%–80% of objective NA)',
    ],
    physicsFormula: 'NA_effective = (NA_obj + NA_cond) / 2  |  Coherence s = NA_cond / NA_obj ≈ 0.75',
    voiceScript:
      'Stage के ठीक नीचे छुपा है Part 5: Substage Abbe Condenser और Aperture Iris Diaphragm। इसका काम है नीचे से आने वाली light को एक सटीक cone में focus करना। जब आप इसके brass iris lever को 75 percent पर set करते हैं, तो semi-transparent pollen grains और diatom frustules की हर बारीक दीवार एकदम साफ दिखाई देती है।',
    cameraPreset: 'part-abbe-condenser',
  },
  {
    id: 'kohler-illuminator',
    partNumber: 6,
    code: 'SUBSYSTEM 06 • OPT-ILL',
    name: 'Köhler Field Collector Lens & Rheostat Illuminator Base',
    shortName: 'Köhler Illuminator',
    category: 'Transmitted Brightfield Photonic Source',
    positionOnInstrument: 'Integrated into the heavy cast base directly below the condenser',
    animationDescription: 'Collector ring field diaphragm pulse & rheostat intensity modulation',
    descriptionBullets: [
      'High-CRI transmitted LED/Halogen emitter with aspheric collector lens and field ring',
      'Solid-state rheostat dial regulates photon flux from 0% to 100% without color shift',
      'Main rocker power switch with green operational status indicator on the left base',
    ],
    physicsFormula: 'Köhler Conjugate Planes: Field Iris ↔ Specimen Plane ↔ Intermediate Image',
    voiceScript:
      'Part 6: Köhler Field Collector Lens और Illuminator Base। हर साफ forensic image के पीछे होती है सटीक Köhler illumination। Base में लगा ये collector lens और rheostat dial बिना किसी glare के, 40x से लेकर 1000x magnification तक पूरे specimen पर एक बराबर रोशनी पहुँचाता है।',
    cameraPreset: 'part-kohler-illuminator',
  },
  {
    id: 'coaxial-focus',
    partNumber: 7,
    code: 'SUBSYSTEM 07 • MEC-FOC',
    name: 'Coaxial Coarse & Fine Micrometer Focus Drive (2 µm/div)',
    shortName: 'Coarse & Fine Focus',
    category: 'Precision Z-Axis Conjugate Focal Drive',
    positionOnInstrument: 'Bilateral dual-drum coaxial knobs on the lower C-arm',
    animationDescription: 'Coaxial outer coarse drum & inner fine micrometer drum counter-rotation',
    descriptionBullets: [
      'Large outer knurled Coarse Focus drum rapidly brings 4x and 10x objectives into focus',
      'Inner graduated Fine Micrometer drum translates the stage in 2.0 µm increments per division',
      'Enables non-destructive Z-axis optical sectioning through 3D pollen grains at 40x and 100x',
    ],
    physicsFormula: 'Depth of Field DoF = (λ × n) / NA²  (1.28 µm at 40x | 0.35 µm at 100x Oil)',
    voiceScript:
      'Part 7: Coaxial Coarse और Fine Micrometer Focus Knobs। बाहर वाला बड़ा drum है Coarse Focus, जो 4x और 10x पर stage को तेजी से focus plane पर लाता है। लेकिन ध्यान रखना—40x और 100x high power पर सिर्फ अंदर वाले Fine Micrometer drum का इस्तेमाल करना, जो 2 microns प्रति division की सटीकता से pollen grain के अलग-अलग optical slices दिखाता है।',
    cameraPreset: 'part-coaxial-focus',
  },
  {
    id: 'immersion-oil-slide',
    partNumber: 8,
    code: 'SUBSYSTEM 08 • OPT-OIL',
    name: 'Borosilicate Specimen Slide & Type-A Immersion Oil (n = 1.515)',
    shortName: 'Slide & Immersion Oil',
    category: 'Snell’s Law Refractive Index Bridging',
    positionOnInstrument: 'Mounted centered over the stage condenser lens under the objective tip',
    animationDescription: 'Golden refractive immersion oil meniscus bridging coverslip to 100x lens',
    descriptionBullets: [
      'Standard 75 × 25 mm borosilicate slide with No. 1.5 coverslip (0.17 mm thickness, n = 1.515)',
      'Type-A synthetic immersion oil (n_D = 1.515) eliminates the air gap (n = 1.000) at 1000x',
      'Prevents Total Internal Reflection above the 41.3° glass-to-air critical angle',
    ],
    physicsFormula: 'n_glass (1.515) × sin(θ_1) = n_oil (1.515) × sin(θ_2) → Eliminates TIR (θ_c = 41.3°)',
    voiceScript:
      'और आखिर में, Part 8: Borosilicate Specimen Slide और Type-A Immersion Oil। कभी सोचा है कि 1000x magnification पर बिना oil के image धुंधली क्यों हो जाती है? क्योंकि glass coverslip से हवा में निकलती हुई light किरणें 41.3 degrees के बाद Total Internal Reflection का शिकार हो जाती हैं। लेकिन जैसे ही आप 1.515 refractive index वाला Immersion Oil लगाते हैं, glass और 100x lens के बीच एक सीधा optical bridge बन जाता है—और हर छुपा हुआ forensic trace बिल्कुल साफ नज़र आता है!',
    cameraPreset: 'part-immersion-oil-slide',
  },
];

interface LabStateSnapshot {
  sampleId: string;
  powerOn: boolean;
  lightIntensity: number;
  objective: number;
  coarseFocus: number;
  fineFocus: number;
  condenserHeight: number;
  condenserIris: number;
  immersionOil: boolean;
  showGraticule: boolean;
  stageX: number;
  stageY: number;
}

interface ProjectStep {
  stepNumber: number;
  title: string;
  operationSummary: string;
  scientificProcedure: string;
  physicsAndEngineering: string;
  equationFormula: string;
  recommendedCamera: LabCameraPreset;
  targetCheck: (state: LabStateSnapshot) => boolean;
  requirementLabel: string;
  autoApply: Partial<LabStateSnapshot>;
  voiceGuidance: string;
}

interface LabProject {
  id: string;
  projectNumber: number;
  code: string;
  title: string;
  shortTitle: string;
  subtitle: string;
  discipline: string;
  sampleId: string;
  sampleLabel: string;
  keyFormula: string;
  highlightPoints: string[];
  accentHex: string;
  caseBrief: string;
  steps: ProjectStep[];
}

const LAB_PROJECTS: LabProject[] = [
  {
    id: 'project-1-pollen',
    projectNumber: 1,
    code: 'PROJECT 01 • SOP-PAL-103',
    title: 'Observation & Morphometric Analysis of Pollen Grains',
    shortTitle: 'Pollen Grain Analysis',
    subtitle: 'Complete Compound Microscope Operations, Optical Physics & Palynological Profiling',
    discipline: 'Forensic Palynology & Optical Physics',
    sampleId: 's4',
    sampleLabel: 'Acetolyzed Pollen Grains in Glycerin Jelly (n = 1.470)',
    keyFormula: 'Δn = 0.060  |  NA = 1.25 (Oil)  |  d_Abbe = 0.27 µm',
    highlightPoints: [
      'Erdtman Acetolysis slide mount & 4x stage alignment',
      'Köhler Abbe condenser height & 75% NA iris calibration',
      '100x Oil-Immersion (n=1.515) & 1.0 µm/div graticule log',
    ],
    accentHex: '#06b6d4',
    caseBrief:
      'Trace soil recovered from the wheel-well mudguard of a suspect vehicle in a woodland burial investigation contains acetolyzed pollen assemblages. Operate the compound brightfield microscope through full Köhler alignment, parfocal optical sectioning, and 100x oil-immersion refractive bridging to measure and classify the sporopollenin pollen grains.',
    steps: [
      {
        stepNumber: 1,
        title: 'Erdtman Acetolysis Slide Mounting & Illuminator Activation',
        operationSummary:
          'Switch Main Power ON, load the "Pollen Grains (Sporopollenin Exine Sculpturing)" slide, and set the Illuminator Rheostat to 65%–85%.',
        scientificProcedure:
          'In forensic palynology, soil samples undergo Erdtman’s acetolysis (9:1 acetic anhydride to concentrated H2SO4 at 90°C) to dissolve cellulose intine and cytoplasmic lipids, isolating the golden-brown sporopollenin exine wall. The residue is mounted in glycerin jelly (n = 1.470) under a No. 1.5 borosilicate coverslip (0.17 mm thickness).',
        physicsAndEngineering:
          'Visibility of semi-transparent biological phase objects under brightfield microscopy depends on the Refractive Index Differential (Δn = |n_specimen - n_medium|). Sporopollenin has n ≈ 1.530; mounting in glycerin jelly (n = 1.470) yields Δn = 0.060, producing optimal refraction and absorption contrast along exine spines and colpi without losing internal wall stratification.',
        equationFormula:
          'Δn = |n_exine (1.530) − n_glycerin (1.470)| = 0.060  |  I_transmitted ∝ V^3.4',
        recommendedCamera: 'microscope',
        requirementLabel: 'Power: ON • Slide: Pollen Grains • Illuminator: 65%–85%',
        targetCheck: (s) =>
          s.powerOn && s.sampleId === 's4' && s.lightIntensity >= 65 && s.lightIntensity <= 85,
        autoApply: {
          powerOn: true,
          sampleId: 's4',
          lightIntensity: 75,
        },
        voiceGuidance:
          'Practical Step 1: सबसे पहले microscope का Main Power ON करो, Erdtman acetolyzed Pollen Grains की slide को glycerin jelly में mount करो, और Illuminator Rheostat को 65 से 85 percent के बीच set करो ताकि sporopollenin exine का contrast बिल्कुल साफ उभर कर आए।',
      },
      {
        stepNumber: 2,
        title: '4x Scanning Objective Alignment & Coaxial Stage Centering',
        operationSummary:
          'Rotate the revolving nosepiece to the 4x Scanning Objective (Red band, 40x total mag) and center the pollen cluster on the optical axis (Stage X: 45–55%, Stage Y: 45–55%).',
        scientificProcedure:
          'Every forensic microscopic examination begins at the lowest power (4x objective × 10x ocular = 40x total magnification). Use the coaxial X-Y rack-and-pinion stage vernier knobs to translate the glass slide until the dense pollen grain cluster sits directly over the condenser aperture.',
        physicsAndEngineering:
          'At 4x (NA = 0.10), the microscope provides its widest lateral Field of View (FOV = 20 mm / 4 = 5.0 mm) and longest Working Distance (WD = 18.5 mm), preventing mechanical collision between the front lens and the 0.17 mm coverslip during initial scanning.',
        equationFormula: 'FOV = FN (20 mm) / M_obj (4) = 5.00 mm  |  WD = 18.5 mm',
        recommendedCamera: 'stage',
        requirementLabel: 'Objective: 4x (Red) • Stage X: 45–55% • Stage Y: 45–55%',
        targetCheck: (s) =>
          s.objective === 4 &&
          s.stageX >= 45 &&
          s.stageX <= 55 &&
          s.stageY >= 45 &&
          s.stageY <= 55,
        autoApply: {
          objective: 4,
          stageX: 50,
          stageY: 50,
        },
        voiceGuidance:
          'Practical Step 2: हर forensic जांच सबसे कम power से शुरू होती है। Revolving nosepiece को 4x Red scanning objective पर सेट करो, और X-Y mechanical stage को 50 percent पर center करो ताकि पूरा 5 millimeter का field of view आपके सामने हो।',
      },
      {
        stepNumber: 3,
        title: 'Primary Conjugate Focal Plane Acquisition (Coarse Focus)',
        operationSummary:
          'Rotate the Coarse Adjustment Rack-and-Pinion Knob to bring the stage to the conjugate object distance (Coarse Focus: 47–53).',
        scientificProcedure:
          'While observing the eyepiece at 40x total magnification, slowly turn the large outer Coarse Adjustment drum to elevate the mechanical stage until the circular outlines of the pollen grains snap into crisp focus.',
        physicsAndEngineering:
          'A compound microscope forms a two-stage optical image. When the specimen sits just outside the objective front focal point (d_o > f_o), the objective projects a real, inverted, magnified primary intermediate image at the fixed 160 mm DIN mechanical tube plane right inside the 10x eyepiece.',
        equationFormula:
          '1 / f_obj = (1 / d_object) + (1 / d_intermediate)  |  M_total = M_obj × M_ocular',
        recommendedCamera: 'microscope',
        requirementLabel: 'Objective: 4x • Coarse Focus: 47–53',
        targetCheck: (s) => s.objective === 4 && s.coarseFocus >= 47 && s.coarseFocus <= 53,
        autoApply: {
          objective: 4,
          coarseFocus: 50,
        },
        voiceGuidance:
          'Practical Step 3: अब बाहर वाले Coarse Focus drum को धीरे-धीरे घुमाकर 50 पर लाओ। जैसे ही slide objective के primary conjugate focal plane पर पहुँचेगी, eyepiece में pollen grains की sharp outline दिखाई देगी।',
      },
      {
        stepNumber: 4,
        title: 'Köhler Illumination & Substage Abbe Condenser Calibration',
        operationSummary:
          'Elevate the Substage Abbe Condenser Height to 80%–95% and adjust the Condenser Aperture Iris Diaphragm to 70%–85% of objective NA.',
        scientificProcedure:
          'Calibrate the substage optical train according to August Köhler’s 1893 protocol: raise the Abbe condenser (NA 1.25) close to the underside of the slide so the field diaphragm coincides with the specimen plane, then stop the condenser iris to ~75% open.',
        physicsAndEngineering:
          'Köhler illumination aligns interleaved Field and Aperture conjugate planes so light traverses the pollen grain as uniform, glare-free plane waves. Setting NA_cond ≈ 0.75 × NA_obj optimizes both resolution and edge contrast.',
        equationFormula:
          'NA_eff = (NA_obj + NA_cond) / 2  |  Optimal Coherence s = NA_cond / NA_obj ≈ 0.75',
        recommendedCamera: 'stage',
        requirementLabel: 'Condenser Height: 80%–95% • Aperture Iris: 70%–85%',
        targetCheck: (s) =>
          s.condenserHeight >= 80 &&
          s.condenserHeight <= 95 &&
          s.condenserIris >= 70 &&
          s.condenserIris <= 85,
        autoApply: {
          condenserHeight: 88,
          condenserIris: 78,
        },
        voiceGuidance:
          'Practical Step 4: अब बारी है August Köhler के सबसे अहम नियम की—Köhler Illumination। Substage Abbe Condenser की height को 80 percent से ऊपर ले जाओ और Aperture Iris Diaphragm को 78 percent पर सेट करो ताकि बिना किसी glare के अधिकतम resolution मिले।',
      },
      {
        stepNumber: 5,
        title: 'Parfocal 40x High-Dry Transition & Exine Optical Sectioning',
        operationSummary:
          'Rotate the nosepiece to the 40x High-Dry Objective (Blue band, 400x total mag, NA 0.65) and tune the Fine Micrometer Adjustment (48–52).',
        scientificProcedure:
          'Swing the 40x Plan Fluorite objective into position. Never touch Coarse Focus at high power; use only the coaxial Fine Micrometer drum (2 µm/div) to optically section from upper spine tips down to the equatorial exine wall.',
        physicsAndEngineering:
          'DIN 45 mm parfocal engineering holds focus within ±5 µm across turrets. Depth of Field collapses inversely with NA² to 1.28 µm at 40x—thinner than the 32 µm pollen grain—enabling non-destructive Z-axis optical sectioning of outer sexine and inner nexine.',
        equationFormula: 'DoF = (λ · n) / NA² ≈ 1.28 µm at 40x (NA = 0.65, λ = 550 nm)',
        recommendedCamera: 'stage',
        requirementLabel: 'Objective: 40x (Blue) • Coarse: 48–52 • Fine Focus: 48–52',
        targetCheck: (s) =>
          s.objective === 40 &&
          s.coarseFocus >= 48 &&
          s.coarseFocus <= 52 &&
          s.fineFocus >= 48 &&
          s.fineFocus <= 52,
        autoApply: {
          objective: 40,
          coarseFocus: 50,
          fineFocus: 50,
        },
        voiceGuidance:
          'Practical Step 5: अब parfocal turret को 40x Blue high-dry objective पर घुमाओ। 400x magnification पर Depth of Field सिर्फ 1.28 microns रह जाती है—इसलिए सिर्फ अंदर वाले Fine Micrometer drum से focus करो और pollen की equatorial exine wall का optical slice देखो।',
      },
      {
        stepNumber: 6,
        title: '100x Oil-Immersion & Snell’s Law Refractive Index Bridging',
        operationSummary:
          'Apply Immersion Oil (n = 1.515) — via button or clicking the amber oil bottle on the 3D bench — rotate to 100x Oil Objective (1000x total mag), and refine Fine Focus (49–51).',
        scientificProcedure:
          'Place one drop of Type-A synthetic immersion oil (n_D = 1.515) on the borosilicate coverslip, rotate the 100x Plan-Apochromat lens (WD = 0.13 mm) into the oil meniscus, and fine-focus within ±1 µm.',
        physicsAndEngineering:
          'By Snell’s Law, high-angle diffracted rays from sub-micron pollen spines exceed the glass-to-air critical angle (θ_c = 41.3°) and undergo Total Internal Reflection. Immersion oil (n = 1.515 = n_glass) bridges the gap into a homogeneous optical medium, capturing a 55.6° half-angle cone (NA = 1.25) for 0.27 µm Abbe resolution.',
        equationFormula:
          'NA = 1.515 × sin(55.6°) = 1.25  |  d_Abbe = (0.61 × 550 nm) / 1.25 = 0.268 µm',
        recommendedCamera: 'stage',
        requirementLabel: 'Objective: 100x (Oil) • Immersion Oil: ON (n=1.515) • Fine Focus: 49–51',
        targetCheck: (s) =>
          s.objective === 100 &&
          s.immersionOil &&
          s.coarseFocus >= 49 &&
          s.coarseFocus <= 51 &&
          s.fineFocus >= 49 &&
          s.fineFocus <= 51,
        autoApply: {
          objective: 100,
          immersionOil: true,
          coarseFocus: 50,
          fineFocus: 50,
        },
        voiceGuidance:
          'Practical Step 6: अब वो कदम जहाँ असली optical physics काम करती है! Coverslip पर 1.515 refractive index वाले Type-A Immersion Oil की एक बूँद लगाओ ताकि Snell’s Law के तहत Total Internal Reflection रुक जाए। फिर 100x Oil objective पर जाकर 1000x magnification और 0.27 micron resolution हासिल करो।',
      },
      {
        stepNumber: 7,
        title: 'Ocular Micrometer Graticule Calibration & Palynology Certification',
        operationSummary:
          'Activate the Ocular Micrometer Graticule (1.0 µm / division at 1000x) to measure equatorial diameter, aperture symmetry, and certify the Pollen Analysis Report.',
        scientificProcedure:
          'Superimpose the calibrated reticle scale onto the pollen grain at 1000x. Record D_e = 32 divisions × 1.0 µm/div = 32.0 µm, confirm tricolporate symmetry and 3.5 µm echinate spines, then certify the forensic worksheet below.',
        physicsAndEngineering:
          'Mounted at the primary intermediate image plane inside the 10x ocular, the etched 100 µm reticle scale divides inversely by objective power: 100 µm / 100x = 1.00 µm per ocular division.',
        equationFormula:
          'Graticule Scale (100x) = 100 µm / 100 = 1.00 µm/div  |  D_e = 32.0 µm',
        recommendedCamera: 'microscope',
        requirementLabel: 'Objective: 100x • Immersion Oil: ON • Ocular Graticule: ON',
        targetCheck: (s) => s.objective === 100 && s.immersionOil && s.showGraticule,
        autoApply: {
          objective: 100,
          immersionOil: true,
          showGraticule: true,
          coarseFocus: 50,
          fineFocus: 50,
        },
        voiceGuidance:
          'Practical Step 7: अब Ocular Micrometer Graticule को ON करो। 1000x पर इसकी हर एक division ठीक 1.0 micrometer के बराबर है। इस 32 micrometer के tricolporate pollen grain को मापो और अपनी Forensic Palynology Report को certify करो!',
      },
    ],
  },
  {
    id: 'project-2-hair',
    projectNumber: 2,
    code: 'PROJECT 02 • SOP-TRI-104',
    title: 'Forensic Trichology: Medullary Index & Cuticle Profiling',
    shortTitle: 'Hair Medullary Index',
    subtitle: 'Species Differentiation & Somatic Origin via Brightfield Micrometry',
    discipline: 'Forensic Trichology',
    sampleId: 's-hair',
    sampleLabel: 'Human Hair Shaft in Permount Resin (n = 1.525)',
    keyFormula: 'MI = d_medulla / D_shaft < 0.33 (Human)  |  R_Fresnel = 0.005%',
    highlightPoints: [
      'Refractive index matching (n_resin 1.525 ≈ n_keratin 1.548)',
      '10x low-power scanning & 40x mid-plane optical sectioning',
      '2.5 µm/div ocular graticule Medullary Index determination',
    ],
    accentHex: '#f59e0b',
    caseBrief:
      'A single hair shaft was recovered from the collar of a victim in a hit-and-run investigation. Operate the compound microscope at 400x with the calibrated ocular graticule (2.5 µm/div) to measure the medullary diameter (d_m) and total shaft diameter (D_s) and compute the Medullary Index (MI = d_m / D_s).',
    steps: [
      {
        stepNumber: 1,
        title: 'Permount Hair Slide Loading & 10x Low-Power Scanning',
        operationSummary:
          'Load the "Human Hair Shaft" slide, switch Power ON, select the 10x Objective (100x total mag), and focus sharply (Coarse Focus: 47–53).',
        scientificProcedure:
          'Mount the questioned hair in Permount resin (n = 1.525, closely matching α-keratin n = 1.548) so transmitted light penetrates the outer imbricate cuticle scales to reveal cortical pigment and central medulla.',
        physicsAndEngineering:
          'Refractive index matching minimizes Fresnel surface reflection (R = [(1.548 - 1.525)/(1.548 + 1.525)]² ≈ 0.005%), achieving 99.99% internal cortical transmission.',
        equationFormula: 'R_Fresnel = [(n_keratin − n_resin) / (n_keratin + n_resin)]² = 0.000056',
        recommendedCamera: 'microscope',
        requirementLabel: 'Slide: Human Hair • Objective: 10x • Coarse Focus: 47–53',
        targetCheck: (s) =>
          s.powerOn &&
          s.sampleId === 's-hair' &&
          s.objective === 10 &&
          s.coarseFocus >= 47 &&
          s.coarseFocus <= 53,
        autoApply: {
          powerOn: true,
          sampleId: 's-hair',
          lightIntensity: 75,
          objective: 10,
          coarseFocus: 50,
          fineFocus: 50,
        },
        voiceGuidance:
          'Project 2, Step 1: क्या crime scene पर मिला ये बाल किसी इंसान का है या किसी जानवर का? Permount resin में mount की गई Human Hair Shaft slide को load करो, 10x Yellow objective चुनो, और hair cortex को sharp focus में लाओ।',
      },
      {
        stepNumber: 2,
        title: '40x High-Dry Optical Sectioning & Ocular Graticule Medullary Index',
        operationSummary:
          'Switch to the 40x High-Dry Objective (400x total mag), enable the Ocular Graticule (2.5 µm/div), and fine-focus on the central medulla (Fine Focus: 48–52).',
        scientificProcedure:
          'At 400x magnification, align the eyepiece graticule perpendicular to the hair shaft axis. Measure medulla width (d_m ≈ 18 µm) and total shaft width (D_s ≈ 75 µm) to confirm MI = 0.24 (< 0.33 human threshold).',
        physicsAndEngineering:
          'At 40x (NA = 0.65, DoF = 1.28 µm), mid-plane optical sectioning captures the true diametral chord of the cylindrical hair without edge parallax.',
        equationFormula:
          'MI = d_medulla (18 µm) / D_shaft (75 µm) = 0.24  (Human < 0.33 | Animal > 0.50)',
        recommendedCamera: 'stage',
        requirementLabel: 'Slide: Human Hair • Objective: 40x • Graticule: ON • Fine Focus: 48–52',
        targetCheck: (s) =>
          s.sampleId === 's-hair' &&
          s.objective === 40 &&
          s.showGraticule &&
          s.fineFocus >= 48 &&
          s.fineFocus <= 52,
        autoApply: {
          sampleId: 's-hair',
          objective: 40,
          showGraticule: true,
          coarseFocus: 50,
          fineFocus: 50,
        },
        voiceGuidance:
          'Project 2, Step 2: अब 40x high-dry lens पर switch करो और Ocular Graticule को ON करो। यहाँ हर division 2.5 micrometers की है—जिससे साफ साबित होता है कि इसका Medullary Index 0.24 है, यानी 0.33 से कम, जो एक human hair की पक्की पहचान है।',
      },
    ],
  },
  {
    id: 'project-3-diatoms',
    projectNumber: 3,
    code: 'PROJECT 03 • SOP-LIM-105',
    title: 'Forensic Limnology: Diatom Frustule Drowning Diagnosis',
    shortTitle: 'Diatom Drowning Test',
    subtitle: '1000x Oil-Immersion Resolution of Acid-Digested Silica Valves',
    discipline: 'Forensic Pathology & Limnology',
    sampleId: 's-diatoms',
    sampleLabel: 'HNO3-Digested Silica Diatoms in Naphrax (n = 1.730)',
    keyFormula: 'Δn = 0.300 (Naphrax)  |  d_striae (0.35 µm) < d_40x (0.52 µm)',
    highlightPoints: [
      'High-RI Naphrax resin (n = 1.730) contrast on silica valves',
      'Köhler condenser height & 75% NA aperture iris balancing',
      '100x Oil-Immersion resolution of sub-micron striae puncta',
    ],
    accentHex: '#a855f7',
    caseBrief:
      'Femur bone marrow from a body recovered in a freshwater canal was digested in concentrated nitric acid (HNO3). Examine the mounted Naphrax slide under 1000x oil-immersion to resolve sub-micron striae and raphe slits on intact diatom silica frustules.',
    steps: [
      {
        stepNumber: 1,
        title: 'Naphrax High-RI Mount & Köhler Condenser Optimization',
        operationSummary:
          'Load the "Diatom Silica Frustules" slide, select 40x Objective, and calibrate Condenser Height (80–95%) and Iris (70–85%).',
        scientificProcedure:
          'Hydrated silica (SiO2·nH2O) diatom valves have a low refractive index (n = 1.430). Mounting in Naphrax resin (n = 1.730) creates high contrast (Δn = 0.300) so fine striae puncta stand out clearly.',
        physicsAndEngineering:
          'High Δn contrast combined with a 75% Köhler condenser aperture prevents high-angle glare from washing out delicate 0.35 µm valve perforations.',
        equationFormula: 'Δn = |n_Naphrax (1.730) − n_Silica (1.430)| = 0.300',
        recommendedCamera: 'stage',
        requirementLabel: 'Slide: Diatoms • Objective: 40x • Condenser ≥ 80% • Iris: 70–85%',
        targetCheck: (s) =>
          s.sampleId === 's-diatoms' &&
          s.objective === 40 &&
          s.condenserHeight >= 80 &&
          s.condenserIris >= 70 &&
          s.condenserIris <= 85,
        autoApply: {
          powerOn: true,
          sampleId: 's-diatoms',
          objective: 40,
          condenserHeight: 88,
          condenserIris: 75,
          coarseFocus: 50,
          fineFocus: 50,
        },
        voiceGuidance:
          'Project 3, Step 1: Forensic drowning cases में bone marrow के अंदर मिले silica diatoms सबसे बड़ा सबूत होते हैं। Naphrax diatom slide को mount करो, 40x magnification चुनो, और Köhler condenser को calibrate करो।',
      },
      {
        stepNumber: 2,
        title: '100x Oil-Immersion Striae Resolution & Micrometry',
        operationSummary:
          'Apply Immersion Oil (n = 1.515), switch to the 100x Objective (1000x total mag), and enable the Ocular Graticule (1.0 µm/div).',
        scientificProcedure:
          'Resolve the bilateral pennate raphe fissure and transverse striae density (14–18 striae per 10 µm) under 100x oil-immersion to match femur marrow diatoms against reference water.',
        physicsAndEngineering:
          'Diatom puncta are spaced 0.30–0.45 µm apart—below the 40x dry limit (d = 0.52 µm)—making 100x oil-immersion (d = 0.268 µm at NA 1.25) optically mandatory.',
        equationFormula: 'd_puncta (0.35 µm) < d_40x (0.52 µm) → Requires 100x Oil (d = 0.268 µm)',
        recommendedCamera: 'stage',
        requirementLabel: 'Slide: Diatoms • Objective: 100x • Immersion Oil: ON • Graticule: ON',
        targetCheck: (s) =>
          s.sampleId === 's-diatoms' && s.objective === 100 && s.immersionOil && s.showGraticule,
        autoApply: {
          sampleId: 's-diatoms',
          objective: 100,
          immersionOil: true,
          showGraticule: true,
          coarseFocus: 50,
          fineFocus: 50,
        },
        voiceGuidance:
          'Project 3, Step 2: क्योंकि diatom striae puncta के बीच की दूरी सिर्फ 0.35 microns है, इसलिए Immersion Oil लगाकर 100x objective और Ocular Graticule को activate करो—ताकि हर बारीक silica valve pattern साफ दिखाई दे।',
      },
    ],
  },
];

export default function MicroscopeLab() {
  // Core Microscope Optical & Mechanical State
  const [currentSample, setCurrentSample] = useState<SampleItem>(SAMPLES[0]);
  const [powerOn, setPowerOn] = useState(true);
  const [lightIntensity, setLightIntensity] = useState(75);
  const [objective, setObjective] = useState(4);
  const [coarseFocus, setCoarseFocus] = useState(50);
  const [fineFocus, setFineFocus] = useState(50);
  const [condenserHeight, setCondenserHeight] = useState(85);
  const [condenserIris, setCondenserIris] = useState(78);
  const [immersionOil, setImmersionOil] = useState(false);
  const [showGraticule, setShowGraticule] = useState(false);
  const [stageX, setStageX] = useState(50);
  const [stageY, setStageY] = useState(50);
  const [showMetadata, setShowMetadata] = useState(false);

  // 3D Room Camera Navigation & Mode
  // Opens directly at the realistic Forensic Island Workbench so the student sees the microscope, Case File, and Intercom!
  const [cameraPreset, setCameraPreset] = useState<LabCameraPreset>('workbench');
  const [cameraPresetNonce, setCameraPresetNonce] = useState<number>(0);

  // Student-Friendly 3-Tab Right Panel:
  // 'familiarize' (Phase 1: Voice & 3D Animation Tour of 8 Microscope Parts)
  // 'guide' (Phase 2: Practical Projects)
  // 'controls' (Manual Engineering Sliders)
  const [rightPanelTab, setRightPanelTab] = useState<'familiarize' | 'guide' | 'controls'>('familiarize');

  // Phase 1: Microscope Part Familiarization State
  const [highlightedPartId, setHighlightedPartId] = useState<MicroscopePartId | null>(null);
  const [masteredParts, setMasteredParts] = useState<Record<MicroscopePartId, boolean>>({
    'ocular-head': false,
    'revolving-nosepiece': false,
    'objective-lenses': false,
    'mechanical-stage': false,
    'abbe-condenser': false,
    'kohler-illuminator': false,
    'coaxial-focus': false,
    'immersion-oil-slide': false,
  });

  // Chief Forensic Scientist Voice Intercom & Case File Dossier Modals
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState<boolean>(false);
  const [showIntercomBanner, setShowIntercomBanner] = useState<boolean>(true);
  const [intercomTranscript, setIntercomTranscript] = useState<string>(
    'कभी सोचा है? जो सबूत खुली आँखों से दिखाई भी नहीं देते, वो किसी crime scene का पूरा राज़ कैसे खोल देते हैं? स्वागत है ForenClue Optical Criminalistics Lab 103 में! सबसे पहले हम Compound Microscope के 8 precision parts को voice और 3D animations के साथ समझेंगे—बस ऊपर Voice Tour पर क्लिक करो या सीधे 3D microscope के किसी भी हिस्से को छुओ।'
  );
  const [showCaseFileModal, setShowCaseFileModal] = useState<boolean>(false);

  // Project Workbench State
  const [activeProjectId, setActiveProjectId] = useState<string>(LAB_PROJECTS[0].id);
  const [activeStepIndex, setActiveStepIndex] = useState<number>(0);

  // Project 1 Palynology Observation & Analysis Worksheet State
  const [pollenDiameterInput, setPollenDiameterInput] = useState<string>('32.0 µm (Meso-scale)');
  const [pollenApertureInput, setPollenApertureInput] = useState<string>(
    'Tricolporate (3 Furrows + Equatorial Pores)'
  );
  const [pollenExineInput, setPollenExineInput] = useState<string>(
    'Echinate Sporopollenin Spines (3.5 µm) • Δn = 0.060'
  );
  const [pollenReportSubmitted, setPollenReportSubmitted] = useState<boolean>(false);

  // Subtle Web Audio API synthesized chime on verification
  const audioCtxRef = useRef<AudioContext | null>(null);
  const playTactileChime = useCallback((type: 'select' | 'verify') => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const now = ctx.currentTime;
      if (type === 'verify') {
        osc.frequency.setValueAtTime(587.33, now); // D5
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.14); // A5
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      } else {
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(554.37, now + 0.08);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      }
    } catch {
      // Ignore audio errors if blocked by browser autoplay policy
    }
  }, []);

  // Preload and track available browser speech synthesis voices strictly for Indian Hinglish / Indian accents (hi-IN / en-IN)
  const indianVoiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const clientTtsCacheRef = useRef<Map<string, string>>(new Map());

  const selectIndianEnglishVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return null;

    const maleIndianBaritoneRegex = /madhur|hemant|prabhat|rishi|ravi|kabir|dev|arjun/i;
    const indianNameRegex =
      /india|indian|madhur|hemant|prabhat|rishi|ravi|veena|neerja|heera|aditi|raveena|kavya|kajal|ananya|lekha|swara|kalpana|हिन्दी|हिंदी/i;

    // 1. Prioritize Indian male baritone hi-IN or en-IN neural voices if available
    const maleIndianVoice = voices.find(
      (v) =>
        (/hi[-_]in|en[-_]in/i.test(v.lang) || indianNameRegex.test(v.name)) &&
        maleIndianBaritoneRegex.test(v.name)
    );
    if (maleIndianVoice) return maleIndianVoice;

    // 2. Built-in Chrome "Google हिन्दी" (hi-IN) or neural hi-IN voice — reads both Hindi Devanagari and English forensic terms fluently with authentic Indian Hinglish cadence!
    const hindiIndiaVoice = voices.find(
      (v) =>
        /hi[-_]in/i.test(v.lang) &&
        (/google|natural|online|neural|हिन्दी|हिंदी/i.test(v.name) || indianNameRegex.test(v.name))
    );
    if (hindiIndiaVoice) return hindiIndiaVoice;

    // 3. Any hi-IN voice
    const anyHiInVoice = voices.find((v) => /hi[-_]in/i.test(v.lang));
    if (anyHiInVoice) return anyHiInVoice;

    // 4. High-priority natural/neural en-IN voices
    const exactEnInNatural = voices.find(
      (v) =>
        /en[-_]in/i.test(v.lang) &&
        (indianNameRegex.test(v.name) || /natural|google|online|neural|premium/i.test(v.name))
    );
    if (exactEnInNatural) return exactEnInNatural;

    // 5. Any voice explicitly tagged with en-IN or -IN locale
    const anyIndiaLocale = voices.find(
      (v) => /en[-_]in/i.test(v.lang) || /[-_]in$/i.test(v.lang) || indianNameRegex.test(v.name)
    );
    if (anyIndiaLocale) return anyIndiaLocale;

    // IMPORTANT: Never return an en-US or en-GB voice object, as assigning a US/UK voice object overrides utterance.lang!
    return null;
  }, []);

  const stopAllSpeech = useCallback(() => {
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsVoiceSpeaking(false);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const updateVoices = () => {
      indianVoiceRef.current = selectIndianEnglishVoice();
    };
    updateVoices();
    window.speechSynthesis.addEventListener('voiceschanged', updateVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', updateVoices);
      stopAllSpeech();
    };
  }, [selectIndianEnglishVoice, stopAllSpeech]);

  const speakWithBrowserIndianFallback = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'hi-IN';
        utterance.rate = 0.96;
        utterance.pitch = 0.92;
        utterance.volume = 1.0;

        const chosenIndianVoice = indianVoiceRef.current || selectIndianEnglishVoice();
        if (chosenIndianVoice) {
          utterance.voice = chosenIndianVoice;
          utterance.lang = chosenIndianVoice.lang || 'hi-IN';
        }

        utterance.onstart = () => setIsVoiceSpeaking(true);
        utterance.onend = () => setIsVoiceSpeaking(false);
        utterance.onerror = () => setIsVoiceSpeaking(false);

        window.speechSynthesis.speak(utterance);
      } catch {
        setIsVoiceSpeaking(false);
      }
    },
    [selectIndianEnglishVoice]
  );

  // Neural Indian Hinglish Forensic Voice Narrator (Server-side Gemini 3.8 Flash TTS Fenrir Baritone + Strict Indian Hinglish Fallback)
  const speakVoice = useCallback(
    async (text: string, forceSpeak = false) => {
      setIntercomTranscript(text);
      if (!voiceEnabled && !forceSpeak) return;

      stopAllSpeech();
      const cacheKey = text.trim().slice(0, 650);

      const playWavBase64 = async (base64Wav: string): Promise<boolean> => {
        try {
          const audio = new Audio(`data:audio/wav;base64,${base64Wav}`);
          activeAudioRef.current = audio;
          audio.onplay = () => setIsVoiceSpeaking(true);
          audio.onended = () => setIsVoiceSpeaking(false);
          audio.onerror = () => setIsVoiceSpeaking(false);
          await audio.play();
          return true;
        } catch {
          return false;
        }
      };

      const cachedAudio = clientTtsCacheRef.current.get(cacheKey);
      if (cachedAudio) {
        const played = await playWavBase64(cachedAudio);
        if (played) return;
      }

      const abortCtrl = new AbortController();
      ttsAbortRef.current = abortCtrl;
      setIsVoiceSpeaking(true);

      try {
        const res = await fetch('/api/tts/indian-english', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: cacheKey }),
          signal: abortCtrl.signal,
        });

        if (!res.ok) {
          throw new Error(`TTS HTTP ${res.status}`);
        }

        const data = await res.json();
        if (abortCtrl.signal.aborted) return;

        if (data?.audioBase64) {
          clientTtsCacheRef.current.set(cacheKey, data.audioBase64);
          const played = await playWavBase64(data.audioBase64);
          if (played) return;
        }
        speakWithBrowserIndianFallback(text);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        speakWithBrowserIndianFallback(text);
      }
    },
    [speakWithBrowserIndianFallback, stopAllSpeech, voiceEnabled]
  );

  const toggleVoiceMute = useCallback(() => {
    setVoiceEnabled((prev) => {
      const next = !prev;
      if (!next) {
        stopAllSpeech();
      }
      return next;
    });
  }, [stopAllSpeech]);

  const navigateCamera = useCallback((preset: LabCameraPreset) => {
    setCameraPreset(preset);
    setCameraPresetNonce((n) => n + 1);
  }, []);

  // Select & focus on one of the 8 microscope subsystems with 3D zoom, animation, and voice narration
  const handleSelectPart = useCallback(
    (partId: MicroscopePartId) => {
      const partSpec = MICROSCOPE_PARTS.find((p) => p.id === partId);
      if (!partSpec) return;

      playTactileChime('select');
      setHighlightedPartId(partId);
      setMasteredParts((prev) => ({ ...prev, [partId]: true }));
      navigateCamera(partSpec.cameraPreset);
      setRightPanelTab('familiarize');
      setShowIntercomBanner(true);
      speakVoice(partSpec.voiceScript);
    },
    [navigateCamera, playTactileChime, speakVoice]
  );

  const activePartSpec = useMemo(
    () => MICROSCOPE_PARTS.find((p) => p.id === highlightedPartId) || null,
    [highlightedPartId]
  );

  const masteredPartsCount = useMemo(
    () => Object.values(masteredParts).filter(Boolean).length,
    [masteredParts]
  );

  const handleNextPartInTour = useCallback(() => {
    if (!activePartSpec) {
      handleSelectPart(MICROSCOPE_PARTS[0].id);
      return;
    }
    const currentIndex = MICROSCOPE_PARTS.findIndex((p) => p.id === activePartSpec.id);
    const nextIndex = (currentIndex + 1) % MICROSCOPE_PARTS.length;
    handleSelectPart(MICROSCOPE_PARTS[nextIndex].id);
  }, [activePartSpec, handleSelectPart]);

  const handlePrevPartInTour = useCallback(() => {
    if (!activePartSpec) {
      handleSelectPart(MICROSCOPE_PARTS[0].id);
      return;
    }
    const currentIndex = MICROSCOPE_PARTS.findIndex((p) => p.id === activePartSpec.id);
    const prevIndex = (currentIndex - 1 + MICROSCOPE_PARTS.length) % MICROSCOPE_PARTS.length;
    handleSelectPart(MICROSCOPE_PARTS[prevIndex].id);
  }, [activePartSpec, handleSelectPart]);

  // Demonstrate live mechanical action when the student tests a part
  const triggerPartLiveDemo = useCallback(
    (partId: MicroscopePartId) => {
      playTactileChime('verify');
      setMasteredParts((prev) => ({ ...prev, [partId]: true }));
      switch (partId) {
        case 'ocular-head':
          setShowGraticule((g) => !g);
          break;
        case 'revolving-nosepiece':
        case 'objective-lenses': {
          const nextObjIdx = (OBJECTIVES.indexOf(objective) + 1) % OBJECTIVES.length;
          setObjective(OBJECTIVES[nextObjIdx]);
          break;
        }
        case 'mechanical-stage':
          setStageX((x) => (x === 50 ? 58 : 50));
          setStageY((y) => (y === 50 ? 44 : 50));
          break;
        case 'abbe-condenser':
          setCondenserHeight(88);
          setCondenserIris((iris) => (iris === 78 ? 65 : 78));
          break;
        case 'kohler-illuminator':
          setPowerOn(true);
          setLightIntensity((l) => (l >= 85 ? 65 : 85));
          break;
        case 'coaxial-focus':
          setCoarseFocus(50);
          setFineFocus(50);
          break;
        case 'immersion-oil-slide':
          setImmersionOil((o) => !o);
          break;
      }
    },
    [objective, playTactileChime]
  );

  const activeProject = useMemo(
    () => LAB_PROJECTS.find((p) => p.id === activeProjectId) || LAB_PROJECTS[0],
    [activeProjectId]
  );

  const currentObjSpec = OBJECTIVE_SPECS[objective] || OBJECTIVE_SPECS[4];

  const labSnapshot: LabStateSnapshot = useMemo(
    () => ({
      sampleId: currentSample.id,
      powerOn,
      lightIntensity,
      objective,
      coarseFocus,
      fineFocus,
      condenserHeight,
      condenserIris,
      immersionOil,
      showGraticule,
      stageX,
      stageY,
    }),
    [
      currentSample.id,
      powerOn,
      lightIntensity,
      objective,
      coarseFocus,
      fineFocus,
      condenserHeight,
      condenserIris,
      immersionOil,
      showGraticule,
      stageX,
      stageY,
    ]
  );

  // Compute live step verification for ALL projects so all 3 3D Wall Boards reflect real progress
  const wallProjectSummaries: WallProjectSummary[] = useMemo(
    () =>
      LAB_PROJECTS.map((proj) => {
        const doneCount = proj.steps.filter((s) => s.targetCheck(labSnapshot)).length;
        return {
          id: proj.id,
          projectNumber: proj.projectNumber,
          code: proj.code,
          title: proj.title,
          shortTitle: proj.shortTitle,
          discipline: proj.discipline,
          sampleLabel: proj.sampleLabel,
          keyFormula: proj.keyFormula,
          highlightPoints: proj.highlightPoints,
          accentHex: proj.accentHex,
          completedSteps: doneCount,
          totalSteps: proj.steps.length,
          isCertified:
            proj.id === 'project-1-pollen'
              ? pollenReportSubmitted
              : doneCount === proj.steps.length,
        };
      }),
    [labSnapshot, pollenReportSubmitted]
  );

  const stepCompletionMap = useMemo(
    () => activeProject.steps.map((step) => step.targetCheck(labSnapshot)),
    [activeProject, labSnapshot]
  );

  const completedStepsCount = stepCompletionMap.filter(Boolean).length;
  const currentStep = activeProject.steps[activeStepIndex] || activeProject.steps[0];
  const isCurrentStepComplete = stepCompletionMap[activeStepIndex] || false;

  const handleSelectProjectFromWall = useCallback(
    (projectId: string) => {
      const proj = LAB_PROJECTS.find((p) => p.id === projectId);
      if (!proj) return;
      playTactileChime('select');
      setHighlightedPartId(null);
      setActiveProjectId(proj.id);
      setActiveStepIndex(0);
      const targetSample = SAMPLES.find((s) => s.id === proj.sampleId);
      if (targetSample) setCurrentSample(targetSample);
      navigateCamera('workbench');
      setRightPanelTab('guide');
      if (proj.steps[0]) {
        speakVoice(`${proj.title}. ${proj.steps[0].voiceGuidance}`);
      }
    },
    [navigateCamera, playTactileChime, speakVoice]
  );

  const applyStepSettings = (step: ProjectStep) => {
    playTactileChime('verify');
    setHighlightedPartId(null);
    const patch = step.autoApply;
    if (patch.powerOn !== undefined) setPowerOn(patch.powerOn);
    if (patch.sampleId !== undefined) {
      const found = SAMPLES.find((s) => s.id === patch.sampleId);
      if (found) setCurrentSample(found);
    }
    if (patch.lightIntensity !== undefined) setLightIntensity(patch.lightIntensity);
    if (patch.objective !== undefined) setObjective(patch.objective);
    if (patch.coarseFocus !== undefined) setCoarseFocus(patch.coarseFocus);
    if (patch.fineFocus !== undefined) setFineFocus(patch.fineFocus);
    if (patch.condenserHeight !== undefined) setCondenserHeight(patch.condenserHeight);
    if (patch.condenserIris !== undefined) setCondenserIris(patch.condenserIris);
    if (patch.immersionOil !== undefined) setImmersionOil(patch.immersionOil);
    if (patch.showGraticule !== undefined) setShowGraticule(patch.showGraticule);
    if (patch.stageX !== undefined) setStageX(patch.stageX);
    if (patch.stageY !== undefined) setStageY(patch.stageY);
    navigateCamera(step.recommendedCamera);
    speakVoice(step.voiceGuidance);
  };

  // --- REAL OPTICAL PHYSICS CALCULATIONS FOR EYEPIECE RENDERING ---
  const perfectFocus = 50;
  const totalFocus = coarseFocus + (fineFocus - 50) * 0.1;
  const focusError = Math.abs(totalFocus - perfectFocus);

  const missingOilAt100x = objective === 100 && !immersionOil;
  const oilContaminationAt40x = objective === 40 && immersionOil;

  const mediumMaxNa = objective === 100 ? (immersionOil ? 1.25 : 0.85) : currentObjSpec.na;
  const condenserNaFactor = 0.45 + (condenserIris / 100) * 0.55;
  const effectiveNa = Number((mediumMaxNa * condenserNaFactor).toFixed(2));
  const liveAbbeResolutionMicrons = Number(
    ((0.61 * 0.55) / Math.max(0.08, effectiveNa)).toFixed(2)
  );

  const condenserPenaltyBlur = Math.max(0, (75 - condenserHeight) * 0.04);
  const baseFocusBlur = focusError * (objective / 10) * 0.48;
  const oilMismatchBlur = missingOilAt100x ? 4.8 : oilContaminationAt40x ? 2.6 : 0;
  const blurAmount = Number((baseFocusBlur + condenserPenaltyBlur + oilMismatchBlur).toFixed(2));

  const zSliceOffsetMicrons = Number(((totalFocus - perfectFocus) * 0.8).toFixed(1));
  const opticalSectionPlaneLabel =
    Math.abs(zSliceOffsetMicrons) <= 1.2
      ? 'Equatorial Cross-Section (Sexine & Nexine)'
      : zSliceOffsetMicrons > 1.2
      ? 'Upper Hemisphere (Echinate Spine Tips)'
      : 'Lower Hemisphere Basal Plane';

  const scaleMultiplier =
    objective === 4 ? 1 : objective === 10 ? 2.2 : objective === 40 ? 5.2 : 9.5;
  const rawBrightness = powerOn
    ? Math.max(0.04, (lightIntensity / 100) * (0.65 + (condenserIris / 100) * 0.5))
    : 0.02;
  const opticalContrast = Number(
    (1.0 + ((85 - Math.abs(condenserIris - 76)) / 100) * 0.35).toFixed(2)
  );

  return (
    <div className="w-full bg-base text-text-main font-sans">
      <SEO
        title="LAB 103: 3D Compound Microscope Room, Voice Part Tour & Pollen Analysis"
        description="Experience a realistic, student-friendly 3D Compound Microscope Forensic Lab: start with an interactive voice-guided 8-part microscope familiarization tour, then perform Pollen Grain Analysis and Trichology practicals."
        keywords="3d compound microscope simulator, microscope parts voice guide, forensic palynology pollen grain analysis, kohler illumination simulator, 100x oil immersion snells law"
        canonicalPath="/simulations/microscope"
        type="software"
        image="https://forenclue.in/og/microscope.png"
        softwareDetails={{
          name: 'ForenClue LAB 103 4K-HD Compound Microscope Research Room',
          applicationCategory: 'EducationalApplication',
          operatingSystem: 'Web Browser',
        }}
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Virtual Labs', path: '/simulations' },
          { name: 'Compound Microscope Room (LAB 103)', path: '/simulations/microscope' },
        ]}
      />

      {/* ==================== FULL 4K-HD 3D LAB ROOM & STUDENT-FRIENDLY SIMULATOR WORKSPACE ==================== */}
      <div className="w-full min-h-[calc(100vh-80px)] lg:h-[calc(100vh-80px)] flex flex-col lg:flex-row bg-[#070b14] text-white lg:overflow-hidden border-b border-slate-800">
        {/* LEFT: 4K-HD 3D FORENSIC WORKBENCH, INTERACTIVE MICROSCOPE PARTS & WALL PROJECTS */}
        <div className="w-full h-[60vh] sm:h-[64vh] lg:h-full lg:flex-1 relative border-b lg:border-b-0 lg:border-r border-slate-800 flex-shrink-0 overflow-hidden">
          {/* MINIMALIST SINGLE-ROW TOP HUD BAR */}
          <div className="absolute top-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
            {/* Top-Left: Compact Single-Row Action Strip */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700/80 bg-[#080d18]/90 p-1 shadow-lg pointer-events-auto">
              <Link
                to="/simulations"
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:bg-slate-800 hover:text-white transition-colors whitespace-nowrap"
                title="Return to 3D HQ"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
                <span>HQ</span>
              </Link>

              <span className="text-slate-700">|</span>

              <button
                type="button"
                onClick={() => setShowCaseFileModal(true)}
                className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold text-amber-200 hover:bg-amber-500/15 transition-colors cursor-pointer whitespace-nowrap"
                title="Open Case File #103"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                <span>Case #103</span>
              </button>

              <span className="text-slate-700">|</span>

              <button
                type="button"
                onClick={toggleVoiceMute}
                className={cn(
                  'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap',
                  voiceEnabled
                    ? 'text-emerald-300 hover:bg-emerald-500/15'
                    : 'text-rose-300 hover:bg-rose-500/15'
                )}
                title={voiceEnabled ? 'Mute Indian English Voice Guide' : 'Unmute Voice Guide'}
              >
                {voiceEnabled ? (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isVoiceSpeaking ? 'Speaking' : 'Voice'}</span>
                  </>
                ) : (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                    <span>Muted</span>
                  </>
                )}
              </button>
            </div>

            {/* Top-Right: Minimalist Active Part Bar or Quick Tour Trigger */}
            <div className="pointer-events-auto flex items-center gap-1.5">
              {activePartSpec ? (
                <div className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-[#080d18]/95 px-2.5 py-1 shadow-lg">
                  <span className="text-[10px] font-mono font-extrabold text-cyan-300 whitespace-nowrap">
                    0{activePartSpec.partNumber}/08
                  </span>
                  <span className="text-xs font-extrabold text-white truncate max-w-[140px] sm:max-w-[210px]">
                    {activePartSpec.shortName}
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerPartLiveDemo(activePartSpec.id)}
                    className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-2 py-0.5 text-[10.5px] font-extrabold cursor-pointer whitespace-nowrap"
                    title="Trigger live mechanical action on 3D microscope"
                  >
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={handleNextPartInTour}
                    className="rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-2 py-0.5 text-[10.5px] font-extrabold cursor-pointer whitespace-nowrap inline-flex items-center gap-0.5"
                    title="Next Microscope Part"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHighlightedPartId(null);
                      navigateCamera('workbench');
                    }}
                    className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
                    title="Exit part zoom"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectPart(MICROSCOPE_PARTS[0].id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/45 bg-[#080d18]/90 hover:bg-cyan-950/80 px-3 py-1.5 text-[11px] font-extrabold text-cyan-200 transition-colors shadow-lg cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3 h-3 fill-current text-cyan-400" />
                  <span>Voice Tour ({masteredPartsCount}/8)</span>
                </button>
              )}
            </div>
          </div>

          {/* 4K-HD WebGL 3D Lab Room & Forensic Island Workbench Canvas */}
          <Canvas
            shadows
            dpr={[1, 2]}
            camera={{ position: [0.0, 1.98, 2.55], fov: 44, near: 0.1, far: 40 }}
            gl={{
              antialias: true,
              powerPreference: 'high-performance',
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
              outputColorSpace: THREE.SRGBColorSpace,
            }}
          >
            <CompoundLabRoom3D
              projects={wallProjectSummaries}
              activeProjectId={activeProjectId}
              onSelectProjectFromWall={handleSelectProjectFromWall}
              cameraPreset={cameraPreset}
              cameraPresetNonce={cameraPresetNonce}
              highlightedPartId={highlightedPartId}
              onSelectPart={handleSelectPart}
              masteredPartsCount={masteredPartsCount}
              totalPartsCount={MICROSCOPE_PARTS.length}
              onOpenCaseFile={() => setShowCaseFileModal(true)}
              onToggleVoiceIntercom={() => {
                setShowIntercomBanner((b) => !b);
                speakVoice(intercomTranscript, true);
              }}
              isVoiceSpeaking={isVoiceSpeaking}
              focus={coarseFocus}
              fineFocus={fineFocus}
              objective={objective}
              lightIntensity={lightIntensity}
              powerOn={powerOn}
              condenserHeight={condenserHeight}
              condenserIris={condenserIris}
              immersionOil={immersionOil}
              onToggleImmersionOil={() => setImmersionOil((prev) => !prev)}
              stageX={stageX}
              stageY={stageY}
            />
          </Canvas>

          {/* MINIMALIST BOTTOM CAMERA SWITCHER PILL */}
          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 pointer-events-auto">
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-700/85 bg-[#080d18]/90 p-1 shadow-xl">
              {(
                [
                  { id: 'workbench', label: 'Bench', icon: Microscope },
                  { id: 'microscope', label: 'Optics', icon: Search },
                  { id: 'stage', label: 'Stage', icon: Droplets },
                  { id: 'wall', label: 'Wall', icon: LayoutGrid },
                  { id: 'room', label: 'Room', icon: Maximize2 },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const isActive = cameraPreset === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setHighlightedPartId(null);
                      navigateCamera(item.id);
                    }}
                    className={cn(
                      'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap',
                      isActive
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    )}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* RIGHT: SYNCHRONIZED OCULAR EYEPIECE + 3-STAGE STUDENT WORKFLOW (1. FAMILIARIZE PARTS | 2. PRACTICAL GUIDE | 3. MANUAL CONTROLS) */}
        <div className="w-full lg:w-[540px] flex flex-col lg:h-full bg-[#0b1120] lg:overflow-y-auto">
          {/* 1. Always-Visible Live Ocular Eyepiece Field of View */}
          <div className="p-4 sm:p-5 flex flex-col items-center justify-center bg-black relative shadow-inner overflow-hidden min-h-[275px] sm:min-h-[295px] border-b border-slate-800 shrink-0">
            <div className="absolute top-3 left-4 z-10 text-[11px] font-bold text-white/75 uppercase tracking-wider flex items-center gap-1.5 pointer-events-none">
              <Search size={13} className="text-cyan-400" />
              <span>
                Eyepiece ({currentObjSpec.totalMag}x • NA {effectiveNa})
              </span>
            </div>

            <div className="absolute top-2.5 right-3 z-20 flex items-center gap-1.5">
              <button
                onClick={() => setShowGraticule((prev) => !prev)}
                type="button"
                className={cn(
                  'flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer select-none',
                  showGraticule
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 hover:bg-slate-800 text-white/90 border-slate-700'
                )}
                title="Toggle Calibrated Ocular Micrometer Graticule"
              >
                <Ruler size={12} />
                <span>{currentObjSpec.graticuleScaleMicronsPerDiv} µm/div</span>
              </button>

              <button
                onClick={() => setShowMetadata((prev) => !prev)}
                type="button"
                className={cn(
                  'flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer select-none',
                  showMetadata
                    ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                    : 'bg-slate-900 hover:bg-slate-800 text-white/90 border-slate-700'
                )}
              >
                <Info size={12} />
                <span>{showMetadata ? 'Close' : 'Slide'}</span>
              </button>
            </div>

            {/* Circular Optical Eyepiece Field */}
            <div className="w-48 h-48 sm:w-52 sm:h-52 rounded-full border-8 border-[#141418] shadow-[0_0_45px_rgba(0,0,0,1),inset_0_0_70px_rgba(0,0,0,1)] overflow-hidden relative bg-black flex items-center justify-center pointer-events-none mt-5">
              <div
                className="absolute inset-0 bg-no-repeat transition-all duration-200"
                style={{
                  backgroundImage: `url(${currentSample.url})`,
                  backgroundSize: '800px',
                  backgroundPosition: `${stageX}% ${stageY}%`,
                  filter: `blur(${blurAmount}px) brightness(${rawBrightness}) contrast(${opticalContrast}) sepia(0.15) hue-rotate(-4deg)`,
                  transform: `scale(${scaleMultiplier})`,
                }}
              />
              <div className="absolute inset-0 shadow-[inset_0_0_85px_rgba(0,0,0,1)] rounded-full mix-blend-multiply" />

              {showGraticule ? (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <svg viewBox="0 0 240 240" className="w-full h-full">
                    <line
                      x1="15"
                      y1="120"
                      x2="225"
                      y2="120"
                      stroke="rgba(251, 191, 36, 0.85)"
                      strokeWidth="0.9"
                    />
                    <line
                      x1="120"
                      y1="15"
                      x2="120"
                      y2="225"
                      stroke="rgba(251, 191, 36, 0.45)"
                      strokeWidth="0.7"
                      strokeDasharray="3 3"
                    />
                    {Array.from({ length: 41 }).map((_, idx) => {
                      const div = idx - 20;
                      const x = 120 + div * 4.5;
                      const isMajor = div % 5 === 0;
                      const isTen = div % 10 === 0;
                      const tickH = isTen ? 10 : isMajor ? 6.5 : 3.5;
                      return (
                        <g key={div}>
                          <line
                            x1={x}
                            y1={120 - tickH}
                            x2={x}
                            y2={120 + tickH}
                            stroke="rgba(251, 191, 36, 0.9)"
                            strokeWidth={isMajor ? '1.1' : '0.7'}
                          />
                          {isTen && div !== 0 && (
                            <text
                              x={x}
                              y={137}
                              fill="rgba(251, 191, 36, 0.95)"
                              fontSize="7"
                              fontFamily="monospace"
                              textAnchor="middle"
                            >
                              {Math.abs(div)}
                            </text>
                          )}
                        </g>
                      );
                    })}
                    <rect
                      x="54"
                      y="192"
                      width="132"
                      height="16"
                      rx="4"
                      fill="rgba(0,0,0,0.8)"
                      stroke="rgba(251,191,36,0.5)"
                      strokeWidth="0.8"
                    />
                    <text
                      x="120"
                      y="203"
                      fill="#fde68a"
                      fontSize="7.5"
                      fontFamily="monospace"
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      1 DIV = {currentObjSpec.graticuleScaleMicronsPerDiv} µm ({currentObjSpec.totalMag}x)
                    </text>
                  </svg>
                </div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-20">
                  <div className="w-full h-[1px] bg-black" />
                  <div className="h-full w-[1px] bg-black absolute" />
                </div>
              )}
            </div>

            {/* Real-Time Optical Alert / Z-Slice Readout */}
            <div className="mt-2.5 w-full flex justify-center text-center">
              {missingOilAt100x ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/20 border border-amber-500/50 px-2.5 py-1 text-[11px] font-bold text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Snell’s Law TIR (θ_c = 41.3°): Apply Immersion Oil (n=1.515)!</span>
                </div>
              ) : oilContaminationAt40x ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 border border-rose-500/50 px-2.5 py-1 text-[11px] font-bold text-rose-300">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>Wipe Immersion Oil before using dry 40x objective!</span>
                </div>
              ) : (
                <div className="text-[11px] font-mono text-slate-400">
                  {objective >= 40 ? (
                    <span>
                      Z-Slice ({zSliceOffsetMicrons >= 0 ? `+${zSliceOffsetMicrons}` : zSliceOffsetMicrons} µm):{' '}
                      <strong className="text-cyan-300">{opticalSectionPlaneLabel}</strong>
                    </span>
                  ) : (
                    <span>
                      Focus Blur: <strong className="text-white">{blurAmount.toFixed(1)} px</strong> •
                      Köhler Contrast: <strong className="text-cyan-300">{opticalContrast}x</strong>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Slide Metadata Overlay */}
            <AnimatePresence>
              {showMetadata && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.16 }}
                  className="absolute inset-2 z-30 flex items-center justify-center bg-black/90 rounded-2xl p-2"
                  onClick={() => setShowMetadata(false)}
                >
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-sm bg-[#111827] border border-cyan-500/35 rounded-xl p-3.5 shadow-2xl text-left flex flex-col gap-2 max-h-[95%] overflow-y-auto"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
                      <div>
                        <span className="inline-block text-[10px] font-mono font-bold uppercase text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded">
                          {currentSample.category}
                        </span>
                        <h4 className="text-sm font-bold text-white mt-1">{currentSample.name}</h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowMetadata(false)}
                        className="p-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                      <div className="bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800">
                        <div className="text-slate-400 text-[10px]">Mounting Medium</div>
                        <div className="text-white font-semibold truncate">
                          {currentSample.mountingMedium}
                        </div>
                      </div>
                      <div className="bg-slate-900 px-2.5 py-1.5 rounded-lg border border-slate-800">
                        <div className="text-slate-400 text-[10px]">Refractive Indices</div>
                        <div className="text-amber-300 font-mono font-bold">
                          {currentSample.refractiveIndex}
                        </div>
                      </div>
                    </div>
                    <p className="text-[11.5px] text-slate-300 leading-relaxed">
                      {currentSample.forensicNote}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* 2. Synchronized 3-Stage Student Workflow Switcher */}
          <div className="grid grid-cols-3 gap-1.5 p-2.5 bg-[#080d18] border-b border-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setRightPanelTab('familiarize')}
              className={cn(
                'flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer',
                rightPanelTab === 'familiarize'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
              )}
            >
              <Microscope className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">1. Parts ({masteredPartsCount}/8)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHighlightedPartId(null);
                setRightPanelTab('guide');
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer',
                rightPanelTab === 'guide'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
              )}
            >
              <FlaskConical className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                2. Practicals ({completedStepsCount}/{activeProject.steps.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHighlightedPartId(null);
                setRightPanelTab('controls');
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl text-[11px] font-extrabold border transition-all cursor-pointer',
                rightPanelTab === 'controls'
                  ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
              )}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">3. Controls</span>
            </button>
          </div>

          {/* ==================== TAB 1: VOICE & 3D ANIMATION MICROSCOPE PART FAMILIARIZATION ==================== */}
          {rightPanelTab === 'familiarize' && (
            <div className="p-4 space-y-3 flex-1">
              {/* Active Part Inspector Card (Cleanly docked in sidebar instead of blocking 3D canvas) */}
              {activePartSpec ? (
                <div className="rounded-xl border border-cyan-400/60 bg-[#080d18] p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2 border-b border-slate-800 pb-2">
                    <div>
                      <div className="text-[10px] font-mono font-bold text-cyan-300">
                        PART 0{activePartSpec.partNumber} OF 08 · {activePartSpec.category}
                      </div>
                      <h3 className="text-sm font-extrabold text-white mt-0.5 leading-snug">
                        {activePartSpec.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHighlightedPartId(null);
                        navigateCamera('workbench');
                      }}
                      className="p-1 rounded-lg bg-slate-900 text-slate-400 hover:text-white cursor-pointer shrink-0"
                      title="Reset to Workbench View"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <ul className="space-y-1 text-[11.5px] text-slate-200 list-disc list-inside leading-relaxed">
                    {activePartSpec.descriptionBullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>

                  <div className="rounded-lg bg-slate-900 border border-slate-800 px-2.5 py-1.5 font-mono text-[10.5px] text-amber-300">
                    {activePartSpec.physicsFormula}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1.5 border-t border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => triggerPartLiveDemo(activePartSpec.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Test Part</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => speakVoice(activePartSpec.voiceScript, true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 hover:text-white text-cyan-300 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        <Volume2 className="w-3 h-3" />
                        <span>Speak</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={handlePrevPartInTour}
                        className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:text-white cursor-pointer"
                        title="Previous Part"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextPartInTour}
                        className="inline-flex items-center gap-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer"
                      >
                        <span>Next Part</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 flex items-center justify-between gap-2.5">
                  <div>
                    <div className="text-xs font-extrabold text-white">
                      8-Part Voice &amp; 3D Animation Tour
                    </div>
                    <div className="text-[11px] text-slate-400">
                      Click any part below or directly on the 3D microscope.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectPart(MICROSCOPE_PARTS[0].id)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 px-3 py-2 text-xs font-extrabold cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Start Tour</span>
                  </button>
                </div>
              )}

              {/* Compact 8-Part Subsystems Grid */}
              <div className="grid grid-cols-2 gap-1.5">
                {MICROSCOPE_PARTS.map((part) => {
                  const isSelected = highlightedPartId === part.id;
                  const isMastered = masteredParts[part.id];
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => handleSelectPart(part.id)}
                      className={cn(
                        'text-left rounded-xl p-2 border transition-all cursor-pointer flex items-center justify-between gap-2',
                        isSelected
                          ? 'bg-cyan-500/20 border-cyan-400'
                          : isMastered
                          ? 'bg-emerald-950/20 border-emerald-500/35 hover:border-emerald-400'
                          : 'bg-slate-900/80 border-slate-800 hover:border-slate-600'
                      )}
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-slate-400">
                          0{part.partNumber} {isMastered ? '· ✓' : ''}
                        </div>
                        <div className="text-xs font-bold text-white truncate">
                          {part.shortName}
                        </div>
                      </div>
                      <Volume2
                        className={cn(
                          'w-3.5 h-3.5 shrink-0',
                          isSelected ? 'text-cyan-300' : 'text-slate-500'
                        )}
                      />
                    </button>
                  );
                })}
              </div>

              {/* Compact Proceed to Practicals Row */}
              <button
                type="button"
                onClick={() => {
                  setHighlightedPartId(null);
                  setRightPanelTab('guide');
                  navigateCamera('workbench');
                  if (activeProject.steps[activeStepIndex]) {
                    speakVoice(activeProject.steps[activeStepIndex].voiceGuidance);
                  }
                }}
                className="w-full py-2.5 px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-200 text-xs font-extrabold flex items-center justify-between transition-colors cursor-pointer"
              >
                <span>Proceed to Phase 2: Practical Projects</span>
                <ChevronRight className="w-4 h-4 text-emerald-400" />
              </button>
            </div>
          )}

          {/* ==================== TAB 2: PRACTICAL NAVIGATION GUIDE ==================== */}
          {rightPanelTab === 'guide' && (
            <div className="p-4 space-y-3.5 flex-1">
              {/* Quick Wall Project Selector Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {LAB_PROJECTS.map((proj) => {
                  const isSelected = proj.id === activeProject.id;
                  return (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => handleSelectProjectFromWall(proj.id)}
                      className={cn(
                        'shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer',
                        isSelected
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      )}
                    >
                      P0{proj.projectNumber}: {proj.shortTitle}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => navigateCamera('wall')}
                  className="shrink-0 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer ml-auto"
                >
                  View Wall
                </button>
              </div>

              {/* Project Header & Case Brief */}
              <div className="rounded-xl border border-slate-800 bg-slate-900/75 p-3 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300">
                    {activeProject.code}
                  </span>
                  <span className="text-[10px] font-mono font-bold text-cyan-300">
                    {completedStepsCount}/{activeProject.steps.length} Verified
                  </span>
                </div>
                <h3 className="text-sm font-extrabold text-white leading-snug">
                  {activeProject.title}
                </h3>
                <p className="text-[11.5px] text-slate-300 leading-relaxed">
                  {activeProject.caseBrief}
                </p>
              </div>

              {/* Step Number Navigation Pills */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {activeProject.steps.map((step, idx) => {
                  const isDone = stepCompletionMap[idx];
                  const isCurrent = idx === activeStepIndex;
                  return (
                    <button
                      key={step.stepNumber}
                      type="button"
                      onClick={() => {
                        setActiveStepIndex(idx);
                        speakVoice(step.voiceGuidance);
                      }}
                      className={cn(
                        'shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer',
                        isCurrent
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                          : isDone
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                      )}
                    >
                      {isDone ? <Check className="w-3 h-3" /> : <span>{step.stepNumber}</span>}
                      <span>Step {step.stepNumber}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Card: Operation + Procedure + Optical Physics */}
              <div className="rounded-xl border border-cyan-500/35 bg-[#080d18] p-3.5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono font-extrabold uppercase text-cyan-400">
                      STEP {currentStep.stepNumber} OF {activeProject.steps.length}
                    </div>
                    <h4 className="text-sm font-extrabold text-white mt-0.5">
                      {currentStep.title}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => speakVoice(currentStep.voiceGuidance, true)}
                      className="p-1.5 rounded-lg border border-slate-700 bg-slate-900 text-cyan-300 hover:text-white cursor-pointer"
                      title="Hear Voice Instructions for this Step"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <span
                      className={cn(
                        'shrink-0 inline-flex items-center gap-1 text-[10px] font-mono font-extrabold uppercase px-2 py-0.5 rounded border',
                        isCurrentStepComplete
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      )}
                    >
                      {isCurrentStepComplete ? (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Verified</span>
                        </>
                      ) : (
                        <span>Pending</span>
                      )}
                    </span>
                  </div>
                </div>

                <p className="text-xs font-semibold text-white leading-relaxed">
                  {currentStep.operationSummary}
                </p>

                <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-2.5 text-[11.5px] text-slate-300 leading-relaxed">
                  <strong className="text-slate-100">Scientific Procedure:</strong>{' '}
                  {currentStep.scientificProcedure}
                </div>

                <div className="rounded-lg bg-amber-500/5 border border-amber-500/30 p-2.5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[10px] font-mono font-extrabold uppercase text-amber-300">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>Physics &amp; Engineering Principle</span>
                  </div>
                  <p className="text-[11.5px] text-slate-200 leading-relaxed">
                    {currentStep.physicsAndEngineering}
                  </p>
                  <div className="rounded bg-black/70 border border-slate-800 px-2.5 py-1.5 font-mono text-[10.5px] text-cyan-300 overflow-x-auto">
                    {currentStep.equationFormula}
                  </div>
                </div>

                <div className="text-[10.5px] font-mono text-slate-400">
                  Target: <span className="text-cyan-300">{currentStep.requirementLabel}</span>
                </div>

                {/* Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => applyStepSettings(currentStep)}
                    className="flex-1 sm:flex-none px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    Execute Step on Microscope
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRightPanelTab('controls')}
                      className="px-2.5 py-2 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:text-white text-[11px] font-bold cursor-pointer"
                    >
                      Manual Tune
                    </button>
                    <button
                      type="button"
                      disabled={activeStepIndex === 0}
                      onClick={() => {
                        const prevIdx = Math.max(0, activeStepIndex - 1);
                        setActiveStepIndex(prevIdx);
                        if (activeProject.steps[prevIdx]) {
                          speakVoice(activeProject.steps[prevIdx].voiceGuidance);
                        }
                      }}
                      className="p-2 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 disabled:opacity-40 cursor-pointer"
                      aria-label="Previous step"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={activeStepIndex === activeProject.steps.length - 1}
                      onClick={() => {
                        const nextIdx = Math.min(
                          activeProject.steps.length - 1,
                          activeStepIndex + 1
                        );
                        setActiveStepIndex(nextIdx);
                        if (activeProject.steps[nextIdx]) {
                          speakVoice(activeProject.steps[nextIdx].voiceGuidance);
                        }
                      }}
                      className="p-2 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 disabled:opacity-40 cursor-pointer"
                      aria-label="Next step"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Project 1 Palynology Observation & Certification Worksheet */}
              {activeProject.id === 'project-1-pollen' && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/15 p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-xs font-extrabold uppercase tracking-wider text-white">
                      Project 1 Pollen Morphometry Log
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    <select
                      value={pollenDiameterInput}
                      onChange={(e) => setPollenDiameterInput(e.target.value)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                      aria-label="Equatorial Diameter"
                    >
                      <option value="32.0 µm (Meso-scale)">
                        Equatorial Diameter: 32.0 µm (32 divs @ 1000x)
                      </option>
                      <option value="14.0 µm (Micro-scale)">
                        Equatorial Diameter: 14.0 µm (14 divs @ 1000x)
                      </option>
                      <option value="85.0 µm (Macro-scale)">
                        Equatorial Diameter: 85.0 µm (85 divs @ 1000x)
                      </option>
                    </select>

                    <select
                      value={pollenApertureInput}
                      onChange={(e) => setPollenApertureInput(e.target.value)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                      aria-label="Aperture Symmetry"
                    >
                      <option value="Tricolporate (3 Furrows + Equatorial Pores)">
                        Aperture: Tricolporate (3 Furrows + Equatorial Pores)
                      </option>
                      <option value="Monoporate (Single Distal Pore)">
                        Aperture: Monoporate (Poaceae)
                      </option>
                      <option value="Inaperturate">Aperture: Inaperturate</option>
                    </select>

                    <select
                      value={pollenExineInput}
                      onChange={(e) => setPollenExineInput(e.target.value)}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
                      aria-label="Exine Sculpturing"
                    >
                      <option value="Echinate Sporopollenin Spines (3.5 µm) • Δn = 0.060">
                        Exine: Echinate Spines (3.5 µm) + Perforate Tectum (Asteraceae)
                      </option>
                      <option value="Psilate Smooth Exine">Exine: Psilate Smooth Wall</option>
                      <option value="Striate Rugulate Exine">Exine: Striate / Rugulate Wall</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playTactileChime('verify');
                      setPollenReportSubmitted(true);
                      speakVoice(
                        'Congratulations! Project 1 Forensic Palynology Pollen Grain Analysis Report has been certified and logged on the Lab 103 Wall.'
                      );
                    }}
                    className="w-full py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                  >
                    {pollenReportSubmitted
                      ? 'Project 1 Certified on Lab Wall ✓'
                      : 'Certify Pollen Grain Analysis Report'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 3: MANUAL MICROSCOPE ENGINEERING CONTROLS ==================== */}
          {rightPanelTab === 'controls' && (
            <div className="p-4 flex flex-col gap-4 flex-1">
              {/* Compact Active Step Reminder Banner */}
              <div className="rounded-xl border border-slate-800 bg-[#080d18] px-3 py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono font-bold text-cyan-400">
                    P0{activeProject.projectNumber} • STEP {currentStep.stepNumber}/
                    {activeProject.steps.length}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-200 truncate">
                    {currentStep.requirementLabel}
                  </div>
                </div>
                <span
                  className={cn(
                    'shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded',
                    isCurrentStepComplete
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-amber-500/20 text-amber-300'
                  )}
                >
                  {isCurrentStepComplete ? 'Done ✓' : 'Active'}
                </span>
              </div>

              {/* 1. Slide Mount + Power & Immersion Oil Controls */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                    <Microscope size={13} className="text-cyan-400" /> Specimen Slide
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPowerOn((p) => !p)}
                      className={cn(
                        'flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border cursor-pointer',
                        powerOn
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      )}
                    >
                      <Power size={12} />
                      <span>{powerOn ? 'ON' : 'OFF'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setImmersionOil((o) => !o)}
                      className={cn(
                        'flex items-center gap-1 text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg border cursor-pointer',
                        immersionOil
                          ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                      )}
                    >
                      <Droplets size={12} className="text-amber-300" />
                      <span>{immersionOil ? 'Oil n=1.515: ON' : 'Apply Oil'}</span>
                    </button>
                  </div>
                </div>

                <select
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-xs font-semibold text-white outline-none focus:border-cyan-400 cursor-pointer"
                  value={currentSample.id}
                  onChange={(e) =>
                    setCurrentSample(SAMPLES.find((s) => s.id === e.target.value) || SAMPLES[0])
                  }
                >
                  {SAMPLES.map((s) => (
                    <option key={s.id} value={s.id} className="bg-[#0f172a] text-white">
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Revolving DIN Parfocal Nosepiece */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                    DIN Parfocal Nosepiece
                  </label>
                  <span className="text-[11px] font-mono text-cyan-300 font-bold">
                    {currentObjSpec.name}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {OBJECTIVES.map((obj) => {
                    const spec = OBJECTIVE_SPECS[obj];
                    const isSelected = objective === obj;
                    return (
                      <button
                        key={obj}
                        type="button"
                        onClick={() => setObjective(obj)}
                        className={cn(
                          'py-2 px-1.5 rounded-xl font-bold text-xs transition-all border flex flex-col items-center gap-0.5 cursor-pointer',
                          isSelected
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-900 text-slate-200 border-slate-800 hover:border-slate-600'
                        )}
                      >
                        <div className="flex items-center gap-1">
                          <span
                            className="w-2 h-2 rounded-full border border-black/40"
                            style={{ backgroundColor: spec.ringHex }}
                          />
                          <span className="text-sm font-extrabold">{obj}x</span>
                        </div>
                        <span
                          className={cn(
                            'text-[9.5px] font-mono',
                            isSelected ? 'text-slate-950/80 font-bold' : 'text-slate-400'
                          )}
                        >
                          NA {spec.na}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Coaxial Coarse & Fine Micrometer Focus Drive */}
              <div className="space-y-3 bg-[#080d18] p-3.5 rounded-xl border border-slate-800">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-300 flex items-center gap-1.5">
                      <Settings2 size={13} className="text-cyan-400" /> Coarse Focus Drive
                    </span>
                    <span className="font-mono text-cyan-300">{coarseFocus.toFixed(0)} / 100</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={coarseFocus}
                    onChange={(e) => setCoarseFocus(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-2 bg-slate-900 rounded-full appearance-none cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-300 flex items-center gap-1.5">
                      <Settings2 size={13} className="text-amber-300" /> Fine Micrometer (2 µm/div)
                    </span>
                    <span className="font-mono text-amber-300">
                      {fineFocus.toFixed(0)} / 100
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={fineFocus}
                    onChange={(e) => setFineFocus(Number(e.target.value))}
                    className="w-full accent-amber-400 h-2 bg-slate-900 rounded-full appearance-none cursor-pointer"
                  />
                </div>
              </div>

              {/* 4. Substage Abbe Condenser (Köhler Illumination Train) */}
              <div className="grid grid-cols-2 gap-2.5 bg-[#080d18] p-3.5 rounded-xl border border-slate-800">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-bold">Abbe Condenser</span>
                    <span className="font-mono text-cyan-300">{condenserHeight}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={condenserHeight}
                    onChange={(e) => setCondenserHeight(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 bg-slate-900 rounded-full appearance-none cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-300 font-bold">Aperture Iris</span>
                    <span className="font-mono text-amber-300">{condenserIris}% NA</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="1"
                    value={condenserIris}
                    onChange={(e) => setCondenserIris(Number(e.target.value))}
                    className="w-full accent-amber-400 h-1.5 bg-slate-900 rounded-full appearance-none cursor-pointer"
                  />
                </div>
              </div>

              {/* 5. Rheostat Illuminator & Coaxial X-Y Stage */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-2 bg-[#080d18] p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-300 flex items-center gap-1">
                      <Lightbulb size={12} className="text-amber-400" /> Illuminator
                    </span>
                    <span className="font-mono text-amber-300">{lightIntensity}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={lightIntensity}
                    onChange={(e) => setLightIntensity(Number(e.target.value))}
                    className="w-full accent-amber-400 h-1.5 bg-slate-900 rounded-full appearance-none cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5 bg-[#080d18] p-3 rounded-xl border border-slate-800">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-slate-300 flex items-center gap-1">
                      <Move size={12} className="text-cyan-400" /> X-Y Stage
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStageX(50);
                        setStageY(50);
                      }}
                      className="text-[10px] font-mono text-cyan-300 hover:underline cursor-pointer"
                    >
                      Center
                    </button>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={stageX}
                    onChange={(e) => setStageX(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 bg-slate-900 rounded-full appearance-none cursor-pointer"
                    title="Stage X Axis"
                  />
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={stageY}
                    onChange={(e) => setStageY(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-1.5 bg-slate-900 rounded-full appearance-none cursor-pointer"
                    title="Stage Y Axis"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== CONFIDENTIAL CASE FILE #103 DOSSIER MODAL ==================== */}
      <AnimatePresence>
        {showCaseFileModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
            onClick={() => setShowCaseFileModal(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-2xl border-2 border-amber-500/60 bg-[#0b1120] text-white p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-4"
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div>
                  <div className="inline-flex items-center gap-2 text-[11px] font-mono font-extrabold uppercase tracking-widest text-amber-300 bg-amber-500/15 border border-amber-500/40 px-2.5 py-0.5 rounded">
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>CONFIDENTIAL CASE FILE #103 • LAB 103 DOSSIER</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1.5">
                    Forensic Palynology, Trichology &amp; Limnology Trace Evidence Protocols
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCaseFileModal(false)}
                  className="p-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 space-y-2 text-xs text-slate-200 leading-relaxed">
                <div className="font-mono font-bold text-cyan-300 uppercase">
                  Investigator Mission Briefing:
                </div>
                <p>
                  Welcome to the ForenClue Optical Criminalistics Workstation. Your objective as a student forensic analyst is two-fold: first, complete the <strong>8-Part Compound Microscope Voice &amp; Animation Familiarization Tour</strong> so you understand every optical and mechanical control; second, execute the <strong>3 Accredited Laboratory Practicals</strong> mounted on the rear wall.
                </p>
              </div>

              {/* Phase 1 Checklist inside Case File */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-cyan-300">
                  <span>Phase 1: Microscope Subsystems ({masteredPartsCount}/8 Familiarized)</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {MICROSCOPE_PARTS.map((part) => {
                    const done = masteredParts[part.id];
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => {
                          setShowCaseFileModal(false);
                          handleSelectPart(part.id);
                        }}
                        className={cn(
                          'text-left p-2 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer',
                          done
                            ? 'bg-emerald-950/35 border-emerald-500/45 text-emerald-200'
                            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-400'
                        )}
                      >
                        <div className="font-mono text-[10px] opacity-75">
                          PART 0{part.partNumber} {done ? '✓' : ''}
                        </div>
                        <div className="truncate">{part.shortName}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Phase 2 Practicals inside Case File */}
              <div className="space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Phase 2: Wall Practical Projects
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {wallProjectSummaries.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => {
                        setShowCaseFileModal(false);
                        handleSelectProjectFromWall(proj.id);
                      }}
                      className="text-left p-3 rounded-xl border border-slate-800 bg-slate-900 hover:border-cyan-400 transition-colors cursor-pointer space-y-1"
                    >
                      <div className="text-[10px] font-mono font-bold text-cyan-300">
                        PROJECT 0{proj.projectNumber} ({proj.completedSteps}/{proj.totalSteps})
                      </div>
                      <div className="text-xs font-extrabold text-white">{proj.shortTitle}</div>
                      <div className="text-[10.5px] text-slate-400">{proj.discipline}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowCaseFileModal(false);
                    handleSelectPart(MICROSCOPE_PARTS[0].id);
                  }}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Launch 8-Part Voice Tour
                </button>
                <button
                  type="button"
                  onClick={() => setShowCaseFileModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-700 bg-slate-900 text-slate-200 hover:text-white text-xs font-bold cursor-pointer"
                >
                  Return to Bench
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== COMPREHENSIVE SCIENTIFIC MANUAL & POLLEN PHYSICS REFERENCE ==================== */}
      <article className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <header className="space-y-4 border-b border-black/10 dark:border-white/10 pb-8">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-info font-bold">
            <BookOpen size={15} />
            <span>ForenClue Virtual Laboratory Manual • SOP-MIC-101 &amp; SOP-PAL-103</span>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-heading font-black text-text-main tracking-tight leading-tight">
            Compound Brightfield Microscopy &amp; Forensic Palynology: Optical Physics, Mechanical Engineering &amp; Pollen Grain Analysis
          </h1>
          <p className="text-base sm:text-lg text-text-muted leading-relaxed">
            Compound brightfield microscopy is the foundational non-destructive analytical technique across Forensic Palynology, Trichology, Serology, and Limnology. This laboratory reference details the exact optical physics, mechanical engineering tolerances, and standard operating procedures governing Project 1 (Observation and Morphometric Analysis of Pollen Grains) and trace evidence examination.
          </p>
        </header>

        {/* Section 1: Project 1 Scientific Procedure — Forensic Palynology */}
        <section className="space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main">
            1. Project 1 Scientific Protocol: Observation &amp; Morphometric Analysis of Pollen Grains (Forensic Palynology)
          </h2>
          <p className="text-base text-text-muted leading-relaxed">
            Forensic palynology utilizes microscopic pollen grains and fern spores trapped in soil, footwear treads, vehicle air filters, clothing weave, and nasal passages as high-resolution geolocation biomarkers. Because the outer wall (<strong>exine</strong>) of a pollen grain is composed of <strong>sporopollenin</strong>—an oxidative cross-linked biopolymer of carotenoids and phenylpropanoids—it resists enzymatic decay, hydrochloric acid, and hydrofluoric acid over geological timescales.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-surface border border-black/10 dark:border-white/10 space-y-2.5">
              <h3 className="text-lg font-heading font-bold text-text-main">
                A. Chemical Extraction &amp; Erdtman Acetolysis
              </h3>
              <p className="text-sm text-text-muted leading-relaxed">
                Forensic soil exhibits first undergo deflocculation in <code className="font-mono">10% KOH</code>, silicate removal in <code className="font-mono">40% HF</code>, and <strong>Erdtman’s Acetolysis</strong> (<code className="font-mono">9:1</code> acetic anhydride <code className="font-mono">(CH₃CO)₂O</code> to concentrated sulfuric acid <code className="font-mono">H₂SO₄</code> at <code className="font-mono">90°C</code> for 3 minutes). Acetolysis strips away the cellulosic <em>intine</em> and protoplasmic contents while turning the sporopollenin exine a high-contrast golden amber (<code className="font-mono">n ≈ 1.530</code>). The washed pellet is mounted in glycerin jelly (<code className="font-mono">n = 1.470</code>) under a No. 1.5 borosilicate coverslip (<code className="font-mono">0.17 mm</code>).
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-surface border border-black/10 dark:border-white/10 space-y-2.5">
              <h3 className="text-lg font-heading font-bold text-text-main">
                B. Diagnostic Taxonomic Parameters at 400x–1000x
              </h3>
              <ul className="text-sm text-text-muted space-y-1.5 list-disc list-inside leading-relaxed">
                <li>
                  <strong>Size &amp; Polar/Equatorial Ratio (P/E):</strong> Measured via calibrated ocular micrometer (<code className="font-mono">1.0 µm/div</code> at 1000x) to classify oblate, spheroidal, or prolate symmetry.
                </li>
                <li>
                  <strong>Aperture Architecture:</strong> Number, position, and type of germination furrows (<em>colpi</em>) and pores (<em>pori</em>)—e.g., <em>tricolporate</em>.
                </li>
                <li>
                  <strong>Exine Stratification:</strong> Optical sectioning at 40x/100x resolves inner <em>nexine</em> from outer columned <em>sexine</em> (<em>columellae</em> + <em>tectum</em>).
                </li>
                <li>
                  <strong>Surface Sculpturing:</strong> Resolved under 100x oil-immersion (<code className="font-mono">NA 1.25</code>) as <em>echinate</em>, <em>reticulate</em>, <em>striate</em>, or <em>psilate</em>.
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section 2: Optical Physics & Engineering */}
        <section className="space-y-4">
          <h2 className="text-2xl font-heading font-bold text-text-main">
            2. Optical Physics &amp; Engineering of the Compound Brightfield Microscope
          </h2>
          <div className="rounded-xl border border-info/30 bg-info/5 p-5 font-mono text-xs sm:text-sm text-text-main space-y-2">
            <div className="font-bold text-info uppercase tracking-wider">
              Fundamental Equations of Forensic Optical Microscopy
            </div>
            <div>
              1. Abbe Diffraction Resolution Limit: &nbsp; d = (0.61 × λ) / NA_eff &nbsp;&nbsp; where &nbsp;&nbsp; NA = n × sin(θ)
            </div>
            <div>
              2. Snell’s Law Oil-Immersion Bridging: &nbsp; n_glass (1.515) × sin(θ_1) = n_medium × sin(θ_2) &nbsp; [θ_c (Glass→Air) = 41.3°]
            </div>
            <div>
              3. Axial Depth of Field (Optical Sectioning): &nbsp; DoF = (λ × n) / NA² + (n × e) / (M_total × NA)
            </div>
            <div>
              4. Two-Stage Conjugate Magnification: &nbsp; M_total = M_obj × M_ocular = (L_tube / f_obj) × (250 mm / f_ocular)
            </div>
          </div>
        </section>

        {/* Section 3: Academic References */}
        <section className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10">
          <h2 className="text-xl font-heading font-bold text-text-main flex items-center gap-2">
            <FileText size={18} className="text-info" />
            <span>Academic References &amp; Forensic Laboratory Manuals</span>
          </h2>
          <ol className="list-decimal list-inside space-y-2 text-xs sm:text-sm text-text-muted bg-surface p-6 rounded-2xl border border-black/10 dark:border-white/10">
            <li>
              Mildenhall, D. C., Wiltshire, P. E. J., &amp; Bryant, V. M. (2006). <em>Forensic Palynology: Why Do It and How It Works</em>. Forensic Science International, 163(3), 163–172.
            </li>
            <li>
              Erdtman, G. (1960). <em>The Acetolysis Method: A Revised Description</em>. Svensk Botanisk Tidskrift, 54, 561–564.
            </li>
            <li>
              Murphy, D. B., &amp; Davidson, M. W. (2012). <em>Fundamentals of Light Microscopy and Electronic Imaging</em> (2nd Ed.). Wiley-Blackwell.
            </li>
            <li>
              Deedrick, D. W., &amp; Koch, S. L. (2004). <em>Microscopy of Hair Part 1 &amp; 2: A Practical Guide and Manual for Human and Animal Hairs</em>. Forensic Science Communications, FBI Laboratory.
            </li>
          </ol>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/simulations"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-black/10 dark:border-white/10 text-xs font-bold text-text-main hover:border-info hover:text-info transition-colors"
            >
              <span>Return to 3D Virtual Laboratory HQ</span>
            </Link>
            <Link
              to="/simulations/spectrophotometer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-black/10 dark:border-white/10 text-xs font-bold text-text-main hover:border-warning hover:text-warning transition-colors"
            >
              <span>Switch to UV-Vis Spectrophotometer Lab (LAB 104)</span>
            </Link>
          </div>
        </section>
      </article>
    </div>
  );
}
