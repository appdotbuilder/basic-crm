import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable } from '../db/schema';
import { type GetByIdInput } from '../schema';
import { getContactById } from '../handlers/get_contact_by_id';

describe('getContactById', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return contact when found', async () => {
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
        email: 'john.doe@example.com',
        phone: '+1-555-0123',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    const input: GetByIdInput = { id: contact.id };
    const result = await getContactById(input);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(contact.id);
    expect(result!.first_name).toEqual('John');
    expect(result!.last_name).toEqual('Doe');
    expect(result!.email).toEqual('john.doe@example.com');
    expect(result!.phone).toEqual('+1-555-0123');
    expect(result!.company_id).toEqual(company.id);
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should return null when contact not found', async () => {
    const input: GetByIdInput = { id: 999 };
    const result = await getContactById(input);

    expect(result).toBeNull();
  });

  it('should handle contact with minimal data', async () => {
    // Create a company first
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Minimal Company',
        industry: null,
        description: null
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create a contact with minimal required data
    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'Jane',
        last_name: 'Smith',
        email: null,
        phone: null,
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    const input: GetByIdInput = { id: contact.id };
    const result = await getContactById(input);

    expect(result).not.toBeNull();
    expect(result!.first_name).toEqual('Jane');
    expect(result!.last_name).toEqual('Smith');
    expect(result!.email).toBeNull();
    expect(result!.phone).toBeNull();
    expect(result!.company_id).toEqual(company.id);
  });

  it('should return contact with valid timestamps', async () => {
    // Create a company first
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Time Test Company',
        industry: 'Testing',
        description: 'Testing timestamps'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create a contact
    const contactResult = await db.insert(contactsTable)
      .values({
        first_name: 'Time',
        last_name: 'Tester',
        email: 'time.tester@example.com',
        phone: '+1-555-TIME',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact = contactResult[0];

    const input: GetByIdInput = { id: contact.id };
    const result = await getContactById(input);

    expect(result).not.toBeNull();
    expect(result!.created_at).toBeInstanceOf(Date);
    expect(result!.updated_at).toBeInstanceOf(Date);
    
    // Verify timestamps are reasonable (within the last minute)
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    
    expect(result!.created_at >= oneMinuteAgo).toBe(true);
    expect(result!.created_at <= now).toBe(true);
    expect(result!.updated_at >= oneMinuteAgo).toBe(true);
    expect(result!.updated_at <= now).toBe(true);
  });

  it('should handle multiple contacts and return correct one', async () => {
    // Create a company first
    const companyResult = await db.insert(companiesTable)
      .values({
        name: 'Multi Contact Company',
        industry: 'Multiple',
        description: 'Testing multiple contacts'
      })
      .returning()
      .execute();

    const company = companyResult[0];

    // Create multiple contacts
    const contact1Result = await db.insert(contactsTable)
      .values({
        first_name: 'First',
        last_name: 'Contact',
        email: 'first@example.com',
        phone: '+1-555-0001',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact2Result = await db.insert(contactsTable)
      .values({
        first_name: 'Second',
        last_name: 'Contact',
        email: 'second@example.com',
        phone: '+1-555-0002',
        company_id: company.id
      })
      .returning()
      .execute();

    const contact1 = contact1Result[0];
    const contact2 = contact2Result[0];

    // Test retrieving first contact
    const input1: GetByIdInput = { id: contact1.id };
    const result1 = await getContactById(input1);

    expect(result1).not.toBeNull();
    expect(result1!.id).toEqual(contact1.id);
    expect(result1!.first_name).toEqual('First');
    expect(result1!.email).toEqual('first@example.com');

    // Test retrieving second contact
    const input2: GetByIdInput = { id: contact2.id };
    const result2 = await getContactById(input2);

    expect(result2).not.toBeNull();
    expect(result2!.id).toEqual(contact2.id);
    expect(result2!.first_name).toEqual('Second');
    expect(result2!.email).toEqual('second@example.com');
  });
});