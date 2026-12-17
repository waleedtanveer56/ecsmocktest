import React from 'react';

export function AboutPrivacyPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#172033]">About, Official References & Privacy Notice</h1>
          <p className="mt-2 text-sm text-[#64748B]">
            ECS Practice Lab is a free, independent, browser-based practice and self-assessment platform designed for students preparing for ICAP English Communication Skills assessments.
          </p>
        </div>

        <section className="space-y-2 border-t border-[#E2E8F0] pt-6">
          <h2 className="text-lg font-semibold text-[#172033]">1. Independence & Official Syllabus References</h2>
          <p className="text-sm text-[#64748B] leading-relaxed">
            ECS Practice Lab is independent and is not officially affiliated with, sponsored by, or endorsed by the Institute of Chartered Accountants of Pakistan (ICAP). All mock examinations, explanations, and model writing answers on this website are original practice content structured around publicly published syllabus guidance:
          </p>
          <ul className="text-sm text-[#2563EB] space-y-1.5 list-disc pl-5">
            <li>
              <a href="https://icap.org.pk/students/study-resources/english-communication-skills-course/" target="_blank" rel="noreferrer" className="hover:underline">
                ICAP English Communication Skills Course Resources
              </a>
            </li>
            <li>
              <a href="https://icap.org.pk/students/study-resources/education-scheme-2025/study-resources/" target="_blank" rel="noreferrer" className="hover:underline">
                ICAP Education Scheme 2025 Study Resources
              </a>
            </li>
            <li>
              <a href="https://icap.org.pk/view/?add=per%2Fstudents%2Fedu-training%2Fenglish-skills%2F&file=English-Communication-Skills-Syllabus.pdf" target="_blank" rel="noreferrer" className="hover:underline">
                ICAP English Communication Skills Syllabus (PDF)
              </a>
            </li>
          </ul>
        </section>

        <section className="space-y-3 border-t border-[#E2E8F0] pt-6">
          <h2 className="text-lg font-semibold text-[#172033]">2. Zero-Collection Privacy Policy</h2>
          <div className="space-y-2.5 text-sm text-[#64748B] leading-relaxed">
            <p>
              <strong>No Personal Data Collected:</strong> ECS Practice Lab does not ask for your name, ICAP CRN, email address, or any login credentials. You can start any mock examination directly from the homepage.
            </p>
            <p>
              <strong>Static Client-Side Architecture:</strong> The entire application runs inside your web browser. Objective answers are checked locally using built-in answer keys, and writing tasks are reviewed by comparing your work against structured model answers and self-assessment checklists. No answers are transmitted to any external server or database.
            </p>
            <p>
              <strong>Browser-Local Storage:</strong> While you take an examination or review your submitted solutions, your answers, remaining section timers, and ticked self-assessment items are saved temporarily in your browser&apos;s local storage so accidental page reloads do not erase your work. Clearing your browser site data—or clicking &ldquo;Clear Saved Attempt&rdquo;—permanently deletes all locally saved attempts.
            </p>
          </div>
        </section>

        <section id="terms" className="space-y-2 border-t border-[#E2E8F0] pt-6">
          <h2 className="text-lg font-semibold text-[#172033]">3. Terms of Use & Self-Assessment Disclaimer</h2>
          <p className="text-sm text-[#64748B] leading-relaxed">
            Objective accuracy figures, answer explanations, and model writing examples are educational study aids only. Writing self-assessment checklists indicate your own reflection progress and do not represent an examiner&apos;s mark, official ICAP score, or pass/fail guarantee. Likewise, model writing answers demonstrate one strong way to satisfy each prompt, not the sole acceptable response.
          </p>
        </section>
      </div>
    </div>
  );
}
