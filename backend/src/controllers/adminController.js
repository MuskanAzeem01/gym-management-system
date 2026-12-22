
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/user");
const sendEmail = require("../services/emailService");

const {
    generateOTP,
    hashOTP,
    verifyOTP,
    OTP_EXPIRY,
    MAX_OTP_ATTEMPTS
} = require("../services/emailVerificationService");
const logMemberActivity = require("../services/memberActivityService");

// ================================
// HELPER FUNCTIONS
// ================================

const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

const escapeHTML = (value) => {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

const getAdminId = (req) => {
    return req.user?._id || req.user?.id;
};

const isValidObjectId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// Activity logging should not make an already completed
// member operation appear to have failed.
const recordActivity = async (data) => {
    try {
        await logMemberActivity(data);
    } catch (error) {
        console.error("Member activity logging failed:", error.message);
    }
};

// ================================
// GET ALL MEMBERS
// ================================

const getAllMembers = async (req, res) => {
    try {
        const {
            search = "",
            status = "all",
            page = 1,
            limit = 10
        } = req.query;

        const currentPage = Math.max(1, parseInt(page, 10) || 1);

        const perPage = Math.min(
            50,
            Math.max(1, parseInt(limit, 10) || 10)
        );

        const filter = {
            role: "member"
        };

        if (status === "active") {
            filter.isActive = true;
        } else if (status === "inactive") {
            filter.isActive = false;
        } else if (status !== "all") {
            return res.status(400).json({
                success: false,
                message: "Invalid status filter."
            });
        }

        if (search.trim()) {
            const safeSearch = escapeRegex(search.trim());

            filter.$or = [
                { name: { $regex: safeSearch, $options: "i" } },
                { email: { $regex: safeSearch, $options: "i" } }
            ];
        }

        const totalMembers = await User.countDocuments(filter);

        const members = await User.find(filter)
            .select(
                "_id name email phone role isActive isEmailVerified createdAt"
            )
            .sort({ createdAt: -1 })
            .skip((currentPage - 1) * perPage)
            .limit(perPage)
            .lean();

        return res.status(200).json({
            success: true,
            members,
            pagination: {
                currentPage,
                totalPages: Math.ceil(totalMembers / perPage),
                totalMembers,
                limit: perPage
            }
        });
    } catch (error) {
        console.error("Get members error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch members."
        });
    }
};

// ================================
// CREATE MEMBER
// ================================

