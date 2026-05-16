const router = require("express").Router();
const {
  getProfile, updateProfile, getDashboard,
  getProgress, updateScores, listUsers,
} = require("../controllers/user.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.use(protect); // all user routes require auth

router.get("/profile",    getProfile);
router.patch("/profile",  updateProfile);
router.get("/dashboard",  getDashboard);
router.get("/progress",   getProgress);
router.patch("/scores",   updateScores);

// Admin only
router.get("/", restrictTo("admin"), listUsers);

module.exports = router;
