const express = require("express");
const router = express.Router();

const { protect, authorize } = require("../middleware/authMiddleware");

const {
    createTrainer,
    getAllTrainers,
    getTrainerById,
    updateTrainer,
    deleteTrainer,
    verifyTrainer
} = require("../controllers/trainerController");

router.use(protect, authorize("admin"));

router.post("/", createTrainer);

router.get("/", getAllTrainers);

router.get("/:id", getTrainerById);

// Admin-only verification
router.patch("/:id/verify", verifyTrainer);

router.get("/:id", getTrainerById);

router.put("/:id", updateTrainer);

router.delete("/:id", deleteTrainer);

module.exports = router;