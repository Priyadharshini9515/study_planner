const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters.'],
      maxlength: [80, 'Name cannot exceed 80 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    passwordHash: {
      type: String,
      required: true,
    },
    course: {
      type: String,
      trim: true,
      default: '',
      maxlength: 100,
    },
    semester: {
      type: String,
      trim: true,
      default: '',
      maxlength: 40,
    },
    dailyGoalMinutes: {
      type: Number,
      default: 120,
      min: [15, 'Daily study goal must be at least 15 minutes.'],
      max: [720, 'Daily study goal cannot exceed 720 minutes.'],
    },
  },
  { timestamps: true }
);

userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id,
    name: this.name,
    email: this.email,
    course: this.course,
    semester: this.semester,
    dailyGoalMinutes: this.dailyGoalMinutes,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('User', userSchema);
