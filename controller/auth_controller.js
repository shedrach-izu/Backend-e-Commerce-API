//import User from "../server/models/auth_schema.js";
import User from "../models/auth_schema.js"
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import crypto from "crypto";
import { transporter } from "../config/nodemailer.js";
import { isNumberObject } from "util/types";

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);


// Register User

export const register = async (req, res) => {
    try {
        const { userName, email, password } = req.body;

        if(!userName || !email || !password){
            return res.status(400).json({message: "All fields required!"})
        }
    
        const existingUser = await User.findOne({ email });

        if(existingUser){
            return res.status(409).json({message: "Email already in use"})
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({
            userName,
            email,
            password: hashedPassword
        })

        const token = jwt.sign(
            {id: user._id, email: user.email, role: user.role},
            process.env.JWT_SECRET,
            {expiresIn: "1h"}
        )

        await user.save();

        // res.cookie("token", token, {
        //     httpOnly: true,
        //     secure: process.env.NODE_ENV === "production" ,
        //     sameSite: "lax",
        //     maxAge: 1000 * 60 * 60 * 24  // 1 day
        // })

        res.status(201).json({
            user: {
                id: user._id,
                userName: user.userName,
                email: user.email
            },
            token: token
        })
    } catch (error) {
        console.log("Error registering user:", error);
        res.status(500).json({message: error.message})
    }
}


// Login User

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if(!email || !password){
            return res.status(400).json({ message: "Email and Password required" })
        }

        const existingUser = await User.findOne({ email });

        if(!existingUser){
            return res.status(404).json({ message: "Invalid Credentials" })
        }

        const isMatched = await bcrypt.compare(password, existingUser.password);

        if(!isMatched){
            return res.status(401).json({ message: "Invalid Credentials" })
        }

        const token = jwt.sign(
            {id: existingUser._id, email: existingUser.email, role: existingUser.role},
            process.env.JWT_SECRET,
            {expiresIn: "1h"}
        )

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24  // 1 day
        })

        res.status(200).json({
            message: "User logged in successful",
            user: {
                id: existingUser._id,
                userName: existingUser.userName,
                email: existingUser.email
            }, 
            token: token
        })
    } catch (error) {
        console.log("Error logging in:", error);
        res.status(500).json({ message: error.message })
    }
}


// Goggle Sign-In

export const googleSignIn = async (req, res) => {
    try {
        const { idToken } = req.body;

        if(!idToken){
            return res.status(400).json({message: "Google ID is required"})
        }

        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        });

        const payload = ticket.getPayload();

        const {sub: googleId, name, email, picture} = payload;

        let user = await User.findOne({ email })

        if(user){

            if(user.provider && user.provider !== "google"){
                return res.status(409).json({ message: `This email is already in use with ${user.provider}`})
            }

            user.provider = "google";
            user.providerId = googleId;
            user.isEmailverified = true;

            if(!user.name && userName){
                user.userName = name.split(" ")[0]
            };

            if(!user.profilePicture && picture){
                user.profilePicture = picture
            };

            await user.save({ validateBeforeSave: false })
        }

        if(!user){
            user = await User.create({
                userName: name || email.split("@")[0],
                email: email,
                provider: "google",
                providerId: googleId,
                isEmailverified: true,
                profilePicture: picture
            })
        }

        const token = await user.getSignedJwtToken();

        res.status(200).json({
            message: "Google sign-in successful",
            user: {
                id: user._id,
                userName: user.userName,
                email: user.email,
                provider: user.provider,
                providerId: user.providerId,
                isEmailverified: user.isEmailverified,
                profilePicture: user.profilePicture
            }
        })

    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Error signing in with google" })
    }
}


// Log-Out

export const logOut = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24  // 1 day
        })

        res.status(200).json({message: "user logged out successfully"})
    } catch (error) {
        console.log("Error logging out:", error);
        res.status(500).json({message: error.message})
    }
}



// Forgot Password

