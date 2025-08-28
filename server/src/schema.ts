import { z } from 'zod';

// Deal stages enum
export const dealStageEnum = z.enum(['Prospecting', 'Qualification', 'Proposal', 'Won', 'Lost']);
export type DealStage = z.infer<typeof dealStageEnum>;

// Company schemas
export const companySchema = z.object({
  id: z.number(),
  name: z.string(),
  industry: z.string().nullable(),
  description: z.string().nullable(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Company = z.infer<typeof companySchema>;

export const createCompanyInputSchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  industry: z.string().nullable(),
  description: z.string().nullable()
});

export type CreateCompanyInput = z.infer<typeof createCompanyInputSchema>;

export const updateCompanyInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1, 'Company name is required').optional(),
  industry: z.string().nullable().optional(),
  description: z.string().nullable().optional()
});

export type UpdateCompanyInput = z.infer<typeof updateCompanyInputSchema>;

// Contact schemas
export const contactSchema = z.object({
  id: z.number(),
  first_name: z.string(),
  last_name: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  company_id: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Contact = z.infer<typeof contactSchema>;

export const createContactInputSchema = z.object({
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  email: z.string().email().nullable(),
  phone: z.string().nullable(),
  company_id: z.number()
});

export type CreateContactInput = z.infer<typeof createContactInputSchema>;

export const updateContactInputSchema = z.object({
  id: z.number(),
  first_name: z.string().min(1, 'First name is required').optional(),
  last_name: z.string().min(1, 'Last name is required').optional(),
  email: z.string().email().nullable().optional(),
  phone: z.string().nullable().optional(),
  company_id: z.number().optional()
});

export type UpdateContactInput = z.infer<typeof updateContactInputSchema>;

// Deal schemas
export const dealSchema = z.object({
  id: z.number(),
  name: z.string(),
  amount: z.number(),
  stage: dealStageEnum,
  company_id: z.number(),
  contact_id: z.number(),
  created_at: z.coerce.date(),
  updated_at: z.coerce.date()
});

export type Deal = z.infer<typeof dealSchema>;

export const createDealInputSchema = z.object({
  name: z.string().min(1, 'Deal name is required'),
  amount: z.number().min(0, 'Amount must be positive'),
  stage: dealStageEnum,
  company_id: z.number(),
  contact_id: z.number()
});

export type CreateDealInput = z.infer<typeof createDealInputSchema>;

export const updateDealInputSchema = z.object({
  id: z.number(),
  name: z.string().min(1, 'Deal name is required').optional(),
  amount: z.number().min(0, 'Amount must be positive').optional(),
  stage: dealStageEnum.optional(),
  company_id: z.number().optional(),
  contact_id: z.number().optional()
});

export type UpdateDealInput = z.infer<typeof updateDealInputSchema>;

// Common schemas
export const deleteInputSchema = z.object({
  id: z.number()
});

export type DeleteInput = z.infer<typeof deleteInputSchema>;

export const getByIdInputSchema = z.object({
  id: z.number()
});

export type GetByIdInput = z.infer<typeof getByIdInputSchema>;