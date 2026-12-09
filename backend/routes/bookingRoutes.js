
import express from "express";
import Booking from "../models/Booking.js";
import Resource from "../models/Resource.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Check availability
router.get("/availability", protect, async (req, res) => {
  try {
    const { resourceId, date } = req.query;

    if (!resourceId || !date) {
      return res.status(400).json({
        message: "Resource and date are required"
      });
    }

    const bookings = await Booking.find({
      resourceId,
      date,
      status: { $in: ["Pending", "Approved"] }
    }).select("startTime endTime status");

    res.json({ bookings });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create booking
router.post("/", protect, async (req, res) => {
  try {
    const {
      resourceId,
      date,
      startTime,
      endTime,
      purpose
    } = req.body;

    if (!resourceId || !date || !startTime || !endTime || !purpose) {
      return res.status(400).json({
        message: "All booking fields are required"
      });
    }

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(endTime) ||
      startTime >= endTime
    ) {
      return res.status(400).json({
        message: "Invalid date or booking time"
      });
    }

    const resource = await Resource.findOne({
      _id: resourceId,
      isActive: true
    });

    if (!resource) {
      return res.status(404).json({
        message: "Resource not found"
      });
    }

    const conflict = await Booking.findOne({
      resourceId,
      date,
      status: { $in: ["Pending", "Approved"] },
      startTime: { $lt: endTime },
      endTime: { $gt: startTime }
    });

    if (conflict) {
      return res.status(409).json({
        message: "This resource is already booked for the selected time"
      });
    }

    const booking = await Booking.create({
      userId: req.user._id,
      resourceId,
      date,
      startTime,
      endTime,
      purpose
    });

    res.status(201).json({
      message: "Booking request submitted",
      booking
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get bookings
router.get("/", protect, async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { userId: req.user._id };

    const bookings = await Booking.find(filter)
      .populate("userId", "name email")
      .populate("resourceId", "name category location")
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Approve or reject booking
router.patch("/:id/status", protect, adminOnly, async (req, res) => {
  try {
    const { status } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid status"
      });
    }

    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if (booking.status !== "Pending") {
      return res.status(400).json({
        message: "Only pending bookings can be reviewed"
      });
    }

    if (status === "Approved") {
      const conflict = await Booking.findOne({
        _id: { $ne: booking._id },
        resourceId: booking.resourceId,
        date: booking.date,
        status: "Approved",
        startTime: { $lt: booking.endTime },
        endTime: { $gt: booking.startTime }
      });

      if (conflict) {
        return res.status(409).json({
          message: "Another booking has already been approved for this slot"
        });
      }
    }

    booking.status = status;
    await booking.save();

    res.json({
      message: `Booking ${status.toLowerCase()} successfully`,
      booking
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Cancel booking
router.patch("/:id/cancel", protect, async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if (!["Pending", "Approved"].includes(booking.status)) {
      return res.status(400).json({
        message: "This booking cannot be cancelled"
      });
    }

    booking.status = "Cancelled";
    await booking.save();

    res.json({
      message: "Booking cancelled successfully",
      booking
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

export default router;
