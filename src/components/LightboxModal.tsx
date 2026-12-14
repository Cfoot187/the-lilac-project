import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ShieldCheck, Trash2, X } from 'lucide-react';
import { PortraitWork } from '../types/gallery';

interface LightboxModalProps {
  work: PortraitWork | null;
  totalCount: number;
  currentIndex: number;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDeleteSubmission?: (id: string) => void;
}

export function LightboxModal({
  work,
  totalCount,
  currentIndex,
  onClose,
  onPrev,
  onNext,
  onDeleteSubmission,
}: LightboxModalProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [work?.id]);

  useEffect(() => {
    if (!work) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') onPrev();
      if (event.key === 'ArrowRight') onNext();
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [work, onClose, onPrev, onNext]);

  return (
    <AnimatePresence>
      {work && (
        <motion.div
          key="lightbox-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label={`Viewing ${work.archiveNumber}`}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040406]/92 p-4 backdrop-blur-md sm:p-8"
        >
          <motion.div
            key={work.id}
            initial={{ opacity: 0, scale: 0.985, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.985, y: 8 }}
            transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-lg border border-white/[0.09] bg-[#0D0D11] p-5 sm:p-8 lg:p-10"
          >
            {/* Top utility bar */}
            <div className="mb-6 flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div className="flex items-center gap-2.5 text-xs text-[#9D98A6]">
                <span className="font-mono text-[#E7E3EC] tabular-nums">{work.archiveNumber}</span>
                <span aria-hidden="true">·</span>
                <span>{work.chapter}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {currentIndex + 1} / {totalCount}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {totalCount > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={onPrev}
                      aria-label="Previous portrait"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.08] text-[#CBC7D1] transition-colors duration-150 hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={onNext}
                      aria-label="Next portrait"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.08] text-[#CBC7D1] transition-colors duration-150 hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close viewer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.08] text-[#CBC7D1] transition-colors duration-150 hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Split monograph layout: Polaroid left, Curatorial record right */}
            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="mx-auto w-full max-w-md lg:col-span-6">
                <div className="polaroid-paper rounded-[3px] p-4 pb-8 sm:p-5 sm:pb-10">
                  <div className="polaroid-aperture relative aspect-square w-full overflow-hidden bg-[#141317]">
                    {!imageError ? (
                      <img
                        src={work.imageUrl}
                        alt={`Anonymous self-portrait ${work.archiveNumber} — ${work.caption}`}
                        referrerPolicy="no-referrer"
                        onError={() => setImageError(true)}
                        style={{
                          transform: `scale(${work.imageScale ?? 1})`,
                          transformOrigin: work.imageOrigin ?? '50% 50%',
                        }}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#18161E] p-6 text-center font-display text-lg italic text-[#E7E3EC]">
                        {work.archiveNumber}
                      </div>
                    )}
                    <div aria-hidden="true" className="film-vignette pointer-events-none absolute inset-0" />
                  </div>
                  <div className="mt-5 px-1">
                    <div className="flex items-baseline justify-between gap-4">
                      <p
                        className={`text-[#1F1C22] ${
                          work.quoteStyle === 'typewriter'
                            ? 'font-mono text-sm leading-relaxed tracking-tight'
                            : work.quoteStyle === 'serif'
                              ? 'font-display text-xl not-italic leading-snug'
                              : 'font-display text-xl italic leading-snug'
                        }`}
                      >
                        “{work.caption}”
                      </p>
                      <span className="font-mono text-xs text-[#645E6A] whitespace-nowrap shrink-0 tabular-nums">
                        {work.archiveNumber}
                      </span>
                    </div>
                    {work.quoteAttribution && (
                      <p className="mt-1.5 font-display text-sm italic text-[#5B5560]">
                        — {work.quoteAttribution}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between lg:col-span-6">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#C8A2C8]">
                    Curated Archive Entry
                  </p>
                  <h2 className="mt-3 font-display text-3xl font-normal italic leading-snug text-[#F5F2EC] sm:text-4xl">
                    “{work.caption}”
                  </h2>
                  {work.quoteAttribution && (
                    <p className="mt-2 font-display text-base italic text-[#C8A2C8]/90">
                      — {work.quoteAttribution}
                    </p>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#9D98A6]">
                    <span>{work.locationLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{work.submittedDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{work.chapter}</span>
                  </div>

                  <div className="mt-8 border-t border-white/[0.08] pt-6">
                    <h3 className="text-xs font-medium text-[#B8B3C0]">Curator’s Reflection</h3>
                    <p className="mt-3 text-sm leading-relaxed text-[#D4D0DA] sm:text-[15px]">
                      {work.curatorialNote}
                    </p>
                  </div>

                  <div className="mt-8 border-t border-white/[0.08] pt-6">
                    <div className="flex items-start gap-3 text-xs leading-relaxed text-[#9D98A6]">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A2C8]" aria-hidden="true" />
                      <p>
                        18+ contributor confirmation verified prior to framing. All hidden camera
                        details and location data (EXIF) were automatically erased before curation.
                      </p>
                    </div>
                  </div>
                </div>

                {work.isUserSubmitted && onDeleteSubmission && (
                  <div className="mt-8 border-t border-white/[0.08] pt-5">
                    <button
                      type="button"
                      onClick={() => onDeleteSubmission(work.id)}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-md border border-white/10 px-4 py-2 text-xs font-medium text-[#D6B4BE] transition-colors duration-150 hover:border-[#D6B4BE]/40 hover:bg-[#D6B4BE]/10 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove Prototype Submission
                    </button>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
