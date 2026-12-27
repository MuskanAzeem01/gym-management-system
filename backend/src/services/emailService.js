const nodemailer = require("nodemailer");

// Gmail transporter
const transporter = nodemailer.createTransport({
    service: "gmail",

    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD,
    },
});

// Reusable email sending function
const sendEmail = async ({
    to,
    subject,
    html,
    text,
    replyTo,
}) => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_APP_PASSWORD) {
        throw new Error("Email configuration is missing");
    }

    if (!to || !subject || (!html && !text)) {
        throw new Error("Email recipient, subject and content are required");
    }

    if (replyTo && /[\r\n]/.test(replyTo)) {
        throw new Error("Invalid reply-to address");
    }

    const info = await transporter.sendMail({
        from: `"GymFlow" <${process.env.EMAIL_USER}>`,
        to,
        subject,
        ...(html && { html }),
        ...(text && { text }),
        ...(replyTo && { replyTo }),
    });

    return info;
};

module.exports = sendEmail;