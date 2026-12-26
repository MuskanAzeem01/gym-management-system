
const mongoose = require("mongoose");
const trainerService = require("../services/trainerService");
const User = require("../models/user");
// Create Trainer
const createTrainer = async (req, res) => {
    try {
        const trainer = await trainerService.createTrainer(req.body);

        res.status(201).json({
            success: true,
            message: "Trainer created successfully",
            data: trainer
        });
    } catch (error) {
        res.status(error.code === 11000 ? 409 : 400).json({
            success: false,
            message: error.code === 11000
                ? "Email already exists"
                : error.message
        });
    }
};
// ADMIN ONLY: Verify or reject trainer
const verifyTrainer = async (req, res) => {
    try {
        const { isVerified } = req.body;

        if (typeof isVerified !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Valid verification status is required"
            });
        }

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID"
            });
        }

        const trainer = await Trainer.findById(req.params.id);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found"
            });
        }

        // Trainer ka actual User account verify karo
        const user = await User.findOne({
            email: trainer.email.toLowerCase(),
            role: "trainer"
        }).select("isEmailVerified isActive");

        if (isVerified) {
            if (!user) {
                return res.status(400).json({
                    success: false,
                    message: "Trainer user account not found"
                });
            }

            if (!user.isEmailVerified) {
                return res.status(403).json({
                    success: false,
                    message: "Trainer must verify email before admin approval"
                });
            }

            if (!user.isActive) {
                return res.status(403).json({
                    success: false,
                    message: "Inactive trainer cannot be approved"
                });
            }
        }

        trainer.isVerified = isVerified;
        await trainer.save();

        return res.status(200).json({
            success: true,
            message: isVerified
                ? "Trainer verified successfully"
                : "Trainer verification revoked successfully",
            data: {
                id: trainer._id,
                fullName: trainer.fullName,
                isVerified: trainer.isVerified
            }
        });

    } catch (error) {
        console.error("Trainer Verification Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update trainer verification"
        });
    }
};

// Get All Trainers
const getAllTrainers = async (req, res) => {
    try {
        const trainers = await trainerService.getAllTrainers();

        res.status(200).json({
            success: true,
            count: trainers.length,
            data: trainers
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get Trainer By ID
const getTrainerById = async (req, res) => {
    try {
        const trainer = await trainerService.getTrainerById(req.params.id);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found"
            });
        }

        res.status(200).json({
            success: true,
            data: trainer
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid trainer ID"
        });
    }
};


// Update Trainer
const updateTrainer = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid trainer ID"
            });
        }

        const allowedFields = [
    "fullName",
    "email",
    "phone",
    "specialization",
    "experience",
    "salary",
    "joiningDate",
    "status",

    // Trainer availability fields
    "availableDays",
    "workingHours",
    "availabilityStatus"
];

        const updateData = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updateData[field] = req.body[field];
            }
        });

        if (Object.keys(updateData).length === 0) {
            return res.status(400).json({
                success: false,
                message: "No valid fields provided for update"
            });
        }

        const trainer = await trainerService.updateTrainer(
            req.params.id,
            updateData
        );

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Trainer updated successfully",
            data: trainer
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Delete Trainer
const deleteTrainer = async (req, res) => {
    try {
        const trainer = await trainerService.deleteTrainer(req.params.id);

        if (!trainer) {
            return res.status(404).json({
                success: false,
                message: "Trainer not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Trainer deleted successfully"
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid trainer ID"
        });
    }
};

module.exports = {
    createTrainer,
    getAllTrainers,
    getTrainerById,
    updateTrainer,
    deleteTrainer,
    verifyTrainer
};
