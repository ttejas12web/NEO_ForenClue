import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Microscope, Columns3, Beaker, ArrowRight, Eye, BookOpen, CheckCircle2, Building2, LayoutGrid, Terminal } from 'lucide-react';
import { SEO } from '@/components/layout/SEO';
import { ForenClueOffice3D } from '@/components/laboratory/ForenClueOffice3D';

const SIMULATIONS = [
  {
    id: 'stereo_microscope',
    roomCode: 'LAB 101 • WEST WING',
    title: 'Forensic Stereo Zoom Microscope',
    description: 'Examine surface topology and forensic trace evidence under continuous 3D stereoscopic zoom magnification (0.7x to 4.5x) with dual incident and transmitted illumination.',
    icon: Eye,
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    path: '/simulations/stereo-microscope'
  },
  {
    id: 'comparison_microscope',
    roomCode: 'LAB 102 • WEST WING',
    title: 'Forensic Comparison Microscope',
    description: 'Perform split-screen side-by-side microscopic comparison of evidence vs control samples including fired bullet striations, cartridge breechface marks, and textile fibers.',
    icon: Columns3,
    color: 'text-amber-400',
    bg: 'bg-amber-500/10',
    path: '/simulations/comparison-microscope'
  },
  {
    id: 'microscope',
    roomCode: 'LAB 103 • EAST WING',
    title: 'Virtual Compound Microscope',
    description: 'Explore various microscopic samples using a compound optical system featuring dual-stage magnification (4x, 10x, 40x, 100x objective lenses) in interactive 3D with a complete trichology & diatom lab manual.',
    icon: Microscope,
    color: 'text-info',
    bg: 'bg-info/10',
    path: '/simulations/microscope'
  },
  {
    id: 'spectrophotometer',
    roomCode: 'LAB 104 • EAST WING',
    title: 'UV-Vis Spectrophotometer',
    description: 'Perform hands-on virtual experiments to analyze absorbance and concentration of forensic samples using the Beer-Lambert Law, complete with a full analytical chemistry manual.',
    icon: Beaker,
    color: 'text-warning',
    bg: 'bg-warning/10',
    path: '/simulations/spectrophotometer'
  },
  {
    id: 'digital_forensics',
    roomCode: 'LAB 105 • DIGITAL FORENSICS WING',
    title: 'Digital Forensics Lab (Tracebase DFIR)',
    description: 'Master progressive guided cyber forensics rooms covering PCAP traffic timelines, Windows event & registry artifacts, memory snapshots, and the interactive Cold Boot 3D hardware room.',
    icon: Terminal,
    color: 'text-sky-400',
    bg: 'bg-sky-500/10',
    path: '/simulations/digital-forensics'
  }
];

