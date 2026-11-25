import { z } from "zod";

import { toAsciiDigits } from "@/features/auth/schemas";

export const departmentSchema = z.object({ id: z.number(), name: z.string(), description: z.string() });
export type Department = z.infer<typeof departmentSchema>;

const statusSchema = z.enum(["open", "answered", "customer_reply", "closed"]);

export const ticketListItemSchema = z.object({
  number: z.string(),
  subject: z.string(),
  department: z.string(),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  priority_label: z.string(),
  status: statusSchema,
  status_label: z.string(),
  last_activity_at: z.string(),
  created_at: z.string(),
  rating: z.number().nullable(),
});

export const attachmentSchema = z.object({ id: z.number(), original_name: z.string(), size: z.number(), url: z.string() });

export const ticketMessageSchema = z.object({
  id: z.number(),
  body: z.string(),
  is_staff: z.boolean(),
  is_internal: z.boolean(),
  created_at: z.string(),
  attachments: z.array(attachmentSchema),
});

export const ticketDetailSchema = ticketListItemSchema.extend({
  closed_at: z.string().nullable(),
  messages: z.array(ticketMessageSchema),
});

export const ticketSummarySchema = z.object({ open: z.number(), answered: z.number() });

export type TicketListItem = z.infer<typeof ticketListItemSchema>;
export type TicketDetail = z.infer<typeof ticketDetailSchema>;
export type TicketMessage = z.infer<typeof ticketMessageSchema>;

export const newTicketSchema = z.object({
  department: z.string().min(1, "دپارتمان را انتخاب کنید."),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  subject: z.string().trim().min(3, "موضوع را وارد کنید.").max(200),
  body: z.string().trim().min(5, "متن پیام را بنویسید.").max(5000),
  order_number: z.string().transform((v) => toAsciiDigits(v).trim().toUpperCase()).optional(),
});
export type NewTicketInput = z.input<typeof newTicketSchema>;
export type NewTicketValues = z.output<typeof newTicketSchema>;

export const replySchema = z.object({ body: z.string().trim().min(2, "متن پیام را بنویسید.").max(5000) });
export type ReplyValues = z.infer<typeof replySchema>;
