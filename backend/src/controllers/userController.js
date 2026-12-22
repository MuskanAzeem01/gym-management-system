
const User = require("../models/user");

// GET LOGGED-IN USER PROFILE
const getMyProfile = async (req, res) => {
    try {
        return res.status(200).json({
            success: true,
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                phone: req.user.phone,
                role: req.user.role,
                isActive: req.user.isActive,
                createdAt: req.user.createdAt
            }
        });

    } catch (error) {
        console.error("Get Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch profile"
        });
    }
};


// UPDATE LOGGED-IN USER PROFILE
const updateMyProfile = async (req, res) => {
    try {
        const { name, phone } = req.body;

        const allowedFields = ["name", "phone"];

        const receivedFields = Object.keys(req.body || {});

        // Reject unauthorized fields
        const invalidFields = receivedFields.filter(
            field => !allowedFields.includes(field)
        );

        if (invalidFields.length > 0) {
            return res.status(400).json({
                success: false,
                message: "You can only update your name and phone"
            });
        }

        if (receivedFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please provide at least one field to update"
            });
        }

        if (name !== undefined) {
            if (
                typeof name !== "string" ||
                !name.trim() ||
                name.trim().length > 80
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid name"
                });
            }

            req.user.name = name.trim();
        }

        if (phone !== undefined) {
            if (
                typeof phone !== "string" ||
                !phone.trim() ||
                phone.trim().length > 20
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Please provide a valid phone number"
                });
            }

            req.user.phone = phone.trim();
        }

        await req.user.save();

        return res.status(200).json({
            success: true,
            message: "Profile updated successfully",
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email,
                phone: req.user.phone,
                role: req.user.role,
                isActive: req.user.isActive
            }
        });

    } catch (error) {
        console.error("Update Profile Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update profile"
        });
    }
};


module.exports = {
    getMyProfile,
    updateMyProfile
};
