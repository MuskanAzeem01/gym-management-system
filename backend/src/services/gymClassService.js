
const GymClass = require("../models/gymClass");
const Trainer = require("../models/trainer");
const Booking = require("../models/booking");

// Convert time (HH:mm) into minutes for comparison
const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
};

// Get a consistent date key (YYYY-MM-DD)
const getDateKey = (date) => {
    return new Date(date).toISOString().slice(0, 10);
};

// Validate trainer availability and class timing
const validateTrainerSchedule = async (classData, excludeClassId = null) => {
    const trainer = await Trainer.findById(classData.trainer);

    if (!trainer || trainer.status !== "Active") {
        throw new Error("Active trainer not found");
    }

    if (trainer.availabilityStatus !== "Available") {
        throw new Error("Trainer is currently unavailable");
    }

    const classDate = new Date(classData.date);

    if (Number.isNaN(classDate.getTime())) {
        throw new Error("Invalid class date");
    }

    const dayName = classDate.toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "UTC"
    });

    if (!trainer.availableDays.includes(dayName)) {
        throw new Error("Trainer is not available on this day");
    }

    const classStart = timeToMinutes(classData.startTime);
    const classEnd = classStart + Number(classData.duration);

    const workingStart = timeToMinutes(trainer.workingHours.startTime);
    const workingEnd = timeToMinutes(trainer.workingHours.endTime);

    if (classStart < workingStart || classEnd > workingEnd) {
        throw new Error("Class timing is outside trainer working hours");
    }

    const existingClasses = await GymClass.find({
        trainer: classData.trainer,
        status: "Scheduled",
        _id: excludeClassId ? { $ne: excludeClassId } : { $exists: true }
    });

    for (const existingClass of existingClasses) {
        if (getDateKey(existingClass.date) !== getDateKey(classData.date)) {
            continue;
        }

        const existingStart = timeToMinutes(existingClass.startTime);
        const existingEnd = existingStart + existingClass.duration;

        const hasOverlap =
            classStart < existingEnd &&
            classEnd > existingStart;

        if (hasOverlap) {
            throw new Error("Trainer already has another class at this time");
        }
    }

    return trainer;
};

// Create a new gym class
const createGymClass = async (classData) => {
    await validateTrainerSchedule(classData);
    return await GymClass.create(classData);
};

// Get all gym classes
const getAllGymClasses = async () => {
    return await GymClass.find()
        .populate("trainer", "fullName email specialization")
        .sort({ date: 1, startTime: 1 });
};

// Get a single gym class
const getGymClassById = async (id) => {
    return await GymClass.findById(id)
        .populate("trainer", "fullName email specialization");
};

// Get classes assigned to the logged-in trainer
const getMyTrainerClasses = async (userId) => {
    const trainer = await Trainer.findOne({ user: userId })
        .select("_id");

    if (!trainer) {
        throw new Error("Trainer profile not found");
    }

    return await GymClass.find({
        trainer: trainer._id
    })
        .populate("trainer", "fullName email specialization")
        .sort({ date: 1, startTime: 1 });
};

// Update a gym class
const updateGymClass = async (id, updateData) => {
    const existingClass = await GymClass.findById(id);

    if (!existingClass) {
        throw new Error("Gym class not found");
    }

    if (
        updateData.capacity !== undefined &&
        Number(updateData.capacity) < existingClass.bookedCount
    ) {
        throw new Error("Capacity cannot be less than current bookings");
    }

    const hasScheduleChanges =
        updateData.trainer !== undefined ||
        updateData.date !== undefined ||
        updateData.startTime !== undefined ||
        updateData.duration !== undefined;

    if (hasScheduleChanges && existingClass.bookedCount > 0) {
        throw new Error(
            "Cannot change class schedule while members have active bookings"
        );
    }

    const updatedData = {
        trainer: updateData.trainer || existingClass.trainer,
        date: updateData.date || existingClass.date,
        startTime: updateData.startTime || existingClass.startTime,
        duration: updateData.duration || existingClass.duration
    };

    await validateTrainerSchedule(updatedData, id);

    return await GymClass.findByIdAndUpdate(
        id,
        updateData,
        {
            new: true,
            runValidators: true
        }
    ).populate("trainer", "fullName email specialization");
};

// Delete a gym class
const deleteGymClass = async (id) => {
    const gymClass = await GymClass.findById(id);

    if (!gymClass) {
        throw new Error("Gym class not found");
    }

    const activeBookings = await Booking.countDocuments({
        gymClass: id,
        status: "Booked"
    });

    if (activeBookings > 0 || gymClass.bookedCount > 0) {
        throw new Error("Cannot delete a class that has active bookings");
    }

    return await GymClass.findByIdAndDelete(id);
};

module.exports = {
    createGymClass,
    getAllGymClasses,
    getGymClassById,
    getMyTrainerClasses,
    updateGymClass,
    deleteGymClass
};
