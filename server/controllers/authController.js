const OTP = require('../models/OTP.js');
const User = require('../models/User.js');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken')
const { sendOtpEmail } = require('../utils/email.js');

const generateToken = (id,role) => {
  return jwt.sign({id,role}, process.env.JWT_SECRET, {expiresIn: '7d'});
}

exports.registerUser = async (req,res) => {
  const {name, email, password} = req.body;

  let userExists = await User.findOne({email});
  if(userExists){
    return res.status(400).json({error: 'User already exists'});
  }

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  try {
    const user = await User.create({name, email, password:hashedPassword, role: 'user', isVerified: false});
    

    const otp = Math.floor(100000 + Math.random()*900000).toString();
    console.log(`OTP for ${email}: ${otp}`);
    await OTP.create({email, otp, action:'account_verification'})

    console.log("OTP recipient:", email);
    await sendOtpEmail(email, otp, 'account_verification');
    res.status(201).json({
      message: 'User registered successfully. Pleasse check your email for OTP to verify your account.',
      email: user.email
    })

  } catch (error) {
      res.status(400).json({error: error.message});
  }

}            


exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log("Login attempt:", email);

    let user = await User.findOne({ email });

    console.log("User found:", !!user);

    if (!user) {
      return res.status(400).json({
        error: "Invalid credential, Please Sign Up first"
      });
    }

    console.log("Account verified:", user.isVerified);

    const isMatch = await bcrypt.compare(password, user.password);

    console.log("Password matched:", isMatch);

    // Keep the remaining existing login logic unchanged.

    if(!user.isVerified && user.role === 'user'){
      const otp = Math.floor(100000 + Math.random()*900000).toString();
      await OTP.deleteMany({email, action:'account_verification'});
      await OTP.create({email, otp, action:'account_verification'});
      await sendOtpEmail(email, otp, 'account_verification');
      return res.status(400).json({
        error: 'Account not verified. A new OTP has been sent to your email.'
      })
    }

    res.json({
      message: 'Login successful',
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role)
    })
  }
  catch (error) {
    console.log("LOGIN API RESPONSE:", error.response?.data);
    console.log("LOGIN STATUS:", error.response?.status);
    throw error;
  }
}
  

exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const otpRecord = await OTP.findOne({
      email,
      otp,
      action: 'account_verification'
    });

    if (!otpRecord) {
      return res.status(400).json({
        error: 'Invalid or expired OTP'
      });
    }

    const user = await User.findOneAndUpdate(
      { email },
      { isVerified: true },
      { new: true }
    );

    if (!user) {
      return res.status(404).json({
        error: 'User not found'
      });
    }

    await OTP.deleteMany({
      email,
      action: 'account_verification'
    });

    res.json({
      message: 'Account verified successfully. You can now log in.',
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id, user.role)
    });

  } catch (error) {
    console.error("OTP verification error:", error);

    res.status(500).json({
      error: error.message || 'OTP verification failed'
    });
  }
};