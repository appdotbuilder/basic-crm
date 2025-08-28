import { db } from '../db';
import { dealsTable, companiesTable, contactsTable } from '../db/schema';
import { type CreateDealInput, type Deal } from '../schema';
import { eq } from 'drizzle-orm';

export const createDeal = async (input: CreateDealInput): Promise<Deal> => {
  try {
    // Validate that company exists
    const companies = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, input.company_id))
      .execute();

    if (companies.length === 0) {
      throw new Error(`Company with id ${input.company_id} not found`);
    }

    // Validate that contact exists and belongs to the specified company
    const contacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, input.contact_id))
      .execute();

    if (contacts.length === 0) {
      throw new Error(`Contact with id ${input.contact_id} not found`);
    }

    const contact = contacts[0];
    if (contact.company_id !== input.company_id) {
      throw new Error(`Contact ${input.contact_id} does not belong to company ${input.company_id}`);
    }

    // Insert deal record
    const result = await db.insert(dealsTable)
      .values({
        name: input.name,
        amount: input.amount.toString(), // Convert number to string for numeric column
        stage: input.stage,
        company_id: input.company_id,
        contact_id: input.contact_id
      })
      .returning()
      .execute();

    // Convert numeric fields back to numbers before returning
    const deal = result[0];
    return {
      ...deal,
      amount: parseFloat(deal.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Deal creation failed:', error);
    throw error;
  }
};