// Skema Swagger untuk endpoint Product. Field-nya mengikuti `select` di
// products.repository.ts; perbarui keduanya bersamaan.

const EXAMPLE_ID = '00000000-0000-4000-a000-000000000002';

const productListItemProperties = {
  id: { type: 'string', format: 'uuid', example: EXAMPLE_ID },
  name: {
    type: 'string',
    nullable: true,
    example: 'Blush Pink Ruffle Kaftan',
  },
  rentalPrice: {
    type: 'integer',
    nullable: true,
    description: 'Rental price in rupiah for one rental period.',
    example: 300000,
  },
  rentalDurationDays: {
    type: 'integer',
    nullable: true,
    description: 'Length of one rental period in days.',
    example: 4,
  },
  imageUrl: {
    type: 'string',
    nullable: true,
    example:
      'https://images.unsplash.com/photo-1755483503819-697f5c6611ca?fm=jpg&q=80&w=1200&auto=format&fit=crop',
  },
};

export const productListSchema = {
  type: 'object',
  properties: {
    data: {
      type: 'array',
      items: { type: 'object', properties: productListItemProperties },
    },
    meta: {
      type: 'object',
      properties: {
        page: { type: 'integer', example: 1 },
        limit: { type: 'integer', example: 20 },
        total: { type: 'integer', example: 6 },
        totalPages: { type: 'integer', example: 1 },
      },
    },
  },
};

export const productDetailSchema = {
  type: 'object',
  properties: {
    ...productListItemProperties,
    description: {
      type: 'string',
      nullable: true,
      example:
        'Demo product. Pink kaftan with an embellished yoke and ruffled edges.',
    },
    createdAt: {
      type: 'string',
      format: 'date-time',
      example: '2026-12-11T09:45:00.000Z',
    },
  },
};

// Bentuk error bawaan NestJS (HttpException).
export const errorSchema = (
  statusCode: number,
  message: string,
  error: string,
) => ({
  type: 'object',
  properties: {
    statusCode: { type: 'integer', example: statusCode },
    message: { type: 'string', example: message },
    error: { type: 'string', example: error },
  },
});
