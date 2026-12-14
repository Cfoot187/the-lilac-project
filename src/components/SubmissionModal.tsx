import { ChangeEvent, DragEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ImagePlus, Quote, ShieldAlert, ShieldCheck, Upload, X } from 'lucide-react';
import { FilmTone, GalleryChapter, PortraitWork, QuoteStyle } from '../types/gallery';
import { getStorageRuntimeInfo, submitAnonymousPortrait } from '../services/storageAdapter';

interface SubmissionModalProps {
  isOpen: boolean;
  nextSequenceNumber: number;
  onClose: () => void;
  onSubmitted: (work: PortraitWork) => void;
}

const CHAPTERS: GalleryChapter[] = ['After Dark', 'Light & Shadow', 'Reflections', 'Erotica'];

const FILM_TONES: { value: FilmTone; label: string }[] = [
  { value: 'natural', label: 'Natural' },
  { value: 'silver', label: 'Silver' },
  { value: 'lilac', label: 'Lilac' },
];

const QUOTE_STYLES: { value: QuoteStyle; label: string }[] = [
  { value: 'italic', label: 'Editorial Italic' },
  { value: 'serif', label: 'Classic Serif' },
  { value: 'typewriter', label: 'Typewriter' },
];

const QUOTE_SUGGESTIONS = [
  'Stay until the lilac light fades.',
  'Caught between velvet and midnight.',
  'No knock required.',
];

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

