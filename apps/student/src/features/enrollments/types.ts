import type { CourseLevel, DeliveryMode, MyEnrollmentStatus } from "@/features/courses/types";

export interface MyEnrollment {
  id: string;
  status: MyEnrollmentStatus;
  feeAmountPaise: number;
  discountPaise: number;
  enrolledAt: string;
  batch: {
    id: string;
    code: string;
    name: string;
    mode: DeliveryMode;
    startDate: string;
    endDate: string | null;
    status: string;
    center: { id: string; name: string } | null;
    course: { id: string; title: string; thumbnailUrl: string | null; level: CourseLevel };
  };
}
