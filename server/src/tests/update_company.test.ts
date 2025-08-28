import { afterEach, beforeEach, describe, expect, it } from 'bun:test';
import { resetDB, createDB } from '../helpers';
import { db } from '../db';
import { companiesTable } from '../db/schema';
import { type UpdateCompanyInput, type CreateCompanyInput } from '../schema';
import { updateCompany } from '../handlers/update_company';
import { eq } from 'drizzle-orm';

// Helper function to create a test company
const createTestCompany = async (input: CreateCompanyInput) => {
  const result = await db.insert(companiesTable)
    .values({
      name: input.name,
      industry: input.industry,
      description: input.description
    })
    .returning()
    .execute();
  
  return result[0];
};

describe('updateCompany', () => {
  beforeEach(createDB);
  afterEach(resetDB);

  it('should update all company fields', async () => {
    // Create a test company first
    const testCompany = await createTestCompany({
      name: 'Original Company',
      industry: 'Tech',
      description: 'Original description'
    });

    const updateInput: UpdateCompanyInput = {
      id: testCompany.id,
      name: 'Updated Company',
      industry: 'Healthcare',
      description: 'Updated description'
    };

    const result = await updateCompany(updateInput);

    expect(result).toBeDefined();
    expect(result!.id).toEqual(testCompany.id);
    expect(result!.name).toEqual('Updated Company');
    expect(result!.industry).toEqual('Healthcare');
    expect(result!.description).toEqual('Updated description');
    expect(result!.created_at).toEqual(testCompany.created_at);
    expect(result!.updated_at.getTime()).toBeGreaterThan(testCompany.updated_at.getTime());
  });

  it('should update only provided fields', async () => {
    // Create a test company
    const testCompany = await createTestCompany({
      name: 'Original Company',
      industry: 'Tech',
      description: 'Original description'
    });

    const updateInput: UpdateCompanyInput = {
      id: testCompany.id,
      name: 'Updated Name Only'
    };

    const result = await updateCompany(updateInput);

    expect(result).toBeDefined();
    expect(result!.id).toEqual(testCompany.id);
    expect(result!.name).toEqual('Updated Name Only');
    expect(result!.industry).toEqual('Tech'); // Should remain unchanged
    expect(result!.description).toEqual('Original description'); // Should remain unchanged
    expect(result!.updated_at.getTime()).toBeGreaterThan(testCompany.updated_at.getTime());
  });

  it('should handle nullable fields correctly', async () => {
    // Create a test company with null fields
    const testCompany = await createTestCompany({
      name: 'Test Company',
      industry: null,
      description: null
    });

    const updateInput: UpdateCompanyInput = {
      id: testCompany.id,
      industry: 'New Industry',
      description: 'New Description'
    };

    const result = await updateCompany(updateInput);

    expect(result).toBeDefined();
    expect(result!.name).toEqual('Test Company'); // Should remain unchanged
    expect(result!.industry).toEqual('New Industry');
    expect(result!.description).toEqual('New Description');
  });

  it('should set nullable fields to null', async () => {
    // Create a test company with values
    const testCompany = await createTestCompany({
      name: 'Test Company',
      industry: 'Tech',
      description: 'Some description'
    });

    const updateInput: UpdateCompanyInput = {
      id: testCompany.id,
      industry: null,
      description: null
    };

    const result = await updateCompany(updateInput);

    expect(result).toBeDefined();
    expect(result!.name).toEqual('Test Company'); // Should remain unchanged
    expect(result!.industry).toBeNull();
    expect(result!.description).toBeNull();
  });

  it('should return null for non-existent company', async () => {
    const updateInput: UpdateCompanyInput = {
      id: 99999, // Non-existent ID
      name: 'Updated Name'
    };

    const result = await updateCompany(updateInput);

    expect(result).toBeNull();
  });

  it('should save updated data to database', async () => {
    // Create a test company
    const testCompany = await createTestCompany({
      name: 'Original Company',
      industry: 'Tech',
      description: 'Original description'
    });

    const updateInput: UpdateCompanyInput = {
      id: testCompany.id,
      name: 'Database Updated Company',
      industry: 'Finance'
    };

    await updateCompany(updateInput);

    // Query database directly to verify changes
    const companies = await db.select()
      .from(companiesTable)
      .where(eq(companiesTable.id, testCompany.id))
      .execute();

    expect(companies).toHaveLength(1);
    expect(companies[0].name).toEqual('Database Updated Company');
    expect(companies[0].industry).toEqual('Finance');
    expect(companies[0].description).toEqual('Original description'); // Should remain unchanged
    expect(companies[0].updated_at.getTime()).toBeGreaterThan(testCompany.updated_at.getTime());
  });

  it('should handle empty update gracefully', async () => {
    // Create a test company
    const testCompany = await createTestCompany({
      name: 'Test Company',
      industry: 'Tech',
      description: 'Test description'
    });

    const updateInput: UpdateCompanyInput = {
      id: testCompany.id
      // No fields to update
    };

    const result = await updateCompany(updateInput);

    expect(result).toBeDefined();
    expect(result!.id).toEqual(testCompany.id);
    expect(result!.name).toEqual('Test Company');
    expect(result!.industry).toEqual('Tech');
    expect(result!.description).toEqual('Test description');
    // Since no actual updates were made, updated_at might be the same or barely different
    expect(result!.updated_at).toBeInstanceOf(Date);
  });

  it('should update company with minimum required data', async () => {
    // Create a minimal test company
    const testCompany = await createTestCompany({
      name: 'Minimal Company',
      industry: null,
      description: null
    });

    const updateInput: UpdateCompanyInput = {
      id: testCompany.id,
      name: 'Updated Minimal Company'
    };

    const result = await updateCompany(updateInput);

    expect(result).toBeDefined();
    expect(result!.name).toEqual('Updated Minimal Company');
    expect(result!.industry).toBeNull();
    expect(result!.description).toBeNull();
    expect(result!.updated_at.getTime()).toBeGreaterThan(testCompany.updated_at.getTime());
  });
});