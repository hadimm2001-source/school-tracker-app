import {
  COUNSELOR_ADMIN_ACCOUNT,
  DEFAULT_TEACHERS,
  SCHOOL_ADMIN_ACCOUNT,
} from '../constants/tracking';

export const SEED_CLASSES = [];

export const SEED_TEACHERS = [
  ...DEFAULT_TEACHERS.map((t) => ({
    ...t,
    assignedClassIds: [],
  })),
  { ...SCHOOL_ADMIN_ACCOUNT, assignedClassIds: [] },
  { ...COUNSELOR_ADMIN_ACCOUNT, assignedClassIds: [] },
];

export const SEED_STUDENTS = [];

export const SEED_RECORDS = [];
