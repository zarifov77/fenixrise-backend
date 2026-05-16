const router = require("express").Router();
const {
  getRoadmap, updateRoadmap,
  addMilestone, updateMilestone, deleteMilestone,
} = require("../controllers/roadmap.controller");
const { protect } = require("../middleware/auth.middleware");

router.use(protect);

router.get("/",                                getRoadmap);
router.patch("/",                              updateRoadmap);
router.post("/milestones",                     addMilestone);
router.patch("/milestones/:milestoneId",       updateMilestone);
router.delete("/milestones/:milestoneId",      deleteMilestone);

module.exports = router;
