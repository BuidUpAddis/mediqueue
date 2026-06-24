import type { ServiceCategory } from "@/generated/prisma/enums";

export const KIGALI_DISTRICTS = [
  "Gasabo",
  "Kicukiro",
  "Nyarugenge",
  "Bugesera",
  "Rwamagana",
] as const;

export const SERVICE_CATEGORIES: {
  value: ServiceCategory;
  label: string;
  icon: string;
}[] = [
  { value: "PHYSICIAN", label: "Physician", icon: "stethoscope" },
  { value: "LAB", label: "Laboratory", icon: "flask" },
  { value: "IMAGING", label: "Imaging & Diagnostics", icon: "scan" },
  { value: "FERTILITY", label: "Fertility", icon: "heart" },
  { value: "DIALYSIS", label: "Dialysis", icon: "droplet" },
  { value: "APPOINTMENT", label: "Appointments", icon: "calendar" },
];

export const FACILITY_TYPE_LABELS = {
  CLINIC: "Clinic",
  HOSPITAL: "Hospital",
  SPECIALIST_CENTER: "Specialist Center",
} as const;

export const STATUS_COLORS = {
  OPEN: { bg: "bg-blue-50", text: "text-blue-800", dot: "bg-blue-500" },
  LIMITED: { bg: "bg-amber-50", text: "text-amber-800", dot: "bg-amber-500" },
  CLOSED: { bg: "bg-red-50", text: "text-red-800", dot: "bg-red-500" },
} as const;

export const DEFAULT_LAB_TESTS = [
  "CBC",
  "Malaria RDT",
  "Blood Sugar",
  "HIV Test",
  "Urinalysis",
  "Liver Function",
  "Kidney Function",
  "Pregnancy Test",
] as const;