export const forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if(!email){
            return res.status(400).json({message: "Email required!"})
        }

        const user = await User.findOne({ email });

        if(!user){
            return res.status(404).json({message: "User with email not found!"})
        }

        const resetToken = await crypto.randomBytes(32).toString("hex");

        user.passwordResetToken = resetToken;
        user.passwordResetExpires = Date.now() + 60 * 60 * 1000;
        await user.save()

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: "Password Reset Request",
            html: `
                <h2>Password Reset Request</h2>
                <p>Hi ${user.userName || "User"},</p>
                <p>You requested to reset your password. Click the link below to set a new password:</p>
                <a href="${resetURL}" style="display:inline-block; padding:10px 20px; background:#4CAF50; color:#fff; text-decoration:none; border-radius:5px;">
                Reset Password
                </a>
                <p>This link expires in 1 hour.</p>
            `
        }

        await transporter.sendMail(mailOptions)

        res.status(200).json({message: "Password reset email sent"})
    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}


// Reset Password

export const resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { newPasswod } = req.body;

        if(!newPasswod){
            return res.status(400).json({message: "Enter new password"})
        }

        const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

        const user = await User.findOne({
            passResetToken: hashedToken,
            passwordResetExpires: { $gt: Date.now() }
        })

        if(!user){
            return res.status(400).json({message: "Invalid or expired reset token"})
        }

        user.password = password;
        user.passResetToken = undefined;
        user.passwordResetExpires = undefined;

        await user.save();

        res.status(200).json({message: "Password reset successfully"})
    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}




///// Test \\\\\\\

export const signUp = async (req, res) => {
    try {
        const {name, email, password} = req.body;

        if(!name || !email || !password){
            return res.status(400).json({message: "All fields required"})
        }

        const existingUser = await User.findOne({email});

        if(existingUser){
            return res.status(409).json({message: "Email already in use"})
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = new User({
            name: name,
            email: email,
            password: hashedPassword
        })

        await user.save();

        const token = jwt.sign(
            {id: user._id, email: user.email, role: user.role},
            process.env.JWT_SECRET,
            {expiresIn: "1h"}
        )

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24   // 1 day
        })

        res.status(201).json({
            user: {
                id: user._id,
                name: user.email,
                email: user.email
            },
            token: token
        })

    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}


export const loginUser = async (req, res) => {
    try {
        const {email, password} = req.body;

        if(!email || !password){
            return res.status(400).json({message: "Email and Password required"})
        }

        const existingUser = await User.findOne({email});

        if(!existingUser){
            return res.status(404).json({message: "Invalid Credentials"})
        }

        const isMatch = await bcrypt.compare(password, existingUser.password);

        if(!isMatch){
            return res.status(400).json({message: "Invalid Credentials"})
        }

        const token = jwt.sign(
            {id: existingUser._id, email: existingUser.email, role: existingUser.role},
            process.env.JWT_SECRET,
            {expiresIn: "1h"}
        )

        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 1000 * 60 * 60 * 24   // 1 day
        })

        res.status(200).json({
            message: "User logged in successfully",
            user: {
                id: existingUser._id,
                name: existingUser.name,
                email: existingUser.email
            },
            token: token
        })

    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}


export const logOutUser = async (_, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: false,
            maxAge: 1000 * 60 * 60 * 24   // 1 day
        })

        res.status(200).json({message: "user logged out successfully"})
    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}


const googleClientId = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);


export const signInWithGoogle = async (req, res) => {
    try {
        const idToken = req.body;

        if(!idToken){
            return res.status(400).json({message: "Google ID required"})
        }

        const ticket = await googleClientId.verifyIdToken({
            idToken,
            audience: process.env.GOOGLE_CLIENT_ID
        })

        const {sub: googleId, name, email, picture} = ticket.getPayload();

        const user = await User.findOne({ email })

        if(user){

            if(user.provider && user.provider !== "google"){
                return res.status(409).json({message: `This email is already in use with ${user.provider}`})
            }

            user.provider = "google";
            user.providerId = googleId;
            user.isEmailVerified = true;

            if(!user.name && name){
                user.name = name.split(" ")[0]
            }

            if(!user.profilePicture && picture){
                user.profilePicture = picture
            }

            await user.save({validateBeforeSave: false})
        }

        if(!user){
            await User.create({
                name: name || email.split("@")[0],
                email: email,
                provider: "google",
                providerId: googleId,
                isEmailVerified: true,
                profilePicture: picture
            })
        }

        const token = User.getSignedJwtToken();

        res.status(200).json({
            user: {
                id: user._id,
                name: user.name,
                provider: user.provider,
                providerId: user.providerId,
                isEmailVerified: user.isEmailVerified,
                picture: user.profilePicture
            }
        })
        
    } catch (error) {
        console.log(error);
        res.status(500).json({message: error.message})
    }
}