import { z } from "zod";

export const beneficiarySchema = z.object({
  name: z.string().trim().min(1).max(80),
  nickname: z.string().trim().min(1).max(50),
  bank_name: z.enum(["SBI", "ICICI", "HDFC", "Axis", "HSBC", "Other Bank"]),
  account_number: z.string().regex(/^\d{4,18}$/),
});
