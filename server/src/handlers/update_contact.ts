import { db } from '../db';
import { contactsTable, companiesTable } from '../db/schema';
import { type UpdateContactInput, type Contact } from '../schema';
import { eq } from 'drizzle-orm';

export const updateContact = async (input: UpdateContactInput): Promise<Contact | null> => {
  try {
    // If company_id is being updated, validate that the company exists
    if (input.company_id !== undefined) {
      const company = await db.select()
        .from(companiesTable)
        .where(eq(companiesTable.id, input.company_id))
        .limit(1)
        .execute();
      
      if (company.length === 0) {
        throw new Error(`Company with ID ${input.company_id} does not exist`);
      }
    }

    // Build update object with only provided fields
    const updateData: any = {
      updated_at: new Date()
    };

    if (input.first_name !== undefined) {
      updateData.first_name = input.first_name;
    }
    if (input.last_name !== undefined) {
      updateData.last_name = input.last_name;
    }
    if (input.email !== undefined) {
      updateData.email = input.email;
    }
    if (input.phone !== undefined) {
      updateData.phone = input.phone;
    }
    if (input.company_id !== undefined) {
      updateData.company_id = input.company_id;
    }

    // Update the contact
    const result = await db.update(contactsTable)
      .set(updateData)
      .where(eq(contactsTable.id, input.id))
      .returning()
      .execute();

    // Return null if contact not found
    if (result.length === 0) {
      return null;
    }

    return result[0];
  } catch (error) {
    console.error('Contact update failed:', error);
    throw error;
  }
};