
const mongoose = require("mongoose");
const Equipment = require("../models/equipment");
const Maintenance = require("../models/maintenance");

// Add maintenance record (Admin)
const createMaintenance = async (req, res) => {
    try {
        const {
            equipment,
            maintenanceType,
            description,
            maintenanceDate,
            cost,
            performedBy,
            nextMaintenanceDate,
            status,
            notes
        } = req.body;

        if (!equipment || !maintenanceType || !description) {
            return res.status(400).json({
                success: false,
                message: "Equipment, maintenance type and description are required"
            });
        }

        if (!mongoose.isValidObjectId(equipment)) {
            return res.status(400).json({
                success: false,
                message: "Invalid equipment ID"
            });
        }

        const equipmentExists = await Equipment.findById(equipment);

        if (!equipmentExists) {
            return res.status(404).json({
                success: false,
                message: "Equipment not found"
            });
        }

        const maintenance = await Maintenance.create({
            equipment,
            maintenanceType,
            description,
            maintenanceDate,
            cost,
            performedBy,
            nextMaintenanceDate,
            status,
            notes
        });

        // Update equipment status when maintenance is in progress
        if (status === "In Progress") {
            equipmentExists.status = "In Maintenance";
            await equipmentExists.save();
        } else if (status === "Completed") {
            equipmentExists.status = "Available";
            await equipmentExists.save();
        }

        res.status(201).json({
            success: true,
            message: "Maintenance record created successfully",
            data: maintenance
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

// Get all maintenance records (Admin)
const getAllMaintenance = async (req, res) => {
    try {
        const records = await Maintenance.find()
            .populate("equipment", "name category brand")
            .sort({ maintenanceDate: -1 });

        res.status(200).json({
            success: true,
            count: records.length,
            data: records
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Get maintenance history for one equipment (Admin)
const getEquipmentMaintenance = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.equipmentId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid equipment ID"
            });
        }

        const equipmentExists = await Equipment.findById(
            req.params.equipmentId
        );

        if (!equipmentExists) {
            return res.status(404).json({
                success: false,
                message: "Equipment not found"
            });
        }

        const records = await Maintenance.find({
            equipment: req.params.equipmentId
        }).sort({ maintenanceDate: -1 });

        res.status(200).json({
            success: true,
            count: records.length,
            data: records
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// Update maintenance record (Admin)
const updateMaintenance = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid maintenance ID"
            });
        }

        const maintenance = await Maintenance.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!maintenance) {
            return res.status(404).json({
                success: false,
                message: "Maintenance record not found"
            });
        }

        // Sync equipment status with maintenance status
        if (req.body.status) {
            const equipment = await Equipment.findById(
                maintenance.equipment
            );

            if (equipment) {
                if (maintenance.status === "In Progress") {
                    equipment.status = "In Maintenance";
                } else if (maintenance.status === "Completed") {
                    equipment.status = "Available";
                }

                await equipment.save();
            }
        }

        res.status(200).json({
            success: true,
            message: "Maintenance record updated successfully",
            data: maintenance
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = {
    createMaintenance,
    getAllMaintenance,
    getEquipmentMaintenance,
    updateMaintenance
};
