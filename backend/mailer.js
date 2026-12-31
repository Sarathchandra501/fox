// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - EMAIL DISPATCHER (NODEMAILER SMTP + SQLITE OUTBOX)
// ==============================================================================

const tls = require('tls');
const net = require('net');

const REGISTERED_ENQUIRY_EMAIL = (process.env.DIGIFOX_ENQUIRY_EMAIL || 'digifoxneotech@gmail.com').trim().toLowerCase();

function sendViaSmtp({ host, port, secure, user, pass, from, fromLabel, to, replyTo, subject, textBody }) {
  return new Promise((resolve, reject) => {
    const connectOpts = { host, port };
    const socket = secure ? tls.connect(connectOpts) : net.createConnection(connectOpts);
    let buffer = '';
    let step = 0;

    const fail = (err) => {
      try { socket.destroy(); } catch (e) {}
      reject(err);
    };

    socket.setTimeout(6000, () => fail(new Error('SMTP connection timed out')));
    socket.on('error', fail);

    const writeCmd = (cmd) => socket.write(`${cmd}\r\n`);

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      if (!buffer.endsWith('\n')) return;
      const lines = buffer.trim().split(/\r?\n/);
      const lastLine = lines[lines.length - 1];
      if (!/^\d{3}\s/.test(lastLine)) return;
      const code = parseInt(lastLine.slice(0, 3), 10);
      buffer = '';

      if (code >= 400) {
        return fail(new Error(`SMTP error ${code}: ${lastLine}`));
      }

      if (step === 0) {
        step = 1;
        writeCmd('EHLO digifoxneo.local');
      } else if (step === 1) {
        step = 2;
        writeCmd('AUTH LOGIN');
      } else if (step === 2) {
        step = 3;
        writeCmd(Buffer.from(user).toString('base64'));
      } else if (step === 3) {
        step = 4;
        writeCmd(Buffer.from(pass).toString('base64'));
      } else if (step === 4) {
        step = 5;
        writeCmd(`MAIL FROM:<${from}>`);
      } else if (step === 5) {
        step = 6;
        writeCmd(`RCPT TO:<${to}>`);
      } else if (step === 6) {
        step = 7;
        writeCmd('DATA');
      } else if (step === 7) {
        step = 8;
        const headers = [
          `From: "${fromLabel || 'DIGIFOX NEO TECHNOLOGIES'}" <${from}>`,
          `To: <${to}>`,
          replyTo ? `Reply-To: <${replyTo}>` : null,
          `Subject: ${subject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=UTF-8'
        ].filter(Boolean);
        const msg = [
          ...headers,
          '',
          textBody.replace(/\r?\n\./g, '\r\n..'),
          '.'
        ].join('\r\n');
        socket.write(`${msg}\r\n`);
      } else if (step === 8) {
        step = 9;
        writeCmd('QUIT');
        socket.end();
        resolve(true);
      }
    });
  });
}

async function deliverEmail({ to, fromLabel, replyTo, subject, textBody, fallbackStatus }) {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || '587', 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const mailFrom = process.env.MAIL_FROM || smtpUser || 'noreply@digifoxneo.com';

  if (smtpHost && smtpUser && smtpPass) {
    try {
      await sendViaSmtp({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465 || process.env.SMTP_SECURE === 'true',
        user: smtpUser,
        pass: smtpPass,
        from: mailFrom,
        fromLabel,
        to,
        replyTo,
        subject,
        textBody
      });
      return 'SMTP_DELIVERED';
    } catch (err) {
      return 'OUTBOX_QUEUED_SMTP_RETRY';
    }
  }
  return fallbackStatus || 'OUTBOX_RECORDED';
}

async function dispatchRegisteredTicketEmail({ db, ticket, eventType }) {
  const recipientEmail = (ticket.requesterEmail || '').trim().toLowerCase();
  if (!recipientEmail || !recipientEmail.includes('@')) {
    return { recipientEmail: '', deliveryStatus: 'SKIPPED_INVALID_EMAIL' };
  }

  const subject = `[${ticket.ticketCode}] Grievance Update — Status: ${ticket.status}`;
  const bodyPreview = [
    `Hello ${ticket.studentName || 'Portal Member'},`,
    '',
    `Ticket ID: ${ticket.ticketCode}`,
    `Category: ${ticket.category}`,
    `Subject: ${ticket.subject}`,
    `Current Status: ${ticket.status}`,
    `Registered Email: ${recipientEmail}`,
    ticket.adminResponse ? `Resolution Note: ${ticket.adminResponse}` : '',
    '',
    'Sign in to your DIGIFOX portal to review full ticket details.'
  ]
    .filter(Boolean)
    .join('\n');

  const deliveryStatus = await deliverEmail({
    to: recipientEmail,
    fromLabel: 'DIGIFOX Grievance Cell',
    subject,
    textBody: bodyPreview,
    fallbackStatus: 'OUTBOX_RECORDED_REGISTERED_EMAIL'
  });

  return db.recordTicketNotification({
    ticketId: ticket.id,
    recipientEmail,
    eventType,
    subject,
    bodyPreview,
    deliveryStatus
  });
}

async function dispatchServiceEnquiryEmail({ db, enquiry }) {
  const recipientEmail = REGISTERED_ENQUIRY_EMAIL;
  const subject = `[${enquiry.referenceId}] New Service Enquiry: ${enquiry.serviceTitle} — ${enquiry.name}`;
  const bodyPreview = [
    'New client service enquiry submitted via Enquire Now:',
    '',
    `Reference ID: ${enquiry.referenceId}`,
    `Service Requested: ${enquiry.serviceTitle}`,
    `Client Name: ${enquiry.name}`,
    `Client Email: ${enquiry.email}`,
    `Client Phone: ${enquiry.phone || 'Not provided'}`,
    '',
    'Requirements:',
    enquiry.message
  ].join('\n');

  const deliveryStatus = await deliverEmail({
    to: recipientEmail,
    fromLabel: 'DIGIFOX Client Enquiries',
    replyTo: enquiry.email,
    subject,
    textBody: bodyPreview,
    fallbackStatus: 'OUTBOX_RECORDED_DIGIFOX_EMAIL'
  });

  return db.recordEnquiryNotification({
    enquiryId: enquiry.id,
    recipientEmail,
    clientEmail: enquiry.email,
    subject,
    bodyPreview,
    deliveryStatus
  });
}

// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - SMTP EMAIL TRANSPORT SERVICE
// Provider: Gmail SMTP (STARTTLS on port 587)
// Configurable via SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_NOTIFY_TO
// ==============================================================================

const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const { generateCertificatePdfBuffer } = require('./certificatePdf');

function loadEnvFiles() {
  [path.join(__dirname, '.env'), path.join(__dirname, '..', '.env')].forEach((envPath) => {
    try {
      if (!fs.existsSync(envPath)) return;
      fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach((raw) => {
        const line = raw.trim();
        if (!line || line.startsWith('#')) return;
        const eq = line.indexOf('=');
        if (eq === -1) return;
        const key = line.slice(0, eq).trim();
        let val = line.slice(eq + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        if (key && process.env[key] === undefined) {
          process.env[key] = val;
        }
      });
    } catch (e) {}
  });
}

loadEnvFiles();

const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
const SMTP_PORT = parseInt(process.env.SMTP_PORT || '587', 10);
const SMTP_SECURE = process.env.SMTP_SECURE === 'true' || SMTP_PORT === 465;
const SMTP_USER = (process.env.SMTP_USER || '').trim();
const SMTP_PASS = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
const SMTP_FROM = process.env.SMTP_FROM || (SMTP_USER ? `DIGIFOX NEO TECHNOLOGIES <${SMTP_USER}>` : 'DIGIFOX NEO TECHNOLOGIES <noreply@digifoxneo.com>');
const SMTP_NOTIFY_TO = (process.env.SMTP_NOTIFY_TO || process.env.DIGIFOX_ENQUIRY_EMAIL || 'digifoxneotech@gmail.com').trim();
const SMTP_CONFIGURED = Boolean(SMTP_USER && SMTP_PASS);
const IS_LOCAL_SMTP_HOST = SMTP_HOST === '127.0.0.1' || SMTP_HOST === 'localhost';

const transporter = SMTP_CONFIGURED
  ? nodemailer.createTransport({
      pool: true,
      maxConnections: 3,
      maxMessages: 50,
      connectionTimeout: 8000,
      greetingTimeout: 8000,
      socketTimeout: 12000,
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_SECURE,
      auth: {
        user: SMTP_USER,
        pass: SMTP_PASS
      },
      ...(IS_LOCAL_SMTP_HOST ? { ignoreTLS: true } : { tls: { rejectUnauthorized: true } })
    })
  : null;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function closeMailer() {
  if (transporter && typeof transporter.close === 'function') {
    try {
      transporter.close();
    } catch {
      // Ignore close errors during shutdown
    }
  }
}

async function verifySmtpConnection() {
  if (!transporter) {
    return {
      ok: false,
      configured: false,
      host: SMTP_HOST,
      port: SMTP_PORT,
      user: SMTP_USER || '(not set)',
      error: 'SMTP_USER / SMTP_PASS not configured in backend/.env'
    };
  }
  try {
    await transporter.verify();
    return { ok: true, configured: true, host: SMTP_HOST, port: SMTP_PORT, user: SMTP_USER };
  } catch (err) {
    return { ok: false, configured: true, host: SMTP_HOST, port: SMTP_PORT, user: SMTP_USER, error: err.message };
  }
}

async function sendMailSafe({ to, replyTo, subject, html, text, attachments }) {
  if (!transporter) {
    return { sent: false, error: 'SMTP_USER / SMTP_PASS not configured in backend/.env' };
  }
  try {
    const info = await transporter.sendMail({
      from: SMTP_FROM,
      to: to || SMTP_NOTIFY_TO,
      ...(replyTo ? { replyTo } : {}),
      subject,
      text,
      html,
      ...(Array.isArray(attachments) && attachments.length > 0 ? { attachments } : {})
    });
    console.log(`[SMTP] Email delivered (${info.messageId}) -> ${to || SMTP_NOTIFY_TO} | "${subject}"`);
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    console.warn(`[SMTP] Delivery note for "${subject}": ${err.message}`);
    return { sent: false, error: err.message };
  }
}

function queueMailAsync(mailPayload) {
  if (!transporter) return Promise.resolve({ sent: false, queued: false, error: 'SMTP not configured' });
  return new Promise((resolve) => {
    setImmediate(() => {
      sendMailSafe(mailPayload).then(resolve).catch((err) => resolve({ sent: false, error: err?.message }));
    });
  });
}

async function sendEnquiryNotification(enquiry) {
  const adminHtml = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0a3d62;color:#fff;padding:20px 24px;border-bottom:4px solid #C68A2B;">
        <h2 style="margin:0;font-size:18px;">New Service Enquiry — ${escapeHtml(enquiry.referenceId)}</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#e0a648;">DIGIFOX NEO TECHNOLOGIES Portal</p>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
        <p><strong>Service Requested:</strong> ${escapeHtml(enquiry.serviceTitle)}</p>
        <p><strong>Reference:</strong> ${escapeHtml(enquiry.referenceId)}</p>
        <p><strong>Source Page:</strong> ${escapeHtml(enquiry.sourcePage || '/')}</p>
        <p><strong>Client Name:</strong> ${escapeHtml(enquiry.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(enquiry.email)}</p>
        <p><strong>Phone / WhatsApp:</strong> ${escapeHtml(enquiry.phone || 'Not provided')}</p>
        <p style="margin-top:12px;padding:10px 12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;font-size:12px;color:#334155;">
          Review the full project brief, assign an owner and record follow-up actions in the Admin Leads CRM.
        </p>
      </div>
    </div>
  `;

  const clientHtml = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0a3d62;color:#fff;padding:20px 24px;border-bottom:4px solid #C68A2B;">
        <h2 style="margin:0;font-size:18px;">Enquiry Received (${escapeHtml(enquiry.referenceId)})</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#e0a648;">DIGIFOX NEO TECHNOLOGIES</p>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
        <p>Dear ${escapeHtml(enquiry.name)},</p>
        <p>Thank you for contacting DIGIFOX NEO TECHNOLOGIES regarding <strong>${escapeHtml(enquiry.serviceTitle)}</strong>. We have received your inquiry and will review the details provided. A member of our team will contact you to discuss your requirements and the appropriate next steps.</p>
        <p style="margin:12px 0;padding:10px 12px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;">
          <strong>Inquiry reference:</strong> ${escapeHtml(enquiry.referenceId)}<br/>
          <strong>Service requested:</strong> ${escapeHtml(enquiry.serviceTitle)}<br/>
          <strong>Date received:</strong> ${escapeHtml(new Date(enquiry.createdAt || Date.now()).toLocaleDateString('en-IN'))}
        </p>
        <p>You may reply to this email if you wish to provide additional information.</p>
        <p style="font-size:12px;color:#64748b;margin-top:20px;">
          Regards,<br/>Business Development Team<br/>
          DIGIFOX NEO TECHNOLOGIES / www.digifoxneotech.online<br/>
          Registered Office: Sreemitra Heights, Block 1, RRV Puram, 530029, Visakhapatnam, Andhra Pradesh
        </p>
      </div>
    </div>
  `;

  const results = await Promise.all([
    sendMailSafe({
      to: SMTP_NOTIFY_TO,
      replyTo: enquiry.email,
      subject: `[${enquiry.referenceId}] New ${enquiry.serviceTitle} inquiry`,
      text: `Reference: ${enquiry.referenceId}\nService: ${enquiry.serviceTitle}\nSource: ${enquiry.sourcePage || '/'}\nName: ${enquiry.name}\nEmail: ${enquiry.email}\nPhone: ${enquiry.phone || 'Not provided'}\n\nOpen the Admin Leads CRM to review the project brief and assign an owner.`,
      html: adminHtml
    }),
    sendMailSafe({
      to: enquiry.email,
      subject: 'We have received your inquiry – DIGIFOX NEO TECHNOLOGIES',
      text: `Dear ${enquiry.name},\n\nThank you for contacting DIGIFOX NEO TECHNOLOGIES regarding ${enquiry.serviceTitle}. We have received your inquiry and will review the details provided. A member of our team will contact you to discuss your requirements and the appropriate next steps.\n\nInquiry reference: ${enquiry.referenceId}\nService requested: ${enquiry.serviceTitle}\nDate received: ${new Date(enquiry.createdAt || Date.now()).toLocaleDateString('en-IN')}\n\nYou may reply to this email if you wish to provide additional information.\n\nRegards,\nBusiness Development Team\nDIGIFOX NEO TECHNOLOGIES / www.digifoxneotech.online`,
      html: clientHtml
    })
  ]);

  return results;
}

async function sendStudentRegistrationEmail(user) {
  const welcomeHtml = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0a3d62;color:#fff;padding:20px 24px;border-bottom:4px solid #C68A2B;">
        <h2 style="margin:0;font-size:18px;">Student Intern Registration Confirmed</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#e0a648;">DIGIFOX NEO TECHNOLOGIES Training Centre</p>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
        <p>Dear ${escapeHtml(user.name)},</p>
        <p>Your student intern portal profile has been activated.</p>
        <ul>
          <li><strong>Email:</strong> ${escapeHtml(user.email)}</li>
          <li><strong>Institution:</strong> ${escapeHtml(user.organizationOrCollege || 'Registered College')}</li>
          <li><strong>Enrollment / Roll ID:</strong> ${escapeHtml(user.enrollmentNumber || 'N/A')}</li>
        </ul>
        <p>You may now sign in under <strong>Student Intern (ROLE_STUDENT)</strong>, enroll in your course track, and submit daily Git logs.</p>
      </div>
    </div>
  `;

  return Promise.all([
    sendMailSafe({
      to: user.email,
      subject: 'Welcome to DIGIFOX NEO TECHNOLOGIES — Student Portal Activated',
      text: `Dear ${user.name},\n\nYour student portal account (${user.email}) is active. Sign in as ROLE_STUDENT to enroll in a course track.\n\nDIGIFOX NEO TECHNOLOGIES`,
      html: welcomeHtml
    }),
    sendMailSafe({
      to: SMTP_NOTIFY_TO,
      subject: `New Student Registered: ${user.name} (${user.organizationOrCollege || 'College'})`,
      text: `Name: ${user.name}\nEmail: ${user.email}\nPhone: ${user.phone}\nCollege: ${user.organizationOrCollege}\nEnrollment ID: ${user.enrollmentNumber}`,
      html: `<p>New student registered: <strong>${escapeHtml(user.name)}</strong> (${escapeHtml(user.email)}) from ${escapeHtml(user.organizationOrCollege)} [${escapeHtml(user.enrollmentNumber)}].</p>`
    })
  ]);
}

async function sendGrievanceNotification(ticket, userEmail) {
  return sendMailSafe({
    to: SMTP_NOTIFY_TO,
    ...(userEmail ? { replyTo: userEmail } : {}),
    subject: `[Grievance #${ticket.id} | ${ticket.priority}] ${ticket.subject}`,
    text: `Ticket #${ticket.id}\nStudent: ${ticket.studentName}\nCategory: ${ticket.category}\nPriority: ${ticket.priority}\n\n${ticket.description}`,
    html: `<p><strong>Grievance Ticket #${ticket.id}</strong> (${escapeHtml(ticket.priority)})</p><p><strong>Submitted By:</strong> ${escapeHtml(ticket.studentName)}</p><p><strong>Category:</strong> ${escapeHtml(ticket.category)}</p><p><strong>Subject:</strong> ${escapeHtml(ticket.subject)}</p><p>${escapeHtml(ticket.description)}</p>`
  });
}

async function sendGrievanceResolutionEmail(ticket, recipientEmail) {
  if (!recipientEmail) return { sent: false };
  return sendMailSafe({
    to: recipientEmail,
    subject: `Grievance Ticket #${ticket.id} Resolved — DIGIFOX NEO TECHNOLOGIES`,
    text: `Your grievance ticket #${ticket.id} (${ticket.subject}) has been marked RESOLVED.\n\nResolution Note:\n${ticket.adminResponse}`,
    html: `<p>Your grievance ticket <strong>#${ticket.id} (${escapeHtml(ticket.subject)})</strong> has been marked <strong>RESOLVED</strong>.</p><p><strong>Ombudsman Resolution:</strong> ${escapeHtml(ticket.adminResponse)}</p>`
  });
}

async function sendCertificateIssuedEmail(cert, studentEmail) {
  if (!studentEmail) return { sent: false };

  let attachments = [];
  try {
    const pdfBuffer = await generateCertificatePdfBuffer(cert);
    if (pdfBuffer && pdfBuffer.length > 0) {
      attachments = [
        {
          filename: `${(cert.certificateId || 'DIGIFOX-Certificate').replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ];
    }
  } catch (err) {
    console.warn(`[CERTIFICATE PDF] Could not generate PDF attachment for ${cert.certificateId}: ${err.message}`);
  }

  const bodyHtml = `
    <p style="margin:0 0 14px;color:#0f172a;font-size:15px;line-height:1.6;">
      Dear <strong>${escapeHtml(cert.studentName || 'Learner')}</strong>,
    </p>
    <p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:1.65;">
      Congratulations on completing <strong>${escapeHtml(cert.internshipTitle || 'your technical program')}</strong> with DIGIFOX NEO TECHNOLOGIES. We are pleased to attach your official, downloadable <strong>PDF Certificate of Completion</strong> directly to this email.
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:18px;">
      <tr>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;width:170px;">Certificate ID</td>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#061e33;font-family:monospace;">${escapeHtml(cert.certificateId)}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Program &amp; Domain</td>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#0f172a;">${escapeHtml(cert.internshipTitle)} (${escapeHtml(cert.technologyDomain || 'Engineering')})</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Performance Grade</td>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#9a6b20;">${escapeHtml(cert.gradeOrEvaluation || 'Distinction (A+)')}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Completion Date</td>
        <td style="padding:10px 16px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#334155;">${escapeHtml(cert.completionDate || cert.issueDate)}</td>
      </tr>
      <tr>
        <td style="padding:10px 16px;font-size:12px;color:#64748b;">Verification Hash</td>
        <td style="padding:10px 16px;font-size:11px;color:#475569;font-family:monospace;word-break:break-all;">${escapeHtml(cert.uniqueHash)}</td>
      </tr>
    </table>
    <p style="margin:0;color:#475569;font-size:13px;line-height:1.6;">
      You can also download this certificate anytime from the <strong>Certificates &amp; Remarks</strong> section of your Student Portal. Wishing you continued success ahead!
    </p>
  `;

  const html = buildExclusiveEmailShell({
    preheader: `Congratulations ${cert.studentName}! Your official PDF certificate (${cert.certificateId}) is attached.`,
    eyebrow: 'DIGIFOX NEO TECHNOLOGIES • OFFICIAL COMPLETION CREDENTIAL',
    title: 'Certificate of Completion',
    subtitle: `${cert.internshipTitle} • ${cert.duration || 'Cohort Program'}`,
    badgeText: 'CERTIFIED',
    bodyHtml
  });

  const text =
    `Dear ${cert.studentName},\n\n` +
    `Congratulations on completing ${cert.internshipTitle} with DIGIFOX NEO TECHNOLOGIES!\n` +
    `Your downloadable PDF Certificate of Completion is attached to this email.\n\n` +
    `Certificate ID: ${cert.certificateId}\n` +
    `Grade: ${cert.gradeOrEvaluation}\n` +
    `Completion Date: ${cert.completionDate || cert.issueDate}\n` +
    `SHA-256 Verification Hash: ${cert.uniqueHash}\n\n` +
    `Warm regards,\nDIGIFOX NEO TECHNOLOGIES`;

  return sendMailSafe({
    to: studentEmail,
    subject: `Congratulations! Your Certificate of Completion (${cert.certificateId}) — DIGIFOX NEO TECHNOLOGIES`,
    text,
    html,
    attachments
  });
}

function formatRoleDisplay(role) {
  const map = {
    ROLE_ADMIN: 'Corporate Mentor & Admin (ROLE_ADMIN)',
    ROLE_TEACHER: 'Technical Faculty & Instructor (ROLE_TEACHER)',
    ROLE_EVALUATOR: 'Academic Evaluator & Auditor (ROLE_EVALUATOR)',
    ROLE_STUDENT: 'Technical Engineering Intern (ROLE_STUDENT)'
  };
  return map[role] || role || 'Portal Member';
}

function buildExclusiveEmailShell({
  preheader,
  eyebrow,
  title,
  subtitle,
  badgeText,
  bodyHtml
}) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#0b1726;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(preheader || title)}</div>
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#0b1726;padding:32px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" cellpadding="0" cellspacing="0" width="620" style="max-width:620px;width:100%;background-color:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #d4af37;box-shadow:0 24px 60px rgba(2,10,22,0.45);">
          <!-- Top Gold Hairline -->
          <tr>
            <td style="height:5px;background:linear-gradient(90deg,#9b6a1b 0%,#e0a648 50%,#9b6a1b 100%);background-color:#C68A2B;font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Executive Obsidian Header -->
          <tr>
            <td style="background-color:#041221;background:linear-gradient(135deg,#041221 0%,#0a2847 100%);padding:30px 32px 26px 32px;border-bottom:2px solid #C68A2B;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td valign="middle">
                    <div style="font-size:11px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#e0a648;margin-bottom:8px;">
                      ${escapeHtml(eyebrow || 'DIGIFOX NEO TECHNOLOGIES • SECURITY GATEWAY')}
                    </div>
                    <div style="font-size:24px;font-weight:800;letter-spacing:-0.4px;color:#ffffff;line-height:1.25;">
                      ${escapeHtml(title)}
                    </div>
                    ${subtitle ? `<div style="font-size:13px;color:#cbd5e1;margin-top:6px;line-height:1.5;">${escapeHtml(subtitle)}</div>` : ''}
                  </td>
                  ${badgeText ? `
                  <td valign="top" align="right" style="padding-left:12px;">
                    <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:rgba(198,138,43,0.16);border:1px solid #C68A2B;color:#f3c873;font-size:10px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;white-space:nowrap;">
                      ${escapeHtml(badgeText)}
                    </span>
                  </td>` : ''}
                </tr>
              </table>
            </td>
          </tr>
          <!-- Primary Content Body -->
          <tr>
            <td style="padding:32px;background-color:#ffffff;color:#1e293b;font-size:14px;line-height:1.7;">
              ${bodyHtml}
            </td>
          </tr>
          <!-- Security Footer -->
          <tr>
            <td style="background-color:#f8fafc;border-top:1px solid #e2e8f0;padding:22px 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
                <tr>
                  <td style="font-size:12px;color:#475569;line-height:1.6;">
                    <strong style="color:#041221;letter-spacing:0.3px;">DIGIFOX NEO TECHNOLOGIES</strong><br/>
                    Sreemitra Heights, Block 1, RRV Puram, Visakhapatnam 530029, Andhra Pradesh<br/>
                    <span style="color:#64748b;">Support: +91 7780376984 / +91 8919254335 &bull; ${escapeHtml(SMTP_USER)}</span>
                  </td>
                </tr>
                <tr>
                  <td style="padding-top:10px;font-size:11px;color:#94a3b8;line-height:1.5;">
                    This automated security dispatch was generated by the DIGIFOX Identity Verification Engine. Never forward or disclose your One-Time Passcode to third parties.
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildOtpVaultBlock(otp, expiresInMinutes, label) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:24px 0;">
      <tr>
        <td align="center" style="background-color:#f8fafc;background:linear-gradient(180deg,#fdfbf7 0%,#f8fafc 100%);border:2px solid #C68A2B;border-radius:14px;padding:24px 20px;">
          <div style="font-size:11px;font-weight:800;letter-spacing:2px;text-transform:uppercase;color:#8a5d14;margin-bottom:10px;">
            ${escapeHtml(label || 'ONE-TIME VERIFICATION PASSCODE')}
          </div>
          <div style="display:inline-block;background-color:#041221;border-radius:12px;padding:14px 28px;border:1px solid #1e3a5f;">
            <span style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:800;letter-spacing:10px;color:#f3c873;padding-left:10px;">
              ${escapeHtml(otp)}
            </span>
          </div>
          <div style="margin-top:12px;font-size:12px;color:#475569;">
            Valid for <strong style="color:#041221;">${expiresInMinutes} minutes</strong> &bull; Single-use security token
          </div>
        </td>
      </tr>
    </table>
  `;
}

async function sendAccountVerificationOtpEmail({ name, email, role, otp, expiresInMinutes = 10, organizationOrCollege }) {
  const roleLabel = formatRoleDisplay(role);
  const displayName = name || 'Portal Member';
  const org = organizationOrCollege || 'DIGIFOX NEO Portal';

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;">Dear <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 16px 0;color:#334155;">
      Welcome to <strong>DIGIFOX NEO TECHNOLOGIES</strong>. Before your account can access the portal, we require email ownership verification for your newly created credentials.
    </p>
    ${buildOtpVaultBlock(otp, expiresInMinutes, 'ACCOUNT ACTIVATION OTP')}
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:20px;">
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;width:36%;">Registered Email</td>
        <td style="padding:14px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(email)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Assigned Role</td>
        <td style="padding:14px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#8a5d14;">${escapeHtml(roleLabel)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;font-size:12px;color:#64748b;">Institution / Unit</td>
        <td style="padding:14px 18px;font-size:13px;font-weight:600;color:#0f172a;">${escapeHtml(org)}</td>
      </tr>
    </table>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#fffbeb;border-left:4px solid #C68A2B;border-radius:6px;">
      <tr>
        <td style="padding:12px 16px;font-size:12.5px;color:#78350f;line-height:1.6;">
          <strong>Security Notice:</strong> Enter the 6-digit passcode on the verification screen to activate your role access. If you did not create this account, please disregard this email.
        </td>
      </tr>
    </table>
  `;

  const html = buildExclusiveEmailShell({
    preheader: `Your DIGIFOX NEO verification OTP is ${otp} (expires in ${expiresInMinutes} minutes).`,
    eyebrow: 'DIGIFOX NEO TECHNOLOGIES • ACCOUNT VERIFICATION',
    title: 'Verify Your Portal Account',
    subtitle: 'Complete your one-time security check to activate portal login.',
    badgeText: 'OTP REQUIRED',
    bodyHtml
  });

  const text = `Dear ${displayName},\n\nYour DIGIFOX NEO TECHNOLOGIES verification code is: ${otp}\n\nAccount Email: ${email}\nAssigned Role: ${roleLabel}\nInstitution: ${org}\nValid For: ${expiresInMinutes} minutes\n\nEnter this 6-digit OTP on the verification screen to activate your account and sign in.\n\nDIGIFOX NEO TECHNOLOGIES`;

  return sendMailSafe({
    to: email,
    subject: `${otp} is your DIGIFOX NEO verification code`,
    text,
    html
  });
}

async function sendAccountActivatedEmail({ name, email, role, organizationOrCollege }) {
  const roleLabel = formatRoleDisplay(role);
  const displayName = name || 'Portal Member';
  const org = organizationOrCollege || 'DIGIFOX NEO Portal';

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;">Dear <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 18px 0;color:#334155;">
      Your email verification succeeded and your <strong>DIGIFOX NEO TECHNOLOGIES</strong> portal account is now <strong>ACTIVE</strong>.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;margin-bottom:20px;">
      <tr>
        <td style="padding:18px 20px;">
          <div style="font-size:12px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#065f46;margin-bottom:6px;">
            IDENTITY VERIFIED &amp; ACTIVATED
          </div>
          <div style="font-size:13px;color:#064e3b;line-height:1.6;">
            <strong>Email:</strong> ${escapeHtml(email)}<br/>
            <strong>Active Role:</strong> ${escapeHtml(roleLabel)}<br/>
            <strong>Organization:</strong> ${escapeHtml(org)}
          </div>
        </td>
      </tr>
    </table>
    <p style="margin:0;color:#475569;font-size:13.5px;">
      You may now sign in on the portal Sign In page by selecting your assigned role and entering your credentials.
    </p>
  `;

  const html = buildExclusiveEmailShell({
    preheader: `Your DIGIFOX NEO portal account (${email}) is verified and active.`,
    eyebrow: 'DIGIFOX NEO TECHNOLOGIES • PORTAL ACTIVATED',
    title: 'Account Verified & Ready',
    subtitle: 'Role-based workspace access is now enabled for sign-in.',
    badgeText: 'ACTIVE',
    bodyHtml
  });

  await Promise.all([
    sendMailSafe({
      to: email,
      subject: `Welcome to DIGIFOX NEO — Account Activated (${roleLabel})`,
      text: `Dear ${displayName},\n\nYour DIGIFOX NEO TECHNOLOGIES account (${email}) under ${roleLabel} is now verified and ACTIVE. You may sign in immediately.\n\nDIGIFOX NEO TECHNOLOGIES`,
      html
    }),
    sendMailSafe({
      to: SMTP_NOTIFY_TO,
      subject: `Verified New Account: ${displayName} [${role}]`,
      text: `Verified account:\nName: ${displayName}\nEmail: ${email}\nRole: ${role}\nOrganization: ${org}`,
      html: `<p>New verified portal account activated:</p><p><strong>${escapeHtml(displayName)}</strong> (${escapeHtml(email)})<br/>Role: <strong>${escapeHtml(role)}</strong><br/>Organization: ${escapeHtml(org)}</p>`
    })
  ]);
}

async function sendPasswordResetOtpEmail({ name, email, role, otp, expiresInMinutes = 10 }) {
  const roleLabel = formatRoleDisplay(role);
  const displayName = name || 'Portal Member';
  const requestedAt = new Date().toUTCString();

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;">Dear <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 16px 0;color:#334155;">
      We received a request to reset the password for your <strong>DIGIFOX NEO TECHNOLOGIES</strong> portal account. Use the verification code below to confirm your identity and set a new password.
    </p>
    ${buildOtpVaultBlock(otp, expiresInMinutes, 'PASSWORD RESET PASSCODE')}
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:20px;">
      <tr>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;width:36%;">Account Email</td>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(email)}</td>
      </tr>
      <tr>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Account Role</td>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#8a5d14;">${escapeHtml(roleLabel)}</td>
      </tr>
      <tr>
        <td style="padding:12px 18px;font-size:12px;color:#64748b;">Request Timestamp</td>
        <td style="padding:12px 18px;font-size:12.5px;color:#334155;">${escapeHtml(requestedAt)}</td>
      </tr>
    </table>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#fef2f2;border-left:4px solid #dc2626;border-radius:6px;">
      <tr>
        <td style="padding:12px 16px;font-size:12.5px;color:#7f1d1d;line-height:1.6;">
          <strong>Did not request a reset?</strong> Do not share this code with anyone. You can safely ignore this message — your current password remains unchanged.
        </td>
      </tr>
    </table>
  `;

  const html = buildExclusiveEmailShell({
    preheader: `${otp} is your DIGIFOX NEO password reset verification code.`,
    eyebrow: 'DIGIFOX NEO TECHNOLOGIES • SECURITY RECOVERY',
    title: 'Password Reset Verification',
    subtitle: 'Authorize password recovery using your one-time security code.',
    badgeText: 'RECOVERY OTP',
    bodyHtml
  });

  const text = `Dear ${displayName},\n\nUse this 6-digit OTP to reset your DIGIFOX NEO TECHNOLOGIES password: ${otp}\n\nAccount: ${email}\nRole: ${roleLabel}\nValid For: ${expiresInMinutes} minutes\n\nIf you did not request a password reset, ignore this email.\n\nDIGIFOX NEO TECHNOLOGIES`;

  return sendMailSafe({
    to: email,
    subject: `${otp} — Password Reset Verification Code (DIGIFOX NEO)`,
    text,
    html
  });
}

async function sendPasswordResetSuccessEmail({ name, email, role }) {
  const roleLabel = formatRoleDisplay(role);
  const displayName = name || 'Portal Member';
  const updatedAt = new Date().toUTCString();

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;">Dear <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 18px 0;color:#334155;">
      This is a security confirmation that the password for your <strong>DIGIFOX NEO TECHNOLOGIES</strong> portal account (<strong>${escapeHtml(email)}</strong> &bull; ${escapeHtml(roleLabel)}) was successfully updated on <strong>${escapeHtml(updatedAt)}</strong>.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f8fafc;border-left:4px solid #0a3d62;border-radius:6px;">
      <tr>
        <td style="padding:12px 16px;font-size:12.5px;color:#334155;line-height:1.6;">
          You can now sign in with your new password. If you did not authorize this change, contact our security administrator immediately at ${escapeHtml(SMTP_USER)}.
        </td>
      </tr>
    </table>
  `;

  const html = buildExclusiveEmailShell({
    preheader: `Security notice: your DIGIFOX NEO password was changed.`,
    eyebrow: 'DIGIFOX NEO TECHNOLOGIES • SECURITY ALERT',
    title: 'Password Successfully Updated',
    subtitle: 'Your updated credentials are now active for portal sign-in.',
    badgeText: 'SECURED',
    bodyHtml
  });

  return sendMailSafe({
    to: email,
    subject: 'Security Notice: Password Updated — DIGIFOX NEO TECHNOLOGIES',
    text: `Dear ${displayName},\n\nThe password for your DIGIFOX NEO account (${email}) was updated on ${updatedAt}. You can now sign in with your new password.\n\nDIGIFOX NEO TECHNOLOGIES`,
    html
  });
}

async function sendEnquiryFollowUpEmail({ enquiry, replyMessage, pipelineStatus, responderName }) {
  if (!enquiry?.email) return { sent: false, error: 'Client email missing' };
  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;">Dear <strong>${escapeHtml(enquiry.name)}</strong>,</p>
    <p style="margin:0 0 14px 0;color:#334155;">
      Thank you for your interest in <strong>${escapeHtml(enquiry.serviceTitle)}</strong> (Ref: <strong>${escapeHtml(enquiry.referenceId)}</strong>). Here is an update from our engineering team:
    </p>
    <div style="background-color:#f8fafc;border-left:4px solid #C68A2B;border-radius:8px;padding:16px;margin:16px 0;color:#0f172a;font-size:14px;line-height:1.7;">
      ${escapeHtml(replyMessage).replace(/\n/g, '<br/>')}
    </div>
    <p style="margin:12px 0 0 0;font-size:12.5px;color:#475569;">
      Current Enquiry Stage: <strong style="color:#8a5d14;">${escapeHtml(pipelineStatus)}</strong> &bull; Responded by: ${escapeHtml(responderName || 'DIGIFOX Executive Team')}
    </p>
  `;

  const html = buildExclusiveEmailShell({
    preheader: `Update regarding your ${enquiry.serviceTitle} enquiry (${enquiry.referenceId})`,
    eyebrow: 'DIGIFOX NEO TECHNOLOGIES • CLIENT ADVISORY',
    title: `Update on Enquiry ${enquiry.referenceId}`,
    subtitle: enquiry.serviceTitle,
    badgeText: pipelineStatus,
    bodyHtml
  });

  return sendMailSafe({
    to: enquiry.email,
    replyTo: SMTP_USER,
    subject: `Re: [${enquiry.referenceId}] ${enquiry.serviceTitle} — DIGIFOX NEO TECHNOLOGIES`,
    text: `Dear ${enquiry.name},\n\nRegarding your enquiry (${enquiry.referenceId} - ${enquiry.serviceTitle}):\n\n${replyMessage}\n\nStage: ${pipelineStatus}\n\nDIGIFOX NEO TECHNOLOGIES`,
    html
  });
}

async function sendEnrollmentNotification(enrollment, student, course) {
  const studentEmail = (student?.email || '').trim();
  const title = course?.title || 'Training Track';
  const code = course?.curriculumCode || `TRK-${course?.id || ''}`;

  const adminBody = `
    <p style="margin:0 0 12px 0;color:#0f172a;">A student has enrolled in a training track via <strong>Enroll Now</strong>:</p>
    <p style="margin:4px 0;"><strong>Student:</strong> ${escapeHtml(student?.name || 'Student')} (${escapeHtml(studentEmail)})</p>
    <p style="margin:4px 0;"><strong>College / Org:</strong> ${escapeHtml(student?.organizationOrCollege || 'N/A')}</p>
    <p style="margin:4px 0;"><strong>Track:</strong> ${escapeHtml(title)} (${escapeHtml(code)})</p>
    <p style="margin:4px 0;"><strong>Start Date:</strong> ${escapeHtml(enrollment?.startDate || '')}</p>
  `;
  const studentBody = `
    <p style="margin:0 0 12px 0;color:#0f172a;">Hello <strong>${escapeHtml(student?.name || 'Student')}</strong>,</p>
    <p style="margin:0 0 12px 0;color:#334155;">Your enrollment in <strong>${escapeHtml(title)}</strong> (${escapeHtml(code)}) is confirmed.</p>
    <p style="margin:0;color:#334155;">Sign in to your Student Dashboard to log daily tasks, Git commits, and module progress.</p>
  `;

  const tasks = [
    sendMailSafe({
      to: SMTP_NOTIFY_TO,
      replyTo: studentEmail || undefined,
      subject: `[DFX-ENR-${enrollment?.id || ''}] Student Enrolled: ${title} — ${student?.name || 'Student'}`,
      text: `Student ${student?.name} (${studentEmail}) enrolled in ${title} (${code}).`,
      html: buildExclusiveEmailShell({
        preheader: `New enrollment in ${title}`,
        eyebrow: 'DIGIFOX TRAINING ALERTS',
        title: 'New Student Training Enrollment',
        subtitle: title,
        badgeText: 'ENROLL NOW',
        bodyHtml: adminBody
      })
    })
  ];

  if (studentEmail) {
    tasks.push(
      sendMailSafe({
        to: studentEmail,
        subject: `Enrollment Confirmed — ${title} (${code})`,
        text: `Hello ${student?.name || 'Student'}, you are enrolled in ${title} (${code}).`,
        html: buildExclusiveEmailShell({
          preheader: `Enrolled in ${title}`,
          eyebrow: 'DIGIFOX TRAINING CENTRE',
          title: 'Training Enrollment Confirmed',
          subtitle: title,
          badgeText: 'ACTIVE',
          bodyHtml: studentBody
        })
      })
    );
  }

  const [businessRes, studentRes] = await Promise.all(tasks);
  return {
    businessAlertSent: Boolean(businessRes?.sent),
    studentEmailSent: Boolean(studentRes?.sent),
    error: studentRes?.error || businessRes?.error || null
  };
}

async function sendProvisionedCredentialsEmail({
  name,
  email,
  password,
  role,
  organizationOrCollege = '',
  assignedCourseTitles = [],
  requirePasswordChange = true
}) {
  const roleLabel = formatRoleDisplay(role);
  const displayName = name || 'Portal Member';
  const org = organizationOrCollege || 'DIGIFOX NEO TECHNOLOGIES';
  const defaultPortalUrl = process.env.NODE_ENV === 'production'
    ? 'https://www.digifoxneotech.online/login'
    : 'http://localhost:5173/login';
  const portalUrl = (process.env.DIGIFOX_PORTAL_URL || defaultPortalUrl).trim();
  const isEvaluator = role === 'ROLE_EVALUATOR';
  const coursesList = Array.isArray(assignedCourseTitles) && assignedCourseTitles.length > 0
    ? assignedCourseTitles.join(', ')
    : isEvaluator
    ? `College Scope: ${org}`
    : 'To be assigned by Corporate Admin';

  const bodyHtml = `
    <p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;">Dear <strong>${escapeHtml(displayName)}</strong>,</p>
    <p style="margin:0 0 16px 0;color:#334155;">
      A <strong>${escapeHtml(roleLabel)}</strong> portal account has been provisioned for you on <strong>DIGIFOX NEO TECHNOLOGIES</strong>. Use the registered email and generated strong temporary password below for your first sign-in.
    </p>
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="background-color:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:20px;">
      <tr>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;width:36%;">Login Portal</td>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0a3d62;">${escapeHtml(portalUrl)}</td>
      </tr>
      <tr>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Registered Email</td>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(email)}</td>
      </tr>
      <tr>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Generated Password</td>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-family:Consolas,monospace;font-weight:700;color:#8a5d14;">${escapeHtml(password)}</td>
      </tr>
      <tr>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Portal Role</td>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;">${escapeHtml(roleLabel)}</td>
      </tr>
      <tr>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:12px;color:#64748b;">Institution / College</td>
        <td style="padding:12px 18px;border-bottom:1px solid #e2e8f0;font-size:13px;color:#334155;">${escapeHtml(org)}</td>
      </tr>
      <tr>
        <td style="padding:12px 18px;font-size:12px;color:#64748b;">Scope / Courses</td>
        <td style="padding:12px 18px;font-size:13px;color:#334155;">${escapeHtml(coursesList)}</td>
      </tr>
    </table>
    <p style="margin:0;color:#475569;font-size:13px;">
      ${
        requirePasswordChange
          ? '<strong>First-Login Activation Steps:</strong> When you sign in for the first time with this generated password, the portal will dispatch a one-time verification OTP to your registered email and prompt you to set a new personal password before activating dashboard access.'
          : 'For security, please update your password after signing in.'
      }
    </p>
  `;

  const html = buildExclusiveEmailShell({
    preheader: `Your DIGIFOX NEO ${roleLabel} account credentials are ready.`,
    eyebrow: 'DIGIFOX NEO TECHNOLOGIES • ACCOUNT PROVISIONED',
    title: 'Your Portal Login Credentials',
    subtitle: `${roleLabel} workspace access provisioned by Corporate Admin.`,
    badgeText: role === 'ROLE_TEACHER' ? 'FACULTY' : 'PROVISIONED',
    bodyHtml
  });

  const text = `Dear ${displayName},\n\nYour DIGIFOX NEO TECHNOLOGIES account has been provisioned.\n\nPortal: ${portalUrl}\nRole: ${roleLabel}\nRegistered Email: ${email}\nGenerated Password: ${password}\nAssigned Courses: ${coursesList}\n\nWhen you sign in for the first time with this generated password, a verification OTP will be sent to your email and you will be prompted to set a permanent password to activate your account.\n\nDIGIFOX NEO TECHNOLOGIES`;

  return sendMailSafe({
    to: email,
    subject: `Your DIGIFOX NEO ${roleLabel} Account Credentials`,
    text,
    html
  });
}

async function sendLoginChallengeOtpEmail({
  name,
  email,
  role,
  otp,
  expiresInMinutes = 10,
  reason = 'FIRST_LOGIN_VERIFY',
  ipAddress = '',
  deviceLabel = ''
}) {
  const roleLabel = formatRoleDisplay(role);
  const displayName = name || 'Portal Member';
  const isFirstLogin = reason === 'FIRST_LOGIN_VERIFY';
  const isSuspicious = reason === 'SUSPICIOUS_ACTIVITY';
  const isRevoked = reason === 'REVOKED_DEVICE';

  const title = isFirstLogin
    ? 'First-Login Verification Code'
    : isSuspicious
      ? 'Suspicious Sign-In Security Verification'
      : isRevoked
        ? 'Re-Verify Trusted Device Sign-In'
        : 'New Device Sign-In Verification';

  const introText = isFirstLogin
    ? `You signed in using your generated credentials for <strong>${escapeHtml(roleLabel)}</strong>. Enter this one-time OTP to continue to your mandatory password setup and account activation.`
    : isSuspicious
      ? `Unusual sign-in activity was detected on your <strong>${escapeHtml(roleLabel)}</strong> account. Verify this 6-digit OTP to confirm it is you.`
      : `A sign-in attempt was detected from a new or untrusted device on your <strong>${escapeHtml(roleLabel)}</strong> account. Enter this 6-digit OTP to authenticate.`;

  const metaHtml = [
    ipAddress ? `<div><strong>IP Address:</strong> ${escapeHtml(ipAddress)}</div>` : '',
    deviceLabel ? `<div><strong>Device / Browser:</strong> ${escapeHtml(deviceLabel)}</div>` : ''
  ]
    .filter(Boolean)
    .join('');

  const html = buildExclusiveEmailShell({
    preheader: `Your DIGIFOX verification OTP is ${otp}. Valid for ${expiresInMinutes} minutes.`,
    eyebrow: `DIGIFOX NEO TECHNOLOGIES • ${isFirstLogin ? 'FIRST-LOGIN ACTIVATION' : 'SECURITY VERIFICATION'}`,
    title,
    subtitle: `${roleLabel} authentication guard`,
    badgeText: isSuspicious ? 'ALERT' : 'OTP',
    bodyHtml: `
      <p style="margin:0 0 14px 0;font-size:15px;color:#0f172a;">Hello <strong>${escapeHtml(displayName)}</strong>,</p>
      <p style="margin:0 0 16px 0;color:#334155;">${introText}</p>
      ${buildOtpVaultBlock(otp, expiresInMinutes, isFirstLogin ? 'FIRST-LOGIN VERIFICATION OTP' : 'SECURITY VERIFICATION OTP')}
      ${metaHtml ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:12px;color:#334155;margin-bottom:14px;">${metaHtml}</div>` : ''}
      <p style="margin:0;color:#64748b;font-size:12px;">If you did not initiate this sign-in, change your password immediately or contact your administrator.</p>
    `
  });

  const text = `Hello ${displayName},\n\n${title}\nVerification OTP: ${otp}\nExpires in: ${expiresInMinutes} minutes\n${ipAddress ? `IP: ${ipAddress}\n` : ''}${deviceLabel ? `Device: ${deviceLabel}\n` : ''}\nDIGIFOX NEO TECHNOLOGIES`;

  return sendMailSafe({
    to: email,
    subject: `DIGIFOX ${isFirstLogin ? 'First-Login' : 'Security'} Verification OTP: ${otp}`,
    text,
    html
  });
}

async function sendAdminStudentRegisteredEmail(user) {
  const registeredAt = user.consentAcceptedAt || new Date().toISOString();
  const rows = [
    ['Full Name', user.name],
    ['Email', user.email],
    ['Phone', user.phone || 'Not provided'],
    ['Institution / College', user.organizationOrCollege || 'Not provided'],
    ['Enrollment / Roll ID', user.enrollmentNumber || 'Not provided'],
    ['Role', 'Student Intern (ROLE_STUDENT)'],
    ['Account Status', user.status || 'PENDING_VERIFICATION'],
    ['Bio / Notes', user.bio || 'Not provided'],
    ['DPDP Consent Accepted', registeredAt]
  ];
  const tableRows = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;width:38%;">${escapeHtml(k)}</td><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">${escapeHtml(v)}</td></tr>`
    )
    .join('');

  const html = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:640px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0a3d62;color:#fff;padding:20px 24px;border-bottom:4px solid #C68A2B;">
        <h2 style="margin:0;font-size:18px;">New Student Internship Registration</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#e0a648;">DIGIFOX NEO TECHNOLOGIES • Admin Notification (Credentials Excluded)</p>
      </div>
      <div style="padding:20px 24px;color:#1e293b;font-size:13px;line-height:1.5;">
        <p style="margin:0 0 12px;">A new student has registered on the DIGIFOX portal. For security, account passwords and OTP codes are never included in notifications.</p>
        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          ${tableRows}
        </table>
      </div>
    </div>
  `;
  const text = [
    'New Student Internship Registration (Credentials Excluded)',
    '---------------------------------------------------------',
    ...rows.map(([k, v]) => `${k}: ${v}`)
  ].join('\n');

  return sendMailSafe({
    to: SMTP_NOTIFY_TO,
    replyTo: user.email,
    subject: `[Student Registration] ${user.name} — ${user.organizationOrCollege || 'Student Portal'}`,
    text,
    html
  });
}

async function sendCareerApplicationNotification(app) {
  const refId = `DFX-APP-${String(app.id || 0).padStart(4, '0')}`;
  const isJob = app.applicationType === 'JOB';
  const rows = [
    ['Reference ID', refId],
    ['Position', app.openingTitle || 'General Application'],
    ['Track', isJob ? 'Job Role' : 'Internship (Student)'],
    ['Entry Mode', app.entryMode === 'AUTO_FILL' ? 'Auto-Fill with Resume' : 'Manual Entry'],
    ['Full Name', app.name],
    ['Email', app.email],
    ['Phone', app.phone],
    ['City / Location', app.location || 'Not provided'],
    ['Preferred Work Mode', app.preferredWorkMode || (isJob ? 'Not specified' : 'REMOTE')],
    ['Availability', app.availability || 'Not provided']
  ];

  if (isJob) {
    rows.push(
      ['Total Experience (Yrs)', app.experienceYears || 'Not provided'],
      ['Highest Qualification', app.highestQualification || 'Not provided'],
      ['Current / Recent Company', app.currentCompany || 'Not provided'],
      ['Current / Last Job Title', app.currentTitle || 'Not provided'],
      ['Notice Period', app.noticePeriod || 'Not provided'],
      ['Expected CTC', app.expectedCtc || 'Not provided']
    );
  } else {
    rows.push(
      ['College / University', app.collegeOrOrg || 'Not provided'],
      ['Degree & Branch', app.degreeBranch || 'Not provided'],
      ['Current Year / Semester', app.currentYear || 'Not provided'],
      ['Expected Graduation Year', app.graduationYear || 'Not provided'],
      ['CGPA / Percentage', app.cgpa || 'Not provided'],
      ['Preferred Duration', app.durationPreference || 'Not provided'],
      ['College NOC Required', app.nocRequired || 'No']
    );
  }

  rows.push(
    ['Key Skills', app.skills || 'Not provided'],
    ['LinkedIn URL', app.linkedinUrl || 'Not provided'],
    ['GitHub URL', app.githubUrl || 'Not provided'],
    ['Portfolio URL', app.portfolioUrl || 'Not provided'],
    ['Resume Attachment', app.resumeFileName || 'Not attached'],
    ['Cover Note', app.coverNote || 'Not provided'],
    ['Consent Timestamp', app.consentAcceptedAt || 'Not recorded'],
    ['Submitted At', app.createdAt || new Date().toISOString()]
  );

  const tableRows = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:7px 12px;border-bottom:1px solid #e2e8f0;font-weight:600;color:#334155;width:36%;vertical-align:top;">${escapeHtml(k)}</td><td style="padding:7px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;word-break:break-word;">${escapeHtml(v)}</td></tr>`
    )
    .join('');

  const adminHtml = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:680px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0a3d62;color:#fff;padding:20px 24px;border-bottom:4px solid #C68A2B;">
        <h2 style="margin:0;font-size:18px;">New ${isJob ? 'Job' : 'Internship'} Application — ${escapeHtml(refId)}</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#e0a648;">${escapeHtml(app.openingTitle || 'General Application')} • DIGIFOX Careers</p>
      </div>
      <div style="padding:20px 24px;color:#1e293b;font-size:13px;line-height:1.5;">
        <p style="margin:0 0 12px;">A candidate has submitted a complete application. You can review status and download their resume inside the <strong>Admin Dashboard → Careers</strong> tab.</p>
        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;">
          ${tableRows}
        </table>
      </div>
    </div>
  `;

  const adminText = [
    `New ${isJob ? 'Job' : 'Internship'} Application — ${refId}`,
    '---------------------------------------------------------',
    ...rows.map(([k, v]) => `${k}: ${v}`)
  ].join('\n');

  const applicantHtml = `
    <div style="font-family:Segoe UI,Arial,sans-serif;max-width:600px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0a3d62;color:#fff;padding:20px 24px;border-bottom:4px solid #C68A2B;">
        <h2 style="margin:0;font-size:18px;">Application Received (${escapeHtml(refId)})</h2>
        <p style="margin:4px 0 0;font-size:12px;color:#e0a648;">DIGIFOX NEO TECHNOLOGIES Careers</p>
      </div>
      <div style="padding:24px;color:#1e293b;font-size:14px;line-height:1.6;">
        <p>Dear ${escapeHtml(app.name)},</p>
        <p>Thank you for applying for <strong>${escapeHtml(app.openingTitle || 'a position')}</strong> at <strong>DIGIFOX NEO TECHNOLOGIES</strong>.</p>
        <p>Your reference ID is <strong>${escapeHtml(refId)}</strong>. Our hiring team will review your profile and reach out if you are shortlisted.</p>
        <p style="font-size:12px;color:#64748b;margin-top:20px;">DIGIFOX NEO TECHNOLOGIES • Visakhapatnam, Andhra Pradesh</p>
      </div>
    </div>
  `;

  return Promise.all([
    sendMailSafe({
      to: SMTP_NOTIFY_TO,
      replyTo: app.email,
      subject: `[${refId}] ${isJob ? 'Job' : 'Internship'} Application: ${app.name} — ${app.openingTitle || 'Careers'}`,
      text: adminText,
      html: adminHtml
    }),
    sendMailSafe({
      to: app.email,
      subject: `Application Received [${refId}] — DIGIFOX NEO TECHNOLOGIES`,
      text: `Dear ${app.name},\n\nThank you for applying for ${app.openingTitle || 'a position'} at DIGIFOX NEO TECHNOLOGIES.\nReference ID: ${refId}\n\nOur hiring team will review your profile and contact you if shortlisted.\n\nDIGIFOX NEO TECHNOLOGIES`,
      html: applicantHtml
    })
  ]);
}

module.exports = {
  REGISTERED_ENQUIRY_EMAIL,
  dispatchRegisteredTicketEmail,
  dispatchServiceEnquiryEmail,
  SMTP_CONFIG: {
    configured: SMTP_CONFIGURED,
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_SECURE,
    user: SMTP_USER,
    notifyTo: SMTP_NOTIFY_TO
  },
  verifySmtpConnection,
  closeMailer,
  sendMailSafe,
  queueMailAsync,
  sendEnquiryNotification,
  sendEnquiryFollowUpEmail,
  sendEnrollmentNotification,
  sendStudentRegistrationEmail,
  sendAdminStudentRegisteredEmail,
  sendCareerApplicationNotification,
  sendAccountVerificationOtpEmail,
  sendProvisionedCredentialsEmail,
  sendLoginChallengeOtpEmail,
  sendAccountActivatedEmail,
  sendPasswordResetOtpEmail,
  sendPasswordResetSuccessEmail,
  sendGrievanceNotification,
  sendGrievanceResolutionEmail,
  sendCertificateIssuedEmail
};
