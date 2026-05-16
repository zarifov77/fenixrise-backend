// question.routes.js
const qRouter = require("express").Router();
const {
  listQuestions, getQuestion, createQuestion,
  bulkCreateQuestions, updateQuestion, deleteQuestion,
} = require("../controllers/question.controller");
const { protect, restrictTo } = require("../middleware/auth.middleware");

qRouter.get("/",          protect, restrictTo("admin", "mentor"), listQuestions);
qRouter.get("/:id",       protect, restrictTo("admin", "mentor"), getQuestion);
qRouter.post("/",         protect, restrictTo("admin"), createQuestion);
qRouter.post("/bulk",     protect, restrictTo("admin"), bulkCreateQuestions);
qRouter.patch("/:id",     protect, restrictTo("admin"), updateQuestion);
qRouter.delete("/:id",    protect, restrictTo("admin"), deleteQuestion);

module.exports = qRouter;