export function SubmissionModal({
  isOpen,
  nextSequenceNumber,
  onClose,
  onSubmitted,
}: SubmissionModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isLiveAws = getStorageRuntimeInfo().mode === 'aws-s3';

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [quoteStyle, setQuoteStyle] = useState<QuoteStyle>('italic');
  const [quoteAttribution, setQuoteAttribution] = useState('');
  const [chapter, setChapter] = useState<GalleryChapter>('After Dark');
  const [locationLabel, setLocationLabel] = useState('');
  const [filmTone, setFilmTone] = useState<FilmTone>('lilac');
  const [confirmedAdult, setConfirmedAdult] = useState(false);
  const [confirmedConsent, setConfirmedConsent] = useState(false);
  const [publishImmediately, setPublishImmediately] = useState(true);
  const [isDragging, setIsDragging] = useState(false);
  const [submittingStage, setSubmittingStage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submittingStage) {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, submittingStage]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const resetForm = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(null);
    setPreviewUrl(null);
    setCaption('');
    setQuoteStyle('italic');
    setQuoteAttribution('');
    setChapter('After Dark');
    setLocationLabel('');
    setFilmTone('lilac');
    setConfirmedAdult(false);
    setConfirmedConsent(false);
    setPublishImmediately(true);
    setErrorMessage(null);
    setSubmittingStage(null);
  };

  const handleClose = () => {
    if (submittingStage) return;
    onClose();
  };

  const acceptFile = (file: File | undefined) => {
    setErrorMessage(null);
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMessage('Please upload a JPG, PNG, or WebP photograph.');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage('Photographs must be 10 MB or smaller.');
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFile(event.target.files?.[0]);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    acceptFile(event.dataTransfer.files?.[0]);
  };

  const previewFilterClass =
    filmTone === 'silver'
      ? 'grayscale contrast-110 brightness-95'
      : filmTone === 'lilac'
        ? 'contrast-105 saturate-[0.86] brightness-95'
        : 'contrast-[1.03] saturate-95';

  const previewQuoteClass =
    quoteStyle === 'typewriter'
      ? 'font-mono text-[12.5px] leading-relaxed tracking-tight'
      : quoteStyle === 'serif'
        ? 'font-display text-[1.15rem] leading-snug not-italic'
        : 'font-display text-[1.2rem] italic leading-snug';

  const canSubmit = Boolean(selectedFile && confirmedAdult && confirmedConsent && !submittingStage);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!selectedFile) {
      setErrorMessage('Select a self-portrait before submitting.');
      return;
    }
    if (!confirmedAdult || !confirmedConsent) {
      setErrorMessage('You must confirm you are 18 years or older and consent to curation.');
      return;
    }

    setErrorMessage(null);
    try {
      setSubmittingStage('Wiping hidden camera & location data…');
      await new Promise((resolve) => setTimeout(resolve, 320));

      setSubmittingStage(
        isLiveAws ? 'Sending privately for curation…' : 'Framing Polaroid & inking quote…'
      );
      const created = await submitAnonymousPortrait(
        {
          file: selectedFile,
          caption,
          quoteStyle,
          quoteAttribution,
          chapter,
          locationLabel,
          filmTone,
          confirmedAdult,
          confirmedConsent,
          publishImmediately,
        },
        nextSequenceNumber
      );

      onSubmitted(created);
      resetForm();
      onClose();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Submission could not be completed.');
      setSubmittingStage(null);
    }
  };

  const previewArchiveNumber = `No. ${String(nextSequenceNumber).padStart(3, '0')}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="submit-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-modal-title"
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040406]/90 p-4 backdrop-blur-md sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-lg border border-white/[0.09] bg-[#0D0D11] p-5 sm:p-8"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-5">
              <div>
                <p className="text-xs font-medium text-[#C8A2C8]">Anonymous Submission Studio</p>
                <h2
                  id="submit-modal-title"
                  className="mt-1 font-display text-3xl font-normal text-[#F5F2EC]"
                >
                  Contribute a Portrait & Quote
                </h2>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={Boolean(submittingStage)}
                aria-label="Close submission studio"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-white/[0.08] text-[#B8B3C0] transition-colors duration-150 hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Mandatory 18+ Submission Notice */}
            <div className="mt-5 flex items-start gap-3 rounded-md border border-[#C8A2C8]/25 bg-[#15121A] px-4 py-3.5 text-xs leading-relaxed text-[#E3DCE9] sm:text-sm">
              <ShieldAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-[#C8A2C8]"
                aria-hidden="true"
              />
              <p>
                <strong className="font-semibold text-[#F5F2EC]">18+ Age Requirement:</strong> All
                submissions must be sent by individuals 18 years of age or older. Contributors must
                be the sole subject of the photograph. No identifying account or email is collected.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="mt-7 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10"
            >
              {/* Left Column: Live Polaroid Preview with Quote Applied */}
              <div className="flex flex-col items-center justify-start lg:col-span-5">
                <div className="w-full max-w-[330px] lg:sticky lg:top-4">
                  <p className="mb-3 text-center text-xs text-[#9D98A6]">
                    Live Gallery Polaroid Preview
                  </p>
                  <div className="polaroid-paper rounded-[3px] p-3.5 pb-7">
                    <div className="polaroid-aperture relative aspect-square w-full overflow-hidden bg-[#151419]">
                      {previewUrl ? (
                        <>
                          <img
                            src={previewUrl}
                            alt="Selected portrait Polaroid preview"
                            className={`h-full w-full object-cover transition-all duration-300 ${previewFilterClass}`}
                          />
                          {filmTone === 'lilac' && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-[#B68AC4]/12"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            className="film-vignette pointer-events-none absolute inset-0"
                          />
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="flex h-full w-full flex-col items-center justify-center gap-2.5 p-6 text-center text-[#8B8694] transition-colors hover:text-[#DFC7E2]"
                        >
                          <ImagePlus className="h-7 w-7 stroke-[1.5]" aria-hidden="true" />
                          <span className="text-xs leading-relaxed">
                            Select a photograph to preview its Polaroid frame
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="mt-4 px-1">
                      <p className={`line-clamp-3 min-h-[3.1rem] text-[#1F1C22] ${previewQuoteClass}`}>
                        “{caption.trim() || 'Your submitted quote will appear right here…'}”
                      </p>

                      {quoteAttribution.trim() && (
                        <p className="mt-1 text-right font-display text-xs italic text-[#5B5560]">
                          — {quoteAttribution.trim()}
                        </p>
                      )}

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#1C1A1E]/10 pt-2.5 text-[11px] text-[#5B5560]">
                        <span className="font-mono tabular-nums">
                          {previewArchiveNumber} · {locationLabel.trim() || 'Anonymous'}
                        </span>
                        <span className="font-medium text-[#6E5973]">{chapter}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Controls, Polaroid Quote Studio & 18+ Verification */}
              <div className="flex flex-col gap-5 lg:col-span-7">
                {/* File Dropzone */}
                <div>
                  <label className="block text-xs font-medium text-[#CFCAD6]">
                    Self-Portrait Photograph
                  </label>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`mt-2 flex flex-col items-center justify-between gap-3 rounded-md border border-dashed px-4 py-4 transition-colors sm:flex-row ${
                      isDragging
                        ? 'border-[#C8A2C8] bg-[#C8A2C8]/10'
                        : 'border-white/15 bg-[#121218] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-3 text-left">
                      <Upload className="h-4 w-4 shrink-0 text-[#C8A2C8]" aria-hidden="true" />
                      <div>
                        <p className="text-sm text-[#EAE6EE]">
                          {selectedFile ? selectedFile.name : 'Drop an image here or browse'}
                        </p>
                        <p className="text-xs text-[#8E8997]">
                          JPG, PNG, or WebP · Up to 10 MB · Auto-cropped to 1:1 Polaroid
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[40px] rounded-md border border-white/15 bg-[#1B1B22] px-4 py-2 text-xs font-medium text-[#F4F2ED] transition-colors hover:border-white/30 hover:bg-[#23232C] whitespace-nowrap shrink-0"
                    >
                      {selectedFile ? 'Replace File' : 'Choose Image'}
                    </button>
                  </div>
                </div>

                {/* Dedicated Polaroid Quote Composer */}
                <div className="border-t border-white/[0.08] pt-5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="caption-input"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#DFC7E2]"
                    >
                      <Quote className="h-3.5 w-3.5 text-[#C8A2C8]" aria-hidden="true" />
                      <span>Quote Applied to Polaroid</span>
                    </label>
                    <span className="font-mono text-[11px] text-[#8E8997] tabular-nums">
                      {caption.length} / 140
                    </span>
                  </div>

                  <textarea
                    id="caption-input"
                    rows={2}
                    maxLength={140}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    placeholder="Write a quote, confession, or whisper to print on your Polaroid border…"
                    className="mt-2 w-full resize-none rounded-md border border-white/[0.12] bg-[#121218] px-3.5 py-2.5 text-sm text-[#F4F2ED] placeholder:text-[#6B6674] focus:border-[#C8A2C8] focus:outline-none"
                  />

                  {/* Quick one-click quote inspiration triggers */}
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#8E8997]">Try a line:</span>
                    {QUOTE_SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setCaption(suggestion)}
                        className="rounded border border-white/[0.09] bg-[#14141B] px-2.5 py-1 text-[11px] text-[#BEB9C7] transition-colors hover:border-[#C8A2C8]/50 hover:text-[#F4F2ED]"
                      >
                        “{suggestion}”
                      </button>
                    ))}
                  </div>

                  {/* Quote Typeface & Optional Signature */}
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <span className="block text-xs font-medium text-[#CFCAD6]">Quote Script</span>
                      <div className="mt-2 grid grid-cols-3 gap-1 rounded-md border border-white/[0.08] bg-[#121218] p-1">
                        {QUOTE_STYLES.map((style) => (
                          <button
                            key={style.value}
                            type="button"
                            onClick={() => setQuoteStyle(style.value)}
                            className={`min-h-[36px] rounded px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                              quoteStyle === style.value
                                ? 'bg-[#C8A2C8] text-[#100D12]'
                                : 'text-[#A8A3B1] hover:text-[#F4F2ED]'
                            }`}
                          >
                            {style.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="attribution-input"
                        className="block text-xs font-medium text-[#CFCAD6]"
                      >
                        Quote Signature (Optional)
                      </label>
                      <input
                        id="attribution-input"
                        type="text"
                        maxLength={28}
                        value={quoteAttribution}
                        onChange={(e) => setQuoteAttribution(e.target.value)}
                        placeholder="e.g., 2:14 AM, V., or leave blank"
                        className="mt-2 h-[44px] w-full rounded-md border border-white/[0.1] bg-[#121218] px-3.5 text-sm text-[#F4F2ED] placeholder:text-[#6B6674] focus:border-[#C8A2C8] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Film Grade, Chapter & Location */}
                <div className="grid grid-cols-1 gap-4 border-t border-white/[0.08] pt-5 sm:grid-cols-3">
                  <div>
                    <span className="block text-xs font-medium text-[#CFCAD6]">Darkroom Tone</span>
                    <div className="mt-2 grid grid-cols-3 gap-1 rounded-md border border-white/[0.08] bg-[#121218] p-1">
                      {FILM_TONES.map((tone) => (
                        <button
                          key={tone.value}
                          type="button"
                          onClick={() => setFilmTone(tone.value)}
                          className={`min-h-[36px] rounded px-1.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                            filmTone === tone.value
                              ? 'bg-[#C8A2C8] text-[#100D12]'
                              : 'text-[#A8A3B1] hover:text-[#F4F2ED]'
                          }`}
                        >
                          {tone.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="chapter-select"
                      className="block text-xs font-medium text-[#CFCAD6]"
                    >
                      Chapter
                    </label>
                    <select
                      id="chapter-select"
                      value={chapter}
                      onChange={(e) => setChapter(e.target.value as GalleryChapter)}
                      className="mt-2 h-[44px] w-full rounded-md border border-white/[0.1] bg-[#121218] px-3 text-sm text-[#F4F2ED] focus:border-[#C8A2C8] focus:outline-none"
                    >
                      {CHAPTERS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="location-input"
                      className="block text-xs font-medium text-[#CFCAD6]"
                    >
                      City (Optional)
                    </label>
                    <input
                      id="location-input"
                      type="text"
                      maxLength={32}
                      value={locationLabel}
                      onChange={(e) => setLocationLabel(e.target.value)}
                      placeholder="Anonymous"
                      className="mt-2 h-[44px] w-full rounded-md border border-white/[0.1] bg-[#121218] px-3 text-sm text-[#F4F2ED] placeholder:text-[#6B6674] focus:border-[#C8A2C8] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Mandatory 18+ Attestations */}
                <div className="space-y-3 border-t border-white/[0.08] pt-4">
                  <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#DCD8E2]">
                    <input
                      type="checkbox"
                      checked={confirmedAdult}
                      onChange={(e) => setConfirmedAdult(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/25 bg-[#121218] accent-[#C8A2C8]"
                    />
                    <span>
                      I confirm that I am at least <strong>18 years of age</strong>.
                    </span>
                  </label>

                  <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#DCD8E2]">
                    <input
                      type="checkbox"
                      checked={confirmedConsent}
                      onChange={(e) => setConfirmedConsent(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/25 bg-[#121218] accent-[#C8A2C8]"
                    />
                    <span>
                      I am the sole subject of this photograph and consent to its anonymous curation
                      within The Lilac Project gallery.
                    </span>
                  </label>

                  {isLiveAws ? (
                    <p className="text-xs leading-relaxed text-[#9D98A6]">
                      Your portrait is delivered privately into a locked curation vault and
                      reviewed by a human curator before appearing on the gallery wall.
                    </p>
                  ) : (
                    <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#9D98A6]">
                      <input
                        type="checkbox"
                        checked={publishImmediately}
                        onChange={(e) => setPublishImmediately(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-white/25 bg-[#121218] accent-[#C8A2C8]"
                      />
                      <span>
                        Prototype preview: display Polaroid on the gallery wall immediately (uncheck
                        to route into the Curator Review Queue first).
                      </span>
                    </label>
                  )}
                </div>

                {errorMessage && (
                  <p role="alert" className="text-xs font-medium text-[#E598A8]">
                    {errorMessage}
                  </p>
                )}

                {/* Submit Action Bar */}
                <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-white/[0.08] pt-4 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-2 text-xs text-[#8E8997]">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#C8A2C8]" aria-hidden="true" />
                    <span>Hidden location & camera data (EXIF) wiped on your device</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleClose}
                      disabled={Boolean(submittingStage)}
                      className="min-h-[42px] rounded-md border border-white/10 px-4 py-2 text-xs font-medium text-[#B8B3C0] transition-colors hover:border-white/25 hover:text-white whitespace-nowrap"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!canSubmit}
                      className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md bg-[#C8A2C8] px-5 py-2 text-xs font-semibold tracking-wide text-[#100D12] transition-all duration-150 hover:bg-[#DFC7E2] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                    >
                      {submittingStage ? (
                        <span>{submittingStage}</span>
                      ) : (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Submit Anonymously</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