const createMember = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            password
        } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof phone !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();

        if (!cleanName || cleanName.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 1 and 80 characters."
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            cleanEmail.length > 254 ||
            !emailRegex.test(cleanEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        if (!cleanPhone || cleanPhone.length > 20) {
            return res.status(400).json({
                success: false,
                message: "Phone number must be between 1 and 20 characters."
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and cannot exceed 72 bytes."
            });
        }

        const existingUser = await User.findOne({
            email: cleanEmail
        }).select("_id");

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        if (!process.env.OTP_SECRET) {
            console.error("OTP_SECRET is missing.");

            return res.status(500).json({
                success: false,
                message: "Email verification is not configured."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const otp = generateOTP();
        const hashedOTP = hashOTP(otp);

        const member = await User.create({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            password: hashedPassword,
            role: "member",
            isActive: true,
            isEmailVerified: false,

            // Correct field names according to User model
            emailVerificationOTPHash: hashedOTP,
            emailVerificationExpiresAt: new Date(
                Date.now() + OTP_EXPIRY
            ),
            emailVerificationAttempts: 0,
            emailVerificationLastSentAt: new Date()
        });

        await recordActivity({
            memberId: member._id,
            adminId: getAdminId(req),
            action: "MEMBER_CREATED",
            description: "Member account created by admin."
        });

        try {
            await sendEmail({
                to: cleanEmail,
                subject: "Verify Your GymFlow Account",
                html: `
                    <div style="font-family: Arial, sans-serif;">
                        <h2>Welcome to GymFlow!</h2>
                        <p>Your email verification code is:</p>
                        <h1>${escapeHTML(otp)}</h1>
                        <p>This code expires in 10 minutes.</p>
                    </div>
                `
            });
        } catch (emailError) {
            console.error(
                "Member verification email error:",
                emailError
            );

            return res.status(503).json({
                success: false,
                message: "Member was created, but verification email could not be sent. Please use the resend verification option.",
                member: {
                    _id: member._id,
                    name: member.name,
                    email: member.email,
                    phone: member.phone,
                    isEmailVerified: member.isEmailVerified
                }
            });
        }

        return res.status(201).json({
            success: true,
            message: "Member created. Verification email sent successfully.",
            member: {
                _id: member._id,
                name: member.name,
                email: member.email,
                phone: member.phone,
                role: member.role,
                isActive: member.isActive,
                isEmailVerified: member.isEmailVerified,
                createdAt: member.createdAt
            }
        });
    } catch (error) {
        console.error("Create member error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to create member."
        });
    }
};
// ================================
// CREATE TRAINER
// ================================

const createTrainer = async (req, res) => {
    try {
        const { name, email, phone, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof phone !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();

        if (!cleanName || cleanName.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 1 and 80 characters."
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            cleanEmail.length > 254 ||
            !emailRegex.test(cleanEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        if (!cleanPhone || cleanPhone.length > 20) {
            return res.status(400).json({
                success: false,
                message: "Invalid phone number."
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters and cannot exceed 72 bytes."
            });
        }

        const existingUser = await User.findOne({
            email: cleanEmail
        }).select("_id");

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        if (!process.env.OTP_SECRET) {
            return res.status(500).json({
                success: false,
                message: "Email verification is not configured."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const otp = generateOTP();

        const trainer = await User.create({
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone,
            password: hashedPassword,
            role: "trainer",
            isActive: true,
            isEmailVerified: false,
            emailVerificationOTPHash: hashOTP(otp),
            emailVerificationExpiresAt: new Date(Date.now() + OTP_EXPIRY),
            emailVerificationAttempts: 0,
            emailVerificationLastSentAt: new Date()
        });

        try {
            await sendEmail({
                to: cleanEmail,
                subject: "Verify Your GymFlow Trainer Account",
                html: `
                    <div style="font-family: Arial, sans-serif;">
                        <h2>Welcome to GymFlow!</h2>
                        <p>Your trainer account verification code is:</p>
                        <h1>${escapeHTML(otp)}</h1>
                        <p>This code expires in 10 minutes.</p>
                    </div>
                `
            });
        } catch (emailError) {
            console.error("Trainer verification email error:", emailError);

            return res.status(503).json({
                success: false,
                message: "Trainer created, but verification email could not be sent."
            });
        }

        return res.status(201).json({
            success: true,
            message: "Trainer created. Verification email sent successfully.",
            trainer: {
                _id: trainer._id,
                name: trainer.name,
                email: trainer.email,
                phone: trainer.phone,
                role: trainer.role,
                isActive: trainer.isActive,
                isEmailVerified: trainer.isEmailVerified,
                createdAt: trainer.createdAt
            }
        });
    } catch (error) {
        console.error("Create trainer error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to create trainer."
        });
    }
};
// ================================
// VERIFY TRAINER EMAIL BY ADMIN
// ================================

const verifyTrainerEmailByAdmin = async (req, res) => {
    try {
        res.set("Cache-Control", "no-store");

        const { trainerId } = req.params;
        const { otp } = req.body;

        if (!isValidObjectId(trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID."
            });
        }

        if (
            typeof otp !== "string" ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid 6-digit OTP."
            });
        }

        // Only retrieve an unverified trainer.
        // OTP fields are hidden by default in the User schema.
        const trainer = await User.findOne({
            _id: trainerId,
            role: "trainer"
        }).select(
            "+emailVerificationOTPHash +emailVerificationExpiresAt +emailVerificationAttempts"
        );

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found."
            });
        }

        if (trainer.isEmailVerified) {
            return res.status(409).json({
                success: false,
                message: "Trainer email is already verified."
            });
        }

        if (
            !trainer.emailVerificationOTPHash ||
            !trainer.emailVerificationExpiresAt
        ) {
            return res.status(400).json({
                success: false,
                message: "No active verification OTP found. Please request a new OTP."
            });
        }

        if (trainer.emailVerificationExpiresAt <= new Date()) {
            await User.updateOne(
                {
                    _id: trainer._id,
                    role: "trainer",
                    isEmailVerified: false
                },
                {
                    $unset: {
                        emailVerificationOTPHash: 1,
                        emailVerificationExpiresAt: 1,
                        emailVerificationLastSentAt: 1
                    },
                    $set: {
                        emailVerificationAttempts: 0
                    }
                }
            );

            return res.status(400).json({
                success: false,
                message: "OTP has expired. Please request a new OTP."
            });
        }

        const attempts = trainer.emailVerificationAttempts || 0;

        if (attempts >= MAX_OTP_ATTEMPTS) {
            return res.status(429).json({
                success: false,
                message: "Maximum OTP attempts reached. Please request a new OTP."
            });
        }

        // Verify submitted OTP using the existing secure service.
        const isValidOTP = verifyOTP(
            otp,
            trainer.emailVerificationOTPHash
        );

        if (!isValidOTP) {
            // Atomic increment prevents concurrent requests
            // from bypassing the maximum attempt limit.
            const updatedAttempt = await User.findOneAndUpdate(
                {
                    _id: trainer._id,
                    role: "trainer",
                    isEmailVerified: false,
                    emailVerificationOTPHash:
                        trainer.emailVerificationOTPHash,
                    emailVerificationAttempts: {
                        $lt: MAX_OTP_ATTEMPTS
                    }
                },
                {
                    $inc: {
                        emailVerificationAttempts: 1
                    }
                },
                {
                    new: true
                }
            ).select("+emailVerificationAttempts");

            if (!updatedAttempt) {
                return res.status(429).json({
                    success: false,
                    message: "OTP attempts limit reached or OTP is no longer valid."
                });
            }

            if (
                updatedAttempt.emailVerificationAttempts >=
                MAX_OTP_ATTEMPTS
            ) {
                await User.updateOne(
                    {
                        _id: trainer._id,
                        role: "trainer",
                        isEmailVerified: false,
                        emailVerificationAttempts: {
                            $gte: MAX_OTP_ATTEMPTS
                        }
                    },
                    {
                        $unset: {
                            emailVerificationOTPHash: 1,
                            emailVerificationExpiresAt: 1,
                            emailVerificationLastSentAt: 1
                        }
                    }
                );

                return res.status(429).json({
                    success: false,
                    message: "Maximum OTP attempts reached. Please request a new OTP."
                });
            }

            return res.status(400).json({
                success: false,
                message: "Incorrect OTP.",
                remainingAttempts:
                    MAX_OTP_ATTEMPTS -
                    updatedAttempt.emailVerificationAttempts
            });
        }

        // Atomic verification: only one request can successfully
        // consume the active OTP.
        const verifiedTrainer = await User.findOneAndUpdate(
            {
                _id: trainer._id,
                role: "trainer",
                isEmailVerified: false,
                emailVerificationOTPHash:
                    trainer.emailVerificationOTPHash,
                emailVerificationExpiresAt: {
                    $gt: new Date()
                },
                emailVerificationAttempts: {
                    $lt: MAX_OTP_ATTEMPTS
                }
            },
            {
                $set: {
                    isEmailVerified: true,
                    emailVerificationAttempts: 0
                },
                $unset: {
                    emailVerificationOTPHash: 1,
                    emailVerificationExpiresAt: 1,
                    emailVerificationLastSentAt: 1
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select(
            "_id name email phone role isActive isEmailVerified createdAt"
        );

        if (!verifiedTrainer) {
            return res.status(409).json({
                success: false,
                message: "OTP is no longer valid. Please request a new OTP."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Trainer email verified successfully.",
            trainer: verifiedTrainer
        });

    } catch (error) {
        console.error("Admin trainer verification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify trainer email."
        });
    }
};
// ================================
// GET MEMBER BY ID
// ================================

const getMemberById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        const member = await User.findOne({
            _id: id,
            role: "member"
        }).select(
            "_id name email phone role isActive isEmailVerified createdAt updatedAt"
        );

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Member not found."
            });
        }

        return res.status(200).json({
            success: true,
            member
        });
    } catch (error) {
        console.error("Get member error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch member details."
        });
    }
};

