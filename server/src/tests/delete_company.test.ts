import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable, dealsTable } from '../db/schema';
import { type DeleteInput } from '../schema';
import { deleteCompany } from '../handlers/delete_company';
import { eq } from 'drizzle-orm';

describe('deleteCompany', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should delete existing company and return true', async () => {
    // Create test company
    const company = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();

    const testInput: DeleteInput = {
      id: company[0].id
    };

    // Delete the company
    const result = await deleteCompany(testInput);

    // Verify deletion was successful
    expect(result).toBe(true);

    // Verify company no longer exists in database
    const companies = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, company[0].id))
      .execute();

    expect(companies).toHaveLength(0);
  });

  it('should return false when company does not exist', async () => {
    const testInput: DeleteInput = {
      id: 999999 // Non-existent ID
    };

    // Attempt to delete non-existent company
    const result = await deleteCompany(testInput);

    // Verify deletion returns false
    expect(result).toBe(false);
  });

  it('should cascade delete related contacts and deals', async () => {
    // Create test company
    const company = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();

    // Create test contact
    const contact = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '123-456-7890',
        company_id: company[0].id
      })
      .returning()
      .execute();

    // Create test deal
    await db.insert(dealsTable)
      .values({
        name: 'Test Deal',
        amount: '5000.00', // Convert to string for numeric column
        stage: 'Prospecting',
        company_id: company[0].id,
        contact_id: contact[0].id
      })
      .execute();

    const testInput: DeleteInput = {
      id: company[0].id
    };

    // Delete the company
    const result = await deleteCompany(testInput);

    // Verify deletion was successful
    expect(result).toBe(true);

    // Verify company no longer exists
    const companies = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, company[0].id))
      .execute();

    expect(companies).toHaveLength(0);

    // Verify related contacts were cascade deleted
    const contacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.company_id, company[0].id))
      .execute();

    expect(contacts).toHaveLength(0);

    // Verify related deals were cascade deleted
    const deals = await db.select()
      .from(dealsTable)
      .where(eq(dealsTable.company_id, company[0].id))
      .execute();

    expect(deals).toHaveLength(0);
  });

  it('should handle deletion of company with no related records', async () => {
    // Create test company with no contacts or deals
    const company = await db.insert(companiesTable)
      .values({
        name: 'Isolated Company',
        industry: null,
        description: null
      })
      .returning()
      .execute();

    const testInput: DeleteInput = {
      id: company[0].id
    };

    // Delete the company
    const result = await deleteCompany(testInput);

    // Verify deletion was successful
    expect(result).toBe(true);

    // Verify company no longer exists
    const companies = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, company[0].id))
      .execute();

    expect(companies).toHaveLength(0);
  });

  it('should handle deletion with multiple companies in database', async () => {
    // Create multiple test companies
    const companies = await db.insert(companiesTable)
      .values([
        {
          name: 'Company 1',
          industry: 'Tech',
          description: 'First company'
        },
        {
          name: 'Company 2',
          industry: 'Finance',
          description: 'Second company'
        },
        {
          name: 'Company 3',
          industry: 'Healthcare',
          description: 'Third company'
        }
      ])
      .returning()
      .execute();

    const testInput: DeleteInput = {
      id: companies[1].id // Delete the middle company
    };

    // Delete one company
    const result = await deleteCompany(testInput);

    // Verify deletion was successful
    expect(result).toBe(true);

    // Verify only the target company was deleted
    const remainingCompanies = await db.select()
      .from(companiesTable)
      .execute();

    expect(remainingCompanies).toHaveLength(2);
    expect(remainingCompanies.map(c => c.name)).toEqual(['Company 1', 'Company 3']);

    // Verify the specific company is gone
    const deletedCompany = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, companies[1].id))
      .execute();

    expect(deletedCompany).toHaveLength(0);
  });
});