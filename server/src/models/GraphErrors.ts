/**
 * Base class for all domain errors raised by the DepGraph graph engine.
 */
export class GraphDomainError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(message: string, code: string, statusCode = 400) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = statusCode;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ModuleNotFoundError extends GraphDomainError {
  constructor(moduleId: string) {
    super(`Module "${moduleId}" was not found in the dependency graph.`, 'MODULE_NOT_FOUND', 404);
  }
}

export class DuplicateModuleError extends GraphDomainError {
  constructor(identifier: string) {
    super(`A module with identifier "${identifier}" already exists in the graph.`, 'DUPLICATE_MODULE', 409);
  }
}

export class InvalidModuleDataError extends GraphDomainError {
  constructor(message: string) {
    super(message, 'INVALID_MODULE_DATA', 400);
  }
}

export class SelfDependencyError extends GraphDomainError {
  constructor(moduleId: string) {
    super(
      `Module "${moduleId}" cannot depend on itself (self-dependency is not allowed).`,
      'SELF_DEPENDENCY',
      400
    );
  }
}

export class DuplicateDependencyError extends GraphDomainError {
  constructor(sourceId: string, targetId: string) {
    super(
      `Dependency "${sourceId} -> ${targetId}" already exists.`,
      'DUPLICATE_DEPENDENCY',
      409
    );
  }
}

export class DependencyNotFoundError extends GraphDomainError {
  constructor(identifier: string) {
    super(`Dependency "${identifier}" was not found in the graph.`, 'DEPENDENCY_NOT_FOUND', 404);
  }
}

export class CyclicGraphError extends GraphDomainError {
  constructor(message = 'Operation cannot proceed because the dependency graph contains circular dependencies.') {
    super(message, 'CYCLIC_GRAPH', 422);
  }
}
