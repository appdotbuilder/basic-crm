import { serial, text, pgTable, timestamp, numeric, integer, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Deal stage enum for database
export const dealStageEnum = pgEnum('deal_stage', ['Prospecting', 'Qualification', 'Proposal', 'Won', 'Lost']);

// Companies table
export const companiesTable = pgTable('companies', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  industry: text('industry'), // Nullable by default
  description: text('description'), // Nullable by default
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Contacts table
export const contactsTable = pgTable('contacts', {
  id: serial('id').primaryKey(),
  first_name: text('first_name').notNull(),
  last_name: text('last_name').notNull(),
  email: text('email'), // Nullable by default
  phone: text('phone'), // Nullable by default
  company_id: integer('company_id').notNull().references(() => companiesTable.id, { onDelete: 'cascade' }),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Deals table
export const dealsTable = pgTable('deals', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  amount: numeric('amount', { precision: 12, scale: 2 }).notNull(), // Use numeric for monetary values
  stage: dealStageEnum('stage').notNull(),
  company_id: integer('company_id').notNull().references(() => companiesTable.id, { onDelete: 'cascade' }),
  contact_id: integer('contact_id').notNull().references(() => contactsTable.id, { onDelete: 'cascade' }),
  created_at: timestamp('created_at').defaultNow().notNull(),
  updated_at: timestamp('updated_at').defaultNow().notNull()
});

// Define relations
export const companiesRelations = relations(companiesTable, ({ many }) => ({
  contacts: many(contactsTable),
  deals: many(dealsTable)
}));

export const contactsRelations = relations(contactsTable, ({ one, many }) => ({
  company: one(companiesTable, {
    fields: [contactsTable.company_id],
    references: [companiesTable.id]
  }),
  deals: many(dealsTable)
}));

export const dealsRelations = relations(dealsTable, ({ one }) => ({
  company: one(companiesTable, {
    fields: [dealsTable.company_id],
    references: [companiesTable.id]
  }),
  contact: one(contactsTable, {
    fields: [dealsTable.contact_id],
    references: [contactsTable.id]
  })
}));

// TypeScript types for the table schemas
export type Company = typeof companiesTable.$inferSelect;
export type NewCompany = typeof companiesTable.$inferInsert;

export type Contact = typeof contactsTable.$inferSelect;
export type NewContact = typeof contactsTable.$inferInsert;

export type Deal = typeof dealsTable.$inferSelect;
export type NewDeal = typeof dealsTable.$inferInsert;

// Export all tables and relations for proper query building
export const tables = {
  companies: companiesTable,
  contacts: contactsTable,
  deals: dealsTable
};

export const tableRelations = {
  companiesRelations,
  contactsRelations,
  dealsRelations
};