import jwt from "jsonwebtoken";
import User from "../models/auth_schema.js";

// Protect routes (logged-in users only)
// export const protect = async (req, res, next) => {
//   console.log("Protect middleware invoked");
//   let token;

//   if (
//     req.headers.authorization &&
//     req.headers.authorization.startsWith("Bearer")
//   ) {
//     try {
//       token = req.headers.authorization.split(" ")[1];

//       const decoded = jwt.verify(token, process.env.JWT_SECRET);

//       req.user = await User.findById(decoded.id).select("-password");

//       next();
//     } catch (error) {
//       return res.status(401).json({ message: "Not authorized, token failed" });
//     }
//   }

//   if (!token) {
//     return res.status(401).json({ message: "Not authorized, token required" });
//   }
// };


export const protect = (req, res, next) => {
  console.log("AUTH HEADER:", req.headers.authorization);

  const token = req.headers.authorization?.split(" ")[1];
  console.log("TOKEN:", token);

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    //console.log("USER:", decoded);
    next();
  } catch (err) {
    console.log("JWT ERROR:", err.message);
    res.status(401).json({ message: "Token invalid" });
  }
};


export const protect2 = (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(" ")[0];

    if(!token){
      return res.status(401).json({message: "Unauthorized, Token required"})
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded;

    next()
  } catch (error) {
    console.log(error);
    res.status(401).json({message: error.message})
  }
}