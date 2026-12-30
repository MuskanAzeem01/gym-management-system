
const mongoose = require("mongoose");
const gymClassService = require("../services/gymClassService");

// Helper to send consistent error responses
const handleError = (res, error) => {
    console.error("Gym Class Error:", error.message);

    const statusCode = error.message.includes("not found")
        ? 404
        : 400;

    return res.status(statusCode).json({
        success: false,
        message: error.message
    });
};

// Create a new gym class (Admin)
const createGymClass = async (req, res) => {
    try {
        const gymClass = await gymClassService.createGymClass(req.body);

        return res.status(201).json({
            success: true,
            message: "Gym class created successfully",
            data: gymClass
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Get all gym classes
const getAllGymClasses = async (req, res) => {
    try {
        const classes = await gymClassService.getAllGymClasses();

        return res.status(200).json({
            success: true,
            count: classes.length,
            data: classes
        });
    } catch (error) {
        console.error("Get Gym Classes Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve gym classes"
        });
    }
};

// Get classes assigned to the logged-in trainer only
const getMyTrainerClasses = async (req, res) => {
    try {
        const classes = await gymClassService.getMyTrainerClasses(
            req.user._id
        );

        return res.status(200).json({
            success: true,
            count: classes.length,
            data: classes
        });
    } catch (error) {
        console.error("Get Trainer Classes Error:", error.message);

        const statusCode = error.message === "Trainer profile not found"
            ? 404
            : 500;

        return res.status(statusCode).json({
            success: false,
            message: statusCode === 404
                ? error.message
                : "Failed to retrieve your assigned classes"
        });
    }
};

// Get a single gym class by ID
const getGymClassById = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID"
            });
        }

        const gymClass = await gymClassService.getGymClassById(req.params.id);

        if (!gymClass) {
            return res.status(404).json({
                success: false,
                message: "Gym class not found"
            });
        }

        return res.status(200).json({
            success: true,
            data: gymClass
        });
    } catch (error) {
        console.error("Get Gym Class Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to retrieve gym class"
        });
    }
};

// Update an existing gym class (Admin)
const updateGymClass = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID"
            });
        }

        const gymClass = await gymClassService.updateGymClass(
            req.params.id,
            req.body
        );

        if (!gymClass) {
            return res.status(404).json({
                success: false,
                message: "Gym class not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Gym class updated successfully",
            data: gymClass
        });
    } catch (error) {
        return handleError(res, error);
    }
};

// Delete a gym class (Admin)
const deleteGymClass = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID"
            });
        }

        const gymClass = await gymClassService.deleteGymClass(req.params.id);

        if (!gymClass) {
            return res.status(404).json({
                success: false,
                message: "Gym class not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Gym class deleted successfully"
        });
    } catch (error) {
        return handleError(res, error);
    }
};

module.exports = {
    createGymClass,
    getAllGymClasses,
    getMyTrainerClasses,
    getGymClassById,
    updateGymClass,
    deleteGymClass
};
