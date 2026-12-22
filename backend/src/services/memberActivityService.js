
const MemberActivity = require("../models/memberActivity");

const logMemberActivity = async ({
    memberId,
    adminId,
    action,
    description,
    changedFields = []
}) => {
    if (!memberId || !adminId) {
        throw new Error("Member ID and admin ID are required for activity logging.");
    }

    return MemberActivity.create({
        member: memberId,
        performedBy: adminId,
        action,
        description,
        changedFields
    });
};

module.exports = logMemberActivity;
