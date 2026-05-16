const router = require("express").Router();
const { register, login, refresh, logout, getMe, changePassword } = require("../controllers/auth.controller");
const { protect } = require("../middleware/auth.middleware");

router.post("/register", register);
router.post("/login",    login);
router.post("/refresh",  refresh);
router.post("/logout",   protect, logout);
router.get( "/me",       protect, getMe);
router.patch("/change-password", protect, changePassword);

module.exports = router;
