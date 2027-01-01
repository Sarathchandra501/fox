import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const PUBLIC_BREADCRUMB_MAP = {
  '/about': [{ label: 'About Us', to: '/about' }],
  '/portfolio': [{ label: 'Engineering Portfolio', to: '/portfolio' }],
  '/services': [{ label: 'Our Services', to: '/services' }],
  '/academy': [{ label: 'DIGIFOX Academy', to: '/academy' }],
  '/internships': [
    { label: 'DIGIFOX Academy', to: '/academy' },
    { label: 'Programs', to: '/internships' }
  ],
  '/careers': [{ label: 'Careers', to: '/careers' }],
  '/careers/apply': [
    { label: 'Careers', to: '/careers' },
    { label: 'Apply for a Position', to: '/careers/apply' }
  ],
  '/mous': [{ label: 'College MOUs', to: '/mous' }],
  '/grievance': [{ label: 'Grievance Redressal', to: '/grievance' }],
  '/privacy': [{ label: 'Privacy Policy', to: '/privacy' }],
  '/terms': [{ label: 'Terms of Service', to: '/terms' }],
  '/cookies': [{ label: 'Cookie Policy', to: '/cookies' }]
};

const SITE_ORIGIN = 'https://www.digifoxneotech.online';
const SCHEMA_SCRIPT_ID = 'digifox-breadcrumb-ld';

const BreadcrumbNav = () => {
  const { pathname } = useLocation();
  const { isAuthenticated } = useAuth();
  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/';
  const trail = PUBLIC_BREADCRUMB_MAP[normalizedPath];

  useEffect(() => {
    const existing = document.getElementById(SCHEMA_SCRIPT_ID);
    if (!trail || isAuthenticated) {
      if (existing) existing.remove();
      return undefined;
    }

    const items = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_ORIGIN}/` },
      ...trail.map((step, idx) => ({
        '@type': 'ListItem',
        position: idx + 2,
        name: step.label,
        item: `${SITE_ORIGIN}${step.to}`
      }))
    ];

    const scriptEl = existing || document.createElement('script');
    scriptEl.id = SCHEMA_SCRIPT_ID;
    scriptEl.type = 'application/ld+json';
    scriptEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: items
    });
    if (!existing) document.head.appendChild(scriptEl);

    return () => {
      const node = document.getElementById(SCHEMA_SCRIPT_ID);
      if (node) node.remove();
    };
  }, [pathname, trail, isAuthenticated]);

  if (!trail || isAuthenticated) return null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 -mb-2 relative z-10 print:hidden">
      <nav aria-label="Breadcrumb" className="inline-flex items-center flex-wrap gap-1.5 text-xs text-slate-300 bg-[#071c30]/75 border border-white/10 rounded-full px-3.5 py-1.5 backdrop-blur-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1 text-slate-300 hover:text-[#e0a648] transition-colors font-medium"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Home</span>
        </Link>
        {trail.map((step, idx) => {
          const isLast = idx === trail.length - 1;
          return (
            <React.Fragment key={step.to}>
              <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
              {isLast ? (
                <span aria-current="page" className="text-[#e0a648] font-semibold">
                  {step.label}
                </span>
              ) : (
                <Link to={step.to} className="text-slate-300 hover:text-[#e0a648] transition-colors font-medium">
                  {step.label}
                </Link>
              )}
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  );
};

export default BreadcrumbNav;
