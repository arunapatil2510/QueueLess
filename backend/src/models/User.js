import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const USER_ROLES = ['patient', 'receptionist', 'doctor', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [80, 'Name cannot exceed 80 characters'],
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      // Convert blank strings or null to undefined so MongoDB's sparse index skips walk-ins without email
      set: (value) =>
        typeof value === 'string' && value.trim()
          ? value.trim().toLowerCase()
          : undefined,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^\d{10,15}$/, 'Phone number must be 10 to 15 digits'],
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
      required: [
        function () {
          return !this.isWalkIn;
        },
        'Password is required for registered users',
      ],
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Role must be patient, receptionist, doctor, or admin',
      },
      default: 'patient',
      required: true,
    },
    isWalkIn: {
      type: Boolean,
      default: false,
    },
    department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null,
    },
    specialization: {
      type: String,
      trim: true,
      maxlength: [100, 'Specialization cannot exceed 100 characters'],
      default: '',
    },
    qualification: {
      type: String,
      trim: true,
      maxlength: [120, 'Qualification cannot exceed 120 characters'],
      default: '',
    },
    experienceYears: {
      type: Number,
      min: [0, 'Experience years cannot be negative'],
      max: [80, 'Experience years cannot exceed 80'],
      default: 0,
    },
    profileImage: {
      type: String,
      trim: true,
      default: '',
    },
    bio: {
      type: String,
      trim: true,
      maxlength: [300, 'Bio cannot exceed 300 characters'],
      default: '',
    },
    availability: {
      type: String,
      trim: true,
      maxlength: [120, 'Availability cannot exceed 120 characters'],
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ phone: 1 });
userSchema.index({ role: 1, department: 1 });

userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) {
    return;
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password || !candidatePassword) {
    return false;
  }

  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;
