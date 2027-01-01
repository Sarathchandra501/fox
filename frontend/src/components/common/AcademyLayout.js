import React from 'react';
import AcademyNavbar from './AcademyNavbar';
import Footer from './Footer';
import BreadcrumbNav from './BreadcrumbNav';
import OfflineBanner from './OfflineBanner';
import CookieConsentBanner from './CookieConsentBanner';

const AcademyLayout = ({ isIsolatedModule = false, children }) => (
  <>
    {!isIsolatedModule && (
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#C68A2B] focus:text-slate-950 focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>
    )}
    {!isIsolatedModule && <OfflineBanner />}
    {!isIsolatedModule && <AcademyNavbar />}
    <main id="main-content" tabIndex={-1} className="flex-grow relative z-10 outline-none">
      {!isIsolatedModule && <BreadcrumbNav />}
      {children}
    </main>
    {!isIsolatedModule && <Footer variant="academy" />}
    {!isIsolatedModule && <CookieConsentBanner />}
  </>
);

export default AcademyLayout;
