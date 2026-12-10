
const Booking = require('../models/bookings.js');
const OTP = require('../models/OTP.js');
const Event = require('../models/Event.js');
const {sendOTPEmail, sendBookingEmail} = require('../utils/email.js');

const generateOtp = async (req,res) => {
  return MATH.floor(100000 + MATH.random() * 900000).toString();
}

exports.sendBookingOTP = async (req, res) => {
  const opt = generateOtp();
  await OTP.findOneAndDelete({email: req.user.email, action: 'event_booking'});
  await OTP.create({email: req.user.email, otp:opt, action: 'event_booking'});
  await sendOTPEmail(req.user.email, opt, 'event_booking');
  res.json({message: 'OTP sent to email'});
}

exports.bookEvent = async (req, res) => {
  const {eventId, otp} = req.body;

  const otpRecord = OTP.findOne({email: req.user.email, otp, action: 'event_booking'});
  if(!otpRecord){
    return res.status(400).json({error: 'Invalid or expired OTP'});
  }

  const event = await Event.findById(eventId);
  if(!event){
    return res.status(404).json({error: 'Event not found'});
  }
  if(event.totalSeats <= 0){
     return res.status(400).json({error: 'No seats Available'});
  }

  const booking = await Booking.create({
    userId: req.user._id,
    eventId,
    status: 'pending',
    paymentStatus: 'non_paid',
    amount: event.ticketPrice
  })

  await OTP.deleteMany({email: req.user.email, action: 'event_booking'});
  res.status(201).json({message: 'Booking created. Please check your email for booking.'})
}


exports.confirmBooking = async (req, res) => {
  const paymentStatus = req.body.paymentStatus;
  if(!['paid', 'non_paid'].includes(paymentStatus)){
    return res.status(400).json({error: 'Invalid payment status'});
  }
  const booking = await Booking.findById(req.params.id).populate('eventId');
  if(!booking){
    return res.status(404).json({error: 'Booking not found'});
  }
  if(booking.status === 'confirmed'){
    return res.status(400).json({error: 'Booking is already confirmed'});
  }

  const event = await Event.findById(booking.eventId._id);
  if(event.totalSeats <= 0){
    return res.status(400).json({error: 'No seats available'});
  }

  booking.status = 'confirmed';

  if(paymentStatus){
    booking.paymentStatus = paymentStatus;
  }
  await booking.save();
  event.totalSeats -= 1;
  await event.save();
  await sendBookingEmail(req.user.email, event.title, booking._id);

  res.json({message: 'Booking Confirmed'});

}


exports.getMyBookings= async (req, res) => {
  const bookings = Booking.find({userId: req.user._id}).populate('eventId');
  res.json(bookings);
}

exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if(!booking){
    return res.status(404).json({error: 'Booking not found'});
  }
  if(booking.userId.toString() !== req.user._id.toString()){
    return res.status(403).json({error: 'Unathorized'});
  }

  if(booking.status === 'confirmed'){
    const event = await Event.findById(booking.eventId._id);
    event.totalSeats += 1;
    await event.save();
  }

  booking.status = 'cancelled';;
  await booking.save();

  
  res.json({message: "Booking cancelled"})
}