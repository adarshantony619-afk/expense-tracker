
require("dotenv").config();

const path = require("path");

const config = {
    port: Number(process.env.PORT) || 3000,
    apiKey: process.env.API_KEY,
    dataFile: path.resolve(process.env.DATA_FILE || "./data/expenses.json")
};

module.exports = config;
