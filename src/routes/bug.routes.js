const router = require("express").Router();
const Bug = require("../models/Bug.model");
const { protect, restrictTo } = require("../middleware/auth.middleware");

router.post("/", protect, async (req, res, next) => {
  try {
    const bug = await Bug.create({
      title: req.body.title,
      description: req.body.description,
      pageUrl: req.body.pageUrl || "",
      userEmail: req.user?.email || req.body.userEmail || "",
      status: "new",
    });
    res.status(201).json({ data: bug });
  } catch (error) {
    next(error);
  }
});

router.get("/", protect, restrictTo("admin"), async (req, res, next) => {
  try {
    const bugs = await Bug.find().sort({ createdAt: -1 });
    res.json({ data: bugs });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", protect, restrictTo("admin"), async (req, res, next) => {
  try {
    const bug = await Bug.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status === "fixed" ? "fixed" : "new" },
      { new: true }
    );
    if (!bug) return res.status(404).json({ error: "Bug report not found." });
    res.json({ data: bug });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", protect, restrictTo("admin"), async (req, res, next) => {
  try {
    const bug = await Bug.findByIdAndDelete(req.params.id);
    if (!bug) return res.status(404).json({ error: "Bug report not found." });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
