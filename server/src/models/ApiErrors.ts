import { GraphDomainError } from './GraphErrors.js';

export class NotFoundError extends GraphDomainError {
  constructor(message = 'Requested resource was not found.') {
    super(message, 'NOT_FOUND', 404);
  }
}

export class ForbiddenError extends GraphDomainError {
  constructor(message = 'You do not have permission to access this resource.') {
    super(message, 'FORBIDDEN', 403);
  }
}

export class ConflictError extends GraphDomainError {
  constructor(message = 'Resource conflict.') {
    super(message, 'CONFLICT', 409);
  }
}

export class ValidationError extends GraphDomainError {
  public readonly details?: unknown;

  constructor(message = 'Request validation failed.', details?: unknown) {
    super(message, 'VALIDATION_ERROR', 400);
    this.details = details;
  }
}

export class DatabaseError extends GraphDomainError {
  constructor(message = 'Database operation failed.') {
    super(message, 'DATABASE_ERROR', 500);
  }
}
