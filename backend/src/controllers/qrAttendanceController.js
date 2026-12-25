
const {
    generateQRToken
} = require("../services/qrTokenService");

const {
    qrCheckIn,
    qrCheckOut
} = require("../services/attendanceService");

// =====================================
// GENERATE GYM QR CODE
// ADMIN ONLY
// =====================================

const generateGymQR = (req, res) => {
    try {
        const qrData = generateQRToken();

        return res.status(200).json({
            success: true,
            message: "Gym QR token generated successfully.",
            data: {
                token: qrData.token,
                expiresAt: qrData.expiresAt,
                validitySeconds: 60
            }
        });

    } catch (error) {
        console.error("QR generation error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Unable to generate gym QR token."
        });
    }
};

// =====================================
// QR CHECK-IN
// MEMBER ONLY
// =====================================

const qrCheckInController = async (req, res) => {
    try {
        const { token } = req.body;

        if (!token || typeof token !== "string") {
            return res.status(400).json({
                success: false,
                code: "QR_TOKEN_REQUIRED",
                message: "A valid QR token is required."
            });
        }

        const attendance = await qrCheckIn({
            memberId: req.user._id,
            token
        });

        return res.status(201).json({
            success: true,
            message: "QR check-in successful.",
            data: attendance
        });

    } catch (error) {
        const errorResponses = {
            INVALID_QR_TOKEN: [
                400,
                "Invalid QR token."
            ],

            INVALID_QR_SIGNATURE: [
                400,
                "Invalid QR signature."
            ],

            INVALID_QR_PAYLOAD: [
                400,
                "Invalid QR payload."
            ],

            INVALID_QR_TOKEN_DATA: [
                400,
                "Invalid QR token data."
            ],

            QR_TOKEN_EXPIRED: [
                400,
                "QR token has expired."
            ],

            QR_TOKEN_ALREADY_USED: [
                409,
                "This QR token has already been used."
            ],

            MEMBER_NOT_FOUND: [
                404,
                "Active member account not found."
            ],

            ACTIVE_MEMBERSHIP_REQUIRED: [
                403,
                "An active membership is required to check in."
            ],

            ATTENDANCE_ALREADY_EXISTS: [
                409,
                "Attendance already exists for today."
            ]
        };

        const [status, message] =
            errorResponses[error.code] || [
                500,
                "Unable to process QR check-in."
            ];

        if (status === 500) {
            console.error("QR check-in error:", error);
        }

        return res.status(status).json({
            success: false,
            code: error.code || "QR_CHECKIN_FAILED",
            message
        });
    }
};

// =====================================
// QR CHECK-OUT
// MEMBER ONLY
// =====================================

const qrCheckOutController = async (req, res) => {
    try {
        const { token } = req.body;

        if (!token || typeof token !== "string") {
            return res.status(400).json({
                success: false,
                code: "QR_TOKEN_REQUIRED",
                message: "A valid QR token is required."
            });
        }

        const attendance = await qrCheckOut({
            memberId: req.user._id,
            token
        });

        return res.status(200).json({
            success: true,
            message: "QR check-out successful.",
            data: attendance
        });

    } catch (error) {
        const errorResponses = {
            INVALID_QR_TOKEN: [
                400,
                "Invalid QR token."
            ],

            INVALID_QR_SIGNATURE: [
                400,
                "Invalid QR signature."
            ],

            INVALID_QR_PAYLOAD: [
                400,
                "Invalid QR payload."
            ],

            INVALID_QR_TOKEN_DATA: [
                400,
                "Invalid QR token data."
            ],

            QR_TOKEN_EXPIRED: [
                400,
                "QR token has expired."
            ],

            QR_TOKEN_ALREADY_USED: [
                409,
                "This QR token has already been used."
            ],

            MEMBER_NOT_FOUND: [
                404,
                "Active member account not found."
            ],

            OPEN_ATTENDANCE_NOT_FOUND: [
                404,
                "No open attendance record found."
            ],

            INVALID_CHECKOUT_TIME: [
                400,
                "Invalid checkout time."
            ]
        };

        const [status, message] =
            errorResponses[error.code] || [
                500,
                "Unable to process QR check-out."
            ];

        if (status === 500) {
            console.error("QR check-out error:", error);
        }

        return res.status(status).json({
            success: false,
            code: error.code || "QR_CHECKOUT_FAILED",
            message
        });
    }
};

// =====================================
// EXPORTS
// =====================================

module.exports = {
    generateGymQR,
    qrCheckInController,
    qrCheckOutController
};
