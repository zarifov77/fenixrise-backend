const router = require("express").Router();
const {
  listTests, getTest, getTestAnswers,
  createTest, updateTest, deleteTest,
} = require("../controllers/test.controller");
const { protect, restrictTo, optionalAuth } = require("../middleware/auth.middleware");

// Public listing (free tests visible without auth, premium gate inside controller)
router.get("/",         optionalAuth, listTests);
router.get("/:slug",    optionalAuth, getTest);
router.get("/:slug/answers", protect, getTestAnswers);

// Admin CRUD
router.post("/",         protect, restrictTo("admin"), createTest);
router.patch("/:id",     protect, restrictTo("admin"), updateTest);
router.delete("/:id",    protect, restrictTo("admin"), deleteTest);

module.exports = router;
