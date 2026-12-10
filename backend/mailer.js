// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - REGISTERED EMAIL DISPATCHER (SMTP + SQLITE OUTBOX)
// Sends ticket lifecycle emails strictly to the authenticated user's
// registered email ID (requesterEmail).
// ==============================================================================

const tls = require('tls');
const net = require('net');

const PRIORITY_SLA = {
  CRITICAL: {
    slaHours: 4,
    initialStatus: 'UNDER_REVIEW',
    assignedDesk: 'Director & Grievance Ombudsman Desk',
    escalationTier: 'P1 — Critical Escalation (4h SLA)'
  },
  HIGH: {
    slaHours: 24,
    initialStatus: 'UNDER_REVIEW',
    assignedDesk: 'Senior Technical Lead Desk',
    escalationTier: 'P2 — High Priority (24h SLA)'
  },
  MEDIUM: {
    slaHours: 48,
    initialStatus: 'SUBMITTED',
    assignedDesk: 'Academic & Support Desk',
    escalationTier: 'P3 — Standard Queue (48h SLA)'
  },
  LOW: {
    slaHours: 72,
    initialStatus: 'SUBMITTED',
    assignedDesk: 'General Review Queue',
    escalationTier: 'P4 — Standard Advisory (72h SLA)'
  }
};

function getPriorityRule(priority) {
  const key = String(priority || 'MEDIUM').trim().toUpperCase();
  return {
    priority: PRIORITY_SLA[key] ? key : 'MEDIUM',
    ...(PRIORITY_SLA[key] || PRIORITY_SLA.MEDIUM)
  };
}

function sendViaSmtp({ host, port, secure, user, pass, from, to, subject, textBody }) {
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
      if (!/^\d{3}\s/.test(lastLine)) return; // Wait for multiline response end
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
        const msg = [
          `From: "DIGIFOX Support Desk" <${from}>`,
          `To: <${to}>`,
          `Subject: ${subject}`,
          'MIME-Version: 1.0',
          'Content-Type: text/plain; charset=UTF-8',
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

async function dispatchRegisteredTicketEmail({ db, ticket, eventType }) {
  const recipientEmail = (ticket.requesterEmail || '').trim().toLowerCase();
  if (!recipientEmail || !recipientEmail.includes('@')) {
    return {
      recipientEmail: '',
      deliveryStatus: 'SKIPPED_INVALID_EMAIL'
    };
  }

  const subject = `[${ticket.ticketCode}] ${ticket.priority} Priority Update — Status: ${ticket.status}`;
  const bodyPreview = [
    `Hello ${ticket.studentName || 'Portal Member'},`,
    '',
    `Ticket ID: ${ticket.ticketCode}`,
    `Priority: ${ticket.priority} (${ticket.escalationTier || `${ticket.slaHours}h SLA`})`,
    `Assigned Desk: ${ticket.assignedDesk}`,
    `Current Status: ${ticket.status}`,
    `Registered Email: ${recipientEmail}`,
    ticket.adminResponse ? `Resolution Note: ${ticket.adminResponse}` : '',
    '',
    'Track live ticket updates inside your DIGIFOX portal.'
  ]
    .filter(Boolean)
    .join('\n');

  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = parseInt(process.env.SMTP_PORT || '465', 10);
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const mailFrom = process.env.MAIL_FROM || smtpUser || 'noreply@digifoxneo.com';

  let deliveryStatus = 'DISPATCHED_TO_REGISTERED_EMAIL';

  if (smtpHost && smtpUser && smtpPass) {
    try {
      await sendViaSmtp({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465 || process.env.SMTP_SECURE === 'true',
        user: smtpUser,
        pass: smtpPass,
        from: mailFrom,
        to: recipientEmail,
        subject,
        textBody: bodyPreview
      });
      deliveryStatus = 'SMTP_DELIVERED';
    } catch (err) {
      deliveryStatus = 'OUTBOX_QUEUED_SMTP_RETRY';
    }
  } else {
    // Recorded in SQLite ticket_notifications outbox targeting registered user email
    deliveryStatus = 'OUTBOX_RECORDED_REGISTERED_EMAIL';
  }

  const savedNotif = db.recordTicketNotification({
    ticketId: ticket.id,
    recipientEmail,
    eventType,
    subject,
    bodyPreview,
    deliveryStatus
  });

  return savedNotif;
}

module.exports = {
  getPriorityRule,
  dispatchRegisteredTicketEmail
};
