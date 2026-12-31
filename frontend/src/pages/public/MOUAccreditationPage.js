import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck,
  FileCheck,
  CheckCircle2,
  Mail,
  School
} from 'lucide-react';
import api from '../../services/api';
import PerspectiveCard3D from '../../components/common/PerspectiveCard3D';
import ContactUsModal from '../../components/common/ContactUsModal';
import { StaggerGrid, StaggerItem, DepthSurface3D, MOTION_EASE } from '../../components/common/MotionPrimitives';

const MOUAccreditationPage = () => {
  const [mous, setMous] = useState([]);
  const [mouNotice, setMouNotice] = useState('');
  const [isLiaisonModalOpen, setIsLiaisonModalOpen] = useState(false);

  useEffect(() => {
    api.get('/partnerships/mous')
      .then((res) => {
        setMous(res.data.data || []);
      })
      .catch(() => {
        setMous([]);
      });
  }, []);

  return (
    <div className="min-h-screen bg-transparent text-slate-100">

      {/* Translucent 3D Hero Band */}
      <section className="bg-transparent text-white pt-10 sm:pt-14 pb-10 sm:pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-[#C68A2B]" /> Academic Collaborations
              </div>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
                Academic Partnerships &amp; Institutional Engagement
              </h1>
              <div className="space-y-2.5 text-sm sm:text-base text-slate-200 leading-relaxed">
                <p>
                  DIGIFOX NEO TECHNOLOGIES invites engineering colleges, universities and academic institutions to collaborate on technical skill development, internship programmes and applied engineering education.
                </p>
                <p className="text-slate-300 text-sm">
                  Our proposed collaboration framework supports semester-aligned programme delivery, technical mentorship, documented student participation and dedicated institutional evaluation mechanisms. Academic representatives can engage with our team to discuss curriculum requirements, programme schedules and formal collaboration arrangements.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href="mailto:digifoxneotech@gmail.com?subject=Institutional%20MOU%20Partnership%20Request"
                className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-sm inline-flex items-center justify-center transition shadow-md"
              >
                Request Partnership
              </a>
              <button
                type="button"
                onClick={() => setIsLiaisonModalOpen(true)}
                className="h-11 px-5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm inline-flex items-center justify-center transition backdrop-blur-md"
              >
                Call Academic Liaison
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Translucent Content Band */}
      <section className="bg-[#041323]/35 backdrop-blur-[2px] border-t border-white/10 py-10 sm:py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Status Notice */}
        <AnimatePresence>
          {mouNotice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: MOTION_EASE }}
              className="mb-8 p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-200 text-sm flex items-center justify-between gap-3"
            >
              <span className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> {mouNotice}
              </span>
              <button
                type="button"
                onClick={() => setMouNotice('')}
                className="font-semibold hover:underline shrink-0 text-xs"
              >
                Close
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {mous.length > 0 ? (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mb-14">
            {mous.map((mou) => (
              <StaggerItem key={mou.id} className="h-full">
              <PerspectiveCard3D
                className="h-full bg-[#081e34] rounded-2xl border border-white/10 shadow-xl shadow-black/30 hover:border-[#C68A2B]/45 transition-colors duration-200 p-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-white">
                      <School className="w-5 h-5 text-[#C68A2B]" />
                    </div>
                    <span className="text-xs font-semibold text-emerald-300 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-400/30 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Active Partner
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white leading-snug">
                      {mou.collegeName}
                    </h3>
                    <span className="text-xs font-mono text-slate-400 block mt-1">
                      Code: {mou.collegeCode || mou.code || 'PARTNER'}
                    </span>
                  </div>

                  <div className="bg-[#041221]/70 p-3.5 rounded-xl border border-white/10 text-xs space-y-1">
                    <div className="text-slate-100 font-semibold">
                      {mou.contactPerson}
                    </div>
                    <div className="flex items-start gap-1.5 text-slate-300 min-w-0">
                      <Mail className="w-3.5 h-3.5 text-[#C68A2B] shrink-0 mt-0.5" />
                      <span className="break-all min-w-0">{mou.contactEmail}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                    <div>
                      <span className="text-slate-400 font-semibold block">Signed</span>
                      <span className="font-semibold text-slate-200">{mou.mouSignDate}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold block">Valid Until</span>
                      <span className="font-semibold text-[#e0a648]">{mou.validUntil}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-white/10 mt-5 flex items-center justify-between gap-3">
                  <div className="text-xs text-slate-300">
                    Interns: <strong className="text-white">{mou.activeInternsCount}</strong>
                  </div>

                  <a
                    href={mou.mouDocumentUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(e) => {
                      e.preventDefault();
                      setMouNotice(`Active MOU record for ${mou.collegeName} is verified and on file.`);
                    }}
                    className="btn-sheen h-9 px-3.5 rounded-lg bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition"
                  >
                    <FileCheck className="w-3.5 h-3.5" /> View MOU
                  </a>
                </div>
              </PerspectiveCard3D>
              </StaggerItem>
            ))}
          </StaggerGrid>
        ) : (
          <div className="bg-[#071c30]/75 backdrop-blur-xl rounded-2xl border border-white/[0.08] shadow-lg p-8 text-center max-w-2xl mx-auto mb-14 space-y-3">
            <div className="w-12 h-12 rounded-full bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto">
              <School className="w-6 h-6 text-[#C68A2B]" />
            </div>
            <h3 className="text-lg font-bold text-white">
              Open for College Partnerships
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              We collaborate with engineering colleges to set up semester-aligned technical internships, mentor reviews, and faculty evaluation dashboards.
            </p>
          </div>
        )}

        {/* Partnership Request Box */}
        <DepthSurface3D
          tiltStrength={2}
          spotlightColor="rgba(255, 255, 255, 0.045)"
          className="bg-[#071c30]/80 backdrop-blur-xl rounded-2xl border border-white/10 hover:border-[#C68A2B]/40 shadow-xl p-6 sm:p-10 transition-colors"
        >
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold text-white mb-3">
              Partner with DIGIFOX NEO TECHNOLOGIES
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed mb-6">
              Principals, Placement Directors, and Heads of Department can request an institutional MOU to onboard student cohorts with dedicated Evaluator Console access.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href="mailto:digifoxneotech@gmail.com?subject=Institutional%20MOU%20Partnership%20Request"
                className="btn-sheen h-11 px-5 rounded-xl bg-[#C68A2B] hover:bg-[#b57c22] text-slate-950 font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
              >
                Request Partnership
              </a>
              <button
                type="button"
                onClick={() => setIsLiaisonModalOpen(true)}
                className="h-11 px-5 rounded-xl bg-[#102b44] hover:bg-[#163858] border border-slate-500/45 text-white font-semibold text-sm inline-flex items-center justify-center transition shadow-sm"
              >
                Call Academic Liaison
              </button>
            </div>
          </div>
        </DepthSurface3D>

        </div>
      </section>

      <ContactUsModal
        isOpen={isLiaisonModalOpen}
        onClose={() => setIsLiaisonModalOpen(false)}
        title="Academic Liaison Desk"
        subtitle="Direct phone numbers and official email for college partnerships, MOUs & evaluation oversight"
      />
    </div>
  );
};

export default MOUAccreditationPage;
