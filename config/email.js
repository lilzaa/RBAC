const nodemailer = require('nodemailer');
const env = require('./env');

/**
 * Creates a reusable Nodemailer transport. In development with no SMTP
 * credentials configured, falls back to an Ethereal test account that prints
 * preview URLs to the console instead of sending real mail.
 */
let transportPromise = null;

async function getTransport() {
  if (transportPromise) return transportPromise;

  if (env.email.host && env.email.user && env.email.pass) {
    transportPromise = Promise.resolve(
      nodemailer.createTransport({
        host: env.email.host,
        port: env.email.port,
        auth: { user: env.email.user, pass: env.email.pass },
      }),
    );
    return transportPromise;
  }

  // Dev fallback: generate an Ethereal test account once.
  transportPromise = nodemailer.createTestAccount().then((account) =>
    nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: { user: account.user, pass: account.pass },
    }),
  );
  return transportPromise;
}

/**
 * Send an email. Returns the Nodemailer info (with a preview URL in dev).
 * Never throws — logs the error so auth flows don't break on email failure.
 */
async function sendEmail({ to, subject, html, text }) {
  try {
    const transport = await getTransport();
    const info = await transport.sendMail({
      from: env.email.from,
      to,
      subject,
      html,
      text,
    });
    if (!env.isProd) {
      // eslint-disable-next-line no-console
      console.log(`[email] preview: ${nodemailer.getTestMessageUrl(info)}`);
    }
    return info;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`[email] send failed: ${err.message}`);
    return null;
  }
}

module.exports = { sendEmail };
