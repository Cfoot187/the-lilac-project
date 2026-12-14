const PRIVACY_PILLARS = [
  {
    index: '01.',
    title: 'Hidden Photo Details Are Erased First',
    detail:
      'Phones and cameras quietly tuck invisible data (called EXIF metadata) inside every photo—including your GPS location, device type, and the exact time it was taken. Our site automatically wipes all of that clean right on your device before your portrait is ever sent.',
  },
  {
    index: '02.',
    title: 'Sent Privately, Never Tied to You',
    detail:
      'We never ask for your name, email address, phone number, or an account. Your cleaned photograph travels over a locked, encrypted connection directly into a private review vault that no public visitor can ever see or search.',
  },
  {
    index: '03.',
    title: '18+ Only & Careful Human Curation',
    detail:
      'Every contributor must confirm they are at least 18 years old and the sole subject of the photograph. Each submission is quietly reviewed by a human curator first—prints not selected for the gallery are permanently erased.',
  },
  {
    index: '04.',
    title: 'A Quiet Gallery Without Tracking',
    detail:
      'Approved portraits are framed inside warm Polaroid borders with only the quote and optional city you choose to share. There are no public comments, follower counts, or tracking profiles—only anonymous art.',
  },
];

export function ArchitectureSection() {
  return (
    <section
      id="privacy"
      className="border-t border-white/[0.08] py-20 sm:py-28"
      aria-labelledby="privacy-heading"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium tracking-wide text-[#C8A2C8]">
              Privacy & Submission Safety
            </p>
            <h2
              id="privacy-heading"
              className="mt-3 font-display text-3xl font-normal leading-tight text-[#F5F2EC] sm:text-4xl"
            >
              How your portrait stays safe and anonymous
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-[#A8A3B1] sm:text-[15px]">
              Sharing an intimate self-portrait takes real trust. From the moment you choose an
              image on your device, every step is designed to strip away personal fingerprints so
              only the quiet photograph and your chosen words remain.
            </p>
            <p className="mt-4 font-display text-lg italic leading-relaxed text-[#DCD8E2]">
              No accounts. No hidden location tags. No public staging folder.
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="divide-y divide-white/[0.08] border-y border-white/[0.08]">
              {PRIVACY_PILLARS.map((step) => (
                <div
                  key={step.index}
                  className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6"
                >
                  <div className="sm:col-span-5">
                    <h3 className="text-sm font-medium text-[#F1EFEA]">
                      <span className="mr-2 font-mono text-xs text-[#C8A2C8] tabular-nums">
                        {step.index}
                      </span>
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-sm leading-relaxed text-[#A8A3B1] sm:col-span-7">
                    {step.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
