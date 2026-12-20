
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
        // Create class using service validation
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
        // Retrieve all classes with trainer information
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

// Get a single gym class by ID
const getGymClassById = async (req, res) => {
    try {
        // Validate MongoDB ObjectId
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID"
            });
        }

        // Retrieve class details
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
        // Validate class ID
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID"
            });
        }

        // Update class through service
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
        // Validate class ID
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID"
            });
        }

        // Delete class through service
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
    getGymClassById,
    updateGymClass,
    deleteGymClass
};
