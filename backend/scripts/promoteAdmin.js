
require("dotenv").config();

const mongoose = require("mongoose");
const User = require("../src/models/user");

const main = async () => {
    let connected = false;

    try {
        const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

        if (!email) {
            throw new Error("ADMIN_EMAIL is missing from .env");
        }

        if (process.env.CONFIRM_ADMIN_PROMOTION !== "YES") {
            throw new Error("Admin promotion confirmation is missing");
        }

        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is not configured");
        }

        await mongoose.connect(process.env.MONGO_URI);
        connected = true;

        console.log("MongoDB connected.");

        const user = await User.findOne({ email });

        if (!user) {
            throw new Error("No account found with the configured email");
        }

        if (!user.isEmailVerified) {
            throw new Error("Email must be verified before admin promotion");
        }

        if (!user.isActive) {
            throw new Error("Inactive accounts cannot become admin");
        }

        if (user.role === "admin") {
            console.log("This account is already an admin.");
            return;
        }

        if (user.role !== "member") {
            throw new Error("Only an existing member account can be promoted");
        }

        user.role = "admin";
        await user.save();

        console.log("Admin role assigned successfully.");
        console.log(`Admin email: ${user.email}`);

    } catch (error) {
        console.error("Admin setup failed:", error.message);
        process.exitCode = 1;
    } finally {
        if (connected) {
            await mongoose.disconnect();
            console.log("MongoDB disconnected.");
        }
    }
};

main();
