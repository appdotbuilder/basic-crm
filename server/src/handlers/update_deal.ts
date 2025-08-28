import { db } from '../db';
import { dealsTable, companiesTable, contactsTable } from '../db/schema';
import { type UpdateDealInput, type Deal } from '../schema';
import { eq, and } from 'drizzle-orm';

export const updateDeal = async (input: UpdateDealInput): Promise<Deal | null> => {
  try {
    const { id, ...updateFields } = input;

    // Validate foreign key relationships if being updated
    if (updateFields.company_id !== undefined || updateFields.contact_id !== undefined) {
      // If both company_id and contact_id are being updated, validate they match
      if (updateFields.company_id !== undefined && updateFields.contact_id !== undefined) {
        const contact = await db.select()
          .from(contactsTable)
          .where(
            and(
              eq(contactsTable.id, updateFields.contact_id),
              eq(contactsTable.company_id, updateFields.company_id)
            )
          )
          .execute();

        if (contact.length === 0) {
          throw new Error('Contact does not belong to the specified company');
        }
      }
      // If only company_id is being updated, validate it exists
      else if (updateFields.company_id !== undefined) {
        const company = await db.select()
          .from(companiesTable)
          .where(eq(companiesTable.id, updateFields.company_id))
          .execute();

        if (company.length === 0) {
          throw new Error('Company not found');
        }

        // If contact_id is not being updated, validate existing contact belongs to new company
        if (updateFields.contact_id === undefined) {
          const existingDeal = await db.select({ contact_id: dealsTable.contact_id })
            .from(dealsTable)
            .where(eq(dealsTable.id, id))
            .execute();

          if (existingDeal.length > 0) {
            const contact = await db.select()
              .from(contactsTable)
              .where(
                and(
                  eq(contactsTable.id, existingDeal[0].contact_id),
                  eq(contactsTable.company_id, updateFields.company_id)
                )
              )
              .execute();

            if (contact.length === 0) {
              throw new Error('Existing contact does not belong to the new company');
            }
          }
        }
      }
      // If only contact_id is being updated, validate it exists and get its company
      else if (updateFields.contact_id !== undefined) {
        const contact = await db.select()
          .from(contactsTable)
          .where(eq(contactsTable.id, updateFields.contact_id))
          .execute();

        if (contact.length === 0) {
          throw new Error('Contact not found');
        }

        // Validate contact belongs to existing company (if company_id is not being updated)
        const existingDeal = await db.select({ company_id: dealsTable.company_id })
          .from(dealsTable)
          .where(eq(dealsTable.id, id))
          .execute();

        if (existingDeal.length > 0 && contact[0].company_id !== existingDeal[0].company_id) {
          throw new Error('Contact does not belong to the deal\'s company');
        }
      }
    }

    // Build update data with proper type conversions
    const updateData: any = {
      updated_at: new Date()
    };

    if (updateFields.name !== undefined) {
      updateData.name = updateFields.name;
    }
    if (updateFields.amount !== undefined) {
      updateData.amount = updateFields.amount.toString(); // Convert number to string for numeric column
    }
    if (updateFields.stage !== undefined) {
      updateData.stage = updateFields.stage;
    }
    if (updateFields.company_id !== undefined) {
      updateData.company_id = updateFields.company_id;
    }
    if (updateFields.contact_id !== undefined) {
      updateData.contact_id = updateFields.contact_id;
    }

    // Update the deal
    const result = await db.update(dealsTable)
      .set(updateData)
      .where(eq(dealsTable.id, id))
      .returning()
      .execute();

    if (result.length === 0) {
      return null; // Deal not found
    }

    // Convert numeric fields back to numbers before returning
    const deal = result[0];
    return {
      ...deal,
      amount: parseFloat(deal.amount) // Convert string back to number
    };
  } catch (error) {
    console.error('Deal update failed:', error);
    throw error;
  }
};