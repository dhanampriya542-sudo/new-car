const db = require('../config/database'); 
const jwt = require('jsonwebtoken');

// Set a secret key in your .env or fallback string
const JWT_SECRET = process.env.JWT_SECRET || "your_super_secret_jwt_key_12345";

// Helper function to sign tokens
const generateToken = (payload) => {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '30d' });
};

// ==========================================
// 1. CHECK IF USER EXISTS
// ==========================================
const checkUser = (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: "Phone number is required" });
  }

  const sql = "SELECT * FROM users_login WHERE phone = ?";
  db.query(sql, [phone], (err, result) => {
    if (err) {
      console.error("Error in checkUser:", err);
      return res.status(500).json({ success: false, error: "Database Error" });
    }
    res.json({ exists: result.length > 0 });
  });
};

// ==========================================
// 2. REGISTER NEW USER (UPDATED WITH TOKEN)
// ==========================================
const registerUser = (req, res) => {
  const { phone, name, email } = req.body;
  if (!phone || !name || !email) {
    return res.status(400).json({ success: false, message: "Missing fields" });
  }

  const sql = "INSERT INTO users_login (phone, name, email) VALUES (?, ?, ?)";
  db.query(sql, [phone, name, email], (err, result) => {
    if (err) {
      console.error("Error in registerUser:", err);
      return res.status(500).json({ success: false, error: err.code });
    }

    const userId = result.insertId;

    // Create JWT Token
    const token = generateToken({ id: userId, phone, email });

    res.json({
      success: true,
      message: "Registration successful",
      userId: userId,
      token: token, // Sent back to React Native
      user: { id: userId, phone, name, email },
    });
  });
};

// ==========================================
// 3. LOGIN SUCCESS (UPDATED WITH TOKEN)
// ==========================================
const loginSuccess = (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ success: false, message: "Phone number is required" });
  }

  const sql = "SELECT id, name, email FROM users_login WHERE phone = ?";
  
  db.query(sql, [phone], (err, result) => {
    if (err) {
      console.error("Error in loginSuccess:", err);
      return res.status(500).json({ success: false, error: "Database error during login" });
    }

    if (result.length === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const user = result[0];

    // Create JWT Token
    const token = generateToken({ id: user.id, phone: phone, email: user.email });

    res.json({ 
      success: true, 
      message: "Welcome back!", 
      userId: user.id,
      token: token, // Sent back to React Native
      user: user
    });
  });
};

// ==========================================
// 4. GET LOGGED IN USER PROFILE
// ==========================================
// ==========================================
// 4. GET LOGGED IN USER PROFILE (BY ID)
// ==========================================
// ==========================================
// 4. GET LOGGED IN USER PROFILE (SAFE VERSION)
// ==========================================
const getLoggedInUserProfile = (req, res) => {
  const userId = req.body.userId || req.body.id || req.body.user_id;

  if (!userId) {
    return res.status(400).json({ success: false, message: "User ID is required" });
  }

  // Use SELECT * to prevent schema/column-name errors
  const sql = "SELECT * FROM users_login WHERE id = ?";

  db.query(sql, [userId], (err, result) => {
    if (err) {
      console.error("SQL Error in getLoggedInUserProfile:", err.message);
      return res.status(500).json({ success: false, error: err.message });
    }

    if (result.length === 0) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const row = result[0];

    // Normalize avatar and strip password/sensitive columns if present
    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      avatarUrl: row.avatar_Url || row.avatar_url || row.avatar || row.profile_image || "",
      is_premium: row.is_premium || 0,
    };

    return res.json({ success: true, user });
  });
};
// ==========================================
// 5. UPDATE PROFILE IMAGE
// ==========================================
const updateProfileImage = (req, res) => {
  const { phone, avatarUrl } = req.body;

  if (!phone || !avatarUrl) {
    return res.status(400).json({ 
      success: false, 
      message: "Phone number and image string are required." 
    });
  }

  const sql = "UPDATE users_login SET avatar_Url = ? WHERE phone = ?";

  db.query(sql, [avatarUrl, phone], (err, result) => {
    if (err) {
      console.error("Database Error in updateProfileImage:", err);
      return res.status(500).json({ success: false, error: "Failed to update profile image." });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ 
        success: false, 
        message: "No user found with this phone number." 
      });
    }

    return res.json({ 
      success: true, 
      message: "Profile image saved successfully! Proceed to car sell page." 
    });
  });
};

// ==========================================
// 6. UPGRADE TO PREMIUM PLAN
// ==========================================
const upgradeToPremium = (req, res) => {
  const { user_id } = req.body;

  if (!user_id) {
    return res.status(400).json({ success: false, message: "User ID parameter missing." });
  }

  const sql = "UPDATE users_login SET is_premium = 1 WHERE id = ?";

  db.query(sql, [user_id], (err, result) => {
    if (err) {
      console.error("Database upgrade error in upgradeToPremium:", err);
      return res.status(500).json({ success: false, error: "Database transaction execution fault." });
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: "User profile record not found." });
    }

    return res.json({ 
      success: true, 
      message: "Account status upgraded to premium tier successfully! 🎉" 
    });
  });
};

module.exports = {
  checkUser,
  registerUser,
  loginSuccess,
  getLoggedInUserProfile,
  updateProfileImage,
  upgradeToPremium,
};