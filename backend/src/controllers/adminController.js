
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");


const User = require("../models/user");
const Trainer = require("../models/trainer");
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
    let createdUser = null;

    try {
        const {
            name,
            email,
            phone,
            password,
            specialization,
            experience,
            salary,
            joiningDate,
            availableDays,
            workingHours,
            availabilityStatus,
            status
        } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof phone !== "string" ||
            typeof password !== "string" ||
            typeof specialization !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email, phone, password and specialization are required."
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();
        const cleanPhone = phone.trim();
        const cleanSpecialization = specialization.trim();

        if (!cleanName || cleanName.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Name must be between 1 and 80 characters."
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (cleanEmail.length > 254 || !emailRegex.test(cleanEmail)) {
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

        if (!cleanSpecialization || cleanSpecialization.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Valid specialization is required."
            });
        }

        const numericExperience = Number(experience);
        const numericSalary = Number(salary);

        if (
            experience === undefined ||
            experience === null ||
            experience === "" ||
            !Number.isFinite(numericExperience) ||
            numericExperience < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Experience must be a valid non-negative number."
            });
        }

        if (
            salary === undefined ||
            salary === null ||
            salary === "" ||
            !Number.isFinite(numericSalary) ||
            numericSalary < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Salary must be a valid non-negative number."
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

        if (
            status !== undefined &&
            !["Active", "Inactive"].includes(status)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer status."
            });
        }

        if (
            availabilityStatus !== undefined &&
            !["Available", "Unavailable"].includes(availabilityStatus)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid availability status."
            });
        }

        const validDays = [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday"
        ];

        if (
            availableDays !== undefined &&
            (
                !Array.isArray(availableDays) ||
                availableDays.some(day => !validDays.includes(day))
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid available days."
            });
        }

        if (joiningDate !== undefined && joiningDate !== "") {
            if (Number.isNaN(new Date(joiningDate).getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid joining date."
                });
            }
        }

        if (
            workingHours !== undefined &&
            (
                typeof workingHours !== "object" ||
                workingHours === null ||
                Array.isArray(workingHours)
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid working hours."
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

        const existingProfile = await Trainer.findOne({
            email: cleanEmail
        }).select("_id");

        if (existingProfile) {
            return res.status(409).json({
                success: false,
                message: "A trainer profile with this email already exists. Existing profile has been preserved."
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

        createdUser = await User.create({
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

        let trainerProfile;

        try {
            trainerProfile = await Trainer.create({
                user: createdUser._id,
                fullName: cleanName,
                email: cleanEmail,
                phone: cleanPhone,
                specialization: cleanSpecialization,
                experience: numericExperience,
                salary: numericSalary,
                joiningDate: joiningDate || undefined,
                availableDays: availableDays || [],
                workingHours: workingHours || {
                    startTime: "09:00",
                    endTime: "17:00"
                },
                availabilityStatus: availabilityStatus || "Available",
                status: status || "Active"
            });
        } catch (profileError) {
            console.error("Trainer profile creation error:", profileError);

            // Roll back the newly created account if profile creation fails.
            try {
                await User.deleteOne({ _id: createdUser._id });
            } catch (rollbackError) {
                console.error("Trainer account rollback error:", rollbackError);
            }

            createdUser = null;

            if (profileError.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Trainer profile already exists."
                });
            }

            return res.status(500).json({
                success: false,
                message: "Unable to create trainer profile. Please check server logs."
            });
        }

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
                message: "Trainer and profile created, but verification email could not be sent. Please use the verification resend flow.",
                trainer: {
                    _id: createdUser._id,
                    name: createdUser.name,
                    email: createdUser.email,
                    isEmailVerified: false
                },
                profile: {
                    _id: trainerProfile._id,
                    specialization: trainerProfile.specialization
                }
            });
        }

        return res.status(201).json({
            success: true,
            message: "Trainer created. Verification email sent successfully.",
            trainer: {
                _id: createdUser._id,
                name: createdUser.name,
                email: createdUser.email,
                phone: createdUser.phone,
                role: createdUser.role,
                isActive: createdUser.isActive,
                isEmailVerified: createdUser.isEmailVerified,
                createdAt: createdUser.createdAt
            },
            profile: trainerProfile
        });

    } catch (error) {
        console.error("Create trainer error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "A trainer with this email already exists."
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
// SET / REVOKE TRAINER ADMIN APPROVAL
// ================================

const setTrainerApproval = async (req, res) => {
    try {
        res.set("Cache-Control", "no-store");

        const { trainerId } = req.params;
        const { isVerified } = req.body;

        if (!isValidObjectId(trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID."
            });
        }

        if (typeof isVerified !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isVerified must be a boolean value."
            });
        }

        // Find the linked trainer account. Legacy unlinked profiles
        // cannot be approved because they have no verified User account.
        const user = await User.findOne({
            _id: trainerId,
            role: "trainer"
        }).select("_id isActive isEmailVerified");

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "Trainer account not found."
            });
        }

        // Approval requires a verified email and an active account.
        // Revocation remains possible even if the account is inactive.
        if (isVerified && !user.isEmailVerified) {
            return res.status(400).json({
                success: false,
                message: "Trainer email must be verified before admin approval."
            });
        }

        if (isVerified && !user.isActive) {
            return res.status(400).json({
                success: false,
                message: "Inactive trainer accounts cannot be approved."
            });
        }

        const profile = await Trainer.findOne({
            user: user._id
        }).select("_id status isVerified");

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Linked trainer profile not found."
            });
        }

        if (isVerified && profile.status !== "Active") {
            return res.status(400).json({
                success: false,
                message: "Inactive trainer profiles cannot be approved."
            });
        }

        // Include Active in the approval update filter so a profile
        // that becomes inactive cannot be approved by this operation.
        const updatedProfile = await Trainer.findOneAndUpdate(
            isVerified
                ? {
                    _id: profile._id,
                    user: user._id,
                    status: "Active"
                }
                : {
                    _id: profile._id,
                    user: user._id
                },
            {
                $set: {
                    isVerified
                }
            },
            {
                new: true,
                runValidators: true
            }
        ).select("_id user status isVerified");

        if (!updatedProfile) {
            return res.status(409).json({
                success: false,
                message: "Trainer profile changed. Please refresh and try again."
            });
        }

        return res.status(200).json({
            success: true,
            message: isVerified
                ? "Trainer approved successfully."
                : "Trainer approval revoked successfully.",
            trainer: {
                userId: user._id,
                profileId: updatedProfile._id,
                isEmailVerified: user.isEmailVerified,
                isVerified: updatedProfile.isVerified,
                isActive: user.isActive,
                status: updatedProfile.status
            }
        });

    } catch (error) {
        console.error("Set trainer approval error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update trainer approval."
        });
    }
};