// ================================
// UPDATE MEMBER
// ================================

const updateMember = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone } = req.body;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof phone !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email and phone are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();

        if (!cleanName || cleanName.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 1 and 80 characters."
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            cleanEmail.length > 254 ||
            !emailRegex.test(cleanEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address."
            });
        }

        if (!cleanPhone || cleanPhone.length > 20) {
            return res.status(400).json({
                success: false,
                message: "Phone number must be between 1 and 20 characters."
            });
        }

        const member = await User.findOne({
            _id: id,
            role: "member"
        }).select("_id name email phone");

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Member not found."
            });
        }

        const emailChanged = member.email !== cleanEmail;

        if (emailChanged) {
            const existingUser = await User.findOne({
                email: cleanEmail,
                _id: { $ne: id }
            }).select("_id");

            if (existingUser) {
                return res.status(409).json({
                    success: false,
                    message: "This email is already being used by another account."
                });
            }
        }

        const changedFields = [];

        if (member.name !== cleanName) {
            changedFields.push("name");
        }

        if (member.email !== cleanEmail) {
            changedFields.push("email");
        }

        if (member.phone !== cleanPhone) {
            changedFields.push("phone");
        }

        const updateData = {
            name: cleanName,
            email: cleanEmail,
            phone: cleanPhone
        };

        const updateOperation = {
            $set: updateData
        };

        if (emailChanged) {
            updateOperation.$set.isEmailVerified = false;
            updateOperation.$set.emailVerificationAttempts = 0;

            // Remove old verification OTP safely
            updateOperation.$unset = {
                emailVerificationOTPHash: 1,
                emailVerificationExpiresAt: 1,
                emailVerificationLastSentAt: 1
            };
        }

        const updatedMember = await User.findOneAndUpdate(
            {
                _id: id,
                role: "member"
            },
            updateOperation,
            {
                new: true,
                runValidators: true
            }
        ).select(
            "_id name email phone role isActive isEmailVerified createdAt updatedAt"
        );

        if (!updatedMember) {
            return res.status(404).json({
                success: false,
                message: "Member not found."
            });
        }

        if (changedFields.length > 0) {
            await recordActivity({
                memberId: member._id,
                adminId: getAdminId(req),
                action: "MEMBER_UPDATED",
                description: "Member information updated by admin.",
                changedFields
            });
        }

        return res.status(200).json({
            success: true,
            message: "Member updated successfully.",
            member: updatedMember
        });
    } catch (error) {
        console.error("Update member error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This email is already being used."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Unable to update member."
        });
    }
};

