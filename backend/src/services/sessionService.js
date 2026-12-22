
const crypto = require("crypto");
const Session = require("../models/session");

// Generate a secure random refresh token
const generateRefreshToken = () => {
    return crypto.randomBytes(64).toString("hex");
};

// Hash refresh token using SHA-256
const hashRefreshToken = (token) => {
    return crypto
        .createHash("sha256")
        .update(token)
        .digest("hex");
};

// CREATE NEW SESSION
const createSession = async (user, req) => {
    const refreshToken = generateRefreshToken();
    const refreshTokenHash = hashRefreshToken(refreshToken);

    const expiresAt = new Date(
        Date.now() + 7 * 24 * 60 * 60 * 1000
    );

    const session = await Session.create({
        user: user._id,
        refreshTokenHash,
        expiresAt,
        userAgent: req.get("user-agent") || null,
        ipAddress: req.ip || null
    });

    return { session, refreshToken };
};

// FIND ACTIVE SESSION
const findSession = async (refreshToken) => {
    if (
        typeof refreshToken !== "string" ||
        !/^[a-f0-9]{128}$/i.test(refreshToken)
    ) {
        return null;
    }

    const refreshTokenHash = hashRefreshToken(refreshToken);

    return Session.findOne({
        refreshTokenHash,
        revokedAt: null,
        expiresAt: { $gt: new Date() }
    }).select("+refreshTokenHash");
};

// ROTATE REFRESH TOKEN ATOMICALLY
const rotateSession = async (refreshToken, req) => {
    if (
        typeof refreshToken !== "string" ||
        !/^[a-f0-9]{128}$/i.test(refreshToken)
    ) {
        return { status: "invalid" };
    }

    const oldTokenHash = hashRefreshToken(refreshToken);
    const newRefreshToken = generateRefreshToken();
    const newTokenHash = hashRefreshToken(newRefreshToken);

    const now = new Date();

    const newExpiry = new Date(
        now.getTime() + 7 * 24 * 60 * 60 * 1000
    );

    // Only one request can replace the current token
    const session = await Session.findOneAndUpdate(
        {
            refreshTokenHash: oldTokenHash,
            revokedAt: null,
            expiresAt: { $gt: now }
        },
        {
            $set: {
                refreshTokenHash: newTokenHash,
                replacedByTokenHash: newTokenHash,
                expiresAt: newExpiry,
                userAgent: req.get("user-agent") || null,
                ipAddress: req.ip || null
            },
            $push: {
                previousTokenHashes: oldTokenHash
            }
        },
        {
            new: true,
            runValidators: true
        }
    );

    if (session) {
        return {
            status: "rotated",
            session,
            refreshToken: newRefreshToken
        };
    }

    // Check whether this token was already used
    const reusedSession = await Session.findOne({
        previousTokenHashes: oldTokenHash,
        revokedAt: null,
        expiresAt: { $gt: now }
    }).select("+previousTokenHashes");

    if (reusedSession) {
        await Session.updateOne(
            {
                _id: reusedSession._id,
                revokedAt: null
            },
            {
                $set: {
                    revokedAt: now
                }
            }
        );

        return { status: "reuse_detected" };
    }

    return { status: "invalid" };
};

// REVOKE ONE SESSION
const revokeSession = async (sessionId) => {
    return Session.findOneAndUpdate(
        {
            _id: sessionId,
            revokedAt: null
        },
        {
            $set: {
                revokedAt: new Date()
            }
        },
        {
            new: true
        }
    );
};

// REVOKE ALL USER SESSIONS
const revokeAllUserSessions = async (userId) => {
    return Session.updateMany(
        {
            user: userId,
            revokedAt: null
        },
        {
            $set: {
                revokedAt: new Date()
            }
        }
    );
};

module.exports = {
    generateRefreshToken,
    hashRefreshToken,
    createSession,
    findSession,
    rotateSession,
    revokeSession,
    revokeAllUserSessions
};
