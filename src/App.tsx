import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowDown, Check, Grid2X2, ShieldAlert, Square, X } from 'lucide-react';
import { CURATED_WORKS } from './data/curatedWorks';
import { GalleryChapter, PortraitWork } from './types/gallery';
import {
  fetchLiveGallery,
  getStorageRuntimeInfo,
  loadStoredSubmissions,
  saveStoredSubmissions,
} from './services/storageAdapter';
import { Navbar } from './components/Navbar';
import { PolaroidCard } from './components/PolaroidCard';
import { LightboxModal } from './components/LightboxModal';
import { SubmissionModal } from './components/SubmissionModal';
import { ArchitectureSection } from './components/ArchitectureSection';
import { CuratorDrawer } from './components/CuratorDrawer';

type FilterOption = 'All Works' | GalleryChapter | 'Pending Review';

const CHAPTER_FILTERS: ('All Works' | GalleryChapter)[] = [
  'All Works',
  'After Dark',
  'Light & Shadow',
  'Reflections',
  'Erotica',
];

export default function App() {
  const runtime = getStorageRuntimeInfo();
  const isLiveAws = runtime.mode === 'aws-s3';

  const [liveWorks, setLiveWorks] = useState<PortraitWork[]>([]);
  const [liveLoading, setLiveLoading] = useState(isLiveAws);
  const [userSubmissions, setUserSubmissions] = useState<PortraitWork[]>(() =>
    isLiveAws ? [] : loadStoredSubmissions()
  );
  const [activeFilter, setActiveFilter] = useState<FilterOption>('All Works');
  const [layoutMode, setLayoutMode] = useState<'gallery' | 'focus'>('gallery');
  const [selectedWorkId, setSelectedWorkId] = useState<string | null>(null);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);
  const [isCuratorOpen, setIsCuratorOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const refreshLiveGallery = useCallback(async () => {
    if (!isLiveAws) return;
    setLiveLoading(true);
    try {
      const remoteItems = await fetchLiveGallery();
      setLiveWorks(remoteItems);
    } catch {
      // Keep graceful fallback to curated showcase works if backend is unreachable
    } finally {
      setLiveLoading(false);
    }
  }, [isLiveAws]);

  useEffect(() => {
    if (isLiveAws) {
      void refreshLiveGallery();
    }
  }, [isLiveAws, refreshLiveGallery]);

  useEffect(() => {
    if (!isLiveAws) {
      saveStoredSubmissions(userSubmissions);
    }
  }, [isLiveAws, userSubmissions]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4800);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const curatedWorks = useMemo(() => {
    if (isLiveAws) {
      return liveWorks.length > 0 ? liveWorks : CURATED_WORKS;
    }
    const publishedSubmissions = userSubmissions.filter((item) => item.status === 'curated');
    return [...publishedSubmissions, ...CURATED_WORKS];
  }, [isLiveAws, liveWorks, userSubmissions]);

  const pendingWorks = useMemo(
    () => userSubmissions.filter((item) => item.status === 'pending'),
    [userSubmissions]
  );

  const visibleWorks = useMemo(() => {
    if (activeFilter === 'Pending Review') return pendingWorks;
    if (activeFilter === 'All Works') return curatedWorks;
    return curatedWorks.filter((work) => work.chapter === activeFilter);
  }, [activeFilter, curatedWorks, pendingWorks]);

  const selectedIndex = useMemo(
    () => visibleWorks.findIndex((work) => work.id === selectedWorkId),
    [visibleWorks, selectedWorkId]
  );

  const selectedWork = selectedIndex >= 0 ? visibleWorks[selectedIndex] : null;
  const featuredWork = curatedWorks[0] ?? CURATED_WORKS[0];
  const nextSequenceNumber = 15 + userSubmissions.length;

  const handleSubmitted = (work: PortraitWork) => {
    if (isLiveAws) {
      setToastMessage(
        `${work.archiveNumber} safely received in our private vault for curator review.`
      );
      return;
    }

    setUserSubmissions((prev) => [work, ...prev]);

    if (work.status === 'curated') {
      setActiveFilter('All Works');
      setToastMessage(`${work.archiveNumber} framed and added to the gallery wall.`);
      const galleryEl = document.getElementById('gallery');
      galleryEl?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      setActiveFilter('Pending Review');
      setToastMessage(`${work.archiveNumber} received in the Curator Review Queue.`);
    }
  };

  const handleApprovePending = (id: string) => {
    setUserSubmissions((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'curated' } : item))
    );
    setToastMessage('Portrait approved and moved to the curated gallery.');
    if (pendingWorks.length <= 1) {
      setActiveFilter('All Works');
    }
  };

  const handleDeleteSubmission = (id: string) => {
    setUserSubmissions((prev) => prev.filter((item) => item.id !== id));
    if (selectedWorkId === id) {
      setSelectedWorkId(null);
    }
    setToastMessage('Prototype submission removed from local archive.');
  };

  const handlePrevWork = () => {
    if (visibleWorks.length === 0 || selectedIndex < 0) return;
    const prevIdx = (selectedIndex - 1 + visibleWorks.length) % visibleWorks.length;
    setSelectedWorkId(visibleWorks[prevIdx].id);
  };

  const handleNextWork = () => {
    if (visibleWorks.length === 0 || selectedIndex < 0) return;
    const nextIdx = (selectedIndex + 1) % visibleWorks.length;
    setSelectedWorkId(visibleWorks[nextIdx].id);
  };

  return (
    <div id="top" className="min-h-screen bg-[#070709] text-[#F1EFEA]">
      <Navbar onOpenSubmit={() => setIsSubmitOpen(true)} />

      <main>
        {/* Hero Exhibition Opening */}
        <section className="relative overflow-hidden pb-16 pt-14 sm:pb-24 sm:pt-20 lg:pt-24">
          {/* Restrained atmospheric lilac ambient glow (subtle darkroom light leak) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-1/4 h-[420px] w-[420px] rounded-full bg-[#C8A2C8]/[0.05] blur-[120px]"
          />

          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-14">
              {/* Left Typographic Column */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7"
              >
                <p className="text-xs font-medium tracking-wide text-[#C8A2C8]">
                  Est. 2016 · Tenth Anniversary Archival Edition
                </p>

                <h1 className="mt-4 max-w-2xl font-display text-[clamp(2.5rem,5vw,4.25rem)] font-normal leading-[1.06] tracking-tight text-[#F6F4EF]">
                  Quiet portraits of modern digital intimacy.
                </h1>

                <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#B2AEBA] sm:text-base">
                  The Lilac Project is an anonymous photography archive exploring how we see
                  ourselves in private light. Contributors submit unguarded self-portraits that are
                  stripped of identifying metadata and curated behind warm Polaroid borders.
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => setIsSubmitOpen(true)}
                    className="min-h-[44px] rounded-md bg-[#C8A2C8] px-6 py-2.5 text-sm font-semibold tracking-wide text-[#100D12] transition-all duration-200 hover:bg-[#DFC7E2] active:scale-[0.98] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC7E2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070709]"
                  >
                    Submit a Portrait
                  </button>

                  <a
                    href="#gallery"
                    className="inline-flex min-h-[44px] items-center gap-2 text-sm text-[#D6D2DC] transition-colors duration-200 hover:text-[#F6F4EF] whitespace-nowrap"
                  >
                    <span>Explore the Gallery</span>
                    <ArrowDown className="h-4 w-4 text-[#C8A2C8]" aria-hidden="true" />
                  </a>
                </div>

                {/* Clear, non-intrusive 18+ Submission Notice */}
                <div className="mt-10 flex items-start gap-3 border-t border-white/[0.08] pt-6 text-xs leading-relaxed text-[#A39EAC] sm:text-[13px]">
                  <ShieldAlert
                    className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A2C8]"
                    aria-hidden="true"
                  />
                  <p>
                    <span className="font-medium text-[#EAE6EE]">18+ Submission Notice:</span> All
                    submissions must be sent by individuals 18 years of age or older. Hidden
                    location and camera details are wiped automatically before review.
                  </p>
                </div>
              </motion.div>

              {/* Right Focal Anchor: Featured Archival Polaroid */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.75, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto w-full max-w-[360px] lg:col-span-5 lg:max-w-[390px]"
              >
                <button
                  type="button"
                  onClick={() => setSelectedWorkId(featuredWork.id)}
                  className="group block w-full rotate-[1.4deg] cursor-pointer text-left transition-transform duration-300 ease-out hover:rotate-0 hover:-translate-y-1.5 focus-visible:rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8] focus-visible:ring-offset-4 focus-visible:ring-offset-[#070709]"
                  aria-label={`Inspect featured portrait ${featuredWork.archiveNumber}`}
                >
                  <div className="polaroid-paper rounded-[3px] p-3.5 pb-7 sm:p-4 sm:pb-8">
                    <div className="polaroid-aperture relative aspect-square w-full overflow-hidden bg-[#151419]">
                      <img
                        src={featuredWork.imageUrl}
                        alt={`Featured archival portrait ${featuredWork.archiveNumber} — ${featuredWork.caption}`}
                        referrerPolicy="no-referrer"
                        style={{
                          transform: `scale(${featuredWork.imageScale ?? 1})`,
                          transformOrigin: featuredWork.imageOrigin ?? '50% 50%',
                        }}
                        className="h-full w-full object-cover transition-transform duration-500 ease-out"
                      />
                      <div
                        aria-hidden="true"
                        className="film-vignette pointer-events-none absolute inset-0"
                      />
                    </div>
                    <div className="mt-4 px-1">
                      <p
                        className={`text-[#1F1C22] ${
                          featuredWork.quoteStyle === 'typewriter'
                            ? 'font-mono text-xs leading-relaxed tracking-tight'
                            : featuredWork.quoteStyle === 'serif'
                              ? 'font-display text-xl not-italic leading-snug'
                              : 'font-display text-xl italic leading-snug'
                        }`}
                      >
                        “{featuredWork.caption}”
                      </p>
                      {featuredWork.quoteAttribution && (
                        <p className="mt-1 text-right font-display text-xs italic text-[#5B5560]">
                          — {featuredWork.quoteAttribution}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center justify-between border-t border-[#1C1A1E]/10 pt-2.5 text-[11px] text-[#5B5560]">
                        <span className="font-mono tabular-nums">
                          {featuredWork.archiveNumber} · {featuredWork.locationLabel}
                        </span>
                        <span className="font-medium text-[#6E5973]">Featured Print</span>
                      </div>
                    </div>
                  </div>
                </button>
              </motion.div>
            </div>

            {/* Full-width archival index row below the split */}
            <div className="mt-16 grid grid-cols-2 gap-6 border-y border-white/[0.08] py-6 sm:mt-20 lg:grid-cols-4">
              <div>
                <p className="text-xs text-[#8E8997]">Curated Prints</p>
                <p className="mt-1 font-mono text-lg text-[#F4F2ED] tabular-nums">
                  {String(curatedWorks.length).padStart(2, '0')} Exhibited
                </p>
              </div>
              <div>
                <p className="text-xs text-[#8E8997]">Archive Span</p>
                <p className="mt-1 font-mono text-lg text-[#F4F2ED] tabular-nums">2016 — 2026</p>
              </div>
              <div>
                <p className="text-xs text-[#8E8997]">Contributor Policy</p>
                <p className="mt-1 text-base font-medium text-[#F4F2ED]">18+ Anonymous Only</p>
              </div>
              <div>
                <p className="text-xs text-[#8E8997]">Photo Privacy</p>
                <p className="mt-1 text-base font-medium text-[#F4F2ED]">EXIF & GPS Wiped</p>
              </div>
            </div>
          </div>
        </section>

        {/* Curated Polaroid Gallery */}
        <section id="gallery" className="py-16 sm:py-24" aria-labelledby="gallery-heading">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-8 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#C8A2C8]">
                  Exhibition Wall
                </p>
                <h2
                  id="gallery-heading"
                  className="mt-2 font-display text-3xl font-normal text-[#F5F2EC] sm:text-4xl"
                >
                  Curated Polaroid Archive
                </h2>
              </div>

              {/* Interactive filter tabs & view selector */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div
                  role="tablist"
                  aria-label="Filter gallery by chapter"
                  className="flex flex-wrap items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111115] p-1"
                >
                  {CHAPTER_FILTERS.map((chapter) => {
                    const isActive = activeFilter === chapter;
                    return (
                      <button
                        key={chapter}
                        role="tab"
                        type="button"
                        aria-selected={isActive}
                        onClick={() => setActiveFilter(chapter)}
                        className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8] ${
                          isActive
                            ? 'bg-[#C8A2C8] text-[#100D12]'
                            : 'text-[#A8A3B1] hover:text-[#F4F2ED]'
                        }`}
                      >
                        {chapter}
                      </button>
                    );
                  })}

                  {pendingWorks.length > 0 && (
                    <button
                      role="tab"
                      type="button"
                      aria-selected={activeFilter === 'Pending Review'}
                      onClick={() => setActiveFilter('Pending Review')}
                      className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8] ${
                        activeFilter === 'Pending Review'
                          ? 'bg-[#C8A2C8] text-[#100D12]'
                          : 'text-[#DFC7E2] hover:text-white'
                      }`}
                    >
                      Pending Review ({pendingWorks.length})
                    </button>
                  )}
                </div>

                {/* Wall vs Focus View Toggle */}
                <div
                  aria-label="Gallery view layout"
                  className="hidden items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111115] p-1 sm:flex"
                >
                  <button
                    type="button"
                    onClick={() => setLayoutMode('gallery')}
                    aria-label="Gallery grid view"
                    aria-pressed={layoutMode === 'gallery'}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors duration-150 ${
                      layoutMode === 'gallery'
                        ? 'bg-white/10 text-[#F4F2ED]'
                        : 'text-[#8E8997] hover:text-[#D6D2DC]'
                    }`}
                  >
                    <Grid2X2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayoutMode('focus')}
                    aria-label="Single focus column view"
                    aria-pressed={layoutMode === 'focus'}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md transition-colors duration-150 ${
                      layoutMode === 'focus'
                        ? 'bg-white/10 text-[#F4F2ED]'
                        : 'text-[#8E8997] hover:text-[#D6D2DC]'
                    }`}
                  >
                    <Square className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Polaroid Grid with smooth fade transitions */}
            <div className="mt-12 sm:mt-16">
              {liveLoading ? (
                <div className="rounded-lg border border-white/[0.08] bg-[#0D0D11] px-6 py-16 text-center">
                  <p className="font-display text-2xl italic text-[#EAE6EE]">
                    Developing curated prints…
                  </p>
                </div>
              ) : visibleWorks.length === 0 ? (
                <div className="rounded-lg border border-white/[0.08] bg-[#0D0D11] px-6 py-16 text-center">
                  <p className="font-display text-2xl italic text-[#EAE6EE]">
                    No portraits in this chapter yet.
                  </p>
                  <p className="mt-2 text-sm text-[#9D98A6]">
                    Contribute the first anonymous Polaroid to open this quiet chapter.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsSubmitOpen(true)}
                    className="mt-6 min-h-[42px] rounded-md bg-[#C8A2C8] px-5 py-2 text-xs font-semibold text-[#100D12] transition-colors hover:bg-[#DFC7E2]"
                  >
                    Submit Portrait
                  </button>
                </div>
              ) : (
                <motion.div
                  layout
                  className={
                    layoutMode === 'focus'
                      ? 'flex flex-col gap-16'
                      : 'grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-12 lg:gap-y-16'
                  }
                >
                  <AnimatePresence mode="popLayout">
                    {visibleWorks.map((work, index) => (
                      <div key={work.id} className="flex flex-col items-center">
                        <PolaroidCard
                          work={work}
                          index={index}
                          layoutMode={layoutMode}
                          onSelect={(selected) => setSelectedWorkId(selected.id)}
                        />

                        {activeFilter === 'Pending Review' && (
                          <div className="mt-5 flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleApprovePending(work.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#C8A2C8] px-4 py-2 text-xs font-semibold text-[#100D12] transition-colors hover:bg-[#DFC7E2] whitespace-nowrap"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Approve to Gallery
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubmission(work.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/15 px-4 py-2 text-xs font-medium text-[#D6D2DC] transition-colors hover:border-white/30 hover:text-white whitespace-nowrap"
                            >
                              <X className="h-3.5 w-3.5" aria-hidden="true" />
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          </div>
        </section>

        {/* Curatorial Monograph Essay */}
        <section
          id="curatorial-note"
          className="border-t border-white/[0.08] py-20 sm:py-28"
          aria-labelledby="curatorial-heading"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <p className="text-xs font-medium tracking-wide text-[#C8A2C8]">
                  Curatorial Statement
                </p>
                <h2
                  id="curatorial-heading"
                  className="mt-3 font-display text-3xl font-normal leading-tight text-[#F5F2EC] sm:text-4xl"
                >
                  A decade later, what remains intimate?
                </h2>
              </div>

              <div className="space-y-5 text-sm leading-relaxed text-[#B5B0BD] sm:text-base lg:col-span-7">
                <p>
                  Ten years ago, The Lilac Project began as a quiet counter-gesture to social feeds
                  optimized for spectacle. People sent self-portraits taken in unguarded hours—by
                  lamp light, behind steamed glass, in the soft blue glow of a late-night screen—
                  without attaching their names, bios, or follower counts.
                </p>
                <p>
                  Once curated, every photograph is placed inside a tactile Polaroid border. That
                  simple paper margin slows the eye down. Instead of scrolling past a face in a
                  fraction of a second, the viewer pauses as though holding a single physical print
                  entrusted to them by a stranger.
                </p>
                <p className="font-display text-xl italic text-[#EAE6EE]">
                  “Anonymity does not erase presence—it gives tenderness room to breathe.”
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Submission Guidelines & Mandatory 18+ Policy */}
        <section
          id="guidelines"
          className="border-t border-white/[0.08] bg-[#0B0B0F] py-20 sm:py-28"
          aria-labelledby="guidelines-heading"
        >
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-xs font-medium tracking-wide text-[#C8A2C8]">
                Participation & Safeguards
              </p>
              <h2
                id="guidelines-heading"
                className="mt-3 font-display text-3xl font-normal text-[#F5F2EC] sm:text-4xl"
              >
                Guidelines for anonymous contributors
              </h2>
            </div>

            <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
              <div className="border-t border-white/[0.1] pt-6">
                <span className="font-mono text-xs text-[#C8A2C8] tabular-nums">01.</span>
                <h3 className="mt-3 font-display text-2xl font-normal text-[#F5F2EC]">
                  Strictly 18 Years & Older
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A8A3B1]">
                  All submissions must be sent by individuals 18 years of age or older. Contributors
                  must attest to their age and confirm they are the sole subject of the photograph
                  before upload is permitted.
                </p>
              </div>

              <div className="border-t border-white/[0.1] pt-6">
                <span className="font-mono text-xs text-[#C8A2C8] tabular-nums">02.</span>
                <h3 className="mt-3 font-display text-2xl font-normal text-[#F5F2EC]">
                  Protected Anonymity
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A8A3B1]">
                  No account, email address, or social handle is requested. All EXIF camera tags and
                  location coordinates are stripped inside your browser before transmission so each
                  portrait stands solely on its quiet honesty.
                </p>
              </div>

              <div className="border-t border-white/[0.1] pt-6">
                <span className="font-mono text-xs text-[#C8A2C8] tabular-nums">03.</span>
                <h3 className="mt-3 font-display text-2xl font-normal text-[#F5F2EC]">
                  Curated Polaroid Framing
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#A8A3B1]">
                  Selected photographs are gently toned and displayed inside archival Polaroid
                  borders alongside an optional single-line margin note, preserving a cohesive
                  darkroom rhythm across every device.
                </p>
              </div>
            </div>

            <div className="mt-14 flex flex-col items-start justify-between gap-6 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center">
              <p className="max-w-xl text-sm text-[#B5B0BD]">
                Ready to add a quiet frame to the collection? Preview your Polaroid crop and tone
                before submitting.
              </p>
              <button
                type="button"
                onClick={() => setIsSubmitOpen(true)}
                className="min-h-[44px] rounded-md bg-[#C8A2C8] px-6 py-2.5 text-sm font-semibold text-[#100D12] transition-colors duration-200 hover:bg-[#DFC7E2] whitespace-nowrap shrink-0"
              >
                Open Submission Studio
              </button>
            </div>
          </div>
        </section>

        {/* AWS Cloud Infrastructure & Security Compliance */}
        <ArchitectureSection />
      </main>

      {/* Restrained Editorial Footer */}
      <footer className="border-t border-white/[0.08] bg-[#060608] py-12">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-5 sm:px-8 md:flex-row md:items-end">
          <div>
            <p className="font-display text-2xl font-normal text-[#F4F2ED]">The Lilac Project</p>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#8E8997]">
              An anonymous visual archive exploring modern digital intimacy. All submissions must be
              sent by individuals 18 years of age or older.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#9D98A6]">
            <a href="#gallery" className="transition-colors hover:text-[#F4F2ED]">
              Gallery
            </a>
            <a href="#curatorial-note" className="transition-colors hover:text-[#F4F2ED]">
              Curatorial Note
            </a>
            <a href="#guidelines" className="transition-colors hover:text-[#F4F2ED]">
              18+ Guidelines
            </a>
            <a href="#privacy" className="transition-colors hover:text-[#F4F2ED]">
              Privacy & Safety
            </a>
            <button
              type="button"
              onClick={() => setIsCuratorOpen(true)}
              className="cursor-pointer transition-colors hover:text-[#DFC7E2]"
            >
              Curator Access
            </button>
            <span aria-hidden="true" className="text-white/20">
              ·
            </span>
            <span className="font-mono tabular-nums">© 2016–2026</span>
          </div>
        </div>
      </footer>

      {/* Darkroom Fullscreen Lightbox */}
      <LightboxModal
        work={selectedWork}
        totalCount={visibleWorks.length}
        currentIndex={selectedIndex}
        onClose={() => setSelectedWorkId(null)}
        onPrev={handlePrevWork}
        onNext={handleNextWork}
        onDeleteSubmission={handleDeleteSubmission}
      />

      {/* Anonymous 18+ Submission Studio */}
      <SubmissionModal
        isOpen={isSubmitOpen}
        nextSequenceNumber={nextSequenceNumber}
        onClose={() => setIsSubmitOpen(false)}
        onSubmitted={handleSubmitted}
      />

      {/* Cognito-Protected Curator Review Studio */}
      <CuratorDrawer
        isOpen={isCuratorOpen}
        localPendingWorks={pendingWorks}
        onClose={() => setIsCuratorOpen(false)}
        onApproveLocal={handleApprovePending}
        onDeleteLocal={handleDeleteSubmission}
        onLiveGalleryUpdated={refreshLiveGallery}
      />

      {/* Smooth Fade Notification Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-md border border-[#C8A2C8]/30 bg-[#141219]/95 px-4 py-3 text-xs text-[#F1EFEA] shadow-2xl backdrop-blur-md"
          >
            <span>{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label="Dismiss notification"
              className="ml-auto inline-flex h-7 w-7 items-center justify-center rounded text-[#A8A3B1] hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
