export type UserRole = "student" | "expert" | "admin";

export type RequestStatus =
  | "open"
  | "assigned"
  | "in_progress"
  | "delivered"
  | "revision"
  | "completed"
  | "cancelled";

export type DeliveryStatus = "submitted" | "accepted" | "revision_requested";

export type Profile = {
  id: string;
  full_name: string | null;
  email: string;
  role: UserRole;
};

export type PersonRef = Pick<Profile, "id" | "full_name" | "email">;

export type RequestRow = {
  id: string;
  student_id: string;
  title: string;
  subject: string;
  description: string;
  budget: number | null;
  deadline: string | null;
  status: RequestStatus;
  created_at: string;
  updated_at: string;
};

export type Assignment = {
  id: string;
  request_id: string;
  expert_id: string;
  status: "active" | "completed" | "cancelled";
  assigned_at: string;
};

export type Attachment = {
  id: string;
  request_id: string;
  uploaded_by: string;
  file_name: string;
  file_path: string;
  file_size: number | null;
  mime_type: string | null;
  created_at: string;
};

export type Delivery = {
  id: string;
  assignment_id: string;
  request_id: string;
  submitted_by: string;
  message: string | null;
  file_name: string | null;
  file_path: string | null;
  status: DeliveryStatus;
  feedback: string | null;
  created_at: string;
  reviewed_at: string | null;
};

export type ChatMessage = {
  id: string;
  request_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
};

/** PostgREST embeds can come back as an object or a one-item array. */
export function one<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}
