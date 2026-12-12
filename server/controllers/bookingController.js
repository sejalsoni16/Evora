
const Booking = require('../models/Bookings.js');
const OTP = require('../models/OTP.js');
const Event = require('../models/Event.js');
const {sendOtpEmail, sendBookingEmail} = require('../utils/email.js');

const generateOtp = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

exports.sendBookingOTP = async (req, res) => {
  console.log("Authenticated user:", req.user);
  console.log("User email:", req.user?.email);

  const opt = generateOtp();
  await OTP.findOneAndDelete({email: req.user.email, action: 'event_booking'});
  await OTP.create({
    email: req.user.email, 
    otp:opt, 
    action: 'event_booking'
  });
  await sendOtpEmail(req.user.email, opt, 'event_booking');
  res.json({message: 'OTP sent to email'});
}

exports.bookEvent = async (req, res) => {
  const {eventId, otp} = req.body;

  const otpRecord = await OTP.findOne({
     email: req.user.email, otp, action: 'event_booking'});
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
  if (event.availableSeats <= 0) {
    return res.status(400).json({ error: 'No seats available' });
  }

  event.availableSeats -= 1;
  await event.save();

  booking.status = 'confirmed';

  if(paymentStatus){
    booking.paymentStatus = paymentStatus;
  }
  await booking.save();
  
  await sendBookingEmail(req.user.email, req.user.name, event.title);

  res.json({message: 'Booking Confirmed'});

}


exports.getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      userId: req.user._id
    }).populate('eventId');

    res.json(bookings);
  } catch (error) {
    console.error("Fetch bookings error:", error);
    res.status(500).json({ error: error.message });
  }
};

exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: 'Booking not found' });
    }

    // Only booking owner or admin can cancel
    if (
      req.user.role !== 'admin' &&
      booking.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ error: 'Booking is already cancelled' });
    }

    // Restore seat only if booking was confirmed
    if (booking.status === 'confirmed') {
      const event = await Event.findById(booking.eventId);

      if (event) {
        event.availableSeats += 1;
        await event.save();
      }
    }

    booking.status = 'cancelled';
    await booking.save();

    res.status(200).json({
      message: 'Booking cancelled successfully',
      booking
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: error.message });
  }
};


exports.getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate('eventId')
      .populate('userId', 'name email');

    res.json(bookings);
  } catch (error) {
    console.error("Fetch all bookings error:", error);
    res.status(500).json({ error: error.message });
  }
};