import { z } from 'zod';

const uuidSchema = z.string().uuid('Must be a valid UUID.');

export const projectIdParamsSchema = z.object({
  projectId: uuidSchema,
});

export const moduleRouteParamsSchema = z.object({
  projectId: uuidSchema,
  moduleId: uuidSchema,
});

export const dependencyRouteParamsSchema = z.object({
  projectId: uuidSchema,
  dependencyId: uuidSchema,
});

export const simulationRouteParamsSchema = z.object({
  projectId: uuidSchema,
  simulationId: uuidSchema,
});

export const createProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Project name is required.')
    .max(120, 'Project name cannot exceed 120 characters.'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description cannot exceed 1000 characters.')
    .optional(),
});

export const updateProjectSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Project name cannot be empty.')
      .max(120, 'Project name cannot exceed 120 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'Description cannot exceed 1000 characters.')
      .optional(),
  })
  .refine((value) => value.name !== undefined || value.description !== undefined, {
    message: 'At least one field (name or description) must be provided.',
  });

const positionSchema = z.object({
  x: z.number().finite('Position x must be a finite number.'),
  y: z.number().finite('Position y must be a finite number.'),
});

const moduleStatusSchema = z.enum([
  'pending',
  'ready',
  'building',
  'success',
  'failed',
  'blocked',
]);

export const createModuleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Module name is required.')
    .max(100, 'Module name cannot exceed 100 characters.'),
  description: z
    .string()
    .trim()
    .max(1000, 'Description cannot exceed 1000 characters.')
    .optional(),
  duration: z
    .number()
    .finite('Duration must be a finite number.')
    .min(0, 'Duration must be 0 or greater.')
    .max(86400, 'Duration cannot exceed 86400 seconds.'),
  position: positionSchema.optional(),
});

export const updateModuleSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Module name cannot be empty.')
      .max(100, 'Module name cannot exceed 100 characters.')
      .optional(),
    description: z
      .string()
      .trim()
      .max(1000, 'Description cannot exceed 1000 characters.')
      .optional(),
    duration: z
      .number()
      .finite('Duration must be a finite number.')
      .min(0, 'Duration must be 0 or greater.')
      .max(86400, 'Duration cannot exceed 86400 seconds.')
      .optional(),
    status: moduleStatusSchema.optional(),
    position: positionSchema.optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.description !== undefined ||
      value.duration !== undefined ||
      value.status !== undefined ||
      value.position !== undefined,
    { message: 'At least one module field must be provided for update.' }
  );

export const createDependencySchema = z
  .object({
    sourceModuleId: uuidSchema,
    targetModuleId: uuidSchema,
  })
  .refine((value) => value.sourceModuleId !== value.targetModuleId, {
    message: 'A module cannot depend on itself (self-dependency is not allowed).',
    path: ['targetModuleId'],
  });

export const updateProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Display name cannot be empty.')
    .max(80, 'Display name cannot exceed 80 characters.'),
});

const simulationStatusSchema = z.enum([
  'idle',
  'running',
  'paused',
  'completed',
  'failed',
]);

const buildEventSchema = z.object({
  id: z.string(),
  step: z.number().int().min(0),
  timestamp: z.string(),
  elapsedTime: z.number().min(0),
  type: z.enum([
    'simulation_started',
    'simulation_paused',
    'simulation_resumed',
    'simulation_reset',
    'simulation_completed',
    'simulation_failed',
    'batch_started',
    'module_ready',
    'module_building',
    'module_succeeded',
    'module_failed',
    'module_blocked',
  ]),
  moduleId: z.string().nullable(),
  moduleName: z.string().nullable(),
  previousStatus: moduleStatusSchema.nullable(),
  newStatus: moduleStatusSchema.nullable(),
  batchIndex: z.number().int().nullable(),
  message: z.string(),
});

export const createSimulationSchema = z.object({
  injectedFailureModuleIds: z.array(uuidSchema).optional(),
  snapshot: z
    .object({
      status: simulationStatusSchema,
      currentStep: z.number().int().min(0),
      currentBatchIndex: z.number().int().min(0),
      totalBatches: z.number().int().min(0),
      totalModules: z.number().int().min(0),
      completedCount: z.number().int().min(0),
      progressPercent: z.number().min(0).max(100),
      elapsedSimulatedDuration: z.number().min(0),
      moduleStates: z.record(uuidSchema, moduleStatusSchema),
      failedModuleIds: z.array(uuidSchema),
      blockedModuleIds: z.array(uuidSchema),
      succeededModuleIds: z.array(uuidSchema),
      events: z.array(buildEventSchema),
    })
    .optional(),
});

