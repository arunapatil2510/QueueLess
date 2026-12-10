import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Department name is required'],
      unique: true,
      trim: true,
      minlength: [2, 'Department name must be at least 2 characters'],
      maxlength: [80, 'Department name cannot exceed 80 characters'],
    },
    code: {
      type: String,
      required: [true, 'Department code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Department code must be at least 2 characters'],
      maxlength: [5, 'Department code cannot exceed 5 characters'],
      match: [
        /^[A-Z0-9]{2,5}$/,
        'Department code must be 2 to 5 uppercase letters or digits',
      ],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [300, 'Description cannot exceed 300 characters'],
      default: '',
    },
    avgConsultationMinutes: {
      type: Number,
      required: [true, 'Average consultation minutes is required'],
      default: 10,
      min: [1, 'Average consultation minutes must be at least 1'],
      max: [120, 'Average consultation minutes cannot exceed 120'],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isQueuePaused: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

departmentSchema.index({ isActive: 1 });

const Department = mongoose.model('Department', departmentSchema);

export default Department;
