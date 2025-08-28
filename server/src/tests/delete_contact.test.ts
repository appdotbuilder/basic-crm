import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable, dealsTable } from '../db/schema';
import { type DeleteInput } from '../schema';
import { deleteContact } from '../handlers/delete_contact';
import { eq } from 'drizzle-orm';

describe('deleteContact', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete an existing contact', async () => {
    // Create a company first (required for contact foreign key)
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create a contact
    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '555-1234',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    // Delete the contact
    const deleteInput: DeleteInput = { id: contact.id };
    const result = await deleteContact(deleteInput);

    expect(result).toBe(true);

    // Verify the contact is actually deleted from the database
    const deletedContacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, contact.id))
      .execute();

    expect(deletedContacts).toHaveLength(0);
  });

  it('should return false when contact does not exist', async () => {
    const deleteInput: DeleteInput = { id: 999 }; // Non-existent ID
    const result = await deleteContact(deleteInput);

    expect(result).toBe(false);
  });

  it('should cascade delete related deals when contact is deleted', async () => {
    // Create a company first
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create a contact
    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'Jane',
        last_name: 'Smith',
        email: 'jane.smith@test.com',
        phone: '555-5678',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    // Create a deal associated with this contact
    const dealResult = await db.insert(dealsTable)
      .values({
        name: 'Test Deal',
        amount: '50000.00',
        stage: 'Prospecting',
        company_id: company.id,
        contact_id: contact.id
      })
      .returning()
      .execute();

    const deal = dealResult[0];

    // Delete the contact
    const deleteInput: DeleteInput = { id: contact.id };
    const result = await deleteContact(deleteInput);

    expect(result).toBe(true);

    // Verify the contact is deleted
    const deletedContacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, contact.id))
      .execute();

    expect(deletedContacts).toHaveLength(0);

    // Verify the associated deal is also deleted due to cascade
    const deletedDeals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.id, deal.id))
      .execute();

    expect(deletedDeals).toHaveLength(0);
  });

  it('should handle multiple contacts with different IDs correctly', async () => {
    // Create a company
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Multi Contact Company',
        industry: 'Services',
        description: 'Company with multiple contacts'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create multiple contacts
    const contact1Result = await db.insert(contactsTable)
      .values({
        first_name: 'Alice',
        last_name: 'Johnson',
        email: 'alice@test.com',
        phone: '555-1111',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact2Result = await db.insert(contactsTable)
      .values({
        first_name: 'Bob',
        last_name: 'Wilson',
        email: 'bob@test.com',
        phone: '555-2222',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact1 = contact1Result[0];
    const contact2 = contact2Result[0];

    // Delete only the first contact
    const deleteInput: DeleteInput = { id: contact1.id };
    const result = await deleteContact(deleteInput);

    expect(result).toBe(true);

    // Verify only the first contact is deleted
    const remainingContacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.company_id, company.id))
      .execute();

    expect(remainingContacts).toHaveLength(1);
    expect(remainingContacts[0].id).toBe(contact2.id);
    expect(remainingContacts[0].first_name).toBe('Bob');
  });

  it('should not affect other contacts when deleting one contact', async () => {
    // Create companies
    const company1Result = await db.insert(companiesTable)
      .values({
        name: 'Company One',
        industry: 'Tech',
        description: null
      })
      .returning()
      .execute();

    const company2Result = await db.insert(companiesTable)
      .values({
        name: 'Company Two',
        industry: 'Finance',
        description: null
      })
      .returning()
      .execute();

    const company1 = company1Result[0];
    const company2 = company2Result[0];

    // Create contacts in different companies
    const contact1Result = await db.insert(contactsTable)
      .values({
        first_name: 'Charlie',
        last_name: 'Brown',
        email: 'charlie@company1.com',
        phone: null,
        company_id: company1.id
      })
      .returning()
      .execute();

    const contact2Result = await db.insert(contactsTable)
      .values({
        first_name: 'Diana',
        last_name: 'Prince',
        email: 'diana@company2.com',
        phone: '555-9999',
        company_id: company2.id
      })
      .returning()
      .execute();

    const contact1 = contact1Result[0];
    const contact2 = contact2Result[0];

    // Delete contact from company1
    const deleteInput: DeleteInput = { id: contact1.id };
    const result = await deleteContact(deleteInput);

    expect(result).toBe(true);

    // Verify contact2 still exists
    const remainingContact2 = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, contact2.id))
      .execute();

    expect(remainingContact2).toHaveLength(1);
    expect(remainingContact2[0].first_name).toBe('Diana');
    expect(remainingContact2[0].company_id).toBe(company2.id);

    // Verify contact1 is deleted
    const deletedContact1 = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, contact1.id))
      .execute();

    expect(deletedContact1).toHaveLength(0);
  });
});