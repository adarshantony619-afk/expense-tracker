
require("dotenv").config({
    path: require("path").join(__dirname, "../.env")
});

const path = require("path");

const projectRoot = path.join(__dirname, "..");

const dataFile = process.env.DATA_FILE || "data/expenses.json";

const config = {
    port: Number(process.env.PORT) || 3000,
    apiKey: process.env.API_KEY,
    dataFile: path.isAbsolute(dataFile)
        ? dataFile
        : path.join(projectRoot, dataFile)
};

module.exports = config;
