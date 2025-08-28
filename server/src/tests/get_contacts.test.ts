import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable, contactsTable } from '../db/schema';
import { getContacts } from '../handlers/get_contacts';

describe('getContacts', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should return empty array when no contacts exist', async () => {
    const result = await getContacts();

    expect(result).toEqual([]);
    expect(result).toHaveLength(0);
  });

  it('should return all contacts when they exist', async () => {
    // Create test company first (required for foreign key)
    const company = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: 'A test company'
      })
      .returning()
      .execute();

    // Create test contacts
    await db.insert(contactsTable)
      .values([
        {
          first_name: 'John',
          last_name: 'Doe',
          email: 'john@example.com',
          phone: '123-456-7890',
          company_id: company[0].id
        },
        {
          first_name: 'Jane',
          last_name: 'Smith',
          email: 'jane@example.com',
          phone: null, // Test nullable field
          company_id: company[0].id
        },
        {
          first_name: 'Bob',
          last_name: 'Johnson',
          email: null, // Test nullable field
          phone: '987-654-3210',
          company_id: company[0].id
        }
      ])
      .execute();

    const result = await getContacts();

    // Verify correct number of contacts returned
    expect(result).toHaveLength(3);

    // Verify contact data structure and types
    result.forEach(contact => {
      expect(contact.id).toBeDefined();
      expect(typeof contact.id).toBe('number');
      expect(typeof contact.first_name).toBe('string');
      expect(typeof contact.last_name).toBe('string');
      expect(typeof contact.company_id).toBe('number');
      expect(contact.created_at).toBeInstanceOf(Date);
      expect(contact.updated_at).toBeInstanceOf(Date);
    });

    // Verify specific contact data
    const johnContact = result.find(c => c.first_name === 'John');
    expect(johnContact).toBeDefined();
    expect(johnContact!.last_name).toBe('Doe');
    expect(johnContact!.email).toBe('john@example.com');
    expect(johnContact!.phone).toBe('123-456-7890');
    expect(johnContact!.company_id).toBe(company[0].id);

    // Verify nullable fields are handled correctly
    const janeContact = result.find(c => c.first_name === 'Jane');
    expect(janeContact).toBeDefined();
    expect(janeContact!.phone).toBeNull();

    const bobContact = result.find(c => c.first_name === 'Bob');
    expect(bobContact).toBeDefined();
    expect(bobContact!.email).toBeNull();
  });

  it('should return contacts with proper company_id references', async () => {
    // Create multiple companies
    const companies = await db.insert(companiesTable)
      .values([
        { name: 'Company A', industry: 'Tech', description: null },
        { name: 'Company B', industry: 'Finance', description: null }
      ])
      .returning()
      .execute();

    // Create contacts for different companies
    await db.insert(contactsTable)
      .values([
        {
          first_name: 'Alice',
          last_name: 'Wonder',
          email: 'alice@companya.com',
          phone: '111-111-1111',
          company_id: companies[0].id
        },
        {
          first_name: 'Bob',
          last_name: 'Builder',
          email: 'bob@companyb.com',
          phone: '222-222-2222',
          company_id: companies[1].id
        }
      ])
      .execute();

    const result = await getContacts();

    expect(result).toHaveLength(2);

    // Verify company_id associations
    const aliceContact = result.find(c => c.first_name === 'Alice');
    expect(aliceContact!.company_id).toBe(companies[0].id);

    const bobContact = result.find(c => c.first_name === 'Bob');
    expect(bobContact!.company_id).toBe(companies[1].id);
  });

  it('should return contacts in insertion order', async () => {
    // Create test company
    const company = await db.insert(companiesTable)
      .values({
        name: 'Test Company',
        industry: 'Technology',
        description: null
      })
      .returning()
      .execute();

    // Create contacts in specific order
    const contactNames = ['First Contact', 'Second Contact', 'Third Contact'];
    
    for (const name of contactNames) {
      await db.insert(contactsTable)
        .values({
          first_name: name,
          last_name: 'LastName',
          email: `${name.toLowerCase().replace(' ', '')}@example.com`,
          phone: null,
          company_id: company[0].id
        })
        .execute();
    }

    const result = await getContacts();

    expect(result).toHaveLength(3);
    
    // Verify contacts are returned (should be in ID order due to auto-increment)
    expect(result[0].first_name).toBe('First Contact');
    expect(result[1].first_name).toBe('Second Contact');
    expect(result[2].first_name).toBe('Third Contact');
  });
});