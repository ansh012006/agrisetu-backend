import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  try {
    let token;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Not authorized — no token provided." });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // Accept both claim names: tokens minted by the current code use `id`,
    // tokens minted before the rebuild use `userId`. Without this, deploying
    // the rebuild logs out every already-signed-in user.
    const user = await User.findById(decoded.id ?? decoded.userId);

    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: "Not authorized — user not found or inactive." });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Not authorized — invalid or expired token." });
  }
};

export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "You do not have permission to perform this action." });
    }
    next();
  };
};
