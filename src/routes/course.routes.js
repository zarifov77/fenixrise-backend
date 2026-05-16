const router = require("express").Router();
const { listCourses, getCourse, enroll, createCourse, updateCourse } = require("../controllers/course.controller");
const { protect, restrictTo, optionalAuth } = require("../middleware/auth.middleware");

router.get("/",          optionalAuth, listCourses);
router.get("/:slug",     optionalAuth, getCourse);
router.post("/:id/enroll", protect, enroll);
router.post("/",         protect, restrictTo("admin", "mentor"), createCourse);
router.patch("/:id",     protect, restrictTo("admin", "mentor"), updateCourse);

module.exports = router;
