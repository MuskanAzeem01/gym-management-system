require("dotenv").config();

const mongoose = require("mongoose");
const dns = require("dns");
const bcrypt = require("bcryptjs");
const User = require("../models/user");

dns.setServers(["8.8.8.8", "1.1.1.1"]);

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);

        const adminExists = await User.findOne({
            role: "admin"
        });

        if (adminExists) {
            console.log("Admin account already exists!");
            return;
        }

        const admin = await User.create({
            name: "Gym Admin",
            email: process.env.ADMIN_EMAIL,
            password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12),
            phone: process.env.ADMIN_PHONE,
            role: "admin"
        });

        console.log("Admin created successfully:", admin.email);

    } catch (error) {
        console.error("Admin creation failed:", error.message);
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();