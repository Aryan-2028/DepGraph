import type {
  BuildOrderAnalysisDTO,
  CriticalPathResult,
  CycleDetectionResult,
  ImpactAnalysisResult,
} from '@depgraph/shared';
import { BuildPlanner } from '../graph/BuildPlanner.js';
import { CriticalPathAnalyzer } from '../graph/CriticalPathAnalyzer.js';
import { GraphAnalyzer } from '../graph/GraphAnalyzer.js';
import type { AuthContext } from '../interfaces/IRepositories.js';
import type { ProjectService } from './ProjectService.js';

export class AnalysisService {
  private readonly graphAnalyzer = new GraphAnalyzer();
  private readonly buildPlanner = new BuildPlanner();
  private readonly criticalPathAnalyzer = new CriticalPathAnalyzer();

  constructor(private readonly projectService: ProjectService) {}

  async getBuildOrder(auth: AuthContext, projectId: string): Promise<BuildOrderAnalysisDTO> {
    const graph = await this.projectService.loadDomainGraph(auth, projectId);
    const topologicalOrder = this.buildPlanner.getTopologicalOrder(graph);
    const buildPlan = this.buildPlanner.createPlan(graph);

    return { topologicalOrder, buildPlan };
  }

  async getCycles(auth: AuthContext, projectId: string): Promise<CycleDetectionResult> {
    const graph = await this.projectService.loadDomainGraph(auth, projectId);
    return this.graphAnalyzer.detectCycles(graph);
  }

  async getImpact(
    auth: AuthContext,
    projectId: string,
    moduleId: string
  ): Promise<ImpactAnalysisResult> {
    const graph = await this.projectService.loadDomainGraph(auth, projectId);
    return this.graphAnalyzer.analyzeImpact(graph, moduleId);
  }

  async getCriticalPath(auth: AuthContext, projectId: string): Promise<CriticalPathResult> {
    const graph = await this.projectService.loadDomainGraph(auth, projectId);
    return this.criticalPathAnalyzer.analyze(graph);
  }
}
