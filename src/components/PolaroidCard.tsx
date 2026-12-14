import { useState } from 'react';
import { motion } from 'motion/react';
import { PortraitWork } from '../types/gallery';

interface PolaroidCardProps {
  work: PortraitWork;
  index: number;
  onSelect: (work: PortraitWork) => void;
  layoutMode?: 'gallery' | 'focus';
}

export function PolaroidCard({
  work,
  index,
  onSelect,
  layoutMode = 'gallery',
}: PolaroidCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const scale = work.imageScale ?? 1;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{
        duration: 0.55,
        delay: Math.min(index * 0.06, 0.36),
        ease: [0.16, 1, 0.3, 1],
      }}
      className={layoutMode === 'focus' ? 'mx-auto w-full max-w-md' : 'w-full'}
    >
      <button
        type="button"
        onClick={() => onSelect(work)}
        style={{
          transform: layoutMode === 'gallery' ? `rotate(${work.tiltDeg}deg)` : 'rotate(0deg)',
        }}
        className="group block w-full cursor-pointer text-left transition-transform duration-200 ease-out hover:z-10 hover:!rotate-0 hover:-translate-y-1.5 focus-visible:z-10 focus-visible:!rotate-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8] focus-visible:ring-offset-4 focus-visible:ring-offset-[#070709]"
        aria-label={`View ${work.archiveNumber}: ${work.caption}`}
      >
        {/* Physical archival Polaroid paper frame */}
        <div className="polaroid-paper relative rounded-[3px] p-3 pb-6 sm:p-3.5 sm:pb-7">
          {/* Square instant film emulsion aperture */}
          <div className="polaroid-aperture relative aspect-square w-full overflow-hidden bg-[#141317]">
            {!imageError ? (
              <>
                <img
                  src={work.imageUrl}
                  alt={`Anonymous self-portrait ${work.archiveNumber} — ${work.caption}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageError(true)}
                  style={{
                    transform: `scale(${scale})`,
                    transformOrigin: work.imageOrigin ?? '50% 50%',
                  }}
                  className={`h-full w-full object-cover transition-opacity duration-700 ease-out ${
                    imageLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                {/* Subtle developing darkroom shimmer before load completes */}
                {!imageLoaded && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-br from-[#1C1A22] via-[#131218] to-[#0D0C10]"
                  />
                )}
                {/* Analog photographic vignette */}
                <div
                  aria-hidden="true"
                  className="film-vignette pointer-events-none absolute inset-0 transition-opacity duration-200 group-hover:opacity-75"
                />
              </>
            ) : (
              /* Zero-broken-image fallback container */
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1D1924] to-[#0E0D12] p-6 text-center">
                <span className="font-mono text-xs tracking-wider text-[#C8A2C8]/80 tabular-nums">
                  {work.archiveNumber}
                </span>
                <p className="mt-2 font-display text-lg italic text-[#EAE6EE]">
                  {work.chapter}
                </p>
              </div>
            )}
          </div>

          {/* Authentic wide Polaroid bottom margin with applied quote */}
          <div className="mt-4 px-1">
            <p
              className={`line-clamp-3 min-h-[3.1rem] text-[#1F1C22] ${
                work.quoteStyle === 'typewriter'
                  ? 'font-mono text-[12.5px] leading-relaxed tracking-tight'
                  : work.quoteStyle === 'serif'
                    ? 'font-display text-[1.15rem] leading-snug not-italic'
                    : 'font-display text-[1.2rem] italic leading-snug'
              }`}
            >
              “{work.caption}”
            </p>

            {work.quoteAttribution && (
              <p className="mt-1 text-right font-display text-xs italic text-[#5B5560]">
                — {work.quoteAttribution}
              </p>
            )}

            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#1C1A1E]/10 pt-2.5 text-[11px] text-[#5B5560]">
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span>{work.archiveNumber}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[120px]">{work.locationLabel}</span>
              </div>
              <span className="text-[11px] font-medium tracking-wide text-[#6E5973] whitespace-nowrap shrink-0">
                {work.chapter}
              </span>
            </div>
          </div>
        </div>
      </button>
    </motion.article>
  );
}
