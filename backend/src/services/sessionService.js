
const crypto = require("crypto");
const Session = require("../models/session");

const {
    encryptRefreshToken,
    decryptRefreshToken
} = require("./refreshTokenEncryptionService");

const SESSION_DURATION = 7 * 24 * 60 * 60 * 1000;
const REPLAY_GRACE_PERIOD = 10 * 1000;
const MAX_PREVIOUS_TOKENS = 20;

const generateRefreshToken = () => {
    return crypto.randomBytes(64).toString("hex");
};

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

    const expiresAt = new Date(Date.now() + SESSION_DURATION);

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

// ROTATE REFRESH TOKEN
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
        now.getTime() + SESSION_DURATION
    );

    const graceExpiresAt = new Date(
        now.getTime() + REPLAY_GRACE_PERIOD
    );

    // Encrypt replacement token for duplicate-request replay.
    const encrypted = encryptRefreshToken(newRefreshToken);

    // Atomically rotate the current refresh token.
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
                ipAddress: req.ip || null,
                refreshTokenReplay: [{
                    oldTokenHash,
                    encryptedReplacementToken: encrypted.encryptedToken,
                    iv: encrypted.iv,
                    authTag: encrypted.authTag,
                    graceExpiresAt
                }]
            },
            $push: {
                previousTokenHashes: {
                    $each: [oldTokenHash],
                    $slice: -MAX_PREVIOUS_TOKENS
                }
            }
        },
       {
          returnDocument: "after",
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

    // Check for a duplicate request within the grace period.
    const replaySession = await Session.findOne({
        "refreshTokenReplay.oldTokenHash": oldTokenHash,
        "refreshTokenReplay.graceExpiresAt": { $gt: now },
        revokedAt: null,
        expiresAt: { $gt: now }
    }).select("+refreshTokenReplay");

    if (replaySession) {
        const replayRecord = replaySession.refreshTokenReplay.find(
            (record) =>
                record.oldTokenHash === oldTokenHash &&
                record.graceExpiresAt > now
        );

        if (replayRecord) {
            const replacementToken = decryptRefreshToken({
                encryptedToken: replayRecord.encryptedReplacementToken,
                iv: replayRecord.iv,
                authTag: replayRecord.authTag
            });

            return {
                status: "replayed",
                session: replaySession,
                refreshToken: replacementToken
            };
        }
    }

    // Detect reuse outside the grace period.
    const reusedSession = await Session.findOne({
        previousTokenHashes: oldTokenHash,
        revokedAt: null,
        expiresAt: { $gt: now }
    });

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
            returnDocument: "after"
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
