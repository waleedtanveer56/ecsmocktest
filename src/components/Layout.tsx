import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { SocialLinks } from './SocialLinks';

interface LayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export function PublicLayout({ currentPath, onNavigate, children }: LayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Exam Format', path: '/#format' },
    { label: 'How It Works', path: '/#how-it-works' },
    { label: 'About', path: '/about' },
  ];

  const handleNavClick = (path: string) => {
    setMobileOpen(false);
    if (path.startsWith('/#')) {
      const id = path.slice(2);
      if (currentPath !== '/') {
        onNavigate('/');
        setTimeout(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    onNavigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#172033]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6 lg:gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => handleNavClick('/')}
            className="text-lg font-bold tracking-tight text-[#172033] whitespace-nowrap shrink-0 hover:text-[#2563EB] transition-colors cursor-pointer"
          >
            ECS Practice Lab
          </button>

          {/* Zone 2: Concise single-line navigation links + official channels */}
          <nav className="hidden lg:flex items-center gap-5" aria-label="Main navigation">
            {navItems.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNavClick(item.path)}
                  className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'text-[#2563EB] border-[#2563EB]'
                      : 'text-[#64748B] border-transparent hover:text-[#172033] hover:border-[#CBD5E1]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <span className="h-4 w-px bg-[#E2E8F0]" aria-hidden="true" />
            <SocialLinks variant="nav" />
          </nav>

          {/* Zone 3: Primary CTA + Mobile/Tablet toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavClick('/#mock-papers')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Mock Test
            </button>
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-lg text-[#64748B] hover:text-[#172033] hover:bg-[#F1F5F9] transition-colors cursor-pointer"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile & Tablet menu drawer */}
        {mobileOpen && (
          <div className="lg:hidden bg-white border-t border-[#E2E8F0] px-4 py-4 space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavClick(item.path)}
                className="block w-full text-left px-3 py-2.5 text-sm font-medium text-[#172033] hover:bg-[#F1F5F9] rounded-lg cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            <SocialLinks variant="mobile-nav" onLinkClick={() => setMobileOpen(false)} />
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleNavClick('/#mock-papers')}
                className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] rounded-lg cursor-pointer"
              >
                Start Mock Test
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-[#E2E8F0] mt-16 print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <p className="text-sm font-semibold text-[#172033]">ECS Practice Lab</p>
              <p className="text-xs text-[#64748B] leading-relaxed">
                An independent ICAP ECS practice platform providing full-length mock examinations, answer solutions and structured self-assessment.
              </p>
              <p className="text-xs text-[#64748B] leading-relaxed">
                Runs locally in your browser with zero account or personal data collection. Independent educational practice resource—not officially affiliated with or endorsed by ICAP or the British Council.
              </p>
            </div>

            <div className="space-y-4 lg:text-right">
              <div className="lg:flex lg:justify-end">
                <SocialLinks variant="footer" />
              </div>
              <div className="flex flex-wrap lg:justify-end items-center gap-x-5 gap-y-2 text-xs text-[#64748B]">
                <button type="button" onClick={() => onNavigate('/about')} className="hover:text-[#2563EB] cursor-pointer">
                  About
                </button>
                <button type="button" onClick={() => onNavigate('/about#privacy')} className="hover:text-[#2563EB] cursor-pointer">
                  Privacy Policy
                </button>
                <button type="button" onClick={() => onNavigate('/about#terms')} className="hover:text-[#2563EB] cursor-pointer">
                  Terms &amp; Disclaimers
                </button>
                <button type="button" onClick={() => handleNavClick('/#format')} className="hover:text-[#2563EB] cursor-pointer">
                  Examination Information
                </button>
                <button type="button" onClick={() => handleNavClick('/#mock-papers')} className="hover:text-[#2563EB] cursor-pointer">
                  Mock Papers
                </button>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
