
const express = require("express");

const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");

const {
    createTrainer,
    getAllTrainers,
    getTrainerById,
    updateTrainer,
    deleteTrainer
} = require("../controllers/trainerController");

router.use(protect, authorize("admin"));

// Create Trainer
router.post("/", createTrainer);

// Get All Trainers
router.get("/", getAllTrainers);

// Get Trainer By ID
router.get("/:id", getTrainerById);

// Update Trainer
router.put("/:id", updateTrainer);

// Delete Trainer
router.delete("/:id", deleteTrainer);
module.exports = router;
