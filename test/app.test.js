const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { listingSchema, reviewSchema } = require('../joi');
const { isValidUuid } = require('../db');
const User = require('../models/User');

describe('Joi Validation Schemas', () => {
    it('validates a valid listing payload', () => {
        const { error } = listingSchema.validate({
            listing: {
                title: 'Beachfront Villa',
                description: 'Relaxing sea view stay',
                price: 2500,
                location: 'Goa',
                country: 'India',
            },
        });
        assert.equal(error, undefined);
    });

    it('rejects a listing with negative price', () => {
        const { error } = listingSchema.validate({
            listing: {
                title: 'Beachfront Villa',
                description: 'Relaxing sea view stay',
                price: -10,
                location: 'Goa',
                country: 'India',
            },
        });
        assert.ok(error);
    });

    it('validates a valid review payload', () => {
        const { error } = reviewSchema.validate({
            review: {
                rating: 5,
                comment: 'Great stay!',
            },
        });
        assert.equal(error, undefined);
    });
});

describe('Database & Auth Helpers', () => {
    it('validates UUID v4 strings correctly', () => {
        assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
        assert.equal(isValidUuid('not-a-uuid'), false);
        assert.equal(isValidUuid(null), false);
    });

    it('strips password_hash in toSafeUser', () => {
        const safe = User.toSafeUser({
            id: '550e8400-e29b-41d4-a716-446655440000',
            username: 'alice',
            email: 'alice@example.com',
            password_hash: 'secret-hash',
        });
        assert.deepEqual(safe, {
            _id: '550e8400-e29b-41d4-a716-446655440000',
            id: '550e8400-e29b-41d4-a716-446655440000',
            username: 'alice',
            email: 'alice@example.com',
        });
        assert.equal('password_hash' in safe, false);
    });
});
