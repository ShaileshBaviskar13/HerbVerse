const validators = {
  users: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'passwordHash', 'displayName', 'role', 'theme', 'createdAt', 'updatedAt'],
      properties: {
        email: { bsonType: 'string', minLength: 3, maxLength: 254, pattern: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' },
        passwordHash: { bsonType: 'string', minLength: 1 },
        displayName: { bsonType: 'string', minLength: 2, maxLength: 40 },
        role: { enum: ['user', 'admin'] },
        theme: { enum: ['dark', 'light'] },
        progressImportedAt: { bsonType: ['date', 'null'] },
        lastLoginAt: { bsonType: ['date', 'null'] },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' },
      },
    },
  },
  plants: {
    $and: [
      {
        $jsonSchema: {
          bsonType: 'object',
          required: ['_id', 'slug', 'name', 'scientificName', 'family', 'category', 'habitat', 'description', 'uses', 'anatomy', 'icon', 'accentColor', 'cardGradient', 'isPublished', 'createdAt', 'updatedAt'],
          properties: {
            _id: { bsonType: 'int', minimum: 1, maximum: 50 },
            slug: { bsonType: 'string', minLength: 1, maxLength: 60 },
            name: { bsonType: 'string', minLength: 1, maxLength: 80 },
            scientificName: { bsonType: 'string', minLength: 1, maxLength: 120 },
            family: { bsonType: 'string', minLength: 1, maxLength: 120 },
            category: { bsonType: 'string', minLength: 1, maxLength: 120 },
            habitat: { bsonType: 'string' },
            description: { bsonType: 'string' },
            uses: { bsonType: 'array', minItems: 5, maxItems: 5, items: { bsonType: 'string' } },
            anatomy: {
              bsonType: 'array',
              minItems: 4,
              maxItems: 5,
              items: {
                bsonType: 'object',
                required: ['part', 'emoji', 'description', 'color'],
                properties: {
                  part: { bsonType: 'string', maxLength: 40 },
                  emoji: { bsonType: 'string', maxLength: 8 },
                  description: { bsonType: 'string' },
                  color: { bsonType: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
                },
              },
            },
            icon: { bsonType: 'string', maxLength: 8 },
            accentColor: { bsonType: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
            cardGradient: { bsonType: 'string' },
            gardenX: { bsonType: ['int', 'double'], minimum: 0, maximum: 100 },
            gardenY: { bsonType: ['int', 'double'], minimum: 0, maximum: 100 },
            isPublished: { bsonType: 'bool' },
            createdAt: { bsonType: 'date' },
            updatedAt: { bsonType: 'date' },
          },
        },
      },
      {
        $or: [
          { $and: [{ gardenX: { $exists: true } }, { gardenY: { $exists: true } }] },
          { $and: [{ gardenX: { $exists: false } }, { gardenY: { $exists: false } }] },
        ],
      },
      { $or: [{ _id: { $gt: 15 } }, { gardenX: { $exists: true } }] },
      { $or: [{ _id: { $lte: 15 } }, { gardenX: { $exists: false } }] },
    ],
  },
  quizQuestions: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['plantId', 'position', 'prompt', 'options', 'isActive', 'createdAt', 'updatedAt'],
      properties: {
        plantId: { bsonType: 'int', minimum: 1, maximum: 50 },
        position: { bsonType: 'int', minimum: 1, maximum: 15 },
        prompt: { bsonType: 'string', minLength: 1 },
        explanation: { bsonType: ['string', 'null'] },
        isActive: { bsonType: 'bool' },
        options: {
          bsonType: 'array',
          minItems: 4,
          maxItems: 4,
          items: {
            bsonType: 'object',
            required: ['_id', 'text', 'isCorrect'],
            properties: {
              _id: { bsonType: 'objectId' },
              text: { bsonType: 'string', maxLength: 300 },
              isCorrect: { bsonType: 'bool' },
            },
          },
        },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' },
      },
    },
  },
  userProgress: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'levels', 'gardenDiscoveries', 'createdAt', 'updatedAt'],
      properties: {
        userId: { bsonType: 'objectId' },
        levels: {
          bsonType: 'object',
          patternProperties: {
            '^(?:[1-9]|[1-4][0-9]|50)$': {
              bsonType: 'object',
              required: ['stars', 'bestScore', 'attemptsCount', 'unlockedAt'],
              properties: {
                stars: { bsonType: 'int', minimum: 0, maximum: 3 },
                bestScore: { bsonType: 'int', minimum: 0, maximum: 30 },
                attemptsCount: { bsonType: 'int', minimum: 0 },
                unlockedAt: { bsonType: 'date' },
                firstCompletedAt: { bsonType: ['date', 'null'] },
              },
            },
          },
          additionalProperties: false,
        },
        gardenDiscoveries: {
          bsonType: 'array',
          maxItems: 15,
          uniqueItems: true,
          items: { bsonType: 'int', minimum: 1, maximum: 15 },
        },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' },
      },
    },
  },
  quizAttempts: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['userId', 'plantId', 'status', 'questions', 'startedAt', 'expiresAt', 'createdAt', 'updatedAt'],
      properties: {
        userId: { bsonType: 'objectId' },
        plantId: { bsonType: 'int', minimum: 1, maximum: 50 },
        status: { enum: ['in_progress', 'submitted', 'expired'] },
        questions: {
          bsonType: 'array',
          minItems: 15,
          maxItems: 15,
          items: {
            bsonType: 'object',
            required: ['questionId', 'optionOrder'],
            properties: {
              questionId: { bsonType: 'objectId' },
              optionOrder: {
                bsonType: 'array',
                minItems: 4,
                maxItems: 4,
                uniqueItems: true,
                items: { bsonType: 'objectId' },
              },
            },
          },
        },
        answers: {
          bsonType: 'array',
          minItems: 15,
          maxItems: 15,
          items: {
            bsonType: 'object',
            required: ['questionId', 'selectedOptionId', 'isCorrect'],
            properties: {
              questionId: { bsonType: 'objectId' },
              selectedOptionId: { bsonType: ['objectId', 'null'] },
              isCorrect: { bsonType: 'bool' },
            },
          },
        },
        startedAt: { bsonType: 'date' },
        expiresAt: { bsonType: 'date' },
        submittedAt: { bsonType: ['date', 'null'] },
        score: { bsonType: ['int', 'null'], minimum: 0, maximum: 30 },
        correctCount: { bsonType: ['int', 'null'], minimum: 0, maximum: 15 },
        stars: { bsonType: ['int', 'null'], minimum: 0, maximum: 3 },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' },
      },
    },
  },
}

