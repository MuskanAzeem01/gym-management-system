
const Membership = require("../models/membership");

const requireActiveMembership = async (req, res, next) => {
    try {
        if (!req.user || req.user.role !== "member") {
            return res.status(403).json({
                success: false,
                code: "MEMBERSHIP_REQUIRED",
                message: "An active membership is required to access this feature."
            });
        }

        const now = new Date();

        const activeMembership = await Membership.findOne({
            member: req.user._id,
            status: "Active",
            startDate: { $lte: now },
            endDate: { $gt: now }
        }).select("_id");

        if (!activeMembership) {
            return res.status(403).json({
                success: false,
                code: "MEMBERSHIP_REQUIRED",
                message: "Your membership is not active. Please purchase or renew a membership to continue."
            });
        }

        req.activeMembership = activeMembership;

        next();
    } catch (error) {
        console.error("Active Membership Check Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to verify your membership."
        });
    }
};

module.exports = requireActiveMembership;
