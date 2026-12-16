export type CourseLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
export type DurationUnit = "DAYS" | "WEEKS" | "MONTHS";

export interface CourseSummary {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  durationValue: number;
  durationUnit: DurationUnit;
  feePaise: number;
  currency: string;
  isFeatured: boolean;
  category: { id: string; name: string };
  openBatchCount: number;
}

export interface CourseListResponse {
  items: CourseSummary[];
  page: number;
  pageSize: number;
  total: number;
}

export interface StudentCategory {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  courseCount: number;
}

export type DeliveryMode = "ONLINE" | "OFFLINE" | "HYBRID";
export type MyEnrollmentStatus = "PENDING" | "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface BatchOption {
  id: string;
  code: string;
  name: string;
  mode: DeliveryMode;
  startDate: string;
  endDate: string | null;
  capacity: number | null;
  feePaise: number;
  status: string;
  enrollmentOpen: boolean;
  scheduleNotes: string | null;
  center: { id: string; name: string } | null;
  seatsLeft: number | null;
  myEnrollmentStatus: MyEnrollmentStatus | null;
}

export interface CourseDetail {
  id: string;
  title: string;
  slug: string;
  shortDescription: string | null;
  description: string | null;
  thumbnailUrl: string | null;
  level: CourseLevel;
  language: string;
  durationValue: number;
  durationUnit: DurationUnit;
  feePaise: number;
  currency: string;
  category: { id: string; name: string };
  batches: BatchOption[];
}
