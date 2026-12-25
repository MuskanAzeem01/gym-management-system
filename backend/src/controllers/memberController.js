const User = require("../models/user");

// Get all registered members (Admin only)
const getAllMembers = async (req, res, next) => {
    try {
        const members = await User.find({ role: "member" })
            .select("name email phone isActive")
            .sort({ name: 1 });

        return res.status(200).json({
            success: true,
            count: members.length,
            data: members,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllMembers,
};