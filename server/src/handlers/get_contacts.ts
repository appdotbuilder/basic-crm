import { db } from '../db';
import { contactsTable } from '../db/schema';
import { type Contact } from '../schema';

export const getContacts = async (): Promise<Contact[]> => {
  try {
    // Fetch all contacts from the database
    const results = await db.select()
      .from(contactsTable)
      .execute();

    // Return contacts with proper type conversion
    return results.map(contact => ({
      ...contact,
      // No numeric conversions needed for contacts table
    }));
  } catch (error) {
    console.error('Failed to fetch contacts:', error);
    throw error;
  }
};