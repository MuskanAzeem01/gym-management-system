
const express = require("express");

const router = express.Router();

// Authentication and authorization middleware
const { protect, authorize } = require("../middleware/authMiddleware");

// Equipment controller functions
const {
    createEquipment,
    getAllEquipment,
    getEquipmentById,
    updateEquipment,
    deleteEquipment
} = require("../controllers/equipmentController");

// Maintenance controller functions
const {
    createMaintenance,
    getAllMaintenance,
    getEquipmentMaintenance,
    updateMaintenance
} = require("../controllers/maintenanceController");

// Protect all routes: Admin only
router.use(protect, authorize("admin"));

// ========================================
// MAINTENANCE ROUTES
// ========================================

// Create maintenance record
router.post("/maintenance", createMaintenance);

// Get all maintenance records
router.get("/maintenance", getAllMaintenance);

// Get maintenance history for specific equipment
router.get("/maintenance/equipment/:equipmentId", getEquipmentMaintenance);

// Update maintenance record
router.put("/maintenance/:id", updateMaintenance);

// ========================================
// EQUIPMENT ROUTES
// ========================================

// Add new equipment
router.post("/", createEquipment);

// Get all equipment
router.get("/", getAllEquipment);

// Get equipment by ID
router.get("/:id", getEquipmentById);

// Update equipment
router.put("/:id", updateEquipment);

// Delete equipment
router.delete("/:id", deleteEquipment);

module.exports = router;