const indexes = [
  ['users', { email: 1 }, { unique: true, name: 'email_unique' }],
  ['refreshTokens', { tokenHash: 1 }, { unique: true, name: 'token_hash_unique' }],
  ['refreshTokens', { familyId: 1 }, { name: 'family_id' }],
  ['refreshTokens', { userId: 1 }, { name: 'user_id' }],
  ['refreshTokens', { expiresAt: 1 }, { expireAfterSeconds: 2592000, name: 'expires_at_ttl' }],
  ['plants', { slug: 1 }, { unique: true, name: 'slug_unique' }],
  ['quizQuestions', { plantId: 1, position: 1 }, { unique: true, partialFilterExpression: { isActive: true }, name: 'active_plant_position_unique' }],
  ['userProgress', { userId: 1 }, { unique: true, name: 'user_id_unique' }],
  ['quizAttempts', { userId: 1, plantId: 1 }, { unique: true, partialFilterExpression: { status: 'in_progress' }, name: 'active_user_plant_unique' }],
  ['quizAttempts', { status: 1, expiresAt: 1 }, { name: 'status_expiry' }],
  ['quizAttempts', { expiresAt: 1 }, { expireAfterSeconds: 7776000, name: 'expiry_ttl' }],
]

module.exports = {
  async up(db) {
    for (const [collectionName, validator] of Object.entries(validators)) {
      const collections = await db.listCollections({ name: collectionName }).toArray()
      if (collections.length === 0) {
        await db.createCollection(collectionName, { validator, validationLevel: 'strict', validationAction: 'error' })
      } else {
        await db.command({ collMod: collectionName, validator, validationLevel: 'strict', validationAction: 'error' })
      }
    }

    const refreshTokenCollections = await db.listCollections({ name: 'refreshTokens' }).toArray()
    if (refreshTokenCollections.length === 0) await db.createCollection('refreshTokens')
    for (const [collectionName, key, options] of indexes) {
      await db.collection(collectionName).createIndex(key, options)
    }
  },

  async down() {
    throw new Error('The initial database migration is forward-only. Restore a backup to roll back.')
  },
}
