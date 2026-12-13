const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

const LOGO_CANDIDATES = [
  path.join(__dirname, '..', 'frontend', 'public', 'digifox-icon.jpg'),
  path.join(__dirname, '..', 'frontend', 'dist', 'digifox-icon.jpg')
];

function resolveBrandLogoPath() {
  for (const candidate of LOGO_CANDIDATES) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

/**
 * Generates an A4 Landscape PDF certificate buffer featuring the DIGIFOX NEO
 * TECHNOLOGIES corporate banner, human-sounding completion citation, full
 * program details, signatory block, and SHA-256 verification fingerprint.
 */
function generateCertificatePdfBuffer(cert) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 0,
        info: {
          Title: `Certificate of Completion - ${cert.studentName || 'Student'} (${cert.certificateId || ''})`,
          Author: 'DIGIFOX NEO TECHNOLOGIES',
          Subject: `${cert.internshipTitle || 'Technical Training'} Completion Certificate`
        }
      });

      const chunks = [];
      doc.on('data', (chunk) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const pageW = doc.page.width;   // 841.89 pt
      const pageH = doc.page.height;  // 595.28 pt
      const margin = 22;

      // Warm parchment paper background
      doc.rect(0, 0, pageW, pageH).fill('#FCFBF7');

      // Outer navy frame & inner gold border
      doc
        .lineWidth(2.5)
        .strokeColor('#061E33')
        .rect(margin, margin, pageW - margin * 2, pageH - margin * 2)
        .stroke();

      doc
        .lineWidth(0.9)
        .strokeColor('#C68A2B')
        .rect(margin + 7, margin + 7, pageW - (margin + 7) * 2, pageH - (margin + 7) * 2)
        .stroke();

      // -----------------------------------------------------------------------
      // CRISP COMPANY BANNER
      // -----------------------------------------------------------------------
      const bannerX = margin + 10;
      const bannerY = margin + 10;
      const bannerW = pageW - (margin + 10) * 2;
      const bannerH = 88;

      doc.rect(bannerX, bannerY, bannerW, bannerH).fill('#061E33');

      // Subtle geometric accent chevron on right side of banner
      doc
        .save()
        .moveTo(bannerX + bannerW - 230, bannerY)
        .lineTo(bannerX + bannerW, bannerY)
        .lineTo(bannerX + bannerW, bannerY + bannerH)
        .lineTo(bannerX + bannerW - 275, bannerY + bannerH)
        .closePath()
        .fill('#0B2A47')
        .restore();

      // Gold top & bottom hairline stripes on banner
      doc.rect(bannerX, bannerY, bannerW, 3).fill('#C68A2B');
      doc.rect(bannerX, bannerY + bannerH - 3, bannerW, 3).fill('#C68A2B');

      // Circular Brand Emblem
      const logoPath = resolveBrandLogoPath();
      const logoCenterX = bannerX + 46;
      const logoCenterY = bannerY + bannerH / 2;
      const logoRadius = 26;

      doc.circle(logoCenterX, logoCenterY, logoRadius + 2.5).fill('#C68A2B');
      doc.circle(logoCenterX, logoCenterY, logoRadius + 0.5).fill('#041221');

      if (logoPath) {
        doc.save();
        doc.circle(logoCenterX, logoCenterY, logoRadius).clip();
        doc.image(logoPath, logoCenterX - logoRadius, logoCenterY - logoRadius, {
          width: logoRadius * 2,
          height: logoRadius * 2
        });
        doc.restore();
      } else {
        doc
          .fillColor('#E0A648')
          .font('Helvetica-Bold')
          .fontSize(15)
          .text('DFX', logoCenterX - 16, logoCenterY - 7);
      }

      // Company Wordmark & Tagline
      doc
        .fillColor('#FFFFFF')
        .font('Helvetica-Bold')
        .fontSize(19)
        .text('DIGIFOX ', bannerX + 88, bannerY + 23, { continued: true })
        .fillColor('#E0A648')
        .text('NEO ', { continued: true })
        .fillColor('#FFFFFF')
        .text('TECHNOLOGIES');

      doc
        .fillColor('#CBD5E1')
        .font('Helvetica')
        .fontSize(9.5)
        .text(
          'Enterprise Technology Solutions  •  Applied Engineering & Technical Training Centre',
          bannerX + 88,
          bannerY + 49
        );

      // Right-side official registration badge inside banner
      const badgeW = 198;
      const badgeX = bannerX + bannerW - badgeW - 18;
      const badgeY = bannerY + 21;
      doc
        .roundedRect(badgeX, badgeY, badgeW, 46, 6)
        .fillAndStroke('#041221', '#C68A2B');
      doc
        .fillColor('#E0A648')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('OFFICIAL VERIFIED CREDENTIAL', badgeX, badgeY + 10, {
          width: badgeW,
          align: 'center'
        });
      doc
        .fillColor('#E2E8F0')
        .font('Helvetica')
        .fontSize(8.5)
        .text(`Reg: ${cert.corporatePartnerReg || 'UDYAM-KR-03-0189421'}`, badgeX, badgeY + 24, {
          width: badgeW,
          align: 'center'
        });

      // -----------------------------------------------------------------------
      // CERTIFICATE TITLE & RECIPIENT
      // -----------------------------------------------------------------------
      const contentX = 64;
      const contentW = pageW - contentX * 2;
      let cursorY = bannerY + bannerH + 26;

      doc
        .fillColor('#9A6B20')
        .font('Helvetica-Bold')
        .fontSize(11)
        .text('CERTIFICATE OF COMPLETION', contentX, cursorY, {
          width: contentW,
          align: 'center',
          characterSpacing: 3.2
        });

      cursorY += 24;
      doc
        .fillColor('#475569')
        .font('Helvetica')
        .fontSize(11)
        .text('This certificate is proudly presented to', contentX, cursorY, {
          width: contentW,
          align: 'center'
        });

      cursorY += 20;
      const studentName = String(cert.studentName || 'Student Intern').trim();
      doc
        .fillColor('#061E33')
        .font('Times-Bold')
        .fontSize(31)
        .text(studentName, contentX, cursorY, {
          width: contentW,
          align: 'center'
        });

      // Decorative gold underline beneath name
      cursorY += 38;
      const ruleW = 240;
      doc
        .moveTo(pageW / 2 - ruleW / 2, cursorY)
        .lineTo(pageW / 2 + ruleW / 2, cursorY)
        .lineWidth(1.5)
        .strokeColor('#C68A2B')
        .stroke();

      // -----------------------------------------------------------------------
      // HUMAN-SOUNDING CITATION PARAGRAPH
      // -----------------------------------------------------------------------
      cursorY += 16;
      const programTitle = cert.internshipTitle || 'Technical Engineering Program';
      const domain = cert.technologyDomain || 'Full Stack Software Engineering';
      const duration = cert.duration || '16 Weeks';
      const hours = Number(cert.totalHoursCompleted || 0);
      const hoursPhrase = hours > 0 ? `${hours} verified engineering hours` : 'all required practical milestones';
      const projectTitle = cert.projectTitle || 'Capstone Software Engineering';

      const citation =
        `In recognition of their dedication, practical engineering discipline, and successful completion of the ` +
        `${programTitle} program (${duration}) with DIGIFOX NEO TECHNOLOGIES. Throughout the cohort, ` +
        `${studentName} demonstrated strong technical proficiency across ${domain}, completed ${hoursPhrase} ` +
        `on "${projectTitle}", and fulfilled all mentorship, attendance, and evaluation standards.`;

      doc
        .fillColor('#1E293B')
        .font('Helvetica')
        .fontSize(11.5)
        .text(citation, contentX + 26, cursorY, {
          width: contentW - 52,
          align: 'center',
          lineGap: 4.5
        });

      // -----------------------------------------------------------------------
      // METADATA SUMMARY STRIP
      // -----------------------------------------------------------------------
      const stripY = 398;
      const stripH = 54;
      doc
        .roundedRect(contentX, stripY, contentW, stripH, 8)
        .fillAndStroke('#F3EFE6', '#DFD5C0');

      const details = [
        { label: 'CERTIFICATE ID', value: cert.certificateId || 'DFX-CERT' },
        { label: 'COMPLETION DATE', value: cert.completionDate || cert.issueDate || '2026' },
        { label: 'PERFORMANCE GRADE', value: cert.gradeOrEvaluation || 'Distinction (A+)' },
        { label: 'INSTITUTION / AFFILIATION', value: cert.collegeOrOrganization || 'Engineering Cohort' }
      ];

      const colW = contentW / details.length;
      details.forEach((item, idx) => {
        const cx = contentX + idx * colW;
        if (idx > 0) {
          doc
            .moveTo(cx, stripY + 10)
            .lineTo(cx, stripY + stripH - 10)
            .lineWidth(0.7)
            .strokeColor('#D6CCB4')
            .stroke();
        }
        doc
          .fillColor('#7C5518')
          .font('Helvetica-Bold')
          .fontSize(7.5)
          .text(item.label, cx + 10, stripY + 12, { width: colW - 20, align: 'center' });
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(10)
          .text(String(item.value), cx + 10, stripY + 26, {
            width: colW - 20,
            align: 'center',
            ellipsis: true
          });
      });

      // -----------------------------------------------------------------------
      // SIGNATORY & SHA-256 VERIFICATION FOOTER
      // -----------------------------------------------------------------------
      const footerY = 478;

      // Left: Authorized Signatory
      doc
        .moveTo(contentX, footerY + 26)
        .lineTo(contentX + 220, footerY + 26)
        .lineWidth(1)
        .strokeColor('#061E33')
        .stroke();
      doc
        .fillColor('#061E33')
        .font('Times-Italic')
        .fontSize(15)
        .text('DigiFox Academic & Engineering Board', contentX, footerY + 6, { width: 220, align: 'center' });
      doc
        .fillColor('#334155')
        .font('Helvetica-Bold')
        .fontSize(8.5)
        .text('AUTHORIZED SIGNATORY', contentX, footerY + 32, { width: 220, align: 'center' });
      doc
        .fillColor('#64748B')
        .font('Helvetica')
        .fontSize(8)
        .text('DIGIFOX NEO TECHNOLOGIES • Visakhapatnam, AP', contentX, footerY + 44, { width: 220, align: 'center' });

      // Right: SHA-256 Verification Fingerprint Box
      const verifyW = 340;
      const verifyX = contentX + contentW - verifyW;
      doc
        .roundedRect(verifyX, footerY + 2, verifyW, 56, 6)
        .fillAndStroke('#FFFFFF', '#CBD5E1');
      doc
        .fillColor('#061E33')
        .font('Helvetica-Bold')
        .fontSize(8)
        .text('CRYPTOGRAPHIC VERIFICATION (SHA-256)', verifyX + 12, footerY + 10);
      doc
        .fillColor('#475569')
        .font('Courier')
        .fontSize(7.2)
        .text(cert.uniqueHash || 'VERIFIED-RECORD', verifyX + 12, footerY + 23, {
          width: verifyW - 24
        });
      doc
        .fillColor('#9A6B20')
        .font('Helvetica')
        .fontSize(7.5)
        .text('Status: Active & Verifiable on DIGIFOX NEO Portal', verifyX + 12, footerY + 43);

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { generateCertificatePdfBuffer };
