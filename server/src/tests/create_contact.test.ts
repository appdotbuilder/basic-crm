import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { contactsTable, companiesTable } from '../db/schema';
import { type CreateContactInput } from '../schema';
import { createContact } from '../handlers/create_contact';
import { eq } from 'drizzle-orm';

describe('createContact', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  let companyId: number;

  beforeEach(async () => {
    // Create a test company for contact association
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();
    
    companyId = companyResult[0].id;
  });

  it('should create a contact with all fields', async () => {
    const testInput: CreateContactInput = {
      first_name: 'John',
      last_name: 'Doe',
      email: 'john.doe@example.com',
      phone: '+1-555-123-4567',
      company_id: companyId
    };

    const result = await createContact(testInput);

    // Basic field validation
    expect(result.first_name).toEqual('John');
    expect(result.last_name).toEqual('Doe');
    expect(result.email).toEqual('john.doe@example.com');
    expect(result.phone).toEqual('+1-555-123-4567');
    expect(result.company_id).toEqual(companyId);
    expect(result.id).toBeDefined();
    expect(result.created_at).toBeInstanceOf(Date);
    expect(result.updated_at).toBeInstanceOf(Date);
  });

  it('should create a contact with nullable fields as null', async () => {
    const testInput: CreateContactInput = {
      first_name: 'Jane',
      last_name: 'Smith',
      email: null,
      phone: null,
      company_id: companyId
    };

    const result = await createContact(testInput);

    expect(result.first_name).toEqual('Jane');
    expect(result.last_name).toEqual('Smith');
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.company_id).toEqual(companyId);
    expect(result.id).toBeDefined();
  });

  it('should save contact to database', async () => {
    const testInput: CreateContactInput = {
      first_name: 'Alice',
      last_name: 'Johnson',
      email: 'alice.johnson@example.com',
      phone: '+1-555-987-6543',
      company_id: companyId
    };

    const result = await createContact(testInput);

    // Query the database to verify the contact was saved
    const contacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, result.id))
      .execute();

    expect(contacts).toHaveLength(1);
    expect(contacts[0].first_name).toEqual('Alice');
    expect(contacts[0].last_name).toEqual('Johnson');
    expect(contacts[0].email).toEqual('alice.johnson@example.com');
    expect(contacts[0].phone).toEqual('+1-555-987-6543');
    expect(contacts[0].company_id).toEqual(companyId);
    expect(contacts[0].created_at).toBeInstanceOf(Date);
    expect(contacts[0].updated_at).toBeInstanceOf(Date);
  });

  it('should throw error when company does not exist', async () => {
    const testInput: CreateContactInput = {
      first_name: 'Bob',
      last_name: 'Wilson',
      email: 'bob.wilson@example.com',
      phone: '+1-555-456-7890',
      company_id: 99999 // Non-existent company ID
    };

    await expect(createContact(testInput)).rejects.toThrow(/Company with id 99999 not found/);
  });

  it('should create multiple contacts for the same company', async () => {
    const contact1Input: CreateContactInput = {
      first_name: 'Contact',
      last_name: 'One',
      email: 'contact1@example.com',
      phone: '+1-555-111-1111',
      company_id: companyId
    };

    const contact2Input: CreateContactInput = {
      first_name: 'Contact',
      last_name: 'Two',
      email: 'contact2@example.com',
      phone: '+1-555-222-2222',
      company_id: companyId
    };

    const result1 = await createContact(contact1Input);
    const result2 = await createContact(contact2Input);

    // Both contacts should be created successfully
    expect(result1.id).toBeDefined();
    expect(result2.id).toBeDefined();
    expect(result1.id).not.toEqual(result2.id);

    // Both should reference the same company
    expect(result1.company_id).toEqual(companyId);
    expect(result2.company_id).toEqual(companyId);

    // Verify both contacts exist in database
    const allContacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.company_id, companyId))
      .execute();

    expect(allContacts).toHaveLength(2);
  });
});