// ================================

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
 // GET ALL COMBINED TRAINERS
 // ================================

const getAllTrainers = async (req, res) => {
    try {
        const [users, profiles] = await Promise.all([
            User.find({ role: "trainer" })
                .select("_id name email phone role isActive isEmailVerified createdAt")
                .sort({ createdAt: -1 })
                .lean(),

            Trainer.find()
                .sort({ createdAt: -1 })
                .lean()
        ]);

        const profilesByUserId = new Map();

        profiles.forEach((profile) => {
            if (profile.user) {
                profilesByUserId.set(
                    profile.user.toString(),
                    profile
                );
            }
        });

        const linkedUserIds = new Set();

        const combinedTrainers = users.map((user) => {
            const profile = profilesByUserId.get(user._id.toString());

            linkedUserIds.add(user._id.toString());

            return {
                _id: user._id,
                userId: user._id,
                profileId: profile?._id || null,

                name: user.name,
                fullName: profile?.fullName || user.name,
                email: user.email,
                phone: profile?.phone || user.phone || "",

                role: user.role,
                isActive: user.isActive,
                isEmailVerified: user.isEmailVerified,
                isVerified: profile?.isVerified === true,
                accountExists: true,
                profileExists: Boolean(profile),

                specialization: profile?.specialization || "",
                experience: profile?.experience ?? null,
                salary: profile?.salary ?? null,
                joiningDate: profile?.joiningDate || null,
                status: profile?.status || (
                    user.isActive ? "Active" : "Inactive"
                ),
                availableDays: profile?.availableDays || [],
                workingHours: profile?.workingHours || {
                    startTime: "09:00",
                    endTime: "17:00"
                },
                availabilityStatus:
                    profile?.availabilityStatus || "Unavailable",

                createdAt: user.createdAt
            };
        });

        // Purane B profiles jin ka User account linked nahi hai.
        const unlinkedProfiles = profiles
            .filter((profile) => {
                return !profile.user ||
                    !linkedUserIds.has(profile.user.toString());
            })
            .map((profile) => ({
                _id: profile._id,
                userId: null,
                profileId: profile._id,

                name: profile.fullName,
                fullName: profile.fullName,
                email: profile.email,
                phone: profile.phone,

                role: "trainer",
                isActive: false,
                isEmailVerified: false,
                isVerified: false,
                accountExists: false,
                profileExists: true,

                specialization: profile.specialization,
                experience: profile.experience,
                salary: profile.salary,
                joiningDate: profile.joiningDate,
                status: profile.status,
                availableDays: profile.availableDays,
                workingHours: profile.workingHours,
                availabilityStatus: profile.availabilityStatus,

                createdAt: profile.createdAt
            }));

        const trainers = [
            ...combinedTrainers,
            ...unlinkedProfiles
        ];

        return res.status(200).json({
            success: true,
            count: trainers.length,
            trainers
        });

    } catch (error) {
        console.error("Get combined trainers error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch trainers."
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
// UPDATE COMBINED TRAINER PROFILE
const updateCombinedTrainer = async (req, res) => {
    try {
        const { trainerId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID."
            });
        }

        const user = await User.findOne({
            _id: trainerId,
            role: "trainer"
        });

        let profile = user
            ? await Trainer.findOne({ user: user._id })
            : await Trainer.findById(trainerId);

        const linkedUser = user || (
            profile?.user
                ? await User.findOne({
                    _id: profile.user,
                    role: "trainer"
                })
                : null
        );

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Trainer profile not found."
            });
        }

        const {
            fullName,
            phone,
            specialization,
            experience,
            salary,
            joiningDate,
            availableDays,
            workingHours,
            availabilityStatus,
            status
        } = req.body;

        if (fullName !== undefined) {
            if (typeof fullName !== "string" || !fullName.trim() || fullName.trim().length > 80) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid trainer name."
                });
            }
            profile.fullName = fullName.trim();
        }

        if (phone !== undefined) {
            if (typeof phone !== "string" || phone.trim().length > 20) {
                return res.status(400).json({
                    success: false,
                    message: "Please enter a valid phone number."
                });
            }
            profile.phone = phone.trim();
        }

        if (specialization !== undefined) {
            if (typeof specialization !== "string" || !specialization.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Specialization is required."
                });
            }
            profile.specialization = specialization.trim();
        }

        if (experience !== undefined) {
            const value = Number(experience);
            if (!Number.isFinite(value) || value < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Experience must be a valid non-negative number."
                });
            }
            profile.experience = value;
        }

        if (salary !== undefined) {
            const value = Number(salary);
            if (!Number.isFinite(value) || value < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Salary must be a valid non-negative number."
                });
            }
            profile.salary = value;
        }

        if (joiningDate !== undefined) {
            const date = new Date(joiningDate);
            if (joiningDate && Number.isNaN(date.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid joining date."
                });
            }
            profile.joiningDate = joiningDate ? date : null;
        }

        if (availableDays !== undefined) {
            const validDays = [
                "Monday", "Tuesday", "Wednesday", "Thursday",
                "Friday", "Saturday", "Sunday"
            ];

            if (
                !Array.isArray(availableDays) ||
                !availableDays.every(day => validDays.includes(day))
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid available days."
                });
            }
            profile.availableDays = [...new Set(availableDays)];
        }

        if (workingHours !== undefined) {
            const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

            if (
                !workingHours ||
                typeof workingHours !== "object" ||
                !timePattern.test(workingHours.startTime || "") ||
                !timePattern.test(workingHours.endTime || "") ||
                workingHours.startTime >= workingHours.endTime
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide valid working hours."
                });
            }

            profile.workingHours = {
                startTime: workingHours.startTime,
                endTime: workingHours.endTime
            };
        }

        if (availabilityStatus !== undefined) {
            if (!["Available", "Unavailable"].includes(availabilityStatus)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid availability status."
                });
            }
            profile.availabilityStatus = availabilityStatus;
        }

        if (status !== undefined) {
            if (!["Active", "Inactive"].includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid trainer status."
                });
            }
            profile.status = status;
        }

        await profile.save();

        // Keep linked account details in sync without changing email or OTP state.
        if (linkedUser) {
            if (fullName !== undefined) linkedUser.name = fullName.trim();
            if (phone !== undefined) linkedUser.phone = phone.trim();

            if (status !== undefined) {
                linkedUser.isActive = status === "Active";
            }

            await linkedUser.save();
        }

        return res.status(200).json({
            success: true,
            message: "Trainer profile updated successfully.",
            profile
        });
    } catch (error) {
        console.error("Update combined trainer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update trainer profile."
        });
    }
};


