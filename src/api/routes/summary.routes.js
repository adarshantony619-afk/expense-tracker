const express = require("express");
const auth = require("../middleware/auth");
const asyncHandler = require("../../utils/asyncHandler");
const { getSummary } = require("../controllers/summary.controller");

const router = express.Router();

// Protect summary route with API key
router.use(auth);

// Get monthly expense summary
router.get("/", asyncHandler(getSummary));

module.exports = router;