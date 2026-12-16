import mongoose from "mongoose";
import HeroContact from "../models/heroconmodel.js";

// Get Contact Hero Data
export const getHeroContactData = async (req, res) => {
  try {
    let contactData = await HeroContact.findOne();
    if (!contactData) {
      contactData = await HeroContact.create({
        contactPageName: "CONTACT US",
        contactCoverImage: "./assets/Contact/ContactUsCoverImage.jpg",
      });
    }
    res.status(200).json({ success: true, data: contactData });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Create or Update Contact Hero Data (Admin Panel)
export const updateHeroContactData = async (req, res) => {
  try {
    const { contactPageName } = req.body;
    const { id } = req.params;
    const updateData = {};

    if (contactPageName !== undefined && String(contactPageName).trim() !== "") {
      updateData.contactPageName = String(contactPageName).trim();
    }

    if (req.file) {
      updateData.contactCoverImage = req.file.filename;
    }

    let contactData = null;

    if (id) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
          success: false,
          message: "Invalid contact hero ID.",
        });
      }
      contactData = await HeroContact.findByIdAndUpdate(
        id,
        { $set: updateData },
        { new: true, runValidators: true }
      );
      if (!contactData) {
        return res.status(404).json({
          success: false,
          message: "Contact hero record not found.",
        });
      }
    } else {
      contactData = await HeroContact.findOne();
      if (contactData) {
        contactData = await HeroContact.findByIdAndUpdate(
          contactData._id,
          { $set: updateData },
          { new: true, runValidators: true }
        );
      } else {
        contactData = await HeroContact.create(updateData);
      }
    }

    res.status(200).json({
      success: true,
      message: "Updated successfully",
      data: contactData,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete Contact Hero Data
export const deleteHeroContactData = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid contact hero ID.",
      });
    }

    const deleted = await HeroContact.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Contact hero record not found.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};