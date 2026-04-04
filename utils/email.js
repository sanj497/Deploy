import nodemailer from "nodemailer";

// Nodemailer transporter
export const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: "bhattaraisanzana3377@gmail.com",
    pass: "pdif zhgx rthw oiif",
  },
});

// Named export
export async function sendCrimeAlertEmail(user, crime) {
  try {
    await transporter.sendMail({
      from: '"Crime Alert" <bhattaraisanzana3377@gmail.com>',
      to: user.email,
      subject: `Crime Alert Near You`,
      text: `Hello ${user.email},

A crime has been reported near your location:
Title: ${crime.title}
Type: ${crime.crimeType}
Description: ${crime.description}

Stay safe!
      `,
    });
    console.log(`Crime alert email sent to ${user.email}`);
  } catch (err) {
    console.error("Error sending crime alert email:", err);
  }
}