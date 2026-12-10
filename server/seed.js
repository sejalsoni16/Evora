const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

const Event = require('./models/Event.js');
const User = require('./models/User.js');

dotenv.config();

const seedEvents = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URL);
    console.log('MongoDB Connected');

    // Find or create admin
    let admin = await User.findOne({ role: 'admin' });

    if (!admin) {
      if (!process.env.SEED_ADMIN_EMAIL || !process.env.SEED_ADMIN_PASSWORD) {
        throw new Error('Add SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to .env');
      }

      const hashedPassword = await bcrypt.hash(
        process.env.SEED_ADMIN_PASSWORD,
        10
      );

      admin = await User.create({
        name: 'Evora Admin',
        email: process.env.SEED_ADMIN_EMAIL,
        password: hashedPassword,
        role: 'admin',
        isVerified: true
      });

      console.log('Admin created successfully');
    }

    // Sample Events
    const events = [
      {
        title: 'Arijit Singh Live Concert',
        description: 'Experience a magical evening with beautiful live music.',
        date: new Date('2027-01-20T18:00:00'),
        location: 'Indore, Madhya Pradesh',
        category: 'Concert',
        totalSeats: 500,
        availableSeats: 500,
        ticketPrice: 999,
        imageUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a',
        createdBy: admin._id
      },
      {
        title: 'Neon Night Party',
        description: 'Enjoy an unforgettable night with music, lights and dancing.',
        date: new Date('2027-01-25T20:00:00'),
        location: 'Bhopal, Madhya Pradesh',
        category: 'Party',
        totalSeats: 200,
        availableSeats: 200,
        ticketPrice: 599,
        imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3',
        createdBy: admin._id
      },
      {
        title: 'Tech Fest 2027',
        description: 'A technical festival featuring coding competitions and innovation.',
        date: new Date('2027-02-05T09:00:00'),
        location: 'IET DAVV, Indore',
        category: 'College Fest',
        totalSeats: 1000,
        availableSeats: 1000,
        ticketPrice: 199,
        imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87',
        createdBy: admin._id
      },
      {
        title: 'Comedy Night',
        description: 'Spend your evening laughing with talented stand-up comedians.',
        date: new Date('2027-02-10T19:00:00'),
        location: 'Indore, Madhya Pradesh',
        category: 'Comedy',
        totalSeats: 150,
        availableSeats: 150,
        ticketPrice: 399,
        imageUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca',
        createdBy: admin._id
      },
      {
        title: 'Photography Workshop',
        description: 'Learn photography techniques from experienced professionals.',
        date: new Date('2027-02-15T10:00:00'),
        location: 'Bhopal, Madhya Pradesh',
        category: 'Workshop',
        totalSeats: 50,
        availableSeats: 50,
        ticketPrice: 299,
        imageUrl: 'https://images.unsplash.com/photo-1452587925148-ce544e77e70d',
        createdBy: admin._id
      },
      {
        title: 'EDM Music Festival',
        description: 'An energetic music festival featuring amazing DJs and performances.',
        date: new Date('2027-02-20T17:00:00'),
        location: 'Pune, Maharashtra',
        category: 'Concert',
        totalSeats: 800,
        availableSeats: 800,
        ticketPrice: 1299,
        imageUrl: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea',
        createdBy: admin._id
      },
      {
        title: 'Startup Networking Meetup',
        description: 'Meet entrepreneurs, developers and startup enthusiasts.',
        date: new Date('2027-02-25T11:00:00'),
        location: 'Indore, Madhya Pradesh',
        category: 'Workshop',
        totalSeats: 100,
        availableSeats: 100,
        ticketPrice: 149,
        imageUrl: 'https://images.unsplash.com/photo-1511795409834-ef04bbd61622',
        createdBy: admin._id
      },
      {
        title: 'Bollywood Theme Night',
        description: 'Enjoy Bollywood music, dance and entertainment with friends.',
        date: new Date('2027-03-05T19:00:00'),
        location: 'Mumbai, Maharashtra',
        category: 'Party',
        totalSeats: 300,
        availableSeats: 300,
        ticketPrice: 499,
        imageUrl: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30',
        createdBy: admin._id
      }
    ];

    // Insert events without duplicating existing titles
    let insertedCount = 0;

    for (const event of events) {
      const exists = await Event.findOne({ title: event.title });

      if (!exists) {
        await Event.create(event);
        insertedCount++;
      }
    }

    console.log(`${insertedCount} new events added successfully!`);

    await mongoose.connection.close();
    console.log('Database connection closed');

  } catch (error) {
    console.error('Seeding Error:', error);
    await mongoose.connection.close();
    process.exitCode = 1;
  }
};

seedEvents();