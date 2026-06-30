export type Role = 'owner' | 'manager' | 'receptionist' | 'accountant' | 'trainer';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  permissions: string[];
}

export interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  meta?: Record<string, unknown>;
  error?: { code: string; message: string; details?: unknown };
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number; [k: string]: unknown };
}

export interface Member {
  id: string;
  member_code: string;
  full_name: string;
  father_name: string | null;
  phone: string;
  emergency_contact: string | null;
  gender: string | null;
  date_of_birth: string | null;
  joining_date: string;
  height_cm: string | null;
  weight_kg: string | null;
  goal: string | null;
  medical_notes: string | null;
  status: string;
  notes: string | null;
  trainer_id: string | null;
  trainer_name?: string | null;
  membership_id?: string | null;
  plan_name?: string | null;
  membership_start?: string | null;
  membership_end?: string | null;
  membership_state?: 'active' | 'grace' | 'expired' | 'none';
}

export interface Plan {
  id: string;
  name: string;
  description: string | null;
  duration_days: number;
  price: string;
  registration_fee: string;
  grace_period_days: number;
  is_active: boolean;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  member_id: string;
  total_amount: string;
  amount_paid: string;
  balance: string;
  status: string;
  due_date: string;
}

export interface DashboardSummary {
  activeMembers: number;
  expiredMembers: number;
  totalMembers: number;
  newMembersThisMonth: number;
  revenueToday: number;
  revenueThisMonth: number;
  expensesThisMonth: number;
  profitThisMonth: number;
  attendanceToday: number;
  outstandingDues: number;
  dueThisWeek: number;
}
