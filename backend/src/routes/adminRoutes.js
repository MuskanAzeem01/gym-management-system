
const express = require("express");
const router = express.Router();

const {
    getAllMembers,
    createMember,
    getMemberById,
    updateMember,
    deactivateMember,
    reactivateMember,
    getMemberActivity
} = require("../controllers/adminController");

const {
    protect,
    authorize
} = require("../middleware/authMiddleware");

// All routes require admin authentication
router.use(protect, authorize("admin"));

// Member routes
router.get("/members", getAllMembers);
router.post("/members", createMember);
router.get("/members/:id/activities", getMemberActivity);
router.get("/members/:id", getMemberById);
router.put("/members/:id", updateMember);
router.patch("/members/:id/deactivate", deactivateMember);
router.patch("/members/:id/reactivate", reactivateMember);

module.exports = router;
