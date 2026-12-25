
const UsedQRToken = require("../models/usedQRToken");

// =====================================
// CONSUME QR TOKEN FOR A MEMBER
// =====================================

const consumeQRToken = async ({
    nonce,
    memberId,
    expiresAt,
    session
}) => {
    if (!nonce || !memberId || !expiresAt || !session) {
        const error = new Error("INVALID_QR_TOKEN_DATA");
        error.code = "INVALID_QR_TOKEN_DATA";
        throw error;
    }

    const expiryDate = new Date(expiresAt);

    if (
        Number.isNaN(expiryDate.getTime()) ||
        expiryDate.getTime() <= Date.now()
    ) {
        const error = new Error("QR_TOKEN_EXPIRED");
        error.code = "QR_TOKEN_EXPIRED";
        throw error;
    }

    try {
        const usedToken = new UsedQRToken({
            nonce,
            member: memberId,
            expiresAt: expiryDate
        });

        await usedToken.save({ session });

        return true;

    } catch (error) {
        if (error.code === 11000) {
            const duplicateError = new Error(
                "QR_TOKEN_ALREADY_USED"
            );

            duplicateError.code = "QR_TOKEN_ALREADY_USED";
            throw duplicateError;
        }

        throw error;
    }
};

module.exports = {
    consumeQRToken
};
