import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Protect routes (JWT authentication)
export const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      req.user = await User.findById(decoded.id).select("-password");

      if (!req.user) {
        return res.status(401).json({ message: "User not found" });
      }

      return next();
    } catch (error) {
      console.error("JWT Verification Error:", error.message);
      return res.status(401).json({ message: "Not authorized, token failed" });
    }
  }

  if (!token) {
    return res.status(401).json({ message: "Not authorized, no token" });
  }
};

// Role-based access (dynamic roles)
export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  };
};

// Specific role middlewares
export const admin = (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    return next();
  }
  return res.status(401).json({ message: "Not authorized as admin" });
};

export const farmer = (req, res, next) => {
  if (req.user && req.user.role === "farmer") {
    return next();
  }
  return res.status(401).json({ message: "Not authorized as farmer" });
};

export const collector = (req, res, next) => {
  if (req.user && req.user.role === "collector") {
    return next();
  }
  return res.status(401).json({ message: "Not authorized as collector" });
};

export const salesRep = (req, res, next) => {
  if (req.user && req.user.role === "salesrep") {
    return next();
  }
  return res.status(401).json({ message: "Not authorized as sales rep" });
};

export const inventory = (req, res, next) => {
  if (req.user && req.user.role === "inventory") {
    return next();
  }
  return res.status(401).json({ message: "Not authorized as inventory staff" });
};

export const delivery = (req, res, next) => {
  if (req.user && req.user.role === "delivery") {
    return next();
  }
  return res.status(401).json({ message: "Not authorized as delivery staff" });
};
