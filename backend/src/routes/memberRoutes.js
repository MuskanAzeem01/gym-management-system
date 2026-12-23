const express = require("express");
const { getAllMembers } = require("../controllers/memberController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// Only authenticated admins can view registered members
router.use(protect);
router.use(authorize("admin"));

router.get("/", getAllMembers);

module.exports = router;