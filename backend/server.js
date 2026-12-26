
require("dotenv").config();

const app = require("./src/app");
const connectDB = require("./src/config/db");
const {
    startMembershipScheduler
} = require("./src/services/membershipScheduler");

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        // Start automatic membership expiry checks
        startMembershipScheduler();

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
