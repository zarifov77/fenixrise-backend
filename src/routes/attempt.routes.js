const router = require("express").Router();
const {
  startAttempt, saveAnswer, submitAttempt, reviewAttempt, listAttempts,
} = require("../controllers/attempt.controller");
const { protect } = require("../middleware/auth.middleware");

router.use(protect);

router.get("/",                      listAttempts);
router.post("/start",                startAttempt);
router.patch("/:id/answer",          saveAnswer);
router.post("/:id/submit",           submitAttempt);
router.get("/:id/review",            reviewAttempt);

module.exports = router;
