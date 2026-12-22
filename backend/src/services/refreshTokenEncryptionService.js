
const crypto = require("crypto");

const ALGORITHM = "aes-256-gcm";

const getEncryptionKey = () => {
    const key = process.env.REFRESH_TOKEN_ENCRYPTION_KEY;

    if (
        typeof key !== "string" ||
        !/^[a-f0-9]{64}$/i.test(key)
    ) {
        throw new Error(
            "REFRESH_TOKEN_ENCRYPTION_KEY must be a 64-character hex key"
        );
    }

    return Buffer.from(key, "hex");
};

const encryptRefreshToken = (token) => {
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        ALGORITHM,
        getEncryptionKey(),
        iv
    );

    let encrypted = cipher.update(token, "utf8", "hex");
    encrypted += cipher.final("hex");

    return {
        encryptedToken: encrypted,
        iv: iv.toString("hex"),
        authTag: cipher.getAuthTag().toString("hex")
    };
};

const decryptRefreshToken = ({
    encryptedToken,
    iv,
    authTag
}) => {
    const decipher = crypto.createDecipheriv(
        ALGORITHM,
        getEncryptionKey(),
        Buffer.from(iv, "hex")
    );

    decipher.setAuthTag(Buffer.from(authTag, "hex"));

    let decrypted = decipher.update(
        encryptedToken,
        "hex",
        "utf8"
    );

    decrypted += decipher.final("utf8");

    return decrypted;
};

module.exports = {
    encryptRefreshToken,
    decryptRefreshToken
};
