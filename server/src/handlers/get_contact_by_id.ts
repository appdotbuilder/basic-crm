import { db } from '../db';
import { contactsTable } from '../db/schema';
import { type GetByIdInput, type Contact } from '../schema';
import { eq } from 'drizzle-orm';

export const getContactById = async (input: GetByIdInput): Promise<Contact | null> => {
  try {
    const result = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, input.id))
      .execute();

    if (result.length === 0) {
      return null;
    }

    // Return the contact data
    return result[0];
  } catch (error) {
    console.error('Failed to fetch contact by ID:', error);
    throw error;
  }
};