import type { TaskPilotDomainAdapter } from '../ui/contracts'
import { classifyTask } from './classify'
import { recommend } from './recommend'
import { summarizeRuns } from './records'

export const domainEngine = {
  integrationStatus: 'connected', classifyTask, recommend, summarizeRuns,
} satisfies TaskPilotDomainAdapter
