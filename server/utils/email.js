const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

exports.sendBookingEmail = async(userEmail, userName, eventTitle) => {
  try {
    const mailOptions = {
      from: `"Evora Team" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: `Booking Confirmed: ${eventTitle}`, 
      html: `
      <h2> Hi ${userName}!</h2>
      <p>Your booking for the next <strong>${eventTitle}</strong> is successfullt confirmed</p>
      <p>Thank you for choosing Evora.</p>
      `
    }
    await transporter.sendMail(mailOptions);
    console.log(`Email sent successfully to`, userEmail);
  } catch (error) {
    console.error('Error sending OTP email:', error);
    throw error;
  }
}

exports.sendOtpEmail = async (userEmail, otp, type) => {
  try {
    const title = type === 'account_verification' ? 'Verify your Evora Account' : 'Evora Booking Verification';
    const msg = type === 'account_verification' ? 'Please use the following OTP to verify your new Evora account.' : 'Please use the following OTP to verify and confirm your event booking.';
    console.log(`OTP email sent to ${userEmail} for ${type}`);

    const mailOptions = {
      from: `"Evora Team" <${process.env.EMAIL_USER}>`,
      to: userEmail,
      subject: title , 
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2>${title}</h2>

          <p>${msg}</p>

          <div style="background-color: #f4f4f4; padding: 15px; text-align: center; margin: 20px 0; border-radius: 5px;">
            <h1 style="letter-spacing: 8px; color: #6c4cff; margin: 0;">
              ${otp}
            </h1>
          </div>

          <p>This OTP is valid for 5 minutes.</p>

          <p>Please do not share this OTP with anyone.</p>

          <br>
          <p>Thanks,<br>Team Evora</p>
        </div>
`
    }

    await transporter.sendMail(mailOptions);
    console.log(`OTP email sent to ${userEmail} for ${type}`)
  } catch (error) {
      console.error("Error sending OTP email:", error);
      throw error;
}
}
