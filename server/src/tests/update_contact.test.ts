import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { contactsTable, companiesTable } from '../db/schema';
import { type UpdateContactInput, type CreateCompanyInput } from '../schema';
import { updateContact } from '../handlers/update_contact';
import { eq } from 'drizzle-orm';

// Test data
const testCompany: CreateCompanyInput = {
  name: 'Test Company',
  industry: 'Technology',
  description: 'A test company'
};

const testCompany2: CreateCompanyInput = {
  name: 'Another Company',
  industry: 'Finance',
  description: 'Another test company'
};

describe('updateContact', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update a contact with all fields', async () => {
    // Create test company
    const companies = await db.insert(companiesTable)
      .values(testCompany)
      .returning()
      .execute();
    const company = companies[0];

    // Create test contact
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '+1234567890',
        company_id: company.id
      })
      .returning()
      .execute();
    const contact = contacts[0];

    const updateInput: UpdateContactInput = {
      id: contact.id,
      first_name: 'Jane',
      last_name: 'Smith',
      email: 'jane.smith@test.com',
      phone: '+0987654321',
      company_id: company.id
    };

    const result = await updateContact(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(contact.id);
    expect(result!.first_name).toEqual('Jane');
    expect(result!.last_name).toEqual('Smith');
    expect(result!.email).toEqual('jane.smith@test.com');
    expect(result!.phone).toEqual('+0987654321');
    expect(result!.company_id).toEqual(company.id);
    expect(result!.updated_at).toBeInstanceOf(Date);
    expect(result!.updated_at > contact.updated_at).toBe(true);
  });

  it('should update only provided fields', async () => {
    // Create test company
    const companies = await db.insert(companiesTable)
      .values(testCompany)
      .returning()
      .execute();
    const company = companies[0];

    // Create test contact
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '+1234567890',
        company_id: company.id
      })
      .returning()
      .execute();
    const contact = contacts[0];

    const updateInput: UpdateContactInput = {
      id: contact.id,
      first_name: 'Jane',
      email: 'jane.doe@test.com'
    };

    const result = await updateContact(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(contact.id);
    expect(result!.first_name).toEqual('Jane');
    expect(result!.last_name).toEqual('Doe'); // Should remain unchanged
    expect(result!.email).toEqual('jane.doe@test.com');
    expect(result!.phone).toEqual('+1234567890'); // Should remain unchanged
    expect(result!.company_id).toEqual(company.id); // Should remain unchanged
    expect(result!.updated_at > contact.updated_at).toBe(true);
  });

  it('should update company_id to a different valid company', async () => {
    // Create two test companies
    const companies1 = await db.insert(companiesTable)
      .values(testCompany)
      .returning()
      .execute();
    const company1 = companies1[0];

    const companies2 = await db.insert(companiesTable)
      .values(testCompany2)
      .returning()
      .execute();
    const company2 = companies2[0];

    // Create test contact with first company
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '+1234567890',
        company_id: company1.id
      })
      .returning()
      .execute();
    const contact = contacts[0];

    const updateInput: UpdateContactInput = {
      id: contact.id,
      company_id: company2.id
    };

    const result = await updateContact(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(contact.id);
    expect(result!.company_id).toEqual(company2.id);
    expect(result!.first_name).toEqual('John'); // Should remain unchanged
    expect(result!.last_name).toEqual('Doe'); // Should remain unchanged
    expect(result!.updated_at > contact.updated_at).toBe(true);
  });

  it('should handle null values', async () => {
    // Create test company
    const companies = await db.insert(companiesTable)
      .values(testCompany)
      .returning()
      .execute();
    const company = companies[0];

    // Create test contact with all optional fields
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '+1234567890',
        company_id: company.id
      })
      .returning()
      .execute();
    const contact = contacts[0];

    const updateInput: UpdateContactInput = {
      id: contact.id,
      email: null,
      phone: null
    };

    const result = await updateContact(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(contact.id);
    expect(result!.email).toBeNull();
    expect(result!.phone).toBeNull();
    expect(result!.first_name).toEqual('John'); // Should remain unchanged
    expect(result!.last_name).toEqual('Doe'); // Should remain unchanged
    expect(result!.updated_at > contact.updated_at).toBe(true);
  });

  it('should return null for non-existent contact', async () => {
    const updateInput: UpdateContactInput = {
      id: 99999,
      first_name: 'Jane'
    };

    const result = await updateContact(updateInput);

    expect(result).toBeNull();
  });

  it('should throw error when updating with non-existent company_id', async () => {
    // Create test company
    const companies = await db.insert(companiesTable)
      .values(testCompany)
      .returning()
      .execute();
    const company = companies[0];

    // Create test contact
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '+1234567890',
        company_id: company.id
      })
      .returning()
      .execute();
    const contact = contacts[0];

    const updateInput: UpdateContactInput = {
      id: contact.id,
      company_id: 99999
    };

    await expect(updateContact(updateInput)).rejects.toThrow(/Company with ID 99999 does not exist/i);
  });

  it('should save updated contact to database', async () => {
    // Create test company
    const companies = await db.insert(companiesTable)
      .values(testCompany)
      .returning()
      .execute();
    const company = companies[0];

    // Create test contact
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@test.com',
        phone: '+1234567890',
        company_id: company.id
      })
      .returning()
      .execute();
    const contact = contacts[0];

    const updateInput: UpdateContactInput = {
      id: contact.id,
      first_name: 'Jane',
      email: 'jane.doe@test.com'
    };

    const result = await updateContact(updateInput);

    // Verify in database
    const dbContacts = await db.select()
      .from(contactsTable)
      .where(eq(contactsTable.id, contact.id))
      .execute();

    expect(dbContacts).toHaveLength(1);
    const dbContact = dbContacts[0];
    expect(dbContact.first_name).toEqual('Jane');
    expect(dbContact.last_name).toEqual('Doe');
    expect(dbContact.email).toEqual('jane.doe@test.com');
    expect(dbContact.phone).toEqual('+1234567890');
    expect(dbContact.updated_at).toBeInstanceOf(Date);
    expect(dbContact.updated_at > contact.updated_at).toBe(true);
  });

  it('should update contact with minimum required fields only', async () => {
    // Create test company
    const companies = await db.insert(companiesTable)
      .values(testCompany)
      .returning()
      .execute();
    const company = companies[0];

    // Create test contact with null optional fields
    const contacts = await db.insert(contactsTable)
      .values({
        first_name: 'John',
        last_name: 'Doe',
        email: null,
        phone: null,
        company_id: company.id
      })
      .returning()
      .execute();
    const contact = contacts[0];

    const updateInput: UpdateContactInput = {
      id: contact.id,
      first_name: 'Jane'
    };

    const result = await updateContact(updateInput);

    expect(result).not.toBeNull();
    expect(result!.id).toEqual(contact.id);
    expect(result!.first_name).toEqual('Jane');
    expect(result!.last_name).toEqual('Doe');
    expect(result!.email).toBeNull();
    expect(result!.phone).toBeNull();
    expect(result!.company_id).toEqual(company.id);
    expect(result!.updated_at > contact.updated_at).toBe(true);
  });
});