export default function Simulations() {
  const [viewMode, setViewMode] = useState<'3d' | 'grid'>('3d');

  return (
    <div className="container mx-auto px-4 py-12 max-w-7xl space-y-12">
      <SEO
        title="3D Virtual Forensic Science Labs & Simulators"
        description="Explore the 3D ForenClue Headquarters and walk into dedicated virtual forensic laboratories including Stereo Microscope, Comparison Microscope, Compound Microscope, UV-Vis Spectrophotometer, and Digital Forensics Lab rooms."
        keywords="virtual forensic lab, 3d forenclue office, 3d microscope simulator, spectrophotometer lab simulation, digital forensics virtual lab, comparison microscope ballistics, stereo microscope forensics, forenclue simulations"
        canonicalPath="/simulations"
        type="collection"
        pageType="CollectionPage"
        image="https://forenclue.in/og/simulations.png"
        breadcrumbs={[
          { name: 'Home', path: '/' },
          { name: 'Virtual Laboratory', path: '/simulations' },
        ]}
        customSchema={[
          {
            '@type': 'ItemList',
            name: 'ForenClue 3D Virtual Forensic Laboratory Simulators',
            itemListElement: SIMULATIONS.map((sim, index) => ({
              '@type': 'ListItem',
              position: index + 1,
              name: sim.title,
              url: `https://forenclue.in${sim.path}`,
            })),
          },
        ]}
      />

      {viewMode === '3d' ? (
        <ForenClueOffice3D
          fullViewport
          onSwitchToDirectory={() => setViewMode('grid')}
        />
      ) : (
        <>
          <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3 max-w-3xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-info font-bold">
                <BookOpen size={15} />
                <span>3D ForenClue Headquarters &amp; Analytical Instrumentation Wing</span>
              </div>
              <h1 className="text-3xl md:text-5xl font-black uppercase tracking-widest text-text-main">
                3D Virtual <span className="text-info">Laboratory</span>
              </h1>
              <p className="text-text-muted text-sm sm:text-base leading-relaxed">
                Walk through the full-screen 3D ForenClue Executive Office or directly launch any of the five laboratory rooms below—{' '}
                <strong className="text-text-main">Stereo Microscope</strong>,{' '}
                <strong className="text-text-main">Comparison Microscope</strong>,{' '}
                <strong className="text-text-main">Compound Microscope</strong>,{' '}
                <strong className="text-text-main">UV-Vis Spectrophotometer</strong>, and{' '}
                <strong className="text-text-main">Digital Forensics Lab</strong>.
              </p>
            </div>

            <div className="inline-flex items-center rounded-2xl border border-black/10 dark:border-white/10 bg-surface p-1.5 self-start lg:self-auto shadow-md">
              <button
                type="button"
                onClick={() => setViewMode('3d')}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all bg-info text-slate-950 shadow hover:opacity-90 cursor-pointer"
              >
                <Building2 size={15} />
                Enter Full-Screen 3D Office
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all text-text-main cursor-pointer"
              >
                <LayoutGrid size={15} />
                Direct Room Directory
              </button>
            </div>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {SIMULATIONS.map((sim) => {
          const Icon = sim.icon;
          return (
            <Link 
              key={sim.id}
              to={sim.path}
              className="bg-surface border border-black/10 dark:border-white/10 rounded-2xl p-8 hover:bg-surface-hover hover:border-warning/40 transition-all group flex flex-col items-start shadow-lg"
            >
              <div className="flex items-center justify-between w-full mb-5">
                <div className={`p-4 rounded-2xl ${sim.bg} ${sim.color} group-hover:scale-110 transition-transform`}>
                  <Icon size={34} strokeWidth={1.75} />
                </div>
                <span className={`text-xs font-mono font-bold uppercase tracking-widest px-3 py-1 rounded-lg ${sim.bg} ${sim.color}`}>
                  {sim.roomCode}
                </span>
              </div>
              <h2 className="text-xl md:text-2xl font-black tracking-wider text-text-main mb-3 uppercase">
                {sim.title}
              </h2>
              <p className="text-text-muted leading-relaxed mb-8 flex-1 text-sm md:text-base">
                {sim.description}
              </p>
              <div className={`flex items-center gap-2 font-bold uppercase tracking-widest text-sm ${sim.color} group-hover:gap-4 transition-all`}>
                Start Simulation &amp; Read Lab Manual <ArrowRight size={16} />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Educational Overview of Virtual Forensic Instrumentation */}
      <article className="rounded-2xl border border-black/10 dark:border-white/10 bg-surface p-6 sm:p-10 space-y-6">
        <h2 className="text-2xl font-heading font-bold text-text-main">
          Laboratory Methodology &amp; Curriculum Integration
        </h2>
        <p className="text-sm sm:text-base text-text-muted leading-relaxed">
          In university forensic science programs (B.Sc. and M.Sc. Forensic Science) and national competitive examinations (UGC-NET Paper II Code 82 and FACT), practical familiarity with optical and spectroscopic instrumentation is essential. Each ForenClue virtual workstation simulates authentic physical controls—including coarse/fine focal depth-of-field physics, dual-stage optical magnification, cuvette blank zeroing, and monochromator wavelength scanning—paired with comprehensive written laboratory guides covering mathematical principles, ISO/IEC 17025 calibration protocols, and court admissibility criteria.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="flex items-start gap-3 text-sm text-text-main">
            <CheckCircle2 size={18} className="text-info shrink-0 mt-0.5" />
            <span><strong>Optical Microscopy Suite:</strong> Abbe resolution limit, Köhler illumination, trichological Medullary Index, diatom acid digestion, and split-field ballistic striation matching.</span>
          </div>
          <div className="flex items-start gap-3 text-sm text-text-main">
            <CheckCircle2 size={18} className="text-warning shrink-0 mt-0.5" />
            <span><strong>Analytical Spectrophotometry:</strong> Beer-Lambert Law quantitative derivation, Holmium Oxide wavelength verification, CO-oximetry, and questioned ink dye profiling.</span>
          </div>
          <div className="flex items-start gap-3 text-sm text-text-main">
            <CheckCircle2 size={18} className="text-cyan-400 shrink-0 mt-0.5" />
            <span><strong>Digital &amp; Cyber Forensics:</strong> Hardware write blocking, cryptographic parity, NTFS $MFT &amp; email headers, Volatility memory dumps, SQLite WAL, and PCAP entropy.</span>
          </div>
        </div>
      </article>
        </>
      )}
    </div>
  );
}
