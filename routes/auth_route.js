import express from "express";
import { register, login, googleSignIn, logOut, forgotPassword, resetPassword } from "../controller/auth_controller.js";

const authRouter = express.Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/google-signin", googleSignIn);
authRouter.post("/logout", logOut);
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/reset-password/:token", resetPassword);
authRouter.post("/test", (req, res) => {
  res.json({ message: "Router is working" });
});


export default authRouter;