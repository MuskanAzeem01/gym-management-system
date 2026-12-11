
const Trainer = require("../models/trainer");

// Create Trainer
const createTrainer = async (trainerData) => {
    const trainer = await Trainer.create(trainerData);
    return trainer;
};

// Get All Trainers
const getAllTrainers = async () => {
    const trainers = await Trainer.find().sort({ createdAt: -1 });
    return trainers;
};

// Get Trainer By ID
const getTrainerById = async (trainerId) => {
    const trainer = await Trainer.findById(trainerId);
    return trainer;
};

// Update Trainer
const updateTrainer = async (trainerId, updateData) => {
    const trainer = await Trainer.findByIdAndUpdate(
        trainerId,
        updateData,
        {
            new: true,
            runValidators: true
        }
    );

    return trainer;
};

// Delete Trainer
const deleteTrainer = async (trainerId) => {
    const trainer = await Trainer.findByIdAndDelete(trainerId);
    return trainer;
};

module.exports = {
    createTrainer,
    getAllTrainers,
    getTrainerById,
    updateTrainer,
    deleteTrainer
};
