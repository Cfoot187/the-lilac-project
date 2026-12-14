import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onOpenSubmit: () => void;
}

const NAV_ITEMS = [
  { label: 'Gallery', href: '#gallery' },
  { label: 'Curatorial Note', href: '#curatorial-note' },
  { label: 'Guidelines', href: '#guidelines' },
  { label: 'Privacy & Safety', href: '#privacy' },
];

export function Navbar({ onOpenSubmit }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#070709]/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single text wordmark */}
        <a
          href="#top"
          className="font-display text-xl font-medium tracking-wide text-[#F4F2ED] transition-opacity duration-200 hover:opacity-80 whitespace-nowrap shrink-0 sm:text-2xl"
        >
          The Lilac Project
        </a>

        {/* Zone 2: 4 clean single-line text links */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative py-1 text-sm font-normal text-[#B3AFBA] transition-colors duration-200 hover:text-[#F4F2ED] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070709]"
            >
              {item.label}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-[#C8A2C8]/70 transition-transform duration-200 ease-out group-hover:scale-x-100"
              />
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenSubmit}
            className="min-h-[40px] rounded-md bg-[#C8A2C8] px-4 py-2 text-xs font-semibold tracking-wide text-[#100D12] transition-all duration-200 hover:bg-[#DFC7E2] active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DFC7E2] focus-visible:ring-offset-2 focus-visible:ring-offset-[#070709] sm:text-sm"
          >
            Submit Portrait
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[#B3AFBA] transition-colors duration-200 hover:text-[#F4F2ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A2C8] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile fade navigation drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.nav
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            aria-label="Mobile navigation"
            className="border-t border-white/[0.08] bg-[#0B0B0F] px-5 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex min-h-[44px] items-center text-sm text-[#D6D2DC] transition-colors duration-150 hover:text-[#F4F2ED]"
                >
                  {item.label}
                </a>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
