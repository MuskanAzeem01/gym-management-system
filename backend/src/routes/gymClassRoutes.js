
const express = require("express");
const router = express.Router();

const {
    createGymClass,
    getAllGymClasses,
    getMyTrainerClasses,
    getGymClassById,
    updateGymClass,
    deleteGymClass
} = require("../controllers/gymClassController");

const { protect, authorize } = require("../middleware/authMiddleware");

// Admin: Create a gym class
router.post("/", protect, authorize("admin"), createGymClass);

// Trainer: View only their assigned classes
// Keep this route before /:id
router.get(
    "/my-classes",
    protect,
    authorize("trainer"),
    getMyTrainerClasses
);

// Authenticated users: View all classes
router.get("/", protect, getAllGymClasses);

// Authenticated users: View one class
router.get("/:id", protect, getGymClassById);

// Admin: Update a gym class
router.put("/:id", protect, authorize("admin"), updateGymClass);

// Admin: Delete a gym class
router.delete("/:id", protect, authorize("admin"), deleteGymClass);

module.exports = router;
