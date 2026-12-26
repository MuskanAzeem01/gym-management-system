const sendEmail = require("../services/emailService");

const escapeHtml = (value) => {
    return value.replace(/[&<>"']/g, (character) => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
        };

        return entities[character];
    });
};

const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

const submitContactForm = async (req, res) => {
    try {
        const {
            name,
            email,
            subject,
            message,
            website,
        } = req.body || {};

        // Honeypot field: bots sometimes fill hidden fields.
        if (typeof website === "string" && website.trim()) {
            return res.status(200).json({
                success: true,
                message: "Your message has been submitted successfully.",
            });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof subject !== "string" ||
            typeof message !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required fields.",
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanSubject = subject.trim();
        const cleanMessage = message.trim();

        if (!cleanName || !cleanEmail || !cleanSubject || !cleanMessage) {
            return res.status(400).json({
                success: false,
                message: "All fields are required.",
            });
        }

        if (
            cleanName.length > 80 ||
            cleanEmail.length > 254 ||
            cleanSubject.length > 120 ||
            cleanMessage.length > 3000
        ) {
            return res.status(400).json({
                success: false,
                message: "One or more fields exceed the allowed length.",
            });
        }

        if (!isValidEmail(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address.",
            });
        }

        // Prevent header injection.
        if (/[\r\n]/.test(cleanEmail) || /[\r\n]/.test(cleanSubject)) {
            return res.status(400).json({
                success: false,
                message: "Invalid form input.",
            });
        }

        const receiverEmail =
            process.env.CONTACT_RECEIVER_EMAIL || process.env.EMAIL_USER;

        if (!receiverEmail) {
            console.error("Contact receiver email is not configured.");

            return res.status(500).json({
                success: false,
                message: "Unable to submit your message right now.",
            });
        }

        const safeName = escapeHtml(cleanName);
        const safeEmail = escapeHtml(cleanEmail);
        const safeSubject = escapeHtml(cleanSubject);
        const safeMessage = escapeHtml(cleanMessage).replace(/\n/g, "<br>");

        await sendEmail({
            to: receiverEmail,
            replyTo: cleanEmail,
            subject: `GymFlow Contact: ${cleanSubject}`,
            text: [
                `Name: ${cleanName}`,
                `Email: ${cleanEmail}`,
                `Subject: ${cleanSubject}`,
                "",
                cleanMessage,
            ].join("\n"),
            html: `
                <div style="font-family: Arial, sans-serif; color: #222;">
                    <h2>New GymFlow Contact Message</h2>

                    <p><strong>Name:</strong> ${safeName}</p>
                    <p><strong>Email:</strong> ${safeEmail}</p>
                    <p><strong>Subject:</strong> ${safeSubject}</p>

                    <hr />

                    <p><strong>Message:</strong></p>
                    <p>${safeMessage}</p>
                </div>
            `,
        });

        return res.status(201).json({
            success: true,
            message: "Your message has been sent successfully!",
        });

    } catch (error) {
        console.error("Contact Form Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to send your message right now. Please try again later.",
        });
    }
};

module.exports = {
    submitContactForm,
};