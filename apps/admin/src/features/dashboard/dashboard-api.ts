import type { BatchMode } from "@/features/batches/types";
import { api } from "@/lib/api";

export interface PendingItem {
  id: string;
  studentName: string;
  studentCode: string;
  batchName: string;
  courseTitle: string;
  netPaise: number;
  enrolledAt: string;
}

export interface UpcomingBatch {
  id: string;
  name: string;
  courseTitle: string;
  mode: BatchMode;
  startDate: string;
  capacity: number | null;
  enrolledCount: number;
}

export interface DashboardData {
  people: { students: number; teachers: number; suspended: number };
  courses: { published: number; draft: number; archived: number };
  batches: { upcoming: number; ongoing: number; openForEnrollment: number };
  enrollments: { pending: number; active: number; completed: number; cancelled: number };
  seats: { capacity: number; taken: number };
  pendingAmountPaise: number;
  pendingQueue: PendingItem[];
  upcomingBatches: UpcomingBatch[];
}

export function fetchDashboard(): Promise<DashboardData> {
  return api.get<DashboardData>("/admin/dashboard");
}