// SAFE TRAINER DEACTIVATION
const deactivateCombinedTrainer = async (req, res) => {
    try {
        const { trainerId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(trainerId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID."
            });
        }

        const user = await User.findOne({
            _id: trainerId,
            role: "trainer"
        });

        const profile = user
            ? await Trainer.findOne({ user: user._id })
            : await Trainer.findById(trainerId);

        const linkedUser = user || (
            profile?.user
                ? await User.findOne({
                    _id: profile.user,
                    role: "trainer"
                })
                : null
        );

        if (!profile && !linkedUser) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found."
            });
        }

        // Preserve records and assignments; only deactivate.
        if (profile) {
            profile.status = "Inactive";
            await profile.save();
        }

        if (linkedUser) {
            linkedUser.isActive = false;
            await linkedUser.save();
        }

        return res.status(200).json({
            success: true,
            message: "Trainer deactivated successfully. Existing records and assignments were preserved."
        });
    } catch (error) {
        console.error("Deactivate combined trainer error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to deactivate trainer."
        });
    }
};

// ================================
// EXPORTS
//=================================
module.exports = {
    getAllMembers,
    createMember,
    createTrainer,
    getAllTrainers,
    verifyTrainerEmailByAdmin,
    setTrainerApproval,
    getMemberById,
    updateMember,
    deactivateMember,
    reactivateMember,
    getMemberActivity,
    updateCombinedTrainer,
deactivateCombinedTrainer
};