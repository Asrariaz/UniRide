const jwt = require("jsonwebtoken");
const Account = require("../models/Account");

function tokenFromHeader(header) {
  if (typeof header !== "string" || !header.startsWith("Bearer ")) return null;
  return header.slice(7);
}

async function authenticate(req, res, next) {
  const token = tokenFromHeader(req.headers.authorization);
  if (!token) return res.status(401).json({ error: "Authentication required." });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const account = await Account.findById(payload.sub);
    if (!account || !account.active) return res.status(401).json({ error: "Account is unavailable." });
    req.account = account;
    return next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ error: "Authentication token is invalid or expired." });
    }
    return next(error);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.account || !roles.includes(req.account.role)) {
      return res.status(403).json({ error: "You do not have permission to perform this action." });
    }
    return next();
  };
}

module.exports = { authenticate, requireRole };