// ================================
// DEACTIVATE MEMBER
// ================================

const deactivateMember = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        const member = await User.findOneAndUpdate(
            {
                _id: id,
                role: "member",
                isActive: true
            },
            {
                $set: {
                    isActive: false
                }
            },
            {
                new: true
            }
        ).select(
            "_id name email phone role isActive isEmailVerified createdAt updatedAt"
        );

        if (!member) {
            const existingMember = await User.findOne({
                _id: id,
                role: "member"
            }).select("_id isActive");

            if (!existingMember) {
                return res.status(404).json({
                    success: false,
                    message: "Member not found."
                });
            }

            return res.status(409).json({
                success: false,
                message: "Member is already inactive."
            });
        }

        await recordActivity({
            memberId: member._id,
            adminId: getAdminId(req),
            action: "MEMBER_DEACTIVATED",
            description: "Member account deactivated by admin."
        });

        return res.status(200).json({
            success: true,
            message: "Member deactivated successfully.",
            member
        });
    } catch (error) {
        console.error("Deactivate member error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to deactivate member."
        });
    }
};

// ================================
// REACTIVATE MEMBER
// ================================

const reactivateMember = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        const member = await User.findOneAndUpdate(
            {
                _id: id,
                role: "member",
                isActive: false
            },
            {
                $set: {
                    isActive: true
                }
            },
            {
                new: true
            }
        ).select(
            "_id name email phone role isActive isEmailVerified createdAt updatedAt"
        );

        if (!member) {
            const existingMember = await User.findOne({
                _id: id,
                role: "member"
            }).select("_id isActive");

            if (!existingMember) {
                return res.status(404).json({
                    success: false,
                    message: "Member not found."
                });
            }

            return res.status(409).json({
                success: false,
                message: "Member is already active."
            });
        }

        await recordActivity({
            memberId: member._id,
            adminId: getAdminId(req),
            action: "MEMBER_REACTIVATED",
            description: "Member account reactivated by admin."
        });

        return res.status(200).json({
            success: true,
            message: "Member reactivated successfully.",
            member
        });
    } catch (error) {
        console.error("Reactivate member error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to reactivate member."
        });
    }
};

// ================================
// GET MEMBER ACTIVITY HISTORY
// ================================

const getMemberActivity = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidObjectId(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid member ID."
            });
        }

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const limit = Math.min(
            50,
            Math.max(1, parseInt(req.query.limit, 10) || 10)
        );

        const member = await User.findOne({
            _id: id,
            role: "member"
        }).select("_id");

        if (!member) {
            return res.status(404).json({
                success: false,
                message: "Member not found."
            });
        }

        const MemberActivity = require("../models/memberActivity");

        const totalActivities = await MemberActivity.countDocuments({
            member: id
        });

        const activities = await MemberActivity.find({
            member: id
        })
            .populate("performedBy", "name email")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean();

        return res.status(200).json({
            success: true,
            activities,
            pagination: {
                currentPage: page,
                totalPages: Math.ceil(totalActivities / limit),
                totalActivities,
                limit
            }
        });
    } catch (error) {
        console.error("Get member activity error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch member activity history."
        });
    }
};

// ================================
// EXPORTS
// ================================

module.exports = {
    getAllMembers,
    createMember,
    createTrainer,
    verifyTrainerEmailByAdmin,
    getMemberById,
    updateMember,
    deactivateMember,
    reactivateMember,
    getMemberActivity
};