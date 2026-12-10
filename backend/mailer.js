// ==============================================================================
// DIGIFOX NEO TECHNOLOGIES - EMAIL DISPATCHER (SMTP + SQLITE OUTBOX)
// - Grievance Ticket Updates -> Authenticated user's registered email ID
// - Commercial Service Enquiries (Enquire Now) -> Company registered email ID
//   (DIGIFOX_ENQUIRY_EMAIL, default: digifoxneotech@gmail.com)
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
  const smtpPort = parseInt(process.env.SMTP_PORT || '465', 10);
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

module.exports = {
  REGISTERED_ENQUIRY_EMAIL,
  dispatchRegisteredTicketEmail,
  dispatchServiceEnquiryEmail
};
