const nodemailer = require('nodemailer');

let transporter = null;
if (process.env.MAIL_USER && process.env.MAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
  });
}

async function sendMail({ to, subject, html }) {
  if (!transporter) {
    console.log(`📧 [Correo no configurado] Para: ${to} | ${subject}\n${html.replace(/<[^>]+>/g, ' ')}`);
    return false;
  }
  try {
    await transporter.sendMail({ from: `"ApiCenar" <${process.env.MAIL_USER}>`, to, subject, html });
    return true;
  } catch (err) {
    console.error('❌ Error enviando correo:', err.message);
    return false;
  }
}

module.exports = { sendMail };